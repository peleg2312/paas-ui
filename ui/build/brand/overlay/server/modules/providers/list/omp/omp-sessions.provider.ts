import { readFile } from 'node:fs/promises';

import { sessionsDb } from '@/modules/database/index.js';

import {
  type ConfiguredModel,
  readAgentJson,
  readConfiguredModels,
  readOmpContextWindow,
  readOmpModelName,
} from '@/modules/providers/list/omp/omp-config.js';
import { isBlankOmpText } from '@/modules/providers/list/omp/omp-live-stream.js';
import { findOmpSessionFile } from '@/modules/providers/list/omp/omp-paths.js';
import {
  mapOmpToolCall,
  ompPartId,
  ompPlanFileName,
  readOmpContentText,
  refineOmpToolInput,
} from '@/modules/providers/list/omp/omp-tool-mapping.js';
import { parseFilesInputTag, parseImagesInputTag } from '@/shared/image-attachments.js';
import type { IProviderSessions } from '@/shared/interfaces.js';
import type {
  AnyRecord,
  FetchHistoryOptions,
  FetchHistoryResult,
  HookInfo,
  NormalizedMessage,
} from '@/shared/types.js';
import {
  createNormalizedMessage,
  generateMessageId,
  normalizeProviderTimestamp,
  readObjectRecord,
  readOptionalString,
  sliceTailPage,
} from '@/shared/utils.js';

const PROVIDER = 'omp';

/** One omp session transcript, split into its parts. */
export type ParsedOmpSessionFile = {
  /** The fixed-width title slot on line 1, when omp (or the app) has set one. */
  title: string | null;
  /** The `{"type":"session",...}` header. */
  header: AnyRecord | null;
  /** Every entry after the header that carries an id, in file order. */
  entries: AnyRecord[];
};

/** Splits an omp session `.jsonl` into title, header and entries; malformed lines are skipped. */
export function parseOmpSessionContent(content: string): ParsedOmpSessionFile {
  const result: ParsedOmpSessionFile = { title: null, header: null, entries: [] };
  for (const line of content.split('\n')) {
    if (!line.trim()) {
      continue;
    }
    let record: AnyRecord | null;
    try {
      record = readObjectRecord(JSON.parse(line));
    } catch {
      continue;
    }
    if (!record) {
      continue;
    }
    const type = readOptionalString(record.type);
    if (type === 'title') {
      const title = readOptionalString(record.title)?.trim();
      result.title = title || null;
    } else if (type === 'session') {
      result.header ??= record;
    } else if (readOptionalString(record.id)) {
      result.entries.push(record);
    }
  }
  return result;
}

/**
 * The conversation on the current branch: omp stores a tree (entries point at their parent), so the
 * visible history is the chain from the last message entry up to the root, oldest first.
 */
/** A hook marker paas-claude-hooks wrote into the session (pi.appendEntry("paas-hook", ...)). */
function isOmpHookEntry(entry: AnyRecord): boolean {
  return entry?.type === 'custom' && entry.customType === 'paas-hook' && Boolean(readObjectRecord(entry.data));
}

/** The session's current branch, oldest first: its messages, and with `hooks` the hook markers on it too. */
export function selectOmpBranchMessages(entries: AnyRecord[], { hooks = false }: { hooks?: boolean } = {}): AnyRecord[] {
  const byId = new Map<string, AnyRecord>();
  let last: AnyRecord | null = null;
  const kept = (entry: AnyRecord) => entry.type === 'message' || (hooks && isOmpHookEntry(entry));
  for (const entry of entries) {
    byId.set(String(entry.id), entry);
    if (kept(entry)) {
      last = entry;
    }
  }

  const branch: AnyRecord[] = [];
  const visited = new Set<string>();
  let current: AnyRecord | null | undefined = last;
  while (current && !visited.has(String(current.id))) {
    visited.add(String(current.id));
    if (kept(current)) {
      branch.push(current);
    }
    const parentId = readOptionalString(current.parentId);
    current = parentId ? byId.get(parentId) : null;
  }
  return branch.reverse();
}

