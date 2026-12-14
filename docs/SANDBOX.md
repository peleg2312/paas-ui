# Bash sandbox for everyone (install.sh --sandbox on)

Claude Code has its own sandbox for the shell commands Claude runs (the Bash tool). On Linux it uses bubblewrap
(`bwrap`, Linux namespaces) and `socat`, the same idea as the container per workspace in OpenHands or Coder, but per
command and without containers. With `--sandbox on` the installer turns it on for every person on the VM through the
managed settings (`/etc/claude-code/managed-settings.json`), which nobody's own settings can override.

It is **off by default**. Existing VMs do not change until root runs `sh install.sh --sandbox on`. The choice is kept in
`/etc/paas/install.conf` like the other flags. `sh install.sh --sandbox off` removes it again.

## What changes for people

A command Claude runs can:

- **write** only in the person's home (`~`), `/tmp`, `$TMPDIR` and the folder the chat works in. It cannot write
  `~/.bashrc`, `~/.bash_profile` or `~/.gitconfig`, because they run or configure things later outside the sandbox.
  Claude Code itself also protects most of `~/.claude`, `.git/config`, `.git/hooks` and `.claude/` settings in projects.
  Other people's homes, `/opt/paas` and `/etc` are read-only (Linux permissions still decide what can be read).
  `/etc/paas` (API key, git tokens) cannot be read: the managed rule `Read(//etc/paas/**)` applies to sandboxed
  commands too.
- **connect** only to the hosts listed below, through Claude Code's proxy. Every other host is refused without a prompt
  (`allowManagedDomainsOnly`), and people cannot add hosts.
- **not** ask to "retry outside the sandbox" (`allowUnsandboxedCommands: false`). This setting also makes Claude Code
  ignore sandbox loosening in a repository's `.claude/settings*.json` files.

If the sandbox cannot start (bwrap missing, namespaces turned off), Claude Code **refuses to start**
(`failIfUnavailable: true`) rather than run commands without it. The installer turns the sandbox on only after a real
bwrap test passes, and the Status tab shows the same test for each person.

