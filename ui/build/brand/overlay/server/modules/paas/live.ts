/**
 * Peleg As A Service: live shared chats (docs/LIVE-SHARE.md). The sign-in gate pipes a colleague's socket to
 * `/paas-live` on the chat owner's instance, with a handshake signed by this instance's own secret. One socket serves
 * one session: its history, its live events (the same ones the owner's tabs get, with their seq, so a reconnect
 * replays what it missed from the run registry's buffer), who is watching, and, for people with send access, sending
 * a message, answering a tool prompt and stopping the turn. Messages from colleagues run as the owner, with the
 * owner's last options for that chat (same permission mode), labelled with the sender's name.
 */
import crypto from 'node:crypto';
import type { IncomingMessage } from 'node:http';

import type { WebSocket } from 'ws';

import { sessionsDb, userDb } from '@/modules/database/index.js';
import { sessionsService } from '@/modules/providers/index.js';
import { chatRunRegistry } from '@/modules/websocket/services/chat-run-registry.service.js';
import { dispatchRun } from '@/modules/websocket/services/chat-websocket.service.js';
import type { ProviderRuntimeGateway } from '@/modules/websocket/services/chat-websocket.service.js';
import { connectedClients, WS_OPEN_STATE } from '@/modules/websocket/services/websocket-state.service.js';
import type { AnyRecord, NormalizedMessage } from '@/shared/types.js';

type Role = 'watch' | 'send';
type Viewer = { ws: WebSocket; name: string; role: Role; sessionId: string; owner: string };
type LiveRequest = IncomingMessage & { paasLive?: { owner: string; sessionId: string; viewer: string; role: Role } };

const MAX_CONTENT = 20_000;
const viewers = new Set<Viewer>();
/** The options of the owner's last send per session (model, effort, permission mode, tools settings, brain). */
const lastOptions = new Map<string, AnyRecord>();

const sendJson = (ws: { readyState: number; send(d: string): void }, payload: unknown) => {
  if (ws.readyState === WS_OPEN_STATE) ws.send(JSON.stringify(payload));
};
const runIdOf = (sessionId: string): string | null => {
  const run = chatRunRegistry.getRun(sessionId);
  return run ? String(run.startedAt) : null;
};
const audience = (sessionId: string) => [...viewers].filter((v) => v.sessionId === sessionId);

/** Checks the gate's `x-paas-live` header: owner|session|viewer|role|exp|hmac(JWT_SECRET). */
export function verifyPaasLive(request: LiveRequest): boolean {
  const secret = process.env.JWT_SECRET;
  const header = request.headers['x-paas-live'];
  if (!secret || typeof header !== 'string') return false;
  const parts = header.split('|');
  if (parts.length !== 6) return false;
  const [owner, sessionId, viewer, role, exp, sig] = parts;
  if (!/^[0-9a-f]{64}$/.test(sig) || (role !== 'watch' && role !== 'send')) return false;
  if (!(Number(exp) > Date.now() / 1000) || Number(exp) > Date.now() / 1000 + 120) return false;
  const want = crypto.createHmac('sha256', secret).update(parts.slice(0, 5).join('|')).digest();
  if (!crypto.timingSafeEqual(want, Buffer.from(sig, 'hex'))) return false;
  const me = process.env.PAAS_LOGIN_USERS?.split(',')[0]?.trim();
  if (me && me !== owner) return false; // a handshake made for another person's instance
  const user = userDb.getFirstUser();
  if (!user) return false;
  request.paasLive = { owner, sessionId, viewer, role: role as Role };
  (request as AnyRecord).user = { id: user.id, userId: user.id, username: user.username };
  return true;
}

function presence(sessionId: string): void {
  const list = audience(sessionId);
  const frame = { kind: 'paas_live_presence', sessionId, viewers: list.map((v) => ({ name: v.name, role: v.role })) };
  for (const v of list) sendJson(v.ws, frame);
}