const HOOK_OUTCOMES = new Set(['running', 'ok', 'context', 'blocked', 'error']);

/** A hook marker from paas-claude-hooks (history entry or live notice), checked field by field. */
export function readOmpHookInfo(data: AnyRecord): HookInfo | null {
  const event = readOptionalString(data.event);
  const outcome = readOptionalString(data.outcome);
  if (!event || !outcome || !HOOK_OUTCOMES.has(outcome)) return null;
  const detail = readOptionalString(data.detail);
  const tool = readOptionalString(data.tool);
  const durationMs = Number(data.durationMs) || 0;
  const count = Number(data.count) || 0;
  return {
    event,
    outcome: outcome as HookInfo['outcome'],
    ...(detail ? { detail: detail.slice(0, 2000) } : {}),
    ...(tool ? { tool } : {}),
    ...(durationMs > 0 ? { durationMs } : {}),
    ...(count > 1 ? { count } : {}),
  };
}

/** Joins the text parts of an omp content array (or returns a plain string as is). */
export function readOmpText(content: unknown): string {
  return readOmpContentText(content);
}

/** First user prompt of a branch, without attachment tags; used for session names. */
export function readFirstOmpUserText(entries: AnyRecord[]): string {
  for (const entry of entries) {
    const message = readObjectRecord(entry.message);
    if (entry.type !== 'message' || message?.role !== 'user') {
      continue;
    }
    const text = parseFilesInputTag(parseImagesInputTag(readOmpText(message.content)).text).text.trim();
    if (text) {
      return text;
    }
  }
  return '';
}

/**
 * The context the conversation fills now: the newest assistant reply's prompt (input plus cache) and output, as
 * the live run reports it on every reply. Used by history pages and the token-usage route, so the context meter
 * reads the same after a reload as during the run. Null when no reply carries usage.
 */
export function readOmpTokenUsage(branch: AnyRecord[]): AnyRecord | null {
  for (let index = branch.length - 1; index >= 0; index -= 1) {
    const message = readObjectRecord(branch[index].message);
    const usage = message?.role === 'assistant' ? readObjectRecord(message.usage) : null;
    if (!usage) {
      continue;
    }
    const input = Number(usage.input || 0) + Number(usage.cacheRead || 0) + Number(usage.cacheWrite || 0);
    const output = Number(usage.output || 0);
    if (input + output > 0) {
      const selector = readOptionalString(message?.provider) && readOptionalString(message?.model)
        ? `${message?.provider}/${message?.model}`
        : null;
      const total = readOmpContextWindow(selector);
      return { used: input + output, ...(total ? { total } : {}), inputTokens: input, outputTokens: output, breakdown: { input, output } };
    }
  }
  return null;
}

