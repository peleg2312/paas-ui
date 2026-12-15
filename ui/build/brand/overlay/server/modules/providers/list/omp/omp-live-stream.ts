import type { AnyRecord, NormalizedMessage } from '@/shared/types.js';
import { createNormalizedMessage, readObjectRecord, readOptionalString } from '@/shared/utils.js';
import {
  mapOmpToolCall,
  ompPartId,
  parsePartialJson,
  readOmpContentText,
  readOmpPartialOutput,
  refineOmpToolInput,
} from '@/modules/providers/list/omp/omp-tool-mapping.js';

const PROVIDER = 'omp';

/** Growing rows (reasoning, tool arguments, command output) are re-sent at most this often. */
const THINKING_INTERVAL_MS = 120;
const TOOL_ARGS_INTERVAL_MS = 150;
const TOOL_OUTPUT_INTERVAL_MS = 200;
/** A live command's output beyond this is cut from the front; the full output comes with the result. */
const MAX_LIVE_OUTPUT_CHARS = 20_000;

type Throttled = { lastSentAt: number; timer: ReturnType<typeof setTimeout> | null };

type ThinkingBlock = Throttled & { id: string; timestamp: string; content: string; ended: boolean };

/** A reply text block being streamed: its id (the part id) and how much of it was sent. */
/** `held`: what the block said before it said anything (whitespace, a lone "."), not shown until it does. */
type TextBlock = { id: string; sent: number; held: string };

/**
 * Text that is no reply: empty, whitespace, or a few marks with no letter or digit. DeepSeek through LiteLLM writes
 * such a text block (often "\n\n" or ".") beside most tool calls; shown, each one is an empty row with a dot between
 * the steps of a turn. Live and history alike.
 */
export function isBlankOmpText(text: string): boolean {
  const trimmed = text.trim();
  return !trimmed || (trimmed.length <= 3 && !/[\p{L}\p{N}]/u.test(trimmed));
}

type ToolCallState = {
  toolId: string;
  ompName: string;
  rowId: string;
  resultId: string;
  timestamp: string;
  partialArgs: string;
  toolName: string;
  toolInput: unknown;
  ended: boolean;
  args: Throttled;
  output: Throttled & { content: string };
};

/**
 * Turns one omp chat's live events into the rows the chat UI draws, the way Claude Code's stream does:
 * reasoning that grows as the model thinks, a tool card from the moment the model starts writing the call
 * (its arguments filling in), the running command's output, then the result. A row that grows is re-sent
 * under the same id with `upsert: true`, so the client replaces it in place instead of adding another.
 *
 * omp-host and `omp --mode rpc` send the same frames (omp's own rpc forwarder, delta projection). An older
 * omp-host without `*_start`, tool-call deltas or execution updates still works: rows then appear at
 * `toolcall_end` and the result.
 *
 * Used by omp-runtime.provider.js, one instance per message run.
 */
export class OmpLiveStream {
  private readonly sessionId: string;
  private readonly send: (message: NormalizedMessage) => void;
  /** Assistant messages finished so far in this run: with `contentIndex` it names a block. */
  private messageSeq = 0;
  /**
   * omp's timestamp of the assistant message being streamed (ms; `start` carries it). The transcript stores the
   * same value, so live rows and the history rows of one block share an id (`ompPartId`): a refresh after the run,
   * or a reload during it, replaces the live row instead of showing the reply twice.
   */
  private messageTimestamp: number | null = null;
  private readonly texts = new Map<string, TextBlock>();
  private readonly thinking = new Map<string, ThinkingBlock>();
  private readonly toolsById = new Map<string, ToolCallState>();
  /** Tool calls still being written, by block, for `toolcall_delta` (which carries no call id). */
  private readonly toolsByBlock = new Map<string, ToolCallState>();
  private readonly salt = Date.now().toString(36);

  constructor(sessionId: string, send: (message: NormalizedMessage) => void) {
    this.sessionId = sessionId;
    this.send = send;
  }

