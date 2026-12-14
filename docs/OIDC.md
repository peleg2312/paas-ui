# Single sign-on (OIDC) at the sign-in gate

Optional. Off unless `/etc/paas/oidc.json` exists; the password sign-in stays as it is either way. When it is on, the
sign-in page shows **Sign in with &lt;name&gt;** above the username and password form. Works with any OpenID Connect
provider on the internal network (Keycloak, ADFS 2016+, Entra ID on-premises proxies, Authentik...). Nothing is fetched
from the internet; the gate stays Node standard library only.

## Set it up

1. In the identity server, create a confidential client (Keycloak: *Client authentication* on, *Standard flow* on) with the
   redirect URI `https://<vm>:3001/paas-gate/oidc/callback` (the exact address people type). PKCE S256 is always sent.
2. Write `/etc/paas/oidc.json` (root, `chmod 600`), and the secret in its own file if you like:

```json
{
  "name": "Corp SSO",
  "issuer": "https://keycloak.corp.local/realms/paas",
  "client_id": "paas-ui",
  "client_secret_file": "/etc/paas/oidc.secret",
  "scopes": "openid profile email",
  "username_claim": "preferred_username",
  "strip_domain": true,
  "allowed_domains": ["corp.local"],
  "groups_claim": "groups",
  "allowed_groups": ["paas-users"],
  "ca_file": "/etc/pki/ca-trust/source/anchors/corp-ca.crt"
}
```

3. Nothing to restart: the gate reads the file at most every 60 s (`journalctl -u paas-gate` says
   `single sign-on on: ...`, or why the file was ignored). After changing only the secret file or the CA file, restart
   `paas-gate`.

| Key | Default | Meaning |
|---|---|---|
| `issuer` | required | Exactly the `issuer` of `<issuer>/.well-known/openid-configuration` (a trailing `/` is ignored). `https` only (plain `http` only on loopback, for tests). |
| `client_id` | required | |
| `client_secret` / `client_secret_file` | none | None = public client (PKCE only, `token_auth` `none`). |
| `token_auth` | `client_secret_basic` with a secret | or `client_secret_post`, `none`. |
| `name` | `single sign-on` | Button text: "Sign in with &lt;name&gt;". |
| `scopes` | `openid profile email` | String or list; `openid` is always added. Add `groups` if your IdP needs a scope for it. |
| `username_claim` | `preferred_username` | The claim that names the Linux account. Lower-cased; must match the gate's account-name rule. ADFS: `upn` or `unique_name` (with `strip_domain`). |
| `strip_domain` | `false` | `peleg@corp.local` and `CORP\peleg` become `peleg`. |
| `allowed_domains` | any | With `strip_domain`: the domain part must be one of these (so `peleg@other` cannot become `peleg`). |
| `groups_claim` + `allowed_groups` | unset | Both set: the token's groups decide (Keycloak `/a/b` paths: the full path or the last part). Unset: the Linux check of `/etc/paas/allowed-groups` (`id -nG`), as for a password. |
| `allow_root` | `false` | Whether a token naming `root` may sign in as root. |
| `ca_file` | system CAs | PEM of the internal CA, added to the system ones for the gate's calls to the IdP. |
| `redirect_uri` | from the browser's `Host` | Set it when people reach the VM by several names: `https://<host:port>/paas-gate/oidc/callback`. |
| `auth_params` | none | Extra query parameters for the authorization request, e.g. `{"prompt": "login"}`, ADFS `{"resource": "..."}`. |

## What happens

1. `GET /paas-gate/oidc/start`: new `state`, `nonce` and PKCE verifier, kept in the cookie `paas_oidc` (AES-256-GCM sealed
   with a key derived from `/etc/paas/gate.key`, 10 minutes, `HttpOnly; Secure; SameSite=Lax; Path=/paas-gate/oidc`:
   Lax because the browser comes back from the IdP's site). 302 to the IdP's authorization endpoint (from discovery,
   cached 1 hour).
2. `GET /paas-gate/oidc/callback?code&state`: the cookie is used once and cleared; `state` must match. The gate redeems
   the code at the token endpoint (with the verifier) and verifies the `id_token`: signature by the IdP's JWKS (RS256/384/512,
   PS256, ES256/384; never `none` or HMAC), `iss`, `aud` (and `azp` when several audiences), `exp`/`nbf`/`iat` with 2 minutes
   of skew, `nonce`. An unknown `kid` fetches the JWKS again, at most once a minute; the keys are kept 6 hours otherwise.
