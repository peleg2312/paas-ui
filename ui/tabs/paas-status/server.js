// Status backend: health checks that need no model (machine, Claude Code, brains), Claude Code usage (tokens, estimated
// cost), and the person's model profile (paas-model: pick one, compatibility check). Read-only and local: files under ~/.claude, `claude mcp list`, and the machine's disk / memory / load.
import http from 'node:http';
import https from 'node:https';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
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

const HOME = os.homedir();
const CL = path.join(HOME, '.claude');
const read = (p) => { try { return fs.readFileSync(p, 'utf8'); } catch { return null; } };
const gb = (n) => `${(n / 1073741824).toFixed(1)} GB`;
// a command without blocking the tab server: {status (null on timeout / not found), stdout, stderr, error}
const runAsync = (cmd, args, { input, timeout = 10000, cwd } = {}) => new Promise((resolve) => {
  const p = execFile(cmd, args, { encoding: 'utf8', timeout, cwd, maxBuffer: 1 << 20 }, (err, stdout, stderr) => resolve({
    status: err ? (typeof err.code === 'number' ? err.code : null) : 0, stdout, stderr, error: err && typeof err.code !== 'number' ? err : undefined }));
  p.stdin.on('error', () => {});
  p.stdin.end(input ?? '');
});

function machine() {
  const disk = (p) => {
    try { const s = fs.statfsSync(p); return { path: p, total: s.blocks * s.bsize, free: s.bavail * s.bsize }; } catch { return null; }
  };
  const devs = new Set();   // one row per disk: /, /home, and the person's home when it sits on yet another disk
  const disks = ['/', '/home', HOME].filter((p) => {
    try { const d = fs.statSync(p).dev; if (devs.has(d)) return false; devs.add(d); return true; } catch { return false; }
  }).map(disk).filter(Boolean);
  return { host: os.hostname(), os: `${os.type()} ${os.release()}`, uptime: os.uptime(), load: os.loadavg(),
    cpus: os.cpus().length, mem: { total: os.totalmem(), free: os.freemem() }, disks };
}

