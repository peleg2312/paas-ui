# omp: a second engine beside Claude Code

[omp](https://github.com/can1357/oh-my-pi) (Oh My Pi, npm `@oh-my-pi/pi-coding-agent`, MIT) is a terminal coding agent
that talks to any OpenAI-compatible endpoint. On the VM it runs the team's self-hosted model (for example DeepSeek V4.1
Flash) through the LiteLLM proxy, next to Claude Code, with the same brains, skills, rules and MCP servers.

## Install

1. On a machine with internet, build the offline bundle (Bun + the agent, ~116 MB xz in 45 MB parts):
   `sh addons/omp/build-bundle.sh` → `addons/omp/bundle/omp-<ver>.tar.xz.part-*`, `SHA256SUMS`, `VERSION`.
   Versions are pinned in the script (`OMP_VERSION`, `BUN_VERSION`); `OMP_PREBUILT=<dir with node_modules>` reuses a
   ready install, `BUN_BIN=<linux-x64 bun>` is used when the Bun release cannot be downloaded.
2. On the VM, as root: `sh install.sh --omp-url http://litellm:4000/v1 --omp-model deepseek-flash
   [--omp-name "DeepSeek V4.1 Flash"] [--omp-context 524288] [--omp-compat auto|deepseek|none]` (remembered in `/etc/paas/install.conf`; `--no-omp`
   leaves it out). It runs `addons/omp/install.sh`, which can also be run alone (`--help`).
   With paas.yaml (docs/ADMIN.md) the same is `omp: on` (LiteLLM's address `model.base_url` + `/v1`, model
   `model.name`) or a block `omp: {url, model, name, context, compat}`, then `paas apply`; `omp: off` leaves it out.
   A paas.yaml without `omp:` keeps the flags' values in `install.conf`, so later runs without flags keep omp.
   Needs no `xz` (python3's lzma unpacks the bundle when it is missing) and no diffutils. When the omp part fails,
   the installer says `omp: FAILED`, lists it under "left for you" and ends with a `FAILED: omp ...` line.

What lands on the VM:

| Path | What |
|---|---|
| `/opt/paas/omp/` | `bun`, `app/node_modules` (unpacked again only when the bundle's checksum changes) |
| `/usr/local/bin/omp` | the command: `paas-omp route -q` (Headroom, below; `paas omp sync -q` instead when the person has no `~/.omp/agent/config.yml` yet, e.g. ssh before the first web sign-in), then `exec /opt/paas/omp/bun .../pi-coding-agent/src/cli.ts "$@"` (omp's sources, not its 21 MB `dist/cli.js`, see "Memory"; `PAAS_OMP_ENTRY=dist` at install keeps the bundle) |
| `/usr/local/bin/omp-prompt-report`, `/opt/paas/omp/app/omp-prompt-report.ts` | what fills a fresh chat's first request, before and after the smart picker ("What fills the first request", below); read-only |
| `/usr/local/bin/omp-host`, `/opt/paas/omp/app/omp-host.ts` | all of one person's web-UI chats in one process (`addons/omp/host/omp-host.ts`, "Memory"); also runs `paas-omp route -q` (or `sync -q`) first |
| `/etc/paas/omp/models.yml` | provider `litellm` (`type: litellm`, `discovery: {type: litellm}`), base URL, the model (reasoning, context, max output, DeepSeek `compat` block, see "Tuning"); key from `!/opt/paas/bin/paas-api-key` (the same `/etc/paas/api-key` Claude Code uses; `addons/omp/install.sh --api-key-cmd` for another) |
| `/etc/paas/omp/config.yml` | `modelRoles.default: litellm/<model>`, `skills.customDirectories: [~/.claude/skills]`, and the tuned settings below ("Tuning"), one `#` comment per setting |
| `/opt/paas/bin/paas-omp` | per-person sync (below) |
| `/etc/paas/omp/extensions/` | omp extensions `paas omp sync` gives each person: a copy of `addons/omp/extensions/*.ts`; paas files no longer there are removed at install |

## Per person: `paas omp sync`

Run as the person by `paas user provision` (every sign-in) and by `paas brain on|off|sync`. Idempotent:

- `~/.omp/agent/models.yml`, `config.yml`: copied from `/etc/paas/omp/` when missing, or while the copy still starts with
  the marker line `# managed by paas (paas-omp sync); delete this line to keep your own`. Delete that line to own the file.
- `~/.omp/agent/AGENTS.md`: a marked block `# >>> paas` … `# <<< paas` with `@~/.claude/CLAUDE.md` (absolute path), so the
  person's own Claude rules and the rules of every brain they have on (paas brain imports them there) reach omp.
  Text outside the block is theirs.
- `~/.omp/agent/extensions/*.ts`: paas's omp extensions, copied from `/etc/paas/omp/extensions/` with the marker line
  `// managed by paas ...` first (delete it to keep your own copy); one paas put there that is gone from
  `/etc/paas/omp/extensions/` is removed. Today that is `paas-claude-hooks.ts` (below).
- `~/.omp/agent/mcp.json`: their Claude user MCP servers (`~/.claude.json` → `mcpServers`, stdio / http / sse).
  The mirrored names are kept in `~/.omp/agent/paas-mirror.json`: a server removed in Claude is removed here, and a
  server the person added in omp (even with the same name) is never touched.

`paas omp status [--json]` shows what is installed and mirrored. `paas omp sync --check [--json]` lists what sync
would create, update or remove, writes nothing, and exits 1 when something would change (for drift checks; the JSON has
`in_sync` and `changes: [{path, action}]`). Nothing happens when omp is not installed.

### Model profiles

When `paas-model` is installed (model profiles), `paas omp sync` writes `models.yml` and `config.yml` from
`paas-model env --engine omp --json` instead of copying `/etc/paas/omp`: the provider and model entry of
`/etc/paas/omp/models.yml` (discovery, compat, reasoning, max output) with the profile's LiteLLM address (with `/v1`
added), model id, label and context, and `paas-model api-key --engine omp` as the key command (the key of that
same profile; an `ENGINE=omp` profile without a key gets none, never the VM's key). A DeepSeek compat block is
dropped when the profile switches from a DeepSeek id to one that does not say deepseek. Without paas-model, or with
no profile in force, the files in `/etc/paas/omp` are used. After `paas model use <name>` run `paas omp sync`. A
running omp-host notices the rewritten `models.yml`/`config.yml` (mtime and size) at the next chat it opens or
prewarms, re-reads them and the key, and drops its spare session: new chats use the new model; chats already
open keep their model.

### Same settings as Claude Code

omp reads Claude Code's names, so one configuration drives both engines. Without a model profile, `paas omp sync`
takes the gateway and model from Claude Code's settings env:

| Claude Code | omp gets |
|---|---|
| `ANTHROPIC_BASE_URL` (`~/.claude/settings.json` env, then managed settings and `managed-settings.d/*.json` on top) | `baseUrl` = that address + `/v1` (LiteLLM serves OpenAI there beside Anthropic's `/v1/messages`); Headroom is added by `paas-omp route`, so paas-kit's own `127.0.0.1:8787` is skipped |
| `ANTHROPIC_MODEL`, else `ANTHROPIC_DEFAULT_SONNET_MODEL` | the model id, without Claude Code's `[1m]` marker; an alias (`sonnet`, `opus`, …) is skipped, since only Claude Code resolves it |
| `ANTHROPIC_AUTH_TOKEN`, then `ANTHROPIC_API_KEY` (process env, user and managed settings env) | the key, before the apiKeyHelper chain |
| `apiKeyHelper` (managed: `paas-model api-key` → profile key → `/etc/paas/models/site-helper`, e.g. an SSO per-person key → `/etc/paas/api-key`) | the same chain, through `paas-model api-key --engine omp` |

Order: an omp model profile, then a Claude model profile, then Claude Code's settings, then `/etc/paas/omp` (root's
`omp:` in paas.yaml). omp runs the key command once and keeps the key until LiteLLM answers 401; then it runs the command
again and retries the request, so an expiring SSO key is renewed without an error in the chat.

### Brains

`paas brain on <brain>` adds the brain's marketplace to omp too (`omp plugin marketplace add <dir>`,
`omp plugin install <plugin>@<marketplace> --scope user`); `off` uninstalls and removes it. omp reads Claude plugin
marketplaces natively, so the brain's skills, agents, commands and plugin MCP servers (`.mcp.json`, named
`<plugin>:<server>`, e.g. `mcp__paas_brain_san_powerflex_list_sdc`) work there. All omp steps are best-effort: a failure
is a `note:`, the Claude side is never affected. The state is in `~/.claude/paas-brains.json` (`"omp"` per brain), so a
brain switched on before omp was installed is added at the next `paas brain sync`.

omp installs a **copy** of each plugin (`~/.omp/plugins/cache`), while Claude Code reads a directory marketplace in
place. So when a brain changes (`paas brain update`), the next sync installs its plugins in omp again
(`omp plugin install --force`); a failed install is tried again at the next sync. (Before this, omp answered "already
installed" and kept the old copy.)

Team brains (`paas team use <team>`) do the same: the active team's plugin is installed in omp too (state in
`~/.claude/brain/teams/.omp.json`), installed again when the plugin folder changes (a `paas team sync` that only brings
knowledge changes nothing in omp), and removed at `paas team off` or when another team is used.

## Headroom

When paas-kit routes omp through Headroom it writes `/etc/paas-kit/route.json`:
`{"omp": {"via_headroom": true|false, "base_url": "http://127.0.0.1:8787/v1", "upstream": "<LiteLLM>/v1"}}`.
omp takes its address only from `models.yml` (not from the environment), so `paas-omp` sets `baseUrl` there:
Headroom's `base_url` when `via_headroom` is true and `upstream` is the LiteLLM address this person's file is for
(compared without a trailing `/` or `/v1`), otherwise that LiteLLM address. A person on a model profile with another
LiteLLM therefore goes straight there. `paas omp sync` applies it, and `paas-omp route -q` (file reads only, ~25 ms)
runs before every `omp` and `omp-host` start, so turning Headroom on or off reaches the next omp start without a sync.
A running omp-host checks `route.json` at each chat it opens and runs `paas-omp route -q` again when it changed, so the
web UI's next omp chat follows too (before, it kept the old address until the host was killed).
Only a `models.yml` that still starts with the marker line is changed. The LiteLLM address is kept in
`~/.omp/agent/paas-mirror.json` (`litellm_base_url`). `PAAS_KIT_ROUTE` overrides the route file's path (tests).

## Hooks: Claude Code hooks and deny rules in omp

`addons/omp/extensions/paas-claude-hooks.ts` (installed per person by `paas omp sync`) makes omp run the same hooks and
permission rules Claude Code runs for that person, read the way Claude reads them, managed first:
`/etc/claude-code/managed-settings.json` + `managed-settings.d/*.json`, `~/.claude/settings.json`, and every enabled
plugin's `hooks/hooks.json` (`enabledPlugins`; the plugin found through `~/.claude/plugins/installed_plugins.json` or
its marketplace, e.g. paas-kit's `rtk@paas-kit`; `${CLAUDE_PLUGIN_ROOT}` set). So rtk rewrites omp's shell commands,
brain guard hooks can block, code-graph's PostToolUse runs after edits, SessionStart notes reach the model.

| Claude | omp |
|---|---|
| PreToolUse (exit 2, `decision: block`, `permissionDecision` deny/ask/allow, `updatedInput`, `additionalContext`) | before each tool call; ask = a confirm dialog (blocked in `-p`), allowed without one in yolo (below) |
| PostToolUse / PostToolUseFailure (exit 2, `decision: block`, `additionalContext`) | after each tool call; the text goes to the model |
| SessionStart (startup, resume, clear, compact) | its context is added to the system prompt; in web chats once per chat, with the chat's session id (not for the spare session omp-host makes ahead of a chat) |
| UserPromptSubmit (block, context) | before each prompt |
| Stop (`decision: block` continues), PreCompact, SessionEnd | Stop after each answer of the main chat (not subagents, as in Claude Code), before compaction, SessionEnd when the chat closes (UI close, 10-min idle stop, host exit; capped at 5 s). Hooks run as the person in the chat folder (`~/chats`) with their HOME, so `git push` uses their git credentials; a brain's note-and-push hooks work as in Claude Code (`tests/test_omp_notes_hooks.py`) |
| `permissions.deny` / `ask`: `Bash(git push:*)`, `Bash(rm *)`, `Read(//etc/x/**)`, `Edit(~/x/**)`, `WebFetch(domain:x)`, `WebSearch`, `mcp__server` | checked on every call, before and after hook rewrites; `Bash` rules per sub-command (`&&`, `;`, pipes, `$( )`); paths resolved through symlinks; a denied directory denies what is under it |

In web chats each run shows as a hook marker row ("Stop hook · ran · 0.8 s", "Stop hook · asked to keep going"), live and after a reload, the same rows Claude chats show (docs/CHAT-EVENTS.md, `hook`).

**Bypass.** omp's `yolo` approval mode is Claude's `bypassPermissions`: `--yolo` / `--auto-approve`, the approval mode
of the session (omp's default, `tools.approvalMode: yolo` in the `config.yml` install.sh writes, or a web-UI chat in
bypass: omp-host sets it per chat, and the extension reads the session's own settings, so chats in other modes in the
same host keep asking). In yolo, hooks get `permission_mode: "bypassPermissions"` (`acceptEdits` for `write`, else
`default`), and an "ask" (a hook's `permissionDecision: "ask"`, a `permissions.ask` rule) is allowed without a dialog,
as Claude Code does with the managed PermissionRequest hook (docs/SETTINGS.md "Bypass"). A hook's deny, exit 2 and
deny rules still block in every mode, as in Claude Code; the platform writes no deny rules of its own, so only the ones
root adds in a drop-in or a person writes in their settings are left. `tests/test_bypass_e2e.sh` checks both engines.

Tool names are given to hooks as Claude's (`bash`→`Bash {command}`, `read`→`Read {file_path}` or `WebFetch {url}`
for a URL, `write`→`Write`, `edit`→`Edit {file_path, ...}` (the file read out of omp's edit input), `grep`, `glob`,
`web_search`→`WebSearch`, `task`→`Task`, `todo`→`TodoWrite`, `mcp__srv_tool`→`mcp__srv__tool`). Settings `env` is set
for omp's own commands too (not `ANTHROPIC_*`). A hook that crashes or times out is ignored (Claude does the same);
deny rules fail closed (an unreadable managed settings file blocks every tool). `disableAllHooks` and
`allowManagedHooksOnly` are honoured. Cost: ~0.1 ms per tool call without a matching hook, otherwise the hook's own
run time (rtk: ~15-20 ms per shell command). `PAAS_CLAUDE_HOOKS=0 omp ...` turns it off for one run;
`PAAS_CLAUDE_HOOKS_LOG=/tmp/h.jsonl` logs every hook run and decision.

Not mapped: `prompt` / `agent` / `http` hook types; Notification, PermissionRequest (in yolo the extension allows the
ask itself), SubagentStart/SubagentStop,
PreCompact's manual/auto distinction; `permissions.allow` and `defaultMode` (omp has its own approval modes); project
`.claude/settings*.json` hooks; omp-only tools (`eval`, `browser`, `ast_edit`, `lsp`, ...) reach hooks under their omp
names, and deny rules only apply to them by bare name (e.g. `"eval"`); `transcript_path` is omp's session file, not a
Claude transcript; hooks have at most ~25 s per tool call (omp's handler limit is 30 s).

## Extensions

paas ships its omp extensions as plain TypeScript files in `addons/omp/extensions/`, not inside the omp bundle.
`install.sh` copies them to `/etc/paas/omp/extensions/`, and `paas omp sync` gives each person a copy in
`~/.omp/agent/extensions/`, where omp loads every `*.ts` at start. They are built in either way: the VM is offline and
nothing is downloaded. Rebuilding the bundle would need internet (`bun add`), and a change would mean another 116 MB of
binary parts. Each extension is dependency-free (`node:*` and Bun only), because pi-mono packages that import
`@earendil-works/pi-*` do not load in omp.

| Extension | Default | What it does | Switch |
|---|---|---|---|
| `paas-claude-hooks.ts` | on | The person's Claude Code hooks and deny rules ("Hooks" above) | `PAAS_CLAUDE_HOOKS=0` |
| `paas-lint-on-edit.ts` | **on** | After omp writes or edits a `.sh`/`.bash`/`.ksh` (or a file with an sh/bash/python shebang), `.py`, `.json` or `.yaml`/`.yml` file, it checks that the file still parses: `shellcheck -S warning` if installed, else `bash -n`; Python `ast.parse`; JSON and YAML in process (Helm/Jinja files are skipped). When a check fails, it adds a note to the tool result. It never removes text and stays silent when the file is fine. The idea comes from pi-lens (MIT). | `lint-on-edit = off` |
| `paas-smart-picker.ts` | **on** | Sessions start with less context: each big group of MCP tools (per server), skills (per plugin or skills folder) and brain reference docs is one line in the prompt (name, count, short summary), and the model finds what it needs with one tool, `catalog_search` (query, kind tool/skill/doc/any), which returns the best matches with their full usage. Rules and guardrails stay in full ("Smart picker" below). | `smart-picker = off` |
| `paas-loop-guard.ts` | **on** | Stops a model that keeps making the same tool call (same tool, same arguments) in one reply, the "run . run . run ." loop open models fall into. At the 3rd identical call the model gets a note before its next step (the call, its last result, "change your approach or say what blocks you"); at the 6th the reply is stopped and the chat shows why as an error card. Calls taking turns still count. | `loop-guard = off`; `loop-guard.warn = 3`, `loop-guard.stop = 6` (0 = never stop) |
| `paas-context-prune.ts` | **off** | Once a session has piled up enough output (`batch-bytes`), it hides the middle of big tool outputs that are older than the last `keep-turns` user turns. The first and last 20 lines stay word for word, and the note left in place points to `context_tree_query {"id": ...}`, which returns the full output (with an optional `grep`). It never touches errors, MCP results (including MCP tools run as bash commands), outputs that mention an error, alert, warning, critical, degraded, offline, denied, timeout and similar words, images, or recent turns. The session file keeps everything. This is a port of pi-context-prune (MIT, Arnav Gupta) without its summarizer model. | `context-prune = on` |

**Switches.** Each switch is one `name = on|off` line. The team's file is `/etc/paas/omp/extensions.conf`, which
install.sh writes once and later only adds new switches to. A person's `~/.omp/agent/paas-extensions.conf` wins over
it, and the environment wins over both (`PAAS_OMP_CONTEXT_PRUNE=on omp`, `PAAS_OMP_LINT_ON_EDIT=off omp`). The files
are read when omp starts. Tunables use the same files: `context-prune.keep-turns = 4`, `.min-bytes = 8000`,
`.batch-bytes = 60000`, `.head-lines = 20`, `.tail-lines = 20`, `lint-on-edit.shellcheck = off`, and
`smart-picker.min-group = 8`, `.top = 5`, `.embeddings = auto|off|<model id>`, `.tools / .skills / .docs = on|off`,
`.instructions = on|off`, `.instructions-max = 800`.
`/paas-prune`, `/paas-lint`, `/paas-picker` and `/paas-loop` show the state. When context-prune or smart-picker is off, it registers
nothing except that command: no tool and no change to the prompt.

**Why context-prune is off.** With prune off, the model always sees alert text, MCP results and command errors whole,
and the vLLM prefix cache keeps hitting. Prune changes what the model sees and how much of the prompt is cached again
(each batch rewrites the conversation from the first output it hides). omp's own cache-aware trimming is already on
(`compaction.supersedeReads`, `compaction.dropUseless`, and compaction at 80%). Turn prune on for a person whose long
log or listing sessions hit compaction often, and check `/paas-prune`.

**Smart picker.** omp already keeps MCP schemas out of the prompt (`tools.commands`: one catalog line per tool,
`--help` on demand) and skill bodies (one `- name: description` line per skill). With many servers and plugins those
lines are most of the prompt: a Grafana MCP server with every category on is 174 lines (~5K tokens), 34 skills ~1K,
and a brain whose rules import its reference docs puts every doc in every request. `paas-smart-picker.ts` changes
only the prompt omp built (`before_agent_start`), per group:

- **Behind search:** the MCP tools of a server omp runs as commands, when the server has `min-group` (8) tools or more,
  or omp's own bound left some of them out ("Additional mounted MCP tools omitted": these become findable); the
  skills of a plugin (or a skills folder) with 8 or more skills (their names stay on the group line, so `skill://name`
  still works); the files that the context files import (`@path`) from a `docs/`, `doc/`, `reference(s)/`,
  `knowledge/` or `kb/` folder, or that say `smart-picker: search` in their front matter, per brain (when they are 8
  or more, or 3 KB or more). A plugin's `docs/` and `references/` files are searchable too (they were never inlined).
- **Shortened:** each MCP server's instructions (omp puts them under "MCP Server Instructions", up to 4,000 characters
  per server) when they are longer than `smart-picker.instructions-max` (800 characters): the first paragraph (cut at
  ~300 characters) and the lines that read as a rule or warning (never, must, do not, always, only, confirm, warning,
  destructive, ...; Hebrew lines too), up to `instructions-max` characters of them, stay, with a pointer line; the
  same for omp's notice of instructions from a server that connected after the prompt was built; the full text is found with `catalog_search` (kind
  "doc", group = the server). `smart-picker.instructions = off` keeps them whole. Ten servers with long instructions
  were ~11K tokens of every request on a person's VM.
- **Stays in full:** every context file (`AGENTS.md`, the person's `~/.claude/CLAUDE.md`, each brain's `CLAUDE.md` or
  `rules/main.md` and whatever it imports from elsewhere: rules, guardrails), any imported file in a `rules/` folder,
  any `CLAUDE.md` / `AGENTS.md` / `main.md`, any file with `always: true` or `smart-picker: always` in its front matter;
  small groups; omp's own tools; short MCP server instructions; hooks (untouched); the session's history.
- **The search tool:** `catalog_search {"query": "...", "kind": "tool|skill|doc|any", "group": "<server/plugin>"}`
  returns the top 5: an MCP tool's command, description and arguments (`Usage (bash): mcp__x_y -j '{...}'`, so no
  `--help` round trip), a skill's description and `skill://` path (the first skill also with its instructions), a
  doc's best passages and path. A group the query names ("the grafana tools") ranks first.
