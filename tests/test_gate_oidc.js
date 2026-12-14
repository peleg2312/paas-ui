'use strict';
// Offline test of the gate's single sign-on (docs/OIDC.md) against a tiny mock IdP in this process: discovery, JWKS with a
// key rotation, the authorization endpoint (PKCE, state, nonce) and the token endpoint (client_secret_basic). Then the
// instance token: byte for byte what the UI's own jsonwebtoken makes, and the user row script on a scratch auth.db.
// Needs no systemd, PAM or /etc/paas. The UI app (for jsonwebtoken and better-sqlite3) is looked up in PAAS_UI_APP,
// /opt/paas/ui/app, ../ui/bundle/app; those parts are skipped when it is not there.
//   node tests/test_gate_oidc.js
const assert = require('assert');
const crypto = require('crypto');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const gate = require('../server/gate.js');

let failed = 0;
const results = [];
async function check(name, fn) {
  try { await fn(); results.push(`ok   ${name}`); } catch (e) { failed++; results.push(`FAIL ${name}: ${e.message}`); }
}

// ---- the mock IdP ----------------------------------------------------------------------------------------------
const b64u = (b) => Buffer.from(b).toString('base64url');
const newKey = (kid) => {
  const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  return { kid, privateKey, jwk: { ...publicKey.export({ format: 'jwk' }), kid, use: 'sig', alg: 'RS256' } };
};
const idp = { keys: [newKey('a')], signWith: 'a', codes: new Map(), hits: { jwks: 0, disco: 0 }, claims: {} };
const CLIENT = { id: 'paas-ui', secret: 's3cret:+/' };
function signIdToken(claims) {
  const k = idp.keys.find((x) => x.kid === idp.signWith) || idp.extraKey;
  const h = b64u(JSON.stringify({ alg: 'RS256', kid: k.kid, typ: 'JWT' }));
  const p = b64u(JSON.stringify(claims));
  return `${h}.${p}.${b64u(crypto.sign('sha256', Buffer.from(`${h}.${p}`), k.privateKey))}`;
}
let ISS;
const server = http.createServer((req, res) => {
  const u = new URL(req.url, ISS);
  const json = (status, o) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
  if (u.pathname === '/realms/paas/.well-known/openid-configuration') {
    idp.hits.disco++;
    return json(200, { issuer: ISS, authorization_endpoint: `${ISS}/auth`, token_endpoint: `${ISS}/token`, jwks_uri: `${ISS}/certs` });
  }
  if (u.pathname === '/realms/paas/certs') { idp.hits.jwks++; return json(200, { keys: idp.keys.map((k) => k.jwk) }); }
  if (u.pathname === '/realms/paas/auth') {
    const q = Object.fromEntries(u.searchParams);
    idp.lastAuth = q;
    const code = b64u(crypto.randomBytes(16));
    idp.codes.set(code, q);
    res.writeHead(302, { location: `${q.redirect_uri}?code=${code}&state=${encodeURIComponent(q.state)}` });
    return res.end();
  }
  if (u.pathname === '/realms/paas/token' && req.method === 'POST') {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', () => {
      const f = Object.fromEntries(new URLSearchParams(body));
      const basic = Buffer.from(String(req.headers.authorization || '').replace(/^Basic /, ''), 'base64').toString().split(':').map(decodeURIComponent);
      if (basic[0] !== CLIENT.id || basic[1] !== CLIENT.secret) return json(401, { error: 'invalid_client' });
      const a = idp.codes.get(f.code);
      idp.codes.delete(f.code); // one use
      if (!a || f.grant_type !== 'authorization_code' || f.redirect_uri !== a.redirect_uri) return json(400, { error: 'invalid_grant' });
      if (b64u(crypto.createHash('sha256').update(f.code_verifier || '').digest()) !== a.code_challenge || a.code_challenge_method !== 'S256') {
        return json(400, { error: 'invalid_grant' });
      }
      const now = Math.floor(Date.now() / 1000);
      return json(200, { access_token: 'at', token_type: 'Bearer', id_token: signIdToken({ iss: ISS, aud: CLIENT.id, azp: CLIENT.id, sub: 'u1',
        iat: now, exp: now + 300, nonce: a.nonce, ...idp.claims }) });
    });
    return undefined;
  }
  return json(404, { error: 'not found' });
});

/** The browser's part: open the IdP URL, follow nothing, return the callback's query. */
const authorize = (url) => new Promise((resolve, reject) => {
  http.get(url, (res) => { res.resume(); resolve(new URL(res.headers.location).searchParams); }).on('error', reject);
});

