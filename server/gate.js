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
let TAGLINE = ''; // and its short tagline under the name, when branding.json has one
try { TAGLINE = String(JSON.parse(fs.readFileSync(require('path').join(__dirname, 'branding.json'), 'utf8')).tagline || '').slice(0, 120); } catch { /* none */ }
const http = require('http');
const https = require('https');
const net = require('net');
const crypto = require('crypto');
const zlib = require('zlib');
const { execFile } = require('child_process');

const ETC = process.env.PAAS_ETC || '/etc/paas'; // the two overrides are for tests/test_gate_e2e.js
const APP = process.env.PAAS_UI_APP || '/opt/paas/ui/app';

// ---- pure helpers (tested by --self-test, which runs before anything under /etc/paas is read) -------------------

/** Users to stop: seen before, silent for more than idleMs, no open WebSocket, no claude process (running: a Set). 0 = never. */
function idleUsers(now, lastSeen, sockets, running, idleMs) {
  if (!idleMs) return [];
  return [...lastSeen].filter(([u, t]) => now - t > idleMs && !(sockets.get(u) > 0) && !running.has(u)).map(([u]) => u);
}

/** A busy omp-host (addons/omp/host/omp-host.ts) of uid: it keeps <home>/.omp/run/busy-<pid> while a prompt runs. Counts
 * only a marker whose pid is alive, owned by uid and an omp-host (a crashed host's marker, or a reused pid, is not). An
 * idle, prewarmed omp-host has no marker, so it does not keep the UI awake. procRoot: /proc (tests pass a fake one). */
function ompBusy(dir, uid, procRoot = '/proc') {
  let names;
  try { names = fs.readdirSync(dir); } catch { return false; }
  for (const name of names) {
    const m = /^busy-(\d+)$/.exec(name);
    if (!m) continue;
    try {
      if (fs.statSync(`${procRoot}/${m[1]}`).uid !== uid) continue;
      if (/(^|\/|\0)omp-host(\.ts)?(\0|$)/.test(fs.readFileSync(`${procRoot}/${m[1]}/cmdline`, 'utf8'))) return true;
    } catch { /* gone */ }
  }
  return false;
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

/** POST /paas-gate/hook/<user>/<job id> -> { user, id }, else null (docs/TRIGGERS.md). */
function hookPath(urlPath) {
  const m = /^\/paas-gate\/hook\/([a-z0-9_][a-z0-9_.-]{0,63})\/([a-z0-9]{1,40})$/.exec(urlPath);
  return m ? { user: m[1], id: m[2] } : null;
}
/** A webhook's secret: X-Gitlab-Token, X-Paas-Token, Authorization: Bearer, or ?token= (for tools that set no headers). */
function hookToken(headers, query) {
  const bearer = /^Bearer\s+(\S+)$/i.exec(String(headers.authorization || ''));
  const t = headers['x-gitlab-token'] || headers['x-paas-token'] || (bearer && bearer[1]) || new URLSearchParams(query || '').get('token') || '';
  return String(t).trim().slice(0, 256);
}
/** Constant-time: does the token hash to the job's tokenHash (hex SHA-256)? */
function tokenMatches(token, tokenHash) {
  if (!token || !/^[0-9a-f]{64}$/.test(String(tokenHash || ''))) return false;
  return crypto.timingSafeEqual(crypto.createHash('sha256').update(token).digest(), Buffer.from(tokenHash, 'hex'));
}

/** Who listens where a connection to 127.0.0.1:<port> lands (/proc/net/tcp and tcp6 text): 'none', 'ok' (every such
 * listener belongs to uid) or 'foreign'. Another account could bind a stopped instance's port and catch its password. */
const LOOPBACK = new Set(['0100007F', '00000000', '00000000000000000000000000000000', '0000000000000000FFFF00000100007F']);
function listenerState(texts, port, uid) {
  let seen = false;
  for (const text of texts) {
    for (const line of String(text || '').split('\n').slice(1)) {
      const c = line.trim().split(/\s+/);
      if (c[3] !== '0A' || !c[1]) continue; // 0A = LISTEN
      const [addr, hex] = c[1].split(':');
      if (parseInt(hex, 16) !== port || !LOOPBACK.has(addr.toUpperCase())) continue;
      if (Number(c[7]) !== uid) return 'foreign';
      seen = true;
    }
  }
  return seen ? 'ok' : 'none';
}

/** A sign-in POST sent by another site's page (login CSRF). Clients that send neither header (curl) pass. */
function foreignPost(headers) {
  const site = headers['sec-fetch-site'];
  if (site && site !== 'same-origin' && site !== 'none') return true;
  if (!headers.origin) return false;
  try {
    const o = new URL(headers.origin);
    return o.protocol !== 'https:' || o.host !== String(headers.host || '').toLowerCase().replace(/:443$/, '');
  } catch { return true; } // "null" (a sandboxed page) and anything unreadable
}

/** Headers that end at this hop: the fixed hop-by-hop ones and any the Connection header names (RFC 9110 7.6.1). */
const HOP = ['connection', 'keep-alive', 'proxy-connection', 'te', 'trailer', 'upgrade'];
function hopHeaders(connection) {
  const names = new Set(HOP);
  for (const n of String(connection || '').toLowerCase().split(',')) if (n.trim() && n.trim() !== 'transfer-encoding') names.add(n.trim());
  return names;
}

/** May a failed forward be sent again on a fresh connection? Only a bodiless GET/HEAD that a pooled connection lost
 * before any answer (the instance closed that idle connection at the moment it was reused). */
const retryable = (method, headers, reused, code) => (method === 'GET' || method === 'HEAD') && reused
  && !headers['content-length'] && !headers['transfer-encoding'] && (code === 'ECONNRESET' || code === 'EPIPE');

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
  assert.strictEqual(normalName('CORP\\John.Smith'), 'john.smith');
  assert.strictEqual(normalName(' john.smith@corp.example.com '), 'john.smith');
  assert.strictEqual(normalName('corp.example.com\\897abc'), '897abc');
  assert.strictEqual(normalName('Alice'), 'alice');
  assert.strictEqual(normalName(''), '');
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
  assert.deepStrictEqual(hookPath('/paas-gate/hook/peleg/mf3k2abc'), { user: 'peleg', id: 'mf3k2abc' });
  assert.strictEqual(hookPath('/paas-gate/hook/../etc/x'), null);
  assert.strictEqual(hookPath('/paas-gate/hook/Peleg/x1'), null);
  assert.strictEqual(hookPath('/paas-gate/hook/peleg/x1/extra'), null);
  assert.strictEqual(hookToken({ 'x-gitlab-token': ' abc ' }, 'token=zzz'), 'abc');
  assert.strictEqual(hookToken({ authorization: 'Bearer t1' }, ''), 't1');
  assert.strictEqual(hookToken({}, 'a=1&token=q'), 'q');
  const tok = 'ab'.repeat(32);
  const th = crypto.createHash('sha256').update(tok).digest('hex');
  assert.ok(tokenMatches(tok, th) && !tokenMatches(`${tok}x`, th) && !tokenMatches('', th) && !tokenMatches(tok, 'nothex') && !tokenMatches(tok, undefined));
  const head = '  sl  local_address rem_address   st tx_queue rx_queue tr tm->when retrnsmt   uid  timeout inode\n';
  const row = (addr, port, st, uid) => `   0: ${addr}:${port.toString(16).toUpperCase().padStart(4, '0')} 00000000:0000 ${st} 00000000:00000000 00:00000000 00000000  ${uid}        0 1 1 0000000000000000 100 0 0 10 0\n`;
  assert.strictEqual(listenerState([head + row('0100007F', 41001, '0A', 1000)], 41001, 1000), 'ok');
  assert.strictEqual(listenerState([head + row('0100007F', 41001, '0A', 1001)], 41001, 1000), 'foreign');
  assert.strictEqual(listenerState([head + row('00000000', 41001, '0A', 1001), head], 41001, 1000), 'foreign');
  assert.strictEqual(listenerState([head, head + row('00000000000000000000000000000000', 41001, '0A', 1001)], 41001, 1000), 'foreign');
  assert.strictEqual(listenerState([head + row('0100007F', 41001, '01', 1001) + row('0A00020F', 41001, '0A', 1001)], 41001, 1000), 'none');
  assert.strictEqual(listenerState([head + row('0100007F', 41002, '0A', 1001)], 41001, 1000), 'none');
  assert.strictEqual(listenerState(['', undefined], 41001, 0), 'none');
  const H = { host: 'vm:3001' };
  assert.ok(!foreignPost(H) && !foreignPost({ ...H, origin: 'https://vm:3001', 'sec-fetch-site': 'same-origin' }));
  assert.ok(!foreignPost({ ...H, 'sec-fetch-site': 'none' }) && !foreignPost({ host: 'vm', origin: 'https://vm' }));
  assert.ok(foreignPost({ ...H, origin: 'https://evil.example' }) && foreignPost({ ...H, origin: 'null' }));
  assert.ok(foreignPost({ ...H, origin: 'http://vm:3001' }) && foreignPost({ ...H, 'sec-fetch-site': 'cross-site' }));
  assert.ok(foreignPost({ ...H, 'sec-fetch-site': 'same-site', origin: 'https://vm:3001' }));
  assert.deepStrictEqual([...hopHeaders('keep-alive, Upgrade, X-Secret-Hop')].slice(-1), ['x-secret-hop']);
  assert.ok(hopHeaders(undefined).has('te') && !hopHeaders('close, transfer-encoding').has('transfer-encoding'));
  assert.ok(retryable('GET', {}, true, 'ECONNRESET') && !retryable('GET', {}, false, 'ECONNRESET'));
  assert.ok(!retryable('POST', {}, true, 'ECONNRESET') && !retryable('GET', { 'content-length': '3' }, true, 'ECONNRESET'));
  assert.ok(!retryable('GET', {}, true, 'ENOINSTANCE'));
  { // ompBusy: a live omp-host of the uid with a marker; not a dead pid, another uid's process, or another program
    const os = require('os');
    const T = fs.mkdtempSync(`${os.tmpdir()}/gate-omp.`);
    const me = fs.statSync(T).uid;
    const proc = `${T}/proc`;
    const dir = `${T}/run`;
    fs.mkdirSync(dir);
    const ps = (pid, cmd) => { fs.mkdirSync(`${proc}/${pid}`, { recursive: true }); fs.writeFileSync(`${proc}/${pid}/cmdline`, cmd); };
    ps(101, '/opt/paas/omp/bun\x00/opt/paas/omp/app/omp-host.ts\x00--offline\x00--no-title\x00');
    ps(102, '/usr/bin/sleep\x00100\x00');
    assert.strictEqual(ompBusy(dir, me, proc), false);                       // idle host: no marker
    assert.strictEqual(ompBusy(`${T}/none`, me, proc), false);              // no folder (omp never ran)
    fs.writeFileSync(`${dir}/busy-999`, '999\n');
    assert.strictEqual(ompBusy(dir, me, proc), false);                       // stale marker of a dead host
    fs.writeFileSync(`${dir}/busy-102`, '102\n');
    assert.strictEqual(ompBusy(dir, me, proc), false);                       // pid reused by another program
    fs.writeFileSync(`${dir}/busy-101`, '101\n');
    assert.strictEqual(ompBusy(dir, me, proc), true);                        // a prompt is running
    assert.strictEqual(ompBusy(dir, me + 1, proc), false);                   // someone else's process
    fs.rmSync(T, { recursive: true, force: true });
  }
  console.log('gate self-test ok');
  process.exit(0);
}

