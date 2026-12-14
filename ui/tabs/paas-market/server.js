// Marketplace backend: runs paas-market (brain/marketplace/paas_market.py) as this UI's user, so items are added to
// their own ~/.claude. Root may also set where an MCP server is (setup-mcp).
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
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

const BIN = process.env.PAAS_MARKET_BIN || ['/opt/paas/bin/paas-market', '/usr/local/bin/paas-market'].find((p) => fs.existsSync(p)) || 'paas-market';
const ID = /^(skill|agent|mcp|plugin)\/[a-z0-9][a-z0-9_.-]{0,60}(@[a-z0-9][a-z0-9_.-]{0,40})?$/;   // @<source>: another marketplace
const market = (args, input) => new Promise((resolve) => {
  const p = execFile('python3', [BIN, ...args], { timeout: 120000, cwd: os.homedir(), maxBuffer: 8 << 20, env: { ...process.env, PATH: `${process.env.HOME}/.local/bin:/usr/local/bin:${process.env.PATH}` } },
    (err, stdout, stderr) => resolve(explainFailure(err, stdout, stderr, 'the Marketplace', "the Marketplace's git server")));
  p.stdin.end(input || '');
});
const CONN = /^(user|plugin):[A-Za-z0-9_.@:-]{1,200}$/;   // a row id of paas-market connections
async function connections(fresh) {
  const r = await market(['connections', '--json', ...(fresh ? ['--fresh'] : [])]);
  if (!r.ok) return { ok: false, out: r.out };
  try { return { ok: true, rows: JSON.parse(r.out) }; } catch { return { ok: false, out: r.out.slice(0, 500) }; }
}
const OWN = /^(skill|agent)\/[a-z0-9][a-z0-9_.-]{0,60}$/;   // one of your own skills / agents (Publish)
// paas-market ... --json: {ok, [key]: parsed} or the error text
const json = (r, key) => { if (!r.ok) return r; try { return { ok: true, [key]: JSON.parse(r.out) }; } catch { return { ok: false, out: r.out.slice(0, 500) }; } };
const ids = (b) => (Array.isArray(b.ids) ? b.ids : []).filter((i) => ID.test(String(i))).slice(0, 50);

function body(req) {
  return new Promise((resolve, reject) => {
    let s = '';
    req.on('data', (c) => { s += c; if (s.length > 100000) req.destroy(); });
    req.on('end', () => { try { resolve(JSON.parse(s || '{}')); } catch (e) { reject(e); } });
  });
}

