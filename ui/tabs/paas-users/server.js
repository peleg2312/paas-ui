// Users backend (installed for root only): runs paas-user (server/paas-user). Passwords go to it on stdin,
// never on a command line or into a log.
import http from 'node:http';
import fs from 'node:fs';
import { execFile } from 'node:child_process';

const BIN = process.env.PAAS_USER_BIN || ['/opt/paas/bin/paas-user', '/usr/local/sbin/paas-user'].find((p) => fs.existsSync(p)) || 'paas-user';
const AUDIT = process.env.PAAS_AUDIT_BIN || ['/opt/paas/bin/paas-audit'].find((p) => fs.existsSync(p)) || 'paas-audit';
const NAME = /^[a-z0-9_][a-z0-9_.-]{0,31}$/;
const run = (args, input) => new Promise((resolve) => {
  const p = execFile(BIN, args, { timeout: 120000, cwd: '/', maxBuffer: 4 << 20 }, (err, stdout, stderr) => resolve({ ok: !err, out: `${stdout}${stderr}`.trim(), stdout: String(stdout) }));
  p.stdin.end(input ? `${input}\n` : '');
});

function body(req) {
  return new Promise((resolve, reject) => {
    let s = '';
    req.on('data', (c) => { s += c; if (s.length > 10000) req.destroy(); });
    req.on('end', () => { try { resolve(JSON.parse(s || '{}')); } catch (e) { reject(e); } });
  });
}
const pw = (b) => String(b.password || '');
const name = (b) => (NAME.test(String(b.name || '')) ? b.name : null);

// the audit log (paas-audit show): newest first, filtered on the server so a busy VM does not send megabytes
function activity(q) {
  const args = ['show', '--json', '--since', /^\d{1,4}[mhd]$/.test(q.get('since') || '') ? q.get('since') : '7d', '-n', '1000'];
  if (NAME.test(q.get('user') || '')) args.push('--user', q.get('user'));
  if (/^[a-z][a-z0-9.-]{0,40}$/.test(q.get('event') || '')) args.push('--event', q.get('event'));
  if ((q.get('grep') || '').trim()) args.push('--grep', q.get('grep').trim().slice(0, 200));
  return new Promise((resolve) => execFile(AUDIT, args, { timeout: 60000, maxBuffer: 32 << 20 }, (err, stdout, stderr) => {
    if (err) return resolve({ ok: false, out: String(stderr || err.message).trim() });
    try { resolve({ ok: true, rows: JSON.parse(stdout || '[]') }); } catch { resolve({ ok: false, out: 'paas-audit gave no JSON' }); }
  }));
}

// what root does here goes into the audit log too (the person named, never the password)
const audited = (event, b, r) => { if (r && r.ok) execFile(AUDIT, ['log', event, `target=${b.name}`], () => {}); return r; };

// model profiles (paas-model): root adds / edits / removes them and sets the VM default; the key goes on stdin only
const MODEL_BIN = process.env.PAAS_MODEL_BIN || ['/opt/paas/bin/paas-model'].find((p) => fs.existsSync(p)) || 'paas-model';
const PROFILE = /^[a-z0-9][a-z0-9_-]{0,31}$/;
const pm = (args, input, timeout = 120000) => new Promise((resolve) => {
  const p = execFile(MODEL_BIN, args, { timeout, cwd: '/', maxBuffer: 4 << 20 }, (err, stdout, stderr) => resolve({ ok: !err, out: `${stdout}${stderr}`.trim().replace(/^paas-model: /gm, ''), stdout: String(stdout) }));
  p.stdin.end(input ? `${input}\n` : '');
});
const MODEL_OPTS = { engine: '--engine', label: '--label', base_url: '--base-url', model: '--model', small_model: '--small-model', context: '--context', effort: '--effort', tool_search: '--tool-search', extra_env: '--extra-env' };
async function modelSave(b) {
  if (!PROFILE.test(String(b.name || '')) || b.name === 'default') return { ok: false, out: 'Name: a-z 0-9 _ -, up to 32, starts with a letter or digit' };
  const key = String(b.key || '').trim();
  if (/\s/.test(key)) return { ok: false, out: 'The key is one line with no spaces' };
  const args = [b.adding ? 'add' : 'set', b.name];
  for (const [k, opt] of Object.entries(MODEL_OPTS)) {
    if (b[k] === undefined || b[k] === null) continue;
    const v = typeof b[k] === 'boolean' ? String(b[k]) : String(b[k]).trim();
    if (b.adding && v === '') continue;
    args.push(opt, v);
  }
  if (key) args.push('--no-apply');   // applied once, after the key is in
  const r = await pm(args);
  if (!r.ok || !key) return r;
  const k = await pm(['key', b.name], key);
  if (!k.ok) return k;
  const a = await pm(['apply-all']);
  return { ok: true, out: `${r.out.split('(no key yet')[0].trim()}; ${k.out}${a.ok ? '' : `; ${a.out}`}` };
}