  /** Handles one omp event; returns false for events this stream does not draw. */
  handle(raw: unknown): boolean {
    const event = readObjectRecord(raw);
    const type = readOptionalString(event?.type);
    if (!event || !type) {
      return false;
    }
    switch (type) {
      case 'message_start':
        this.readMessageTimestamp(event.message);
        return false;
      case 'message_update':
        // full updates (`omp -p --mode json`) carry the whole message; delta mode only its role
        this.readMessageTimestamp(event.message);
        return this.handleMessageUpdate(readObjectRecord(event.assistantMessageEvent));
      case 'message_end':
        if (readObjectRecord(event.message)?.role === 'assistant') {
          this.endMessage();
        }
        return false; // errors and usage are reported by the caller
      case 'tool_execution_start':
        this.startExecution(event);
        return true;
      case 'tool_execution_update':
        this.updateExecution(event);
        return true;
      case 'tool_execution_end':
        this.endExecution(event);
        return true;
      default:
        return false;
    }
  }

  /**
   * The newest call of omp tool `ompName` that has not finished, as the UI draws it: what a tool-approval
   * dialog is about (omp asks after the call is written and before it runs).
   */
  pendingToolCall(ompName: string | undefined): { toolName: string; toolInput: unknown; toolId: string } | null {
    const calls = [...this.toolsById.values()].filter((tool) => !tool.ended && (!ompName || tool.ompName === ompName));
    const tool = calls[calls.length - 1];
    return tool ? { toolName: tool.toolName, toolInput: tool.toolInput, toolId: tool.toolId } : null;
  }

  /** omp asks to approve a plan: its card (the newest unfinished `propose`) shows the plan. */
  showPlan(plan: string): { toolName: string; toolInput: unknown; toolId: string } | null {
    const calls = [...this.toolsById.values()].filter((tool) => !tool.ended && tool.toolName === 'ExitPlanMode');
    const tool = calls[calls.length - 1];
    if (!tool) {
      return null;
    }
    tool.toolInput = { ...(readObjectRecord(tool.toolInput) ?? {}), plan };
    this.sendTool(tool, 'in_progress');
    return { toolName: tool.toolName, toolInput: tool.toolInput, toolId: tool.toolId };
  }

  /** Ends the run: reasoning still marked as streaming stops, and a call that never finished says so. */
  finish(aborted: boolean): void {
    for (const block of this.thinking.values()) {
      if (!block.ended) {
        block.ended = true;
        this.flushThinking(block);
      }
    }
    for (const tool of this.toolsById.values()) {
      clearTimeout(tool.args.timer ?? undefined);
      clearTimeout(tool.output.timer ?? undefined);
      if (!tool.ended) {
        tool.ended = true;
        this.sendTool(tool, aborted ? 'failed' : undefined);
        if (aborted) {
          this.sendResult(tool, tool.output.content ? `${tool.output.content}\n\n[stopped]` : 'Stopped', true);
        }
      }
    }
    this.thinking.clear();
    this.toolsById.clear();
    this.toolsByBlock.clear();
    this.texts.clear();
  }

  private blockKey(contentIndex: unknown): string {
    return `${this.messageSeq}:${typeof contentIndex === 'number' ? contentIndex : 0}`;
  }

  private readMessageTimestamp(rawMessage: unknown): void {
    const message = readObjectRecord(rawMessage);
    if (message?.role === 'assistant' && typeof message.timestamp === 'number') {
      this.messageTimestamp = message.timestamp;
    }
  }

  /** The id of a block of the current message: the transcript's id for it when omp said when the message began. */
  private partId(contentIndex: unknown): string {
    const index = typeof contentIndex === 'number' ? contentIndex : 0;
    return this.messageTimestamp !== null
      ? ompPartId(this.messageTimestamp, index)
      : `omp_part_${this.salt}_${this.messageSeq}_${index}`;
  }

  private now(): string {
    return new Date().toISOString();
  }

