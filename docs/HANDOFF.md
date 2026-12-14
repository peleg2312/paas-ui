# Handoff: PaaS web UI separated from storage-mcp-servers

Paste this whole file into the new chat as the first message (it is also in the repo: `docs/HANDOFF.md`).

## Goal (the user's words, in order)

1. "Take the things in the git repo and what's in test_temp that's needed, and separate the UI PaaS to a different repo,
   organized and easy to understand."
2. "Separate it, make the UI more generic; don't depend on the brains, just the UI; be able to add all the brains we
   want, not hardcoded."
3. "Still not the UI that runs: the Schedule, Help, the Marketplace and everything; a lot is missing, find it."
4. "The Brain tab, everything: make sure it is the latest from fresh-main and every new bundle and everything from
   test_temp."
5. "Are you sure it is the latest, every bug fix in there, and switching between brains the best?" and "Headroom, rtk,
   the plugins, the Marketplace: all there?"
6. "What is not in the new paas-ui repo? Everything connected to rtk, Headroom, the server, the Claude CLI, the UI: the
   whole platform around the model, excluding the brain itself, there; push at the end."

So the target is: **the full UI exactly as it runs on the user's VM (every tab, every Brain section, the
Marketplace), in its own repo, with no storage brain built in, and any number of brains added from git.**

## Repositories

| Repo | Role |
|---|---|
| `peleg2312/paas-ui` (private, created by the user) | The new, generic platform. Branch `main`; everything below is committed and pushed. |
| `peleg2312/storage-mcp-servers` | The source. `main` = `c029542` = the user's local `fresh-main` (there is no `fresh-main` branch on GitHub). Not changed by this work. Branch `main-smirlf` there is an old backup of paas-ui: **delete it on GitHub** (the session could not delete branches). Branch `ccr-fc76eed9-v2xjbp` is older than main: ignore. |
| `peleg2312/test_temp` | Release packages (Git LFS). Checked: the newest UI bundle (in `storage-brain-update-633c5f4.zip`) is byte-identical to fresh-main's `brain/ui/bundle` (SHA-256 `70171156…`), and its UI sources are equal to or older than fresh-main. `paas-kit-update-f9790ae-c029542*.zip` holds only paas-kit, block-alerts and plugins (no UI). Conclusion: **fresh-main c029542 is the newest of everything**; nothing from test_temp needed copying. |

## What paas-ui contains

```
install.sh            one installer, as root, idempotent; flags remembered in /etc/paas/install.conf
                      --brain name=url  --default-brain  --required-brain  --groups  --people
                      --api-key-file  --git-host/--git-token-file  --library <dir with docs-library parts>  --dry-run
server/               gate.js (sign-in on :3001, provisioning via systemd-run), install-gate.sh, paas-gate.service,
                      paas-ui@.service, paas-user (people), paas-brain (brains), paas-open, paas-git-credential,
                      managed_settings.py (API key helper, model, status line/theme/tips, bypass answers allow),
                      paas-settings + .service/.timer (settings drift check and fix every 15 min, docs/SETTINGS.md),
                      paas-market-serve.py/.service (Marketplace for other VMs on :3443)
ui/bundle             CloudCLI 1.37.13-paas (upstream 5223ff3), brand sources ported from 1.37.5
ui/branding.json      name, tagline, example prompts, notice, plain-chat prompt (brand.py and the gate read it)
ui/build/             build-bundle.sh (+ fixes: npmmirror -> npmjs, ripgrep cache from github.com,
                      node:22-bullseye build container, proxy passthrough), brand/ (brand.py, chat.py, overlay)
ui/tabs/              paas-brain (fresh-main's full tab + a new "Brains" section), paas-market, paas-help (fresh-main,
                      19 sections, storage sentences rewritten), paas-status (fresh-main + conditional checks),
                      paas-reports, paas-schedule, paas-browser, paas-users; shared.js + sync-shared.py
ui/windows/           Install-PaaS-App.ps1, paas.ico
market/               paas_market.py (fresh-main), skills/ (anthropics skills), agents/Explore.md, mcp.json = {}
plugins/              fresh-main brain/plugins (chrome-devtools, code-graph, fastapi-api, ponytail, presentations,
                      ui-ux-pro-max ... 19 plugins)
tools/claude-tools/   deck.py, deck_mcp.py, report.py, db_mcp.py, add-docs, paas-library, paas-team, token-report ...
tools/docs/           docs engine: docs_index.py, search_cli.py (installed as library/search.py), mcp_stdio.py, docs_text.py
tools/look/           banner (paas-banner.py, paas-statusline.py), themes/paas.json
tools/devtools/       offline wheels + install-devtools.sh (ruff, basedpyright, pypdf, python-pptx, db drivers)
addons/claude-code/   Claude Code 2.1.346 Linux x86_64, offline, 45 MB parts; install.sh installs it when claude is missing
                      (--claude replaces an older one); fetch.sh refreshes it from npm where there is internet
addons/paas-kit/      rtk + Headroom + ast-grep: fresh-main's paas-kit code (c029542) + the payload from test_temp's
                      paas-kit-and-block-alerts-2026-11-24.zip (headroom wheels, tiktoken data, patched rtk binary);
                      install.sh installs it (needs python3.12; --no-kit, --kit-upstream <model url>)
brains/example/       a minimal brain to copy
scripts/              run_tests.sh (quick tests), update-pack.sh (update for a VM without git), make-paas-kit.sh,
                      make-plugin-kit.sh (from storage-mcp-servers/scripts, paths adapted)
docs/                 BRAINS.md, ARCHITECTURE.md, BUILD.md, GATE-SPEC.md, LIVE-SHARE.md (live shared chats), MIGRATING.md, HANDOFF.md (this file)
tests/                test-install.sh (53 checks, Rocky 9 container), test-gate.sh (16 gate checks + extras),
                      test_deck/report/git_credential/ui_patches/db_mcp.py (from storage-mcp-servers/brain)
```