3. The claim is mapped to a Linux account, which must exist (`getent passwd`, local or AD through sssd), must not be locked
   (`/etc/paas/users/<user>.locked`) and must be allowed (groups as above).
4. Then exactly the password path: provision on first use, start `paas-ui@<user>`, wait for `/health`.
5. The browser token without a password: see below. Then the `paas_gate` cookie and the same token page as a password
   sign-in.

Audit (`paas-audit show`): `sign-in` with `method: "oidc"`, or `sign-in-failed` with `method: "oidc"` and a short reason
(state mismatch, idp: access_denied, id_token signature, not in an allowed group, no such account on the VM...). Tokens,
codes and secrets are never logged.

Limits as for passwords: 30 failed or running attempts per client address in 10 minutes and 4 at once → 429. A refusal
after the IdP said yes (no account, not allowed, locked) answers after 3.5 s, with the same text for all of them.

## The instance token

The UI instance signs its browser tokens in `dist-server/server/modules/auth/auth.middleware.js`:
`jwt.sign({ userId: user.id, username: user.username }, JWT_SECRET, { expiresIn: '7d' })` (jsonwebtoken: HS256, header
`{"alg":"HS256","typ":"JWT"}`, payload `{userId, username, iat, exp}`, the secret string used as UTF-8 text), and
`authenticateToken` / `authenticateWebSocket` accept a token when `jwt.verify` passes and `userDb.getUserById(userId)` finds an
active row. `JWT_SECRET` comes from `/etc/paas/users/<user>.env` (the unit's `EnvironmentFile`).

So the gate, after the instance answers `/health`:

1. Gets the person's row id in the instance's own `auth.db` (`DATABASE_PATH` from the user's `.env`, else the app's `.env`,
   else `~/.cloudcli/auth.db`, as the instance's `load-env.js` does) with a short `node -e` run **as that person**
   (`runuser -u <user>`, so every database file stays theirs) using the UI's own `better-sqlite3`. A person who never
   signed in with a password gets the row the instance's own first sign-in would make (random bcrypt hash: the password
   always comes from the VM). A deactivated row is refused.
2. Signs `{userId, username, iat, exp: iat + 7 days}` with HS256 and that `JWT_SECRET` (`mintInstanceToken` in `gate.js`).

No instance change is needed; the instance's auto-refresh (`X-Refreshed-Token`) works as for any token.
`tests/test_gate_oidc.js` checks the token byte for byte against the UI's own `jsonwebtoken`.

## Not covered

- Sign-out ends the gate session only, not the IdP session (no RP-initiated logout): the next "Sign in with" may go
  straight through.
- The UI's own sign-in form (shown when an instance token is refused inside the app) still asks for a password; the gate's
  page (after the 12-hour cookie, or `/paas-gate/logout`) has the SSO button.
- One provider. Back-channel logout, refresh tokens and userinfo are not used (the `id_token` claims decide).
- An AD account disabled in the directory but still in the IdP is the IdP's business; `paas-user lock` covers SSO too.

## Tests

- `node server/gate.js --self-test`: config parsing, claim mapping, groups, id_token verification (RS256/ES256 with keys made
  on the spot: wrong issuer, audience, azp, expiry, nonce, signature, `alg: none`, HMAC with the public key), the sealed
  state cookie, the token shape.
- `node tests/test_gate_oidc.js`: a mock IdP in the same process (discovery, JWKS with a key rotation, authorize, token
  endpoint checking PKCE and the client secret); the instance token against the UI's `jsonwebtoken`; the user-row script on
  a scratch `auth.db`. Needs no systemd, PAM or `/etc/paas`; set `PAAS_UI_APP` if the UI app is not in `/opt/paas/ui/app`.
