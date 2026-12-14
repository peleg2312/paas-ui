// Brain backend: runs paas-brain (server/paas-brain) as this UI's own user. Everyone lists, inspects and switches brains
// on or off for themselves; root also adds, updates and removes the VM's brains and applies them to everyone.
import http from 'node:http';
import fs from 'node:fs';
import { execFile } from 'node:child_process';

const find = (env, list, fallback) => process.env[env] || list.find((p) => fs.existsSync(p)) || fallback;
const BRAIN = find('PAAS_BRAIN_BIN', ['/opt/paas/bin/paas-brain', '/usr/local/bin/paas-brain'], 'paas-brain');
const USER = find('PAAS_USER_BIN', ['/opt/paas/bin/paas-user', '/usr/local/sbin/paas-user'], 'paas-user');
const NAME = /^[a-z][a-z0-9_-]{0,31}$/;
const URL_RE = /^(https?:\/\/|ssh:\/\/|git@|\/)[^\s'"`;|&$<>]{1,400}$/;
const ROOT = process.getuid?.() === 0;

const run = (bin, args, timeout = 300000) => new Promise((resolve) => {
  execFile(bin, args, { timeout, cwd: process.env.HOME || '/', maxBuffer: 8 << 20 }, (err, stdout, stderr) =>
    resolve({ ok: !err, out: `${stdout}${stderr}`.trim(), stdout: String(stdout) }));
});
const json = async (args) => {
  const r = await run(BRAIN, args);
  try { return JSON.parse(r.stdout.trim().split('\n').pop()); } catch { return { ok: false, out: r.out || 'paas-brain gave no answer' }; }
};
function body(req) {
  return new Promise((resolve, reject) => {
    let s = '';
    req.on('data', (c) => { s += c; if (s.length > 10000) req.destroy(); });
    req.on('end', () => { try { resolve(JSON.parse(s || '{}')); } catch (e) { reject(e); } });
  });
}
const named = (b, fn) => (NAME.test(String(b.name || '')) ? fn(b.name) : { ok: false, out: 'Brain name: lower-case letters, digits, - and _, starting with a letter' });
const rootOnly = (fn) => (b) => (ROOT ? fn(b) : { ok: false, out: 'Only root manages the brains of this VM' });

const routes = {
  'GET /list': () => json(['list', '--json']),
  'GET /show': (b, q) => named({ name: q.get('name') }, (n) => json(['show', n, '--json'])),
  'POST /on': (b) => named(b, (n) => run(BRAIN, ['on', n])),
  'POST /off': (b) => named(b, (n) => run(BRAIN, ['off', n])),
  'POST /add': rootOnly((b) => named(b, (n) => {
    if (!URL_RE.test(String(b.url || ''))) return { ok: false, out: 'Git url: https://..., ssh://..., git@host:group/repo.git or a folder on this VM' };
    return run(BRAIN, ['add', n, b.url, ...(b.default ? ['--default'] : []), ...(b.required ? ['--required'] : [])]);
  })),
  'POST /set': rootOnly((b) => named(b, (n) => run(BRAIN, ['set', n, b.default ? '--default' : '--no-default', b.required ? '--required' : '--no-required']))),
  'POST /update': rootOnly((b) => (b.name ? named(b, (n) => run(BRAIN, ['update', n])) : run(BRAIN, ['update']))),
  'POST /remove': rootOnly((b) => named(b, (n) => run(BRAIN, ['remove', n]))),
  'POST /apply': rootOnly(() => run(USER, ['provision', '--all'], 900000)),
};

const server = http.createServer(async (req, res) => {
  // only this user's UI may call (it sends the key it gave this process; other users on the VM cannot read it)
  if (process.env.PAAS_PLUGIN_KEY && req.headers['x-paas-key'] !== process.env.PAAS_PLUGIN_KEY) { res.writeHead(403); res.end('{"error":"forbidden"}'); return; }
  res.setHeader('Content-Type', 'application/json');
  const u = new URL(req.url, 'http://x');
  const fn = routes[`${req.method} ${u.pathname}`];
  if (!fn) { res.writeHead(404); res.end('{"error":"not found"}'); return; }
  try { res.end(JSON.stringify(await fn(req.method === 'POST' ? await body(req) : {}, u.searchParams))); } catch (e) { res.writeHead(500); res.end(JSON.stringify({ error: String(e.message || e) })); }
});
server.listen(0, '127.0.0.1', () => console.log(JSON.stringify({ ready: true, port: server.address().port })));