const routes = {
  'GET /models': async () => { const r = await pm(['list', '--json']); try { return { ok: true, ...JSON.parse(r.stdout.trim()) }; } catch { return { ok: false, out: /ENOENT/.test(r.out) ? 'paas-model is not installed: run the installer again' : r.out }; } },
  'POST /model-save': async (b) => modelSave(b),
  'POST /model-remove': async (b) => (PROFILE.test(String(b.name || '')) ? pm(['remove', b.name]) : { ok: false, out: 'Unknown profile' }),
  'POST /model-default': async (b) => (b.name === null || b.name === '' ? pm(['default', '--clear']) : PROFILE.test(String(b.name || '')) ? pm(['default', b.name]) : { ok: false, out: 'Unknown profile' }),
  'POST /model-check': async (b) => {
    if (!PROFILE.test(String(b.name || ''))) return { ok: false, out: 'Unknown profile' };
    const r = await pm(['check', b.name, '--json'], '', 90000);
    try { return JSON.parse(r.stdout.trim()); } catch { return { ok: false, out: r.out }; }
  },
  'GET /activity': async (_b, q) => activity(q),
  'GET /list': async () => {
    const r = await run(['list', '--json']);
    if (!r.ok) return r;
    // the JSON is on stdout; a stray line on stderr (a locale warning, a note) must not turn the page into an error 500
    try { return { ok: true, users: JSON.parse(r.stdout.trim() || '[]') }; } catch { return { ok: false, out: `paas-user list gave no JSON: ${r.out.slice(0, 600)}` }; }
  },
  'POST /add': async (b) => {
    if (!name(b)) return { ok: false, out: 'Name: lower-case letters, digits, . _ - (e.g. dana; a local account cannot start with a digit)' };
    if (pw(b).length < 8 || /[\r\n:]/.test(pw(b))) return { ok: false, out: 'Password: at least 8 characters, no line breaks or colons' };
    return audited('user-add', b, await run(['add', b.name], pw(b)));
  },
  'POST /passwd': async (b) => (name(b) && pw(b).length >= 8 && !/[\r\n:]/.test(pw(b)) ? audited('user-password', b, await run(['passwd', b.name], pw(b))) : { ok: false, out: 'Password: at least 8 characters, no line breaks or colons' }),
  'POST /lock': async (b) => (name(b) ? audited('user-lock', b, await run(['lock', b.name])) : { ok: false, out: 'Unknown user' }),
  'POST /unlock': async (b) => (name(b) ? audited('user-unlock', b, await run(['unlock', b.name])) : { ok: false, out: 'Unknown user' }),
  'GET /context': async () => { const r = await run(['context', '--json']); try { return JSON.parse(r.stdout.trim()); } catch { return { ok: false, out: r.out } } },
  'POST /context': async (b) => {
    const v = b.tokens === null || b.tokens === 'default' ? 'default' : String(parseInt(b.tokens, 10));
    if (v !== 'default' && !(Number(v) >= 100000 && Number(v) <= 1000000)) return { ok: false, out: 'Between 100000 and 1000000 tokens' };
    const r = await run(['context', v, '--json']);
    try { return JSON.parse(r.stdout.trim()); } catch { return { ok: false, out: r.out } }
  },
  'POST /remove': async (b) => (name(b) ? audited('user-remove', b, await run(['remove', b.name, ...(b.deleteHome ? ['--delete-home'] : [])])) : { ok: false, out: 'Unknown user' }),
};

const server = http.createServer(async (req, res) => {
  // only this user's UI may call (it sends the key it gave this process; other users on the VM cannot read it)
  if (process.env.PAAS_PLUGIN_KEY && req.headers['x-paas-key'] !== process.env.PAAS_PLUGIN_KEY) { res.writeHead(403); res.end('{"error":"forbidden"}'); return; }
  res.setHeader('Content-Type', 'application/json');
  if (process.getuid?.() !== 0) { res.end('{"ok":false,"out":"Only root manages users"}'); return; }
  const url = new URL(req.url, 'http://x');
  const fn = routes[`${req.method} ${url.pathname}`];
  if (!fn) { res.writeHead(404); res.end('{"error":"not found"}'); return; }
  try { res.end(JSON.stringify(await fn(req.method === 'POST' ? await body(req) : {}, url.searchParams))); } catch (e) { res.writeHead(500); res.end(JSON.stringify({ error: String(e.message || e) })); }
});
server.listen(0, '127.0.0.1', () => console.log(JSON.stringify({ ready: true, port: server.address().port })));
