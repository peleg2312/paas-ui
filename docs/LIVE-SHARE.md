# Live shared chats

The owner of a chat shares it, while it runs, with colleagues who sign in to the same VM. Each colleague either
**watches** (sees it stream live) or **watches and sends** (can also type into it and answer tool prompts).

## The security trade-off (decided by the user, 2026-12-14)

Every paas-ui person is a separate Linux account with their own UI process, and the agent of a chat runs as its owner,
with the owner's files, keys, git credentials and brain. A message from a colleague with "send" access therefore runs
**as the owner, in the session's own permission mode**: if the owner's session auto-approves tools, the colleague can
edit the owner's files and run commands as the owner. The user chose this over "ask the owner before each tool". The
mitigations: "send" is opt-in per person, a share has no expiry (the user's choice): it lasts until the owner revokes a person or stops sharing; the owner sees who is
connected and can revoke anyone at once, and every message a colleague sends is labelled with their name in the
owner's transcript (and in the prompt the model sees).

A colleague never reaches anything else of the owner's UI: no files, terminal, other chats, settings or tabs. The gate
connects them to one WebSocket on the owner's instance (`/paas-live`), and that socket only serves the one session.

## Pieces

| Piece | Where | Job |
|---|---|---|
| Share registry | gate (root), `/etc/paas/live/<id>.json` (600) | who may join which session, until when, as what |
| Owner API | gate, `/paas-gate/live*` with the owner's cookie | create, list, revoke shares; who is online |
| Viewer page | gate, `/paas-gate/live/<id>` (`server/live-viewer.html`) | the colleague's page: history, live stream, presence, composer |
| Relay | gate, WS `/paas-gate/live/<id>/ws` | checks cookie + grant, pipes to the owner's `/paas-live`, closes on revoke |
| Live endpoint | owner's UI instance, WS `/paas-live` (`ui/build/brand/overlay/server/modules/paas/live.ts`, wired by `live.py`) | history snapshot, live events of that session, replay, presence, sends |
| Share chip | owner's composer (`overlay/src/modules/chat/composer/PaasLiveShare.tsx`) | pick people, watch / send, copy link, see who is watching, revoke |

## Share file (`/etc/paas/live/<id>.json`)

```json
{ "id": "<32 url-safe chars>", "owner": "alice", "sessionId": "<app session id>", "title": "Fix the build",
  "people": { "bob": "watch", "carol": "send" }, "created": 1765740000, "expires": null }
```

One share per (owner, session): sharing the same session again sets the list of people (people left out lose access at once). `expires` is null: shares last until revoked (an older share with a time still ends then).

## Gate HTTP API (JSON; the signed-in person from the `paas_gate` cookie)

Owner side (the cookie user must be the share's owner):

- `GET  /paas-gate/live?session=<sid>` → `{ shares: [Share & { url, online: [{ name, role, since }] }] }`
  (no `session`: all of this owner's shares)
- `POST /paas-gate/live` body `{ sessionId, title?, people: { <name>: "watch" | "send" } }` → `{ share }`
- `POST /paas-gate/live/<id>/revoke` body `{ name? }` → `{ ok: true }`; with `name`: that person only, otherwise
  the whole share. Their sockets close at once.
- `GET  /paas-gate/live-people` → `{ people: [names that have signed in to this VM before, not me] }`

Colleague side (the cookie user must be named in the share, share not revoked):

- `GET /paas-gate/live/<id>` → the viewer page (HTML). Not signed in: the sign-in page, which comes back here after.
  Not invited / revoked: a short "This live chat is not shared with you (any more)" page, status 403/404.
- `GET /paas-gate/live/<id>/info` → `{ id, owner, title, sessionId, role: "watch" | "send", me, expires }`
- WS `/paas-gate/live/<id>/ws` → relayed to the owner's instance (below).

## Gate → instance handshake

The gate opens `GET /paas-live` (WebSocket upgrade) on the owner's instance with headers

```
x-paas-live: <owner>|<sessionId>|<viewer>|<role>|<exp unix s>|<hex HMAC-SHA256(JWT_SECRET, the five fields joined by "|")>
```

`JWT_SECRET` is the instance's own secret from `/etc/paas/users/<owner>.env` (root and the instance only). `exp` is
60 s ahead (handshake only). The instance refuses anything else on `/paas-live`.

## `/paas-live` WebSocket protocol

Server → viewer (JSON, one object per frame):

- `{ kind: "paas_live_hello", sessionId, owner, viewer, role, title, provider, runId, isProcessing, lastSeq,
     pendingPermissions: [...], messages: [NormalizedMessage...] }` — sent on connect and after `live.subscribe`
  when the client's `runId` differs (then `messages` is the full persisted history and the client redraws).
  When `runId` matches, no hello: only the missed events (`seq > lastSeq`) follow.
- Any `NormalizedMessage` of this session as the owner's own tabs get it (`text`, `stream_delta`, `stream_end`,
  `thinking`, `tool_use`, `tool_result`, `permission_request`, `permission_resolved`, `permission_cancelled`,
  `status`, `error`, `complete`, `task_*`), each with `seq`, plus `runId`.
- `{ kind: "paas_live_user", sessionId, from, content, timestamp }` — a prompt sent into the session (by the owner or
  a colleague), so watchers see the question before the answer streams.
- `{ kind: "paas_live_presence", sessionId, viewers: [{ name, role }] }` — on every join/leave.
- `{ kind: "paas_live_run", sessionId, runId, isProcessing }` — a run started or ended.
- `{ kind: "paas_live_error", code, error }` — e.g. `READ_ONLY`, `BUSY`, `EMPTY`, `TOO_LONG`.

Viewer → server:

- `{ type: "live.subscribe", runId, lastSeq }` — after a reconnect.
- `{ type: "live.send", content }` — role `send` only; max 20 000 chars. Busy session: `BUSY` error.
- `{ type: "live.permission", requestId, allow }` — role `send` only; answers a pending tool prompt.
- `{ type: "live.abort" }` — role `send` only; stops the running turn.

A colleague's message runs with the session's recorded model, effort and permission mode, and its prompt is
`**<name>** (shared live):\n\n<content>`.

## Notes

- The owner's open tabs follow a colleague's turn like one from another tab of theirs: attached to the run (live
  stream, tool cards, prompts they can answer), and the colleague's message shows from the transcript.
- A colleague who joins mid-turn gets the hello, then the turn's buffered events so far (the run registry's replay
  buffer), then the rest live. A reconnect inside the same turn replays only `seq > lastSeq`.
- The share chip needs the gate (`/paas-gate/live-people`); without it (a UI run on its own) the chip is hidden.
- Changes to the UI server and composer ship in the bundle: rebuild it (`sh ui/build/build-bundle.sh`) after merging.

## Testing

`tests/live-share-e2e.js` (47 checks) runs against the real gate and real UI instances of three people, with Claude Code
pointed at `tests/fake-anthropic.js` (`ANTHROPIC_BASE_URL=http://127.0.0.1:4999`, any `ANTHROPIC_API_KEY`). It covers
sharing, the not-invited person, cross-site sockets, the sign-in round trip, history, presence, a colleague's message
running a tool in the owner's bypass mode as the owner, labelling, watch-only refusals, forged handshakes on the
instance port, revoke of one person and of the whole share.