async function brain() {
  const out = [];
  const add = (group, name, status, detail, fix, cmd) => out.push({ group, name, status, detail, ...(status !== 'ok' && fix ? { fix, cmd } : {}) });
  const ADMIN = 'Ask your admin to run the installer again (sh install.sh in the paas-ui repository).';
  for (const d of machine().disks) {
    const free = d.total ? (d.free / d.total) * 100 : 100;
    add('Machine', `Disk ${d.path}`, free < 5 ? 'fail' : free < 10 ? 'warn' : 'ok', `${gb(d.free)} free of ${gb(d.total)} (${free.toFixed(0)}% free)`, 'Free up space on this disk: delete old files, or ask your admin to add disk.');
  }
  for (const c of tlsChecks()) add('Machine', c.name, c.status, c.detail, c.fix, c.cmd);
  // the UI's own setting, else where installers put it, else anywhere on the PATH
  const found = [process.env.CLAUDE_CLI_PATH, path.join(HOME, '.local', 'bin', 'claude'), '/usr/local/bin/claude', '/usr/bin/claude',
    ...String(process.env.PATH || '').split(':').filter(Boolean).map((d) => path.join(d, 'claude'))].find((p) => p && fs.existsSync(p));
  add('Claude Code', 'Installed', found ? 'ok' : 'fail', found || 'claude not found', ADMIN);
  const key = read('/etc/paas/api-key');
  add('Claude Code', 'API key', key && key.trim() ? 'ok' : 'fail', key && key.trim() ? 'set by your admin' : (key === null ? 'cannot read /etc/paas/api-key' : 'empty'), 'Ask your admin to put the API key into /etc/paas/api-key.');
  let settings = {};
  try { settings = JSON.parse(read(path.join(CL, 'settings.json')) || '{}'); add('Settings', 'settings.json', 'ok', 'valid'); } catch { add('Settings', 'settings.json', 'fail', 'not valid JSON', 'Repair ~/.claude/settings.json (or move it away and sign in again).'); }
  let st = {};
  try { st = JSON.parse(read(path.join(CL, 'paas-brains.json')) || '{}'); } catch { /* none yet */ }
  const on = Object.keys(st.on || {});
  add('Brains', 'On', on.length ? 'ok' : 'warn', on.length ? on.join(', ') : 'none', 'Switch on a brain in the Brain tab.');
  for (const n of on) {
    const gone = !fs.existsSync(path.join('/opt/paas/brains', n));
    const ids = st.on[n].plugins || [];
    const off = ids.filter((i) => settings.enabledPlugins?.[i] !== true);
    add('Brains', n, gone ? 'fail' : off.length ? 'warn' : 'ok', gone ? 'removed from this VM' : off.length ? `not enabled: ${off.join(', ')}` : `${ids.length} plugin(s) enabled`,
      'Switch it off and on again in the Brain tab.');
  }
  // the docs library (Brain tab, docs-local): shown once it has documents
  const lib = path.join(CL, 'brain', 'library');
  const ver = read(path.join(lib, 'VERSION'))?.trim();
  const docs = read(path.join(lib, 'MANIFEST.md'))?.match(/\*\*(\d+) unique documents, (\d+) sections\*\*/);
  if (ver && ver !== 'local') {
    add('Docs library', 'Version', 'ok', ver);
    add('Docs library', 'Content', docs ? 'ok' : 'warn', docs ? `${Number(docs[1]).toLocaleString()} documents, ${Number(docs[2]).toLocaleString()} sections` : 'MANIFEST.md unreadable', ADMIN);
  } else if (ver === 'local') add('Docs library', 'Content', 'ok', 'your own documents (Brain tab, Docs library, or add-docs)');
  // a read-only guard and the docs hooks, when a brain brings them: checked like before
  const hooks = JSON.stringify(settings.hooks || {});
  const guard = [path.join(CL, 'hooks', 'block-write-tools.py')].find((f) => fs.existsSync(f));
  if (guard || hooks.includes('block-write-tools.py')) {
    add('Read-only guard', 'Installed', hooks.includes('block-write-tools.py') || !guard ? 'ok' : 'warn', guard ? 'MCP tools and shell commands' : 'from a brain plugin');
    if (guard) {
      const r = await runAsync('python3', [guard], { input: JSON.stringify({ tool_name: 'Bash', tool_input: { command: 'scli --add_volume' } }) });
      add('Read-only guard', 'Blocks an infrastructure change', r.status === 2 ? 'ok' : 'fail', r.status === 2 ? 'test "scli --add_volume" was blocked' : `test command not blocked (exit ${r.status ?? 'timeout'})`, ADMIN);
    }
  }
  const notes = read(path.join(CL, 'brain', 'notes.md'));
  add('Memory', 'notes.md', notes ? 'ok' : 'warn', notes ? `${notes.split('\n').length} lines` : 'missing', 'Sign out and in again: it is created at sign-in.');
  const nc = path.join(CL, 'hooks', 'notes-check.py');
  if (fs.existsSync(nc)) {
    const sc = await runAsync('python3', [nc, '--scan'], { cwd: HOME });
    add('Memory', 'No secrets', sc.status === 0 ? 'ok' : 'fail', sc.status === 0 ? 'notes and captures are clean' : (sc.stdout || '').split('\n')[0] || `check failed (exit ${sc.status ?? 'timeout'})`,
      'Open the file in the Brain tab, Memory, and replace the value with <REDACTED>.');
  }
  const mk = read(path.join(CL, 'paas-market.json'));
  if (mk) { try { add('Marketplace', 'Added items', 'ok', `${Object.keys(JSON.parse(mk).installed || {}).length} items`); } catch { /* unreadable: not shown */ } }
  const ui = read('/opt/paas/ui/VERSION')?.trim();
  if (ui) add('Web UI', 'Version', 'ok', ui);
  for (const c of await sandboxChecks()) add('Sandbox', c.name, c.status, c.detail, c.fix, c.cmd);
  const g = await gatewayCheck();
  add('Model gateway', g.name, g.status, g.detail, g.fix, g.cmd);
  return out;
}

// ---- the gate's TLS certificate (/etc/paas/tls/*.crt): days left, warn under 30
const TLS_DIR = process.env.PAAS_TLS_DIR || '/etc/paas/tls';
export function tlsChecks(dir = TLS_DIR, now = Date.now()) {
  let names = [];
  try { names = fs.readdirSync(dir).filter((f) => f.endsWith('.crt')); } catch { return []; }
  return names.map((f) => {
    const p = path.join(dir, f);
    try {
      const end = Date.parse(new crypto.X509Certificate(fs.readFileSync(p)).validTo);
      const days = Math.floor((end - now) / 864e5);
      return { name: `Certificate ${f}`, status: days < 0 ? 'fail' : days < 30 ? 'warn' : 'ok',
        detail: days < 0 ? `expired on ${new Date(end).toISOString().slice(0, 10)}` : `valid until ${new Date(end).toISOString().slice(0, 10)} (${days} days)`,
        fix: 'Ask your admin to put a renewed certificate in /etc/paas/tls and restart the gate.', cmd: `openssl x509 -enddate -noout -in ${p}` };
    } catch (e) {
      return { name: `Certificate ${f}`, status: 'warn', detail: `cannot read it (${e.code || e.message})` };
    }
  });
}