export class OmpSessionsProvider implements IProviderSessions {
  /**
   * Normalizes one event of `omp -p --mode json` (one process per message, OMP_RPC=0). Only completed parts are
   * surfaced, plus text deltas; the long-lived runtimes draw their live rows with OmpLiveStream instead
   * (growing reasoning, tool cards while the call is written, running output).
   */
  normalizeMessage(rawMessage: unknown, sessionId: string | null): NormalizedMessage[] {
    const raw = readObjectRecord(rawMessage);
    if (!raw) {
      return [];
    }
    const base = { sessionId: sessionId ?? '', provider: PROVIDER } as const;
    const type = readOptionalString(raw.type);

    if (type === 'message_update') {
      const event = readObjectRecord(raw.assistantMessageEvent);
      const eventType = readOptionalString(event?.type);
      if (!event || !eventType) {
        return [];
      }

      if (eventType === 'text_delta') {
        const delta = typeof event.delta === 'string' ? event.delta : '';
        return delta ? [createNormalizedMessage({ ...base, kind: 'stream_delta', content: delta })] : [];
      }

      if (eventType === 'text_end') {
        return [createNormalizedMessage({ ...base, kind: 'stream_end' })];
      }

      if (eventType === 'thinking_end') {
        const content = typeof event.content === 'string' ? event.content : '';
        return content.trim() ? [createNormalizedMessage({ ...base, kind: 'thinking', content })] : [];
      }

      if (eventType === 'toolcall_end') {
        const toolCall = readObjectRecord(event.toolCall);
        if (!toolCall) {
          return [];
        }
        const toolId = readOptionalString(toolCall.id) ?? generateMessageId('omp_tool');
        const { toolName, toolInput } = mapOmpToolCall(readOptionalString(toolCall.name), toolCall.arguments);
        return [createNormalizedMessage({
          ...base,
          id: generateMessageId('omp_tool_use'),
          kind: 'tool_use',
          toolName,
          toolInput,
          toolId,
        })];
      }

      return [];
    }

    if (type === 'tool_execution_end') {
      const result = readObjectRecord(raw.result);
      const toolId = readOptionalString(raw.toolCallId);
      if (!toolId) {
        return [];
      }
      return [createNormalizedMessage({
        ...base,
        id: generateMessageId('omp_tool_result'),
        kind: 'tool_result',
        toolId,
        toolName: mapOmpToolCall(readOptionalString(raw.toolName), {}).toolName,
        content: readOmpText(result?.content),
        isError: raw.isError === true || result?.isError === true,
      })];
    }

    if (type === 'message_end') {
      const message = readObjectRecord(raw.message);
      if (message?.role === 'assistant' && message.stopReason === 'error') {
        return [createNormalizedMessage({
          ...base,
          // the transcript's id for this error, so the live card and the stored one are one row
          ...(typeof message.timestamp === 'number' ? { id: ompPartId(message.timestamp, 'error') } : {}),
          kind: 'error',
          content: readOptionalString(message.errorMessage) ?? 'omp reported an error',
        })];
      }
    }

    return [];
  }

  /**
   * Editing a sent message: the anchor is the user entry itself. omp-host moves the session's leaf past it (omp's
   * navigateTree on a user message goes to its parent, the first message included) and the new text continues from
   * there; the old turn stays in the file as a branch. So resumeThroughId is never null: omp keeps one session.
   */
  async resolveEditAnchor(sessionId: string, anchorId: string): Promise<{ found: boolean; resumeThroughId: string | null }> {
    const providerSessionId = sessionsDb.getSessionById(sessionId)?.provider_session_id ?? sessionId;
    const filePath = await findOmpSessionFile(providerSessionId);
    if (!filePath) {
      return { found: false, resumeThroughId: null };
    }
    const parsed = parseOmpSessionContent(await readFile(filePath, 'utf8'));
    const entry = selectOmpBranchMessages(parsed.entries).find((e) => String(e.id) === anchorId);
    const isUser = readObjectRecord(entry?.message)?.role === 'user';
    return isUser ? { found: true, resumeThroughId: anchorId } : { found: false, resumeThroughId: null };
  }

