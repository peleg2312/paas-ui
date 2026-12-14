# Each person's own git sign-in

A brain's git commands (a SessionStart hook that pulls the newer version and pushes, a `git push` in a chat, a Schedule
run) run as the person, on the team's git server (GitLab). So that they pull and push **as that person**, the gate
keeps the username and password the person signed in with, for the team's git host only.

## How it works

1. A person signs in at the gate (VM / AD username and password, checked by PAM).
2. The gate hands the password to `/opt/paas/bin/paas-git-login set <user>` **on stdin** (never in argv, the
   environment or a log).
3. It is kept in `/run/paas/git-login/<uid>`: the person's own file (mode 600) in a folder only root can list (711).
   `/run` is memory (tmpfs): it never reaches the disk, and a reboot forgets every sign-in.
4. git asks `/opt/paas/bin/paas-git-credential` (every account's credential helper, added by `paas-user provision`).
   It answers with the person's sign-in only over **https**, only for the listed hosts, only until it expires, and
   before root's team token (`paas-user git-token`). Both engines (Claude Code and omp) and Schedule / webhook runs use
   the same git config, so all of them push as the person.

| Event | What happens |
| --- | --- |
| Sign-in | kept again (a password changed in AD is picked up), good for `GIT_LOGIN_HOURS` (`/etc/paas/gate.env`, default 12) |
| Sign-out | forgotten (all of the person's browsers) |
| `paas user lock` / `remove` | forgotten |
| The server refuses it (a password changed in AD) | git says "erase": the file is emptied at once, so a stale password is tried **once**, never until AD locks the account |
| Expired, rebooted, or never signed in | no answer: root's team token if there is one for that host, else git fails without a prompt. The next sign-in fixes it |

The Claude Code sandbox cannot read `/run/paas/git-login` (`denyRead`): only git's own network commands, which run
outside the sandbox, use it. With the sandbox off, the model runs as the person and could read it, like any other file
of theirs: prefer the sandbox on, or a token (below).

## Which hosts

Only https hosts, never http or ssh:

- the host of every brain added with an `https://` url (`/etc/paas/brains/brains.json`);
- the hosts root has a team token for (`/etc/paas/git/<host>.token`);
- the lines of `/etc/paas/git/login-hosts` (a `host` or `host:port` per line, `#` comments). A line `off` turns the
  whole feature off.

`paas-git-login hosts` lists them; `paas-git-login status <user>` says whether one is kept and until when (never the
password).

## Does GitLab take the AD password?

Self-managed GitLab with LDAP (AD) sign-in takes the LDAP username and password for git over https, as long as:

- "Allow password authentication for Git over HTTP(S)" is on (Admin > Settings > General > Sign-in restrictions);
- the person has no two-factor authentication on GitLab;
- sign-in is LDAP, not SSO only (SAML / OIDC). With SSO only, GitLab refuses passwords for git;
- the GitLab username is the AD username (LDAP `uid` = `sAMAccountName`). The person may have to sign in to GitLab's
  web page once so that their GitLab account exists.

If any of these fails, use a personal access token instead (scopes `read_repository`, `write_repository`): each person
enters it once in the web UI, Settings > Git (kept by git in `~/.git-credentials`, mode 600, their account only). A
token saved there wins for its host over both the kept password and root's team token. If nobody can use the AD
password, put `off` in `/etc/paas/git/login-hosts` so it is not kept for nothing.
