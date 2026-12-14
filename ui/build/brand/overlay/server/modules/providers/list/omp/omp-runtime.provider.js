import { randomUUID } from 'node:crypto';
import fsSync from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import crossSpawn from 'cross-spawn';

import {
  appendFilesInputTag,
  appendImagesInputTag,
} from '@/shared/image-attachments.js';
import { notifyRunFailed, notifyRunStopped } from '@/modules/notifications/index.js';
import { createCompleteMessage, createNormalizedMessage, stripAnsiSequences } from '@/shared/utils.js';

// omp (Oh My Pi, github.com/can1357/oh-my-pi) runs headless, one process per turn:
//   omp -p --mode json --session-id <uuid> [--model <provider/id>] [--thinking <level>] <prompt>
// It writes newline-delimited JSON events (agent_start, message_update, tool_execution_*, agent_end ...)
// and keeps the conversation in ~/.omp/agent/sessions/<cwd>/<time>_<uuid>.jsonl, so the next turn resumes
// with the same --session-id. The session id is minted here, so the app knows it before omp prints anything.

const spawnFunction = crossSpawn;
const activeOmpProcesses = new Map();
const PROVIDER = 'omp';

export function resolveOmpBinary() {
  const fromEnv = process.env.OMP_CLI_PATH;
  if (fromEnv && fromEnv.startsWith('/') && fsSync.existsSync(fromEnv)) {
    return fromEnv;
  }
  return 'omp';
}

/**
 * The UI's permission modes on omp's approval modes. Print mode cannot ask, so a tool that would need
 * approval is refused and the model is told why (omp says so in the tool result).
 * - default           -> the person's own omp config (omp's default is yolo: tools run, as on this VM today)
 * - acceptEdits       -> `write`: reads and edits run, shell commands are refused
 * - plan              -> `always-ask`: only reads run
 * - bypassPermissions -> `--yolo`
 * Exported for tests only.
 */
export function resolveOmpPermissionArgs(permissionMode) {
  switch (permissionMode) {
    case 'plan':
      return ['--approval-mode', 'always-ask'];
    case 'acceptEdits':
      return ['--approval-mode', 'write'];
    case 'bypassPermissions':
      return ['--yolo'];
    default:
      return [];
  }
}