Not sandboxed (Claude Code's design): Claude's own file tools (Read, Edit, Write; the managed `permissions.deny` rules
cover them), hooks, MCP servers, the status line, `apiKeyHelper`, and commands the person types after `!`.

## The settings it writes

`server/managed_settings.py` builds the `"sandbox"` block when `PAAS_SANDBOX=on`. These keys were checked against
code.claude.com/docs/en/sandbox-admin-config and the strings of Claude Code 2.1.346. `claude doctor` reports no invalid
settings for this block.

```json
"sandbox": {
  "enabled": true, "failIfUnavailable": true, "allowUnsandboxedCommands": false,
  "enableWeakerNestedSandbox": false, "enableWeakerNetworkIsolation": false, "allowNestedUserNamespaces": false,
  "excludedCommands": ["git push *", "git pull *", "git fetch *", "git clone *", "git ls-remote *",
                       "rtk git push *", "...", "paas-team *", "paas-market *", "paas-model *", "podman *", "docker *"],
  "filesystem": { "allowWrite": ["~", "/tmp"], "denyWrite": ["~/.bashrc", "~/.bash_profile", "~/.gitconfig"] },
  "network": { "allowManagedDomainsOnly": true, "allowedDomains": ["<hosts>"],
               "allowAllUnixSockets": false, "allowLocalBinding": false }
}
```

**Allowed hosts.** The list is rebuilt on every install run:

- the model gateway: `BASE_URL` of every profile in `/etc/paas/models/*.env`, and `ANTHROPIC_BASE_URL` in the managed
  settings or `managed-settings.d/*.json` (for example paas-kit's Headroom on `127.0.0.1:8787`)
- the git hosts that have a token in `/etc/paas/git`, plus `--git-host`
- `localhost` and `127.0.0.1`. A loopback address is allowed per port only (`127.0.0.1:8787`), because the proxy
  refuses a loopback address without a port.
- root's own extra hosts in `/etc/paas/sandbox-domains`: one per line, as `host`, `*.domain` or `127.0.0.1:8080`, with
  `#` for comments. Use it for internal package mirrors (pip, npm, dnf).

After adding a model profile, a git host or a line in `sandbox-domains`, run `sh install.sh` again (no flags needed).

**Excluded commands** run without the sandbox, with the person's own rights (never root's):

- git's network commands. The git credential helper reads the tokens in `/etc/paas/git`, which the sandbox hides. The
  `rtk git ...` forms are listed too, because paas-kit's rtk hook rewrites `git push` to `rtk git push`. Claude
  should run them without `cd ... &&` or `git -C`, because those forms stay sandboxed.
- `paas-team`, `paas-market` and `paas-model` write `/opt/paas/teams`, `~/.claude` settings or read `/etc/paas`.
- `podman` and `docker`, which need their own namespaces and sockets.

To exclude more commands, add them by hand inside `"sandbox"` in the managed settings. The installer keeps entries it
did not write. Keep them narrow.

**On and off.** What the installer wrote is recorded in `/etc/claude-code/.paas-sandbox.json`. `off` removes exactly
those entries. Anything root added inside `"sandbox"` by hand stays, and the `"sandbox"` key is removed when nothing
is left. On a re-run with `on`, the installer's own values win over hand edits of the same keys, and hand-added list
entries are kept.

## Install on an air-gapped RHEL 9 VM

`install.sh --sandbox on` needs `bwrap` and `socat`. When either is missing, the installer runs
`dnf -y install bubblewrap socat`. Both are on the RHEL 9 media (bubblewrap in BaseOS, socat in AppStream), so this
works when the VM's local repository or mounted ISO is configured. Otherwise it prints a todo and leaves the sandbox
off. Without a repository, install the packages from the ISO:

```sh
mount /dev/sr0 /mnt && dnf -y --disablerepo='*' --repofrompath=b,/mnt/BaseOS --repofrompath=a,/mnt/AppStream \
  --setopt=b.gpgcheck=0 --setopt=a.gpgcheck=0 install bubblewrap socat
```

Then the installer tests bwrap as `nobody`: `bwrap --ro-bind / / --dev /dev --proc /proc --unshare-all true`. If the
test fails, it leaves the sandbox off and prints a todo.

The seccomp helper Claude Code uses on Linux is built into the Claude Code binary, so nothing more is needed.

## RHEL 9 notes

- **User namespaces.** On RHEL 9 they are on by default: `user.max_user_namespaces` is about 15000 on a fresh install.
  CIS or STIG hardened images often set it to 0, and then bwrap fails with `No permissions to create new namespace`.
  Allow them with `echo user.max_user_namespaces=15000 > /etc/sysctl.d/90-paas-sandbox.conf && sysctl --system`, and
  check that no other file in `/etc/sysctl.d` sets it back to 0.
- **bwrap version.** RHEL 9 ships bubblewrap 0.4.x, which is not setuid. That is fine for Claude Code.
  `--disable-userns` needs 0.8 or later, so on 0.4 Claude Code relies on its seccomp filter to stop nested namespaces.
  Claude Code logs this case.
- **SELinux.** Enforcing mode with the default targeted policy is fine for `unconfined_u` users, which is what local
  and AD (sssd) accounts get by default. People mapped to confined SELinux users (`user_u`, `staff_u`) can be denied
  namespace creation. Check with `semanage login -l`, and look for denials in `ausearch -m avc -ts recent`.
- **Home on NFS or behind a symlink.** If `$HOME` goes through a symlink, `~` entries do not match the real path. Add
  the real path (`cd ~ && /bin/pwd -P`) beside `~` in `allowWrite` by hand. On NFS homes, bwrap bind mounts work, but
  root squash does not matter here because everything runs as the person.
- **Running inside a container.** On a VM inside a container, for example a test rig, bwrap can fail with
  `Can't mount proc`. Do not turn on `enableWeakerNestedSandbox` on a real VM.

## Check it

- **Status tab, Health, Sandbox:** shows whether the sandbox is on, whether bwrap and socat are installed, and whether
  bwrap can create its namespaces as this person. When the sandbox is on, a failed row means Claude will not start for
  that person.
- **In a chat (manual permission mode):** ask Claude to run `touch /opt/paas/probe` and `curl --noproxy '*' https://example.com`.
  The first must fail with `Read-only file system`, the second with `Could not resolve host`.
- **`/status` in `claude`:** shows `Enterprise managed settings` under the setting sources. `/sandbox` shows the
  sandbox's view of the settings.

Tests: `python3 tests/test_sandbox_settings.py` (part of `sh scripts/run_tests.sh`).
