# Architecture

## Pieces

| Piece | File | Runs as | Listens |
|---|---|---|---|
| Sign-in gate | `server/gate.js` → `/opt/paas/gate`, `paas-gate.service` | root | `https://0.0.0.0:3001` |
| One UI per person | `ui/bundle` → `/opt/paas/ui`, `paas-ui@<user>.service` | that person | `http://127.0.0.1:41000+` |
| UI tabs | `ui/tabs` → `/opt/paas/ui-tabs` → each person's `~/.claude-code-ui/plugins` | that person | (inside their UI) |
| Live shared chats | gate `/paas-gate/live*` + `server/live-viewer.html`, owner instance `/paas-live` ([LIVE-SHARE.md](LIVE-SHARE.md)) | root (gate), owner (instance) | (through the gate) |
| People | `server/paas-user` → `/opt/paas/bin` | root | - |
| Brains | `server/paas-brain` → `/opt/paas/bin`, clones in `/opt/paas/brains` | root (add, update), each person (on, off) | - |
| Claude Code | `claude` from the system | that person, started by their UI or their shell | - |

## A sign-in

1. The browser posts the name and password to the gate. The gate checks them with `su` (PAM: local or AD accounts),
   and that the account is in a group of `/etc/paas/allowed-groups`.
2. First sign-in: `paas user provision <user>` makes the home if needed, copies the UI tabs, sets up git credentials,
   and runs `paas brain sync` as the person (required brains, default brains).
3. The gate starts `paas-ui@<user>` if it is not running, signs in to it, sets a signed cookie and from then on forwards
   that browser (HTTP and WebSocket) to the person's own instance only.
4. An instance idle for `GATE_IDLE_MINUTES` (default 60) is stopped, so memory follows the people signed in.

Inside an instance each tab's backend (`server.js`, ~50 MB) starts on the tab's first request and stops after
`PAAS_PLUGIN_IDLE_MINUTES` (default 15, `0` = never) with none, so an idle UI is about 150 MB instead of 400. A tab
whose `manifest.json` has `"keepAlive": true`, or named in `PAAS_PLUGIN_KEEP_ALIVE` (default: `paas-schedule`, unless
root's `paas-schedule.timer` keeps the clock), starts with the UI and stays; `PAAS_PLUGIN_LAZY=0` starts them all
(`ui/build/brand/lazy_plugins.py`, applied by `ui/install-ui.sh`).

The full contract and its 16 acceptance checks: [GATE-SPEC.md](GATE-SPEC.md).

## Files on the VM

```
/opt/paas/
  bin/            paas-user  paas-brain  paas-model  paas-schedule  paas-open  paas-git-credential  paas-api-key
  ui/             the web UI (node + app), from ui/bundle
  ui-tabs/        the platform's tabs, copied to each person
  gate/gate.js
  brains/<name>/  each brain root added (git clone or copied folder)
/etc/paas/
  install.conf    the installer's remembered flags
  api-key         the model gateway (LiteLLM) key (root:paas-users 640), handed to Claude by paas-api-key
  allowed-groups  who may sign in
  gate.env gate.key tls/   the gate's port, idle time, cookie key, certificate
  users/<user>.env         each person's port and instance secret (600)
  limits.env      people at the same time -> memory and CPU per person (systemd drop-in)
  brains/         brains.json (default / required), <name>.env (settings), <name>.json (shape overrides)
  git/            tokens for private repositories
/etc/claude-code/managed-settings.json   API key helper, default model, required brains (people cannot override)
/etc/claude-code/managed-settings.d/     root's own additions; every settings layer and its drift check: SETTINGS.md
~person/.claude/paas-brains.json         the brains this person has on, and what switching them on did
```

## Why brains are plugins

Claude Code already knows how to install, enable, update and isolate plugins, and a person can have many at once.
`paas-brain` only turns any brain repository into a plugin marketplace and calls `claude plugin ...` as the person. So a
brain behaves the same on the VM, on a laptop (`claude plugin marketplace add <git url>`), and in CI.
