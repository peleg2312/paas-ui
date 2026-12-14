'use strict';
/**
 * The PaaS web UI's sign-in gate (GATE-SPEC.md): the only listener on the network (HTTPS :3001, runs as root).
 * It checks a VM account's password with su, makes sure that user's own UI instance runs (paas-ui@<user>, 127.0.0.1
 * only) and forwards the browser to it. Routing comes only from the signed paas_gate cookie.
 * Node standard library plus the UI's own node-pty; nothing is fetched from the internet.
 */
const fs = require('fs');
// the product name on the sign-in page: ui/branding.json, copied beside the gate by install-gate.sh
let BRAND = 'PaaS web UI';
try { BRAND = JSON.parse(fs.readFileSync(require('path').join(__dirname, 'branding.json'), 'utf8')).name || BRAND; } catch { /* default */ }
const http = require('http');
const https = require('https');
const net = require('net');
const crypto = require('crypto');
const zlib = require('zlib');
const { execFile } = require('child_process');

const ETC = '/etc/paas';
const APP = '/opt/paas/ui/app';

// ---- pure helpers (tested by --self-test, which runs before anything under /etc/paas is read) -------------------

/** Users to stop: seen before, silent for more than idleMs, no open WebSocket, no claude process (running: a Set). 0 = never. */
function idleUsers(now, lastSeen, sockets, running, idleMs) {
  if (!idleMs) return [];
  return [...lastSeen].filter(([u, t]) => now - t > idleMs && !(sockets.get(u) > 0) && !running.has(u)).map(([u]) => u);
}

