# Settings

The one place that says where each setting on a paas-ui VM comes from, who may change it, and how it is kept equal for
everyone. Written for root. The tool behind it is `paas-settings` (`server/paas-settings` → `/opt/paas/bin`).

## The layers

A higher layer always wins. Nobody edits a lower copy of a value: change it at its source and let `fix` carry it.

| Layer | Where it lives | Who writes it | Who may edit |
|---|---|---|---|
| VM | `/etc/claude-code/managed-settings.json` | The installer (`managed_settings.py`: API key helper, default model, status line, theme, tips, the bypass hook, `CLAUDE_CODE_ATTRIBUTION_HEADER=0`, chats kept 10 years: `cleanupPeriodDays` 3650), `paas-brain` (required brains), `paas-model` (key helper, tool search), `paas user context` (context window) | Nobody by hand. Rerun the tool that wrote the value. |
| VM, root's additions | `/etc/claude-code/managed-settings.d/*.json` | Root | Root. Claude Code merges these after the main file, in name order: a single value is replaced, lists are joined, blocks are merged key by key. |
| VM copies in each person's files | `~/.claude/settings.json`, `~/.claude-code-ui/plugins` | `paas-settings sync-user` (run by `paas user provision`) | Nobody. See the list below. |
| Team brain | `~/.claude/paas-brains.json` (what switching on did), `/etc/paas/brains/` (registry, `<name>.env`) | `paas-brain` as the person: plugins, marketplace, env, rules in `~/.claude/CLAUDE.md`, tabs | Root changes the brain (`paas brain update`, `paas brain env`). The person picks one brain at a time in the Brain tab. |
| Model profile | `~/.claude/paas-model.json` | `paas-model`, when installed | Root sets the profile. The env keys it wrote belong to it. |
| omp copies | `~/.omp/agent/`: `models.yml`, `config.yml`, `AGENTS.md`, `mcp.json` | `paas omp sync`, when installed | Nobody. They are copies of the layers above for the second engine. |
| Personal | `~/.claude.json` (their MCP servers), `~/.claude/skills`, `~/.claude/agents`, Marketplace plugins, connections | The person | The person. Never drift. `show` lists them so root can see them. |

The VM copies in each person's own files:

- The look: `statusLine`, `spinnerTipsOverride`, `spinnerVerbs`, `preferredNotifChannel`. Always equal to the VM value.
- `theme`: seeded once. The person may pick another with `/theme`.
- Root's own `~/.claude/settings.json` `env`: shared with everyone, except names that contain KEY, TOKEN, SECRET,
  PASSWORD, PROXY, HEADERS or AUTH.
- The platform's UI tabs from `/opt/paas/ui-tabs` (the Users and Settings tabs only for root).
- `hasCompletedOnboarding` in `~/.claude.json`, so `claude` asks no first-run questions.

`sync-user` remembers what it wrote in `~/.claude/paas-settings.json`. A value root stops sharing is removed again, but
only when the person did not change it. Root's own files are the source, so root is never synced.

## Bypass

Bypass means bypass, in Claude Code and in omp: no approval prompt, no confirmation, no extra block. Root decided it.

- **No deny rules from the platform.** `managed_settings.py` writes none, and takes out the four older installs wrote
  (`Read(//etc/paas/**)`, `WebFetch`, `WebSearch`, `NotebookEdit`); `paas-settings` reports a VM file that still has
  them and `fix` removes them. Linux permissions decide what a person can read (`/etc/paas/api-key` is 0640
  root:paas-users: every person's key helper reads it anyway). A deny rule root adds in a drop-in stays, and blocks in bypass too, as Claude Code does.
  Note: paas-kit's own drop-in (`60-paas-kit.json`, written by `paas-kit apply`) still denies `WebFetch` and `WebSearch`.
- **"ask" is answered allow in bypass.** Claude Code's `bypassPermissions` still asks when a hook (a brain's guard)
  answers `permissionDecision: "ask"` and when an `ask` rule matches (Claude Code 2.1.346). The managed settings carry
  a `PermissionRequest` hook (marked `# paas: bypass` in its command) that answers `allow` when the session's
  `permission_mode` is `bypassPermissions`, and nothing in every other mode, so the dialog never shows: in the terminal
  and in the web UI, where the request Claude sends to the UI is withdrawn. omp does the same in `yolo`
  (docs/OMP.md "Hooks"). Brain hooks still run and see `permission_mode`.
- **Still blocks:** a hook's `deny` or exit 2, and deny rules root adds. Headless `claude -p` (no one to ask) refuses a
  hook's "ask" before any PermissionRequest hook runs; a guard that should let bypass through there checks
  `permission_mode` itself.
- **Sandbox:** off unless root turns it on (`install.sh --sandbox on`, docs/SANDBOX.md). When on, its limits apply
  in bypass too.
- `CLAUDE_CODE_ATTRIBUTION_HEADER=0` in the managed env keeps Claude Code's system prompt identical across sessions,
  so LiteLLM / vLLM hit the prefix cache.

`tests/test_bypass_settings.py` checks the settings; `tests/test_bypass_e2e.sh` (root) runs both engines for real.

## Who owns an env key

Two layers may name the same key in `env`. The owner is, from strongest:

1. VM managed settings (the main file and the drop-ins). Claude Code applies them above everything.
2. The model profile.
3. The team brain.
4. Root's shared env.