  async fetchHistory(sessionId: string, options: FetchHistoryOptions = {}): Promise<FetchHistoryResult> {
    const { limit = null, offset = 0 } = options;
    const providerSessionId = options.providerSessionId ?? sessionId;
    const empty: FetchHistoryResult = { messages: [], total: 0, hasMore: false, offset: 0, limit: null };

    try {
      const filePath = await findOmpSessionFile(providerSessionId);
      if (!filePath) {
        return empty;
      }

      const parsed = parseOmpSessionContent(await readFile(filePath, 'utf8'));
      const branch = selectOmpBranchMessages(parsed.entries, { hooks: true });
      const normalized = this.normalizeHistoryEntries(branch, sessionId);
      const tokenUsage = readOmpTokenUsage(branch);
      const normalizedOffset = Math.max(0, offset);
      const normalizedLimit = limit === null ? null : Math.max(0, limit);
      const { page, hasMore } = sliceTailPage(normalized, normalizedLimit, normalizedOffset);
      await fillOmpPlanCards(page, filePath);

      return {
        messages: page,
        total: normalized.length,
        hasMore,
        offset: normalizedOffset,
        limit: normalizedLimit,
        ...(tokenUsage ? { tokenUsage } : {}),
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.warn(`[OmpProvider] Failed to load session ${sessionId}:`, message);
      return empty;
    }
  }

  /** Public so tests can drive history normalization with synthetic entries. */
  normalizeHistoryEntries(entries: AnyRecord[], sessionId: string): NormalizedMessage[] {
    const normalized: NormalizedMessage[] = [];
    const toolUses = new Map<string, NormalizedMessage>();
    /** omp's own tool name per call: the result refines the card by it (todo state, absolute paths). */
    const ompToolNames = new Map<string, string>();
    /** models.yml, read on the first assistant message (for the reply footer's model name). */
    let configuredModels: ConfiguredModel[] | undefined;

    for (const entry of entries) {
      if (isOmpHookEntry(entry)) {
        const data = readObjectRecord(entry.data) ?? {};
        const hook = readOmpHookInfo(data);
        if (hook) {
          normalized.push(createNormalizedMessage({
            id: `hook_${readOptionalString(data.id) || String(entry.id)}`,
            sessionId,
            timestamp: normalizeProviderTimestamp(entry.timestamp),
            provider: PROVIDER,
            kind: 'hook',
            hook,
          }));
        }
        continue;
      }
      const message = readObjectRecord(entry.message);
      if (!message) {
        continue;
      }
      const entryId = String(entry.id);
      // When the message began (what the live stream dates its rows by), not when omp wrote it down: an aborted
      // reply is written at the stop, after the chat's "Stopped" marker
      const timestamp = normalizeProviderTimestamp(typeof message.timestamp === 'number' ? message.timestamp : entry.timestamp);
      // The ids the live stream gives the same rows (omp-live-stream.ts), so a refresh replaces them in place
      const messageKey = typeof message.timestamp === 'number' ? message.timestamp : null;
      const rowId = (index: number | string) => (messageKey !== null ? ompPartId(messageKey, index) : `${entryId}_${index}`);
      const role = readOptionalString(message.role);
      const base = { sessionId, timestamp, provider: PROVIDER } as const;

      if (role === 'user') {
        const parsedImages = parseImagesInputTag(readOmpText(message.content));
        const parsedFiles = parseFilesInputTag(parsedImages.text);
        if (parsedFiles.text.trim() || parsedImages.attachments.length > 0 || parsedFiles.attachments.length > 0) {
          normalized.push(createNormalizedMessage({
            ...base,
            id: `${entryId}_0`,
            kind: 'text',
            role: 'user',
            content: parsedFiles.text,
            // "Edit" on the message: omp-host rewinds past this entry (navigateTree) and sends the new text
            transcriptAnchorId: entryId,
            images: parsedImages.attachments.length > 0 ? parsedImages.attachments : undefined,
            files: parsedFiles.attachments.length > 0 ? parsedFiles.attachments : undefined,
          }));
        }
        continue;
      }

      if (role === 'assistant') {
        // A failed attempt omp retried: the turn went on (or failed later, with its own error), so no card for it
        const retried = readObjectRecord(message.retryRecovery)?.kind === 'auto-retry';
        if (retried && message.stopReason === 'error') {
          continue;
        }
        const model = readOmpModelName(configuredModels ??= readConfiguredModels(readAgentJson('models.yml')), readOptionalString(message.provider), readOptionalString(message.model));
        const parts = Array.isArray(message.content) ? message.content : [];
        parts.forEach((rawPart, index) => {
          const part = readObjectRecord(rawPart);
          const id = rowId(index);
          if (part?.type === 'thinking' && typeof part.thinking === 'string' && part.thinking.trim()) {
            normalized.push(createNormalizedMessage({ ...base, id, kind: 'thinking', content: part.thinking }));
          } else if (part?.type === 'text' && typeof part.text === 'string' && !isBlankOmpText(part.text)) {
            normalized.push(createNormalizedMessage({
              ...base,
              id,
              kind: 'text',
              role: 'assistant',
              content: part.text,
              model,
            }));
          } else if (part?.type === 'toolCall') {
            const toolId = readOptionalString(part.id) ?? id;
            const ompName = readOptionalString(part.name) ?? 'Tool';
            const { toolName, toolInput } = mapOmpToolCall(ompName, part.arguments);
            const toolUse = createNormalizedMessage({
              ...base,
              id: readOptionalString(part.id) ? `omp_tool_${toolId}` : id,
              kind: 'tool_use',
              toolName,
              toolInput,
              toolId,
            });
            toolUses.set(toolId, toolUse);
            ompToolNames.set(toolId, ompName);
            normalized.push(toolUse);
          }
        });

        if (message.stopReason === 'error') {
          normalized.push(createNormalizedMessage({
            ...base,
            id: rowId('error'),
            kind: 'error',
            content: readOptionalString(message.errorMessage) ?? 'omp reported an error',
          }));
        } else if (message.stopReason === 'aborted') {
          // Stopped by the person: the same "Stopped" marker the live chat shows, dated at the stop
          normalized.push(createNormalizedMessage({
            ...base,
            timestamp: normalizeProviderTimestamp(entry.timestamp ?? message.timestamp),
            id: rowId('stopped'),
            kind: 'status',
            status: 'turn_stopped',
          }));
        }
        continue;
      }

      if (role === 'toolResult') {
        const toolId = readOptionalString(message.toolCallId) ?? entryId;
        const content = readOmpText(message.content);
        const isError = message.isError === true;
        // Attached to its call as well, so a page that holds only the call still shows the output.
        const toolUse = toolUses.get(toolId);
        if (toolUse) {
          toolUse.toolResult = { content, isError };
          // As live: the card takes what the result knows (the checklist after a todo call, the absolute path)
          const refined = refineOmpToolInput(ompToolNames.get(toolId), toolUse.toolInput, message);
          if (refined) {
            toolUse.toolInput = refined;
          }
        }
        normalized.push(createNormalizedMessage({
          ...base,
          id: readOptionalString(message.toolCallId) ? `omp_tool_result_${toolId}` : `${entryId}_0`,
          kind: 'tool_result',
          toolId,
          toolName: toolUse?.toolName ?? readOptionalString(message.toolName),
          content,
          isError,
        }));
      }
    }

    return normalized;
  }
}

/**
 * Plan cards of a page whose plan omp-host did not record (a `propose` sent as a bash command keeps only its text
 * result): the plan file from the session's `local` folder, next to the transcript (omp's `local://` root).
 */
export async function fillOmpPlanCards(messages: NormalizedMessage[], sessionFile: string): Promise<void> {
  if (!sessionFile.endsWith('.jsonl')) {
    return;
  }
  const localDir = `${sessionFile.slice(0, -'.jsonl'.length)}/local`;
  for (const message of messages) {
    if (message.kind !== 'tool_use' || message.toolName !== 'ExitPlanMode') {
      continue;
    }
    const input = (message.toolInput ?? {}) as AnyRecord;
    const name = typeof input.plan === 'string' && input.plan ? null : ompPlanFileName(input);
    if (!name) {
      continue;
    }
    try {
      message.toolInput = { ...input, plan: await readFile(`${localDir}/${name}`, 'utf8') };
    } catch {
      // the plan file is gone: the card keeps its name only
    }
  }
}