/** /etc/paas/allowed-groups: one group per line, # comments; paas-users when nothing is listed. */
function parseGroups(text) {
  const list = String(text || '').split('\n').map((l) => l.replace(/#.*/, '').trim().toLowerCase()).filter(Boolean);
  return list.length ? list : ['paas-users'];
}

/** The encoding to send for an Accept-Encoding header: br, then gzip, else null (q=0 refuses one). */
function pickEncoding(accept) {
  const offered = new Map();
  for (const part of String(accept || '').toLowerCase().split(',')) {
    const [name, ...params] = part.trim().split(';');
    if (!name) continue;
    const q = params.map((x) => /^\s*q=([\d.]+)/.exec(x)).find(Boolean);
    offered.set(name.trim(), q ? Number(q[1]) : 1);
  }
  const ok = (n) => (offered.has(n) ? offered.get(n) > 0 : (offered.get('*') || 0) > 0);
  return ok('br') ? 'br' : ok('gzip') ? 'gzip' : null;
}

/** Worth compressing on the way through: text, JS, JSON, SVG; never a stream of events (it must flow as written). */
const compressible = (type) => /^(text\/(?!event-stream)|application\/(javascript|json|xml|manifest\+json|x-ndjson)|image\/svg\+xml)/i.test(String(type || ''));

/** The UI's own built files, served by the gate from disk already compressed (install-ui.sh makes the .br and .gz). */
const STATIC_TYPES = { '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json', '.html': 'text/html; charset=utf-8' };
function staticFile(urlPath) {
  const m = /^\/assets\/([A-Za-z0-9._-]+)$/.exec(urlPath);
  if (!m || m[1].startsWith('.')) return null;
  const ext = /\.[a-z]+$/.exec(m[1]);
  return ext && STATIC_TYPES[ext[0]] ? { file: `/assets/${m[1]}`, type: STATIC_TYPES[ext[0]] } : null;
}

// ---- single sign-on (OIDC, docs/OIDC.md): helpers with no /etc/paas access ------------------------------------

const ACCOUNT_RE = /^[a-z0-9_][a-z0-9_.-]{0,63}$/; // the same rule as a typed username (USER_RE below)
const b64u = (buf) => Buffer.from(buf).toString('base64url');
const oidcError = (code, msg) => Object.assign(new Error(msg || code), { code });

/** /etc/paas/oidc.json -> a checked config (throws on a mistake: the gate then keeps SSO off and logs why). */
function parseOidcConfig(obj, readFile = (f) => require('fs').readFileSync(f, 'utf8')) {
  if (!obj || typeof obj !== 'object') throw new Error('not a JSON object');
  const str = (k, def) => (obj[k] === undefined || obj[k] === null || obj[k] === '' ? def : String(obj[k]));
  const issuer = str('issuer', '').replace(/\/+$/, '');
  if (!/^https?:\/\/[^\s/]+/.test(issuer)) throw new Error('issuer must be an https:// URL');
  const clientId = str('client_id', '');
  if (!clientId) throw new Error('client_id is required');
  let secret = str('client_secret', '');
  if (!secret && obj.client_secret_file) secret = readFile(String(obj.client_secret_file)).trim();
  const list = (v) => (Array.isArray(v) ? v : String(v || '').split(/[\s,]+/)).map((x) => String(x).trim()).filter(Boolean);
  const scopes = list(obj.scopes || 'openid profile email');
  if (!scopes.includes('openid')) scopes.unshift('openid');
  const auth = str('token_auth', secret ? 'client_secret_basic' : 'none');
  if (!['client_secret_basic', 'client_secret_post', 'none'].includes(auth)) throw new Error('token_auth must be client_secret_basic, client_secret_post or none');
  if (auth !== 'none' && !secret) throw new Error('client_secret or client_secret_file is required for token_auth ' + auth);
  const redirectUri = str('redirect_uri', '');
  if (redirectUri && !/^https:\/\/[^\s/]+\/paas-gate\/oidc\/callback$/.test(redirectUri)) throw new Error('redirect_uri must be https://<host:port>/paas-gate/oidc/callback');
  const params = obj.auth_params && typeof obj.auth_params === 'object' ? obj.auth_params : {};
  return {
    name: str('name', 'single sign-on').slice(0, 60),
    issuer, clientId, secret, auth, scopes, redirectUri,
    usernameClaim: str('username_claim', 'preferred_username'),
    stripDomain: obj.strip_domain === true,
    allowedDomains: list(obj.allowed_domains).map((d) => d.toLowerCase()),
    groupsClaim: str('groups_claim', ''),
    allowedGroups: list(obj.allowed_groups).map((g) => g.toLowerCase().replace(/^\//, '')),
    allowRoot: obj.allow_root === true,
    caFile: str('ca_file', ''),
    authParams: Object.fromEntries(Object.entries(params).filter(([k]) => !/^(client_id|redirect_uri|response_type|scope|state|nonce|code_challenge(_method)?)$/.test(k)).map(([k, v]) => [k, String(v)])),
  };
}

/** The Linux account an id_token names: the configured claim, lower-cased, optionally without @domain / DOMAIN\. */
function mapAccount(claims, cfg) {
  let v = claims[cfg.usernameClaim];
  if (typeof v !== 'string' || !v) return { error: `no ${cfg.usernameClaim} claim` };
  v = v.trim().toLowerCase();
  if (cfg.stripDomain) {
    let domain = '';
    const at = /^([^@]+)@([^@]+)$/.exec(v);
    const bs = /^([^\\]+)\\([^\\]+)$/.exec(v);
    if (at) [, v, domain] = at; else if (bs) [, domain, v] = bs;
    if (cfg.allowedDomains.length && !cfg.allowedDomains.includes(domain)) return { error: `domain ${domain || '(none)'} not allowed` };
  }
  if (!ACCOUNT_RE.test(v)) return { error: 'claim is not a valid account name' };
  if (v === 'root' && !cfg.allowRoot) return { error: 'root by SSO not allowed' };
  return { user: v };
}

/** true / false from the token's groups claim, or null when the config leaves the decision to the Linux groups. */
function groupsAllowed(claims, cfg) {
  if (!cfg.groupsClaim || !cfg.allowedGroups.length) return null;
  const raw = claims[cfg.groupsClaim];
  const have = (Array.isArray(raw) ? raw : typeof raw === 'string' ? [raw] : []).map((g) => String(g).toLowerCase().replace(/^\//, ''));
  // Keycloak full paths (/org/team): the last part counts too
  return have.some((g) => cfg.allowedGroups.includes(g) || cfg.allowedGroups.includes(g.split('/').pop()));
}

const JWT_ALGS = {
  RS256: ['sha256', 'RSA'], RS384: ['sha384', 'RSA'], RS512: ['sha512', 'RSA'], PS256: ['sha256', 'PSS'],
  ES256: ['sha256', 'EC', 'P-256'], ES384: ['sha384', 'EC', 'P-384'],
};
/** Checks an id_token against the IdP's keys (JWK list); returns its claims or throws (code 'unknown-kid': fetch keys again). */
function verifyIdToken(token, jwks, { issuer, audience, nonce, now = Date.now() / 1000, skew = 120 }) {
  const crypto = require('crypto');
  const parts = String(token || '').split('.');
  if (parts.length !== 3) throw oidcError('malformed', 'id_token is not a JWT');
  let header;
  let claims;
  try {
    header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
  } catch { throw oidcError('malformed', 'id_token is not a JWT'); }
  const alg = JWT_ALGS[header.alg];
  if (!alg) throw oidcError('alg', `id_token algorithm ${String(header.alg)} not accepted`);
  const fit = (k) => k && k.kty === (alg[1] === 'EC' ? 'EC' : 'RSA') && (!k.use || k.use === 'sig') && (!k.alg || k.alg === header.alg)
    && (alg[1] !== 'EC' || k.crv === alg[2]);
  const keys = (Array.isArray(jwks) ? jwks : []).filter(fit);
  const jwk = header.kid !== undefined ? keys.find((k) => k.kid === header.kid) : keys.length === 1 ? keys[0] : null;
  if (!jwk) throw oidcError('unknown-kid', 'no IdP key for this id_token');
  let ok = false;
  try {
    const key = crypto.createPublicKey({ key: jwk, format: 'jwk' });
    const data = Buffer.from(`${parts[0]}.${parts[1]}`);
    const sig = Buffer.from(parts[2], 'base64url');
    ok = alg[1] === 'EC' ? crypto.verify(alg[0], data, { key, dsaEncoding: 'ieee-p1363' }, sig)
      : alg[1] === 'PSS' ? crypto.verify(alg[0], data, { key, padding: crypto.constants.RSA_PKCS1_PSS_PADDING, saltLength: crypto.constants.RSA_PSS_SALTLEN_DIGEST }, sig)
        : crypto.verify(alg[0], data, key, sig);
  } catch { ok = false; }
  if (!ok) throw oidcError('signature', 'id_token signature does not verify');
  if (claims.iss !== issuer) throw oidcError('iss', 'id_token from another issuer');
  const aud = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (!aud.includes(audience)) throw oidcError('aud', 'id_token is for another client');
  if (aud.length > 1 && claims.azp !== audience) throw oidcError('aud', 'id_token azp is another client');
  if (typeof claims.exp !== 'number' || claims.exp + skew < now) throw oidcError('exp', 'id_token expired');
  if (typeof claims.nbf === 'number' && claims.nbf - skew > now) throw oidcError('exp', 'id_token not valid yet');
  if (typeof claims.iat === 'number' && claims.iat - skew > now) throw oidcError('exp', 'id_token issued in the future');
  if (typeof claims.nonce !== 'string' || typeof nonce !== 'string' || claims.nonce.length !== nonce.length
    || !crypto.timingSafeEqual(Buffer.from(claims.nonce), Buffer.from(nonce))) throw oidcError('nonce', 'id_token nonce does not match');
  return claims;
}

/** PKCE (S256), state and nonce for one sign-in. */
function oidcTransaction() {
  const crypto = require('crypto');
  const verifier = b64u(crypto.randomBytes(32));
  return { state: b64u(crypto.randomBytes(24)), nonce: b64u(crypto.randomBytes(24)), verifier,
    challenge: b64u(crypto.createHash('sha256').update(verifier).digest()) };
}

/** The short-lived paas_oidc cookie value: AES-256-GCM sealed (secret and tamper-proof), with its own expiry. */
function sealState(key, obj, ttlS = 600, now = Date.now()) {
  const crypto = require('crypto');
  const k = crypto.createHmac('sha256', key).update('paas-oidc-state').digest();
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', k, iv);
  const body = Buffer.concat([c.update(JSON.stringify({ ...obj, x: Math.floor(now / 1000) + ttlS }), 'utf8'), c.final()]);
  return `${b64u(iv)}.${b64u(body)}.${b64u(c.getAuthTag())}`;
}
function openState(key, value, now = Date.now()) {
  const crypto = require('crypto');
  const m = /^([\w-]{16})\.([\w-]{1,2048})\.([\w-]{22})$/.exec(String(value || ''));
  if (!m) return null;
  try {
    const k = crypto.createHmac('sha256', key).update('paas-oidc-state').digest();
    const d = crypto.createDecipheriv('aes-256-gcm', k, Buffer.from(m[1], 'base64url'));
    d.setAuthTag(Buffer.from(m[3], 'base64url'));
    const o = JSON.parse(Buffer.concat([d.update(Buffer.from(m[2], 'base64url')), d.final()]).toString('utf8'));
    return o && typeof o.x === 'number' && o.x >= now / 1000 ? o : null;
  } catch { return null; }
}

/** The browser token of a UI instance, minted like its own auth.middleware.js generateToken():
 * jwt.sign({ userId, username }, JWT_SECRET, { expiresIn: '7d' }) = HS256, header {alg,typ}, payload {userId,username,iat,exp},
 * the secret used as a UTF-8 string (the hex text itself, not decoded). */
function mintInstanceToken(secret, userId, username, iat = Math.floor(Date.now() / 1000)) {
  const head = b64u(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64u(JSON.stringify({ userId, username, iat, exp: iat + 7 * 24 * 3600 }));
  const sig = require('crypto').createHmac('sha256', Buffer.from(String(secret), 'utf8')).update(`${head}.${body}`).digest('base64url');
  return `${head}.${body}.${sig}`;
}

/** Run as the person (runuser) by the gate: the id of their row in the instance's own database (auth.db), creating the row
 * exactly like the instance's first password sign-in does (random bcrypt hash: the password always comes from the VM).
 * argv: <app dir> <username>; env DATABASE_PATH. Prints the id; exit 3 = the row exists but is deactivated. */
const USER_ROW_SCRIPT = `'use strict';
const [app, name] = process.argv.slice(1);
const crypto = require('crypto');
const Database = require(app + '/node_modules/better-sqlite3');
const db = new Database(process.env.DATABASE_PATH, { fileMustExist: true, timeout: 10000 });
const find = () => db.prepare('SELECT id, is_active FROM users WHERE username = ?').get(name);
let row = find();
if (!row) {
  let hash;
  try { hash = require(app + '/node_modules/bcrypt').hashSync(crypto.randomUUID() + crypto.randomUUID(), 12); }
  catch { hash = '!sso-' + crypto.randomBytes(32).toString('hex'); }
  try { db.prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)').run(name, hash); }
  catch (e) { if (!/UNIQUE/.test(String(e.code) + e.message)) throw e; }
  row = find();
}
db.close();
if (!row) process.exit(2);
if (!row.is_active) process.exit(3);
process.stdout.write(String(row.id));
`;

/** GET/POST to the IdP (internal network): https with the site CA, plain http only on loopback (tests). No redirects. */
function idpRequest(url, { method = 'GET', headers = {}, body, ca, timeout = 15000, max = 1 << 20 } = {}) {
  return new Promise((resolve, reject) => {
    let u;
    try { u = new URL(url); } catch { return reject(oidcError('url', 'bad IdP URL')); }
    const loop = /^(127\.\d+\.\d+\.\d+|localhost|\[::1\])$/.test(u.hostname);
    if (u.protocol !== 'https:' && !(u.protocol === 'http:' && loop)) return reject(oidcError('url', 'IdP URL must be https'));
    const mod = u.protocol === 'https:' ? require('https') : require('http');
    const req = mod.request(u, { method, headers: { accept: 'application/json', ...headers }, timeout, ...(ca ? { ca } : {}) }, (res) => {
      const chunks = [];
      let size = 0;
      res.on('data', (c) => { size += c.length; if (size > max) req.destroy(oidcError('size', 'IdP answer too large')); else chunks.push(c); });
      res.on('end', () => {
        let json = null;
        try { json = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { /* not JSON */ }
        resolve({ status: res.statusCode, json });
      });
    });
    req.on('timeout', () => req.destroy(oidcError('timeout', 'IdP did not answer in time')));
    req.on('error', (e) => reject(e.code && /^[a-z-]+$/.test(e.code) ? e : oidcError('network', `IdP not reachable (${e.code || e.message})`)));
    req.end(body);
  });
}

/** An OIDC client for one config: discovery (cached 1 h), JWKS (refetched on an unknown kid, at most every 60 s). */
function oidcClient(cfg, ca) {
  let disco = null;
  let discoAt = 0;
  let jwks = null;
  let jwksAt = 0;
  let forcedAt = 0; // last refetch for an unknown kid
  async function discovery() {
    if (disco && Date.now() - discoAt < 3600000) return disco;
    const r = await idpRequest(`${cfg.issuer}/.well-known/openid-configuration`, { ca });
    const d = r.json;
    if (r.status !== 200 || !d) throw oidcError('discovery', `discovery answered ${r.status}`);
    if (String(d.issuer || '').replace(/\/+$/, '') !== cfg.issuer) throw oidcError('discovery', 'discovery issuer differs from the configured issuer');
    for (const k of ['authorization_endpoint', 'token_endpoint', 'jwks_uri']) if (typeof d[k] !== 'string') throw oidcError('discovery', `discovery has no ${k}`);
    disco = d;
    discoAt = Date.now();
    return d;
  }
  async function keys(force) {
    if (jwks && !force && Date.now() - jwksAt < 6 * 3600000) return jwks; // a key the IdP withdrew stops working within 6 h
    if (jwks && force && Date.now() - forcedAt < 60000) return jwks; // rate limit: unknown kids cannot make us hammer the IdP
    if (force) forcedAt = Date.now();
    const r = await idpRequest((await discovery()).jwks_uri, { ca });
    if (r.status !== 200 || !r.json || !Array.isArray(r.json.keys)) throw oidcError('jwks', `JWKS answered ${r.status}`);
    jwks = r.json.keys;
    jwksAt = Date.now();
    return jwks;
  }
  return {
    discovery,
    /** The IdP URL to send the browser to. */
    async authUrl(t, redirectUri) {
      const u = new URL((await discovery()).authorization_endpoint);
      const q = { ...cfg.authParams, response_type: 'code', client_id: cfg.clientId, redirect_uri: redirectUri, scope: cfg.scopes.join(' '),
        state: t.state, nonce: t.nonce, code_challenge: t.challenge, code_challenge_method: 'S256' };
      for (const [k, v] of Object.entries(q)) u.searchParams.set(k, v);
      return u.toString();
    },
    /** code -> verified id_token claims. */
    async finish(code, t, redirectUri) {
      const d = await discovery();
      const form = new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: redirectUri, code_verifier: t.verifier });
      const headers = { 'content-type': 'application/x-www-form-urlencoded' };
      if (cfg.auth === 'client_secret_basic') {
        headers.authorization = `Basic ${Buffer.from(`${encodeURIComponent(cfg.clientId)}:${encodeURIComponent(cfg.secret)}`).toString('base64')}`;
      } else {
        form.set('client_id', cfg.clientId);
        if (cfg.auth === 'client_secret_post') form.set('client_secret', cfg.secret);
      }
      const body = form.toString();
      headers['content-length'] = Buffer.byteLength(body);
      const r = await idpRequest(d.token_endpoint, { method: 'POST', headers, body, ca });
      if (r.status !== 200 || !r.json || typeof r.json.id_token !== 'string') {
        throw oidcError('token', `token endpoint answered ${r.status}${r.json && typeof r.json.error === 'string' ? ` ${r.json.error.slice(0, 40)}` : ''}`);
      }
      const opts = { issuer: d.issuer, audience: cfg.clientId, nonce: t.nonce };
      try { return verifyIdToken(r.json.id_token, await keys(false), opts); } catch (e) {
        if (e.code !== 'unknown-kid') throw e;
        return verifyIdToken(r.json.id_token, await keys(true), opts); // the IdP rotated its keys
      }
    },
  };
}

if (process.argv.includes('--self-test')) {
  const assert = require('assert');
  const M = 60000;
  const seen = new Map([['idle', 0], ['ws', 0], ['claude', 0], ['young', 100 * M]]);
  const socks = new Map([['ws', 2], ['gone', 0]]);
  const claude = new Set(['claude']);
  assert.deepStrictEqual(idleUsers(120 * M + 1, seen, socks, claude, 120 * M), ['idle']);
  assert.deepStrictEqual(idleUsers(130 * M, new Map([['young', 100 * M]]), socks, claude, 120 * M), []);
  assert.deepStrictEqual(idleUsers(1e12, seen, socks, claude, 0), []);
  assert.deepStrictEqual(idleUsers(1e12, new Map([['gone', 0]]), socks, new Set(), 1), ['gone']);
  assert.deepStrictEqual(parseGroups(undefined), ['paas-users']);
  assert.deepStrictEqual(parseGroups('# nothing\n\n  \n'), ['paas-users']);
  assert.deepStrictEqual(parseGroups('paas-users\n# AD\nDomain-Admins  # all\n  eng@corp \n'), ['paas-users', 'domain-admins', 'eng@corp']);
  assert.strictEqual(pickEncoding('gzip, deflate, br, zstd'), 'br');
  assert.strictEqual(pickEncoding('gzip;q=1.0, br;q=0'), 'gzip');
  assert.strictEqual(pickEncoding('identity'), null);
  assert.strictEqual(pickEncoding(undefined), null);
  assert.strictEqual(pickEncoding('*'), 'br');
  assert.ok(compressible('application/json; charset=utf-8') && compressible('text/javascript') && compressible('image/svg+xml'));
  assert.ok(!compressible('text/event-stream') && !compressible('image/png') && !compressible('application/octet-stream') && !compressible(undefined));
  assert.deepStrictEqual(staticFile('/assets/index-DNCqWvmw.js'), { file: '/assets/index-DNCqWvmw.js', type: 'text/javascript; charset=utf-8' });
  assert.strictEqual(staticFile('/assets/../gate.key'), null);
  assert.strictEqual(staticFile('/assets/a.woff2'), null);
  assert.strictEqual(staticFile('/api/assets/x.js'), null);
  // ---- OIDC helpers
  const cfg = parseOidcConfig({ issuer: 'https://kc.corp/realms/paas/', client_id: 'paas-ui', client_secret: 's', strip_domain: true,
    allowed_domains: ['corp.example'], groups_claim: 'groups', allowed_groups: ['/paas-users'] });
  assert.strictEqual(cfg.issuer, 'https://kc.corp/realms/paas');
  assert.deepStrictEqual(cfg.scopes, ['openid', 'profile', 'email']);
  assert.strictEqual(cfg.auth, 'client_secret_basic');
  assert.strictEqual(parseOidcConfig({ issuer: 'https://x', client_id: 'c', client_secret_file: '/f', scopes: 'profile' }, () => 'fromfile\n').secret, 'fromfile');
  assert.deepStrictEqual(parseOidcConfig({ issuer: 'https://x', client_id: 'c', scopes: ['profile'] }).scopes, ['openid', 'profile']);
  assert.strictEqual(parseOidcConfig({ issuer: 'https://x', client_id: 'c' }).auth, 'none'); // public client + PKCE
  assert.throws(() => parseOidcConfig({ issuer: 'kc.corp', client_id: 'c' }));
  assert.throws(() => parseOidcConfig({ issuer: 'https://x' }));
  assert.throws(() => parseOidcConfig({ issuer: 'https://x', client_id: 'c', token_auth: 'client_secret_post' }));
  assert.throws(() => parseOidcConfig({ issuer: 'https://x', client_id: 'c', redirect_uri: 'https://evil/cb' }));
  assert.deepStrictEqual(mapAccount({ preferred_username: 'Peleg@CORP.example' }, cfg), { user: 'peleg' });
  assert.deepStrictEqual(mapAccount({ preferred_username: 'CORP.EXAMPLE\\Dana' }, cfg), { user: 'dana' });
  assert.ok(mapAccount({ preferred_username: 'eve@other.example' }, cfg).error);
  assert.ok(mapAccount({ preferred_username: 'eve' }, cfg).error); // no domain while domains are required
  assert.ok(mapAccount({}, cfg).error);
  assert.ok(mapAccount({ preferred_username: '../etc@corp.example' }, cfg).error);
  const plain = parseOidcConfig({ issuer: 'https://x', client_id: 'c', username_claim: 'upn' });
  assert.deepStrictEqual(mapAccount({ upn: '897123' }, plain), { user: '897123' });
  assert.ok(mapAccount({ upn: 'a@b' }, plain).error); // not stripped: '@' is not a valid account name
  assert.ok(mapAccount({ upn: 'root' }, plain).error);
  assert.deepStrictEqual(mapAccount({ upn: 'root' }, { ...plain, allowRoot: true }), { user: 'root' });
  assert.strictEqual(groupsAllowed({ groups: ['/paas-users'] }, cfg), true);
  assert.strictEqual(groupsAllowed({ groups: ['/org/PAAS-USERS'] }, cfg), true);
  assert.strictEqual(groupsAllowed({ groups: 'paas-users' }, cfg), true);
  assert.strictEqual(groupsAllowed({ groups: ['other'] }, cfg), false);
  assert.strictEqual(groupsAllowed({}, cfg), false);
  assert.strictEqual(groupsAllowed({ groups: ['x'] }, plain), null);
  // id_token verification with locally made keys
  const nodeCrypto = require('crypto');
  const now = 1.8e9;
  const mk = (alg, opts) => {
    const { privateKey, publicKey } = nodeCrypto.generateKeyPairSync(alg === 'ES256' ? 'ec' : 'rsa', alg === 'ES256' ? { namedCurve: 'P-256' } : { modulusLength: 2048 });
    return { alg, privateKey, jwk: { ...publicKey.export({ format: 'jwk' }), kid: `k-${alg}`, use: 'sig', ...opts } };
  };
  const rs = mk('RS256');
  const es = mk('ES256');
  const signJwt = (k, claims, header = {}) => {
    const h = b64u(JSON.stringify({ alg: k.alg, kid: k.jwk.kid, ...header }));
    const p = b64u(JSON.stringify(claims));
    const sig = nodeCrypto.sign('sha256', Buffer.from(`${h}.${p}`), k.alg === 'ES256' ? { key: k.privateKey, dsaEncoding: 'ieee-p1363' } : k.privateKey);
    return `${h}.${p}.${b64u(sig)}`;
  };
  const good = { iss: 'https://kc', aud: 'paas-ui', exp: now + 300, iat: now, nonce: 'n1', preferred_username: 'peleg' };
  const opt = { issuer: 'https://kc', audience: 'paas-ui', nonce: 'n1', now };
  const jwks = [rs.jwk, es.jwk];
  assert.strictEqual(verifyIdToken(signJwt(rs, good), jwks, opt).preferred_username, 'peleg');
  assert.strictEqual(verifyIdToken(signJwt(es, good), jwks, opt).preferred_username, 'peleg');
  assert.strictEqual(verifyIdToken(signJwt(rs, { ...good, aud: ['paas-ui', 'x'], azp: 'paas-ui' }), jwks, opt).nonce, 'n1');
  const code = (fn) => { try { fn(); return 'ok'; } catch (e) { return e.code; } };
  assert.strictEqual(code(() => verifyIdToken(signJwt(rs, good), [es.jwk], opt)), 'unknown-kid');
  assert.strictEqual(code(() => verifyIdToken(signJwt(rs, good, { kid: 'k-ES256' }), jwks, opt)), 'unknown-kid'); // RSA token, EC key
  assert.strictEqual(code(() => verifyIdToken(signJwt(rs, { ...good, iss: 'https://evil' }), jwks, opt)), 'iss');
  assert.strictEqual(code(() => verifyIdToken(signJwt(rs, { ...good, aud: 'other' }), jwks, opt)), 'aud');
  assert.strictEqual(code(() => verifyIdToken(signJwt(rs, { ...good, aud: ['paas-ui', 'x'] }), jwks, opt)), 'aud');
  assert.strictEqual(code(() => verifyIdToken(signJwt(rs, { ...good, exp: now - 300 }), jwks, opt)), 'exp');
  assert.strictEqual(code(() => verifyIdToken(signJwt(rs, { ...good, nonce: 'n2' }), jwks, opt)), 'nonce');
  assert.strictEqual(code(() => verifyIdToken(signJwt(rs, { ...good, nonce: undefined }), jwks, opt)), 'nonce');
  const t = signJwt(rs, good).split('.');
  assert.strictEqual(code(() => verifyIdToken(`${t[0]}.${b64u(JSON.stringify({ ...good, preferred_username: 'root' }))}.${t[2]}`, jwks, opt)), 'signature');
  assert.strictEqual(code(() => verifyIdToken(`${b64u('{"alg":"none"}')}.${t[1]}.`, jwks, opt)), 'alg');
  const hs = `${b64u('{"alg":"HS256","kid":"k-RS256"}')}.${t[1]}`;
  assert.strictEqual(code(() => verifyIdToken(`${hs}.${nodeCrypto.createHmac('sha256', 'x').update(hs).digest('base64url')}`, jwks, opt)), 'alg');
  assert.strictEqual(code(() => verifyIdToken('a.b', jwks, opt)), 'malformed');
  // the transaction cookie
  const key = nodeCrypto.randomBytes(32);
  const tx = oidcTransaction();
  assert.strictEqual(tx.challenge, b64u(nodeCrypto.createHash('sha256').update(tx.verifier).digest()));
  const sealed = sealState(key, tx, 600, 1000e3);
  assert.deepStrictEqual({ ...openState(key, sealed, 1000e3), x: undefined }, { ...tx, x: undefined });
  assert.strictEqual(openState(key, sealed, 1601e3), null); // expired
  assert.strictEqual(openState(nodeCrypto.randomBytes(32), sealed, 1000e3), null);
  const sp = sealed.split('.');
  sp[1] = (sp[1][0] === 'A' ? 'B' : 'A') + sp[1].slice(1); // one changed byte of the sealed body
  assert.strictEqual(openState(key, sp.join('.'), 1000e3), null);
  assert.strictEqual(openState(key, 'junk'), null);
  // the instance token: the shape jsonwebtoken makes (checked byte for byte against the UI's jsonwebtoken in tests/test_gate_oidc.js)
  const tok = mintInstanceToken('ab12', 1, 'peleg', 1700000000);
  const [th, tp, ts] = tok.split('.');
  assert.deepStrictEqual(JSON.parse(Buffer.from(th, 'base64url')), { alg: 'HS256', typ: 'JWT' });
  assert.deepStrictEqual(JSON.parse(Buffer.from(tp, 'base64url')), { userId: 1, username: 'peleg', iat: 1700000000, exp: 1700604800 });
  assert.strictEqual(ts, nodeCrypto.createHmac('sha256', 'ab12').update(`${th}.${tp}`).digest('base64url'));
  console.log('gate self-test ok');
  process.exit(0);
}

// tests/test_gate_oidc.js loads the helpers without starting the gate
module.exports = { parseOidcConfig, mapAccount, groupsAllowed, verifyIdToken, oidcTransaction, sealState, openState,
  mintInstanceToken, USER_ROW_SCRIPT, oidcClient, idpRequest };
if (require.main !== module) return; // eslint-disable-line no-useless-return

const pty = require(`${APP}/node_modules/node-pty`);
const PORT = Number(process.env.GATE_PORT || 3001);
const KEY = fs.readFileSync(`${ETC}/gate.key`);
const IDLE_MS = Math.max(0, Number(process.env.GATE_IDLE_MINUTES || 60) || 0) * 60000; // 0 = instances are never stopped for idleness
const COOKIE = 'paas_gate';
const SESSION_S = 12 * 3600;
const USER_RE = /^[a-z0-9_][a-z0-9_.-]{0,63}$/; // AD names (a digit may come first: 897xxx); lower-cased before the check
const WINDOW_MS = 10 * 60 * 1000;
const MAX_FAILURES = 5;
const MAX_IP_FAILURES = 30; // all names from one address (NAT users share it, so generous)
const MAX_IP_BUSY = 4; // password checks running at once per address
const FAIL_MS = 3500; // every failed sign-in answers after at least this long: unknown user looks like a wrong password
const BAD = 'Wrong username or password';
const lockedUser = (min) => `Too many wrong passwords for this username from this computer. Try again in ${min} minute${min === 1 ? '' : 's'}.`;
const lockedIp = (min) => `Too many sign-in attempts from this computer or network. Wait ${min} minute${min === 1 ? '' : 's'} and try again.`;
const minutesLeft = (list) => Math.max(1, Math.ceil(((list[0] || Date.now()) + WINDOW_MS - Date.now()) / 60000));
const LOGO = (() => { try { return fs.readFileSync(`${APP}/dist/logo.svg`, 'utf8'); } catch { return ''; } })();

const log = (msg) => console.log(`${new Date().toISOString()} ${msg}`);
/** One entry in the audit log (journal tag paas-audit, read with paas-audit show); the gate is root, so its "user" counts. */
function audit(event, fields) {
  execFile('logger', ['-t', 'paas-audit', '-p', 'authpriv.info', '--', JSON.stringify({ event, ...fields })], { timeout: 5000 }, () => { /* best effort */ });
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const run = (cmd, args, timeout = 10000) => new Promise((resolve) =>
  execFile(cmd, args, { timeout }, (err, stdout) => resolve(err ? null : String(stdout))));
const clientIp = (req) => String(req.socket.remoteAddress || '').replace(/^::ffff:/, '');

// ---- who may sign in -------------------------------------------------------------------------------------------

const failures = new Map(); // "user|ip" and "ip" -> times of failed (or still running) attempts
function recent(key) {
  const now = Date.now();
  const list = (failures.get(key) || []).filter((t) => now - t < WINDOW_MS);
  failures.set(key, list);
  return list;
}
const busy = new Map(); // ip -> password checks running
setInterval(() => { for (const k of failures.keys()) if (!recent(k).length) failures.delete(k); }, WINDOW_MS).unref();

let groupsCache = { t: 0, list: ['paas-users'] }; // /etc/paas/allowed-groups, read at most every 60 s
function allowedGroups() {
  if (Date.now() - groupsCache.t >= 60000) {
    let text = '';
    try { text = fs.readFileSync(`${ETC}/allowed-groups`, 'utf8'); } catch { /* missing: the default */ }
    groupsCache = { t: Date.now(), list: parseGroups(text) };
  }
  return groupsCache.list;
}

/** root, or a member of any allowed group (local or AD through sssd: `id` sees both). */
async function allowed(user) {
  if (user === 'root') return true;
  const out = await run('id', ['-nG', '--', user]);
  if (!out) return false;
  const have = out.trim().toLowerCase().split(/\s+/);
  const want = allowedGroups();
  if (want.some((g) => have.includes(g))) return true;
  // a group name with spaces ("Platform Team") cannot match the space-separated names above: compare group ids instead
  const ids = ((await run('id', ['-G', '--', user])) || '').trim().split(/\s+/);
  for (const g of want.filter((x) => /\s/.test(x))) {
    const gid = ((await run('getent', ['group', g])) || '').split(':')[2];
    if (gid && ids.includes(gid.trim())) return true;
  }
  return false;
}

/** The same check as the UI's system-auth.ts: su asks for the password in a pty (as root, drop to nobody first). */
function checkPassword(user, password) {
  if (/[\r\n]/.test(password) || password.length > 512) return Promise.resolve(false);
  return new Promise((resolve) => {
    let proc;
    try {
      proc = pty.spawn('runuser', ['-u', 'nobody', '--', 'su', user, '-c', 'exit 0'], {
        name: 'dumb', cols: 80, rows: 24, env: { PATH: '/usr/sbin:/usr/bin:/sbin:/bin', LANG: 'C', LC_ALL: 'C' },
      });
    } catch (e) { log(`password check cannot start su in a pty: ${e.message}`); return resolve(false); }
    let sent = false;
    let done = false;
    let seen = '';
    const finish = (ok) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      try { process.kill(-proc.pid, 'SIGKILL'); } catch { /* already gone */ } // runuser and su too, not only the leader
      resolve(ok);
    };
    const timer = setTimeout(() => finish('timeout'), 15000); // slow, not wrong: the caller does not count it
    proc.onData((data) => {
      if (!sent) seen += data;
      if (!sent && /password/i.test(data)) {
        sent = true;
        proc.write(`${password}\r`);
      }
    });
    proc.onExit(({ exitCode }) => {
      if (!sent) log(`password check: su printed no password prompt for ${user} (exit ${exitCode}; output: ${seen.slice(0, 200).replace(/\s+/g, ' ')})`);
      finish(sent && exitCode === 0);
    });
  });
}

// ---- per-user instances ----------------------------------------------------------------------------------------

const envPath = (user) => `${ETC}/users/${user}.env`;

/** The instance's port, or null when the user has no instance file (never signed in, or removed). */
const ports = new Map(); // user -> { p, t }: the file is read at most every 5 s per user
function instancePort(user) {
  const c = ports.get(user);
  if (c && Date.now() - c.t < 5000) return c.p;
  let p = null;
  try {
    const m = /^SERVER_PORT=(\d+)$/m.exec(fs.readFileSync(envPath(user), 'utf8'));
    p = m ? Number(m[1]) : null;
  } catch { /* no file */ }
  ports.set(user, { p, t: Date.now() });
  return p;
}

/** root: 41000; everyone else: one above the highest port in use, so a port is never reused while its file exists. */
/** The instance file is written by one program only, paas-user (`paas-user env <name>`: next free port, secret, PATH),
 * so the gate and the Users page can never hand two people the same port. Without paas-user (a VM where only the gate
 * was installed) the gate writes the same file itself. */
async function createEnv(user) {
  ports.clear(); // read the files fresh: the port is picked from what is on disk now
  if (instancePort(user)) return;
  if (fs.existsSync('/opt/paas/bin/paas-user')) {
    const out = await run('/opt/paas/bin/paas-user', ['env', user], 20000);
    ports.delete(user);
    if (out !== null) { log(`created ${envPath(user)} (paas-user env)`); return; }
    log(`paas-user env ${user} failed; writing the instance file here`);
  }
  let port = 41000;
  if (user !== 'root') {
    for (const f of fs.readdirSync(`${ETC}/users`)) {
      if (f.endsWith('.env')) port = Math.max(port, instancePort(f.slice(0, -4)) || 0);
    }
    port += 1;
  }
  const claude = ['/usr/local/bin/claude', '/usr/bin/claude'].find((p) => fs.existsSync(p)) || '/usr/local/bin/claude';
  const env = `SERVER_PORT=${port}\nJWT_SECRET=${crypto.randomBytes(32).toString('hex')}\nPAAS_LOGIN_USERS=${user}\n`
    + `CLAUDE_CLI_PATH=${claude}\nPATH=/opt/paas/ui/node/bin:/usr/local/bin:/usr/bin:/bin:/usr/local/sbin:/usr/sbin:/sbin\n`;
  try {
    fs.writeFileSync(envPath(user), env, { flag: 'wx', mode: 0o600 });
    log(`created ${envPath(user)} (port ${port})`);
  } catch (e) {
    if (e.code !== 'EEXIST') throw e; // the Users page made it at the same moment: its file wins
  } finally {
    ports.delete(user); // never keep the "no file" answer cached past this point
  }
}

const healthy = (port) => new Promise((resolve) => {
  const req = http.get({ host: '127.0.0.1', port, path: '/health', timeout: 2000 }, (res) => {
    res.resume();
    resolve(res.statusCode === 200);
  });
  req.on('error', () => resolve(false)).on('timeout', () => req.destroy());
});

/** First sign-in, or a home never provisioned: paas-user provision (never fatal; one run per user at a time). */
const provisioning = new Map();
function provisionUser(user) {
  if (!provisioning.has(user)) {
    provisioning.set(user, new Promise((resolve) => {
      log(`provisioning ${user}`);
      // its own transient unit: the gate's 256 MB budget is too small for the claude plugin installs of paas-brain sync
      const cmd = fs.existsSync('/usr/bin/systemd-run') ? ['/usr/bin/systemd-run', ['--wait', '--collect', '--quiet', '--pipe',
        '-p', 'TimeoutStartSec=300', `--unit=paas-provision-${user}-${Date.now()}`, '/opt/paas/bin/paas-user', 'provision', user]]
        : ['/opt/paas/bin/paas-user', ['provision', user]];
      execFile(cmd[0], cmd[1], { timeout: 300000 }, (err, stdout, stderr) => {
        if (err) log(`provision ${user} failed: ${String(stderr || err.message).trim().split('\n').pop()}`);
        resolve();
      });
    }).finally(() => provisioning.delete(user)));
  }
  return provisioning.get(user);
}
async function homeOf(user) {
  const line = await run('getent', ['passwd', user]);
  return line ? line.trim().split(':')[5] || null : null;
}

const starting = new Map(); // user -> promise of the port (one start at a time per user)
function ensureInstance(user) {
  if (!starting.has(user)) {
    starting.set(user, (async () => {
      await createEnv(user);
      const port = instancePort(user);
      if (await healthy(port)) return port;
      log(`starting paas-ui@${user}`);
      audit('workspace-start', { user });
      await run('systemctl', ['start', `paas-ui@${user}`], 30000);
      for (const end = Date.now() + 60000; Date.now() < end; await sleep(500)) {
        if (await healthy(port)) return port;
      }
      log(`paas-ui@${user} did not answer /health within 60 s`);
      return null;
    })().finally(() => starting.delete(user)));
  }
  return starting.get(user);
}

/** The instance checks the password again, as its own user, and hands out the browser's token. */
const instanceLogin = (port, username, password) => new Promise((resolve) => {
  const body = JSON.stringify({ username, password });
  const req = http.request({
    host: '127.0.0.1', port, path: '/api/auth/login', method: 'POST', timeout: 30000,
    headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(body) },
  }, (res) => {
    let data = '';
    res.setEncoding('utf8');
    res.on('data', (c) => { data += c; });
    res.on('end', () => {
      let token = null;
      try { token = JSON.parse(data).token; } catch { /* not JSON */ }
      resolve({ status: res.statusCode, body: data, token: typeof token === 'string' ? token : null });
    });
  });
  req.on('error', () => resolve({ status: 502, token: null })).on('timeout', () => req.destroy());
  req.end(body);
});

/** A socket to the user's instance, starting the instance when it is not running (crash, reboot, stopped). */
async function connectUpstream(user) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const port = attempt ? await ensureInstance(user) : instancePort(user);
    if (!port) return null;
    const sock = await new Promise((resolve) => {
      const s = net.connect(port, '127.0.0.1');
      s.once('connect', () => resolve(s)).once('error', () => resolve(null));
    });
    if (sock) return sock.on('error', () => { /* the request or pipe using it reports it */ });
  }
  return null;
}

// ---- idle stop: an instance nobody uses gives its RAM back; the next request starts it again (connectUpstream) ----

const lastSeen = new Map(); // user -> time of the last forwarded request
const sockets = new Map(); // user -> open upgraded (WebSocket) connections
const touch = (user) => lastSeen.set(user, Date.now());

// a running Claude Code of that user: the native binary (comm "claude") or the npm install (node .../claude-code/cli.js);
// pgrep exit 1 = none; any other failure counts as "running" (do not stop)
const hasClaude = (user) => new Promise((resolve) =>
  execFile('pgrep', ['-u', user, '-f', '(^|/)claude( |$)|claude-code/cli\\.js'], { timeout: 5000 }, (err) => resolve(!err || err.code !== 1)));

let sweeping = false;
async function idleSweep() {
  if (sweeping) return;
  sweeping = true;
  try {
    const out = await run('systemctl', ['list-units', '--plain', '--no-legend', '--state=active', 'paas-ui@*.service']);
    if (out === null) return;
    const up = out.split('\n').map((l) => /^paas-ui@(.+)\.service\s/.exec(l.trim())).filter(Boolean).map((m) => m[1]);
    for (const u of up) if (!lastSeen.has(u)) touch(u); // running before the gate started: the clock starts now
    for (const u of [...lastSeen.keys()]) if (!up.includes(u)) lastSeen.delete(u);
    const quiet = idleUsers(Date.now(), lastSeen, sockets, new Set(), IDLE_MS);
    const busyClaude = new Set();
    for (const u of quiet) if (await hasClaude(u)) busyClaude.add(u);
    for (const u of idleUsers(Date.now(), lastSeen, sockets, busyClaude, IDLE_MS)) {
      if (!idleUsers(Date.now(), lastSeen, sockets, busyClaude, IDLE_MS).includes(u)) continue; // used while we were checking
      log(`stopping idle paas-ui@${u}`);
      audit('workspace-stop', { user: u, why: 'idle' });
      lastSeen.delete(u);
      await run('systemctl', ['stop', `paas-ui@${u}`], 30000);
    }
  } finally { sweeping = false; }
}

// ---- session cookie: <user>.<expiry>.<hmac> --------------------------------------------------------------------

const sign = (v) => crypto.createHmac('sha256', KEY).update(v).digest('hex');
function newCookie(user) {
  const v = `${user}.${Math.floor(Date.now() / 1000) + SESSION_S}`;
  return `${COOKIE}=${v}.${sign(v)}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${SESSION_S}`;
}
const CLEAR = `${COOKIE}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`;

/** [the gate cookie's value, the other cookies as one header] */
function splitCookies(header) {
  let gate = null;
  const rest = [];
  for (const part of (header || '').split(';')) {
    const p = part.trim();
    if (!p) continue;
    if (p.startsWith(`${COOKIE}=`)) gate = gate ?? p.slice(COOKIE.length + 1);
    else rest.push(p);
  }
  return [gate, rest.join('; ')];
}

function sessionUser(req) {
  const m = /^([a-z0-9_][a-z0-9_.-]{0,63})\.(\d{1,12})\.([0-9a-f]{64})$/.exec(splitCookies(req.headers.cookie)[0] || '');
  if (!m || Number(m[2]) < Date.now() / 1000) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sign(`${m[1]}.${m[2]}`), 'hex'), Buffer.from(m[3], 'hex'))) return null;
  if (fs.existsSync(`${ETC}/users/${m[1]}.locked`)) return null; // paas-user lock: the cookie dies with the account
  return instancePort(m[1]) ? m[1] : null;
}