A lower layer never writes a key a higher one owns. A key from a person's own connection is theirs, and root's shared
env does not touch it. A personal value that only shadows a VM value has no effect, so `sync-user` removes it. The same
goes for a personal `apiKeyHelper` when the VM sets one. A brain or model key the VM overrules is reported, not
removed: it needs a person to decide.

## Drift

Drift is anything in the VM, brain, model or omp layers that differs in a person's files. Root's check also looks at the
VM itself.

The VM (`check_vm_files`, `check_vm_platform`, root only):

- The main file or a drop-in is not valid JSON. Claude Code then starts for nobody. Needs a person.
- The main file is missing platform values. `paas-settings` runs `paas-managed-settings` and `paas brain managed` on a
  copy; any key they would still add or change is reported.

Each person (`check_me`):

- `settings.json` is not valid JSON. Needs a person.
- A look key differs from the VM's, or is left behind after the VM stopped setting it.
- `theme` is missing.
- A key of root's shared env is missing or different, or left behind after root stopped sharing it.
- A personal env key has no effect (the VM sets it), or a brain or model key is overruled by the VM.
- `apiKeyHelper` has no effect.
- First-run questions are not switched off.
- A platform UI tab is missing or an older copy.
- Brains: on but gone from the VM, on but only for other groups, a required brain not on, more than one team brain on
  (needs a person), an update not applied, its marketplace missing from `settings.json`, a plugin not enabled or not
  installed, an env key different from root's value, its rules not imported in `CLAUDE.md`, a tab missing.
- Model: the profile in force is not applied, or an env key differs from the profile.
- omp: a model file missing, or one that is the person's own instead of the team's; `AGENTS.md` does not import the
  rules; its MCP servers differ from Claude's; a brain not updated in omp.

What `fix` does, for each person who drifted:

1. As root: `paas user provision <user>` (tabs, the VM copies, git credentials, `paas brain sync`).
2. As the person: `paas-settings sync-user`, then `paas brain sync` (skipped when provision just ran it),
   `paas brain on <name> --force` for a brain whose plugins failed to install or were removed by hand,
   `paas model apply`, and `paas omp sync`. omp model files of their own are first set aside as `<file>.paas-bak`.
3. A changed `settings.json` is first copied to `settings.json.paas-bak`.

When the VM itself drifted, `fix` first reruns `paas-managed-settings` and `paas brain managed` on the real file. Items
marked "needs a person" are shown but not touched.

## The timer and the Users tab

`paas-apply.timer` runs `paas apply --timer` (which runs `paas settings fix --all --quiet`) 5 minutes after boot and then every 15 minutes, so a change
root makes reaches everyone without a sign-in. Only one fix runs at a time: the timer skips a run while another holds the
lock. The result of the last check is in `/var/lib/paas/settings-status.json` (root only).

The Users tab (root's UI) has a card, "Settings for everyone", on top of the same tool. It shows the time of the last
check (`paas settings status`) and a pill per person: In sync, N to fix, Needs you, or Could not check. Check now runs
`check --all`; Fix all runs `fix --all`. A person's pill opens their layers, with where each value comes from (`show`),
and a Fix button for that person.

## Commands

```
paas settings status                  the last check of everyone (the timer's), without running one
paas settings check --all             check everyone now (also: check <user>...)
paas settings fix --all               re-apply for everyone who drifted (also: fix <user>...)
paas settings show <user>             every layer for a person, with where each value comes from
paas-settings sync-user               as the person: the VM copies in their own files
add --json to check, fix, show or status for machine-readable output
```

A person may run `paas settings check`, `fix` and `show` for themselves only.

```
paas brain env <name> KEY=VALUE       a setting a brain's plugins read; KEY= removes it
paas brain set <name> --required      a brain on for everyone (written into the VM managed settings)
paas user context <tokens>|default    the context window for everyone
paas user provision <user>|--all      re-apply the VM pieces for people
systemctl list-timers paas-apply.timer
```

## How do I change X for everyone

| To change | Do this |
|---|---|
| A deny rule, or any other permission | A drop-in, e.g. `/etc/claude-code/managed-settings.d/50-deny.json` with `{"permissions": {"deny": ["Bash(rm -rf:*)"]}}`. Lists are joined with the main file. It blocks in bypass too (the platform itself adds none, see "Bypass"). |
| An env var people cannot change | A drop-in with `{"env": {"NAME": "value"}}`. Blocks are merged key by key. |
| An env var people should see in their own file | Root's own `~/.claude/settings.json` `env` (not a name with KEY, TOKEN, SECRET, PASSWORD, PROXY, HEADERS or AUTH). |
| A brain's server address or token | `paas brain env <name> URL=https://...`. It goes into the env of everyone who has the brain on. |
| A brain everyone must have | `paas brain set <name> --required`. |
| The model | `paas model default <profile>` when paas-model is installed. Without it, `"model"` in a drop-in. |
| The context window | `paas user context <tokens>`. |
| The look (status line, tips) | A drop-in with the key. The copies in people's files follow. |

Then run `paas settings fix --all`, or wait for the timer. Check with `paas settings check --all`.

Never edit `/etc/claude-code/managed-settings.json` by hand: the installer and the tools rewrite it, and a broken file
stops Claude Code for everyone. Always validate a drop-in first, e.g. `python3 -m json.tool <file>`.
