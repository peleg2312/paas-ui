# Offline install and upgrade (air-gapped VM)

One package carries everything to the VM: the whole repository (the web UI bundle, omp, Claude Code and paas-kit
included) and an installer that keeps what you changed on the VM. It works for:

- **a VM on the older web UI from storage-mcp-servers** (installed from the `test_temp` zips,
  `storage-brain-update-*.zip` + `paas-kit-update-*.zip`): it moves the VM to paas-ui (docs/MIGRATING.md);
- **a VM that runs paas-ui already** (from a zip, an update pack or git): it upgrades it.

## 1. Build the package (a PC with internet)

Either on GitHub: **Actions → Offline installer → Run workflow** (main), then download
`paas-ui-offline-installer` from the run's page. Or on a PC with a full clone:

```sh
git clone https://github.com/peleg2312/paas-ui.git && cd paas-ui
sh scripts/make-offline-installer.sh             # writes paas-ui-offline-<rev>.tar (~1.1 GB) and its .sha256
```

It refuses when main's web UI bundle is older than its `ui/build` (run **Actions → UI bundle** first). It also takes
storage-mcp-servers' history from GitHub (text files only, ~70 MB, cached in `~/.cache/paas-ui`), which the installer
needs to find the changes on a VM that still runs the older UI. `--no-storage` leaves it out.

Carry `paas-ui-offline-<rev>.tar` and `.sha256` to the VM the way you carry the zips.

## 2. On the VM (as root)

Take a snapshot of the VM first if your hypervisor can: it is the surest way back.

```sh
sha256sum -c paas-ui-offline-<rev>.tar.sha256
tar -xf paas-ui-offline-<rev>.tar && cd paas-ui-offline-<rev>
sh install.sh plan        # changes nothing: shows what it found and what it will do
sh install.sh             # does it (asks once before installing)
```

`plan` shows:

- **Which copy and version** the VM runs: the paas-ui copy `/opt/paas/source` points at, or the storage-mcp-servers
  copy (it looks in /root, /opt, /srv, /data, /home/*; else give it: `--source /path/to/storage-mcp-servers`).
  Unpacked zips have no git: it matches every file against every released version and picks the closest.
- **Your changes**: files that match no released version. A file a later update zip brought (paas-kit) is not
  counted. Files edited by hand under /opt/paas (bin, gate, ui-tabs or ui-plugins, tools) count too.
- What happens to each of them. Changed only by you: kept. Changed on both sides: merged line by line (like git).
  When moving from storage-mcp-servers: a change in a file that moved into paas-ui (the gate, paas-user, the tabs, the
  tools, the Marketplace) is merged into its new place; a change in what stays in storage-mcp-servers (MCP servers,
  the docs search, team profiles) is listed and stays in your old copy, which is never changed.

`sh install.sh` then:

1. Builds the new copy in `/opt/paas-ui/releases/<rev>` (your old copy stays as it is). If a file has a **conflict**
   (you and the new version changed the same lines), it stops here, with the VM unchanged: fix the files it lists
   (keep the part you want between `<<<<<<< yours`, `=======`, `>>>>>>> new`) and run it again. Or `--take-new`:
   the package's version of each, yours kept in `.offline/yours/`. All your changes: `.offline/your-changes.patch`.
2. **Backs up** into `/var/backups/paas/offline-<time>`: /etc/paas, /etc/claude-code, /etc/paas-kit, the paas units,
   /opt/paas code (not people's chats, the brains or the docs library), and every person's `~/.claude/settings.json`,
   `~/.claude.json`, `~/.claude/CLAUDE.md`. It checks the free space first.
3. Moving from storage-mcp-servers: writes `/etc/paas/install.conf` from `/etc/paas/multiuser.conf`: each team
   (`TEAM_URLS`, and each git folder in /opt/paas/teams) becomes a brain, the sign-in groups, people, GitLab host,
   docs port and plain http carry over.
4. Runs the installer of the new copy (`paas install`; everyone's web UI restarts once).
5. **Checks**: /opt/paas/source is the new copy, every installed script, the gate and the tabs equal the new copy,
   /opt/paas/ui is the new UI bundle, paas-gate and paas-apply.timer run, the sign-in page answers. Then
   `paas doctor`, for information. **A failed check rolls back by itself.**
6. Prints what changed in the settings (all of it in `settings-changes.txt` in the backup folder).

## Settings: what is kept, what changes

| | Kept | Changed |
|---|---|---|
| `/etc/claude-code/managed-settings.json` | every key you added: hooks (the read-only guard), env, MCP, your default model | status line, theme, notification channel; `apiKeyHelper` points at `paas-model` (a helper of yours is kept as the fallback in /etc/paas/models/site-helper); the 4 deny rules older installs wrote are removed (`Read(//etc/paas/**)`, WebFetch, WebSearch, NotebookEdit) |
| `/etc/claude-code/managed-settings.d/` | all of it | nothing |
| `/etc/paas` | accounts, ports, API key, certificate, allowed groups, git tokens | new files of paas-ui (paas.yaml, models) |
| each person's `~/.claude` | their MCP servers, skills, agents, plugins, chats, projects, reports, their lines in CLAUDE.md | the look (status line, spinner text) set to the VM's; a value that only repeated a VM value is removed |

After a move from storage-mcp-servers each person picks their team's brain once in the Brain tab. The old services
(paas-docs, paas-market-serve, paas-brain-docs.timer), /opt/paas/teams and /opt/paas/library stay; docs/MIGRATING.md
says when to switch them off.

## Check, roll back, an install that was cut off

```sh
sh install.sh check       # any time (exit 1 when something is wrong)
sh install.sh rollback    # back to before: files, units, settings, each person's settings files, the old web UI
sh install.sh resume      # the install was cut off (ssh dropped, power): finish it from the same backup
```

An install that was cut off leaves `/etc/paas/.offline-upgrade.json`. While it is there, `sh install.sh` refuses to
start over (a half-upgraded VM can look fine), and `check` reports it: run `resume` or `rollback`.

Rollback restores the backup and points /opt/paas/source back (or removes it, for a VM that came from
storage-mcp-servers), removes units the new version added and sets aside settings files it wrote (`*.from-new-version`).
The new copy stays in /opt/paas-ui/releases to look into or delete.

## A small package for a VM already on paas-ui

A VM that runs a paas-ui version this installer put in needs only what changed since then:
`sh scripts/make-offline-installer.sh --delta-from <its version>` (or Actions -> Offline installer, "delta_from")
makes `paas-ui-offline-<new>-from-<old>.tar`. Claude Code, the dev tools, plugins and other parts that did not change
stay out. When the web UI changed, only its changed files come (plus its server code, ~1 MB): the installer makes
the new UI release from the installed one and checks every file against the new bundle's list before anything else
changes (the copy keeps empty stand-ins for the bundle's parts; that release must stay in /opt/paas/ui-releases). On the VM the steps are the same (`sh install.sh plan`,
`sh install.sh`): it first fills itself in from the `<old>` copy at /opt/paas/source (a file you changed there is
taken from the package's history instead, and your change is merged as usual). A VM on any other version is refused:
use the full package.

## Later upgrades

The same: build a new package on the PC, carry it, `sh install.sh plan`, `sh install.sh`. Your changes are found again
against the version you installed, so they carry forward each time.
