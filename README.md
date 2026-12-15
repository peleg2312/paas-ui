# PaaS web UI

Claude Code in the browser for a whole team, on one Linux VM. Each person signs in with their Linux or Active Directory
account and gets their own workspace: chats, projects, files, a terminal, and their own Claude.

What Claude knows and can do comes from **brains**. A brain is any git repository with Claude Code content: skills,
agents, hooks, MCP servers and a `CLAUDE.md` of rules. Root adds as many brains as the team needs, and each person
switches on the ones they want. No brain is built in.

```
 browser ──https:3001──▶ sign-in gate ──▶ alice's UI (127.0.0.1:41001) ──▶ claude (as alice) + alice's brains
                          (Linux / AD     bob's UI   (127.0.0.1:41002) ──▶ claude (as bob)   + bob's brains
                           password)      ...
```

## Install (RHEL 9 / Rocky 9, as root)

Needs `git python3 openssl acl` (and `python3.12` for paas-kit). Claude Code comes with the repository (`addons/claude-code`) and is installed when `claude` is missing.

```sh
git clone https://github.com/peleg2312/paas-ui.git && cd paas-ui
sudo server/paas install          # three questions (model, sign-in groups, team brain); writes /etc/paas/paas.yaml
```

Then open `https://<vm>:3001` and sign in as root. Every setting lives in `/etc/paas/paas.yaml`: edit it, then
`paas apply`. Update: `git pull && paas apply`. The day-to-day runbook (restart, logs, offboarding, keys, certificate,
backup, clean-up) is [docs/ADMIN.md](docs/ADMIN.md). `sh install.sh` with flags still works (the rows below).

