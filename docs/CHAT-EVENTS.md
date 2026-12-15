# Live parts: the event contract (paas chat core)

An assistant turn streams as **parts**, the way assistant-ui and the Vercel AI SDK split a reply: text, reasoning
and tool calls, each growing live and then replaced by its final message. Any engine (claude via the Agent SDK,
omp) emits these `NormalizedMessage` events through its run writer. The registry adds `seq` and remaps `sessionId`.

## Kinds

| kind | fields (besides `id`, `sessionId`, `provider`, `timestamp`) | meaning |
|---|---|---|
| `stream_delta` | `content`, `partId`, `offset` | a piece of reply text |
| `thinking_delta` | `content`, `partId`, `offset` | a piece of reasoning |
| `tool_input_delta` | `content` (a piece of the JSON input text), `partId`, `offset`, `toolId`, `toolName` | a piece of a tool call's input |
| `stream_end` | `partId`, `partKind` (`text` \| `thinking` \| `tool_use`), `toolId` for tool parts | the part is complete |
| `hook` | `hook: {event, outcome: running\|ok\|context\|blocked\|error, detail?, durationMs?, count?, tool?}`, `upsert: true` live | one run of the person's hooks, drawn as a small marker row (never a user bubble). Live, `running` and its result share one `id`. Claude: SDK `hook_started`/`hook_response` (`includeHookEvents`), transcript hook attachments and `stop_hook_summary`. omp: `paas-hook {json}` notices and `paas-hook` session entries from paas-claude-hooks. Hooks around tool calls get a row only when they block or fail. |

The final messages are the ones every engine already sends: `text` (`role: 'assistant'`), `thinking`, and
`tool_use` (`toolId`, `toolName`, `toolInput`). Then `tool_result` and `complete` as before.

- `partId`: a string unique within the session for this part (claude uses `<message id>~<n>:<block index>`).
  All deltas and the `stream_end` of one part carry the same value.
- `offset`: where this delta's `content` starts within the part's text, counted in UTF-16 code units (JS
  `string.length`). The first delta has 0, and each next one is the previous offset plus the previous length.
- Opening event: send a `thinking_delta` or `tool_input_delta` with empty `content` and `offset: 0` when the part
  starts. The client then shows "Thinking…" or the tool card right away. Text needs no opening event.

## Ordering a provider must keep

1. A part's deltas are sent in order (offsets ascending and contiguous).
2. The part's **final message** comes after its last delta. It may come before or after its `stream_end`; claude
   sends the final message first. A `tool_use` final carries the same `toolId` as its deltas.
3. Top-level parts don't interleave: one part ends (final message, or `stream_end`) before the next one starts.
   Parts of subagents are **not** streamed; their final messages carry `parentToolUseId` as before.
4. `complete` ends the run. Any part still open is settled by the client: text is kept, reasoning is kept and stops
   streaming, and an unfinished tool call is dropped, because no tool ran for it.

## What the server does with them (chat-run-registry)

- Live: every event goes to every attached socket unchanged.
- Replay buffer: consecutive deltas of one part are merged into one buffered event. Its `content` is joined, it
  keeps the first `offset`, `id` and `timestamp`, takes the newest `seq`, and moves to the end, so the buffer stays
  in `seq` order. An open part therefore costs one buffered event.
- A part's deltas leave the buffer when its final message passes (`text` drops `stream_delta`, `thinking` drops
  `thinking_delta`, `tool_use` drops the `tool_input_delta`s with its `toolId`) or when its `stream_end` passes.
  A reconnecting client gets the final message instead of the pieces.

## What the client does (useChatRealtimeHandlers + useSessionStore)

- One buffer per session collects deltas of all three kinds and writes them to the store at most every 100 ms in
  one update. An opening (empty) event is written at once.
- Each part has one live row. A delta is appended at its `offset`, so overlap from a replay is trimmed and never
  doubled. A sequenced delta with `seq <= lastSeq` is skipped.
- A final message takes the live row's place and inherits its render key. The row is not remounted and doesn't
  flash or duplicate. Pending buffered pieces of that part are discarded. Deltas that arrive late for a finished
  part are ignored.
- Tool input is read with a best-effort partial-JSON parser. The card shows status `preparing` with the input as
  far as it has arrived, then turns `running` when the `tool_use` arrives.

## For omp

Emit the three delta kinds with `partId` and `offset`, plus `stream_end`, around the final messages you already
send. If omp cannot stream a kind, skip its deltas: the final message alone still renders exactly as today.

