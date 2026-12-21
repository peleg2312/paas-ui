// The real gate (server/gate.js) against a fake workspace, no VM needed: node tests/test_gate_e2e.js
// Fakes: node-pty (the su password check: the right password is "good"), id / getent / systemctl / pgrep on PATH, and
// one HTTP server that plays alice's instance. Checks what a unit test of the pure helpers cannot: a live shared chat
// through the gate, the wrong-password limit under parallel guesses, and an account root locked.
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const https = require('https');
const crypto = require('crypto');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-e2e-'));
const ETC = `${T}/etc`;
const APP = `${T}/app`;
const BIN = `${T}/bin`;
let failed = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : `  ${extra}`}`); if (!ok) failed++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const freePort = () => new Promise((r) => { const s = http.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)); }); });

function setup(instancePort) {
  for (const d of [`${ETC}/users`, `${ETC}/tls`, `${APP}/node_modules/node-pty`, BIN]) fs.mkdirSync(d, { recursive: true });
  try {
    execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=localhost',
      '-keyout', `${ETC}/tls/paas-ui.key`, '-out', `${ETC}/tls/paas-ui.crt`], { stdio: 'ignore' });
  } catch { console.log('skipped: no openssl'); process.exit(77); }
  fs.writeFileSync(`${ETC}/gate.key`, crypto.randomBytes(32));
  for (const u of ['alice', 'bob', 'carol']) {
    fs.mkdirSync(`${T}/home/${u}/.claude`, { recursive: true });
    fs.writeFileSync(`${T}/home/${u}/.claude/.paas-provisioned`, '');
    fs.writeFileSync(`${ETC}/users/${u}.env`, `SERVER_PORT=${instancePort}\nJWT_SECRET=${'5'.repeat(64)}\n`);
  }
  // every password check is one line in checks.log and takes 100 ms
  fs.writeFileSync(`${APP}/node_modules/node-pty/index.js`, `
const fs = require('fs');
exports.spawn = (cmd, args) => {
  fs.appendFileSync(${JSON.stringify(`${T}/checks.log`)}, args[4] + '\\n');
  let onExit; let onData;
  setTimeout(() => onData('Password: '), 5);
  return { pid: 99999999, onData: (f) => { onData = f; }, onExit: (f) => { onExit = f; },
    write: (d) => setTimeout(() => onExit({ exitCode: d === 'good\\r' ? 0 : 1 }), 100) };
};`);
  const sh = (name, body) => fs.writeFileSync(`${BIN}/${name}`, `#!/bin/sh\n${body}\n`, { mode: 0o755 });
  sh('id', `case "$1" in -u) echo ${process.getuid()};; -G) echo 100;; *) echo paas-users;; esac`); // -u: the fake instance is ours
  sh('getent', `[ "$1" = passwd ] && echo "$2:x:1:1::${T}/home/$2:/bin/sh"; exit 0`);
  sh('systemctl', 'exit 0');
  sh('pgrep', 'exit 1');
  sh('git-login', `echo "$1 $2" >> ${T}/git.log; cat >/dev/null`);
}

function fakeInstance(port) {
  const srv = http.createServer((req, res) => {
    res.setHeader('content-type', 'application/json');
    res.end(req.url === '/api/auth/login' ? '{"token":"t"}' : '{}');
  });
  srv.sockets = new Set();
  srv.on('upgrade', (req, socket) => {
    srv.lastLive = req.headers['x-paas-live'];
    srv.sockets.add(socket);
    socket.on('error', () => {}).on('close', () => srv.sockets.delete(socket)).on('end', () => socket.end()).resume();
    socket.write('HTTP/1.1 101 Switching Protocols\r\nConnection: Upgrade\r\nUpgrade: websocket\r\n\r\nhello');
  });
  return new Promise((r) => srv.listen(port, '127.0.0.1', () => r(srv)));
}

