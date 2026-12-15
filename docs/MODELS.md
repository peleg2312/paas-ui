# Model profiles

A model profile points a person's engine (Claude Code, or the omp engine) at a model server: on a dark site that is
usually LiteLLM in front of a self-hosted model (e.g. DeepSeek V4.1 Flash), speaking the Anthropic `/v1/messages` API.
Root keeps the profiles; each person picks one in the Status tab (or gets their team brain's, or the VM default).

## Files

```
/etc/paas/models/                 root:paas-users 750
  <name>.env                      root:paas-users 640, KEY=VALUE lines (below)
  <name>.key                      root:paas-users 640, the API key (LiteLLM virtual key), one line, never in the .env
  default                         one line: the VM default profile's name (a symlink to <name>.env also works)
~person/.claude/paas-model.json   the person's own choice ("profile") and what `apply` wrote (to take it out again)
```

| Key | | |
|---|---|---|
| `ENGINE` | `claude` (default) or `omp` | which agent runs chats with it |
| `LABEL` | text | what people see |
| `BASE_URL` | `http(s)://...` | LiteLLM; `/v1/messages` is added (a trailing `/v1` is understood) |
| `MODEL` | name as LiteLLM serves it | add `[1m]` (e.g. `deepseek-flash[1m]`) so Claude Code treats it as a 1M-context model |
| `SMALL_MODEL` | optional | Claude Code's "haiku" slot (titles, summaries); default `MODEL` |
| `CONTEXT` | tokens, optional | `CLAUDE_CODE_AUTO_COMPACT_WINDOW` |
| `EFFORT` | `low` / `high` / `max`, optional | `CLAUDE_CODE_EFFORT_LEVEL` |
| `TOOL_SEARCH` | `true` (default) / `false` | `false` for a server that does not take `tool_reference` blocks |
| `EXTRA_ENV` | `K=V K2=V2`, optional | more environment for the engine (not keys, `PATH`, `PAAS_*` ...) |
| `KEY_FILE` | path | written by `paas-model`: where the key is |

## Commands

```
paas model add deepseek --label "DeepSeek V4.1 Flash" --base-url http://litellm.lan:4000 \
  --model 'deepseek-flash[1m]' --small-model deepseek-flash --context 786432 --effort max
paas model key deepseek < /root/litellm-key          # the key only on stdin
paas model check deepseek                            # forced tool call, plain and streamed
paas model default deepseek                          # VM default; re-applied for everyone at once
paas model set deepseek --effort high                # "" clears an optional value
paas model remove deepseek
paas model list [--json]   paas model current [--json]   paas model use <name>|--clear   paas model apply
paas-model env [--engine claude|omp] --json         # resolved values (the omp adapter reads this)
paas-model --self-test
```

Root: Users tab, Models (add, edit, remove, VM default, Check). A person: Status tab, Health, Model card (switch,
Check).

## Which profile is in force

1. the person's own choice (`paas model use`, Status tab);
2. else the first brain the person switched on whose `paas-brain.json` (or root's `/etc/paas/brains/<name>.json`)
   names one: `{"model": "deepseek"}`;
3. else the VM default (`/etc/paas/models/default`);
4. else nothing: Claude Code keeps the VM's own settings (`/etc/paas/api-key`, managed `model`).

## How it reaches Claude Code

`paas model apply` (run by the Status tab on a switch, and by root's add / set / remove / default for every person,
`runuser` as each one) writes into `~/.claude/settings.json` `env`:
`ANTHROPIC_BASE_URL`, `ANTHROPIC_MODEL`, `ANTHROPIC_DEFAULT_OPUS_MODEL` / `_SONNET_` (MODEL), `_HAIKU_` (SMALL_MODEL),
`CLAUDE_CODE_SUBAGENT_MODEL`, `CLAUDE_CODE_AUTO_COMPACT_WINDOW`, `CLAUDE_CODE_EFFORT_LEVEL`, `ENABLE_TOOL_SEARCH` and
the `EXTRA_ENV` keys. It remembers what it wrote and the person's earlier values, so the next apply (another profile,
an omp profile, or none) takes out exactly that and puts the person's own values back. New chats use it; open chats
keep their model.

The managed settings keep `"model": "opus"`; that is fine, since `ANTHROPIC_DEFAULT_OPUS_MODEL` maps the alias to the
profile's model (and `ANTHROPIC_MODEL` comes before the `model` setting anyway).

**The key.** The managed `apiKeyHelper` is `/opt/paas/bin/paas-model api-key`: it prints the key of the person's
applied profile (people can read `<name>.key` through the paas-users group) and, without one, runs the old
`/opt/paas/bin/paas-api-key` (`/etc/paas/api-key`). Claude Code sends it as `x-api-key` and `Authorization: Bearer`,
both of which LiteLLM takes. Where there are no managed settings (a laptop), `apply` sets the helper in the person's
own settings and restores the earlier one afterwards.

**Tool search.** Managed settings win over a person's settings for the same `env` key, so a managed
`ENABLE_TOOL_SEARCH=true` would beat a profile's `false`. Therefore the managed value stays only while no profile has
`TOOL_SEARCH=false`; as soon as one has, `paas-model` (and the installer's `managed_settings.py`) takes it out of the
managed env, and `apply` writes `true` or `false` per person. People with no profile then get Claude Code's own default.

**Context window.** `paas user context` sets `CLAUDE_CODE_MAX_CONTEXT_TOKENS` in the managed env (the window for model
names Claude Code does not know); a profile cannot override that. For a 1M model use the `[1m]` suffix on `MODEL` and
set `CONTEXT` (e.g. 786432) for when to compact.

## The omp engine

For `ENGINE=omp`, `apply` writes nothing for Claude Code (its own values are taken out again) and `api-key` falls back
to the VM key. The omp adapter reads `paas-model env --engine omp --json`: `base_url`, `model`, `small_model`,
`context`, `effort`, `tool_search`, `key_file` (read the key from there), `api_key_helper`, `extra_env`, and `env`
(for omp: the `EXTRA_ENV` values).

## The check

`paas model cache-check [--engine claude|omp|both]` (any person) checks the model server's prefix cache through
that person's own engine: see [PREFIX-CACHE.md](PREFIX-CACHE.md).

`paas model check <name>` (Status tab and Users tab: Check) sends, with the profile's key, a tiny tool definition and
`tool_choice` forcing it, once plain and once with `stream: true`, 30 s each. It reports the latency, whether a
`tool_use` block came back with valid JSON input, whether the SSE stream parsed (`message_start` ...
`input_json_delta` ... `message_stop`) and the engine version (`claude --version`). Run it after a LiteLLM, model or
Claude Code upgrade: a break in tool calls shows up here before people's chats fail. It needs no internet; proxies
are not used unless `PAAS_MODEL_PROXY=1`.

## DeepSeek V4.1 Flash behind LiteLLM (tuning)

- `MODEL=deepseek-flash[1m]`, `SMALL_MODEL=deepseek-flash`, `CONTEXT=786432`, `EFFORT=max` (or `high` to save
  time), `EXTRA_ENV=API_TIMEOUT_MS=600000` (long thinking turns).
- Always set the opus mapping (done by `apply`), or `claude-opus*` names reach LiteLLM unmapped.
- With tools, DeepSeek needs every earlier assistant turn's reasoning sent back; LiteLLM's Anthropic route must pass
  thinking blocks through. `paas model check` covers the first tool call; if multi-turn chats fail with HTTP 400 about
  `reasoning_content`, upgrade LiteLLM.
- `cache_control`, `top_k` and tool_result `is_error` are ignored by DeepSeek; caching is automatic: keep system
  prompts and tool lists stable. `paas model cache-check` shows whether the model server's prefix cache works for a
  person, and [PREFIX-CACHE.md](PREFIX-CACHE.md) is the guide for the vLLM / LiteLLM admin (sticky routing).
- If the server rejects `tool_reference` blocks (tool search), set `--tool-search false`.

## Unattended runs

The Schedule tab runs with `PAAS_SCHEDULE_MODEL` (environment or `/etc/paas/schedule.env`); when that is not set, it
uses the model of the person's profile (Claude Code profiles), else `sonnet`.

## Tests

`paas-model --self-test`; a real run uses `PAAS_MODELS_DIR`, `PAAS_BRAINS`, `PAAS_BRAINS_ETC`,
`PAAS_MANAGED_SETTINGS`, `PAAS_MODEL_BIN`, `PAAS_API_KEY_BIN`, `PAAS_USERS_ETC` and `CLAUDE_HOME`
to work outside `/etc`.