What omp sends (overlay `omp-live-stream.ts`): reply text as `stream_delta` with `partId`/`offset`, then its final
`text` and `stream_end`; reasoning, tool cards and running output as rows re-sent under one id (`upsert`). Every part
is named `omp_<message timestamp>_<block index>` (tool rows `omp_tool_<call id>`), the ids the history reader gives
the same blocks, so a refresh after the run or a reload during it replaces the live rows instead of doubling them. A
failed attempt that omp retries by itself (`auto_retry_start`) shows no error card, live or in history, and a stopped
reply is stored with its "Stopped" marker.
Events without `partId`/`offset` (older engines) still work for text. They are appended in arrival order and
dropped from the buffer at `stream_end` or at the final `text`.

## Model status rows (retries, no reply)

Two `status` events tell the client that the turn waits on a failing or silent model server. They are live only
(never in history), replayed like any event, and drawn as one amber row under the spinner instead of "Thinking…".
Any other event of the run after them puts the row back to normal; `complete` removes it.

| `text` | extra field | sent when | the row says |
|---|---|---|---|
| `model_retry` | `retry: {attempt, maxRetries, delayMs, errorStatus, error}` | the engine retries a failed request by itself: Claude Code `system/api_retry`, omp `auto_retry_start` | `Gateway error 503 · retrying (2/10) in 8s` (429: `Rate limited`, 529: `Model overloaded`, no status: `Gateway unreachable`, no headers: `No answer from the gateway`) |
| `model_wait` | `wait: {phase, silentMs, limitMs}` | the no-reply watchdog saw nothing from the model for `PAAS_MODEL_WAIT_NOTICE_MS` | `No reply from the model for 40s · giving up in 2m 20s` |

- `errorStatus` is the failed attempt's HTTP status, or `null` when no answer came (refused, reset, no headers).
  `error` is the engine's word for it (`server_error`, `rate_limit`, `overloaded`, `no_response`) or omp's message.
  `maxRetries` may be `null`. `delayMs` is the wait before the next attempt (the client counts down from arrival).
- When the engine's retries run out, its usual failure (Claude: an `API Error: …` reply; omp: an `error` row) is
  drawn as the error card, as before.

### No-reply watchdog (server, where the engine runs)

`server/modules/providers/shared/run-host/run-watchdog.ts` wraps every chat run's writer, in the run host (or in the
UI process when the host is off), so it works for any engine. It times only waits on the model: from the turn's
start, a tool's result or an announced retry (plus its delay) to the model's first output, and the silence between
two pieces of output after that. A running tool (until its `tool_result`; omp's growing results while the card says
`in_progress` do not count), a pending approval and a compaction (own limit) are not timed. Every event restarts the
clock, so a model that keeps streaming (a long thinking stream) is never cut off.

At the limit it sends an `error` (`watchdog: {phase, silentMs}`, text starting `No reply from the model server` or
`The model server stopped answering`, drawn as the "stopped answering" card with Retry) and the terminal `complete`
(`exitCode: 1`), so the session takes a new message at once, then stops the engine and drops whatever it still sends.

| env (UI and run host) | default | |
|---|---|---|
| `PAAS_MODEL_WAIT_NOTICE_MS` | 20000 | silence before the `model_wait` row |
| `PAAS_MODEL_FIRST_TOKEN_TIMEOUT_MS` | 180000 | longest wait for a request's first output |
| `PAAS_MODEL_STALL_TIMEOUT_MS` | 120000 | longest silence once the output started |
| `PAAS_MODEL_COMPACT_TIMEOUT_MS` | 600000 | longest silence while the engine compacts |
| `PAAS_MODEL_WATCHDOG` | on | `0` turns the watchdog off; `0` in any limit turns that limit off |

A gateway's raw SSE error body (Headroom answers a refused upstream with HTTP 502 and `event: error` / `data: {…}`,
which Claude Code prints verbatim) is never drawn as a reply: it is an error card, and its details read as words.

## Not streamed, and why

Shell output while a command runs: Claude Code 2.1.346 and Agent SDK 0.3.311 expose no live output for a Bash
call, foreground or background, before it ends. The SDK's `tool_progress` (`SDKToolProgressMessage`) carries only
`elapsed_time_seconds`. For a foreground Bash, the CLI sends just a heartbeat every 30 s, with
`tool_use_id: "<id>-heartbeat-0"` and `parent_tool_use_id: <id>`. `task_started` (`local_bash`, about 3 s in)
carries no output path, and `task_notification` ends with `output_file: ""`. Hooks (PostToolUse) fire only after
the command ends. Output arrives only in the `tool_result`. The client therefore shows a running state with a live
elapsed timer on the card, timed from the `tool_use` message's timestamp, so it survives a reload. The timer runs
only while the session is processing.
