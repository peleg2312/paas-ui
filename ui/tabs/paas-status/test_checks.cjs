// Status tab health rows that need no model: the gate certificate's days left and the model gateway probe
// (a local fake gateway: key accepted, key refused, nothing listening, no address). node test_checks.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert');
const { execFileSync } = require('node:child_process');

(async () => {
  process.env.PAAS_PLUGIN_KEY = 't';   // the server starts listening on import: only callers with this key get in
  const { tlsChecks, gatewayCheck } = await import(path.join(__dirname, 'server.js'));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'paas-tls-'));
  try {
    for (const [f, days] of [['soon.crt', 10], ['long.crt', 400]]) {
      execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', path.join(dir, 'k.pem'), '-out', path.join(dir, f), '-days', String(days), '-subj', '/CN=t'], { stdio: 'ignore' });
    }
    const by = Object.fromEntries(tlsChecks(dir).map((c) => [c.name, c.status]));
    assert.deepStrictEqual(by, { 'Certificate long.crt': 'ok', 'Certificate soon.crt': 'warn' });
    console.log('certificate check: ok');
  } catch (e) {
    if (e.code === 'ENOENT') console.log('openssl missing: certificate check skipped'); else throw e;
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }

  const srv = http.createServer((q, r) => { r.writeHead(q.url === '/v1/models' ? (q.headers['x-api-key'] === 'good' ? 200 : 401) : 200); r.end(); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${srv.address().port}`;
  const st = async (b, key) => (await gatewayCheck(async () => ({ base: b, key }))).status;
  assert.strictEqual(await st(base, 'good'), 'ok');
  assert.strictEqual(await st(base, 'bad'), 'fail');
  assert.strictEqual(await st('http://127.0.0.1:1', 'x'), 'fail');
  assert.strictEqual(await st('', ''), 'warn');
  console.log('gateway check: ok');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
