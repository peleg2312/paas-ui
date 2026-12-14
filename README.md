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

Needs `git python3 openssl acl` and Claude Code (`claude`) installed for everyone.

```sh
git clone https://github.com/peleg2312/paas-ui.git && cd paas-ui
sh install.sh --brain example=$PWD/brains/example --default-brain example
```

Then open `https://<vm>:3001` and sign in as root. The installer asks once for the Anthropic API key. Run it again
any time (`git pull && sh install.sh`): it remembers its flags.

| Task | Command (or root's tab in the UI) |
|---|---|
| Add a person | `paas-user add dana` (Users tab) |
| Let a directory group sign in | `sh install.sh --groups "team-a,team-b"` |
| Add a brain | `paas-brain add team-x https://git.example.com/team-x/brain.git` (Brain tab) |
| Make a brain on for new people | `paas-brain set team-x --default` |
| Make a brain on for everyone, always | `paas-brain set guard --required` |
| Pull every brain's latest version | `paas-brain update`, then `paas-user provision --all` |
| Settings a brain's plugins read (addresses, tokens) | `paas-brain env team-x API_URL=https://...` |
| A private git server | `paas-user git-token git.example.com` (token on stdin) |

Each person: Brain tab → Switch on, then start a new chat. In a terminal: `paas-brain list`, `paas-brain on <name>`.

## What is in this repository

| Folder | What it holds |
|---|---|
| [`install.sh`](install.sh) | The one installer: UI, gate, services, tools, managed settings, brains, people |
| [`server/`](server/) | What runs on the VM: `gate.js` (sign-in), `paas-user` (people), `paas-brain` (brains), systemd units |
| [`ui/`](ui/) | The web UI: the offline `bundle/`, its `tabs/` (Brain, Reports, Schedule, Browser, Status, Help, Users), [`branding.json`](ui/branding.json), the `build/` that makes the bundle, the Windows app shortcut |
| [`brains/example`](brains/example/) | A small brain to copy when you start your own |
| [`docs/`](docs/) | [Brains](docs/BRAINS.md), [architecture](docs/ARCHITECTURE.md), [building the UI](docs/BUILD.md), [the gate's contract](docs/GATE-SPEC.md), [moving from storage-mcp-servers](docs/MIGRATING.md) |
| [`tests/`](tests/) | `test-install.sh` (install, brains, people, sign-in; Rocky 9 container) and `test-gate.sh` (the gate's 16 checks) |

## Licenses

The UI is [CloudCLI](https://github.com/siteboon/claudecodeui) (AGPL-3.0), branded by `ui/build/brand`. Its license
and source notice ship inside the bundle. The rest of this repository: Apache-2.0 ([LICENSE](LICENSE)).
