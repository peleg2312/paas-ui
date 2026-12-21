# Running a PaaS web UI VM: one file, one command

Everything an admin sets lives in **`/etc/paas/paas.yaml`**. One command, **`paas`**, installs, applies, checks and
backs up, and every other admin command is a `paas` verb too:

| Command | What |
| --- | --- |
| `paas user ...`, `paas brain ...`, `paas team ...`, `paas market ...` | people, team brains, the Marketplace |
| `paas model ...` | model profiles; `paas model cache-check` tests the model server's prefix cache |
| `paas headroom on / off / status / upstream URL / openai-upstream URL / omp on / ca FILE / profile safe` | Headroom; each change is kept in paas.yaml, so `paas apply` never undoes it |
| `paas omp status / check / sync [--all]`, `paas omp prompt-report --as dana` | the omp engine |
| `paas kit ...`, `paas rtk exclude ...`, `paas plugin on ponytail` | the rest of paas-kit |
| `paas settings check dana`, `paas git-login status dana`, `paas cleanup --dry-run` | one person's drift, kept git sign-in, disk clean-up |
| `paas ad setup / test NAME [--password] / fetch-ca / status` | sign-in with AD accounts ([AD-SIGN-IN.md](AD-SIGN-IN.md)) |
| `paas config keys` | every setting paas.yaml takes |

`--as <person>` runs a command as that person (root only): `paas omp check --as dana` checks the model address
dana's omp uses, with dana's key; `paas model cache-check --as dana`. The older names (`paas-user`, `paas-kit`,
`paas-omp` ...) still work, and `sudo paas ...` finds `paas` on RHEL's short sudo PATH.

## Install

```sh
dnf install -y git python3 python3-pyyaml python3.12 openssl acl
git clone <this repository> /root/paas-ui && cd /root/paas-ui
sudo server/paas install                 # questions: model, Active Directory sign-in, team brain
```

With a prepared file instead of questions: `sudo server/paas install --config my-paas.yaml`.
After the first run `paas` is on root's PATH.

`sh install.sh` with no flags does the same (it hands over to `paas install`). Flags still work, but then
install.conf and paas.yaml disagree until you put the change into paas.yaml (`paas doctor` warns).

## A VM installed before paas.yaml

```sh
cd /root/paas-ui && git pull && sudo sh install.sh   # no flags: writes paas.yaml from what is set now, then applies it
sudo paas doctor
```

## Change a setting

```sh
sudo vi /etc/paas/paas.yaml
sudo paas apply            # --dry-run shows what would happen
```

`paas apply` checks the whole file first and changes nothing when anything is wrong. The installer runs only when its
part of the file, or the code, changed (`--full` runs it anyway). Then the model profiles, the add-ons, and everyone
whose settings drifted. **A setting left out of the file is left as it is on the VM.**

`paas-apply.timer` runs `paas apply --timer` every 15 minutes: it fixes anyone who drifted and, when paas.yaml
changed, applies the model and add-ons. It never runs the installer, because that restarts everyone's UI; a change
that needs it waits for your own `paas apply` (`paas doctor` says so).

## From the web UI

Root has a **Settings** tab (only root sees it): the `paas doctor` report, a switch per add-on, the chat context
window, and paas.yaml itself with **Check** and **Save and apply**. A save is written only when the whole file is valid, then `paas-apply.service`
applies it within a minute. Changes that need the installer (sandbox, login banner, the 3443 Marketplace, brains,
sign-in groups, omp) wait for `paas apply` in a terminal, because the installer restarts everyone's web UI.

One setting from a terminal: `paas config set addons.headroom on`, `paas config get model.name`,
`paas config unset limits.memory_max`. Settings that need each other go in one call:
`paas config set omp.url http://litellm:4000/v1 omp.model deepseek-v4.1-flash`. These rewrite the file without its
comments; edit the file by hand to keep them.

The model profiles in **Users → Models** still work. `paas apply` re-applies `model:` only when that part of paas.yaml
changed since the last apply, so an edit made in the tab is kept until you change `model:` in the file.

## Secrets

