# Signing in with Active Directory

People sign in at `https://<vm>:3001` with their **AD name and password**: `john.smith`, not `CORP\john.smith` or
`john.smith@corp.example.com` (those work too: the domain part is dropped). Only members of the AD groups you name may
sign in, and members of groups nested inside those groups count. Nobody needs a local account and nobody is added by
hand: the first sign-in makes the person's home and workspace.

All of it is in `/etc/paas/paas.yaml` and is set with `paas` only.

## What you need from the AD team

| What | Example | Why |
| --- | --- | --- |
| The domain's DNS name | `corp.example.com` | the search base (`DC=corp,DC=example,DC=com`) and the sign-in page |
| One or more domain controllers, by name | `dc1.corp.example.com`, `dc2.corp.example.com` | where the VM asks; the names must be the ones in their certificates |
| Their IP addresses, if this VM's DNS does not know those names | `10.0.0.11` | written as `dc1.corp.example.com=10.0.0.11` |
| LDAPS open from the VM to them | TCP 636 | users, groups and password checks, encrypted |
| A service account | `svc-paas` and its password | reads users and groups; any normal domain user will do, it never signs in anywhere |
| The CA certificate that signed the domain controllers' certificates (PEM) | `corp-root-ca.pem` | so the VM can check it talks to the real DC; `paas ad fetch-ca` can read it from the DC when the DC sends it |
| The AD groups whose members may use the VM | `AI-Users`, `Storage Eng` | group names with spaces are fine |

A Windows CA's certificate as PEM: `certutil -ca.cert ca.cer` on the CA, then
`openssl x509 -inform der -in ca.cer -out corp-root-ca.pem`.

The VM's clock must be right (chronyd): AD refuses certificates and binds from a clock that is far off.

## Set it up

At install, `paas install` asks: answer **yes** to "Do people sign in with their Active Directory account?" and give the
items above. On a VM that is already installed:

```sh
sudo paas ad setup         # the same questions, then it applies and tests
```

Or write it in paas.yaml yourself and apply:

```yaml
sign_in:
  groups: [paas-users, AI-Users, Storage Eng]   # paas-users = local accounts; the rest are AD groups

ad:
  domain: corp.example.com
  servers:                                       # tried in this order
    - dc1.corp.example.com                       # LDAPS on 636
    - dc2.corp.example.com=10.0.0.12             # no DNS for it: paas puts it in /etc/hosts
  bind_user: svc-paas                            # becomes svc-paas@corp.example.com; a full DN works too
  bind_password: ad-bind                         # a secret: paas secret set ad-bind
  ca: /root/corp-root-ca.pem                     # or: system (the VM already trusts it)
```

```sh
sudo paas secret set ad-bind      # the service account's password (hidden, never printed)
sudo paas apply
sudo paas ad test john.smith      # every step; --password also tries john's password against AD
```

`paas apply` installs what is missing (`sssd sssd-ldap openldap-clients authselect`, all in RHEL / Rocky 9 BaseOS; on a
site with no internet they come from the local repository or the install DVD), writes `/etc/sssd/sssd.conf`, switches
authselect to its `sssd` profile (local accounts and root still sign in as before) and restarts sssd.

Change a group later: `paas config set sign_in.groups "[paas-users, AI-Users, Storage Eng, Platform]"`, then
`paas apply`. A person added to or removed from a group in AD is seen within 10 minutes; removed people are locked out
by the gate within 5 (see [ADMIN.md](ADMIN.md), "Lock or offboard someone").

### Every setting

| `ad:` | Default | What |
| --- | --- | --- |
| `domain` | (needed) | the AD domain's DNS name |
| `servers` | (needed unless joined) | domain controllers: `name`, `name:port`, `ldaps://name`, `ldap://name` (389 with StartTLS), `name=IP` |
| `bind_user` | (needed unless joined) | the service account: `svc-paas`, `svc-paas@corp.example.com` or a DN |
| `bind_password` | (needed unless joined) | the name of a secret (`paas secret set <name>`) |
| `ca` | system | the CA's PEM file, or `system` |
| `verify` | on | `off` stops checking the DC's certificate: a test lab only, never a real site |
| `base_dn` | from `domain` | search somewhere narrower, e.g. `OU=People,DC=corp,DC=example,DC=com` |
| `posix_ids` | off | `on` uses the uidNumber / gidNumber kept in AD instead of ids made from each account's SID |
| `mode` | auto | `ldaps`: paas sets up sssd itself; `joined`: the VM was joined with `realm join` (below); auto picks |
| `enabled` | on | `ad: off` removes what paas wrote (a join made by someone else is left alone) |

## A VM that is already joined (realm join)

If someone already ran `realm join` (sssd's `ad` provider, Kerberos), paas finds it and keeps it. It only adds
`/etc/sssd/conf.d/50-paas.conf`: bare names, any case, homes in `/home/<name>`, and only the sign-in groups may log in.
paas.yaml then needs just the domain and the groups:

```yaml
sign_in:
  groups: [paas-users, AI-Users]
ad:
  domain: corp.example.com
```

## Who may log in to the VM itself

sssd lets only the sign-in groups in, for SSH and the console too (`access_provider = simple`). Local accounts and root
are not affected. An AD admin who should SSH in but not use the web UI needs a local account, or a group in
`sign_in.groups`.

## When something does not work

`sudo paas ad test <name>` goes step by step and says which one failed and what to do:

| It says | What to do |
| --- | --- |
| `name: Name or service not known` | DNS does not know the DC: write it as `name=IP` in `ad.servers` |
| `port: timed out` / `refused` | a firewall between the VM and the DC: TCP 636 must be open |
| `certificate: Hostname mismatch ... the certificate is for: ...` | give the DC by the name in its certificate (`name=IP` when DNS lacks it), not by its IP |
| `certificate: unable to get local issuer certificate` | wrong or missing CA: `paas ad fetch-ca <dc>`, or the root CA file from the AD team in `ad.ca` |
| `service account ... data 52e` | wrong service account password: `paas secret set ad-bind`, then `paas apply` |
| `data 533` / `data 775` / `data 532` | the account is disabled / locked out / its password expired (in AD) |
| `group X: no such group in AD` | the name in `sign_in.groups` is spelled differently in AD (its "pre-Windows 2000" name or its CN) |
| `X may sign in: in none of ...` | the person is in none of the groups (nested groups count): add them in AD |
| `the VM sees X: no such user` | sssd is not running or cannot reach the DC: `journalctl -u sssd -n 50`, then `sss_cache -E` |

The gate log names the reason for every refused sign-in (the page says the same thing for all of them, on purpose):
`journalctl -u paas-gate | grep sign-in`.

Two things AD can do that make a right password fail: "User must change password at next logon" (the person changes it
on a Windows PC first), and "Log on to" restrictions that leave out this VM.

## For the people signing in

- Open `https://<vm>:3001` and sign in with your usual Windows name and password, without the domain.
- If it says "Wrong username or password", check Caps Lock, and that you can sign in to Windows with that password.
  After 5 wrong tries the page makes you wait 10 minutes.
- If your password was right but you still cannot sign in, you are probably not in the AD group for this VM: ask your
  admin.
- When you change your Windows password, use the new one here from then on (git pulls of your brain pick it up at your
  next sign-in).