// ---- single sign-on config: /etc/paas/oidc.json (absent = SSO off), read at most every 60 s -----------------------

const OIDC_COOKIE = 'paas_oidc';
const OIDC_CLEAR = `${OIDC_COOKIE}=; HttpOnly; Secure; SameSite=Lax; Path=/paas-gate/oidc; Max-Age=0`;
let oidcCache = { t: 0, text: null, cfg: null, client: null, err: '' };
function oidc() {
  if (Date.now() - oidcCache.t < 60000) return oidcCache;
  let text = null;
  try { text = fs.readFileSync(`${ETC}/oidc.json`, 'utf8'); } catch { /* missing: SSO off */ }
  const prev = oidcCache;
  if (text !== null && text === prev.text && prev.cfg) { prev.t = Date.now(); return prev; } // keep discovery and keys cached
  oidcCache = { t: Date.now(), text, cfg: null, client: null, err: '' };
  if (text === null) return oidcCache;
  try {
    const cfg = parseOidcConfig(JSON.parse(text));
    const ca = cfg.caFile ? [...require('tls').rootCertificates, fs.readFileSync(cfg.caFile, 'utf8')] : undefined;
    Object.assign(oidcCache, { cfg, client: oidcClient(cfg, ca) });
    log(`single sign-on on: ${cfg.name} (${cfg.issuer})`);
  } catch (e) {
    oidcCache.err = e.message;
    if (prev.err !== e.message) log(`single sign-on off: ${ETC}/oidc.json: ${e.message}`);
  }
  return oidcCache;
}