Never in the yaml. `paas secret set gitlab-token` reads the value (hidden) and keeps it in
`/etc/paas/secrets/gitlab-token` (root only); the yaml names it: `git: {token: gitlab-token}`.
`paas secret list` shows names only.

## The file

```yaml
site:
  people_at_once: 12            # sizes each person's memory and CPU budget

sign_in:
  groups: [paas-users, AI-Users, Storage Eng]   # local or AD groups (nested AD groups count); root always may

ad:                             # people sign in with their AD account by its bare name: AD-SIGN-IN.md
  domain: corp.example.com
  servers: [dc1.corp.example.com, dc2.corp.example.com=10.0.0.12]   # LDAPS; =IP when DNS does not know the name
  bind_user: svc-paas           # a read-only service account
  bind_password: ad-bind        # paas secret set ad-bind
  ca: /root/corp-root-ca.pem    # the CA of the DCs' certificates (paas ad fetch-ca), or system

git:                            # private brains and the Marketplace repository
  host: gitlab.lab.local
  token: gitlab-token           # paas secret set gitlab-token

model:                          # everyone's default model (Claude Code; omp reads the same profile)
  profile: site
  base_url: https://litellm.lab.local
  name: deepseek-v4.1-flash
  small_name: deepseek-v4.1-flash
  context: 524288
  key: sso-helper               # each person's SSO key (/etc/paas/models/site-helper), or a secret name
  key_helper: "npx -y --package=@site/sso-helper sso-helper"   # the SSO command, run as each person (-> site-helper)
  profiles:                     # more models people may pick (inherit the fields above)
    big: {name: deepseek-v4.1, context: 524288}

brains:                         # team brains: one at a time per person
  list:
    nas: {url: https://gitlab.lab.local/brains/nas.git, groups: [nas-team]}
    san: {url: https://gitlab.lab.local/brains/san.git, groups: [san-team]}
  default: nas                  # on for people new to the VM
  required: []                  # on for everyone, always

marketplace:                    # docs/MARKETPLACE-GIT.md
  git: https://gitlab.lab.local/paas/marketplace.git
  branch: main

library:
  path: /root/storage-mcp-servers/library

addons:
  headroom: on                  # smaller model input; forwards to model.base_url
  rtk: off                      # shorter shell output
  kit: on                       # paas-kit itself (Headroom, rtk, ast-grep); needs python3.12
  sandbox: off                  # Claude's shell in bubblewrap (docs/SANDBOX.md)
  schedule: on                  # the Schedule tab's clock
  login_banner: off
  docs_service: {port: 8443, plain_http: false}
  market_server: off            # the old read-only Marketplace on 3443; off by default once marketplace.git is set

limits:                         # optional; default = computed from RAM and people_at_once
  memory_high: 2G
  memory_max: 3G

omp:                            # the second engine (docs/OMP.md); or just `omp: on` (defaults below) / `omp: off`
  url: http://litellm.lab.local:4000/v1   # LiteLLM's OpenAI-compatible address (default: model.base_url + /v1)
  model: deepseek-v4.1-flash    # the id LiteLLM serves (default: model.name)
  name: DeepSeek V4.1 Flash     # optional label
  context: 524288               # optional, tokens
  compat: auto                  # auto | deepseek | none (DeepSeek wire settings)
  effort: high                  # the default thinking effort: off|low|high|max on DeepSeek (the chat's menu overrides it)
  edit_mode: replace            # replace | hashline (how omp edits files)
  idle_minutes: 10              # an idle omp chat process exits after this long
  prewarm: on                   # one omp host started ahead, so the first message answers sooner
# omp: off                      # leaves it out (the address and model above are remembered)
# effort, edit_mode, idle_minutes and prewarm alone neither install nor switch omp

headroom:                       # on/off is addons.headroom; `paas headroom ...` writes these for you
  upstream: https://litellm.lab.local      # where Headroom forwards Claude (default: model.base_url)
  openai_upstream: http://litellm.lab.local:4000   # where it forwards omp's OpenAI requests (default: same)
  omp: on                       # omp through Headroom too
  profile: safe                 # safe (lossless) | full
  ca: /etc/pki/site-ca.pem      # the site CA for an https model address (auto: Claude Code's NODE_EXTRA_CA_CERTS)

gate:
  idle_minutes: 60              # a person's unused web UI stops after this long (0 = never)

cleanup:                        # days kept (0 = for ever)
  report_days: 90
  shared_chat_days: 180
  tmp_days: 7
```