// ---- the model gateway (LiteLLM) of the profile in force: does it answer, and does it take the key
const settingsEnv = (p) => { try { return JSON.parse(read(p) || '{}').env || {}; } catch { return {}; } };
async function gatewayTarget() {
  let base = '';
  const env = await runAsync(MODEL_BIN, ['env', '--json'], { cwd: HOME });
  try { base = JSON.parse(env.stdout).base_url || ''; } catch { /* no paas-model: the settings below */ }
  base ||= settingsEnv(path.join(CL, 'settings.json')).ANTHROPIC_BASE_URL || settingsEnv(MANAGED_SETTINGS).ANTHROPIC_BASE_URL || '';
  const k = await runAsync(MODEL_BIN, ['api-key'], { cwd: HOME });
  const key = (k.status === 0 && k.stdout.trim()) || (read('/etc/paas/api-key') || '').trim();
  return { base: String(base).replace(/\/+$/, ''), key };
}
export function probe(url, key, timeout = 5000) {   // -> {code} or {error}
  return new Promise((resolve) => {
    let u;
    try { u = new URL(url); } catch { resolve({ error: 'not a valid address' }); return; }
    const headers = key ? { 'x-api-key': key, authorization: `Bearer ${key}` } : {};
    const req = (u.protocol === 'https:' ? https : http).get(u, { headers, timeout }, (res) => { res.resume(); resolve({ code: res.statusCode }); });
    req.on('timeout', () => { req.destroy(new Error(`no answer in ${timeout / 1000} s`)); });
    req.on('error', (e) => resolve({ error: e.code && e.code !== 'ERR_SOCKET_CONNECTION_TIMEOUT' ? `${e.code}: ${e.message}` : e.message }));
  });
}
export async function gatewayCheck(target = gatewayTarget) {
  const { base, key } = await target();
  const name = 'Answers and accepts the key';
  if (!base) return { name, status: 'warn', detail: 'no gateway address set (no model profile, no ANTHROPIC_BASE_URL)', fix: 'Ask your admin to add a model profile (Users tab, Models) or run the installer with the gateway address.' };
  const curl = `curl -sS -m 5 ${base}/health/liveliness`;
  const r = await probe(`${base}/v1/models`, key);
  if (r.error) return { name, status: 'fail', detail: `${base} unreachable: ${r.error}`, fix: 'Check that the gateway runs and this VM can reach it (address, firewall, proxy).', cmd: curl };
  if (r.code === 401 || r.code === 403) return { name, status: 'fail', detail: `${base} refused the key (HTTP ${r.code})`, fix: 'Ask your admin for a valid gateway key: sh install.sh --api-key-file <file>, or the profile\'s key in Users, Models.' };
  if (r.code >= 200 && r.code < 300) return { name, status: 'ok', detail: `${base} answers, key accepted` };
  const h = await probe(`${base}/health/liveliness`, '');   // a gateway with no /v1/models: is it alive at all?
  if (h.code >= 200 && h.code < 300) return { name, status: 'ok', detail: `${base} is up (health ok; /v1/models gave HTTP ${r.code}, key not checked)` };
  return { name, status: 'warn', detail: `${base} answered HTTP ${r.code}`, fix: 'Check the gateway address in the model profile (Users tab, Models).', cmd: curl };
}