async function main() {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  ISS = `http://127.0.0.1:${server.address().port}/realms/paas`;
  const cfg = gate.parseOidcConfig({ name: 'Keycloak', issuer: `${ISS}/`, client_id: CLIENT.id, client_secret: CLIENT.secret,
    groups_claim: 'groups', allowed_groups: ['paas-users'], strip_domain: true, auth_params: { prompt: 'login', state: 'ignored' } });
  const client = gate.oidcClient(cfg);
  const redirect = 'https://vm.corp:3001/paas-gate/oidc/callback';
  const flow = async (claims) => {
    idp.claims = claims;
    const t = gate.oidcTransaction();
    const back = await authorize(await client.authUrl(t, redirect));
    assert.strictEqual(back.get('state'), t.state);
    return { t, back, claims: await client.finish(back.get('code'), t, redirect) };
  };

  await check('discovery, authorize (PKCE S256, nonce), token exchange, id_token verified', async () => {
    const { claims } = await flow({ preferred_username: 'Peleg@corp.example', groups: ['/paas-users'] });
    assert.strictEqual(idp.lastAuth.code_challenge_method, 'S256');
    assert.strictEqual(idp.lastAuth.scope, 'openid profile email');
    assert.strictEqual(idp.lastAuth.prompt, 'login');
    assert.notStrictEqual(idp.lastAuth.state, 'ignored');
    assert.deepStrictEqual(gate.mapAccount(claims, cfg), { user: 'peleg' });
    assert.strictEqual(gate.groupsAllowed(claims, cfg), true);
  });
  await check('discovery cached', async () => {
    await flow({ preferred_username: 'dana' });
    assert.strictEqual(idp.hits.disco, 1);
  });
  await check('not in the allowed groups -> refused', async () => {
    const { claims } = await flow({ preferred_username: 'eve', groups: ['other'] });
    assert.strictEqual(gate.groupsAllowed(claims, cfg), false);
  });
  await check('wrong PKCE verifier -> token endpoint refuses', async () => {
    const t = gate.oidcTransaction();
    const back = await authorize(await client.authUrl(t, redirect));
    await assert.rejects(client.finish(back.get('code'), { ...t, verifier: gate.oidcTransaction().verifier }, redirect), (e) => e.code === 'token');
  });
  await check('nonce of another transaction -> refused', async () => {
    const t = gate.oidcTransaction();
    const back = await authorize(await client.authUrl(t, redirect));
    await assert.rejects(client.finish(back.get('code'), { ...t, nonce: 'other' }, redirect), (e) => e.code === 'nonce');
  });
  await check('code used twice -> refused', async () => {
    const t = gate.oidcTransaction();
    const back = await authorize(await client.authUrl(t, redirect));
    await client.finish(back.get('code'), t, redirect);
    await assert.rejects(client.finish(back.get('code'), t, redirect), (e) => e.code === 'token');
  });
  await check('IdP rotates its key -> JWKS fetched again once', async () => {
    const before = idp.hits.jwks;
    idp.keys.push(newKey('b'));
    idp.signWith = 'b';
    await flow({ preferred_username: 'dana' });
    assert.strictEqual(idp.hits.jwks, before + 1);
  });
  await check('unknown kid again within 60 s -> refused, JWKS not fetched again', async () => {
    const before = idp.hits.jwks;
    idp.extraKey = newKey('c'); // signs, but is never published
    idp.signWith = 'c';
    await assert.rejects(flow({ preferred_username: 'dana' }), (e) => e.code === 'unknown-kid');
    assert.strictEqual(idp.hits.jwks, before);
    idp.signWith = 'b';
  });
  await check('plain http IdP refused off loopback', async () => {
    await assert.rejects(gate.idpRequest('http://10.0.0.1/x'), (e) => e.code === 'url');
  });

  // ---- the instance token ----------------------------------------------------------------------------------------
  const app = [process.env.PAAS_UI_APP, '/opt/paas/ui/app', path.join(__dirname, '../ui/bundle/app'), '/home/claude/bundle-x/paas-ui/app']
    .find((d) => d && fs.existsSync(`${d}/node_modules/jsonwebtoken`));
  if (!app) results.push('skip instance token and user row: no UI app found (set PAAS_UI_APP)');
  else {
    await check(`instance token = the UI's jsonwebtoken (${app})`, async () => {
      const jwt = require(`${app}/node_modules/jsonwebtoken`);
      const secret = crypto.randomBytes(32).toString('hex');
      const iat = Math.floor(Date.now() / 1000);
      const mine = gate.mintInstanceToken(secret, 3, 'peleg', iat);
      assert.strictEqual(mine, jwt.sign({ userId: 3, username: 'peleg', iat }, secret, { expiresIn: '7d' }));
      const d = jwt.verify(mine, secret);
      assert.strictEqual(d.userId, 3);
      assert.strictEqual(d.exp - d.iat, 7 * 24 * 3600);
      assert.throws(() => jwt.verify(mine, `${secret}x`));
    });
    await check('user row script: creates the row once, reuses it, refuses a deactivated one', async () => {
      const Database = require(`${app}/node_modules/better-sqlite3`);
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-oidc-'));
      const db = path.join(dir, 'auth.db');
      const d = new Database(db);
      d.exec(`CREATE TABLE users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP, last_login DATETIME, is_active BOOLEAN DEFAULT 1);
        INSERT INTO users (username, password_hash) VALUES ('old', 'x');`);
      d.pragma('journal_mode = WAL'); // the instance holds it open meanwhile
      const runRow = (name) => spawnSync(process.execPath, ['-e', gate.USER_ROW_SCRIPT, app, name], { env: { ...process.env, DATABASE_PATH: db }, encoding: 'utf8' });
      assert.strictEqual(runRow('peleg').stdout, '2');
      assert.strictEqual(runRow('peleg').stdout, '2');
      assert.strictEqual(runRow('old').stdout, '1');
      const row = d.prepare('SELECT password_hash FROM users WHERE id = 2').get();
      assert.ok(/^\$2[aby]\$12\$/.test(row.password_hash) || row.password_hash.startsWith('!sso-'), 'random unusable hash');
      d.prepare('UPDATE users SET is_active = 0 WHERE id = 2').run();
      assert.strictEqual(runRow('peleg').status, 3);
      assert.notStrictEqual(spawnSync(process.execPath, ['-e', gate.USER_ROW_SCRIPT, app, 'x'], { env: { ...process.env, DATABASE_PATH: path.join(dir, 'none.db') } }).status, 0);
      d.close();
      fs.rmSync(dir, { recursive: true, force: true });
    });
  }
  await check('gate --self-test', async () => {
    assert.match(execFileSync(process.execPath, [path.join(__dirname, '../server/gate.js'), '--self-test'], { encoding: 'utf8' }), /self-test ok/);
  });

  server.close();
  console.log(results.join('\n'));
  console.log(failed ? `${failed} failed` : 'all passed');
  process.exit(failed ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