`omp:` left out keeps what `install.sh --omp-url ... --omp-model ...` set in `install.conf`, so `paas apply` and
`sh install.sh` without flags never drop it; `paas config import` writes it into the file. The omp install runs in the
installer (step 10b), so an `omp:` change waits for root's `paas apply`, like the other installer settings.

## Check, back up, upgrade

`paas upgrade` saves a settings backup and every file it is about to change in `/opt/paas/rollback/<time>/` (the last 3
are kept), applies, then checks that the sign-in gate and the apply timer still run. If they don't, it undoes itself.

| Task | Command |
| --- | --- |
| Is everything healthy? | `paas doctor` (`--model` also sends one real tool call to the model) |
| Back up settings, secrets, shared chats, Marketplace state, people's schedules and choices | `paas backup [file]` (`--homes`: also everyone's chats in both engines, `~/reports` and the brains' clones; links in people's folders are left out, and so are names given to omp chats in the sidebar) |
| Put a backup back (also: move to a new VM after `paas install`; order: [MIGRATING.md](MIGRATING.md#restore-a-backup-on-a-new-vm)) | `paas restore file` |
| Upgrade a git checkout | `paas upgrade` (git pull, backup, `paas apply --full`) |
| Upgrade the dark site | on a PC with git: `sh scripts/update-pack.sh <the VM's commit>`; carry the .tar.gz over; on the VM: `paas upgrade paas-ui-update-<a>-<b>.tar.gz` |
| Undo the last upgrade | `paas rollback` |
| Upgrade or move the dark site in one package, keeping the VM's own changes | on a PC: `sh scripts/make-offline-installer.sh` (or Actions → Offline installer); on the VM: `sh install.sh plan`, `sh install.sh` ([OFFLINE-INSTALL.md](OFFLINE-INSTALL.md)) |

`paas doctor` also warns when `install.conf` no longer matches paas.yaml (someone ran `install.sh` with flags):
run `paas apply`, or put the change into paas.yaml.

## A model gateway that admits only Claude Code, https with the site's CA, sudo

What one dark-site VM hit, and what paas does about it now:

- **The gateway admits only Claude Code** (`403 client not allowed: not_whitelisted` for web UI chats and `claude -p`,
  while interactive `claude` works). Such a gateway checks that the system prompt opens with "You are Claude Code".
  Claude Code writes that opening for the SDK and `-p` only when something is appended to its prompt, so web UI chats
  (also Tools off), Schedule runs and the UI's other requests now append a line. An installed UI gets this from
  `paas apply` (ui/install-ui.sh edits the installed files, checked with `node --check`; idle UIs restart). By hand in a
  terminal: `claude -p "..." --append-system-prompt .`. omp cannot pass such a gateway at all:
  `paas omp check` (as the person) says so, and an omp chat's error names it; give omp an OpenAI-style LiteLLM address
  (`paas headroom openai-upstream <url>`, or `omp.url` in paas.yaml).
- **The gateway answers only on https, with the site's own CA.** Give Headroom the https address
  (`paas headroom upstream https://...`). Headroom trusts the VM's list plus the site's CA: the
  `NODE_EXTRA_CA_CERTS` file Claude Code is given on the VM, or `paas headroom ca <file.pem>`. `paas headroom status`
  shows whether the address answers. omp-host follows Headroom on or off at the next chat (it used to keep the old
  address until it was killed).
- **`sudo paas ...` or `sudo -u <name> omp` says "command not found"**: sudo on RHEL / Rocky uses its own PATH without
  `/usr/local/sbin` and `/usr/local/bin`. The installer adds them in `/etc/sudoers.d/50-paas-path` (checked with
  visudo; `PAAS_SUDO_PATH=0` leaves sudo alone). As root, `runuser -l <name> -c '<command>'` runs a command as a person
  with their own login PATH.
- **`omp` runs something else** (a site's own wrapper that adds flags, or an omp installed by hand): `paas omp status`
  lists each `omp` on the PATH, whether it is paas's launcher, what it runs and whether that exists. The omp install
  replaces a launcher that is not paas's and keeps it as `/usr/local/bin/omp.site-<time>`.
- **Everyone got the same key although the site has an SSO key command**: put the command in paas.yaml as
  `model.key_helper` with `model.key: sso-helper`. `paas apply` writes it to `/etc/paas/models/site-helper` and removes
  a profile key file left from before, which used to win over the helper.

## Day to day

A person's UI is `paas-ui@<name>.service`; the sign-in gate is `paas-gate`.

| Task | Command |
| --- | --- |
| Is their UI running? | `paas user status dana` (everyone: `paas user list`) |
| Restart their UI (stuck page, after a change to them) | `paas user restart dana` |
| Their UI's log | `paas user logs dana` (or `journalctl -u paas-ui@dana -n 200`) |
| Other logs | `journalctl -u paas-gate` (sign-in), `-u paas-apply` (the 15 min timer), `-u paas-schedule`, `-u paas-backup`, `-u paas-cleanup`, `-u paas-headroom` |

The journal is capped at 1 GB (`/etc/systemd/journald.conf.d/paas.conf`, `SystemMaxUse=1G`).

### Each person's git sign-in

At sign-in the gate keeps the person's username and password, in memory, for the team's https git host only, so the
git their brain runs pulls and pushes as them. `paas git-login status dana`; turn off with a line `off` in
`/etc/paas/git/login-hosts`. Details, and what to do when GitLab is SSO only: [GIT-SIGN-IN.md](GIT-SIGN-IN.md).

### Lock or offboard someone

```sh
paas user lock dana                  # stops their UI and processes; the sign-in page says the account is locked; unlock: paas user unlock dana
paas backup --homes /root/dana-before-leaving.tar.gz     # optional: their chats and reports with everything else
paas user remove dana                # account, UI service, what they shared in the Marketplace; their home stays
paas user remove dana --delete-home  # the home too (cannot be undone)
```

A directory (AD) account: taking them out of every sign-in group in the directory (or deleting the account) is
enough. Within 5 minutes the gate locks them the same way (`/etc/paas/users/<name>.locked`, starting `auto:`): their
open page stops working, their UI stops, and their schedules and webhooks no longer run. If they are added back to a
group, signing in again removes that automatic lock. While the directory does not answer, nobody is locked. Chats they
shared stay readable until they expire or `paas-cleanup` removes them.

### Sign-in settings (paas.yaml `gate:`)

`paas config set gate.idle_minutes 120` (then `paas apply`, which writes `/etc/paas/gate.env` and restarts the gate;
open pages reconnect by themselves).

| paas.yaml `gate:` | (gate.env) | Default | What it does |
| --- | --- | --- | --- |
| `idle_minutes` | `GATE_IDLE_MINUTES` | 60 | an unused UI is stopped after this long (0 = never) |
| `max_ip_busy` | `GATE_MAX_IP_BUSY` | 16 | password checks at once from one address; more wait up to 20 s for a slot (a VDI farm or proxy brings everyone from one address) |
| `max_ip_failures` | `GATE_MAX_IP_FAILURES` | 30 | wrong passwords from one address (any names) in 10 minutes before that address waits; `systemctl restart paas-gate` clears it |
| `allowed_check_seconds` | `GATE_ALLOWED_CHECK_S` | 300 | how often accounts are checked against the directory and the sign-in groups (`GATE_ALLOWED_CHECK=0` turns it off) |

AD names: people type their short name (`john.smith`); `CORP\john.smith` and `john.smith@corp.example.com` are
taken too (the gate drops the domain). `ad:` in paas.yaml sets sssd up for that, also on a VM joined with
`realm join` ([AD-SIGN-IN.md](AD-SIGN-IN.md)). The gate log shows the reason for each refused sign-in.

### Rotate keys and tokens

- **Model gateway key.** In paas.yaml the key is a secret: `paas secret set model-key` (the name in `model.key`), then
  `paas apply`. Without paas.yaml: `paas model key <profile> < newkey`, or the VM key
  `sh install.sh --api-key-file /root/newkey` (overwrites `/etc/paas/api-key`). New chats use the new key; running
  ones within minutes (Claude Code asks its key helper again).
- **Docs service token** (laptops and other VMs, port 8443): `rm /etc/paas/docs-token && paas apply --full`, then give
  the new `cat /etc/paas/docs-token` to the people who use it.
- **Marketplace token** (the old server on 3443): `rm /etc/paas/market/token && paas apply --full`; other VMs run
  `paas market connect https://<this vm>:3443 <new token>` again. A Marketplace in git uses the git token instead
  (`paas secret set gitlab-token`, `paas apply`).

### A certificate from your CA

The gate (3001), the docs service and the Marketplace server use one pair:

- `/etc/paas/tls/paas-ui.crt`: the server certificate followed by the intermediates (PEM), with the VM's names in
  subjectAltName, 644.
- `/etc/paas/tls/paas-ui.key`: its private key (PEM, no passphrase), root, 600.

```sh
install -m 644 vm-fullchain.pem /etc/paas/tls/paas-ui.crt
install -m 600 vm.key /etc/paas/tls/paas-ui.key
paas apply --full     # copies them to /etc/paas/market/ and /opt/paas/paas-ui.crt, restarts the gate and docs service
```

The installer makes a self-signed pair only when `paas-ui.crt` is missing, so yours is kept.

### Backup

`paas-backup.timer` runs `paas backup --homes` every night into `/var/backups/paas` (root only) and keeps the last 7.
Copy that folder off the VM too. By hand: `systemctl start paas-backup`. A backup holds the secrets: keep it like them.
Restore order on a new VM: [MIGRATING.md](MIGRATING.md#restore-a-backup-on-a-new-vm).

### Disk clean-up

`paas-cleanup.timer` runs `paas cleanup` daily. It deletes, after the days in paas.yaml `cleanup:` (0 keeps them;
`paas config set cleanup.report_days 30`; written to `/etc/paas/cleanup.env`):

| paas.yaml `cleanup:` | Default | What |
| --- | --- | --- |
| `report_days` | 90 | the Schedule tab's run reports (`~/reports/scheduled/*.md`, `*.event.json`); other reports are never touched |
| `shared_chat_days` | 180 | shared chats in `/opt/paas/shared-chats` (an expired share goes at once) |
| `tmp_days` | 7 | files `/tmp/paas-*` |

`paas cleanup --dry-run` lists what it would delete. Chats themselves (`~/.claude/projects`) are kept: the managed
settings set `cleanupPeriodDays` to 3650 (Claude Code's own default deletes them after 30 days).

## Old command to new

| Before | Now |
| --- | --- |
| `sh install.sh --brain ... --groups ... --sandbox on ...` | edit paas.yaml, `paas apply` |
| `paas user add bob` | `paas user add bob` |
| `paas brain add nas <url> --default` | `brains:` in paas.yaml |
| `paas model add / set / default / key` | `model:` in paas.yaml, keys as secrets |
| `paas headroom on`, `paas plugin off rtk` | `addons:` in paas.yaml, or `paas headroom on` (kept in paas.yaml) |
| `paas headroom upstream / openai-upstream / omp / profile / ca` | `paas headroom ...` (kept in paas.yaml `headroom:`) |
| `paas omp status / check / sync`, `paas omp prompt-report` | `paas omp status / check / sync`, `paas omp prompt-report --as <person>` |
| `paas model cache-check` | `paas model cache-check` (`--as <person>` for theirs) |
| a systemd drop-in with `OMP_RPC_IDLE_MINUTES` / `PI_EDIT_VARIANT` | `paas config set omp.idle_minutes 30` / `omp.edit_mode replace` |
| `sed` on `/etc/paas/omp/config.yml` (`defaultThinkingLevel`) | `paas config set omp.effort low` |
| `GATE_IDLE_MINUTES` in `/etc/paas/gate.env` | `paas config set gate.idle_minutes 120` |
| `paas settings check --all` | `paas doctor` |
| `paas settings fix --all`, `paas user provision --all` | `paas apply` |
