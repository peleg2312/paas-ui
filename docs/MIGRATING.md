# Moving a VM from storage-mcp-servers to this repository

Until now the web UI was part of [storage-mcp-servers](https://github.com/peleg2312/storage-mcp-servers) (`brain/ui`,
`brain/multiuser`), tied to the storage brain. This repository is the same UI, gate and per-person services with the
storage parts taken out. The storage brain becomes one brain among others.

## What moved, what stayed

| Here (the platform) | Stays in storage-mcp-servers (the storage brain and its services) |
|---|---|
| gate, per-person services, `paas-user`, the UI bundle and its branding | MCP servers, the docs library, `docs-search`, `docs-local` |
| tabs: Brain (new, generic), Reports, Schedule, Browser, Status, Help, Users | the team brains (`brain/teams`, `publish.py`), `paas-team`, the team editor |
| `paas-brain`: any brain from git, on/off per person | the Market tab and `paas-market`, the docs service (8443), the marketplace for other VMs (3443) |
| | paas-kit (rtk, Headroom), the coding plugins (`brain/plugins`), the dev tools |

Changes in behaviour:

- **No brain is installed by default.** The storage brain is added like any other: its team repositories
  (`brain-san`, `brain-nas` in GitLab, made by `publish.py`) are plugin marketplaces, so
  `paas-brain add san <url>` works as they are.
- **Several brains at once.** `paas-team` gave a person one team at a time; the Brain tab switches each brain on or off.
- **The read-only guard is a brain's job.** It used to be in the VM's managed settings. Make the brain that carries it
  required (`paas-brain set san --required`) to keep it on for everyone.
- **Reports** are saved in `~/reports` (was `~/storage-reports`; a person who has that folder gets `~/reports` linked to it, so nothing moves).

## Steps (test on a copy of the VM first)

An air-gapped VM installed from the `test_temp` zips: use the offline installer instead ([OFFLINE-INSTALL.md](OFFLINE-INSTALL.md)). It does
the steps below, finds your own changes in the old copy and carries them over, and backs up and rolls back.

This path was tested in a container, not on your VM. The paths in `/etc/paas` are the same as before, so accounts,
ports, the API key, the certificate and the gate's settings carry over.

```sh
# as root, on the VM
git clone https://github.com/peleg2312/paas-ui.git /root/paas-ui && cd /root/paas-ui
sh install.sh --dry-run                                     # the plan; changes nothing
sh install.sh --brain san=<brain-san git url> --required-brain san \
              --brain nas=<brain-nas git url> --groups "<the AD groups you use>"
```

What `install.sh` leaves as it was: the old services (`paas-docs`, `paas-market-serve`, `paas-brain-docs.timer`),
`/opt/paas/library`, `/opt/paas/teams`, `/opt/paas/marketplace`, and every key already in
`/etc/claude-code/managed-settings.json` (including the old hooks). Keep them while people move over; remove them once
the brains carry what you need:

```sh
systemctl disable --now paas-docs paas-market-serve paas-brain-docs.timer   # only when nothing uses them any more
```

Each person: Brain tab → switch on their team's brain, start a new chat. Their chats, projects and files stay.

## Restore a backup on a new VM

From `paas backup --homes` (the nightly one in `/var/backups/paas`). In this order:

1. Install the same version of this repository: `git clone ...; git checkout <the old VM's commit>; sudo server/paas install`.
2. Make the accounts: directory (AD) accounts exist already (join the VM to the directory); local ones:
   `paas user add <name>` for each (same names). The restore needs the accounts to give the files back to them.
3. `paas restore /path/paas-backup-<date>.tar.gz`: puts back `/etc/paas` (paas.yaml, secrets, everyone's port and
   settings), `/etc/paas-kit`, `/etc/claude-code`, shared chats, the Marketplace state, each person's schedules, choices,
   chats and reports, and the brains' clones; then runs `paas apply --full`.
4. Local accounts get new uids on a new VM and the files keep the old ones:
   `chown -R <name>: ~<name>/.claude ~<name>/chats ~<name>/reports/` for each (the slash: `~/reports` may be a link).
5. `paas doctor`, then sign in as one person and open an old chat.