/** Every live event of every run passes here (chat-session-writer forward): the session's viewers get it too. */
function tap(message: NormalizedMessage): void {
  const list = audience(message.sessionId);
  if (!list.length) return;
  const frame = JSON.stringify({ ...message, runId: runIdOf(message.sessionId) });
  for (const v of list) if (v.ws.readyState === WS_OPEN_STATE) v.ws.send(frame);
  if (message.kind === 'complete') {
    for (const v of list) sendJson(v.ws, { kind: 'paas_live_run', sessionId: message.sessionId, runId: runIdOf(message.sessionId), isProcessing: false });
  }
}

/** A prompt was sent into a session (dispatchRun): watchers see the question and that a run started. */
function userMessage(sessionId: string, content: string, from: string | null, options: AnyRecord | undefined): void {
  if (!from && options) {
    const { attachments: _a, images: _i, files: _f, ...rest } = options;
    lastOptions.set(sessionId, rest);
  }
  const frames = [
    { kind: 'paas_live_run', sessionId, runId: runIdOf(sessionId), isProcessing: true },
    { kind: 'paas_live_user', sessionId, from: from ?? null, content, timestamp: new Date().toISOString() },
  ];
  for (const v of audience(sessionId)) for (const f of frames) sendJson(v.ws, f);
}

(globalThis as AnyRecord).__paasLiveTap = tap;
(globalThis as AnyRecord).__paasLiveUser = userMessage;

async function hello(v: Viewer): Promise<void> {
  const session = sessionsDb.getSessionById(v.sessionId);
  if (!session) {
    sendJson(v.ws, { kind: 'paas_live_error', code: 'SESSION_NOT_FOUND', error: 'This chat no longer exists.' });
    return;
  }
  let messages: unknown[] = [];
  // A chat only a few seconds old may not have its transcript indexed yet: the history then reads empty for a moment
  for (let attempt = 0; attempt < 6 && !messages.length; attempt++) {
    if (attempt) await new Promise((r) => setTimeout(r, 1000));
    if (v.ws.readyState !== WS_OPEN_STATE) return;
    try {
      messages = (await sessionsService.fetchHistory(v.sessionId, { limit: 400, offset: 0 })).messages ?? [];
    } catch (error) {
      console.error('[paas-live] history', error instanceof Error ? error.message : error);
    }
    if (!sessionsDb.getSessionById(v.sessionId)?.provider_session_id) break; // never sent anything: really empty
  }
  const run = chatRunRegistry.getRun(v.sessionId);
  const isProcessing = chatRunRegistry.isProcessing(v.sessionId);
  sendJson(v.ws, {
    kind: 'paas_live_hello',
    sessionId: v.sessionId,
    owner: v.owner,
    viewer: v.name,
    role: v.role,
    title: session.custom_name || '',
    provider: session.provider,
    runId: run ? String(run.startedAt) : null,
    isProcessing,
    lastSeq: isProcessing ? 0 : run?.lastSeq ?? 0,
    pendingPermissions: runtime?.getPendingApprovalsForSession(v.sessionId) ?? [],
    messages,
  });
  // A run in progress: its events so far (the history does not hold the turn being written yet)
  if (isProcessing) for (const e of chatRunRegistry.replayEvents(v.sessionId, 0)) sendJson(v.ws, { ...e, runId: String(run?.startedAt) });
}

let runtime: ProviderRuntimeGateway | null = null;