const pty = require(`${APP}/node_modules/node-pty`);
const PORT = Number(process.env.GATE_PORT || 3001);
const KEY = fs.readFileSync(`${ETC}/gate.key`);
const IDLE_MS = Math.max(0, Number(process.env.GATE_IDLE_MINUTES || 60) || 0) * 60000; // 0 = instances are never stopped for idleness
const COOKIE = 'paas_gate';
const SESSION_S = 12 * 3600;
const USER_RE = /^[a-z0-9_][a-z0-9_.-]{0,63}$/; // AD names (a digit may come first: 897xxx); lower-cased before the check
const LIVE_ID_RE = /^[A-Za-z0-9_-]{32}$/; // a live share's id (24 random bytes, base64url)
const SESSION_ID_RE = /^[A-Za-z0-9_.:-]{1,200}$/;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_FAILURES = 5;
const MAX_IP_FAILURES = Math.max(5, Number(process.env.GATE_MAX_IP_FAILURES || 30) || 30); // all names from one address (NAT users share it, so generous)
// password checks running at once per address; more wait for a slot (up to 20 s) instead of being refused: a VDI farm,
// a Citrix server or the site proxy brings everyone from one address, and Monday 09:00 is 50 sign-ins at once
const MAX_IP_BUSY = Math.max(1, Number(process.env.GATE_MAX_IP_BUSY || 16) || 16);
const BUSY_WAIT_MS = 20000;
const FAIL_MS = 3500; // every failed sign-in answers after at least this long: unknown user looks like a wrong password
const BAD = 'Wrong username or password';
/** The person's own git sign-in for the team's git server (paas-git-login: in memory under /run/paas, their file only,
 *  https brain hosts only), so the git their brain runs pulls and pushes as them. The password goes on stdin, never in
 *  argv or the environment, and is never logged. Never fatal: without it git falls back to root's team token. */
const GIT_LOGIN = process.env.PAAS_GIT_LOGIN_BIN || '/opt/paas/bin/paas-git-login';
function gitLogin(user, password) {
  if (!fs.existsSync(GIT_LOGIN)) return Promise.resolve();
  if (password !== null && /[\r\n\0]/.test(password)) password = null; // git cannot take one: an old one is forgotten
  return new Promise((resolve) => {
    const p = execFile(GIT_LOGIN, password === null ? ['clear', user] : ['set', user], { timeout: 15000 }, (err, _out, errOut) => {
      if (err) log(`git sign-in of ${user} not ${password === null ? 'cleared' : 'kept'}: ${String(errOut || err.message).trim().split('\n').pop()}`);
      resolve();
    });
    p.stdin.on('error', () => {});
    p.stdin.end(password === null ? '' : `${password}\n`);
  });
}
const lockedUser = (min) => `Too many wrong passwords for this username from this computer. Try again in ${min} minute${min === 1 ? '' : 's'}.`;
const lockedIp = (min) => `Too many sign-in attempts from this computer or network. Wait ${min} minute${min === 1 ? '' : 's'} and try again.`;
const minutesLeft = (list) => Math.max(1, Math.ceil(((list[0] || Date.now()) + WINDOW_MS - Date.now()) / 60000));
const LOGO = (() => { try { return fs.readFileSync(`${APP}/dist/logo.svg`, 'utf8'); } catch { return ''; } })();

const log = (msg) => console.log(`${new Date().toISOString()} ${msg}`);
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

/** The name as typed -> the account name: people used to Windows type CORP\\john.smith or john.smith@corp.example.com;
 *  the VM knows them as john.smith (paas ad: sssd with bare names), so the domain part is dropped. Lower case. */
function normalName(raw) {
  let n = String(raw || '').trim();
  if (n.includes('\\')) n = n.slice(n.lastIndexOf('\\') + 1);
  if (n.includes('@')) n = n.slice(0, n.indexOf('@'));
  return n.toLowerCase();
}

let adCache = { t: 0, domain: '' }; // /etc/paas/ad/.applied.json (paas ad apply): the sign-in page names the domain
function adDomain() {
  if (Date.now() - adCache.t >= 60000) {
    let domain = '';
    try { domain = String(JSON.parse(fs.readFileSync(`${ETC}/ad/.applied.json`, 'utf8')).domain || ''); } catch { /* no AD */ }
    adCache = { t: Date.now(), domain };
  }
  return adCache.domain;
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

/** The account's uid (cached: it does not change while the gate runs). */
const uids = new Map();
async function uidOf(user) {
  if (!uids.has(user)) {
    const out = await run('id', ['-u', '--', user]);
    if (!out || !/^\d+$/.test(out.trim())) return null;
    uids.set(user, Number(out.trim()));
  }
  return uids.get(user);
}

/** Is the socket listening on the user's port the user's own? 'ok', 'none' or 'foreign' (logged). One read of /proc
 * per check; an 'ok' is trusted for 1 s so a page's burst of requests reads /proc once. */
const owned = new Map(); // user -> { port, t }
async function portOwner(user, port) {
  const c = owned.get(user);
  if (c && c.port === port && Date.now() - c.t < 1000) return 'ok';
  const uid = await uidOf(user);
  let texts;
  try {
    texts = [await fs.promises.readFile('/proc/net/tcp', 'utf8'), await fs.promises.readFile('/proc/net/tcp6', 'utf8').catch(() => '')];
  } catch (e) { log(`cannot read /proc/net/tcp (${e.code}): not using paas-ui@${user}`); return 'foreign'; }
  const state = uid === null ? 'foreign' : listenerState(texts, port, uid);
  if (state === 'ok') owned.set(user, { port, t: Date.now() }); else owned.delete(user);
  if (state === 'foreign') log(`port ${port} of paas-ui@${user} is held by another account (or the uid is unknown): not using it`);
  return state;
}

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
      if (!port) return null;
      let own = await portOwner(user, port);
      if (own === 'foreign') return null;
      if (own === 'ok' && await healthy(port)) return port;
      log(`starting paas-ui@${user}`);
      await run('systemctl', ['reset-failed', `paas-ui@${user}`]); // a person asking: past the unit's crash-loop limit too
      await run('systemctl', ['start', `paas-ui@${user}`], 30000);
      for (const end = Date.now() + 60000; Date.now() < end; await sleep(100)) { // ~0.4 s to boot: answer as soon as it is up
        own = await portOwner(user, port);
        if (own === 'foreign') return null;
        if (own === 'ok' && await healthy(port)) return port;
      }
      log(`paas-ui@${user} did not answer /health within 60 s`);
      return null;
    })().finally(() => starting.delete(user)));
  }
  return starting.get(user);
}