(async () => {
  const instance = await freePort();
  const gatePort = await freePort();
  setup(instance);
  const srv = await fakeInstance(instance);
  let out = '';
  let exited = null;
  const gate = spawn(process.execPath, [`${ROOT}/server/gate.js`], { env: { ...process.env, PATH: `${BIN}:${process.env.PATH}`,
    PAAS_ETC: ETC, PAAS_UI_APP: APP, GATE_PORT: String(gatePort), GATE_MAX_IP_BUSY: '1', GATE_LIVE_CHECK_S: '1', PAAS_GIT_LOGIN_BIN: `${BIN}/git-login` } });
  gate.stdout.on('data', (d) => { out += d; });
  gate.stderr.on('data', (d) => { out += d; });
  gate.on('exit', (code) => { exited = code; });
  const base = { host: '127.0.0.1', port: gatePort, rejectUnauthorized: false };
  const req = (method, url, body, headers = {}) => new Promise((resolve) => {
    const data = body === undefined ? '' : JSON.stringify(body);
    const r = https.request({ ...base, method, path: url, headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(data), ...headers } }, (res) => {
      let text = ''; res.on('data', (c) => { text += c; }); res.on('end', () => resolve({ status: res.statusCode, text, cookie: String(res.headers['set-cookie'] || '').split(';')[0] }));
    });
    r.on('error', (e) => resolve({ status: 0, text: e.message })); r.end(data);
  });
  const login = (username, password) => req('POST', '/api/auth/login', { username, password });
  const watch = (id, cookie) => new Promise((resolve) => {
    const r = https.request({ ...base, path: `/paas-gate/live/${id}/ws`, headers: { cookie, connection: 'Upgrade', upgrade: 'websocket', 'sec-websocket-key': 'eA==', 'sec-websocket-version': '13' } });
    r.on('upgrade', (res, socket) => { const w = { status: 101, socket, closed: false }; socket.on('error', () => {}).on('close', () => { w.closed = true; }).resume(); resolve(w); });
    r.on('response', (res) => { res.resume(); resolve({ status: res.statusCode }); });
    r.on('error', (e) => resolve({ status: 0, text: e.message })); r.end();
  });
  const until = async (f, ms = 5000) => { for (const end = Date.now() + ms; Date.now() < end; await sleep(50)) if (await f()) return true; return false; };
  try {
    check('the gate starts', await until(() => out.includes('gate listening') || exited !== null) && exited === null, out);
    const alice = await login('alice', 'good');
    const bob = await login('bob', 'good');
    check('alice and bob sign in', alice.status === 200 && bob.status === 200, `${alice.text} ${bob.text}`);

    // a live shared chat
    const share = await req('POST', '/paas-gate/live', { sessionId: 's1', title: 'x', people: { bob: 'watch' } }, { cookie: alice.cookie });
    const id = share.status === 200 && JSON.parse(share.text).share.id;
    const w = await watch(id, bob.cookie);
    check('bob opens alice\'s live chat', w.status === 101, JSON.stringify(w));
    await sleep(300);
    check('the gate is still running after a viewer joined', exited === null, out.split('\n').slice(-12).join('\n'));
    const on = await req('GET', '/paas-gate/live', undefined, { cookie: alice.cookie });
    check('alice sees bob online', /"online":\[\{"name":"bob"/.test(on.text), on.text);
    check('the handshake names owner, chat, viewer and role', String(srv.lastLive).startsWith('alice|s1|bob|watch|'), String(srv.lastLive));
    w.socket?.destroy();
    check('bob leaving closes the workspace side', await until(() => !srv.sockets.size));

    // locked people
    const w2 = await watch(id, bob.cookie);
    fs.writeFileSync(`${ETC}/users/bob.locked`, '');
    check('a viewer who gets locked is cut off', w2.status === 101 && await until(() => w2.closed));
    fs.unlinkSync(`${ETC}/users/bob.locked`);
    const w3 = await watch(id, bob.cookie);
    fs.writeFileSync(`${ETC}/users/alice.locked`, '');
    check('the viewers of a locked owner are cut off', w3.status === 101 && await until(() => w3.closed));
    const w4 = await watch(id, bob.cookie);
    check('nobody opens (or starts) a locked owner\'s workspace', w4.status === 403, JSON.stringify(w4.status));
    fs.writeFileSync(`${T}/git.log`, '');
    const lockedIn = await login('alice', 'good');
    check('a locked person is told so, with the right password only', lockedIn.status === 403 && /locked/i.test(lockedIn.text), `${lockedIn.status} ${lockedIn.text}`);
    check('a locked person\'s git password is not kept', !/set alice/.test(fs.readFileSync(`${T}/git.log`, 'utf8')));
    const lockedBad = await login('alice', 'bad');
    check('a wrong password on a locked account looks like any other', lockedBad.status === 401 && !/locked/i.test(lockedBad.text), lockedBad.text);
    fs.writeFileSync(`${ETC}/users/alice.locked`, 'auto: x\n');
    check('an automatic lock still ends at the next good sign-in', (await login('alice', 'good')).status === 200 && !fs.existsSync(`${ETC}/users/alice.locked`));

    // 20 wrong passwords at once for one name, one check at a time (GATE_MAX_IP_BUSY=1): the rest queue
    fs.writeFileSync(`${T}/checks.log`, '');
    const guesses = await Promise.all(Array.from({ length: 20 }, (_, i) => login('carol', `guess${i}`)));
    const tried = fs.readFileSync(`${T}/checks.log`, 'utf8').trim().split('\n').length;
    check('guesses that waited in the queue count too: 5 are checked, the rest refused', tried === 5 && guesses.filter((g) => g.status === 429).length === 15,
      `checked ${tried}, statuses ${guesses.map((g) => g.status).join(' ')}`);
    check('the limit holds for the next one, right password or not', (await login('carol', 'good')).status === 429);
  } finally {
    gate.kill();
    srv.close();
    for (const s of srv.sockets) s.destroy();
    fs.rmSync(T, { recursive: true, force: true });
  }
  console.log(failed ? `${failed} FAILED` : 'all passed');
  process.exit(failed ? 1 : 0);
})();