const routes = {
  'GET /list': async () => {
    const r = await market(['list', '--json']);
    if (!r.ok) return { ok: false, out: r.out };
    return { ok: true, items: JSON.parse(r.out), root: process.getuid?.() === 0, me: os.userInfo().username };
  },
  // a personal token (MCP servers where everyone uses their own) goes on stdin, never on the command line
  'POST /add': async (b) => (ids(b).length ? market(['add', ...ids(b)], String(b.token ?? '')) : { ok: false, out: 'Nothing to add' }),
  'POST /remove': async (b) => (ids(b).length ? market(['remove', ...ids(b)]) : { ok: false, out: 'Nothing to remove' }),
  'POST /update': async () => market(['update']),
  // thumbs up / down (or clear) for one item: your own feedback file in the marketplace
  'POST /rate': async (b) => (ids(b).length === 1 && ['up', 'down', 'clear'].includes(b.vote) ? market(['rate', ids(b)[0], b.vote]) : { ok: false, out: 'Nothing to rate' }),
  'POST /toggle': async (b) => (ids(b).length ? market([b.on ? 'enable' : 'disable', ...ids(b)]) : { ok: false, out: 'Nothing to switch' }),
  // create a skill / agent / MCP server of your own and share it with everyone (details go on stdin, not argv)
  'POST /new': async (b) => {
    if (!['skill', 'agent', 'mcp'].includes(b.kind) || !/^[a-z0-9][a-z0-9-]{1,40}$/.test(String(b.name || ''))) return { ok: false, out: 'Name: lower-case letters, digits and dashes, e.g. vm-patching' };
    const keep = ['description', 'when', 'body', 'tools', 'model', 'url', 'token', 'token_mode'];
    return market(['new', b.kind, b.name, ...(b.local && b.kind !== 'mcp' ? ['--local'] : [])], JSON.stringify(Object.fromEntries(keep.map((k) => [k, String(b[k] ?? '')]))));
  },
  // Publish: your own skills / agents, what publishing one takes (files, secrets found), and publishing it with a summary / tags
  'GET /mine': async () => json(await market(['mine', '--json']), 'rows'),
  'POST /preview': async (b) => (OWN.test(String(b.id)) ? json(await market(['preview', b.id, '--json']), 'preview') : { ok: false, out: 'Unknown item' }),
  'POST /share': async (b) => {
    if (!OWN.test(String(b.id))) return { ok: false, out: 'Unknown item' };
    const one = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
    return market(['share', b.id, `--summary=${one(b.summary, 200)}`, `--tags=${one(b.tags, 300)}`]);
  },
  // edit what you created: show gives the text (MCP: description + address, never the token), edit saves and re-shares it
  'POST /view': async (b) => (ID.test(String(b.id)) ? market(['view', b.id]) : { ok: false, out: 'Unknown item' }),
  'POST /show': async (b) => (ID.test(String(b.id)) ? market(['show', b.id]) : { ok: false, out: 'Unknown item' }),
  'POST /edit': async (b) => {
    if (!ID.test(String(b.id))) return { ok: false, out: 'Unknown item' };
    const input = b.id.startsWith('mcp/') ? JSON.stringify({ description: String(b.description ?? ''), url: String(b.url ?? ''), token: String(b.token ?? ''), token_mode: String(b.token_mode ?? '') }) : String(b.text ?? '');
    return market(['edit', b.id], input);
  },
  // the Marketplace in git: status for everyone; root sets the repository (the token goes on stdin) and syncs now
  'GET /git': async () => ({ ...json(await market(['git', 'status', '--json']), 'git'), root: process.getuid?.() === 0 }),
  'POST /git-setup': async (b) => {
    if (process.getuid?.() !== 0) return { ok: false, out: 'Only root sets up the git marketplace' };
    const url = String(b.url || '').trim();
    if (!/^(https?|ssh|git):\/\/\S+$|^[\w.-]+@[\w.-]+:\S+$/.test(url)) return { ok: false, out: 'A git URL, e.g. https://gitlab.example/ai/marketplace.git' };
    const branch = String(b.branch || 'main').trim();
    if (!/^[\w./-]{1,100}$/.test(branch)) return { ok: false, out: 'A branch name' };
    return market(['git', 'setup', url, '--branch', branch], String(b.token ?? '').trim());
  },
  'POST /git-sync': async () => (process.getuid?.() === 0 ? market(['git', 'sync']) : { ok: false, out: 'Only root syncs' }),
  'POST /unshare': async (b) => (ids(b).length ? market(['unshare', ...ids(b)]) : { ok: false, out: 'Nothing to unshare' }),
  // My connections: the MCP servers your Claude loads and your own token for each (yours only, never the team's)
  'GET /connections': async () => connections(false),
  'POST /connections': async (b) => connections(!!b.fresh),
  // the token goes in the POST body, then on paas-market's stdin: never in a URL, argv or a log
  'POST /connect': async (b) => (CONN.test(String(b.id)) && String(b.token ?? '').trim() ? market(['mcp-connect', b.id], String(b.token)) : { ok: false, out: 'Pick a server and enter a token' }),
  'POST /disconnect': async (b) => (CONN.test(String(b.id)) ? market(['mcp-disconnect', b.id]) : { ok: false, out: 'Unknown server' }),
  'POST /setup-mcp': async (b) => {
    if (process.getuid?.() !== 0) return { ok: false, out: 'Only root sets up MCP servers' };
    if (!/^[a-z0-9][a-z0-9_.-]{0,60}$/.test(String(b.name || ''))) return { ok: false, out: 'Unknown server' };
    if (!['shared', 'personal', 'none'].includes(b.mode)) return { ok: false, out: 'Token: shared, personal or none' };
    return market(['setup-mcp', b.name, String(b.url || ''), b.mode], String(b.token ?? ''));
  },
};

// a GET runs paas-market (python, about 0.4 s for list): calls at the same time share one run, and the answer is
// kept for a few seconds (tab switches, Browse + Publish on open); any POST (add, remove, share...) drops it
const GET_TTL = 4000;
const getCache = new Map();   // route -> {at, p: Promise<string>}
function cachedGet(key, fn) {
  const hit = getCache.get(key);
  if (hit && (hit.pending || Date.now() - hit.at < GET_TTL)) return hit.p;
  const e = { at: 0, pending: true };
  e.p = Promise.resolve().then(() => fn({})).then((v) => JSON.stringify(v));
  e.p.then((v) => { e.pending = false; e.at = Date.now(); if (!JSON.parse(v).ok && getCache.get(key) === e) getCache.delete(key); },
    () => { if (getCache.get(key) === e) getCache.delete(key); });
  getCache.set(key, e);
  return e.p;
}

const server = http.createServer(async (req, res) => {
  // only this user's UI may call (it sends the key it gave this process; other users on the VM cannot read it)
  if (process.env.PAAS_PLUGIN_KEY && req.headers['x-paas-key'] !== process.env.PAAS_PLUGIN_KEY) { res.writeHead(403); res.end('{"error":"forbidden"}'); return; }
  res.setHeader('Content-Type', 'application/json');
  const key = `${req.method} ${new URL(req.url, 'http://x').pathname}`;
  const fn = routes[key];
  if (!fn) { res.writeHead(404); res.end('{"error":"not found"}'); return; }
  try {
    if (req.method !== 'GET') { getCache.clear(); res.end(JSON.stringify(await fn(await body(req)))); getCache.clear(); return; }
    res.end(await cachedGet(key, fn));
  } catch (e) { res.writeHead(500); res.end(JSON.stringify({ error: String(e.message || e) })); }
});
server.listen(0, '127.0.0.1', () => console.log(JSON.stringify({ ready: true, port: server.address().port })));