/** The instance checks the password again, as its own user, and hands out the browser's token. The password goes only
 * to a port the user's own account listens on. */
const instanceLogin = async (port, username, password) => ((await portOwner(username, port)) !== 'ok' ? { status: 502, token: null } : new Promise((resolve) => {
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
}));

/** A socket to the user's instance if it is running now, else null (never starts it). */
async function reachUpstream(user) {
  const port = instancePort(user);
  if (!port) return null;
  if ((await portOwner(user, port)) !== 'ok') return null; // never another account's listener
  return new Promise((resolve) => {
    const s = net.connect(port, '127.0.0.1');
    s.once('connect', () => resolve(s.setNoDelay(true).on('error', () => {}))).once('error', () => resolve(null));
  });
}

/** A socket to the user's instance, starting the instance when it is not running (crash, reboot, stopped). */
async function connectUpstream(user) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const port = attempt ? await ensureInstance(user) : instancePort(user);
    if (!port) return null;
    const own = await portOwner(user, port); // never send the cookie, token or a request to another account's listener
    if (own === 'foreign') return null;
    if (own === 'none') continue;
    const sock = await new Promise((resolve) => {
      const s = net.connect(port, '127.0.0.1');
      s.once('connect', () => resolve(s)).once('error', () => resolve(null));
    });
    if (sock) return sock.setNoDelay(true).on('error', () => { /* the request or pipe using it reports it */ }); // streamed tokens go out at once
    owned.delete(user);
  }
  return null;
}

// ---- a hung instance: no answer to a request within UPSTREAM_WAIT_MS and /health fails twice -> restart it ----------

const UPSTREAM_WAIT_MS = Math.max(10, Number(process.env.GATE_UPSTREAM_WAIT_SECONDS || 60) || 60) * 1000;
const hungChecks = new Map(); // user -> promise: true when the instance was restarted (one check per user at a time)
function instanceHung(user) {
  if (!hungChecks.has(user)) {
    hungChecks.set(user, (async () => {
      const port = instancePort(user);
      for (let i = 0; i < 2; i++) {
        if (port && await healthy(port)) return false; // only slow: keep waiting
        if (!i) await sleep(5000);
      }
      log(`paas-ui@${user} answered nothing for ${UPSTREAM_WAIT_MS / 1000} s and failed /health twice: restarting it`);
      owned.delete(user);
      dropPool(user);
      await run('systemctl', ['reset-failed', `paas-ui@${user}`]);
      await run('systemctl', ['restart', `paas-ui@${user}`], 60000);
      return true;
    })().finally(() => hungChecks.delete(user)));
  }
  return hungChecks.get(user);
}
const HUNG = 'Your workspace stopped answering, so it is being restarted. Wait a moment, then reload the page.';
function sendHung(req, res) {
  if (/text\/html/.test(req.headers.accept || '')) {
    send(res, 503, 'text/html; charset=utf-8', `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Restarting - ${esc(BRAND)}</title><p style="font:16px/1.5 system-ui,sans-serif;max-width:32rem;margin:15vh auto;padding:0 16px">${HUNG}</p>`);
  } else sendJson(res, 503, { error: HUNG });
}

// ---- idle stop: an instance nobody uses gives its RAM back; the next request starts it again (connectUpstream) ----

const lastSeen = new Map(); // user -> time of the last forwarded request
const openSockets = new Map(); // user -> Set of { lastUsed } for each open upgraded (WebSocket) connection
// What the idle sweep counts as "in use": a socket the browser sent something on (anything but a pong) within the idle
// time. A visible chat tab checks its socket every 25 s; a hidden one sends nothing, so a tab left open overnight no
// longer keeps a whole workspace (~430 MB) running. A running claude still always does (hasClaude), and so does any
// other socket (a Shell tab may run a long build with nobody typing).
const sockets = { get: (u) => [...(openSockets.get(u) || [])].filter((s) => !s.chat || Date.now() - s.lastUsed <= IDLE_MS).length };
const touch = (user) => lastSeen.set(user, Date.now());

// a running Claude Code (or omp) of that user: the native binary (comm "claude") or the npm install (node
// .../claude-code/cli.js); pgrep exit 1 = none; any other failure counts as "running" (do not stop). Or an omp-host
// replying to a web-UI chat (ompBusy: it runs as bun .../omp-host.ts and stays up idle, so only its busy marker counts).
// paas-user refresh asks the same (engine_running) before restarting an instance for an update
const hasClaude = async (user) => {
  const pgrep = await new Promise((resolve) =>
    execFile('pgrep', ['-u', user, '-f', '(^|/)(claude|omp)( |$)|claude-code/cli\\.js'], { timeout: 5000 }, (err) => resolve(!err || (err.code !== 1 && err.code !== 2)))); // exit 2: no such user (deleted from the directory)
  if (pgrep) return true;
  const pw = ((await run('getent', ['passwd', user])) || '').trim().split(':');
  return Boolean(pw[5]) && ompBusy(`${pw[5]}/.omp/run`, Number(pw[2]));
};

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
      lastSeen.delete(u);
      await run('systemctl', ['stop', `paas-ui@${u}`], 30000);
      owned.delete(u); // after the stop: a request during it must not leave a stale "ok" behind
      dropPool(u); // its idle pooled connections went with it
    }
  } finally { sweeping = false; }
}

// ---- people removed from the directory, or from every allowed group -------------------------------------------
// At an AD site nobody runs `paas user lock`: the directory team deletes the account or takes it out of the group.
// Every 5 minutes each account with a UI is checked; one that is gone (while the directory answers) or no longer in an
// allowed group is locked the way paas-user lock does it (<user>.locked: the cookie stops working, schedules and
// webhooks stop), its UI and run host are stopped and its open sockets closed. The lock says "auto:", so the person
// gets back in by signing in again once they are allowed again (paas user unlock also works).
const AUTO_LOCK = 'auto: no longer allowed to sign in (removed from the directory or from every allowed group)';
async function directoryAnswers() { // one allowed directory group resolves (with only local groups: always)
  const groups = allowedGroups().filter((g) => g !== 'paas-users');
  if (!groups.length) return true;
  for (const g of groups) if (await run('getent', ['group', g])) return true;
  return false;
}
async function revokeIfGone(user) {
  if (user === 'root' || !USER_RE.test(user) || fs.existsSync(`${ETC}/users/${user}.locked`)) return;
  if (await run('getent', ['passwd', user])) { if (!(await run('id', ['-nG', '--', user])) || await allowed(user)) return; } // id failing: unknown
  else if (!(await directoryAnswers())) return; // sssd / AD unreachable: unknown is not "removed"
  else if (await run('getent', ['passwd', user])) return; // came back while we asked
  log(`${user} is no longer allowed to sign in (account gone or in no allowed group): locking, stopping paas-ui@${user}`);
  try { fs.writeFileSync(`${ETC}/users/${user}.locked`, `${AUTO_LOCK}\n`); } catch (e) { log(`cannot lock ${user}: ${e.message}`); }
  for (const s of openSockets.get(user) || []) try { s.socket?.destroy(); } catch { /* gone */ }
  await gitLogin(user, null); // a kept git password is forgotten
  await run('systemctl', ['stop', `paas-ui@${user}`, `paas-runner@${user}.socket`, `paas-runner@${user}.service`], 30000);
  lastSeen.delete(user);
  owned.delete(user);
  dropPool(user);
}
let revoking = false;
async function revokeSweep() {
  if (revoking) return;
  revoking = true;
  try {
    let names = [];
    try { names = fs.readdirSync(`${ETC}/users`).filter((f) => f.endsWith('.env')).map((f) => f.slice(0, -4)); } catch { /* none */ }
    for (const u of names) await revokeIfGone(u);
  } catch (e) { log(`allowed-check sweep: ${e.message}`); } finally { revoking = false; }
}
const isLocked = (user) => fs.existsSync(`${ETC}/users/${user}.locked`);
const autoLocked = (user) => { try { return fs.readFileSync(`${ETC}/users/${user}.locked`, 'utf8').startsWith('auto:'); } catch { return false; } };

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

// ---- pages -----------------------------------------------------------------------------------------------------

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const signInPage = (error, username = '') => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark">
<title>Sign in - ${esc(BRAND)}</title><style>
/* "Prism Console" (DESIGN-DIRECTION.md), the same tokens as the app shell: ink-tinted L0 floor with faint grain, one L2 card
   with the 2px spectrum hairline on its top edge, inputs in a well, one gradient button. Light first, dark by the OS. */