- **Ranking:** BM25 over names (weighted), descriptions, argument names and text, built in. When the session's model
  goes through LiteLLM (provider `litellm`, as paas installs it) and LiteLLM serves an embedding model, embeddings are
  fused with BM25 (reciprocal rank fusion). Detection, once per session at the first search: `GET <baseUrl>/model/info`
  (LiteLLM: a model with `mode: embedding`), else `GET <baseUrl>/models` (an id with `embed` in it);
  `smart-picker.embeddings = <id>` names one, `off` keeps BM25. Vectors are cached per item text hash in
  `~/.omp/agent/cache/paas-smart-picker/<model>.json`. Only the model's own base URL is called; any error means BM25.
- **Safe:** the prompt is changed only after the index is built, and only the lines of items in the index are taken
  out; a doc is taken out only where its text is found in the prompt (whitespace-insensitive); with no `catalog_search`
  among the active tools (e.g. `--tools read,bash`) or no `bash` for MCP commands, nothing is grouped; any error leaves
  omp's prompt as it was (the full catalog). omp announces mounted commands again when the first prompt block changes
  ("Tool command inventory changed"); the extension drops the lines of that notice the model already has.

On a person's VM the prompt shrinks by ~5K tokens per request with a Grafana-sized server, plus the skill and doc lines;
the mock A/B ("Compare", below) shows the same pass rate on every set with 30-40% fewer input tokens. A real model may
judge a group line worse than a full list: check with the real-model command there before relying on it for a team,
and turn it off per person (`smart-picker = off` in `~/.omp/agent/paas-extensions.conf`) or per team
(`/etc/paas/omp/extensions.conf`).