On the VM: `/opt/paas/{ui,ui-tabs,gate,bin,tools,plugins,marketplace,plugin-sources,library,brains,teams,banner,themes}`,
`/etc/paas/{install.conf,api-key,allowed-groups,users/,tls/,brains/,git/,market/,limits.env}`,
`/etc/claude-code/managed-settings.json`, `/etc/profile.d/zz-paas-claude.sh` (the banner wrapper).

## The tabs (as on the VM)

Chat · Brain (Docs library, Team, **Brains**, Skills, Agents, MCP & hooks, Memory) · Marketplace · Reports · Schedule ·
Browser · Status · Help · Users (root only).

## How brains work (the generic part)

- `paas-brain add <name> <git url|folder> [--default] [--required]` (root): clones into `/opt/paas/brains/<name>`.
  Any shape works: plugin marketplace, single plugin, skills/agents folders, a `.claude/` folder, or only a CLAUDE.md.
  Shape files are written untracked and git-excluded. The brain also becomes a **Marketplace section**
  (`paas-market source add`, titled from its paas-brain.json).
- Per person: `paas-brain on|off <name>` (Brain tab → Brains): `claude plugin marketplace add` + `plugin install`,
  rules imported into ~/.claude/CLAUDE.md (marked block), `paas-brain env` values into settings.json env, the brain's
  `paas/tabs/*` copied in as UI tabs. State: ~/.claude/paas-brains.json.
- `--required`: written into managed settings (cannot be switched off). `--default`: on at a person's first sign-in.
- Other commands: `update`, `remove`, `set`, `env`, `list`, `show`, `sync` (paas-user provision runs sync).
- The original **Team** section (paas-team: one team profile with shared memory, the team editor, external brains)
  is kept as it was on fresh-main, next to the new Brains section.
- Moved for item 6 (the platform around the model): the docs service for laptops (paas-docs.service on 8443, token
  /etc/paas/docs-token, --docs-port, --plain-http; paas-brain-docs.timer), the SSH login banner (--login-banner),
  Claude Code itself (addons/claude-code), the scripts and the platform tests listed above.
