import { randomUUID } from 'node:crypto';
import fsSync from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import crossSpawn from 'cross-spawn';

import {
  appendFilesInputTag,
  appendImagesInputTag,
} from '@/shared/image-attachments.js';
import { createNotificationEvent, notifyRunFailed, notifyRunStopped, notifyUserIfEnabled } from '@/modules/notifications/index.js';
import { readOmpContextWindow } from '@/modules/providers/list/omp/omp-config.js';
import { OmpLiveStream } from '@/modules/providers/list/omp/omp-live-stream.js';
import { mapOmpToolCall, readApprovalToolName } from '@/modules/providers/list/omp/omp-tool-mapping.js';
import { readOmpHookInfo } from '@/modules/providers/list/omp/omp-sessions.provider.js';
import { createCompleteMessage, createNormalizedMessage, stripAnsiSequences } from '@/shared/utils.js';

// omp (Oh My Pi, github.com/can1357/oh-my-pi) runs, by default, as ONE long-lived process for all of this
// person's chats: `omp-host --offline --no-title` (addons/omp/host/omp-host.ts in paas-ui). It boots omp as
// `omp acp` does (omp's own multi-session mode) and holds one omp session per chat, each with its own folder,
// model, thinking level and approval mode, and prints omp's native session events tagged with the chat ("sid"):
// the same frames `--mode rpc` prints after EVENT_FILTER, and the same dialogs (extension_ui_request), answered
// per chat with extension_ui_response.
// One process instead of one per chat: ~430 MB for 5 running chats instead of ~2.3 GB (docs/OMP.md "Memory").
// Prewarm (prewarmOmp, POST /api/providers/omp/prewarm): when the person opens a chat view with omp or picks omp,
// the host is started and makes a spare session for that folder (rules, skills, tools, extensions, MCP servers,
// the model's key), so the first message only binds it: ~0.15 s to the model instead of ~1.4 s. A prewarmed host
// that gets no chat exits after OMP_RPC_IDLE_MINUTES like an idle one; the spare goes after OMP_HOST_SPARE_MINUTES.
// OMP_PREWARM=0 turns prewarming off.
// OMP_HOST=0, or an omp-host that cannot start, falls back to one process per chat:
//   omp --mode rpc --offline --no-title --session-id <uuid> [--model <provider/id>] [--thinking <level>] [approval]
// Commands go in as JSON lines on stdin (`prompt`, `abort`, `set_thinking_level`, ...); the same session events
// as `omp -p --mode json` come out on stdout, and each prompt ends with one `prompt_result` frame carrying its id.
// Starting omp costs ~2 s and ~400 MB (21 MB of bundled JS plus capability discovery), so a chat keeps its
// process between messages: message 1 pays the start, message 2+ only the model. A process idle for
// OMP_RPC_IDLE_MINUTES (default 10) exits; at most OMP_RPC_MAX_PROCESSES (default 4) idle processes are kept
// (the least recently used goes first). A crashed process is started again by the chat's next message; omp keeps
// the conversation in ~/.omp/agent/sessions/<cwd>/<time>_<uuid>.jsonl, so nothing is lost.
// OMP_RPC=0 goes back to one `omp -p --mode json` process per message.

const spawnFunction = crossSpawn;
const PROVIDER = 'omp';

const IDLE_MS = Math.max(0.1, Number(process.env.OMP_RPC_IDLE_MINUTES) || 10) * 60_000;
const MAX_WARM_PROCESSES = Math.max(1, Math.floor(Number(process.env.OMP_RPC_MAX_PROCESSES) || 4));
const PERSISTENT = process.env.OMP_RPC !== '0';
const HOST_ENABLED = PERSISTENT && process.env.OMP_HOST !== '0';
/** Idle chats the host keeps open (their session in memory); more are closed, least recently used first. */
const HOST_MAX_IDLE_CHATS = Math.max(1, Math.floor(Number(process.env.OMP_HOST_MAX_CHATS) || 8));
/** A prewarm of the folder last prewarmed, sooner than this, is not sent again (views and keystrokes repeat it). */
const PREWARM_REPEAT_MS = 30_000;
/** OMP_PREWARM=0: the host starts with a chat's first message, as before. */
const PREWARM_ENABLED = process.env.OMP_PREWARM !== '0';
/** After the host failed to start, chats use one process each for this long before the host is tried again. */
const HOST_RETRY_MS = 10 * 60_000;
/** omp prints `ready` once it can take commands; a first start in a fresh HOME takes ~14 s. */
const READY_TIMEOUT_MS = 90_000;
/** After `abort`, omp settles the prompt within milliseconds; a process that does not is stopped. */
const ABORT_GRACE_MS = 5_000;
/** RPC dialogs omp can open. Approvals, selects, confirms and ask dialogs go to the chat's permission prompt
 * (see openOmpDialog); free-text input, editor and HTML form dialogs cannot be shown and are answered `cancelled`. */
const DIALOG_METHODS = new Set(['select', 'confirm', 'input', 'editor', 'form', 'ask']);
/** The events the live stream draws; `delta` drops the accumulated snapshots from every message_update. */
const EVENT_FILTER = {
  type: 'set_event_filter',
  events: ['message_start', 'message_update', 'message_end', 'tool_execution_start', 'tool_execution_update', 'tool_execution_end', 'auto_retry_start'],
  messageUpdates: 'delta',
};
/** omp's structured multi-question dialog instead of a select per question. */
const ASK_DIALOG = { type: 'set_ask_dialog', enabled: true };

/** One-shot processes (OMP_RPC=0), by app session id. */
const activeOmpProcesses = new Map();
/** Long-lived omp processes, by omp session id. */
const workers = new Map();
/** Running turns, by app session id: what abort and isOmpSessionActive look at. */
const activeTurns = new Map();

export function resolveOmpBinary() {
  const fromEnv = process.env.OMP_CLI_PATH;
  if (fromEnv && fromEnv.startsWith('/') && fsSync.existsSync(fromEnv)) {
    return fromEnv;
  }
  return 'omp';
}

/** The multi-chat host command: OMP_HOST_PATH, else `omp-host` on PATH (install.sh puts it next to `omp`). */
export function resolveOmpHostBinary() {
  const fromEnv = process.env.OMP_HOST_PATH;
  if (fromEnv && fromEnv.startsWith('/') && fsSync.existsSync(fromEnv)) {
    return fromEnv;
  }
  return 'omp-host';
}

/**
 * The mode a turn runs in. Bypass unless the person picked another mode: no mode (a caller that sends none) is
 * bypass, and so is Claude's "skip permission prompts" setting (Settings > Permissions), except in Plan.
 */
export function effectiveOmpPermissionMode(permissionMode, toolsSettings) {
  if (permissionMode === 'plan') {
    return 'plan';
  }
  if (!permissionMode || toolsSettings?.skipPermissions === true) {
    return 'bypassPermissions';
  }
  return permissionMode;
}

/**
 * The UI's permission modes on omp's approval modes. omp's approval dialog shows as the chat's permission prompt
 * (openOmpDialog), with omp-host (per chat) as with one `omp --mode rpc` process per chat.
 * - bypassPermissions -> `--yolo`: every tool runs, nothing asks (the default for a chat)
 * - acceptEdits       -> `write`: reads and edits run, shell commands ask
 * - default           -> `always-ask`: reads run, edits and shell commands ask
 * - plan              -> `always-ask` as well (only reads run without asking)
 * Exported for tests only.
 */
