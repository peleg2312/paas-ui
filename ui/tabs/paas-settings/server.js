// Settings backend (installed for root only): paas doctor, the add-ons and /etc/paas/paas.yaml (server/paas), and the
// chat context window (paas-user context).
import http from 'node:http';
import fs from 'node:fs';
import { execFile } from 'node:child_process';

// >>> paas server shared (ui/tabs/shared-server.js; edit there, then python3 ui/tabs/sync-shared.py)
// A failed command's output as one plain sentence with a next step, instead of a traceback or git's own words.
// The full output goes to the log (journalctl -u paas-ui@<user>); the page gets {error, detail} and, for the front
// ends that show `out`, the sentence first and the last lines after "Details:". Output no rule knows stays as it was.
const cap = (t) => t.replace(/^the /, 'The ');   // 'the Marketplace' starts a sentence; a command name stays as it is
const FAILURES = [
  [/could not read Username|could not read Password|Authentication failed|terminal prompts disabled|\b403\b|Permission denied \(publickey/i,
    (tool, git) => `${cap(git)} refused the sign-in. Ask your admin to check the git token.`],
  [/Could not resolve host|Connection refused|Connection timed out|timed out|Network is unreachable|Failed to connect/i,
    (tool, git) => `Could not reach ${git}. Try again later, or ask your admin.`],
  [/Repository not found|does not appear to be a git repository|\b404\b/i,
    () => 'That git repository was not found. Check the url, or ask your admin for access.'],
  [/Traceback \(most recent call last\)/, (tool) => `Something went wrong in ${tool}. Ask your admin; details are in the log.`],
  [/Permission denied|EACCES|Operation not permitted/i, (tool) => `${cap(tool)} was not allowed to do that (permission denied). Ask your admin.`],
];
function explainFailure(err, stdout, stderr, tool = 'the tool', git = "the brain's git server") {
  const out = `${stdout || ''}${stderr || ''}`.trim();
  if (!err) return { ok: true, out };
  const lines = out.split('\n').map((l) => l.trim()).filter(Boolean);
  let error = null;
  if (err.code === 'ENOENT') error = `${cap(tool)} is not installed on this VM. Ask your admin to run the installer again.`;
  else if (err.killed || err.signal) error = `${cap(tool)} took too long and was stopped. Try again; if it keeps happening, ask your admin.`;
  else for (const [re, say] of FAILURES) if (re.test(out)) { error = say(tool, git); break; }
  if (!error) return { ok: false, out };
  console.error(`[${tool}] failed (${err.code ?? err.signal ?? 'error'}):\n${out || err.message}`);
  // a traceback's last line names the error; otherwise the last 3 lines
  const detail = (error.startsWith('Something went wrong') ? lines.slice(-1) : lines.slice(-3)).join(' / ');
  return { ok: false, error, detail, out: detail ? `${error}\nDetails: ${detail}` : error };
}
// <<< paas server shared

const BIN = process.env.PAAS_USER_BIN || ['/opt/paas/bin/paas-user', '/usr/local/sbin/paas-user'].find((p) => fs.existsSync(p)) || 'paas-user';
const run = (args) => new Promise((resolve) => {
  const p = execFile(BIN, args, { timeout: 120000, cwd: '/', maxBuffer: 4 << 20 }, (err, stdout, stderr) => resolve({ ...explainFailure(err, stdout, stderr, 'paas-user', 'the git server'), stdout: String(stdout) }));
  p.stdin.end('');
});

function body(req) {
  return new Promise((resolve, reject) => {
    let s = '';
    req.on('data', (c) => { s += c; if (s.length > 262144) req.destroy(); });
    req.on('end', () => { try { resolve(JSON.parse(s || '{}')); } catch (e) { reject(e); } });
  });
}

const routes = {
  'GET /context': async () => { const r = await run(['context', '--json']); try { return JSON.parse(r.stdout.trim()); } catch { return { ok: false, out: r.out } } },
  'POST /context': async (b) => {
    const v = b.tokens === null || b.tokens === 'default' ? 'default' : String(parseInt(b.tokens, 10));
    if (v !== 'default' && !(Number(v) >= 100000 && Number(v) <= 1000000)) return { ok: false, out: 'Between 100000 and 1000000 tokens' };
    const r = await run(['context', v, '--json']);
    try { return JSON.parse(r.stdout.trim()); } catch { return { ok: false, out: r.out } }
  },
};

// This VM (server/paas): the health report, the add-ons and /etc/paas/paas.yaml. A save starts paas-apply.service,
// which applies a changed file but never the installer (that would restart this very UI).
const PAAS_BIN = process.env.PAAS_BIN || ['/opt/paas/bin/paas', '/usr/local/sbin/paas'].find((p) => fs.existsSync(p)) || 'paas';
const ADDONS = new Set(['headroom', 'rtk', 'schedule', 'sandbox', 'login_banner', 'market_server']);
const paas = (args, input, timeout = 120000) => new Promise((resolve) => {
  const p = execFile(PAAS_BIN, args, { timeout, cwd: '/', maxBuffer: 8 << 20 }, (err, stdout, stderr) => { const r = explainFailure(err, stdout, stderr, 'paas', 'the git server'); resolve({ ...r, out: r.out.replace(/^paas: /gm, ''), stdout: String(stdout) }); });
  p.stdin.end(input || '');
});
const applySoon = () => new Promise((resolve) => execFile('systemctl', ['start', '--no-block', 'paas-apply.service'], { cwd: '/' }, () => resolve()));
const json = (r) => { try { return JSON.parse(r.stdout.trim()); } catch { return null; } };
Object.assign(routes, {
  'GET /vm': async () => {
    const [doc, text, ad] = await Promise.all([paas(['doctor', '--json'], '', 300000), paas(['config', 'show']), paas(['config', 'get', 'addons'])]);
    const d = json(doc);
    if (!d) return { ok: false, out: /ENOENT/.test(doc.out) ? 'paas is not installed: run the installer again' : doc.out.slice(-600) };
    return { ok: true, doctor: d, text: text.stdout, addons: json(ad) || {} };
  },
  'POST /vm-addon': async (b) => {
    if (!ADDONS.has(b.name)) return { ok: false, out: 'Unknown add-on' };
    const r = await paas(['config', 'set', `addons.${b.name}`, b.on ? 'on' : 'off']);
    if (!r.ok) return r;
    await applySoon();
    const inst = ['sandbox', 'login_banner', 'market_server'].includes(b.name);
    return { ok: true, out: `${b.name} ${b.on ? 'on' : 'off'} saved; ${inst ? 'run paas apply in a terminal to finish' : 'applying now'}` };
  },
  'POST /vm-check': async (b) => json(await paas(['config', 'check', '-'], String(b.text || ''))) || { ok: false, problems: ['paas gave no answer'] },
  'POST /vm-save': async (b) => {
    const r = json(await paas(['config', 'write', '-'], String(b.text || '')));
    if (!r) return { ok: false, problems: ['paas gave no answer'] };
    if (r.ok) { await applySoon(); r.out = 'Saved; applying now (a change that needs the installer waits for paas apply in a terminal)'; }
    return r;
  },
});

const server = http.createServer(async (req, res) => {
  // only this user's UI may call (it sends the key it gave this process; other users on the VM cannot read it)
  if (process.env.PAAS_PLUGIN_KEY && req.headers['x-paas-key'] !== process.env.PAAS_PLUGIN_KEY) { res.writeHead(403); res.end('{"error":"forbidden"}'); return; }
  res.setHeader('Content-Type', 'application/json');
  if (process.getuid?.() !== 0) { res.end('{"ok":false,"out":"Only root changes this VM\'s settings"}'); return; }
  const url = new URL(req.url, 'http://x');
  const fn = routes[`${req.method} ${url.pathname}`];
  if (!fn) { res.writeHead(404); res.end('{"error":"not found"}'); return; }
  try { res.end(JSON.stringify(await fn(req.method === 'POST' ? await body(req) : {}, url.searchParams))); } catch (e) { res.writeHead(500); res.end(JSON.stringify({ error: String(e.message || e) })); }
});
server.listen(0, '127.0.0.1', () => console.log(JSON.stringify({ ready: true, port: server.address().port })));
