# Running a PaaS web UI VM: one file, one command

Everything an admin sets lives in **`/etc/paas/paas.yaml`**. One command, **`paas`**, installs, applies, checks and
backs up. The older tools (`paas-user`, `paas-brain`, `paas-model`, `paas-kit` ...) still work and are reachable as
`paas user ...`, `paas brain ...`, `paas model ...`, `paas addon ...`.

## Install

```sh
dnf install -y git python3 python3-pyyaml python3.12 openssl acl
git clone <this repository> /root/paas-ui && cd /root/paas-ui
sudo server/paas install                 # three questions: model, sign-in groups, team brain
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

Root's **Users** tab has a **This VM** subtab: the `paas doctor` report, a switch per add-on, and paas.yaml itself
with **Check** and **Save and apply**. A save is written only when the whole file is valid, then `paas-apply.service`
applies it within a minute. Changes that need the installer (sandbox, login banner, the 3443 Marketplace, brains,
sign-in groups) wait for `paas apply` in a terminal, because the installer restarts everyone's web UI.

One setting from a terminal: `paas config set addons.headroom on`, `paas config get model.name`,
`paas config unset limits.memory_max`. These rewrite the file without its comments; edit the file by hand to keep them.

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
  groups: [paas-users, storage-eng]    # local or AD groups; root always may

git:                            # private brains and the Marketplace repository
  host: gitlab.lab.local
  token: gitlab-token           # paas secret set gitlab-token

model:                          # everyone's default model (Claude Code; omp reads the same profile)
  profile: site
  base_url: https://litellm.lab.local
  name: deepseek-v4.1-flash
  small_name: deepseek-v4.1-flash
  context: 128000
  key: sso-helper               # each person's SSO key (/etc/paas/models/site-helper), or a secret name
  profiles:                     # more models people may pick (inherit the fields above)
    big: {name: deepseek-v4.1, context: 256000}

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
```

## Check, back up, upgrade

`paas upgrade` saves a settings backup and every file it is about to change in `/opt/paas/rollback/<time>/` (the last 3
are kept), applies, then checks that the sign-in gate and the apply timer still run. If they don't, it undoes itself.

| Task | Command |
| --- | --- |
| Is everything healthy? | `paas doctor` (`--model` also sends one real tool call to the model) |
| Back up settings, secrets, shared chats, Marketplace state, people's schedules and choices | `paas backup [file]` |
| Put a backup back (also: move to a new VM after `paas install`) | `paas restore file` |
| Upgrade a git checkout | `paas upgrade` (git pull, backup, `paas apply --full`) |
| Upgrade the dark site | on a PC with git: `sh scripts/update-pack.sh <the VM's commit>`; carry the .tar.gz over; on the VM: `paas upgrade paas-ui-update-<a>-<b>.tar.gz` |
| Undo the last upgrade | `paas rollback` |

`paas doctor` also warns when `install.conf` no longer matches paas.yaml (someone ran `install.sh` with flags):
run `paas apply`, or put the change into paas.yaml.

## Old command to new

| Before | Now |
| --- | --- |
| `sh install.sh --brain ... --groups ... --sandbox on ...` | edit paas.yaml, `paas apply` |
| `paas-user add bob` | `paas user add bob` |
| `paas-brain add nas <url> --default` | `brains:` in paas.yaml |
| `paas-model add / set / default / key` | `model:` in paas.yaml, keys as secrets |
| `paas-kit headroom on`, `paas-kit plugin off rtk` | `addons:` in paas.yaml |
| `paas-settings check --all` | `paas doctor` |
| `paas-settings fix --all`, `paas-user provision --all` | `paas apply` |