export function resolveOmpPermissionArgs(permissionMode) {
  const approval = resolveOmpApprovalMode(permissionMode);
  return approval === 'yolo' ? ['--yolo'] : ['--approval-mode', approval];
}

/** The same mapping for omp-host, which takes omp's approval mode per chat. */
function resolveOmpApprovalMode(permissionMode) {
  switch (permissionMode) {
    case 'plan':
    case 'default':
      return 'always-ask';
    case 'acceptEdits':
      return 'write';
    default:
      return 'yolo';
  }
}

/**
 * omp-host runs Plan as omp's own plan mode (a prompt with plan: true): omp keeps tools read-only except the plan
 * file and asks for approval of the plan itself, so tools run without a prompt, as in bypass; once the plan is
 * approved it is built without asking. One process per chat (no host) keeps the always-ask stand-in.
 */
function resolveHostApprovalMode(permissionMode) {
  return permissionMode === 'plan' ? 'yolo' : resolveOmpApprovalMode(permissionMode);
}

const OMP_THINKING_LEVELS = new Set(['off', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max']);

function validThinkingLevel(effort) {
  return typeof effort === 'string' && OMP_THINKING_LEVELS.has(effort) ? effort : null;
}

/**
 * Environment for omp: the server's own, plus the `env` block of the person's Claude settings (what their
 * brains set with `paas-brain env`), so a brain's settings reach both engines. Claude-only keys are left out.
 */
export function buildOmpEnv(baseEnv = process.env, home = os.homedir()) {
  const env = { ...baseEnv, PI_NO_TITLE: '1' };
  try {
    const settings = JSON.parse(fsSync.readFileSync(path.join(home, '.claude', 'settings.json'), 'utf8'));
    const extra = settings && typeof settings.env === 'object' && settings.env ? settings.env : {};
    for (const [key, value] of Object.entries(extra)) {
      if (typeof value !== 'string' || /^(ANTHROPIC_|CLAUDE_CODE_|CLAUDE_)/.test(key) || key in env) {
        continue;
      }
      env[key] = value;
    }
  } catch {
    // no Claude settings: omp runs with the server's environment
  }
  // Bun fails every request when NODE_EXTRA_CA_CERTS names a file it cannot read
  if (env.NODE_EXTRA_CA_CERTS) {
    try {
      fsSync.accessSync(env.NODE_EXTRA_CA_CERTS, fsSync.constants.R_OK);
    } catch {
      delete env.NODE_EXTRA_CA_CERTS;
    }
  }
  return env;
}

/** Arguments for one headless turn (OMP_RPC=0). Exported for tests. */
export function buildOmpArgs({ providerSessionId, model, effort, permissionMode, prompt }) {
  const args = ['-p', '--mode', 'json', '--offline', '--no-title', '--session-id', providerSessionId];
  if (model && model !== 'default') {
    args.push('--model', model);
  }
  if (validThinkingLevel(effort)) {
    args.push('--thinking', effort);
  }
  args.push(...resolveOmpPermissionArgs(permissionMode));
  // `--` keeps a prompt that starts with "-" from being read as a flag
  args.push('--', prompt);
  return args;
}

/** Arguments for a chat's long-lived process: everything but the prompts. Exported for tests. */
export function buildOmpRpcArgs({ providerSessionId, model, effort, permissionMode }) {
  const args = ['--mode', 'rpc', '--offline', '--no-title', '--session-id', providerSessionId];
  if (model && model !== 'default') {
    args.push('--model', model);
  }
  if (validThinkingLevel(effort)) {
    args.push('--thinking', effort);
  }
  args.push(...resolveOmpPermissionArgs(permissionMode));
  return args;
}

/** Token use of one assistant message, as the context meter wants it: with the model's window (models.yml) as
 * `total`, so the meter shows how full it is ("Memory 34%"), not only a count. */
function readUsage(message) {
  const usage = message && typeof message.usage === 'object' ? message.usage : null;
  if (!usage) {
    return null;
  }
  const input = Number(usage.input || 0) + Number(usage.cacheRead || 0) + Number(usage.cacheWrite || 0);
  const output = Number(usage.output || 0);
  if (input + output <= 0) {
    return null;
  }
  const selector = typeof message.provider === 'string' && typeof message.model === 'string'
    ? `${message.provider}/${message.model}`
    : null;
  const total = readOmpContextWindow(selector);
  return { used: input + output, ...(total ? { total } : {}), inputTokens: input, outputTokens: output, breakdown: { input, output } };
}

/** Splits a byte stream into lines; the last, unfinished line waits for the next chunk. */
function lineReader(onLine) {
  let buffer = '';
  return {
    push(chunk) {
      buffer += chunk.toString();
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() || '';
      lines.forEach(onLine);
    },
    flush() {
      if (buffer.trim()) {
        onLine(buffer);
      }
      buffer = '';
    },
  };
}

/**
 * omp's `auto_retry_start` ({attempt, maxAttempts, delayMs, errorMessage}) as the provider-neutral retry info: the
 * HTTP status is the leading number of omp's message ("503 LiteLLM: no healthy deployments"), when it has one.
 * Exported for tests only.
 */
export function readOmpRetry(event) {
  const message = typeof event.errorMessage === 'string' ? event.errorMessage : '';
  const status = /^\s*(?:\w+ )?([1-5]\d\d)\b/.exec(message);
  return {
    attempt: Math.max(1, Number(event.attempt) || 1),
    maxRetries: Number(event.maxAttempts) > 0 ? Number(event.maxAttempts) : null,
    delayMs: Math.max(0, Number(event.delayMs) || 0),
    errorStatus: status ? Number(status[1]) : null,
    error: message.slice(0, 300) || 'unknown',
  };
}

/**
 * What one message's run reports to the UI, whichever way omp runs: normalized events, the final token budget,
 * one `complete`, and a notification. `finish` is idempotent.
 */
function createTurnReporter({ ws, context, sessionId, providerSessionId, sessionSummary }) {
  const appSessionId = sessionId || providerSessionId;
  const state = { lastUsage: null, sawError: false, lastErrorMessage: '', finished: false, aborted: false };
  const send = (fields) => ws.send(createNormalizedMessage({ provider: PROVIDER, sessionId: appSessionId, ...fields }));
  // Growing rows: reasoning as it streams, tool cards while the call is written, a command's output so far
  const live = new OmpLiveStream(appSessionId, (msg) => {
    if (msg.kind === 'error') {
      state.sawError = true;
    }
    ws.send(msg);
  });

  // A failed attempt's error card waits for the next event: omp retries an overloaded or failing model by itself
  // (auto_retry_start), and then the card would sit above the reply that follows. Any other event, or the end of
  // the run, shows it.
  let heldErrors = null;
  const showHeldErrors = () => {
    const held = heldErrors;
    heldErrors = null;
    for (const msg of held || []) {
      state.sawError = true;
      ws.send(msg);
    }
  };

  const handleEvent = (event) => {
    if (event && event.type === 'auto_retry_start') {
      heldErrors = null;
      state.lastErrorMessage = '';
      // the same status row as Claude Code's api_retry: "Gateway error 503 · retrying (2/10) in 8s"
      send({ kind: 'status', text: 'model_retry', retry: readOmpRetry(event), canInterrupt: true });
      return;
    }
    showHeldErrors();
    if (event && event.type === 'message_end' && event.message && event.message.role === 'assistant') {
      const usage = readUsage(event.message);
      if (usage) {
        state.lastUsage = usage;
        // the context meter follows the run, not only its end
        send({ kind: 'status', text: 'token_budget', tokenBudget: usage });
      }
      if (event.message.stopReason === 'error' && typeof event.message.errorMessage === 'string') {
        state.lastErrorMessage = event.message.errorMessage;
      }
    }
    try {
      if (live.handle(event)) {
        return;
      }
      for (const msg of context.normalizeMessage(event, appSessionId)) {
        if (msg.kind === 'error' && event.type === 'message_end') {
          (heldErrors ||= []).push(msg);
          continue;
        }
        if (msg.kind === 'error') {
          state.sawError = true;
        }
        ws.send(msg);
      }
    } catch (error) {
      send({ kind: 'error', content: error instanceof Error ? error.message : String(error) });
    }
  };

  const handleLine = (line) => {
    if (!line.trim()) {
      return;
    }
    let event;
    try {
      event = JSON.parse(line);
    } catch {
      send({ kind: 'stream_delta', content: stripAnsiSequences(line) + '\n' });
      return;
    }
    handleEvent(event);
  };

  /** Ends the run: `code` 0 is success; `errorText` is shown unless omp already reported an error. */
  const finish = (code, errorText) => {
    if (state.finished) {
      return;
    }
    state.finished = true;
    showHeldErrors();
    live.finish(state.aborted || code !== 0);
    cancelOmpDialogs(appSessionId, state.aborted ? 'aborted' : 'turn ended');
    if (state.lastUsage) {
      send({ kind: 'status', text: 'token_budget', tokenBudget: state.lastUsage });
    }
    if (code !== 0 && !state.aborted && !state.sawError && errorText) {
      send({ kind: 'error', content: errorText });
    }
    // abort-session sends the aborted `complete` itself
    if (!state.aborted) {
      ws.send(createCompleteMessage({ provider: PROVIDER, sessionId: appSessionId, exitCode: code }));
    }
    const notifyBase = { userId: ws?.userId || null, provider: PROVIDER, sessionId: appSessionId, sessionName: sessionSummary };
    if (code === 0 && !state.lastErrorMessage) {
      notifyRunStopped({ ...notifyBase, stopReason: state.aborted ? 'aborted' : 'completed' });
    } else if (!state.aborted) {
      notifyRunFailed({ ...notifyBase, error: state.lastErrorMessage || errorText || `omp exited with code ${code}` });
    }
  };

  return { state, send, handleEvent, handleLine, finish, appSessionId, live, ws, sessionSummary };
}

// ---------------------------------------------------------------------------
// omp's dialogs (tool approvals, selects, confirms, ask) as the chat's permission prompt
// ---------------------------------------------------------------------------

/** Dialogs waiting for the person, by request id (omp's dialog id). */
const pendingOmpDialogs = new Map();

/** The option of an approval select that a decision picks; undefined: none fits (the dialog is cancelled). */
function pickApprovalOption(options, decision) {
  const list = Array.isArray(options) ? options.map(String) : [];
  if (!decision?.allow) {
    return list.find((option) => /^(deny|reject|no)\b/i.test(option));
  }
  if (decision.rememberEntry) {
    const remembered = list.find((option) => /session|always/i.test(option));
    if (remembered) {
      return remembered;
    }
  }
  return list.find((option) => /^(approve|allow|yes)\b/i.test(option)) ?? list[0];
}

/** The answer a select of plain choices gets from the question panel's answers (keyed by question text). */
function readChosenLabels(decision, question, labels) {
  const answers = decision?.updatedInput && typeof decision.updatedInput === 'object' ? decision.updatedInput.answers : null;
  const raw = answers && typeof answers[question] === 'string' ? answers[question] : '';
  const chosen = raw.split(', ').map((part) => part.trim()).filter(Boolean);
  return {
    selected: chosen.filter((label) => labels.includes(label)),
    custom: chosen.filter((label) => !labels.includes(label)).join(', '),
  };
}

/**
 * Shows one omp dialog in the chat: `respond(payload)` sends omp its `extension_ui_response` (without type and
 * id). Returns false for a dialog the chat cannot show, which the caller answers `cancelled`.
 */
function openOmpDialog(event, reporter, respond) {
  if (!reporter || reporter.state.finished) {
    return false;
  }
  const requestId = String(event.id);
  const sessionId = reporter.appSessionId;
  let toolName;
  let input;
  let toAnswer;

  if (event.method === 'select' && event.plan && typeof event.plan === 'object') {
    // omp-host's plan approval (omp's plan mode): the chat's plan card with Build / Revise
    const plan = typeof event.plan.content === 'string' ? event.plan.content : '';
    const options = (Array.isArray(event.options) ? event.options : []).map(String);
    const call = reporter.live.showPlan?.(plan);
    toolName = 'ExitPlanMode';
    input = call?.toolInput ?? { plan };
    toAnswer = (decision) => {
      if (decision?.allow && options[0]) {
        return { value: options[0] };
      }
      // Revise: the plan card's message is a fixed text, so omp asks the person what to change (omp-host)
      return options[1] ? { value: options[1] } : { cancelled: true };
    };
  } else if (event.method === 'select' && event.approval) {
    const ompName = readApprovalToolName(event.title);
    const call = reporter.live.pendingToolCall(ompName);
    toolName = call?.toolName ?? mapOmpToolCall(ompName, {}).toolName;
    input = call?.toolInput ?? { description: String(event.title || '') };
    toAnswer = (decision) => {
      const value = pickApprovalOption(event.options, decision);
      return value ? { value } : { cancelled: true };
    };
  } else if (event.method === 'select') {
    const question = String(event.title || 'Choose an option');
    const labels = (Array.isArray(event.options) ? event.options : []).map(String);
    toolName = 'AskUserQuestion';
    input = { questions: [{ question, header: 'omp', options: labels.map((label) => ({ label })), multiSelect: false }] };
    toAnswer = (decision) => {
      const { selected } = readChosenLabels(decision, question, labels);
      return decision?.allow && selected[0] ? { value: selected[0] } : { cancelled: true };
    };
  } else if (event.method === 'ask' && Array.isArray(event.questions)) {
    const questions = event.questions.map((q) => ({
      id: String(q.id),
      question: String(q.question || ''),
      header: String(q.header || 'Question'),
      options: (Array.isArray(q.options) ? q.options : []).map((o) => ({ label: String(o.label), description: o.description })),
      multiSelect: q.multi === true,
    }));
    toolName = 'AskUserQuestion';
    input = { questions: questions.map(({ id: _id, ...rest }) => rest) };
    toAnswer = (decision) => {
      if (!decision?.allow) {
        return { cancelled: true };
      }
      return {
        answers: questions.map((q) => {
          const { selected, custom } = readChosenLabels(decision, q.question, q.options.map((o) => o.label));
          return { id: q.id, selectedOptions: selected, ...(custom ? { customInput: custom } : {}) };
        }),
      };
    };
  } else if (event.method === 'confirm') {
    toolName = 'Confirm';
    input = { title: event.title, message: event.message };
    toAnswer = (decision) => ({ confirmed: Boolean(decision?.allow) });
  } else {
    return false;
  }

  const context = { engine: 'omp', method: event.method, title: event.title, options: event.options };
  const receivedAt = new Date();
  pendingOmpDialogs.set(requestId, {
    sessionId,
    toolName,
    input,
    context,
    receivedAt,
    reporter,
    answer(decision) {
      pendingOmpDialogs.delete(requestId);
      respond(toAnswer(decision));
      reporter.send({ kind: 'permission_resolved', requestId });
    },
    cancel(reason) {
      pendingOmpDialogs.delete(requestId);
      respond({ cancelled: true });
      reporter.send({ kind: 'permission_cancelled', requestId, reason });
    },
  });
  reporter.send({ kind: 'permission_request', requestId, toolName, input, context });
  notifyUserIfEnabled({
    userId: reporter.ws?.userId || null,
    writer: reporter.ws,
    event: createNotificationEvent({
      provider: PROVIDER,
      sessionId,
      kind: 'action_required',
      code: 'permission.required',
      meta: { toolName, sessionName: reporter.sessionSummary },
      severity: 'warning',
      requiresUserAction: true,
      dedupeKey: `omp:permission:${sessionId}:${requestId}`,
    }),
  });
  return true;
}

/** omp withdrew a dialog (it timed out, or the run moved on). */
function withdrawOmpDialog(targetId) {
  const dialog = pendingOmpDialogs.get(String(targetId));
  if (dialog) {
    pendingOmpDialogs.delete(String(targetId));
    dialog.reporter.send({ kind: 'permission_cancelled', requestId: String(targetId), reason: 'withdrawn' });
  }
}

/** Every dialog of a chat whose turn ended is answered `cancelled`. */
function cancelOmpDialogs(sessionId, reason) {
  for (const dialog of [...pendingOmpDialogs.values()]) {
    if (dialog.sessionId === sessionId) {
      dialog.cancel(reason);
    }
  }
}

/** A person answered a prompt in the chat (`chat.permission-response`). */
function resolveOmpDialog(requestId, decision) {
  pendingOmpDialogs.get(requestId)?.answer(decision);
}

/** Open prompts of a chat, for `chat.subscribe` after a reload. */
function listPendingOmpDialogs(sessionId) {
  return [...pendingOmpDialogs.entries()]
    .filter(([, dialog]) => dialog.sessionId === sessionId)
    .map(([requestId, dialog]) => ({
      requestId,
      toolName: dialog.toolName,
      input: dialog.input,
      context: dialog.context,
      sessionId,
      receivedAt: dialog.receivedAt,
    }));
}

/** omp's `extension_ui_request`: a dialog goes to the chat; anything else (status, widgets) is not drawn. */
function handleOmpUiRequest(event, reporter, respond) {
  if (event.method === 'cancel') {
    withdrawOmpDialog(event.targetId);
    return;
  }
  // an error notice from one of paas's omp extensions (paas-loop-guard stopping a looping reply) as the chat's error
  // card; other notices (status lines, /paas-* command output) are not drawn
  if (event.method === 'notify') {
    const message = typeof event.message === 'string' ? event.message : '';
    // paas-claude-hooks reports each run of the person's hooks as `paas-hook {json}`: a hook marker row (running,
    // then what it did, under the same id), the same row the transcript entry it also writes gives on reload
    if (message.startsWith('paas-hook {')) {
      let data = null;
      try {
        data = JSON.parse(message.slice('paas-hook '.length));
      } catch {}
      const hook = data && typeof data === 'object' ? readOmpHookInfo(data) : null;
      if (hook && reporter && !reporter.state.finished) {
        reporter.send({ kind: 'hook', id: `hook_${typeof data.id === 'string' && data.id ? data.id : Date.now()}`, hook, upsert: true });
      }
      return;
    }
    if (event.notifyType === 'error' && /^paas-[\w-]+: /.test(message) && reporter && !reporter.state.finished) {
      reporter.state.sawError = true;
      reporter.send({ kind: 'error', content: message.replace(/^paas-[\w-]+: /, '') });
    }
    return;
  }
  if (!DIALOG_METHODS.has(event.method) || typeof event.id !== 'string') {
    return;
  }
  if (!openOmpDialog(event, reporter, respond)) {
    respond({ cancelled: true });
  }
}

// ---------------------------------------------------------------------------
// Long-lived omp processes (`--mode rpc`)
// ---------------------------------------------------------------------------

/** One chat's omp process: started once, then fed one prompt per message. */
class OmpWorker {
  constructor({ providerSessionId, cwd, fingerprint, args }) {
    this.providerSessionId = providerSessionId;
    this.fingerprint = fingerprint;
    this.thinkingLevel = null;
    this.turn = null;
    /** The reporter of the last turn: background work omp finishes after a prompt still reaches that chat. */
    this.lastReporter = null;
    this.lastUsedAt = Date.now();
    this.idleTimer = null;
    this.exited = false;
    this.exitError = '';
    this.stderrTail = '';
    this.queue = Promise.resolve();
    this.turnCounter = 0;
    /** Messages taken and not finished (running or queued): such a process is never evicted. */
    this.pending = 0;

    this.proc = spawnFunction(resolveOmpBinary(), args, { cwd, stdio: ['pipe', 'pipe', 'pipe'], env: buildOmpEnv() });
    this.ready = new Promise((resolve, reject) => {
      this.resolveReady = resolve;
      this.rejectReady = reject;
    });
    // A start that never finishes is a failed start
    this.readyTimer = setTimeout(() => {
      this.rejectReady(new Error('omp did not start within 90 s'));
      this.stop();
    }, READY_TIMEOUT_MS);
    this.ready.catch(() => {});

    const reader = lineReader((line) => this.onLine(line));
    this.proc.stdout.on('data', (data) => reader.push(data));
    this.proc.stderr.on('data', (data) => {
      // omp prints startup progress and warnings on stderr; keep the end of it for a failed run only
      this.stderrTail = (this.stderrTail + stripAnsiSequences(data.toString())).slice(-4000);
    });
    this.proc.stdin.on('error', () => {
      // the process is gone; its 'close' reports it
    });
    this.proc.on('error', (error) => this.onExit(null, error));
    this.proc.on('close', (code) => {
      reader.flush();
      this.onExit(code, null);
    });
  }

  write(command) {
    if (this.exited || !this.proc.stdin.writable) {
      return false;
    }
    this.proc.stdin.write(JSON.stringify(command) + '\n');
    return true;
  }

  onLine(line) {
    if (!line.trim()) {
      return;
    }
    let event;
    try {
      event = JSON.parse(line);
    } catch {
      this.turn?.reporter.handleLine(line);
      return;
    }
    if (!event || typeof event !== 'object') {
      return;
    }
    switch (event.type) {
      case 'ready':
        clearTimeout(this.readyTimer);
        this.write(EVENT_FILTER);
        this.write(ASK_DIALOG);
        this.resolveReady();
        return;
      case 'extension_ui_request':
        handleOmpUiRequest(event, this.turn?.reporter, (answer) => {
          this.write({ type: 'extension_ui_response', id: event.id, ...answer });
        });
        return;
      case 'response':
        // A prompt omp refused outright (bad arguments, already streaming ...) never gets a prompt_result
        if (event.success === false && this.turn && event.id === this.turn.id) {
          this.endTurn(1, typeof event.error === 'string' ? event.error : 'omp refused the message');
        }
        return;
      case 'prompt_result':
        if (this.turn && event.id === this.turn.id) {
          const failed = event.status === 'error';
          this.endTurn(failed ? 1 : 0, failed ? event.error?.message || 'omp reported an error' : undefined);
        }
        return;
      default:
        (this.turn?.reporter || this.lastReporter)?.handleEvent(event);
    }
  }

  onExit(code, error) {
    if (this.exited) {
      return;
    }
    this.exited = true;
    clearTimeout(this.readyTimer);
    clearTimeout(this.idleTimer);
    if (workers.get(this.providerSessionId) === this) {
      workers.delete(this.providerSessionId);
    }
    if (error) {
      this.exitError = error.code === 'ENOENT'
        ? 'omp is not installed on this VM (the administrator installs it with install.sh --omp-url ...)'
        : error.message;
    } else {
      this.exitError = this.stderrTail.trim().split('\n').slice(-8).join('\n') || `omp exited with code ${code}`;
    }
    this.rejectReady(new Error(this.exitError));
    if (this.turn) {
      this.endTurn(typeof code === 'number' && code !== 0 ? code : 1, this.exitError);
    }
  }

  /** Runs one message; resolves when omp settles it (or the process ends). Messages of one chat take turns. */
  run(message, { reporter, effort, appSessionId }) {
    this.pending++;
    const result = this.queue
      .then(() => this.runNow(message, { reporter, effort, appSessionId }))
      .finally(() => {
        this.pending--;
      });
    this.queue = result.catch(() => {});
    return result;
  }

  /** Starts one message; the promise settles when the turn ends, even if omp is still starting then. */
  runNow(message, { reporter, effort, appSessionId }) {
    clearTimeout(this.idleTimer);
    this.lastUsedAt = Date.now();
    const id = `msg-${++this.turnCounter}`;
    const done = new Promise((resolve) => {
      this.turn = { id, reporter, appSessionId, resolve, abortTimer: null, sent: false };
    });
    activeTurns.set(appSessionId, this);
    this.ready.then(
      () => {
        if (this.turn?.id !== id) {
          return; // aborted or ended while omp was starting
        }
        const level = validThinkingLevel(effort);
        if (level && level !== this.thinkingLevel) {
          this.write({ type: 'set_thinking_level', level });
          this.thinkingLevel = level;
        }
        if (this.write({ id, type: 'prompt', message })) {
          this.turn.sent = true;
        } else {
          this.endTurn(1, this.exitError || 'omp is not running');
        }
      },
      (error) => {
        if (this.turn?.id === id) {
          this.endTurn(1, error instanceof Error ? error.message : String(error));
        }
      },
    );
    return done;
  }

  endTurn(code, errorText) {
    const turn = this.turn;
    if (!turn) {
      return;
    }
    this.turn = null;
    clearTimeout(turn.abortTimer);
    if (activeTurns.get(turn.appSessionId) === this) {
      activeTurns.delete(turn.appSessionId);
    }
    this.lastReporter = turn.reporter;
    this.lastUsedAt = Date.now();
    turn.reporter.finish(code, errorText);
    turn.resolve(code);
    if (!this.exited) {
      this.idleTimer = setTimeout(() => this.stop(), IDLE_MS);
      this.idleTimer.unref?.();
      // `pending` still counts this turn until its promise settles: look again once it has
      queueMicrotask(() => setImmediate(enforceWarmProcessCap));
    }
  }

  /** Cancels the running message with omp's own `abort`; the process stays for the next message. */
  abort() {
    const turn = this.turn;
    if (!turn) {
      return false;
    }
    turn.reporter.state.aborted = true;
    // Still starting, the prompt not sent yet: nothing to cancel in omp; the started process stays for the next message
    if (!turn.sent || !this.write({ type: 'abort' })) {
      this.endTurn(0);
      return true;
    }
    // omp settles an aborted prompt within milliseconds; one that does not is stopped
    turn.abortTimer = setTimeout(() => {
      if (this.turn === turn) {
        this.stop();
        this.endTurn(0);
      }
    }, ABORT_GRACE_MS);
    return true;
  }

  /** Ends the process: stdin closed lets omp flush its session, SIGTERM follows if it lingers. */
  stop() {
    if (workers.get(this.providerSessionId) === this) {
      workers.delete(this.providerSessionId);
    }
    clearTimeout(this.idleTimer);
    if (this.exited) {
      return;
    }
    try {
      this.proc.stdin.end();
    } catch {
      // already closed
    }
    const term = setTimeout(() => {
      if (!this.exited) {
        this.proc.kill('SIGTERM');
      }
    }, 2_000);
    term.unref?.();
  }
}

/** Keeps at most MAX_WARM_PROCESSES processes: idle ones go first, least recently used first. */
function enforceWarmProcessCap() {
  if (workers.size <= MAX_WARM_PROCESSES) {
    return;
  }
  const idle = [...workers.values()].filter((w) => w.pending === 0).sort((a, b) => a.lastUsedAt - b.lastUsedAt);
  for (const worker of idle) {
    if (workers.size <= MAX_WARM_PROCESSES) {
      break;
    }
    worker.stop();
  }
}

/** The chat's process, started (again) when it has none or its settings changed. */
function acquireWorker({ providerSessionId, cwd, model, effort, permissionMode }) {
  const fingerprint = JSON.stringify([cwd, model || 'default', resolveOmpPermissionArgs(permissionMode)]);
  const existing = workers.get(providerSessionId);
  if (existing && !existing.exited && existing.fingerprint === fingerprint) {
    return existing;
  }
  // A changed folder, model or permission mode means another omp command line: start over (the session file stays)
  existing?.stop();
  const worker = new OmpWorker({
    providerSessionId,
    cwd,
    fingerprint,
    args: buildOmpRpcArgs({ providerSessionId, model, effort, permissionMode }),
  });
  worker.thinkingLevel = validThinkingLevel(effort);
  workers.set(providerSessionId, worker);
  return worker;
}

// ---------------------------------------------------------------------------
// One omp-host process for all chats (OMP_HOST, the default)
// ---------------------------------------------------------------------------

/** The running host, or null. */
let host = null;
/** Until then chats use one process each: the host could not start. */
let hostDisabledUntil = 0;
/** Chats open in the host, by omp session id. */
const hostChats = new Map();

/** The omp-host process: commands in, events of every chat out, routed by "sid". */
class OmpHost {
  constructor() {
    this.exited = false;
    this.exitError = '';
    this.stderrTail = '';
    this.idleTimer = null;
    this.proc = spawnFunction(resolveOmpHostBinary(), ['--offline', '--no-title'], {
      cwd: os.homedir(),
      stdio: ['pipe', 'pipe', 'pipe'],
      env: buildOmpEnv(),
    });
    this.ready = new Promise((resolve, reject) => {
      this.resolveReady = resolve;
      this.rejectReady = reject;
    });
    this.readyTimer = setTimeout(() => {
      this.rejectReady(new Error('omp-host did not start within 90 s'));
      this.stop();
    }, READY_TIMEOUT_MS);
    this.ready.catch(() => {});

    const reader = lineReader((line) => this.onLine(line));
    this.proc.stdout.on('data', (data) => reader.push(data));
    this.proc.stderr.on('data', (data) => {
      this.stderrTail = (this.stderrTail + stripAnsiSequences(data.toString())).slice(-4000);
    });
    this.proc.stdin.on('error', () => {
      // the process is gone; its 'close' reports it
    });
    this.proc.on('error', (error) => this.onExit(null, error));
    this.proc.on('close', (code, signal) => {
      reader.flush();
      this.onExit(code, null, signal);
    });
  }

  write(command) {
    if (this.exited || !this.proc.stdin.writable) {
      return false;
    }
    this.proc.stdin.write(JSON.stringify(command) + '\n');
    return true;
  }

  onLine(line) {
    if (!line.trim()) {
      return;
    }
    let event;
    try {
      event = JSON.parse(line);
    } catch {
      return; // the host prints only JSON on stdout; anything else is noise
    }
    if (!event || typeof event !== 'object') {
      return;
    }
    if (event.type === 'ready') {
      clearTimeout(this.readyTimer);
      this.resolveReady();
      return;
    }
    const chat = typeof event.sid === 'string' ? hostChats.get(event.sid) : null;
    if (chat && chat.host === this) {
      chat.onEvent(event);
    }
  }

  onExit(code, error, signal) {
    if (this.exited) {
      return;
    }
    this.exited = true;
    clearTimeout(this.readyTimer);
    clearTimeout(this.idleTimer);
    if (host === this) {
      host = null;
    }
    if (error) {
      this.exitError = error.code === 'ENOENT' ? 'omp-host is not installed' : error.message;
    } else {
      this.exitError = this.stderrTail.trim().split('\n').slice(-8).join('\n')
        || (signal ? `omp-host was stopped (${signal})` : `omp-host exited with code ${code}`);
    }
    this.rejectReady(new Error(this.exitError));
    for (const chat of [...hostChats.values()]) {
      if (chat.host === this) {
        chat.onHostExit(typeof code === 'number' && code !== 0 ? code : 1, this.exitError);
      }
    }
  }

  /** No chat left open: the process goes after IDLE_MS, giving its memory back. */
  scheduleIdleExit() {
    clearTimeout(this.idleTimer);
    const hasChats = () => [...hostChats.values()].some((chat) => chat.host === this);
    if (hasChats()) {
      return;
    }
    // checked again when it fires: a prewarm's timer may be set while a chat is opening
    this.idleTimer = setTimeout(() => {
      if (!hasChats()) {
        this.stop();
      }
    }, IDLE_MS);
    this.idleTimer.unref?.();
  }

  /** stdin closed: the host flushes every session and exits; SIGTERM follows if it lingers. */
  stop() {
    if (host === this) {
      host = null;
    }
    clearTimeout(this.idleTimer);
    if (this.exited) {
      return;
    }
    try {
      this.proc.stdin.end();
    } catch {
      // already closed
    }
    const term = setTimeout(() => {
      if (!this.exited) {
        this.proc.kill('SIGTERM');
      }
    }, 10_000);
    term.unref?.();
  }
}

/** The running host, started when there is none; null when it cannot start (chats then use one process each). */
async function ensureHost() {
  if (!HOST_ENABLED || Date.now() < hostDisabledUntil) {
    return null;
  }
  if (!host || host.exited) {
    host = new OmpHost();
  }
  const current = host;
  try {
    await current.ready;
    clearTimeout(current.idleTimer);
    return current;
  } catch (error) {
    hostDisabledUntil = Date.now() + HOST_RETRY_MS;
    console.warn(`[omp] omp-host unavailable, one omp process per chat for now: ${error instanceof Error ? error.message : error}`);
    current.stop();
    return null;
  }
}

/** One chat's session inside the host; the same surface as OmpWorker for runOmp, abort and the warm cap. */
class OmpHostChat {
  constructor({ host: owner, providerSessionId, cwd, fingerprint, model, effort, permissionMode, fresh }) {
    this.host = owner;
    this.providerSessionId = providerSessionId;
    this.fingerprint = fingerprint;
    this.thinkingLevel = validThinkingLevel(effort);
    this.turn = null;
    this.lastReporter = null;
    this.lastUsedAt = Date.now();
    this.idleTimer = null;
    this.exited = false;
    this.exitError = '';
    this.queue = Promise.resolve();
    this.turnCounter = 0;
    this.pending = 0;
    this.opened = new Promise((resolve, reject) => {
      this.resolveOpened = resolve;
      this.rejectOpened = reject;
    });
    this.opened.catch(() => {});
    const open = { type: 'open', sid: providerSessionId, cwd };
    if (fresh) {
      open.fresh = true; // an id made up for a new chat: the host need not look for its transcript
    }
    if (model && model !== 'default') {
      open.model = model;
    }
    if (this.thinkingLevel) {
      open.thinking = this.thinkingLevel;
    }
    const approval = resolveHostApprovalMode(permissionMode);
    if (approval) {
      open.approval = approval;
    }
    // What the live stream draws and the structured ask dialog, per chat (rpc mode: set_event_filter, set_ask_dialog)
    open.events = EVENT_FILTER.events;
    open.messageUpdates = EVENT_FILTER.messageUpdates;
    open.askDialog = ASK_DIALOG.enabled;
    if (!owner.write(open)) {
      this.onHostExit(1, owner.exitError || 'omp-host is not running');
    }
  }

  onEvent(event) {
    switch (event.type) {
      case 'opened':
        this.resolveOpened();
        return;
      case 'open_error':
        this.exitError = typeof event.error === 'string' ? event.error : 'omp could not open the chat';
        this.rejectOpened(new Error(this.exitError));
        this.close(false);
        return;
      case 'prompt_result':
        if (this.turn && event.id === this.turn.id) {
          const failed = event.status === 'error';
          this.endTurn(failed ? 1 : 0, failed ? event.error?.message || 'omp reported an error' : undefined);
        }
        return;
      case 'closed':
        return;
      case 'extension_ui_request':
        // the chat's dialogs (approvals, selects, confirms, ask); the answer goes back tagged with the chat
        handleOmpUiRequest(event, this.turn?.reporter, (answer) => {
          this.host.write({ type: 'extension_ui_response', sid: this.providerSessionId, id: event.id, ...answer });
        });
        return;
      default: {
        // the native omp event, minus the routing field
        const { sid: _sid, ...rest } = event;
        (this.turn?.reporter || this.lastReporter)?.handleEvent(rest);
      }
    }
  }

  onHostExit(code, errorText) {
    if (this.exited) {
      return;
    }
    this.exitError = errorText;
    this.rejectOpened(new Error(errorText));
    this.close(false);
    if (this.turn) {
      this.endTurn(code, errorText);
    }
  }

  run(message, { reporter, effort, appSessionId, plan, editFrom }) {
    this.pending++;
    const result = this.queue
      .then(() => this.runNow(message, { reporter, effort, appSessionId, plan, editFrom }))
      .finally(() => {
        this.pending--;
      });
    this.queue = result.catch(() => {});
    return result;
  }

  runNow(message, { reporter, effort, appSessionId, plan, editFrom }) {
    clearTimeout(this.idleTimer);
    this.lastUsedAt = Date.now();
    const id = `msg-${++this.turnCounter}`;
    const done = new Promise((resolve) => {
      this.turn = { id, reporter, appSessionId, resolve, abortTimer: null, sent: false };
    });
    activeTurns.set(appSessionId, this);
    if (this.exited) {
      this.endTurn(1, this.exitError || 'omp-host is not running');
      return done;
    }
    this.opened.then(
      () => {
        if (this.turn?.id !== id) {
          return; // aborted while the chat was opening
        }
        const level = validThinkingLevel(effort);
        if (level && level !== this.thinkingLevel) {
          this.host.write({ type: 'set_thinking_level', sid: this.providerSessionId, level });
          this.thinkingLevel = level;
        }
        // omp's own plan mode, per message (omp-host's setPlanMode)
        const prompt = { type: 'prompt', sid: this.providerSessionId, id, message, plan: plan === true };
        if (editFrom) {
          prompt.editFrom = editFrom;
        }
        if (this.host.write(prompt)) {
          this.turn.sent = true;
        } else {
          this.endTurn(1, this.host.exitError || 'omp-host is not running');
        }
      },
      (error) => {
        if (this.turn?.id === id) {
          this.endTurn(1, error instanceof Error ? error.message : String(error));
        }
      },
    );
    return done;
  }

  endTurn(code, errorText) {
    const turn = this.turn;
    if (!turn) {
      return;
    }
    this.turn = null;
    clearTimeout(turn.abortTimer);
    if (activeTurns.get(turn.appSessionId) === this) {
      activeTurns.delete(turn.appSessionId);
    }
    this.lastReporter = turn.reporter;
    this.lastUsedAt = Date.now();
    turn.reporter.finish(code, errorText);
    turn.resolve(code);
    if (!this.exited) {
      this.idleTimer = setTimeout(() => this.stop(), IDLE_MS);
      this.idleTimer.unref?.();
      queueMicrotask(() => setImmediate(enforceHostChatCap));
    }
  }

  /** omp's own abort for this chat only; the host and the other chats go on. */
  abort() {
    const turn = this.turn;
    if (!turn) {
      return false;
    }
    turn.reporter.state.aborted = true;
    if (!turn.sent || !this.host.write({ type: 'abort', sid: this.providerSessionId })) {
      this.endTurn(0);
      return true;
    }
    // a chat that does not settle is closed in the host (the transcript stays); the next message reopens it
    turn.abortTimer = setTimeout(() => {
      if (this.turn === turn) {
        this.close(true);
        this.endTurn(0);
      }
    }, ABORT_GRACE_MS);
    return true;
  }

  /** Closes the chat's session in the host (omp flushes its transcript); `tell` false when the host knows. */
  close(tell = true) {
    clearTimeout(this.idleTimer);
    if (hostChats.get(this.providerSessionId) === this) {
      hostChats.delete(this.providerSessionId);
    }
    if (!this.exited) {
      this.exited = true;
      if (tell) {
        this.host.write({ type: 'close', sid: this.providerSessionId });
      }
    }
    this.host.scheduleIdleExit();
  }

  stop() {
    this.close(true);
  }
}

/** Keeps at most HOST_MAX_IDLE_CHATS chats open in the host: idle ones close first, least recently used first. */
function enforceHostChatCap() {
  const idle = [...hostChats.values()].filter((c) => c.pending === 0).sort((a, b) => a.lastUsedAt - b.lastUsedAt);
  for (const chat of idle) {
    if (hostChats.size <= HOST_MAX_IDLE_CHATS) {
      break;
    }
    chat.stop();
  }
}

/** The chat's session in the host, opened (again) when it has none or its folder, model or approval changed. */
function acquireHostChat(owner, { providerSessionId, cwd, model, effort, permissionMode, fresh }) {
  const fingerprint = JSON.stringify([cwd, model || 'default', resolveHostApprovalMode(permissionMode) || '']);
  const existing = hostChats.get(providerSessionId);
  if (existing && !existing.exited && existing.host === owner && existing.fingerprint === fingerprint) {
    return existing;
  }
  // Another folder, model or approval mode: close and reopen (the transcript stays), as the per-process path
  // starts another process. The host opens the new session once the old one is closed.
  existing?.stop();
  if (lastPrewarm.cwd === cwd) {
    lastPrewarm.at = 0; // the host gives this chat the folder's spare: the next prewarm makes another
  }
  const chat = new OmpHostChat({
    host: owner, providerSessionId, cwd, fingerprint, model, effort, permissionMode, fresh: fresh && !existing,
  });
  hostChats.set(providerSessionId, chat);
  return chat;
}

/** The folder last prewarmed, when, and in which host. */
let lastPrewarm = { cwd: '', at: 0, host: null };

/**
 * Gets the person's omp ready before their first message: starts the host if none runs and has it make a spare
 * session for the chat's folder. `providerSessionId`: the chat on screen, if it has one; when its session is open
 * in the host already there is nothing to warm. Returns at once (the host starts in the background); false when
 * there is no host to warm (OMP_HOST=0, OMP_RPC=0, OMP_PREWARM=0, or it could not start lately).
 */
function prewarmOmp({ projectPath, cwd, providerSessionId } = {}) {
  const workingDir = typeof cwd === 'string' && cwd ? cwd : typeof projectPath === 'string' ? projectPath : '';
  if (!HOST_ENABLED || !PREWARM_ENABLED || Date.now() < hostDisabledUntil || !path.isAbsolute(workingDir)) {
    return false;
  }
  const open = providerSessionId ? hostChats.get(providerSessionId) : null;
  if (open && !open.exited && open.host === host) {
    return true;
  }
  // the spare asked for lately is still there (a chat's open takes it: see acquireHostChat)
  if (lastPrewarm.cwd === workingDir && lastPrewarm.host && lastPrewarm.host === host && !host.exited
      && Date.now() - lastPrewarm.at < PREWARM_REPEAT_MS) {
    return true;
  }
  installShutdownHook();
  lastPrewarm = { cwd: workingDir, at: Date.now(), host: null };
  void ensureHost().then((owner) => {
    if (!owner) {
      return;
    }
    lastPrewarm.host = owner;
    owner.write({ type: 'prewarm', cwd: workingDir });
    // no chat yet: the host exits after IDLE_MS unless one comes (ensureHost cleared the timer)
    owner.scheduleIdleExit();
  }).catch(() => {});
  return true;
}

let shutdownHookInstalled = false;
function installShutdownHook() {
  if (shutdownHookInstalled) {
    return;
  }
  shutdownHookInstalled = true;
  // omp also exits by itself when its stdin closes, which happens when this server dies
  process.once('exit', () => {
    for (const worker of workers.values()) {
      try {
        worker.proc.kill('SIGTERM');
      } catch {
        // gone already
      }
    }
    try {
      host?.proc.kill('SIGTERM');
    } catch {
      // gone already
    }
  });
}

async function runOmp(command, options = {}, ws, context) {
  if (!PERSISTENT) {
    return spawnOmpOnce(command, options, ws, context);
  }
  installShutdownHook();
  const providerSessionIdFromRow = context.resolveProviderSessionId(options.sessionId);
  const resolvedModel = await context.resolveResumeModel(options.sessionId, options.model);
  const { sessionId, projectPath, cwd, effort, sessionSummary, images, files } = options;
  const permissionMode = effectiveOmpPermissionMode(options.permissionMode, options.toolsSettings);
  const workingDir = cwd || projectPath || process.cwd();
  // A new chat: the id omp will create its session under. Lowercase UUID, as `--session-id` requires.
  const providerSessionId = providerSessionIdFromRow || randomUUID();

  if (ws.setSessionId && typeof ws.setSessionId === 'function') {
    ws.setSessionId(providerSessionId);
  }
  if (!providerSessionIdFromRow) {
    ws.send(createNormalizedMessage({
      kind: 'session_created',
      newSessionId: providerSessionId,
      sessionId: providerSessionId,
      provider: PROVIDER,
    }));
  }

  const reporter = createTurnReporter({ ws, context, sessionId, providerSessionId, sessionSummary });
  const message = appendFilesInputTag(appendImagesInputTag(command?.trim() || '', images), files);
  const chatOptions = {
    providerSessionId, cwd: workingDir, model: resolvedModel, effort, permissionMode, fresh: !providerSessionIdFromRow,
  };

  let worker;
  try {
    // The person's one omp-host when it runs (or can start); else this chat's own omp process
    const owner = await ensureHost();
    if (owner) {
      workers.get(providerSessionId)?.stop();
      worker = acquireHostChat(owner, chatOptions);
    } else {
      hostChats.get(providerSessionId)?.stop();
      worker = acquireWorker(chatOptions);
    }
  } catch (error) {
    reporter.finish(1, error instanceof Error ? error.message : String(error));
    throw error;
  }
  // An edited message (chat.edit-send): omp-host rewinds past the edited user entry, then sends the new text
  const editFrom = typeof options.resumeAnchorId === 'string' && options.resumeAnchorId ? options.resumeAnchorId : undefined;
  if (editFrom && !(worker instanceof OmpHostChat)) {
    reporter.finish(1, 'Editing a sent message needs omp-host (OMP_HOST=0 is set)');
    throw new Error('Editing a sent message needs omp-host');
  }
  const running = worker.run(message, {
    reporter, effort, appSessionId: reporter.appSessionId, plan: permissionMode === 'plan', editFrom,
  });
  // Over the cap, idle chats make room for this one
  if (worker instanceof OmpHostChat) {
    enforceHostChatCap();
  } else {
    enforceWarmProcessCap();
  }
  const code = await running;
  if (code !== 0 && !reporter.state.aborted) {
    throw new Error(reporter.state.lastErrorMessage || worker.exitError || `omp exited with code ${code}`);
  }
}

// ---------------------------------------------------------------------------
// One process per message (OMP_RPC=0)
// ---------------------------------------------------------------------------

async function spawnOmpOnce(command, options = {}, ws, context) {
  const providerSessionIdFromRow = context.resolveProviderSessionId(options.sessionId);
  const resolvedModel = await context.resolveResumeModel(options.sessionId, options.model);

  return new Promise((resolve, reject) => {
    const { sessionId, projectPath, cwd, effort, sessionSummary, images, files } = options;
    const permissionMode = effectiveOmpPermissionMode(options.permissionMode, options.toolsSettings);
    const workingDir = cwd || projectPath || process.cwd();
    const providerSessionId = providerSessionIdFromRow || randomUUID();
    const processKey = sessionId || providerSessionId;

    if (ws.setSessionId && typeof ws.setSessionId === 'function') {
      ws.setSessionId(providerSessionId);
    }
    if (!providerSessionIdFromRow) {
      ws.send(createNormalizedMessage({
        kind: 'session_created',
        newSessionId: providerSessionId,
        sessionId: providerSessionId,
        provider: PROVIDER,
      }));
    }

    const reporter = createTurnReporter({ ws, context, sessionId, providerSessionId, sessionSummary });
    const prompt = appendFilesInputTag(appendImagesInputTag(command?.trim() || '', images), files);
    const args = buildOmpArgs({ providerSessionId, model: resolvedModel, effort, permissionMode, prompt });

    let ompProcess;
    try {
      ompProcess = spawnFunction(resolveOmpBinary(), args, {
        cwd: workingDir,
        stdio: ['ignore', 'pipe', 'pipe'],
        env: buildOmpEnv(),
      });
    } catch (error) {
      reporter.finish(1, error instanceof Error ? error.message : String(error));
      reject(error);
      return;
    }
    ompProcess.reporter = reporter;
    activeOmpProcesses.set(processKey, ompProcess);

    const reader = lineReader(reporter.handleLine);
    ompProcess.stdout.on('data', (data) => reader.push(data));
    let stderrTail = '';
    ompProcess.stderr.on('data', (data) => {
      stderrTail = (stderrTail + stripAnsiSequences(data.toString())).slice(-4000);
    });

    ompProcess.on('close', async (code) => {
      activeOmpProcesses.delete(processKey);
      reader.flush();
      let errorText;
      if (code !== 0 && !reporter.state.aborted) {
        const installed = await context.isProviderInstalled();
        errorText = installed
          ? (stderrTail.trim().split('\n').slice(-8).join('\n') || `omp exited with code ${code}`)
          : 'omp is not installed on this VM (the administrator installs it with install.sh --omp-url ...)';
      }
      reporter.finish(reporter.state.aborted ? 0 : code, errorText);
      if (code === 0 || reporter.state.aborted) {
        resolve();
      } else {
        reject(new Error(reporter.state.lastErrorMessage || `omp exited with code ${code}`));
      }
    });

    ompProcess.on('error', async (error) => {
      activeOmpProcesses.delete(processKey);
      const installed = await context.isProviderInstalled();
      reporter.finish(1, installed ? error.message : 'omp is not installed on this VM');
      reject(error);
    });
  });
}

function abortOmpSession(sessionId) {
  const worker = activeTurns.get(sessionId);
  if (worker) {
    return worker.abort();
  }
  const proc = activeOmpProcesses.get(sessionId);
  if (!proc) {
    return false;
  }
  // abort-session sends the aborted `complete`; the close handler must not send a second one
  proc.reporter.state.aborted = true;
  proc.kill('SIGTERM');
  activeOmpProcesses.delete(sessionId);
  return true;
}

function isOmpSessionActive(sessionId) {
  return activeTurns.has(sessionId) || activeOmpProcesses.has(sessionId);
}

/** Long-lived omp chats right now (own process or in the host), for diagnostics and tests. */
function listOmpProcesses() {
  return [...workers.values(), ...hostChats.values()].map((w) => ({
    providerSessionId: w.providerSessionId,
    pid: w instanceof OmpHostChat ? w.host.proc.pid : w.proc.pid,
    host: w instanceof OmpHostChat,
    busy: Boolean(w.turn),
    idleMs: w.turn ? 0 : Date.now() - w.lastUsedAt,
  }));
}

export const ompRuntime = {
  prewarm: prewarmOmp,
  run: runOmp,
  abort: abortOmpSession,
  permissions: {
    resolve: resolveOmpDialog,
    listPending: listPendingOmpDialogs,
  },
};

export { runOmp as spawnOmp, abortOmpSession, isOmpSessionActive, listOmpProcesses, prewarmOmp };