// ---- Bash sandbox (install.sh --sandbox on, docs/SANDBOX.md): is it on in the managed settings, are bubblewrap and
// socat there, and can bubblewrap make its namespaces as this person (run here, as them). On + not working = Claude
// Code refuses to start (sandbox.failIfUnavailable), so that is a fail; off, a missing bwrap is only worth a look.
const MANAGED_SETTINGS = process.env.PAAS_MANAGED_SETTINGS || '/etc/claude-code/managed-settings.json';
export async function sandboxChecks({ managed = MANAGED_SETTINGS, PATH = process.env.PATH, run = runAsync } = {}) {
  let sb = {};
  try { sb = JSON.parse(read(managed) || '{}').sandbox || {}; } catch { /* unreadable: treated as off */ }
  const on = sb.enabled === true;
  const which = (bin, own) => [own, ...String(PATH || '').split(':').filter(Boolean).map((d) => path.join(d, bin)), `/usr/bin/${bin}`]
    .find((p) => p && fs.existsSync(p));
  const bad = on ? 'fail' : 'warn';
  const ADMIN = 'Ask your admin: dnf install bubblewrap socat, then sh install.sh --sandbox on (docs/SANDBOX.md).';
  const res = [{ name: 'Sandbox for Claude\'s commands', status: 'ok',
    detail: on ? `on: writes only in your home, /tmp and the project; ${(sb.network?.allowedDomains || []).length} allowed hosts`
      : 'off on this VM (your admin can turn it on: install.sh --sandbox on)' }];
  const bwrap = which('bwrap', sb.bwrapPath);
  const socat = which('socat', sb.socatPath);
  res.push({ name: 'bubblewrap (bwrap)', status: bwrap ? 'ok' : bad, detail: bwrap || 'not installed', fix: ADMIN });
  res.push({ name: 'socat', status: socat ? 'ok' : bad, detail: socat || 'not installed', fix: ADMIN });
  if (bwrap) {
    const r = await run(bwrap, ['--ro-bind', '/', '/', '--dev', '/dev', '--proc', '/proc', '--unshare-all', 'true'], { timeout: 10000 });
    const err = String(r.stderr || r.error?.message || '').trim().split('\n')[0];
    res.push({ name: 'Namespaces', status: r.status === 0 ? 'ok' : bad,
      detail: r.status === 0 ? 'bwrap can start a sandbox for you' : `bwrap failed: ${err || `exit ${r.status ?? 'timeout'}`}`,
      fix: 'Ask your admin: sysctl user.max_user_namespaces must be above 0 (docs/SANDBOX.md, RHEL 9).', cmd: 'sysctl user.max_user_namespaces' });
  }
  return res;
}

// ---- usage: tokens and estimated cost from Claude Code's own session logs (~/.claude/projects/**/*.jsonl),
// per-file cache keyed by mtime so a refresh only re-reads what changed
const ROOT = path.join(CL, 'projects');
// API list prices, $ per million tokens: [input, output, cache read]. Cache writes: 1.25x input (5 min), 2x (1 hour).
const PRICES = [
  [/fable|mythos/, [10, 50, 0.25]], [/opus-5-5/, [4, 20, 0.2]], [/opus/, [5, 25, 0.5]],
  [/sonnet-5/, [2, 10, 0.2]], [/sonnet/, [3, 15, 0.3]], [/haiku-5/, [0.1, 0.5, 0.01]], [/haiku/, [1, 5, 0.1]],
];
const price = (model) => (PRICES.find(([re]) => re.test(model || '')) || [null, [4, 20, 0.2]])[1];
const cache = new Map();   // file -> {size, mtime, offset, rows: Map}

// Incremental: a grown file is read from the last complete line on, in chunks (never the whole file as one string).
function rowsOf(file) {
  const st = fs.statSync(file);
  let hit = cache.get(file);
  if (hit && hit.size === st.size && hit.mtime === st.mtimeMs) return hit.list;
  if (!hit || st.size < hit.offset) hit = { offset: 0, rows: new Map() };   // new or truncated: from the start
  const fd = fs.openSync(file, 'r');
  try {
    const buf = Buffer.allocUnsafe(8 << 20);
    let rest = Buffer.alloc(0);
    for (let pos = hit.offset; pos < st.size;) {
      const n = fs.readSync(fd, buf, 0, Math.min(buf.length, st.size - pos), pos);
      if (!n) break;
      pos += n;
      rest = Buffer.concat([rest, buf.subarray(0, n)]);
      const end = rest.lastIndexOf(10) + 1;   // keep a half-written last line for the next read
      if (!end) continue;
      for (const line of rest.subarray(0, end).toString('utf8').split('\n')) addLine(hit.rows, line, file);
      hit.offset += end;
      rest = rest.subarray(end);
    }
  } finally { fs.closeSync(fd); }
  hit.list = [...hit.rows.values()];
  hit.size = st.size; hit.mtime = st.mtimeMs;
  cache.set(file, hit);
  return hit.list;
}

