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
   [--omp-name "DeepSeek V4.1 Flash"] [--omp-context 262144]` (remembered in `/etc/paas/install.conf`; `--no-omp`
   leaves it out). It runs `addons/omp/install.sh`, which can also be run alone (`--help`).

What lands on the VM:

| Path | What |
|---|---|
| `/opt/paas/omp/` | `bun`, `app/node_modules` (unpacked again only when the bundle's checksum changes) |
| `/usr/local/bin/omp` | the command (`exec /opt/paas/omp/bun .../dist/cli.js "$@"`) |
| `/etc/paas/omp/models.yml` | provider `litellm` (`type: litellm`), base URL, the model (reasoning, context, max output); key from `!/opt/paas/bin/paas-api-key` (the same `/etc/paas/api-key` Claude Code uses; `addons/omp/install.sh --api-key-cmd` for another) |
| `/etc/paas/omp/config.yml` | `modelRoles.default: litellm/<model>`, `skills.customDirectories: [~/.claude/skills]` |
| `/opt/paas/bin/paas-omp` | per-person sync (below) |

## Per person: `paas-omp sync`

Run as the person by `paas-user provision` (every sign-in) and by `paas-brain on|off|sync`. Idempotent:

- `~/.omp/agent/models.yml`, `config.yml`: copied from `/etc/paas/omp/` when missing, or while the copy still starts with
  the marker line `# managed by paas (paas-omp sync); delete this line to keep your own`. Delete that line to own the file.
- `~/.omp/agent/AGENTS.md`: a marked block `# >>> paas` … `# <<< paas` with `@~/.claude/CLAUDE.md` (absolute path), so the
  person's own Claude rules and the rules of every brain they have on (paas-brain imports them there) reach omp.
  Text outside the block is theirs.
- `~/.omp/agent/mcp.json`: their Claude user MCP servers (`~/.claude.json` → `mcpServers`, stdio / http / sse).
  The mirrored names are kept in `~/.omp/agent/paas-mirror.json`: a server removed in Claude is removed here, and a
  server the person added in omp (even with the same name) is never touched.

`paas-omp status [--json]` shows what is installed and mirrored. Nothing happens when omp is not installed.

### Model profiles

When `paas-model` is installed (model profiles), `paas-omp sync` writes `models.yml` and `config.yml` from
`paas-model env --engine omp --json` instead of copying `/etc/paas/omp`: the profile's LiteLLM address (with `/v1`
added), its model and context, and `paas-model api-key` as the key command. Without paas-model, or with no profile in
force, the files in `/etc/paas/omp` are used. After `paas-model use <name>` run `paas-omp sync` so omp follows.

## Brains

`paas-brain on <brain>` adds the brain's marketplace to omp too (`omp plugin marketplace add <dir>`,
`omp plugin install <plugin>@<marketplace> --scope user`); `off` uninstalls and removes it. omp reads Claude plugin
marketplaces natively, so the brain's skills, commands and plugin MCP servers (`.mcp.json`) work there. All omp steps are
best-effort: a failure is a `note:`, the Claude side is never affected. The state is in `~/.claude/paas-brains.json`
(`"omp"` per brain), so a brain switched on before omp was installed is added at the next `paas-brain sync`.

## What carries over, and what does not

Carries over: brains' plugins, skills and rules; `~/.claude/skills`; the person's `~/.claude/CLAUDE.md`; their Claude
user MCP servers; the team model via LiteLLM.

Gaps:

- Claude Code hooks (rtk, paas-kit's hooks, brain hooks) do not run in omp; Headroom is not in omp's path either.
- `/etc/claude-code/managed-settings.json` (deny rules, required brains, apiKeyHelper) does not apply to omp. Required
  brains still reach omp through `paas-brain sync`, but nothing stops a person from removing them in omp.
- Claude agents (`~/.claude/agents`, brain agents) are not used by omp's task subagents.
- Per-project Claude MCP servers (`~/.claude.json` → `projects.<dir>.mcpServers`) are not mirrored; a project's
  `.mcp.json` / `.claude/mcp.json` is read by omp itself.
- omp tries a few public hosts at start (model catalog refresh, some providers' discovery); on a dark site these fail
  and omp falls back to its bundled catalog. `--offline` keeps its side features (titles, memories, subagents) on the
  team model.

## Try it

```sh
omp                                        # interactive, on litellm/<model>
omp -p --offline "explain this repo"       # one shot
paas-omp status
```

## Compare it with Claude Code on your model

`scripts/ab-engines.py` runs the same 15 small coding tasks through both engines, as an ordinary person on the VM,
with each engine's own setup (the one the web UI uses), and reports tasks passed, time, turns, tool calls, tokens
and peak memory: `python3 scripts/ab-engines.py --repeat 3` (`--list` shows the tasks, `--help` the options).
`scripts/ab-engines-mock.py` plus `--mock` runs it against a stand-in model, which measures only the engines' own
overhead.