// ---- pages -----------------------------------------------------------------------------------------------------

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const ssoButton = () => {
  const { cfg } = oidc();
  return cfg ? `<a class="sso" href="/paas-gate/oidc/start">Sign in with ${esc(cfg.name)}</a><p class="or">or with your VM password</p>` : '';
};
const signInPage = (error, username = '') => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark light">
<title>Sign in - ${esc(BRAND)}</title><style>
:root{--g:linear-gradient(120deg,#a78bfa 0%,#818cf8 30%,#60a5fa 55%,#22d3ee 80%,#34d399 100%);--bg:#0d0f1a;--card:#141725;
--fg:#eceff8;--muted:#9aa1b8;--line:#23273a;--input:#0f1120;--inline:#2c3148;--errfg:#fca5a5;--errbg:rgba(248,113,113,.12);
--foot:#9aa1b8;--warn:#fbbf24;--ring:#c4b5fd;--btnfg:#0b0d1a}
@media(prefers-color-scheme:light){:root{--g:linear-gradient(120deg,#6d28d9,#4f46e5 30%,#1d4ed8 55%,#0e7490 80%,#047857);--bg:#f6f7fb;--card:#fff;
--fg:#14172a;--muted:#555c74;--line:#d9dcea;--input:#fff;--inline:#9aa1b8;--errfg:#b42318;--errbg:rgba(180,35,24,.08);--foot:#555c74;
--warn:#92400e;--ring:#6d28d9;--btnfg:#fff}}
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;
padding:16px;font:15px/1.5 Inter,ui-sans-serif,system-ui,sans-serif;color:var(--fg);background:var(--bg);
background-image:radial-gradient(40rem 28rem at 50% -8rem,rgba(167,139,250,.22),transparent 70%),
radial-gradient(30rem 22rem at 100% 110%,rgba(34,211,238,.14),transparent 70%),
radial-gradient(26rem 20rem at 0% 100%,rgba(52,211,153,.10),transparent 70%)}
.card{width:100%;max-width:400px;padding:32px;border-radius:16px;background:var(--card);border:1px solid var(--line);
box-shadow:0 20px 60px -20px rgba(0,0,0,.35)}.logo{display:flex;justify-content:center}.logo svg{width:64px;height:64px}
h1{margin:16px 0 4px;text-align:center;font-size:26px;background:var(--g);-webkit-background-clip:text;
background-clip:text;color:transparent}p.sub{margin:0 0 24px;text-align:center;color:var(--muted)}
label{display:block;margin:14px 0 6px;font-weight:600;font-size:14px}input{width:100%;padding:10px 12px;
border-radius:10px;border:1px solid var(--inline);background:var(--input);color:inherit;font:inherit;font-size:16px}
input:focus{border-color:#a78bfa}input:focus-visible,button:focus-visible{outline:3px solid var(--ring);outline-offset:2px}
.pw{position:relative}.pw input{padding-right:72px}
button{width:100%;margin-top:22px;padding:11px;min-height:44px;border:0;border-radius:10px;touch-action:manipulation;
background:var(--g);color:var(--btnfg);font-family:inherit;font-weight:600;font-size:16px;line-height:1.2;cursor:pointer}
button:hover{filter:brightness(1.08)}button:disabled{opacity:.7;cursor:wait;filter:none}
button.eye{position:absolute;right:4px;top:50%;transform:translateY(-50%);width:auto;margin:0;padding:4px 10px;min-height:36px;
background:none;color:var(--muted);font-size:13px}button.eye:hover{filter:none;color:var(--fg)}
small{display:block;margin-top:6px;color:var(--warn);font-size:13px}
.err{margin:0 0 8px;padding:10px 12px;border-radius:10px;background:var(--errbg);color:var(--errfg);font-size:14px}
.slow{margin:12px 0 0;text-align:center;color:var(--muted);font-size:13px}
.foot{margin-top:22px;text-align:center;color:var(--foot);font-size:13px}
a.sso{display:flex;align-items:center;justify-content:center;min-height:44px;padding:11px;border-radius:10px;border:1px solid var(--inline);
color:var(--fg);background:var(--input);font-weight:600;text-decoration:none}a.sso:hover{border-color:#a78bfa}
a.sso:focus-visible{outline:3px solid var(--ring);outline-offset:2px}
.or{display:flex;align-items:center;gap:10px;margin:18px 0 0;color:var(--muted);font-size:13px}.or:before,.or:after{content:"";flex:1;border-top:1px solid var(--line)}
@media(prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}</style></head><body><main>
<form class="card" method="post" action="/paas-gate/login" aria-labelledby="t"><div class="logo" aria-hidden="true">${LOGO}</div><h1 id="t">${esc(BRAND)}</h1>
<p class="sub">Sign in with this VM's account</p>${error ? `<p class="err" id="err" role="alert">${esc(error)}</p>` : ''}${ssoButton()}
<label for="u">Username</label><input id="u" name="username" value="${esc(username)}" autocomplete="username" autocapitalize="none" required ${username ? '' : 'autofocus'} ${error ? 'aria-describedby="err"' : ''}>
<label for="p">Password</label><div class="pw"><input id="p" name="password" type="password" autocomplete="current-password" required ${username ? 'autofocus' : ''} ${error ? 'aria-describedby="err"' : ''}>
<button type="button" class="eye" id="eye" aria-label="Show password" aria-pressed="false">Show</button></div>
<small id="caps" role="status" hidden>Caps Lock is on</small>
<button type="submit" id="go">Sign In</button><p class="slow" id="slow" role="status" hidden>Still working. A first sign-in can take up to a minute while your workspace starts.</p>
<div class="foot">Runs on this VM</div></form></main>
<noscript><style>.pw button,#caps{display:none}</style></noscript>
<script>try{localStorage.removeItem('auth-token')}catch(e){}
var f=document.querySelector('form'),b=document.getElementById('go'),p=document.getElementById('p'),e=document.getElementById('eye'),
c=document.getElementById('caps'),w=document.getElementById('slow'),t;
f.addEventListener('submit',function(){p.type='password';b.disabled=true;b.textContent='Signing in…';b.setAttribute('aria-busy','true');
t=setTimeout(function(){w.hidden=false},4000)});
addEventListener('pageshow',function(v){if(v.persisted){clearTimeout(t);b.disabled=false;b.textContent='Sign In';b.removeAttribute('aria-busy');w.hidden=true}});
e.onclick=function(){var s=p.type==='password';p.type=s?'text':'password';e.textContent=s?'Hide':'Show';e.setAttribute('aria-pressed',s);
e.setAttribute('aria-label',(s?'Hide':'Show')+' password')};
/* Caps Lock from the letters typed: getModifierState is wrong through RDP / VDI clients and for letters without case */var cl=null;p.onkeydown=function(k){var ch=k.key||'';if(ch.length===1&&ch.toLowerCase()!==ch.toUpperCase()){cl=(ch!==ch.toLowerCase())!==k.shiftKey;c.hidden=!cl}};p.onkeyup=function(k){if(k.key==='CapsLock'&&cl!==null){cl=!cl;c.hidden=!cl}};p.onblur=function(){c.hidden=true};
</script></body></html>`;

const signedInPage = (token) => '<!doctype html><meta charset="utf-8"><title>Signing in - ' + esc(BRAND) + '</title><script>'
  + `localStorage.setItem('auth-token', ${JSON.stringify(token).replace(/</g, '\\u003c')});location.replace('/');</script>`
  + '<noscript><meta http-equiv="refresh" content="0;url=/"></noscript><p style="font:16px system-ui;padding:24px">Signing you in\u2026</p>';

function send(res, status, type, body) {
  res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store', 'x-frame-options': 'DENY' });
  res.end(body);
}
const sendJson = (res, status, obj) => send(res, status, 'application/json', typeof obj === 'string' ? obj : JSON.stringify(obj));
const sendPage = (res, status, error, username) => send(res, status, 'text/html; charset=utf-8', signInPage(error, username));

// ---- sign-in / sign-out ----------------------------------------------------------------------------------------

const readBody = (req, max) => new Promise((resolve) => {
  const chunks = [];
  let size = 0;
  const timer = setTimeout(() => { resolve(null); req.destroy(); }, 10000); // a slow-drip body is dropped
  req.on('data', (c) => {
    size += c.length;
    if (size > max) { resolve(null); req.destroy(); } else chunks.push(c);
  });
  req.on('end', () => { clearTimeout(timer); resolve(Buffer.concat(chunks).toString('utf8')); });
  req.on('error', () => { clearTimeout(timer); resolve(null); });
});

function credentials(req, body) {
  try {
    const o = /json/.test(req.headers['content-type'] || '') ? JSON.parse(body) : Object.fromEntries(new URLSearchParams(body));
    return [typeof o.username === 'string' ? o.username : '', typeof o.password === 'string' ? o.password : ''];
  } catch { return ['', '']; }
}

/** POST /paas-gate/login (the gate's form: answers a page) and POST /api/auth/login (the UI's own form: JSON). */
async function login(req, res, asJson) {
  const started = Date.now();
  const ip = clientIp(req);
  const [rawName, password] = credentials(req, (await readBody(req, 8192)) || '');
  const username = rawName.toLowerCase(); // sssd with case_sensitive = false resolves any case to one account
  const valid = USER_RE.test(username);
  const fail = async (status, msg, why, retryMin) => {
    log(`sign-in failed user=${valid ? username : '(invalid)'} ip=${ip}${why ? ` (${why})` : ''}`);
    audit('sign-in-failed', { user: valid ? username : '(invalid)', ip, why: status === 429 ? 'too many attempts' : status === 503 ? 'timeout' : status === 401 ? 'refused' : 'workspace did not start' });
    if (status === 401) await sleep(Math.max(0, FAIL_MS - (Date.now() - started)));
    if (retryMin) res.setHeader('retry-after', String(retryMin * 60));
    if (asJson) sendJson(res, status, { error: msg }); else sendPage(res, status, msg, valid ? username : '');
  };
  if (!valid || !password) return fail(401, BAD, valid ? 'empty password' : 'name not valid');
  const key = `${username}|${ip}`;
  const attempts = recent(key);
  if (attempts.length >= MAX_FAILURES) return fail(429, lockedUser(minutesLeft(attempts)), 'locked', minutesLeft(attempts));
  const perIp = recent(ip);
  if (perIp.length >= MAX_IP_FAILURES || (busy.get(ip) || 0) >= MAX_IP_BUSY) {
    const m = minutesLeft(perIp);
    return fail(429, lockedIp(m), 'address limit', m);
  }
  attempts.push(Date.now()); // counted while it runs, so parallel guesses cannot get around the limit
  perIp.push(Date.now());
  busy.set(ip, (busy.get(ip) || 0) + 1);
  let ok = false;
  let why = '';
  try { // the journal says which of the two checks refused (the page says the same thing for both, on purpose)
    if (!(await allowed(username))) why = `not in an allowed group (id -nG: ${(await run('id', ['-nG', '--', username]) || 'no such user').trim()}; allowed: ${allowedGroups().join(' ')})`;
    else { ok = await checkPassword(username, password); if (ok === false) why = 'password refused by su'; }
  } finally {
    if (busy.get(ip) > 1) busy.set(ip, busy.get(ip) - 1); else busy.delete(ip);
  }
  if (ok === 'timeout') { // the VM was slow, the password was not judged: no strike against the user
    recent(key).pop();
    recent(ip).pop();
    return fail(503, 'The VM did not answer in time. Try again in a moment.', 'password check timed out');
  }
  if (!ok) return fail(401, BAD, why);
  const first = !fs.existsSync(envPath(username));
  const home = first ? null : await homeOf(username);
  if (first || !home || !fs.existsSync(`${home}/.claude/.paas-provisioned`)) await provisionUser(username);
  touch(username);
  const port = await ensureInstance(username);
  const r = port ? await instanceLogin(port, username, password) : { status: 502, token: null };
  if (!r.token) {
    return r.status === 429 ? fail(429, lockedUser(10), 'instance locked', 10)
      : fail(502, 'Your workspace did not start. Try again in a minute.', `instance answered ${r.status}`);
  }
  recent(key).pop(); // the right password does not count against the limit
  recent(ip).pop();
  log(`sign-in ok user=${username} ip=${ip}`);
  audit('sign-in', { user: username, ip });
  res.setHeader('set-cookie', newCookie(username));
  if (asJson) sendJson(res, 200, r.body); else send(res, 200, 'text/html; charset=utf-8', signedInPage(r.token));
}

// ---- single sign-on (docs/OIDC.md): authorization code flow with PKCE; the gate then signs in to the instance itself ----

/** The instance's DATABASE_PATH as its load-env.js resolves it: its .env file, the app's .env, else ~/.cloudcli/auth.db. */
function instanceDb(envText, home) {
  const val = (text) => {
    const m = /^\s*DATABASE_PATH\s*=(.*)$/m.exec(text || '');
    return m ? m[1].trim().replace(/^(["'])(.*)\1$/, '$2') : '';
  };
  let app = '';
  try { app = fs.readFileSync(`${APP}/.env`, 'utf8'); } catch { /* none */ }
  return val(envText) || val(app) || `${home}/.cloudcli/auth.db`;
}

/** A browser token for the user's instance without their password: their row id in the instance's database (made as on a
 * first password sign-in, by a short node run as the user) signed with the instance's own JWT_SECRET. Null on failure. */
async function instanceToken(user, home) {
  let env = '';
  try { env = fs.readFileSync(envPath(user), 'utf8'); } catch { return null; }
  const m = /^\s*JWT_SECRET\s*=(.*)$/m.exec(env);
  const secret = m ? m[1].trim().replace(/^(["'])(.*)\1$/, '$2') : '';
  if (!secret) { log(`sso: ${envPath(user)} has no JWT_SECRET`); return null; }
  const args = ['-e', USER_ROW_SCRIPT, APP, user];
  const [cmd, argv] = user === 'root' ? [process.execPath, args] : ['runuser', ['-u', user, '--', process.execPath, ...args]];
  const id = await new Promise((resolve) => execFile(cmd, argv, {
    timeout: 30000, cwd: '/', env: { PATH: '/usr/sbin:/usr/bin:/sbin:/bin', HOME: home, DATABASE_PATH: instanceDb(env, home), LANG: 'C' },
  }, (err, stdout, stderr) => {
    if (err) log(`sso: user row for ${user} failed (exit ${err.code}): ${String(stderr || err.message).trim().split('\n').pop()}`);
    resolve(!err && /^\d+$/.test(String(stdout).trim()) ? Number(String(stdout).trim()) : null);
  }));
  return id === null ? null : mintInstanceToken(secret, id, user);
}

function cookieValue(req, name) {
  for (const part of String(req.headers.cookie || '').split(';')) {
    const p = part.trim();
    if (p.startsWith(`${name}=`)) return p.slice(name.length + 1);
  }
  return '';
}

/** Where the IdP sends the browser back: the configured redirect_uri, else this gate's own address as the browser used it. */
function callbackUri(req, cfg) {
  if (cfg.redirectUri) return cfg.redirectUri;
  const host = String(req.headers.host || '');
  return /^[A-Za-z0-9.-]+(:\d{1,5})?$|^\[[0-9A-Fa-f:.]+\](:\d{1,5})?$/.test(host) ? `https://${host}/paas-gate/oidc/callback` : null;
}

/** GET /paas-gate/oidc/start: a new transaction (state, nonce, PKCE) in a sealed 10-minute cookie, then off to the IdP. */
async function oidcStart(req, res) {
  const { cfg, client } = oidc();
  if (!cfg) return sendPage(res, 404, 'Single sign-on is not set up on this VM. Sign in with your VM password.');
  const perIp = recent(clientIp(req));
  if (perIp.length >= MAX_IP_FAILURES) {
    const m = minutesLeft(perIp);
    res.setHeader('retry-after', String(m * 60));
    return sendPage(res, 429, lockedIp(m));
  }
  const redirectUri = callbackUri(req, cfg);
  if (!redirectUri) return sendPage(res, 400, 'This address cannot be used for single sign-on. Ask the administrator to set redirect_uri.');
  const t = oidcTransaction();
  let url;
  try { url = await client.authUrl(t, redirectUri); } catch (e) {
    log(`sso: ${cfg.name} not reachable: ${e.message}`);
    return sendPage(res, 502, `${cfg.name} cannot be reached right now. Try again, or sign in with your VM password.`);
  }
  res.writeHead(302, {
    location: url, 'cache-control': 'no-store',
    // Lax, not Strict: the browser comes back from the IdP's site, and must bring this cookie with it
    'set-cookie': `${OIDC_COOKIE}=${sealState(KEY, { s: t.state, n: t.nonce, v: t.verifier, r: redirectUri })}; HttpOnly; Secure; SameSite=Lax; Path=/paas-gate/oidc; Max-Age=600`,
  });
  res.end();
}

/** GET /paas-gate/oidc/callback?code&state: verify, map to a Linux account, then the same steps as a password sign-in. */
async function oidcCallback(req, res) {
  const started = Date.now();
  const ip = clientIp(req);
  const { cfg, client } = oidc();
  if (!cfg) return sendPage(res, 404, 'Single sign-on is not set up on this VM. Sign in with your VM password.');
  const q = new URL(req.url, 'https://gate.invalid').searchParams;
  const tx = openState(KEY, cookieValue(req, OIDC_COOKIE));
  res.setHeader('set-cookie', OIDC_CLEAR); // one use only
  let user = '';
  const NO = `Your ${cfg.name} account may not use this VM. Ask the administrator.`;
  const fail = async (status, msg, why, delay) => {
    log(`sign-in failed method=oidc user=${user || '(unknown)'} ip=${ip} (${why})`);
    audit('sign-in-failed', { method: 'oidc', user: user || '(unknown)', ip, why });
    if (delay) await sleep(Math.max(0, FAIL_MS - (Date.now() - started)));
    if (status === 429) res.setHeader('retry-after', String(minutesLeft(recent(ip)) * 60));
    sendPage(res, status, msg);
  };
  const perIp = recent(ip);
  if (perIp.length >= MAX_IP_FAILURES || (busy.get(ip) || 0) >= MAX_IP_BUSY) return fail(429, lockedIp(minutesLeft(perIp)), 'too many attempts');
  const idpErr = q.get('error');
  if (idpErr) return fail(401, `${cfg.name} did not sign you in. Try again, or sign in with your VM password.`, `idp: ${idpErr.replace(/[^\w.-]/g, '').slice(0, 40)}`);
  const state = q.get('state') || '';
  if (!tx || state.length !== tx.s.length || !crypto.timingSafeEqual(Buffer.from(state), Buffer.from(tx.s))) {
    return fail(400, 'This sign-in expired or was started in another window. Start again.', 'state mismatch');
  }
  const code = q.get('code') || '';
  if (!code || code.length > 4096) return fail(400, 'The identity server sent no sign-in code. Start again.', 'no code');
  perIp.push(Date.now()); // counted while it runs, like a password check
  busy.set(ip, (busy.get(ip) || 0) + 1);
  let home = null;
  try {
    let claims;
    try { claims = await client.finish(code, { state: tx.s, nonce: tx.n, verifier: tx.v }, tx.r); } catch (e) {
      const bad = ['signature', 'iss', 'aud', 'exp', 'nonce', 'alg', 'malformed', 'unknown-kid'].includes(e.code);
      return fail(bad ? 401 : 502, `Sign-in with ${cfg.name} could not be completed. Try again.`, bad ? `id_token ${e.code}` : String(e.message).slice(0, 80));
    }
    const mapped = mapAccount(claims, cfg);
    if (!mapped.user) return fail(401, NO, mapped.error, true);
    user = mapped.user;
    home = await homeOf(user);
    if (!home) return fail(401, NO, 'no such account on the VM', true);
    if (fs.existsSync(`${ETC}/users/${user}.locked`)) return fail(401, NO, 'account locked', true);
    const g = groupsAllowed(claims, cfg);
    if (!(g === null ? await allowed(user) : g)) return fail(401, NO, 'not in an allowed group', true);
  } finally {
    if (busy.get(ip) > 1) busy.set(ip, busy.get(ip) - 1); else busy.delete(ip);
  }
  if (!fs.existsSync(envPath(user)) || !fs.existsSync(`${home}/.claude/.paas-provisioned`)) {
    await provisionUser(user);
    home = (await homeOf(user)) || home; // provisioning may have made the home
  }
  touch(user);
  const port = await ensureInstance(user);
  const token = port ? await instanceToken(user, home) : null;
  if (!token) return fail(502, 'Your workspace did not start. Try again in a minute.', port ? 'instance token' : 'workspace did not start');
  recent(ip).pop();
  log(`sign-in ok method=oidc user=${user} ip=${ip}`);
  audit('sign-in', { user, ip, method: 'oidc' });
  res.setHeader('set-cookie', [OIDC_CLEAR, newCookie(user)]);
  send(res, 200, 'text/html; charset=utf-8', signedInPage(token));
}

// ---- forwarding ------------------------------------------------------------------------------------------------

const DROP = new Set(['connection', 'keep-alive', 'proxy-connection', 'te', 'trailer', 'upgrade', 'cookie',
  'x-forwarded-for', 'x-forwarded-proto', 'x-forwarded-host']);
function forwardHeaders(req) {
  const h = {};
  for (const [k, v] of Object.entries(req.headers)) if (!DROP.has(k)) h[k] = v;
  const others = splitCookies(req.headers.cookie)[1];
  if (others) h.cookie = others;
  h['x-forwarded-for'] = clientIp(req);
  h['x-forwarded-proto'] = 'https';
  return h;
}

/** GET /assets/<hashed file> straight from the UI's files on disk, as .br or .gz when the browser takes it. */
async function serveStatic(req, res, user) {
  const f = (req.method === 'GET' || req.method === 'HEAD') && staticFile(req.url.split('?')[0]);
  if (!f) return false;
  const enc = pickEncoding(req.headers['accept-encoding']);
  for (const [suffix, encoding] of [...(enc === 'br' ? [['.br', 'br']] : []), ...(enc ? [['.gz', 'gzip']] : []), ['', null]]) {
    const file = `${APP}/dist${f.file}${suffix}`;
    let st;
    try { st = await fs.promises.stat(file); } catch { continue; }
    if (!st.isFile()) continue;
    touch(user);
    const h = { 'content-type': f.type, 'content-length': st.size, 'cache-control': 'public, max-age=31536000, immutable',
      vary: 'Accept-Encoding', 'x-content-type-options': 'nosniff' };
    if (encoding) h['content-encoding'] = encoding;
    res.writeHead(200, h);
    if (req.method === 'HEAD') { res.end(); return true; }
    fs.createReadStream(file).on('error', () => res.destroy()).pipe(res);
    return true;
  }
  return false; // not on disk (an older bundle, another path): the instance answers
}

async function proxy(req, res, user) {
  touch(user);
  res.on('close', () => touch(user)); // a long download or chat stream counts until it ends
  const sock = await connectUpstream(user);
  if (!sock) return sendJson(res, 502, { error: 'Your workspace did not start. Try again in a minute.' });
  const up = http.request({ method: req.method, path: req.url, headers: forwardHeaders(req), createConnection: () => sock }, (ur) => {
    const h = { ...ur.headers };
    delete h.connection;
    delete h['keep-alive'];
    const mine = res.getHeader('set-cookie');   // the gate's own (sign-out clears its cookie): kept beside the instance's
    if (mine) h['set-cookie'] = [].concat(mine, h['set-cookie'] || []);
    const enc = req.method !== 'HEAD' && ur.statusCode >= 200 && ur.statusCode < 300 && ur.statusCode !== 204 && !h['content-encoding']
      && !h['content-range'] && compressible(h['content-type']) && !(Number(h['content-length']) < 1024) ? pickEncoding(req.headers['accept-encoding']) : null;
    if (!enc) {
      res.writeHead(ur.statusCode, h);
      ur.pipe(res); // streamed: chat, downloads
      return;
    }
    // compressed on the way through, flushed per chunk so anything written bit by bit still arrives bit by bit
    delete h['content-length'];
    h['content-encoding'] = enc;
    h.vary = h.vary ? `${h.vary}, Accept-Encoding` : 'Accept-Encoding';
    const z = enc === 'br'
      ? zlib.createBrotliCompress({ flush: zlib.constants.BROTLI_OPERATION_FLUSH, params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4, [zlib.constants.BROTLI_PARAM_LGWIN]: 18 } }) // small window: the gate has 256 MB
      : zlib.createGzip({ level: 6, flush: zlib.constants.Z_SYNC_FLUSH });
    z.on('error', () => res.destroy());
    res.writeHead(ur.statusCode, h);
    ur.pipe(z).pipe(res);
  });
  up.on('error', () => {
    if (!res.headersSent) sendJson(res, 502, { error: 'Your workspace stopped answering' }); else res.destroy();
  });
  res.on('close', () => { if (!res.writableFinished) up.destroy(); });
  req.pipe(up); // streamed: uploads
}

function upgrade(req, socket, head) {
  socket.on('error', () => socket.destroy());
  const user = sessionUser(req);
  if (!user) return socket.end('HTTP/1.1 401 Unauthorized\r\nContent-Length: 0\r\nConnection: close\r\n\r\n');
  touch(user);
  connectUpstream(user).then((up) => {
    if (!up) return socket.end('HTTP/1.1 502 Bad Gateway\r\nContent-Length: 0\r\nConnection: close\r\n\r\n');
    if (socket.destroyed) return up.destroy();
    const h = { ...forwardHeaders(req), connection: 'Upgrade', upgrade: req.headers.upgrade };
    let raw = `${req.method} ${req.url} HTTP/1.1\r\n`;
    for (const [k, v] of Object.entries(h)) for (const one of [].concat(v)) raw += `${k}: ${one}\r\n`;
    up.write(`${raw}\r\n`);
    if (head.length) up.write(head);
    sockets.set(user, (sockets.get(user) || 0) + 1);
    let counted = true;
    const close = () => {
      if (counted) { counted = false; sockets.set(user, Math.max(0, sockets.get(user) - 1)); touch(user); }
      up.destroy();
      socket.destroy();
    };
    up.on('close', close);
    socket.on('close', close);
    up.pipe(socket).pipe(up);
  });
}

async function handle(req, res) {
  const path = req.url.split('?')[0];
  const post = req.method === 'POST';
  if (post && (path === '/paas-gate/login' || path === '/api/auth/login')) return login(req, res, path === '/api/auth/login');
  if (req.method === 'GET' && path === '/paas-gate/oidc/start') return oidcStart(req, res);
  if (req.method === 'GET' && path === '/paas-gate/oidc/callback') return oidcCallback(req, res);
  const user = sessionUser(req);
  if ((post && path === '/api/auth/logout') || (req.method === 'GET' && path === '/paas-gate/logout')) {
    res.setHeader('set-cookie', CLEAR);
    if (user) { log(`sign-out user=${user} ip=${clientIp(req)}`); audit('sign-out', { user, ip: clientIp(req) }); }
    if (user && post) return proxy(req, res, user); // the instance's own sign-out answer; the UI then shows sign-in
    return sendPage(res, 200);
  }
  if (!user) {
    if (req.method === 'GET' && (path === '/' || /text\/html/.test(req.headers.accept || ''))) return sendPage(res, 200);
    return sendJson(res, 401, { error: 'Sign in' });
  }
  if (await serveStatic(req, res, user)) return;
  return proxy(req, res, user);
}

const server = https.createServer({
  cert: fs.readFileSync(`${ETC}/tls/paas-ui.crt`),
  key: fs.readFileSync(`${ETC}/tls/paas-ui.key`),
  requestTimeout: 0, // large uploads on slow links; instances have their own limits
}, (req, res) => handle(req, res).catch((e) => {
  log(`error ${req.method} ${req.url.split('?')[0]}: ${e.message}`);
  if (!res.headersSent) sendJson(res, 500, { error: 'Gate error' }); else res.destroy();
}));
server.on('upgrade', upgrade);
server.listen(PORT, '0.0.0.0', () => log(`gate listening on https://0.0.0.0:${PORT}`));
if (IDLE_MS) setInterval(() => idleSweep().catch((e) => log(`idle sweep: ${e.message}`)), 60000).unref();