  private handleMessageUpdate(event: AnyRecord | null): boolean {
    const eventType = readOptionalString(event?.type);
    if (!event || !eventType) {
      return false;
    }
    switch (eventType) {
      case 'text_delta': {
        const delta = typeof event.delta === 'string' ? event.delta : '';
        if (delta) {
          // A live part (docs/CHAT-EVENTS.md): its pieces carry the part id and where they start
          const text = this.textBlock(event.contentIndex);
          let piece = delta;
          if (text.sent === 0) {
            // nothing shown until the block says something: a blank one never becomes a row
            text.held += delta;
            if (isBlankOmpText(text.held)) {
              return true;
            }
            piece = text.held;
            text.held = '';
          }
          this.emit({ kind: 'stream_delta', content: piece, partId: text.id, offset: text.sent });
          text.sent += piece.length;
        }
        return true;
      }
      case 'text_end': {
        const text = this.textBlock(event.contentIndex);
        this.texts.delete(this.blockKey(event.contentIndex));
        const content = typeof event.content === 'string' ? event.content : '';
        // The final message takes the live row's place under the transcript's id, then the part ends
        if (!isBlankOmpText(content)) {
          this.emit({ id: text.id, kind: 'text', role: 'assistant', content });
        }
        // a part that never started (a blank block) has nothing to end
        if (text.sent > 0 || !isBlankOmpText(content)) {
          this.emit({ kind: 'stream_end', partId: text.id, partKind: 'text' });
        }
        return true;
      }
      case 'thinking_start':
        this.thinkingBlock(event.contentIndex);
        return true;
      case 'thinking_delta': {
        const block = this.thinkingBlock(event.contentIndex);
        block.content += typeof event.delta === 'string' ? event.delta : '';
        this.throttle(block, THINKING_INTERVAL_MS, () => this.flushThinking(block));
        return true;
      }
      case 'thinking_end': {
        const block = this.thinkingBlock(event.contentIndex);
        if (typeof event.content === 'string') {
          block.content = event.content;
        }
        block.ended = true;
        this.flushThinking(block);
        return true;
      }
      case 'toolcall_start': {
        const blockRecord = readObjectRecord(event.block);
        const toolId = readOptionalString(blockRecord?.id);
        if (toolId) {
          const tool = this.toolState(toolId, readOptionalString(blockRecord?.name));
          this.toolsByBlock.set(this.blockKey(event.contentIndex), tool);
          this.sendTool(tool, 'in_progress');
        }
        return true;
      }
      case 'toolcall_delta': {
        const tool = this.toolsByBlock.get(this.blockKey(event.contentIndex));
        if (tool && typeof event.delta === 'string') {
          tool.partialArgs += event.delta;
          this.throttle(tool.args, TOOL_ARGS_INTERVAL_MS, () => {
            const parsed = parsePartialJson(tool.partialArgs);
            if (parsed && !tool.ended) {
              ({ toolName: tool.toolName, toolInput: tool.toolInput } = mapOmpToolCall(tool.ompName, parsed));
              this.sendTool(tool, 'in_progress');
            }
          });
        }
        return true;
      }
      case 'toolcall_end': {
        const toolCall = readObjectRecord(event.toolCall);
        const toolId = readOptionalString(toolCall?.id);
        if (toolCall && toolId) {
          const tool = this.toolState(toolId, readOptionalString(toolCall.name));
          clearTimeout(tool.args.timer ?? undefined);
          tool.args.timer = null;
          ({ toolName: tool.toolName, toolInput: tool.toolInput } = mapOmpToolCall(tool.ompName, toolCall.arguments));
          this.toolsByBlock.delete(this.blockKey(event.contentIndex));
          this.sendTool(tool, 'in_progress');
        }
        return true;
      }
      case 'error': {
        const message = readOptionalString(event.error) ?? readOptionalString(readObjectRecord(event.error)?.errorMessage);
        if (message) {
          this.emit({ kind: 'error', content: message });
        }
        return true;
      }
      default:
        return false;
    }
  }

  private endMessage(): void {
    for (const block of this.thinking.values()) {
      if (!block.ended) {
        block.ended = true;
        this.flushThinking(block);
      }
    }
    this.thinking.clear();
    this.toolsByBlock.clear();
    this.texts.clear();
    this.messageSeq += 1;
    this.messageTimestamp = null;
  }

  private textBlock(contentIndex: unknown): TextBlock {
    const key = this.blockKey(contentIndex);
    let text = this.texts.get(key);
    if (!text) {
      text = { id: this.partId(contentIndex), sent: 0, held: '' };
      this.texts.set(key, text);
    }
    return text;
  }

  private thinkingBlock(contentIndex: unknown): ThinkingBlock {
    const key = this.blockKey(contentIndex);
    let block = this.thinking.get(key);
    if (!block) {
      block = {
        id: this.partId(contentIndex),
        timestamp: this.now(),
        content: '',
        ended: false,
        lastSentAt: 0,
        timer: null,
      };
      this.thinking.set(key, block);
    }
    return block;
  }

  private flushThinking(block: ThinkingBlock): void {
    clearTimeout(block.timer ?? undefined);
    block.timer = null;
    block.lastSentAt = Date.now();
    if (!block.content.trim()) {
      return;
    }
    this.emit({
      id: block.id,
      timestamp: block.timestamp,
      kind: 'thinking',
      content: block.content,
      isStreaming: !block.ended,
      upsert: true,
    });
  }