| Task | Command (or root's tab in the UI) |
|---|---|
| Change any setting | edit `/etc/paas/paas.yaml`, then `paas apply` (`--dry-run` first) |
| Is everything healthy? | `paas doctor` (`--model`: one real tool call to the model) |
| A person's UI: state, restart, log | `paas user status dana`, `paas user restart dana`, `paas user logs dana` |
| Back up / restore | `paas backup [--homes] [file]`, `paas restore file`; nightly by `paas-backup.timer` into `/var/backups/paas` |
| Model profiles (which model server and model) | `paas model list`, `paas model add big --base-url URL --model M`, `paas model default big` (Users tab → Models; [docs](docs/MODELS.md)) |
| Secrets named in paas.yaml | `paas secret set gitlab-token` |
| Add a person | `paas user add dana` (Users tab) |
| Let a directory group sign in | `sh install.sh --groups "team-a,team-b"` |
| Add a brain | `paas brain add team-x https://git.example.com/team-x/brain.git` (Brain tab) |
| Make a brain on for new people | `paas brain set team-x --default` |
| Make a brain on for everyone, always | `paas brain set guard --required` |
| Pull every brain's latest version | `paas brain update`, then `paas user provision --all` |
| Settings a brain's plugins read (addresses, tokens) | `paas brain env team-x API_URL=https://...` |
| A private git server | `paas user git-token git.example.com` (token on stdin) |
| Install a documentation library (e.g. the storage one) | `sh install.sh --library /path/to/storage-mcp-servers/library` |
| Offer another skill / plugin marketplace | `paas market source add <git url or folder>` |
| paas-kit: Headroom's model address, or switch parts off | `sh install.sh --kit-upstream https://<model>`; `paas headroom status`, `paas headroom off` |
| Docs search for laptops and other VMs | on by default: `https://<vm>:8443/mcp` (token `/etc/paas/docs-token`); `--docs-port N`, `--plain-http` |
| A newer Claude Code | `sh addons/claude-code/fetch.sh` where there is internet, commit, then `sh install.sh --claude` on the VM |
| Banner at every SSH login | `sh install.sh --login-banner` |
| Keep the Marketplace in git (laptops, other VMs and omp use it as a plugin marketplace) | `paas market git setup <gitlab url>` or `install.sh --market-git <url>` ([docs](docs/MARKETPLACE-GIT.md)) |
| omp (second engine) on a self-hosted model via LiteLLM | `sh install.sh --omp-url http://litellm:4000/v1 --omp-model <id>`; `paas omp status` ([docs/OMP.md](docs/OMP.md)) |
| Let other VMs use this Marketplace | `paas market connect https://<this vm>:3443 <token>` there (token: `/etc/paas/market/token`) |

Each person: Brain tab → Brains → Switch on, then start a new chat. In a terminal: `paas brain list`, `paas brain on <name>`.

## The tabs

| Tab | What it does |
|---|---|
| Chat | Claude with the brains you have on; the Tools on / Plain chat chip switches a message to a plain chat |
| Chats | **Search** all your chats, **My shares**, **Open a shared link**: share a chat read-only or as a copy ([docs](docs/CHATS.md)) |
| Brain | Docs library (search, add documents), Team (a team profile with shared memory), **Brains** (switch any number on), Skills, Agents, MCP & hooks, Memory |
| Marketplace | **Browse**, **Publish**, **My connections**: add single skills, agents, MCP servers and plugins (Chrome DevTools, UI UX Pro Max, code-graph, presentations ...); each brain is a section; share your own |
| Reports | Files Claude saved in `~/reports` (scheduled runs in `~/reports/scheduled`) |
| Schedule | A prompt or skill on a timer (daily, weekdays, weekly), or run by a webhook ([docs](docs/TRIGGERS.md)) |
| Browser, Status, Help | Your running apps and Chrome on your PC; health (MCP servers, disk, memory, sandbox) and usage; how-to |
| Users (root) | **People** (add, passwords, locks, the context window) and **Models** (model profiles) |

## What is in this repository

| Folder | What it holds |
|---|---|
| [`install.sh`](install.sh) | The one installer: UI, gate, services, tools, managed settings, brains, people |
| [`server/`](server/) | What runs on the VM: `paas` (the admin command, paas.yaml), `gate.js` (sign-in), `paas-user` (people), `paas-brain` (brains), `paas-model` (model profiles), `paas-settings`, `paas-schedule`, `paas-cleanup`, systemd units |
| [`ui/`](ui/) | The web UI: the offline `bundle/`, its `tabs/` (Brain, Chats, Marketplace, Reports, Schedule, Browser, Status, Help, Users), [`branding.json`](ui/branding.json), the `build/` that makes the bundle, the Windows app shortcut |
| [`market/`](market/) | `paas-market` and the general skills and agents it starts with; `mcp.json` is the MCP catalog (empty: root adds servers) |
| [`plugins/`](plugins/) | Claude Code plugins offered in the Marketplace |
| [`addons/claude-code`](addons/claude-code/) | Claude Code itself, offline (Linux x86_64 binary in 45 MB parts); `fetch.sh` refreshes it where there is internet |
| [`addons/paas-kit`](addons/paas-kit/) | rtk (shorter shell output), Headroom (smaller model input), ast-grep: on for everyone, installed by `install.sh` (needs python3.12; `--no-kit` leaves it out) |
| [`addons/omp`](addons/omp/) | omp (Oh My Pi coding agent) offline: Bun + the agent (`bundle/`, built by `build-bundle.sh`), the team's LiteLLM model; installed by `install.sh --omp-url ... --omp-model ...` |
| [`tools/`](tools/) | Shared tools in everyone's `~/.claude/tools` (decks, reports, databases server, add-docs, paas-team), the docs engine, the terminal look, the offline dev tools |
| [`scripts/`](scripts/) | `run_tests.sh` (all quick tests), `update-pack.sh` (an update for a VM without git), `make-offline-installer.sh` (one package that installs, upgrades or moves an air-gapped VM and keeps its own changes: [docs/OFFLINE-INSTALL.md](docs/OFFLINE-INSTALL.md)), `make-paas-kit.sh`, `make-plugin-kit.sh` |
| [`brains/example`](brains/example/) | A small brain to copy when you start your own |
| [`docs/`](docs/) | [Running the VM (admin)](docs/ADMIN.md), [brains](docs/BRAINS.md), [settings](docs/SETTINGS.md), [model profiles](docs/MODELS.md), [chats and sharing](docs/CHATS.md), [webhook triggers](docs/TRIGGERS.md), [the Marketplace in git](docs/MARKETPLACE-GIT.md), [Bash sandbox](docs/SANDBOX.md), [architecture](docs/ARCHITECTURE.md), [building the UI](docs/BUILD.md), [the gate's contract](docs/GATE-SPEC.md), [moving from storage-mcp-servers](docs/MIGRATING.md), [omp](docs/OMP.md), [handoff notes](docs/HANDOFF.md) |
| [`tests/`](tests/) | `test-install.sh` (53 checks: install, Claude Code, brains, teams, Marketplace, paas-kit, docs service, people, sign-in; Rocky 9 container), `test-gate.sh` (the gate's 16 checks), `test_*.py` (decks, reports, git credentials, UI patches, databases server) |

## Licenses

The UI is [CloudCLI](https://github.com/siteboon/claudecodeui) (AGPL-3.0), branded by `ui/build/brand`. Its license
and source notice ship inside the bundle. The rest of this repository: Apache-2.0 ([LICENSE](LICENSE)).