function addLine(rows, line, file) {   // message id -> row (streamed messages repeat their usage)
  if (!line.includes('"usage"')) return;
  let d;
  try { d = JSON.parse(line); } catch { return; }
  const m = d.message;
  if (d.type !== 'assistant' || !m?.usage || m.model === '<synthetic>') return;
  const u = m.usage;
  const c1h = u.cache_creation?.ephemeral_1h_input_tokens ?? 0;
  const c5m = (u.cache_creation_input_tokens ?? 0) - c1h;
  const [pin, pout, pread] = price(m.model);
  rows.set(m.id || `${d.uuid}`, {
    id: m.id || d.uuid, day: (d.timestamp || '').slice(0, 10), model: m.model, project: d.cwd || path.basename(path.dirname(file)),
    session: d.sessionId, input: u.input_tokens ?? 0, output: u.output_tokens ?? 0,
    cacheRead: u.cache_read_input_tokens ?? 0, cacheWrite: u.cache_creation_input_tokens ?? 0,
    cost: ((u.input_tokens ?? 0) * pin + (u.output_tokens ?? 0) * pout + (u.cache_read_input_tokens ?? 0) * pread
      + c5m * pin * 1.25 + c1h * pin * 2) / 1e6,
  });
}

function files(dir, out = []) {
  let entries = [];
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) files(p, out);
    else if (e.name.endsWith('.jsonl')) out.push(p);
  }
  return out;
}

function summary(days) {
  const since = new Date(Date.now() - days * 864e5).toISOString().slice(0, 10);
  const add = (map, key, r) => {
    const a = map.get(key) || { key, tokens: 0, output: 0, cost: 0, messages: 0 };
    a.tokens += r.input + r.output + r.cacheRead + r.cacheWrite; a.output += r.output; a.cost += r.cost; a.messages += 1;
    map.set(key, a);
  };
  const byDay = new Map(), byModel = new Map(), byProject = new Map(), bySession = new Map();
  const total = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, cost: 0, messages: 0 };
  const seen = new Set();   // one API response is logged once per content block and can appear in several files
  for (const f of files(ROOT)) {
    for (const r of rowsOf(f)) {
      if (seen.has(r.id)) continue;
      seen.add(r.id);
      if (r.day < since) continue;
      for (const k of ['input', 'output', 'cacheRead', 'cacheWrite', 'cost']) total[k] += r[k];
      total.messages += 1;
      add(byDay, r.day, r); add(byModel, r.model, r); add(byProject, r.project, r);
      add(bySession, `${r.session}|${r.project}`, r);
    }
  }
  const top = (m, n) => [...m.values()].sort((a, b) => b.cost - a.cost).slice(0, n);
  const daysList = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10);
    daysList.push(byDay.get(d) || { key: d, tokens: 0, output: 0, cost: 0, messages: 0 });
  }
  return { days: daysList, total, sessions: bySession.size, models: top(byModel, 8), projects: top(byProject, 10),
    topSessions: top(bySession, 10).map((s) => ({ ...s, session: s.key.split('|')[0], project: s.key.split('|')[1] })) };
}

// `claude mcp list` starts every server to check it (10-60 s): cached for two minutes, one run at a time
let mcpCache = null;
let mcpRun = null;
const claudeBin = () => process.env.CLAUDE_CLI_PATH || [path.join(HOME, '.local', 'bin', 'claude'), '/usr/local/bin/claude'].find((p) => fs.existsSync(p)) || 'claude';
function mcp(fresh) {
  if (!fresh && mcpCache && Date.now() - mcpCache.at < 120000) return Promise.resolve(mcpCache);
  mcpRun ??= new Promise((resolve) => {
    execFile(claudeBin(), ['mcp', 'list'], { timeout: 120000, cwd: HOME, maxBuffer: 1 << 20 }, (err, stdout) => {
      const servers = [];
      for (const line of String(stdout || '').split('\n')) {
        const m = line.match(/^([\w.@/-]+): .* - (.+)$/);
        if (!m) continue;
        const s = m[2];
        servers.push({ name: m[1], status: /failed to connect|✗|✘/i.test(s) ? 'fail' : /auth|fail/i.test(s) || !/connected/i.test(s) ? 'warn' : 'ok', detail: s.replace(/^[✓✔✗✘!]\s*/, '') });
      }
      mcpCache = { at: Date.now(), servers, error: servers.length ? null : (err ? String(err.message).split('\n')[0] : 'no MCP servers configured') };
      mcpRun = null;
      resolve(mcpCache);
    });
  });
  return mcpRun;
}