  private toolState(toolId: string, ompName: string | undefined): ToolCallState {
    let tool = this.toolsById.get(toolId);
    if (!tool) {
      const mapped = mapOmpToolCall(ompName, {});
      tool = {
        toolId,
        ompName: ompName ?? 'Tool',
        rowId: `omp_tool_${toolId}`,
        resultId: `omp_tool_result_${toolId}`,
        timestamp: this.now(),
        partialArgs: '',
        toolName: mapped.toolName,
        toolInput: mapped.toolInput,
        ended: false,
        args: { lastSentAt: 0, timer: null },
        output: { lastSentAt: 0, timer: null, content: '' },
      };
      this.toolsById.set(toolId, tool);
    }
    return tool;
  }

  private startExecution(event: AnyRecord): void {
    const toolId = readOptionalString(event.toolCallId);
    if (!toolId) {
      return;
    }
    const known = this.toolsById.has(toolId);
    const tool = this.toolState(toolId, readOptionalString(event.toolName));
    if (!known || event.args !== undefined) {
      ({ toolName: tool.toolName, toolInput: tool.toolInput } = mapOmpToolCall(tool.ompName, event.args));
      this.sendTool(tool, 'in_progress');
    }
  }

  private updateExecution(event: AnyRecord): void {
    const toolId = readOptionalString(event.toolCallId);
    const tool = toolId ? this.toolsById.get(toolId) : undefined;
    if (!tool || tool.ended) {
      return;
    }
    const output = readOmpPartialOutput(tool.ompName, event.partialResult);
    if (output === null || output === tool.output.content) {
      return;
    }
    tool.output.content = output.length > MAX_LIVE_OUTPUT_CHARS ? `…${output.slice(-MAX_LIVE_OUTPUT_CHARS)}` : output;
    this.throttle(tool.output, TOOL_OUTPUT_INTERVAL_MS, () => {
      if (!tool.ended && tool.output.content) {
        this.sendResult(tool, tool.output.content, false);
      }
    });
  }

  private endExecution(event: AnyRecord): void {
    const toolId = readOptionalString(event.toolCallId);
    if (!toolId) {
      return;
    }
    const tool = this.toolState(toolId, readOptionalString(event.toolName));
    tool.ended = true;
    clearTimeout(tool.args.timer ?? undefined);
    clearTimeout(tool.output.timer ?? undefined);
    const result = readObjectRecord(event.result);
    const isError = event.isError === true || result?.isError === true;
    const refined = refineOmpToolInput(tool.ompName, tool.toolInput, result);
    if (refined) {
      tool.toolInput = refined;
    }
    // The card first (its final input, and no longer "running"), then the result it shows
    this.sendTool(tool, undefined);
    this.sendResult(tool, readOmpContentText(result?.content), isError);
  }

  private sendTool(tool: ToolCallState, status: 'in_progress' | 'failed' | undefined): void {
    this.emit({
      id: tool.rowId,
      timestamp: tool.timestamp,
      kind: 'tool_use',
      toolName: tool.toolName,
      toolInput: tool.toolInput,
      toolId: tool.toolId,
      ...(status ? { status } : {}),
      upsert: true,
    });
  }

  private sendResult(tool: ToolCallState, content: string, isError: boolean): void {
    tool.output.lastSentAt = Date.now();
    this.emit({
      id: tool.resultId,
      timestamp: tool.timestamp,
      kind: 'tool_result',
      toolId: tool.toolId,
      toolName: tool.toolName,
      content,
      isError,
      upsert: true,
    });
  }

  /** Runs `flush` now if the row was not sent within `intervalMs`, else once that time is up. */
  private throttle(state: Throttled, intervalMs: number, flush: () => void): void {
    if (state.timer) {
      return;
    }
    const wait = state.lastSentAt + intervalMs - Date.now();
    const run = () => {
      state.timer = null;
      state.lastSentAt = Date.now();
      flush();
    };
    if (wait <= 0) {
      run();
    } else {
      state.timer = setTimeout(run, wait);
    }
  }

  private emit(fields: Partial<NormalizedMessage> & { kind: NormalizedMessage['kind'] }): void {
    this.send(createNormalizedMessage({ ...fields, sessionId: this.sessionId, provider: PROVIDER }));
  }
}