**What fills the first request.** `paas omp prompt-report` builds a fresh chat's session the way `omp render-system` does
(settings, model, context files, skills, rules, extensions, MCP servers), runs the extensions' `before_agent_start`
once as a chat's first message does, and prints the token estimate (characters / 4) of the system prompt before and
after the extensions (the difference is the smart picker), of each part (headings, each context file, each MCP
server's command lines, the skills list, MCP server instructions) and of each tool schema. Nothing is sent to a model
and nothing is saved. Run it as the person in the folder their web chats use:

    runuser -l <person> -c "/usr/local/bin/omp-prompt-report --cwd ~/chats"   # --json for machines, --show for the text

(not `sudo -u`: Rocky's sudo PATH leaves out /usr/local/bin)

Without it (an older install), omp's own `omp render-system` prints the prompt before the extensions and
`omp render-system --tool-prompts` the tool schemas.

**Checked at install.** After installing, `install.sh` runs `check-extensions.sh`, which starts one headless omp per
extension (`omp --mode rpc --no-session --offline --trusted-extension <file>`). That is omp's own loader, with a
throwaway HOME and no model call. It then starts one more omp with all the extensions together. If any extension did
not load, the install fails and names it with omp's error, e.g.
`NOT LOADED: x.ts: Failed to load extension: Missing 'default' export in module '.../legacy-pi-ai-shim.ts'`
(a pi-mono import). Without this check omp would skip the file and only print a notice at start.
`PAAS_OMP_SKIP_EXTCHECK=1` skips the check. Run it by hand on a person's copies:
`sh /opt/paas/omp/check-extensions.sh ~/.omp/agent/extensions/paas-*.ts` (`--json` for machines).

**Not ported, because omp already does it:**
- pi-mcp-adapter (lazy MCP tools): omp's `tools.commands` (on by default) mounts every MCP tool as a bash command.
  Only a one-line catalog entry per tool goes into the prompt, and the schema comes from `<command> --help` on demand.
  We checked this with a test server: none of its 8 tools became a top-level tool schema. `mcp.shared` runs each
  server once for all of a person's chats, and `mcp.idleStopMinutes` stops idle ones.
- pi-lens (LSP and lint feedback): omp's LSP runs diagnostics after writes (`lsp.diagnosticsOnWrite`) for any
  language server that is installed (ruff, pyright, bash-language-server, yaml-language-server, ...).
  `paas-lint-on-edit` covers the VM, which has none.
- pi-jev-skill-picker (skills on demand): its ranking is a cloud service (TypeSafe Jev). omp already lists skills by
  name and short description and loads a skill's body only when it is used; `paas-smart-picker` (above) does the
  picking offline, for tools and docs too. `skills.manualSkills` hides rarely used skills from the list by hand, and
  they still work as `/skill:<name>`.

**Not ported for other reasons:** pi-hypa (output compression) has the FSL-1.1 licence, which is not MIT or Apache
until two years after each release, and it needs its own binary. rtk (through the hooks) and Headroom already
compress output.

## Tuning

Four of them are paas.yaml settings, kept through updates and copied to everyone by `paas apply`:

| paas.yaml | Default | What |
| --- | --- | --- |
| `omp.effort` | high | default thinking (`defaultThinkingLevel`; DeepSeek: off, low, high, max); a chat's effort menu overrides it |
| `omp.edit_mode` | replace | how omp edits files (`edit.mode`, pinned with `PI_EDIT_VARIANT`): replace or hashline |
| `omp.idle_minutes` | 10 | an idle omp chat process exits after this long (`OMP_RPC_IDLE_MINUTES`) |
| `omp.prewarm` | on | one omp host started ahead of the first message (`OMP_PREWARM`) |

`paas config set omp.effort low omp.idle_minutes 30`, then `paas apply`. Effort and edit mode go into the team's files
in `/etc/paas/omp` (and `site.json`, which the installer reads when it writes them again); each person's copy follows
within the same apply. Idle minutes and prewarm go into `/etc/paas/engine.env`, which every person's web UI reads;
their UI restarts onto it once no chat of theirs is running. They need no omp address: they tune the omp that is there.

`addons/omp/install.sh` writes these defaults into `/etc/paas/omp/config.yml` (each with a comment). Measured against
a stand-in model that answers at once (so only omp's own cost shows), omp 19.6.1, warm `~/.omp`:

| | omp defaults | tuned |
|---|---|---|
| `omp -p` per message, wall time / peak memory | 2.4-2.7 s / 490 MB | 2.2-2.4 s / 426 MB |
| public hosts contacted per start | 7 (catalog.stencil.so, hyper.charm.land, api.kilo.ai, api.venice.ai, zenmux.ai, api.commandcode.ai, coding-intl.dashscope.aliyuncs.com) + 4 local ports | none (checked with `strace -f -e trace=connect`) |
| request to the model, first turn | 35.7 KB (11 tools) | 27.6 KB (9 tools) |

In the web UI a chat pays omp's start (~1.3 s) once: the second and later messages add ~25-35 ms. How the chats are
hosted, and what that costs in memory, is in "Memory" below.

Why each setting:

- **No network at start.** `disabledProviders` lists every built-in provider that fetches a public catalog, probes a
  local port (ollama 11434, lm-studio 1234, llama.cpp 8080/9931) or switches itself on from environment credentials
  (amazon-bedrock, azure, ...): on a dark site those only cost DNS failures and timeouts, and a cloud provider must
  never be a silent fallback. `models.yml`'s own `discovery: {type: litellm}` replaces omp's built-in litellm
  discovery, which downloads catalog.stencil.so at every start. `models.offline/noJudge/noSpotlight` (what
  `--offline` sets) keep side models on the team model. `startup.checkUpdate`, `marketplace.autoUpdate`,
  `usage.refreshInterval`, `telemetry.otlpExportEnabled`, `dev.autoqa` (reports to qa.omp.sh) are off.
- **Tools.** `web_search`, URL `fetch` and `browser` need the internet. `eval` (Python/JS cells) duplicates bash, adds
  ~4 KB of schema plus prompt sections, and a Python kernel per chat. Left: bash, read, edit, write, grep, glob, todo,
  task, wait (and lsp when a language server is installed; started lazily). Fewer, familiar tools help a mid-size model
  pick the right one.
- **Approvals: `tools.approvalMode: yolo`** (omp's own default, written out so it is visible): tools run without
  approval prompts, as Claude Code in bypass; the web UI's Accept edits and Default modes still give omp
  `write` / `always-ask` per chat. Hooks' "ask" in yolo: see "Hooks" above.
- **Plan mode** (the web UI's Plan, with omp-host): omp's own plan mode, switched per message. omp keeps every tool
  read-only except its plan file (`local://<slug>-plan.md`), adds its plan prompt, and the model submits the plan with
  `propose <slug>`. The chat shows the plan card (Build / Revise). Build ends plan mode and omp builds the plan in the
  same turn, without approval prompts; Revise keeps plan mode on for the next message. Approved plans are journaled in
  the session, so a reload shows the card with its plan. Without omp-host (`OMP_HOST=0`) Plan is still `always-ask`.
- **Edit a sent message** (with omp-host): the message's Edit puts its text back in the composer; sending moves omp's
  session past that message (`navigateTree`, the old turn stays in the file as a branch) and the conversation
  continues from just before it with the new text. Editing the first message starts the conversation over in the same
  session. History gives each user message its omp entry id as the edit anchor.
- **Edit format: `replace`** (`old_string`/`new_string`, as in Claude Code). omp's default `sloppy` is its own patch
  language and `hashline` addresses lines by hash; omp itself switches DeepSeek (and Kimi, MiniMax, ...) from hashline to
  replace, and open models are trained on str_replace-style edits.
- **Prefix caching.** `provider.appendOnlyContext: on` keeps the system prompt, tools and history byte-identical
  between requests, so vLLM/SGLang behind LiteLLM reuse the cached prefix every turn (omp only turns this on by itself
  for loopback addresses). `providers.cacheWarming: off`: vLLM's cache does not expire, so omp's one-token keep-alive
  requests are pure load.
- **Retries: `retry.maxRetries: 3`, `retry.baseDelayMs: 2000`** (omp's defaults: 10 and 500 ms). Each try of a
  failing model call is already up to 6 requests in omp's transport (not a setting in 19.6.1), so omp's default sent
  66 requests and took ~230 s for one message while LiteLLM answered 503; with 4 tries it is 24 requests and ~76 s
  before the error shows (measured with a 503 stand-in). Headroom makes one upstream attempt per request
  (`HEADROOM_RETRY_MAX_ATTEMPTS=1`, set by paas-kit) since both engines retry by themselves. In the web UI a
  retried attempt leaves no error card; only the last failure shows (docs/CHAT-EVENTS.md).
- **Context (512K).** omp's window is 524288 tokens (`--omp-context` / paas.yaml `omp.context` or `model.context`),
  the same as Claude Code's (`paas user context`, set to 524288 at install). `compaction.thresholdPercent: 80`
  compacts at ~419K, leaving ~105K for a long answer (64K max output) and tool output. Set it to what LiteLLM's
  backend really serves (vLLM `--max-model-len`): a window larger than that ends in a 400 instead of a compaction. `methodOrder: [shake, handoff, soft]`: shake first
  (elides old tool results and large blocks without a model call, so the conversation itself stays word for word),
  a handoff summary only when that is not enough; it drops methods that need another service (`remote`,
  `spotlight`) or image input (`snapcompact`); `idleEnabled: false` stops
  surprise summaries of a chat nobody is reading.
- **DeepSeek wire settings.** `models.yml`'s model gets a `compat` block when its id contains `deepseek`
  (`--compat deepseek` forces it for a LiteLLM alias, `--compat none` leaves it out): `maxTokensField: max_tokens`,
  `supportsToolChoice: false`, `reasoningContentField: reasoning_content`, `requiresReasoningContentForToolCalls`,
  `allowsSyntheticReasoningContentForToolCalls: false`, `requiresAssistantContentForToolCalls`,
  `supportsDeveloperRole: false`, `supportsStore: false`, `supportsReasoningEffort` and `reasoningEffortMap`
  (minimal/low → low, medium/high/xhigh → high, max → max). omp lays a model's `compat` over its own guess field by
  field. omp 19.6.1 already guesses these for the id `deepseek-flash` (its rules know that id), but for any other id
  behind LiteLLM it sends `max_completion_tokens`, `store` and no `reasoning_content` on tool-call turns, which DeepSeek
  answers with 400 in thinking mode (checked against a mock LiteLLM: with the block, every id sends `max_tokens`, no
  `tool_choice`, and the reasoning back with each tool call).
- **Thinking.** `defaultThinkingLevel: high` = `reasoning_effort: high` on DeepSeek (change it for everyone with
  `paas config set omp.effort low`, then `paas apply`). The model also gets DeepSeek's
  own ladder, `thinking: {mode: effort, efforts: [low, high, max]}`: without it omp offers minimal..xhigh, which all
  reach DeepSeek as low or high, and clamps `max` down to high. The UI's effort menu (per chat) lists off, low, high
  and max, read from `~/.omp/agent/models.yml` (no omp process). Checked against a mock LiteLLM with omp 19.6.1:
  low/high/max send `reasoning_effort` low/high/max; `off` sends `low` (omp's lowest tier: this compat has no way to
  switch DeepSeek's thinking off).
- **Parallel tool calls** need nothing: omp runs the tool calls of one answer concurrently, and does not send
  `parallel_tool_calls` (LiteLLM/vLLM default to allowing them).
- **Load on the shared model.** `task.maxConcurrency: 4` (omp's default 32 subagents at once would queue on one GPU
  server). Already off by default and left off: advisor, memory backends, autolearn, speech/STT/TTS, prewalk, goal
  auto-continue in the UI.
- **Server, not laptop.** `recap`, `completion.notify`, `power.sleepPrevention`, `startup.quiet/setupWizard`.

## Memory

Measured on the VM image (omp 19.6.1, Bun 1.4.4, tuned config, `scripts/ab-engines-mock.py` answering after 1 s, one
small coding task with one shell call per chat, all chats at once). Peak RSS summed over every process the engine
started, omp's per-person daemon included:

| chats running at once | 1 | 3 | 5 |
|---|---|---|---|
| omp, one `omp --mode rpc` per chat from `dist/cli.js` (before) | 755 MB | 1529 MB | 2321 MB |
| omp, one `omp --mode rpc` per chat from `src/cli.ts` | 401 MB | 981 MB | 1564 MB |
| omp, one `omp-host` for all chats (now) | 424 MB | 435 MB | 433 MB |
| Claude Code, one `claude -p` per chat | 110 MB | 331 MB | 554 MB |

Where an omp process's ~420 MB went (`/proc/<pid>/smaps_rollup`, `bun:jsc` `heapStats()`, process started from
`dist/cli.js`, after one message):

- ~57 MB code mapped from files: the `bun` binary (41 MB) and omp's native addon `pi_natives.linux-x64.node` (16 MB).
- ~155 MB a second JavaScript engine: omp starts a session-lease Worker thread (`__omp_worker_session_lease`) as soon as
  its per-person daemon runs, and a Worker re-enters the CLI entry. With `dist/cli.js` that is the whole 21 MB bundle
  parsed again (measured alone: 157 MB; from `src/cli.ts`: 45 MB).
- ~150 MB the main thread's copy of the bundle: parsing 21.5 MB of JavaScript (72,700 function executables;
  `omp --version` alone peaks at 160 MB and takes 0.8 s).
- ~65 MB live JS heap (+~20 MB buffers): settings, model catalog, tool registry, the session.
- Not in that number: the daemon (`__omp_worker_daemon`, one per person, shared by all their omp processes; it runs
  bash sessions, MCP/LSP hosting, file-change tracking) is another ~200 MB idle and ~350 MB after shell calls from
  `dist/cli.js`, ~130 MB from `src/cli.ts`. It exits a few seconds after its last client.

Not the cause: Bun/JSC options (`--smol`, `BUN_JSC_forceRAMSize`, `BUN_JSC_useDFGJIT=0`), mimalloc
(`MIMALLOC_PURGE_DELAY=0`, `MIMALLOC_ARENA_EAGER_COMMIT=0`) and `MALLOC_ARENA_MAX=2` each moved it by under 10 MB.
An idle process gives memory back slowly (420 MB -> ~275 MB after a few idle minutes).

What changed:

1. **`omp` runs `src/cli.ts`.** omp's TypeScript sources ship in the npm package and are one of its supported
   distributions; Bun transpiles and loads only the modules a run uses, and Workers load only their own module.
   Per process ~280 instead of ~420 MB, daemon ~130 instead of ~350 MB, `omp --version` 50 ms instead of 0.8 s, time
   to ready the same (~1.3 s). Same omp, same behaviour; `PAAS_OMP_ENTRY=dist` at install goes back.
2. **One `omp-host` per person** (`addons/omp/host/omp-host.ts`). It starts omp exactly as `omp acp` does (omp's own
   multi-session mode: settings, model scope, extensions and rules resolved per folder by omp) and keeps one omp
   session per chat, each with its own folder, session file, model, thinking level and approval mode, but speaks a
   small JSON-lines protocol that carries omp's native events (the ones `omp --mode rpc` prints) tagged with the chat.
   The web UI starts it when a chat view shows omp, or else on a person's first omp message (`omp-runtime.provider.js`,
   "Start time"). Each further chat adds ~5-35 MB,
   not ~420 MB. Prompts of different chats run concurrently (5 chats with a 2 s shell call each finish in 2.9 s),
   each tool runs in its chat's folder, `abort` stops one chat only, a resumed chat reopens its transcript.
   Idle chats close after `OMP_RPC_IDLE_MINUTES` (10; paas.yaml `omp.idle_minutes`), at most `OMP_HOST_MAX_CHATS` (8) idle ones stay open, and
   the host exits 10 minutes after its last chat closed. `OMP_HOST=0` in the server's environment goes back to one
   `omp --mode rpc` per chat (`OMP_RPC_IDLE_MINUTES`, `OMP_RPC_MAX_PROCESSES`; `OMP_RPC=0`: one process per message);
   a host that cannot start does the same by itself for 10 minutes.
   While a prompt runs the host keeps `~/.omp/run/busy-<pid>` (`OMP_HOST_BUSY_DIR`): the gate's idle stop and
   `paas user refresh` wait while it names a live omp-host, so they no longer kill a reply in progress. An idle,
   prewarmed host has no marker and does not keep the UI awake. The host still runs in the UI's own unit
   (`paas-ui@`), not the run host, so a restart of the UI (crash, `systemctl restart`) still ends a running omp reply.

Limits of the host: all of a person's chats share one JavaScript thread (the model's streaming and tool I/O are
asynchronous, but a CPU-heavy step in one chat, e.g. a very large grep result, delays the others' events for that
long), and a crash of the host ends the running message of each of that person's chats (the transcripts are on disk;
the next message starts the host again). Each chat has its own UI context, so omp's approval prompts, selects,
confirms and ask dialogs show as the chat's permission prompt, as with `omp --mode rpc`, and the host sends the same
live frames (omp's rpc forwarder with the web UI's event filter). MCP: omp's ACP factory leaves MCP servers to the ACP client, so
the host passes `enableMCP: true` back in; each chat gets the person's `~/.omp/agent/mcp.json` servers as with
`omp --mode rpc` (checked: the MCP tool is offered to the model in both), shared through omp's daemon (`mcp.shared`).

## Start time

From pressing Enter on a new chat's first message to its request reaching the model (web UI in headless Chromium,
`omp-host` with the tuned config and `paas omp sync`, 12 MCP servers from `scripts/ab/mcp`, the four paas
extensions, 8 skills; a mock model that logs when each request arrives; 3 runs each, omp 19.6.1):

| | first message | message 2 |
|---|---|---|
| before: the host starts with the first message | 1.65-1.82 s | 0.02 s |
| now, not prewarmed (`OMP_PREWARM=0`, or sent within ~1 s of opening the view) | 1.47-1.89 s | 0.02 s |
| now, prewarmed (the chat view had omp on screen for ~1.5 s or more) | 0.16-0.21 s | 0.02 s |

Where the 1.7 s went: ~0.85 s Bun loading omp's modules before the host is ready, ~0.3 s making the chat's session
(settings for the folder, rules, skills, context files, slash commands, tools, extensions loaded, MCP servers attached
through omp's daemon), ~0.03 s finding a transcript to resume (every session folder is searched), ~0.1 s preparing
the prompt (the model's key command, compaction check, extension hooks), the rest the web UI.

What changed:

- **Prewarm.** The chat view calls `POST /api/providers/omp/prewarm {projectPath, sessionId?}` when it shows omp: a
  new chat, an omp chat opened, omp picked as the engine, and again when a message starts being typed. The server
  (`prewarmOmp`) starts the host if none runs and sends it `prewarm`: the host makes a spare session for that folder
  and waits for slow MCP servers (up to 5 s, or until a chat takes the spare) and the model's key. The chat's first `open` takes the spare and does only
  what is per chat: its session id (or resumed transcript), model, thinking level, approval mode, UI and the
  extensions' `session_start`. Nothing is sent when the chat on screen is already open in the host or the folder got a
  spare in the last 30 s. One spare at a time (~50 MB); it is dropped after `OMP_HOST_SPARE_MINUTES` (10), and a
  prewarmed host that gets no chat exits after `OMP_RPC_IDLE_MINUTES` like an idle one (an idle prewarmed host:
  ~260 MB). Rules and context files are read again by omp at each prompt, so a spare does not carry stale ones; skills
  and MCP servers are those of when it was made. `paas config set omp.prewarm off` (paas.yaml; `OMP_PREWARM=0` in the server's environment) turns it off.
- **A first start sees every MCP server.** omp gives MCP servers 250 ms before a session's first prompt and adds slower
  ones later; on a first start (omp's daemon has no tool lists cached yet) the first request lacked some servers'
  tools (35.5 KB request instead of 39.1 KB). A spare waits for them.
- **New chats skip the transcript search** (`"fresh": true` in `open`: the id was just made up for the chat).
- Already so, kept: MCP servers run in omp's per-person daemon (`mcp.shared`) with their tool lists cached there, so a
  session attaches to them in milliseconds; `tools.commands` puts MCP tools in the prompt by name only. omp's
  LiteLLM model listing (`discovery`) runs in the background at start and does not hold up the first request.

## Gaps: what carries over, and what does not

Carries over: brains' plugins, skills and rules; `~/.claude/skills`; the person's `~/.claude/CLAUDE.md`; their Claude
user MCP servers; the team model via LiteLLM.

Gaps:

- Claude Code hooks and deny rules run in omp through `paas-claude-hooks.ts` (above), with the gaps listed there.
- Headroom: omp's model discovery (`/model/info`, `/v1/models`) also goes through Headroom when omp is routed there;
  if Headroom does not pass those through, omp still uses the model named in `models.yml`.
- Turning DeepSeek thinking on or off on vLLM (`chat_template_kwargs`) is LiteLLM's model config; omp sends
  `reasoning_effort` (low/high/max).
- Of `/etc/claude-code/managed-settings.json`, omp follows the hooks, deny/ask rules, env and enabled plugins' hooks;
  apiKeyHelper does not apply. Required brains reach omp through `paas brain sync`, but nothing stops a person from
  removing them in omp, or deleting the extension's marker line.
- Agents in your own `~/.claude/agents` are not used by omp's task subagents. Brain plugins' agents are (omp reads Claude
  plugin agents, drops their `model:` so they run on the team model, and maps Claude tool names).
- Per-project Claude MCP servers (`~/.claude.json` → `projects.<dir>.mcpServers`) are not mirrored; a project's
  `.mcp.json` / `.claude/mcp.json` is read by omp itself.
- With omp's own defaults it tries public hosts at every start (model catalogs, some providers' discovery, local model
  ports); the installed `config.yml`/`models.yml` turn all of them off (see "Tuning"). A person who owns their
  `config.yml` (marker line deleted) gets them back.

## Try it

```sh
omp                                        # interactive, on litellm/<model>
omp -p --offline "explain this repo"       # one shot
paas omp status                            # also: which omp command runs, and what it runs
paas omp check                             # one 1-token request to omp's model address, with your key
```

`paas omp check` tells apart: answers; the key refused; a gateway that admits only Claude Code (omp can never pass it:
give omp an OpenAI-style LiteLLM address); no OpenAI chat/completions there (404); the certificate not trusted; nothing
answering (an `http://` address of a server that listens only on https hangs like this). As root, for a person:
`runuser -l <name> -c 'paas-omp check'` (sudo on RHEL leaves `/usr/local/bin` out of PATH unless the installer added it).

## Compare it with Claude Code on your model

`scripts/ab-engines.py` runs the same 15 small coding tasks through both engines, as an ordinary person on the VM,
with each engine's own setup (the one the web UI uses), and reports tasks passed, time, turns, tool calls, tokens
and peak memory: `python3 scripts/ab-engines.py --repeat 3` (`--list` shows the tasks, `--help` the options).
`scripts/ab-engines-mock.py` plus `--mock` runs it against a stand-in model, which measures only the engines' own
overhead.

### Storage-admin set and optimisation arms

`--set storage` runs 21 storage tasks (alert triage, lookups across 12 offline MCP servers in `scripts/ab/mcp/`,
team-docs questions, a long log, guard-hooked destructive commands, a two-turn context task); `--set general` 10 tasks
on a brain of mixed plugins (below); `--set all` adds them and the 15 coding tasks. `--arms` compares variants
(`--list-arms`): Headroom on/off, hashline vs replace edits, trimmed tools, lazy MCP off, context-prune, lint-on-edit,
rtk off, smart-picker off / BM25 only. Any arm with a lower pass rate than its baseline ships off.
On the VM, as the person, with the real model (5-15 hours):

    python3 scripts/ab-engines.py --set storage --repeat 3 --timeout 900 --out ~/ab-storage \
      --arms claude,claude:trimmed,omp,omp:hashline,omp:headroom,omp:headroom-full,omp:no-lazy-mcp,omp:trimmed,omp:context-prune,omp:no-paas-lint-on-edit

### Smart picker: less context, same answers

`scripts/ab/mcp/grafana.py` stands in for mcp-grafana with every category on (174 tools; names, descriptions and
schemas modelled on mcp-grafana's; it takes mcp-grafana's `--enabled-tools`, `--disable-<category>` and
`--disable-write`); s20 (a Prometheus query) and s21 (firing alert rules) need it. `--set general` (g01..g10) is a brain
that has nothing to do with storage (`scripts/ab/general_brain.py`): 34 skills in 5 plugins (docs writing, data/CSV,
git workflow, Kubernetes, frontend), two plugin MCP servers (40 tools) and 8 reference docs its rules import, installed
the way `paas-brain` installs a brain; each task needs one skill's instructions, one plugin tool or one doc's value,
checked by code. The mock model uses only what is in its request: an item listed in full is used directly; one that
is behind a group line is searched for with `catalog_search` and words of the task (a tool once more within the group
its line names), then the result is used. The mock serves a stand-in embedding model (hashed bag of words) so the
embeddings path (detection, batching, cache, fusion) runs too; `omp:smart-picker-bm25` ranks by BM25 alone.

Mock model, one run, omp 19.6.1 from `src/cli.ts`, the mock's token estimate (request bytes / 4):

| Set | Arm | Passed | 1st request tokens | Input tokens, all requests | 1st output s |
|---|---|---|---|---|---|
| storage (21) | omp, picker off | 21/21 | 14,254 | 1,304,077 | 1.68 |
| | omp, picker on (embeddings + BM25) | 21/21 | 8,797 (-38%) | 858,452 (-34%) | 1.85 |
| | omp, picker on (BM25) | 21/21 | 8,806 | 859,360 | 1.84 |
| coding (15) | omp, picker off | 15/15 | 14,233 | 457,901 | 1.95 |
| | omp, picker on (embeddings + BM25) | 15/15 | 8,779 (-38%) | 283,789 (-38%) | 1.96 |
| | omp, picker on (BM25) | 15/15 | 8,783 | 283,363 | 1.88 |
| general (10) | omp, picker off | 10/10 | 16,391 | 498,667 | 2.07 |
| | omp, picker on (embeddings + BM25) | 10/10 | 9,618 (-41%) | 320,660 (-36%) | 2.13 |
| | omp, picker on (BM25) | 10/10 | 9,625 | 318,949 | 2.15 |

Every set keeps the baseline's pass rate and every set's input tokens drop, so the picker ships on. The saving is in
every request of every chat (the catalog lines were ~5.5K tokens of each request with these 14 servers); a search costs
no extra turn where omp would have run `<command> --help` (the search result carries the usage) or read the skill
(the first skill comes with its instructions). The mock cannot judge: it shows that what each task needs is found
and delivered, not whether a real model reads a group line as well as a full list. Time to first output does not move
with the mock (it answers at once); with the real model the prompt is prefilled each request, so it follows the
first request's tokens. `smart-picker.min-group = 5` (every skill set of the general brain and the 5-8 tool storage
servers grouped too) passed the same with a further ~3-7% fewer tokens; the default stays 8.

    python3 scripts/ab-engines.py --mock --set storage --out /tmp/ab-pick-s --arms omp,omp:no-smart-picker,omp:smart-picker-bm25
    python3 scripts/ab-engines.py --mock --set general --out /tmp/ab-pick-g --arms omp,omp:no-smart-picker,omp:smart-picker-bm25
    python3 scripts/ab-engines.py --report /tmp/ab-pick-s /tmp/ab-pick-g      # with the per-set table

With the real model, on the VM as the person (each set ~1-3 hours with --repeat 3); a lower pass rate in any set means
`smart-picker = off` in `/etc/paas/omp/extensions.conf`:

    for s in storage coding general; do python3 scripts/ab-engines.py --set $s --repeat 3 --timeout 900 \
      --out ~/ab-picker-$s --arms omp,omp:no-smart-picker,omp:smart-picker-bm25; done
    python3 scripts/ab-engines.py --report ~/ab-picker-storage ~/ab-picker-coding ~/ab-picker-general
