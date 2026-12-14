// Chats backend: search over this person's own chats and sharing chats with colleagues. The work is done by chats.py
// (Python stdlib: SQLite FTS5 index in ~/.cache/paas-chats, the shared drop folder /opt/paas/shared-chats); this
// process only answers the UI, runs one index update at a time in the background and passes each request on.
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PY = process.env.PAAS_PYTHON || 'python3';
const FRESH_MS = 15000;          // an index update at most this often (a search waits for a short one)

function py(cmd, req = {}, timeout = 60000) {
  return new Promise((resolve) => {
    const p = spawn(PY, ['-I', path.join(HERE, 'chats.py'), cmd], { stdio: ['pipe', 'pipe', 'pipe'] });
    let out = ''; let err = '';
    const t = setTimeout(() => p.kill('SIGKILL'), timeout);
    p.stdout.on('data', (d) => { out += d; });
    p.stderr.on('data', (d) => { if (err.length < 4000) err += d; });
    p.on('error', (e) => { clearTimeout(t); resolve({ error: `python3 not found (${e.message})`, code: 500 }); });
    p.on('close', () => {
      clearTimeout(t);
      try { resolve(JSON.parse(out)); } catch { resolve({ error: (err.trim().split('\n').pop() || 'no answer from chats.py').slice(0, 300), code: 500 }); }
    });
    p.stdin.end(JSON.stringify(req));
  });
}

let updating = null;
let lastUpdate = 0;
let lastStats = null;
function update() {
  if (!updating) {
    updating = py('update', {}, 30 * 60000).then((r) => { lastStats = r; lastUpdate = Date.now(); updating = null; return r; });
  }
  return updating;
}
// start an update when the index may be stale; wait for it at most waitMs (a first index of a big history goes on
// in the background and the answer says so)
async function fresh(waitMs) {
  if (Date.now() - lastUpdate > FRESH_MS) update();
  if (updating) await Promise.race([updating, new Promise((r) => setTimeout(r, waitMs))]);
  return !updating;
}

const ROUTES = {
  'GET /status': async () => ({ ...(await py('status')), updating: !!updating, last: lastStats }),
  'GET /chats': async (q) => ({ ...(await py('chats', q)), complete: await fresh(0) }),
  'GET /folders': async () => py('folders'),
  'GET /search': async (q) => { const complete = await fresh(1500); return { ...(await py('search', q)), complete }; },
  'GET /preview': async (q) => py('preview', q),
  'POST /share': async (q, b) => py('share', b),
  'GET /shared': async (q) => py('shared', q),
  'POST /copy': async (q, b) => { const r = await py('copy', b); if (!r.error) update(); return r; },
  'GET /myshares': async () => py('myshares'),
  'POST /revoke': async (q, b) => py('revoke', b),
};

function query(url) {
  const q = {};
  for (const [k, v] of url.searchParams) q[k] = v;
  for (const k of ['from', 'to', 'limit', 'offset']) if (q[k] != null) q[k] = Number(q[k]) || 0;
  if (q.tools != null) q.tools = q.tools === '1' || q.tools === 'true';
  if (q.exclude) q.exclude = q.exclude.split(',').map(Number).filter(Number.isInteger);
  return q;
}

const server = http.createServer((req, res) => {
  // only this person's UI may call (it sends the key it gave this process; other people on the VM cannot read it)
  if (process.env.PAAS_PLUGIN_KEY && req.headers['x-paas-key'] !== process.env.PAAS_PLUGIN_KEY) { res.writeHead(403); res.end('{"error":"forbidden"}'); return; }
  const url = new URL(req.url, 'http://x');
  const route = ROUTES[`${req.method} ${url.pathname}`];
  const send = (code, body) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)); };
  if (!route) return send(404, { error: 'not found' });
  let body = '';
  req.on('data', (d) => { body += d; if (body.length > 1e6) req.destroy(); });
  req.on('end', async () => {
    let b = {};
    try { b = body ? JSON.parse(body) : {}; } catch { return send(400, { error: 'bad JSON' }); }
    try {
      const r = await route(query(url), b && typeof b === 'object' ? b : {});
      send(200, r);                                    // an error goes back as {error, code}: the tab host drops the body of a non-2xx answer
    } catch (e) { send(500, { error: String(e.message || e) }); }
  });
});
server.listen(0, '127.0.0.1', () => {
  console.log(JSON.stringify({ ready: true, port: server.address().port }));
  update();                                            // the index catches up while the person looks at the tab
});