:root{--g:linear-gradient(120deg,#a78bfa 0%,#818cf8 30%,#60a5fa 55%,#22d3ee 80%,#34d399 100%);
--l0:#ececf1;--card:#fff;--well:#fff;--line:#dcdce4;--edge:#80849a;--t1:#15161f;--t2:#454859;--t3:#5f6275;
--pri:#5b3fd6;--acc:#e7e7ee;--bad:185 28 28;--warn:154 74 7;--tint:.08;--grain:.025;--ease:cubic-bezier(.2,.7,.3,1);
--e2:0 1px 2px rgb(30 27 75/.06),0 8px 24px -10px rgb(30 27 75/.18);--btn-sh:inset 0 1px 0 rgb(255 255 255/.35),0 6px 16px -8px rgb(129 140 248/.55)}
@media(prefers-color-scheme:dark){:root{--l0:#0b0c14;--card:#161926;--well:#0b0c14;--line:#272b3d;--edge:#626a8c;
--t1:#e9ebf5;--t2:#a9aec6;--t3:#8c92ae;--pri:#b4a5ff;--acc:#23283a;--bad:248 113 113;--warn:251 191 36;--tint:.12;--grain:.035;
--e2:inset 0 1px 0 rgb(255 255 255/.05),0 10px 30px -12px rgb(0 0 0/.6);--btn-sh:inset 0 1px 0 rgb(255 255 255/.35)}}
*{box-sizing:border-box}
html{background:var(--l0)}
body{margin:0;min-height:100vh;min-height:100dvh;display:flex;align-items:center;justify-content:center;padding:24px 16px;
font:14px/20px Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;letter-spacing:-.003em;color:var(--t1);
-webkit-font-smoothing:antialiased;background:var(--l0)}
body::before{content:"";position:fixed;inset:0;pointer-events:none;opacity:calc(var(--grain)/.035);background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='128' height='128'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 .035 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")}
main{position:relative;width:100%;max-width:416px}
.card{position:relative;overflow:hidden;margin:0;padding:28px 28px 22px;border-radius:14px;background:var(--card);
border:1px solid var(--line);box-shadow:var(--e2)}
.card::before{content:"";position:absolute;left:0;right:0;top:0;height:2px;background:var(--g)}
.head{display:flex;align-items:center;gap:12px;margin-bottom:20px}
.logo{flex:none;width:40px;height:40px;border-radius:10px;overflow:hidden}.logo svg{display:block;width:40px;height:40px}
.name{min-width:0}
h1{margin:0;font-size:17px;line-height:22px;font-weight:600;letter-spacing:-.012em;color:var(--t1)}
p.tag{margin:2px 0 0;font-size:13px;line-height:18px;color:var(--t2)}
p.sub{margin:0 0 16px;padding-top:16px;border-top:1px solid var(--line);font-size:13px;line-height:18px;color:var(--t2)}
label{display:block;margin:14px 0 6px;font-size:13px;line-height:18px;font-weight:500;color:var(--t1)}
label:first-of-type{margin-top:0}
input{display:block;width:100%;height:42px;padding:0 12px;border-radius:10px;border:1px solid var(--edge);background:var(--well);
color:var(--t1);font:inherit;font-size:16px;letter-spacing:0;outline:none;transition:border-color .12s var(--ease),box-shadow .12s var(--ease)}
input:hover{border-color:var(--t2)}
input:focus,input:focus-visible{border-color:var(--pri);box-shadow:0 0 0 3px color-mix(in srgb,var(--pri) 24%,transparent);outline:none}
input[aria-invalid="true"]{border-color:rgb(var(--bad))}
input[aria-invalid="true"]:focus{box-shadow:0 0 0 3px rgb(var(--bad)/.22)}
.pw{position:relative}.pw input{padding-right:68px}
button{font-family:inherit;cursor:pointer;touch-action:manipulation}
button:focus-visible{outline:2px solid var(--pri);outline-offset:2px}
button.eye{position:absolute;right:5px;top:5px;height:32px;min-width:52px;padding:0 10px;border:0;border-radius:8px;background:none;
color:var(--t2);font-size:12.5px;font-weight:600;letter-spacing:.01em;transition:background-color .12s var(--ease),color .12s var(--ease)}
button.eye:hover{background:var(--acc);color:var(--t1)}
button.eye:focus-visible{outline-offset:0}
small{display:flex;align-items:center;gap:6px;margin-top:6px;color:rgb(var(--warn));font-size:12px;line-height:16px;font-weight:500}
small[hidden]{display:none}
.err{display:flex;gap:8px;align-items:flex-start;margin:0 0 16px;padding:10px 12px;border-radius:10px;
background:rgb(var(--bad)/var(--tint));border:1px solid rgb(var(--bad)/.28);color:rgb(var(--bad));font-size:13px;line-height:18px;font-weight:500}
.err.lock{background:rgb(var(--warn)/var(--tint));border-color:rgb(var(--warn)/.3);color:rgb(var(--warn))}
.g{flex:none;font-size:11px;line-height:18px}
button#go{display:block;width:100%;height:42px;margin-top:22px;padding:0 16px;border:0;border-radius:10px;background:var(--g);
color:#0b0d1a;font-weight:600;font-size:15px;line-height:1.2;box-shadow:var(--btn-sh);
transition:filter .12s var(--ease),transform .08s var(--ease)}
button#go:hover{filter:brightness(1.06)}button#go:active{transform:scale(.98)}
button#go:disabled{cursor:progress;filter:saturate(.7);opacity:.85;transform:none}
.slow{margin:12px 0 0;color:var(--t2);font-size:13px;line-height:18px}
.foot{margin:18px -28px 0;padding:14px 28px 0;border-top:1px solid var(--line);color:var(--t3);font-size:12px;line-height:16px;
display:flex;align-items:center;gap:8px}
.foot::before{content:"";width:6px;height:6px;border-radius:50%;background:var(--pri)}
@media(max-width:440px){body{align-items:flex-start;padding-top:max(40px,8vh)}.card{padding:24px 20px 18px}.foot{margin:18px -20px 0;padding:14px 20px 0}}
@media(pointer:coarse){input,button#go{height:44px}button.eye{top:6px}}
@media(prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}</style></head><body><main>
<form class="card" method="post" action="/paas-gate/login" aria-labelledby="t"><div class="head"><div class="logo" aria-hidden="true">${LOGO}</div>
<div class="name"><h1 id="t">${esc(BRAND)}</h1>${TAGLINE ? `<p class="tag">${esc(TAGLINE)}</p>` : ''}</div></div>
<p class="sub">${adDomain() ? `Sign in with your ${esc(adDomain())} account: just your name, no domain` : "Sign in with this VM's account"}</p>${error ? `<p class="err${/^Too many/.test(error) ? ' lock' : ''}" id="err" role="alert" aria-live="assertive"><span class="g" aria-hidden="true">${/^Too many/.test(error) ? '&#9632;' : '&#9650;'}</span><span>${esc(error)}</span></p>` : ''}
<label for="u">Username</label><input id="u" name="username" value="${esc(username)}" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" required ${username ? '' : 'autofocus'} ${error ? 'aria-describedby="err"' : ''}>
<label for="p">Password</label><div class="pw"><input id="p" name="password" type="password" autocomplete="current-password" required ${username ? 'autofocus' : ''} ${error ? `aria-describedby="err"${/^Too many/.test(error) ? '' : ' aria-invalid="true"'}` : ''}>
<button type="button" class="eye" id="eye" aria-label="Show password" aria-pressed="false">Show</button></div>
<small id="caps" role="status" hidden><span aria-hidden="true">&#9632;</span>Caps Lock is on</small>
<button type="submit" id="go">Sign in</button><p class="slow" id="slow" role="status" hidden>Still working. A first sign-in can take up to a minute while your workspace starts.</p>
<div class="foot">Runs on this VM</div></form></main>
<noscript><style>.pw button,#caps{display:none}</style></noscript>
<script>try{localStorage.removeItem('auth-token')}catch(e){}
var f=document.querySelector('form'),b=document.getElementById('go'),p=document.getElementById('p'),e=document.getElementById('eye'),
c=document.getElementById('caps'),w=document.getElementById('slow'),t;
f.addEventListener('submit',function(){p.type='password';b.disabled=true;b.textContent='Signing in…';b.setAttribute('aria-busy','true');
t=setTimeout(function(){w.hidden=false},4000)});
addEventListener('pageshow',function(v){if(v.persisted){clearTimeout(t);b.disabled=false;b.textContent='Sign in';b.removeAttribute('aria-busy');w.hidden=true}});
e.onclick=function(){var s=p.type==='password';p.type=s?'text':'password';e.textContent=s?'Hide':'Show';e.setAttribute('aria-pressed',s);
e.setAttribute('aria-label',(s?'Hide':'Show')+' password')};
/* Caps Lock warning only when two signals agree: the browser's Caps Lock state and the case of the letter typed
   against Shift. Either one alone was wrong: getModifierState through some RDP / VDI clients, and the letter's case
   when the client does not pass Shift (a capital typed with Shift read as Caps Lock). Hidden until a key proves it. */
var mod=function(k){return k.getModifierState?k.getModifierState('CapsLock'):null};
p.onkeydown=function(k){var ch=k.key||'';if(ch.length!==1||ch.toLowerCase()===ch.toUpperCase())return;
var byCase=(ch!==ch.toLowerCase())!==k.shiftKey,m=mod(k);c.hidden=!(byCase&&m!==false)};
p.onkeyup=function(k){if(k.key==='CapsLock'&&mod(k)===false)c.hidden=true};p.onblur=function(){c.hidden=true};
/* a link with #... (a shared chat) survives the sign-in: the form posts to an address with it, the signed-in page goes on to / with it */if(location.hash&&/^#[A-Za-z0-9_=.-]{1,200}$/.test(location.hash))f.action='/paas-gate/login'+location.hash;
</script></body></html>`;

const signedInPage = (token) => '<!doctype html><meta charset="utf-8"><title>Signing in - ' + esc(BRAND) + '</title><script>'
  + `localStorage.setItem('auth-token', ${JSON.stringify(token).replace(/</g, '\\u003c')});var L=/^#paas-live=([A-Za-z0-9_-]{32})$/.exec(location.hash);location.replace('/'+(L?'paas-gate/live/'+L[1]:/^#[A-Za-z0-9_=.-]{1,200}$/.test(location.hash)?location.hash:''));</script>`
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
  const username = normalName(rawName); // CORP\\name and name@domain -> name; sssd (case_sensitive = false) takes any case
  const valid = USER_RE.test(username);
  const fail = async (status, msg, why, retryMin) => {
    log(`sign-in failed user=${valid ? username : `(invalid: ${JSON.stringify(rawName.slice(0, 64))})`} ip=${ip}${why ? ` (${why})` : ''}`);
    if (status === 401) await sleep(Math.max(0, FAIL_MS - (Date.now() - started)));
    if (retryMin) res.setHeader('retry-after', String(retryMin * 60));
    if (asJson) sendJson(res, status, { error: msg }); else sendPage(res, status, msg, valid ? username : '');
  };
  if (!valid || !password) return fail(401, BAD, valid ? 'empty password' : 'name not valid');
  const key = `${username}|${ip}`;
  const overLimit = () => {
    const attempts = recent(key);
    if (attempts.length >= MAX_FAILURES) return fail(429, lockedUser(minutesLeft(attempts)), 'locked', minutesLeft(attempts));
    const perIp = recent(ip);
    return perIp.length >= MAX_IP_FAILURES ? fail(429, lockedIp(minutesLeft(perIp)), 'address limit', minutesLeft(perIp)) : null;
  };
  const refused = overLimit();
  if (refused) return refused;
  for (const end = Date.now() + BUSY_WAIT_MS; (busy.get(ip) || 0) >= MAX_IP_BUSY && Date.now() < end;) await sleep(150); // queue
  if ((busy.get(ip) || 0) >= MAX_IP_BUSY) return fail(503, 'Many people are signing in right now. Try again in a moment.', 'address busy');
  const late = overLimit(); // asked again: others may have failed while this one waited in the queue
  if (late) return late;
  recent(key).push(Date.now()); // counted while it runs, so parallel guesses cannot get around the limit
  recent(ip).push(Date.now());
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
  if (autoLocked(username)) { // locked by the allowed-check sweep, allowed again now
    try { fs.unlinkSync(`${ETC}/users/${username}.locked`); log(`${username} is allowed again: auto lock removed`); } catch { /* gone */ }
  }
  if (isLocked(username)) { // paas user lock: a directory password still works, so say it here (only to who knows it)
    recent(key).pop();
    recent(ip).pop();
    return fail(403, 'This account is locked. Ask the administrator of this VM to unlock it.', 'locked by root');
  }
  await gitLogin(username, password); // refreshed at every sign-in (a password changed in AD is picked up here)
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
  res.setHeader('set-cookie', newCookie(username));
  if (asJson) sendJson(res, 200, r.body); else send(res, 200, 'text/html; charset=utf-8', signedInPage(r.token));
}

// ---- forwarding ------------------------------------------------------------------------------------------------

const DROP = ['cookie', 'x-forwarded-for', 'x-forwarded-proto', 'x-forwarded-host'];
function forwardHeaders(req) {
  const h = {};
  const drop = hopHeaders(req.headers.connection);
  for (const k of DROP) drop.add(k);
  for (const [k, v] of Object.entries(req.headers)) if (!drop.has(k)) h[k] = v;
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

// One keep-alive pool of connections to each person's instance. Before, every request opened its own TCP connection
// and left a TIME_WAIT socket behind (54,000 after two 15 s bursts of 20 people; a busy page can run a host out of
// ports). A new connection still goes through connectUpstream, so a stopped instance is started on demand as before.
const pools = new Map(); // user -> http.Agent
function poolOf(user) {
  let agent = pools.get(user);
  if (!agent) {
    agent = new http.Agent({ keepAlive: true, maxFreeSockets: 8, scheduling: 'lifo' });
    agent.createConnection = (_options, done) => {
      connectUpstream(user).then((s) => done(s ? null : Object.assign(new Error('instance not running'), { code: 'ENOINSTANCE' }), s || undefined), done);
    };
    pools.set(user, agent);
  }
  return agent;
}
/** A stopped or restarted instance: forget its idle connections (a request in flight keeps its own until it ends). */
function dropPool(user) {
  const agent = pools.get(user);
  if (!agent) return;
  pools.delete(user);
  for (const list of Object.values(agent.freeSockets)) for (const s of list) s.destroy();
}

async function proxy(req, res, user) {
  touch(user);
  res.on('close', () => touch(user)); // a long download or chat stream counts until it ends
  const headers = forwardHeaders(req);
  const bodiless = retryable(req.method, req.headers, true, 'ECONNRESET'); // a GET/HEAD without a body: safe to send twice
  let up = null;
  let waiting = null;
  let gaveUp = false;
  // the clock starts once the whole request is sent (a long upload is not a hang); a slow but healthy instance is waited for
  const wait = (mine) => {
    clearTimeout(waiting);
    waiting = setTimeout(async () => {
      if (res.headersSent || res.destroyed) return;
      if (!(await instanceHung(user))) { if (!res.headersSent && !res.destroyed) wait(mine); return; }
      if (res.headersSent || res.destroyed) return;
      gaveUp = true;
      sendHung(req, res);
      mine.destroy();
    }, UPSTREAM_WAIT_MS);
  };
  res.on('close', () => { clearTimeout(waiting); if (!res.writableFinished && up) up.destroy(); });
  const forward = (again) => {
    up = http.request({ host: '127.0.0.1', port: instancePort(user) || 0, method: req.method, path: req.url, headers, agent: poolOf(user) }, (ur) => {
      clearTimeout(waiting); // headers came: a stream may now run as long as it likes
      answer(req, res, ur);
    });
    const mine = up;
    mine.on('finish', () => wait(mine));
    mine.on('error', (e) => {
      clearTimeout(waiting);
      if (gaveUp) return;
      // a pooled connection the instance closed just as it was reused: once more, on a new connection
      if (again && retryable(req.method, req.headers, mine.reusedSocket, e.code) && !res.headersSent && !res.destroyed) return forward(false);
      if (res.headersSent) res.destroy();
      else if (e.code === 'ENOINSTANCE') sendJson(res, 502, { error: 'Your workspace did not start. Try again in a minute.' });
      else sendJson(res, 502, { error: 'Your workspace stopped answering' });
    });
    if (bodiless) mine.end(); else req.pipe(mine); // streamed: uploads
  };
  forward(true);
}

/** The instance's answer to the browser: hop-by-hop headers dropped, compressed on the way when worth it. */
function answer(req, res, ur) {
  const h = { ...ur.headers };
  for (const k of hopHeaders(ur.headers.connection)) delete h[k];
  const mine = res.getHeader('set-cookie');   // the gate's own (sign-out clears its cookie): kept beside the instance's
  if (mine) h['set-cookie'] = [].concat(mine, h['set-cookie'] || []);
  const enc = req.method !== 'HEAD' && ur.statusCode >= 200 && ur.statusCode < 300 && ur.statusCode !== 204 && !h['content-encoding']
    && !h['content-range'] && compressible(h['content-type']) && !(Number(h['content-length']) < 1024) ? pickEncoding(req.headers['accept-encoding']) : null;
  if (!enc) {
    res.writeHead(ur.statusCode, h);
    ur.pipe(res); // streamed: chat, downloads (pipe waits for a slow browser: nothing piles up here)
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
}

function upgrade(req, socket, head) {
  socket.on('error', () => socket.destroy());
  const live = /^\/paas-gate\/live\/([A-Za-z0-9_-]{32})\/ws$/.exec(req.url.split('?')[0]);
  if (live) return liveUpgrade(req, socket, head, live[1]);
  const user = sessionUser(req);
  if (!user) return socket.end('HTTP/1.1 401 Unauthorized\r\nContent-Length: 0\r\nConnection: close\r\n\r\n');
  touch(user);
  // bg=1: a hidden tab reconnecting. It may join a running workspace, but it does not start a stopped one (that would
  // undo the idle stop); the tab connects for real when it is shown again.
  const background = /[?&]bg=1(&|$)/.test(req.url);
  (background ? reachUpstream(user) : connectUpstream(user)).then((up) => {
    if (!up && background) return socket.end('HTTP/1.1 503 Service Unavailable\r\nContent-Length: 0\r\nConnection: close\r\n\r\n');
    if (!up) return socket.end('HTTP/1.1 502 Bad Gateway\r\nContent-Length: 0\r\nConnection: close\r\n\r\n');
    if (socket.destroyed) return up.destroy();
    const h = { ...forwardHeaders(req), connection: 'Upgrade', upgrade: req.headers.upgrade };
    let raw = `${req.method} ${req.url} HTTP/1.1\r\n`;
    for (const [k, v] of Object.entries(h)) for (const one of [].concat(v)) raw += `${k}: ${one}\r\n`;
    up.write(`${raw}\r\n`);
    if (head.length) up.write(head);
    socket.setNoDelay(true);
    const mine = { lastUsed: Date.now(), chat: req.url.split('?')[0] === '/ws', socket };
    if (!openSockets.has(user)) openSockets.set(user, new Set());
    openSockets.get(user).add(mine);
    // a browser frame starts with 0x81/0x82 (text/binary) or 0x01/0x02/0x00 (fragments); 0x8A is a pong to the
    // instance's own 30 s ping, which says nothing about a person being there
    socket.on('data', (chunk) => { if (chunk[0] !== 0x8A) { mine.lastUsed = Date.now(); touch(user); } });
    let counted = true;
    const close = () => {
      if (counted) {
        counted = false;
        openSockets.get(user)?.delete(mine);
        if (!openSockets.get(user)?.size) openSockets.delete(user);
        touch(user);
      }
      up.destroy();
      socket.destroy();
    };
    up.on('close', close);
    socket.on('close', close);
    up.pipe(socket).pipe(up);
  }).catch((e) => { log(`error upgrade ${req.url.split('?')[0]}: ${e.message}`); socket.destroy(); });
}

// ---- live shared chats (docs/LIVE-SHARE.md) ------------------------------------------------------------------------
// The owner of a chat names colleagues who may watch it (or also send into it) while it runs. The gate keeps the
// shares (/etc/paas/live/<id>.json, root only), checks each colleague's cookie against them, and pipes their socket to
// the one WebSocket of the owner's instance that serves one session (/paas-live). Revoke or expiry closes it at once.
const LIVE_DIR = process.env.PAAS_LIVE_DIR || `${ETC}/live`;
const VIEWER = process.env.PAAS_LIVE_VIEWER || `${__dirname}/live-viewer.html`;
const liveConns = new Map(); // share id -> Set of { viewer, role, since, close }

function readShare(id) {
  if (!LIVE_ID_RE.test(id || '')) return null;
  let s;
  try {
    const fd = fs.openSync(`${LIVE_DIR}/${id}.json`, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
    try { s = JSON.parse(fs.readFileSync(fd, 'utf8')); } finally { fs.closeSync(fd); }
  } catch { return null; }
  if (!s || s.id !== id || !USER_RE.test(s.owner || '')) return null;
  if (typeof s.expires === 'number' && !(s.expires > Date.now() / 1000)) { removeShare(id); return null; } // older shares had an expiry; new ones last until revoked
  return s;
}
function writeShare(s) {
  fs.mkdirSync(LIVE_DIR, { recursive: true, mode: 0o700 });
  const tmp = `${LIVE_DIR}/.${s.id}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(s), { mode: 0o600 });
  fs.renameSync(tmp, `${LIVE_DIR}/${s.id}.json`);
}
function removeShare(id) {
  try { fs.unlinkSync(`${LIVE_DIR}/${id}.json`); } catch { /* gone already */ }
  closeLive(id);
}
function ownerShares(owner) {
  let names = [];
  try { names = fs.readdirSync(LIVE_DIR); } catch { return []; }
  return names.filter((f) => f.endsWith('.json')).map((f) => readShare(f.slice(0, -5))).filter((s) => s && s.owner === owner);
}
/** Close the sockets of a share: everyone (name undefined) or one person. */
function closeLive(id, name) {
  for (const c of liveConns.get(id) || []) if (name === undefined || c.viewer === name) c.close();
}
const online = (id) => [...(liveConns.get(id) || [])].map((c) => ({ name: c.viewer, role: c.role, since: c.since }));
const shareView = (s) => ({ ...s, url: `/paas-gate/live/${s.id}`, online: online(s.id) });

/** The owner's instance secret (JWT_SECRET in /etc/paas/users/<owner>.env): the /paas-live handshake is signed with it. */
function instanceSecret(owner) {
  try { return (/^JWT_SECRET=(\S+)$/m.exec(fs.readFileSync(envPath(owner), 'utf8')) || [])[1] || null; } catch { return null; }
}

// every 15 s: sockets whose share expired, was removed, or no longer names that person are closed, and those of a
// locked owner or viewer (paas user lock, or removed from the directory)
setInterval(() => {
  for (const [id, set] of liveConns) {
    const s = readShare(id);
    for (const c of [...set]) if (!s || isLocked(s.owner) || isLocked(c.viewer) || (c.viewer !== s.owner && s.people[c.viewer] !== c.role)) c.close();
  }
}, Math.max(1, Number(process.env.GATE_LIVE_CHECK_S || 15) || 15) * 1000).unref();

/** People who share a group with this person: their groups minus the sign-in groups (everyone is in those) and any
 * group of more than 200 members (Domain Users and the like). Cached 60 s per person. */
const mateCache = new Map(); // user -> { t, set }
async function teammates(user) {
  const c = mateCache.get(user);
  if (c && Date.now() - c.t < 60000) return c.set;
  const set = new Set();
  const signIn = new Set(allowedGroups());
  const groups = ((await run('id', ['-Gn', user])) || '').trim().split(/\s+/).filter((g) => g && g !== user && !signIn.has(g.toLowerCase()));
  for (const g of groups.slice(0, 30)) {
    const members = (((await run('getent', ['group', g])) || '').trim().split(':')[3] || '').split(',').filter(Boolean);
    if (members.length > 200) continue;
    for (const m of members) if (m.toLowerCase() !== user) set.add(m.toLowerCase());
  }
  mateCache.set(user, { t: Date.now(), set });
  return set;
}
const wantsJson = (req) => /application\/json/.test(req.headers['content-type'] || '');

async function liveApi(req, res, user, path) {
  const post = req.method === 'POST';
  if (!post && path === '/paas-gate/live-people') {
    // everyone who has signed in here before (not locked, not me); teammates (people in a group of mine that is not a
    // sign-in group and not huge) first. Any other sign-in name can still be typed in the Share menu.
    let names = [];
    try { names = fs.readdirSync(`${ETC}/users`); } catch { /* none */ }
    const mates = await teammates(user);
    const people = names.filter((f) => f.endsWith('.env')).map((f) => f.slice(0, -4))
      .filter((n) => n !== user && USER_RE.test(n) && !fs.existsSync(`${ETC}/users/${n}.locked`))
      .map((name) => ({ name, team: mates.has(name) }))
      .sort((a, b) => (b.team - a.team) || a.name.localeCompare(b.name));
    return sendJson(res, 200, { people });
  }
  if (!post && path === '/paas-gate/live') {
    const q = new URL(req.url, 'http://x').searchParams.get('session');
    return sendJson(res, 200, { shares: ownerShares(user).filter((s) => !q || s.sessionId === q).map(shareView) });
  }
  if (post && path === '/paas-gate/live') {
    if (!wantsJson(req)) return sendJson(res, 415, { error: 'JSON only' });
    let b;
    try { b = JSON.parse(await readBody(req, 64 * 1024) || 'null'); } catch { b = null; }
    if (!b || typeof b.sessionId !== 'string' || !SESSION_ID_RE.test(b.sessionId)) return sendJson(res, 400, { error: 'sessionId missing or invalid' });
    const people = {};
    for (const [name, role] of Object.entries(b.people && typeof b.people === 'object' ? b.people : {})) {
      const n = String(name).toLowerCase();
      if (!USER_RE.test(n) || n === user) return sendJson(res, 400, { error: `not a person: ${name}` });
      if (role !== 'watch' && role !== 'send') return sendJson(res, 400, { error: `role must be watch or send: ${name}` });
      people[n] = role;
    }
    if (Object.keys(people).length > 50) return sendJson(res, 400, { error: 'at most 50 people' });
    const now = Math.floor(Date.now() / 1000);
    const old = ownerShares(user).find((s) => s.sessionId === b.sessionId);
    const s = old || { id: crypto.randomBytes(24).toString('base64url'), owner: user, sessionId: b.sessionId, created: now };
    s.title = String(b.title || s.title || '').slice(0, 200);
    s.people = people; // the list sent is the whole list: people left out lose access now
    s.expires = null; // a share lasts until the owner revokes it or stops sharing (the user's choice, 2026-12-14)
    writeShare(s);
    for (const c of liveConns.get(s.id) || []) if (c.viewer !== user && people[c.viewer] !== c.role) c.close();
    log(`live share ${s.id.slice(0, 6)} owner=${user} session=${s.sessionId} people=${Object.entries(people).map(([n, r]) => `${n}:${r}`).join(',') || '-'}`);
    return sendJson(res, 200, { share: shareView(s) });
  }
  const m = /^\/paas-gate\/live\/([A-Za-z0-9_-]{32})(\/info|\/revoke)?$/.exec(path);
  if (!m) return sendJson(res, 404, { error: 'not found' });
  const s = readShare(m[1]);
  if (post && m[2] === '/revoke') {
    if (!wantsJson(req)) return sendJson(res, 415, { error: 'JSON only' });
    if (!s || s.owner !== user) return sendJson(res, 404, { error: 'no such share' });
    let b;
    try { b = JSON.parse(await readBody(req, 4096) || '{}'); } catch { b = {}; }
    if (b && typeof b.name === 'string' && b.name) {
      delete s.people[b.name];
      writeShare(s);
      closeLive(s.id, b.name);
    } else removeShare(s.id);
    log(`live share ${s.id.slice(0, 6)} owner=${user} revoked ${b && b.name ? b.name : 'all'}`);
    return sendJson(res, 200, { ok: true });
  }
  if (post) return sendJson(res, 405, { error: 'method' });
  const role = s && (s.owner === user ? 'send' : s.people[user]);
  if (!role) {
    if (m[2]) return sendJson(res, s ? 403 : 404, { error: 'This live chat is not shared with you.' });
    return send(res, s ? 403 : 404, 'text/html; charset=utf-8', livePage('This live chat is not shared with you, or the share ended.'));
  }
  if (m[2] === '/info') return sendJson(res, 200, { id: s.id, owner: s.owner, title: s.title, sessionId: s.sessionId, role, me: user, expires: s.expires });
  let html;
  try { html = fs.readFileSync(VIEWER, 'utf8'); } catch { return send(res, 500, 'text/html; charset=utf-8', livePage('The live viewer is not installed.')); }
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-frame-options': 'DENY',
    'content-security-policy': "default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'",
    'referrer-policy': 'no-referrer' });
  return res.end(html);
}

const livePage = (msg) => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(BRAND)}</title><body style="font:16px system-ui;display:grid;place-items:center;min-height:90vh;color-scheme:light dark">
<main style="max-width:28rem;text-align:center"><p>${esc(msg)}</p><p><a href="/">Open ${esc(BRAND)}</a></p></main>`;

/** WS /paas-gate/live/<id>/ws: piped to the owner's /paas-live with a signed handshake; nothing else of the instance. */
function liveUpgrade(req, socket, head, id) {
  const deny = (code, text) => socket.end(`HTTP/1.1 ${code} ${text}\r\nContent-Length: 0\r\nConnection: close\r\n\r\n`);
  const user = sessionUser(req);
  if (!user) return deny(401, 'Unauthorized');
  const origin = req.headers.origin;
  if (origin && origin !== `https://${req.headers.host}`) return deny(403, 'Forbidden');
  const s = readShare(id);
  const role = s && (s.owner === user ? 'send' : s.people[user]);
  if (!role || isLocked(s.owner)) return deny(403, 'Forbidden'); // a locked owner's workspace is not started for a viewer
  const secret = instanceSecret(s.owner);
  if (!secret) return deny(502, 'Bad Gateway');
  touch(s.owner);
  connectUpstream(s.owner).then((up) => {
    if (!up) return deny(502, 'Bad Gateway');
    if (socket.destroyed) return up.destroy();
    const exp = Math.floor(Date.now() / 1000) + 60;
    const fields = [s.owner, s.sessionId, user, role, exp].join('|');
    const sig = crypto.createHmac('sha256', secret).update(fields).digest('hex');
    const h = { host: `127.0.0.1`, connection: 'Upgrade', upgrade: 'websocket', 'x-paas-live': `${fields}|${sig}` };
    for (const k of ['sec-websocket-key', 'sec-websocket-version', 'sec-websocket-extensions']) if (req.headers[k]) h[k] = req.headers[k];
    let raw = 'GET /paas-live HTTP/1.1\r\n';
    for (const [k, v] of Object.entries(h)) raw += `${k}: ${String(v).replace(/[\r\n]/g, '')}\r\n`;
    up.write(`${raw}\r\n`);
    if (head.length) up.write(head);
    const mine = { lastUsed: Date.now(), chat: false, socket }; // a watched chat keeps the owner's instance running
    if (!openSockets.has(s.owner)) openSockets.set(s.owner, new Set());
    openSockets.get(s.owner).add(mine);
    const conn = { viewer: user, role, since: Date.now(), close: null };
    let open = true;
    conn.close = () => {
      if (open) {
        open = false;
        openSockets.get(s.owner)?.delete(mine);
        if (!openSockets.get(s.owner)?.size) openSockets.delete(s.owner);
        touch(s.owner);
        const set = liveConns.get(s.id);
        if (set) { set.delete(conn); if (!set.size) liveConns.delete(s.id); }
        log(`live ${s.id.slice(0, 6)} ${user} left`);
      }
      up.destroy();
      socket.destroy();
    };
    if (!liveConns.has(s.id)) liveConns.set(s.id, new Set());
    liveConns.get(s.id).add(conn);
    log(`live ${s.id.slice(0, 6)} ${user} joined (${role}) owner=${s.owner}`);
    up.on('close', conn.close);
    socket.on('close', conn.close);
    up.pipe(socket).pipe(up);
  }).catch((e) => { log(`error live ${id.slice(0, 6)}: ${e.message}`); socket.destroy(); });
}

// ---- webhooks: POST /paas-gate/hook/<user>/<job id> starts that person's Schedule job (docs/TRIGGERS.md) -----------
// No cookie: the job's secret token is the key. The gate reads only that person's jobs.json (as root, no symlinks),
// checks the token against the stored SHA-256, applies the job's filters (the tab's triggers.cjs), rate-limits, writes
// the event to a file only that person can read and starts the run as them through the Schedule tab's own --start.
const SCHEDULE_JS = process.env.PAAS_SCHEDULE_JS || '/opt/paas/ui-tabs/paas-schedule/server.js';
const HOOK_DIR = process.env.PAAS_HOOK_DIR || '/run/paas-hooks';
const HOOK_MAX = 1024 * 1024;
const HOOK_PER_MIN = Number(process.env.GATE_HOOK_PER_MINUTE || 10);
const hookRuns = new Map(); // "user/id" -> times of accepted events (last minute)
let triggersMod = null;
function triggersLib() {
  if (!triggersMod) triggersMod = require(require('path').join(require('path').dirname(SCHEDULE_JS), 'triggers.cjs'));
  return triggersMod;
}

/** The person's jobs as root: ~/.claude and ~/.claude/paas-schedule real directories they own, jobs.json a real file of theirs. */
async function hookJobs(home, uid) {
  const dir1 = `${home}/.claude`;
  const dir2 = `${dir1}/paas-schedule`;
  for (const d of [dir1, dir2]) {
    const st = await fs.promises.lstat(d);
    if (!st.isDirectory() || st.uid !== uid) throw new Error(`${d} is not a directory of the person`);
  }
  const fh = await fs.promises.open(`${dir2}/jobs.json`, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK);
  try {
    const st = await fh.stat();
    if (!st.isFile() || st.uid !== uid || st.size > 4 * 1024 * 1024) throw new Error('jobs.json is not a file of the person');
    return JSON.parse(await fh.readFile('utf8')).jobs || [];
  } finally { await fh.close(); }
}

/** The event for the run: a new file in HOOK_DIR (root, 0711), owned by the person, 0600. Old ones are swept here too. */
async function writeEvent(uid, gid, ev) {
  await fs.promises.mkdir(HOOK_DIR, { recursive: true, mode: 0o711 });
  const st = await fs.promises.lstat(HOOK_DIR);
  if (!st.isDirectory() || st.uid !== process.getuid()) throw new Error(`${HOOK_DIR} is not root's directory`);
  for (const f of await fs.promises.readdir(HOOK_DIR)) {       // the run reads its file at once; an hour is plenty
    const p = `${HOOK_DIR}/${f}`;
    try { if (Date.now() - (await fs.promises.lstat(p)).mtimeMs > 3600000) await fs.promises.unlink(p); } catch { /* gone */ }
  }
  const file = `${HOOK_DIR}/${uid}-${Date.now().toString(36)}-${crypto.randomBytes(6).toString('hex')}.json`;
  const fh = await fs.promises.open(file, 'wx', 0o600);
  try { await fh.chown(uid, gid); await fh.writeFile(JSON.stringify(ev)); } finally { await fh.close(); }
  return file;
}

async function hook(req, res, target) {
  const ip = clientIp(req);
  const deny = (why) => {           // one answer for no such person, no such job, paused and a wrong token
    recent(`hook|${ip}`).push(Date.now());
    log(`webhook refused ${target.user}/${target.id} ip=${ip} (${why})`);
    return sendJson(res, 403, { error: 'forbidden' });
  };
  if (recent(`hook|${ip}`).length >= MAX_IP_FAILURES) { res.setHeader('retry-after', '600'); return sendJson(res, 429, { error: 'too many refused webhooks from this address' }); }
  if (Number(req.headers['content-length']) > HOOK_MAX) return sendJson(res, 413, { error: 'payload over 1 MB' });
  const { user, id } = target;
  if (!fs.existsSync(envPath(user)) || fs.existsSync(`${ETC}/users/${user}.locked`)) return deny('no UI account');
  const pw = ((await run('getent', ['passwd', user])) || '').trim().split(':');
  const uid = Number(pw[2]);
  const gid = Number(pw[3]);
  if (!pw[5] || !Number.isInteger(uid) || uid === 0) return deny('no such person');
  let jobs;
  try { jobs = await hookJobs(pw[5], uid); } catch (e) { return deny(e.code || e.message); }
  const job = jobs.find((j) => j && j.id === id);
  if (!job || job.trigger !== 'webhook') return deny('no such webhook job');
  if (!tokenMatches(hookToken(req.headers, req.url.split('?')[1]), job.tokenHash)) return deny('wrong token');
  if (!job.enabled) return sendJson(res, 200, { ok: true, skipped: 'job is paused' });
  const body = await readBody(req, HOOK_MAX);
  if (body === null) return sendJson(res, 413, { error: 'payload over 1 MB, or not received' });
  let payload;
  try { payload = JSON.parse(body || '{}'); } catch { payload = { text: body.slice(0, 20000) }; } // a plain-text alert
  const gitlabEvent = String(req.headers['x-gitlab-event'] || '').slice(0, 60);
  let T;
  try { T = triggersLib(); } catch (e) { log(`webhook: cannot load triggers.cjs: ${e.message}`); return sendJson(res, 503, { error: 'webhooks are not installed' }); }
  const m = T.matchEvent(job.hook, payload, gitlabEvent);
  if (!m.match) return sendJson(res, 200, { ok: true, skipped: m.why }); // 2xx: GitLab disables hooks that keep failing
  const key = `${user}/${id}`;
  const now = Date.now();
  const times = (hookRuns.get(key) || []).filter((t) => now - t < 60000);
  if (times.length >= HOOK_PER_MIN) { res.setHeader('retry-after', '60'); return sendJson(res, 429, { error: `more than ${HOOK_PER_MIN} runs a minute for this job` }); }
  times.push(now);
  hookRuns.set(key, times);
  const file = await writeEvent(uid, gid, { received: new Date().toISOString(), gitlabEvent, ip, payload });
  log(`webhook ${user}/${id} ip=${ip}: ${T.label(payload, gitlabEvent)}: starting`);
  execFile(process.execPath, [SCHEDULE_JS, '--start', user, id, '--event', file], { timeout: 30000 }, (err, out, errOut) => {
    const msg = String(errOut || out || '').trim().split('\n').pop();
    if (err) log(`webhook ${user}/${id}: start failed: ${msg || err.message}`);
  });
  return sendJson(res, 202, { ok: true, started: true, event: m.facts.kind });
}
setInterval(() => { const now = Date.now(); for (const [k, t] of hookRuns) if (!t.some((x) => now - x < 60000)) hookRuns.delete(k); }, 300000).unref();

async function handle(req, res) {
  const path = req.url.split('?')[0];
  const post = req.method === 'POST';
  const hookTarget = post && path.startsWith('/paas-gate/hook/') ? hookPath(path) : null;
  if (hookTarget) return hook(req, res, hookTarget);
  if (post && path.startsWith('/paas-gate/hook/')) return sendJson(res, 404, { error: 'not found' });
  if (post && (path === '/paas-gate/login' || path === '/api/auth/login')) {
    if (foreignPost(req.headers)) { // another site's page posting a sign-in (login CSRF): the person must sign in here
      log(`sign-in refused: posted from another site (origin=${String(req.headers.origin || '-').slice(0, 100)} ip=${clientIp(req)})`);
      req.resume();
      return path === '/api/auth/login' ? sendJson(res, 403, { error: 'Sign in from this page' }) : sendPage(res, 403, 'Sign in on this page, not from another site.');
    }
    return login(req, res, path === '/api/auth/login');
  }
  const user = sessionUser(req);
  if ((post && path === '/api/auth/logout') || (req.method === 'GET' && path === '/paas-gate/logout')) {
    res.setHeader('set-cookie', CLEAR);
    if (user) { log(`sign-out user=${user} ip=${clientIp(req)}`); gitLogin(user, null); } // their git sign-in is forgotten too
    if (user && post) return proxy(req, res, user); // the instance's own sign-out answer; the UI then shows sign-in
    return sendPage(res, 200);
  }
  const liveLink = /^\/paas-gate\/live\/([A-Za-z0-9_-]{32})$/.exec(path);
  if (!user && liveLink && req.method === 'GET') { // sign in first, then come back to the live chat
    res.writeHead(302, { location: `/#paas-live=${liveLink[1]}`, 'cache-control': 'no-store' });
    return res.end();
  }
  if (user && (path === '/paas-gate/live' || path === '/paas-gate/live-people' || path.startsWith('/paas-gate/live/'))) return liveApi(req, res, user, path);
  if (!user) {
    if (req.method === 'GET' && (path === '/' || /text\/html/.test(req.headers.accept || ''))) return sendPage(res, 200);
    return sendJson(res, 401, { error: 'Sign in' });
  }
  if (await serveStatic(req, res, user)) return;
  return proxy(req, res, user);
}

// Everyone's session goes through this one process: a bug in one request is logged, it does not sign everybody out.
process.on('unhandledRejection', (e) => log(`error (unhandled): ${(e && e.stack) || e}`));

const server = https.createServer({
  cert: fs.readFileSync(`${ETC}/tls/paas-ui.crt`),
  key: fs.readFileSync(`${ETC}/tls/paas-ui.key`),
  requestTimeout: 0, // large uploads on slow links; instances have their own limits
}, (req, res) => handle(req, res).catch((e) => {
  log(`error ${req.method} ${req.url.split('?')[0]}: ${e.message}`);
  if (!res.headersSent) sendJson(res, 500, { error: 'Gate error' }); else res.destroy();
}));
// A browser keeps its connections to the gate while a person reads or types: with Node's 5 s default every request
// after a short pause paid a new TCP + TLS handshake (one more round trip or two over a VPN, ~2 ms of gate CPU each).
server.keepAliveTimeout = 75000;
server.on('upgrade', upgrade);
server.listen(PORT, '0.0.0.0', () => log(`gate listening on https://0.0.0.0:${PORT}`));
if (IDLE_MS) setInterval(() => idleSweep().catch((e) => log(`idle sweep: ${e.message}`)), 60000).unref();
if (process.env.GATE_ALLOWED_CHECK !== '0') setInterval(() => revokeSweep(), Math.max(30, Number(process.env.GATE_ALLOWED_CHECK_S || 300) || 300) * 1000).unref(); // removed from AD / groups: locked within 5 min
// ---- updates: an instance an update left on older files (its person had a chat running) restarts once that ends ----
// install.sh restarts the idle instances at once (paas-user refresh --all) and names the busy ones in PENDING_DIR; this
// looks there every 10 s (one readdir while nothing waits) and hands those names back to paas-user, which restarts each
// one whose engine has stopped. Chats are not lost either way: the run host keeps them through a restart.
const PENDING_DIR = '/run/paas/restart-pending';
let refreshing = false;
async function refreshPending() {
  if (refreshing) return;
  let waiting;
  try { waiting = fs.readdirSync(PENDING_DIR).length; } catch { return; }
  if (!waiting || !fs.existsSync('/opt/paas/bin/paas-user')) return;
  refreshing = true;
  try {
    const out = await run('/opt/paas/bin/paas-user', ['refresh', '--pending'], 120000);
    for (const line of String(out || '').split('\n')) if (/restarted/.test(line)) log(`update: ${line}`);
  } finally { refreshing = false; }
}
setInterval(() => refreshPending().catch((e) => log(`update refresh: ${e.message}`)), 10000).unref();