- Stays in storage-mcp-servers (the brain): rules (CLAUDE.md, storage.md ...), skills, agents, hooks (read-only guard,
  docs hints/leads, notes-check, py-lint ...), brain/teams content + publish.py + team-join, the laptop plugin builder,
  install-vm.sh / install-laptop.sh / brain/install.sh / merge_settings.py (the brain's own installers), the e2e of
  install-vm.sh, the MCP servers and their catalog (brain/marketplace/mcp.json), images/, openshift/, the 1.1 GB docs
  library (install with --library), docs-search-mcp's HTTP server image, sync code and retrieval evals,
  scripts/mcp_context_size.py, block-alerts, test_brain_tab.py (built on the brain's teams).

## Fixes made along the way (all in paas-ui)

- Gate: provisioning runs in its own systemd unit (the gate's 256 MB limit killed plugin installs); sign-out keeps
  the cookie clear when the instance also sets a cookie; product name from branding.json; no "read-only toward
  infrastructure" line.
- Status tab finds claude on the PATH. paas-brain shows a message, not a traceback, when git cannot run.
- Brain tab: name pattern escaped; the Brains switch button never wraps and refreshes the whole tab.
- No storage examples left in Team, Docs, Reports, Schedule, Help, the Marketplace search or the banner.
- `~/storage-reports` renamed `~/reports` everywhere; accounts that already have `~/storage-reports` get a link.
- The library reads "local" until a full one is installed.
- Audit of fresh-main fixes: every fresh-main commit touching a rewritten file (paas-user, install-shared,
  install-multiuser, managed_settings, install-ui, merge_settings: 71 commits) was checked. Restored what had been lost:
  ENABLE_TOOL_SEARCH, DISABLE_AUTOUPDATER, CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC, ENABLE_CODE_SECURITY_REVIEW=0,
  WebFetch/WebSearch/NotebookEdit denied, Chrome DevTools + deck tools pre-approved, auto-mode description of the VM,
  old ~/.claude/tools set aside (7920df3), old paas-usage tab removed (a248f62), ~/chats 1h prompt cache (59f4abd),
  allowed-groups trimmed, /opt/paas/paas-ui.crt. The other session's commits (df05778, 07af2ca, 9223b09: su timeout
  kill) are in fresh-main and in paas-ui.
- Switching tested: a team (paas-team) and brains side by side, each switched on/off without disturbing the other;
  repeated off/on leaves one clean entry.
- Tests after the last fixes: test-install.sh 53/53 (no Claude Code pre-installed: the add-on installs it; paas-kit,
  docs service, market server, login banner included), test-gate.sh all passed, scripts/run_tests.sh 12 pass, 1 skip
  (db_mcp needs live PostgreSQL / MongoDB, as before).

## Demo artifacts (claude.ai, owned by the user)

- Real product recording: https://claude.ai/artifact/Dki7ffpWozjDG4o2642XCH (slug 6747fbe8-56a3-45e2-a223-03097c2cbc7e).
  It shows the earlier, reduced UI: **re-record** with the restored UI and republish.
- Clickable mock: https://claude.ai/artifact/CC4BQJ8hZMsvV6RPebycQp (public; simulates only Chat, Brain and Users, no
  Marketplace). Update it or retire it.

## Open items

1. Re-record the walkthrough of every tab and Brain section; republish the recording artifact.
2. Try the move on a copy of the real VM (docs/MIGRATING.md), e.g. `sh install.sh --brain san=<brain-san url>
   --required-brain san --brain nas=<url> --library <storage-mcp-servers>/library --groups "..."`.
3. Not tested: real chats (no API key in the test machine), pam_systemd on a real VM.
4. Later: remove the duplicated UI folders from storage-mcp-servers once paas-ui runs on the VM.
5. Delete branch `main-smirlf` in storage-mcp-servers on GitHub.

## How to test in a cloud session

Docker works (start `dockerd` if it is not running). EL9 package mirrors are blocked, so the tests use
`geerlingguy/docker-rockylinux9-ansible` (Rocky 9 + systemd, no git), Claude Code from npm
(`npm install --prefix <dir> @anthropic-ai/claude-code`, pass `CLAUDE_PKG=<dir>`) and git from conda-forge via
micromamba (pass `GIT_PREFIX=<env dir>`):
`GIT_PREFIX=... PY312_PREFIX=/opt/py312 sh tests/test-install.sh` (CLAUDE_PKG optional now), `sh tests/test-gate.sh`
and `GIT_PREFIX=... OLD_REV=<older commit> sh tests/test-upgrade.sh` (install the older code, add a person and state, upgrade)
(python 3.12 for paas-kit: `micromamba create -p /opt/py312 -c conda-forge python=3.12`, same path on host and container).
Rebuilding the UI bundle: `WORK=<scratch> sh ui/build/build-bundle.sh` (docs/BUILD.md).
Commit rule: no Co-Authored-By line (the user's earlier CLAUDE.md rule).