async function send(v: Viewer, content: string, deps: { runtime: ProviderRuntimeGateway }): Promise<void> {
  const text = content.trim();
  if (!text) return sendJson(v.ws, { kind: 'paas_live_error', code: 'EMPTY', error: 'Type a message first.' });
  if (text.length > MAX_CONTENT) return sendJson(v.ws, { kind: 'paas_live_error', code: 'TOO_LONG', error: 'The message is too long.' });
  const session = sessionsDb.getSessionById(v.sessionId);
  if (!session) return sendJson(v.ws, { kind: 'paas_live_error', code: 'SESSION_NOT_FOUND', error: 'This chat no longer exists.' });
  if (chatRunRegistry.isProcessing(v.sessionId)) {
    return sendJson(v.ws, { kind: 'paas_live_error', code: 'BUSY', error: 'Wait for the answer to finish.' });
  }
  const options: AnyRecord = lastOptions.get(v.sessionId) ?? {
    model: session.model ?? undefined,
    effort: session.effort ?? undefined,
    permissionMode: session.permission_mode ?? undefined,
  };
  const labelled = `**${v.name}** (shared live):\n\n${text}`;
  console.log(`[paas-live] ${v.name} sent a message into ${v.sessionId} (runs as ${v.owner})`);
  const done = dispatchRun(null, null, v.sessionId, session,
    { sessionId: v.sessionId, content: labelled, options, paasLiveFrom: v.name }, deps);
  // The owner's open tabs follow the run like one of their own: attached to it, and told it is processing (the
  // colleague's message itself reaches them from the transcript, like a message from another tab of theirs).
  for (const client of connectedClients) {
    chatRunRegistry.attachConnection(v.sessionId, client);
    sendJson(client, { kind: 'chat_subscribed', sessionId: v.sessionId, isProcessing: true, lastSeq: 0,
      pendingPermissions: [], timestamp: new Date().toISOString() });
  }
  const result = await done;
  if (result.error && !result.started) sendJson(v.ws, { kind: 'paas_live_error', code: 'BUSY', error: result.error });
}

export function handlePaasLiveConnection(ws: WebSocket, request: LiveRequest, deps: { runtime: ProviderRuntimeGateway }): void {
  const live = request.paasLive;
  if (!live) {
    ws.close();
    return;
  }
  runtime = deps.runtime;
  const v: Viewer = { ws, name: live.viewer, role: live.role, sessionId: live.sessionId, owner: live.owner };
  viewers.add(v);
  console.log(`[paas-live] ${v.name} (${v.role}) joined ${v.sessionId}`);
  void hello(v).then(() => presence(v.sessionId));

  ws.on('message', async (raw) => {
    let data: AnyRecord;
    try {
      data = JSON.parse(String(raw));
    } catch {
      return;
    }
    if (!data || typeof data !== 'object') return;
    try {
      if (data.type === 'live.subscribe') {
        const run = chatRunRegistry.getRun(v.sessionId);
        if (run && String(run.startedAt) === data.runId && run.status === 'running') {
          const after = Number.isFinite(data.lastSeq) ? Math.max(0, Math.floor(data.lastSeq)) : 0;
          for (const e of chatRunRegistry.replayEvents(v.sessionId, after)) sendJson(ws, { ...e, runId: data.runId });
        } else {
          await hello(v);
        }
        return;
      }
      if (v.role !== 'send') {
        if (typeof data.type === 'string' && data.type.startsWith('live.')) {
          sendJson(ws, { kind: 'paas_live_error', code: 'READ_ONLY', error: 'You can watch this chat, not type into it.' });
        }
        return;
      }
      if (data.type === 'live.send' && typeof data.content === 'string') return await send(v, data.content, deps);
      if (data.type === 'live.permission' && typeof data.requestId === 'string') {
        const pending = deps.runtime.getPendingApprovalsForSession(v.sessionId) as AnyRecord[];
        if (!pending.some((p) => p && p.requestId === data.requestId)) return; // only this chat's prompts
        console.log(`[paas-live] ${v.name} ${data.allow ? 'allowed' : 'denied'} a tool in ${v.sessionId}`);
        deps.runtime.resolveToolApproval(data.requestId, { allow: Boolean(data.allow), message: data.allow ? undefined : `Denied by ${v.name}` });
        return;
      }
      if (data.type === 'live.abort') {
        const run = chatRunRegistry.getRun(v.sessionId);
        if (!run || run.status !== 'running') return;
        console.log(`[paas-live] ${v.name} stopped the turn in ${v.sessionId}`);
        const aborted = await deps.runtime.abort(run.provider, v.sessionId);
        chatRunRegistry.completeRunIfCurrent(run, { exitCode: aborted ? 0 : 1, aborted: true });
      }
    } catch (error) {
      sendJson(ws, { kind: 'paas_live_error', code: 'INTERNAL', error: error instanceof Error ? error.message : String(error) });
    }
  });
  ws.on('close', () => {
    viewers.delete(v);
    console.log(`[paas-live] ${v.name} left ${v.sessionId}`);
    presence(v.sessionId);
  });
}