const OMP_THINKING_LEVELS = new Set(['off', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max']);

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

/** Arguments for one headless turn. Exported for tests. */
export function buildOmpArgs({ providerSessionId, model, effort, permissionMode, prompt }) {
  const args = ['-p', '--mode', 'json', '--offline', '--no-title', '--session-id', providerSessionId];
  if (model && model !== 'default') {
    args.push('--model', model);
  }
  if (typeof effort === 'string' && OMP_THINKING_LEVELS.has(effort)) {
    args.push('--thinking', effort);
  }
  args.push(...resolveOmpPermissionArgs(permissionMode));
  // `--` keeps a prompt that starts with "-" from being read as a flag
  args.push('--', prompt);
  return args;
}

/** Token use of one assistant message, as the context meter wants it. */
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
  return { used: input + output, inputTokens: input, outputTokens: output, breakdown: { input, output } };
}

async function spawnOmp(command, options = {}, ws, context) {
  const providerSessionIdFromRow = context.resolveProviderSessionId(options.sessionId);
  const resolvedModel = await context.resolveResumeModel(options.sessionId, options.model);

  return new Promise((resolve, reject) => {
    const { sessionId, projectPath, cwd, effort, sessionSummary, images, files, permissionMode } = options;
    const workingDir = cwd || projectPath || process.cwd();
    // A new chat: the id omp will create its session under. Lowercase UUID, as `--session-id` requires.
    const providerSessionId = providerSessionIdFromRow || randomUUID();
    const isNewSession = !providerSessionIdFromRow;
    const processKey = sessionId || providerSessionId;
    let stdoutLineBuffer = '';
    let completeSent = false;
    let notified = false;
    let lastUsage = null;
    let sawError = false;
    let lastErrorMessage = '';

    const send = (fields) => ws.send(createNormalizedMessage({ provider: PROVIDER, sessionId: sessionId || providerSessionId, ...fields }));

    if (ws.setSessionId && typeof ws.setSessionId === 'function') {
      ws.setSessionId(providerSessionId);
    }
    if (isNewSession) {
      ws.send(createNormalizedMessage({
        kind: 'session_created',
        newSessionId: providerSessionId,
        sessionId: providerSessionId,
        provider: PROVIDER,
      }));
    }

    const notify = (code, error) => {
      if (notified) {
        return;
      }
      notified = true;
      const finalSessionId = sessionId || providerSessionId;
      if (code === 0 && !error) {
        notifyRunStopped({ userId: ws?.userId || null, provider: PROVIDER, sessionId: finalSessionId, sessionName: sessionSummary, stopReason: 'completed' });
      } else {
        notifyRunFailed({ userId: ws?.userId || null, provider: PROVIDER, sessionId: finalSessionId, sessionName: sessionSummary, error: error || `omp exited with code ${code}` });
      }
    };

    const processLine = (line) => {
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
      if (event && event.type === 'message_end' && event.message && event.message.role === 'assistant') {
        lastUsage = readUsage(event.message) || lastUsage;
        if (event.message.stopReason === 'error' && typeof event.message.errorMessage === 'string') {
          lastErrorMessage = event.message.errorMessage;
        }
      }
      try {
        for (const msg of context.normalizeMessage(event, sessionId || providerSessionId)) {
          if (msg.kind === 'error') {
            sawError = true;
          }
          ws.send(msg);
        }
      } catch (error) {
        send({ kind: 'error', content: error instanceof Error ? error.message : String(error) });
      }
    };

    let prompt = command?.trim() || '';
    prompt = appendFilesInputTag(appendImagesInputTag(prompt, images), files);
    const args = buildOmpArgs({ providerSessionId, model: resolvedModel, effort, permissionMode, prompt });

    let ompProcess;
    try {
      ompProcess = spawnFunction(resolveOmpBinary(), args, {
        cwd: workingDir,
        stdio: ['ignore', 'pipe', 'pipe'],
        env: buildOmpEnv(),
      });
    } catch (error) {
      send({ kind: 'error', content: error instanceof Error ? error.message : String(error) });
      ws.send(createCompleteMessage({ provider: PROVIDER, sessionId: processKey, exitCode: 1 }));
      reject(error);
      return;
    }
    ompProcess.sessionId = processKey;
    activeOmpProcesses.set(processKey, ompProcess);

    ompProcess.stdout.on('data', (data) => {
      stdoutLineBuffer += data.toString();
      const lines = stdoutLineBuffer.split(/\r?\n/);
      stdoutLineBuffer = lines.pop() || '';
      lines.forEach(processLine);
    });

    let stderrTail = '';
    ompProcess.stderr.on('data', (data) => {
      // omp prints startup progress and warnings on stderr; keep the end of it for a failed run only
      stderrTail = (stderrTail + stripAnsiSequences(data.toString())).slice(-4000);
    });

    ompProcess.on('close', async (code) => {
      activeOmpProcesses.delete(processKey);
      if (stdoutLineBuffer.trim()) {
        processLine(stdoutLineBuffer.trim());
        stdoutLineBuffer = '';
      }
      if (lastUsage) {
        send({ kind: 'status', text: 'token_budget', tokenBudget: lastUsage });
      }
      if (code !== 0 && !ompProcess.aborted && !sawError) {
        const installed = await context.isProviderInstalled();
        send({
          kind: 'error',
          content: installed
            ? (stderrTail.trim().split('\n').slice(-8).join('\n') || `omp exited with code ${code}`)
            : 'omp is not installed on this VM (the administrator installs it with install.sh --omp-url ...)',
        });
      }
      if (!completeSent && !ompProcess.aborted) {
        completeSent = true;
        ws.send(createCompleteMessage({ provider: PROVIDER, sessionId: processKey, exitCode: code }));
      }
      notify(code, lastErrorMessage || undefined);
      if (code === 0 || ompProcess.aborted) {
        resolve();
      } else {
        reject(new Error(lastErrorMessage || `omp exited with code ${code}`));
      }
    });

    ompProcess.on('error', async (error) => {
      activeOmpProcesses.delete(processKey);
      const installed = await context.isProviderInstalled();
      send({ kind: 'error', content: installed ? error.message : 'omp is not installed on this VM' });
      if (!completeSent && !ompProcess.aborted) {
        completeSent = true;
        ws.send(createCompleteMessage({ provider: PROVIDER, sessionId: processKey, exitCode: 1 }));
      }
      notify(1, error.message);
      reject(error);
    });
  });
}

function abortOmpSession(sessionId) {
  const proc = activeOmpProcesses.get(sessionId);
  if (!proc) {
    return false;
  }
  // abort-session sends the aborted `complete`; the close handler must not send a second one
  proc.aborted = true;
  proc.kill('SIGTERM');
  activeOmpProcesses.delete(sessionId);
  return true;
}

function isOmpSessionActive(sessionId) {
  return activeOmpProcesses.has(sessionId);
}

export const ompRuntime = {
  run: spawnOmp,
  abort: abortOmpSession,
};

export { spawnOmp, abortOmpSession, isOmpSessionActive };
