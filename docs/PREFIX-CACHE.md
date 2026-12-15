# Prefix cache: fast turns on a self-hosted model

A chat resends the whole conversation on every turn. The engine's own setup comes first: Claude Code's system prompt
and tools are about 16K tokens, and omp's are about 9K once the smart picker has run. Then come the brain rules and
the conversation so far. A model server with **prefix caching** keeps the work it already did for the start of the
last request, so the next turn only pays for the words that are new. Without it, every turn re-reads everything,
and people wait seconds before the first word, more as the chat grows.

That only works when three things hold:

1. **The model server caches prefixes.** vLLM does by default; SGLang does by default (radix cache).
2. **Each turn of a chat reaches the same model server.** This matters only when LiteLLM has more than one server
   (deployment) for the model.
3. **The start of each request is byte for byte the same as the last one.** The engine, Headroom, the gateway and
   LiteLLM must not change anything that was already sent.

paas looks after (3) on its side. (1) and (2) belong to whoever runs the model server and LiteLLM. This page is
for them, and `paas-model cache-check` shows from the VM whether all three hold.

## Check it from the VM

Run as an ordinary person, not as root, because it uses that person's engine, key, Headroom and gateway:

```
/opt/paas/bin/paas-model cache-check                  # Claude Code (the default engine)
/opt/paas/bin/paas-model cache-check --engine omp     # or both
/opt/paas/bin/paas-model cache-check --tokens 60000   # when the first answer comes too fast to tell
```

It sends four real requests, each answered with one word:

| Request | Expect when caching works |
|---|---|
| new chat with 12,000 tokens of text no server has seen | slow: the cold reference |
| 2nd turn of that chat | fast, almost all of it cached |
| 3rd turn of that chat | fast, almost all of it cached |
| new chat with the same text | fast with one model server, or with sticky routing per person; slow otherwise (still fine) |

It prints the time to the first token and the cached tokens the server reported for each request, then a verdict.
The verdict is `working`, `PARTLY working` (the turns of one chat reached different servers), `NOT working` or
`cannot tell`. Exit code 0 means working. `--json` prints everything. The test chats are deleted afterwards.

If the server does not report cached tokens, the verdict is based on time alone. Ask for
`--enable-prompt-tokens-details` (below) to get the numbers.

## For the model server's admin

### vLLM

- Prefix caching is on by default in vLLM V1. Make sure nobody set `--no-enable-prefix-caching`.
- Add `--enable-prompt-tokens-details`. Responses then carry `usage.prompt_tokens_details.cached_tokens`, and
  LiteLLM passes it on (as `cache_read_input_tokens` on its Anthropic route). Without it, nobody can see whether
  the cache works.
- Watch `vllm:prefix_cache_hits` / `vllm:prefix_cache_queries` on `/metrics`. Agent chats should sit well above
  80%. If the rate drops when many people are on, the cache is too small and old prefixes get pushed out. There are
  three fixes:
  - `--kv-cache-dtype fp8`, which the DeepSeek V4.1 recipe already uses
  - a higher `--gpu-memory-utilization`
  - CPU KV offload, which extends the prefix cache into host memory:
    `--kv-transfer-config '{"kv_connector":"OffloadingConnector","kv_role":"kv_both","kv_connector_extra_config":{"cpu_bytes_to_use":<bytes>}}'`
- `--max-model-len` should match what paas tells the engines (`paas-user context`). A longer window than memory
  allows leaves less room for cached prefixes.

### SGLang

- The radix cache is on by default. `--disable-radix-cache` turns it off, so don't set it.
- `--enable-cache-report` puts `cached_tokens` in the usage. Check both flag names against your version.

### LiteLLM: one chat, one model server

This only matters when the model group has more than one deployment, for example two vLLM servers or replicas
behind one `model_name`. LiteLLM's default routing spreads requests, so turn 2 of a chat can land on a server that
has never seen turn 1 and re-read everything. Pin sessions:

```yaml
router_settings:
  optional_pre_call_checks: ["session_affinity", "deployment_affinity"]
  # deployment_affinity_ttl_seconds: 3600     # default
  # redis_host / redis_port / redis_password  # needed when LiteLLM runs more than one worker or replica,
  #                                           # so every worker sees the same pins
```

- `session_affinity` keys on the chat's session id. Claude Code sends `x-claude-code-session-id`. omp sends
  `x-session-id` for a custom OpenAI-style provider; LiteLLM 1.113 reads both. Older LiteLLM releases may know
  only some of these headers, so test with `cache-check` (turn 2 and turn 3 both fast).
- `deployment_affinity` keys on the API key. With one key per person (the SSO key helper), each person's chats also
  share one server, so the engine's system prompt stays warm across new chats too.
- Both are checked in LiteLLM 1.113.5 source (`router_utils/pre_call_checks/deployment_affinity_check.py`, and
  `proxy/litellm_pre_call_utils.py` for the headers). See also LiteLLM's
  [cache aware routing](https://docs.litellm.ai/docs/proxy/cache_aware_routing) for vLLM pods found through a
  Kubernetes headless service (`kubernetes_pod_discovery: true`).
- `prompt_caching` in `optional_pre_call_checks` is for providers with explicit cache writes (Anthropic, Bedrock).
  It does nothing for vLLM.

With a single model server, none of this is needed.

### Gateways and proxies in between

Anything between the engine and the model server must forward requests without changing what was already sent.
Headroom's safe profile, as paas-kit runs it, was measured to keep each request starting byte for byte with the
previous one (research note `headroom-safety.md`). It sorts the tool list by name and drops `defer_loading`. Both
are deterministic, so the same request always comes out the same. A site gateway that injects a timestamp, a
request id or a per-request header into the prompt text breaks the cache for every turn.

## What paas does on its side

Measured with the A/B mock (`scripts/ab-engines.py --mock`). The mock now plays a prefix cache, and the report has a
**Cached** column: the share of all input tokens the server could read from its cache.

| Engine (21 storage tasks) | Cached | Why not 100% |
|---|---|---|
| omp | 89–93% | Only the first request of each chat. No request ever changed what was already sent |
| Claude Code (tool search on, as paas-kit sets it) | 71% | See below |
| Claude Code with `ENABLE_TOOL_SEARCH=false` | 94% | But 3× the prompt (47K tokens first request instead of 16K), every MCP tool every turn |

- **omp**: the smart picker builds the same prompt for the same tools, skills and docs, and caches the result per
  session. `paas-claude-hooks` adds SessionStart context once per session, and prompt-hook context as a new message.
  `paas-context-prune` (off by default) hides old outputs in batches, so the cached prefix changes rarely. Compaction
  rewrites history by design, which costs one full re-read.
- **Claude Code**: on a non-Anthropic server, tool search adds each MCP tool it loads to the request's tool list.
  The tool list comes first, so each load re-reads the rest of the prompt: about 16K tokens or more, once per newly
  loaded tool. Loads mostly happen early in a chat, while it is still short. Turning tool search off fixes the
  cache but sends every MCP tool every turn. It also changes what the model sees, so under the project's rule it
  can only change after a real-model A/B (`--arms claude,claude:no-lazy-mcp --repeat 3`) shows the same pass rate.
  It is not changed here.
- Things that would break the cache in every turn, none seen in the mock runs: a date or time in the system prompt
  that changes during a chat (omp puts "Today" in the first message only), tools listed in a different order.

## Mock knobs (for tests)

`scripts/ab-engines-mock.py`: `AB_MOCK_PREFILL=<s per 1,000 uncached tokens>`, `AB_MOCK_REPLICAS=<n>`,
`AB_MOCK_STICKY=1` (route by session header, like `session_affinity`) and `AB_MOCK_REPORT_CACHED=0` (a server
without `--enable-prompt-tokens-details`). `cache-check` was tested against all four cases: one server, no
counts, several servers at random (PARTLY / NOT working) and several sticky servers (working, new chat slow).