// ---- model profiles (paas-model): the person's own choice, applied to their settings.json; the compatibility check
const MODEL_BIN = process.env.PAAS_MODEL_BIN || ['/opt/paas/bin/paas-model'].find((p) => fs.existsSync(p)) || 'paas-model';
const PROFILE = /^[a-z0-9][a-z0-9_-]{0,31}$/;
const pm = (args, timeout = 30000) => new Promise((resolve) => {
  execFile(MODEL_BIN, args, { timeout, cwd: HOME, maxBuffer: 1 << 20 }, (err, stdout, stderr) => { const r = explainFailure(err, stdout, stderr, 'paas-model', 'the git server'); resolve({ ...r, stdout: String(stdout || ''), out: r.out || String(err?.message || '') }); });
});
const pmJson = async (args, timeout) => {
  const r = await pm(args, timeout);
  try { return { ok: true, ...JSON.parse(r.stdout.trim()) }; } catch { return { ok: false, out: r.out || 'paas-model gave no JSON' }; }
};
async function modelInfo() {
  const [list, cur] = await Promise.all([pmJson(['list', '--json']), pmJson(['current', '--json'])]);
  if (!list.ok) return { ok: false, out: /ENOENT/.test(list.out) ? 'paas-model is not installed: ask your admin to run the installer again.' : list.out };
  return { ok: true, default: list.default, profiles: list.profiles.map(({ key_file, ...p }) => p), current: cur.ok ? cur : null };
}
const routesModel = {
  'GET /model': () => modelInfo(),
  // switch: my own choice (null = back to the team brain's / VM default), then apply it to settings.json
  'POST /model-use': async (b) => {
    const n = b.name === null || b.name === '' ? '--clear' : String(b.name || '');
    if (n !== '--clear' && !PROFILE.test(n)) return { ok: false, out: 'Unknown profile' };
    const u = await pm(['use', n]);
    if (!u.ok) return { ok: false, out: u.out };
    const a = await pm(['apply']);
    return a.ok ? { ...(await modelInfo()), said: a.out } : { ok: false, out: a.out };
  },
  'POST /model-apply': async () => { const a = await pm(['apply']); return a.ok ? { ...(await modelInfo()), said: a.out } : { ok: false, out: a.out }; },
  'POST /model-check': async (b) => (PROFILE.test(String(b.name || '')) ? pmJson(['check', b.name, '--json'], 90000) : { ok: false, out: 'Unknown profile' }),
};
const readBody = (req) => new Promise((resolve) => {
  let s = '';
  req.on('data', (c) => { s += c; if (s.length > 10000) req.destroy(); });
  req.on('end', () => { try { resolve(JSON.parse(s || '{}')); } catch { resolve({}); } });
});

const server = http.createServer(async (req, res) => {
  // only this user's UI may call (it sends the key it gave this process; other users on the VM cannot read it)
  if (process.env.PAAS_PLUGIN_KEY && req.headers['x-paas-key'] !== process.env.PAAS_PLUGIN_KEY) { res.writeHead(403); res.end('{"error":"forbidden"}'); return; }
  res.setHeader('Content-Type', 'application/json');
  const url = new URL(req.url, 'http://x');
  try {
    if (req.method === 'GET' && url.pathname === '/status') return res.end(JSON.stringify({ machine: machine(), checks: await brain() }));
    if (req.method === 'GET' && url.pathname === '/summary') {
      const days = Math.min(Math.max(parseInt(url.searchParams.get('days') || '30', 10) || 30, 1), 365);
      return res.end(JSON.stringify(summary(days)));
    }
    const mf = routesModel[`${req.method} ${url.pathname}`];
    if (mf) return res.end(JSON.stringify(await mf(req.method === 'POST' ? await readBody(req) : {})));
    if (req.method === 'GET' && url.pathname === '/mcp') return res.end(JSON.stringify(await mcp(url.searchParams.get('fresh') === '1')));
  } catch (e) {
    res.writeHead(500); return res.end(JSON.stringify({ error: String(e) }));
  }
  res.writeHead(404); res.end('{"error":"not found"}');
});
server.listen(0, '127.0.0.1', () => console.log(JSON.stringify({ ready: true, port: server.address().port })));
