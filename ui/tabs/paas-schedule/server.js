// Schedule backend: prompts / skills run by `claude -p` at set times on this VM. Jobs live in
// ~/.claude/paas-schedule/jobs.json (the one source of truth); each run's answer is saved to ~/reports/scheduled/ and,
// as a normal Claude Code session, shows up under Conversations (Continue in Chat opens it).
// The clock: when root's paas-schedule.timer is installed it calls this file every minute (`--tick`), which starts each
// person's due jobs as that person (`--run`), signed in or not. Without the timer this UI process keeps the clock itself
// (only while the person's UI runs). Either way a run is one `--run` process: it takes the job's run lock, so the timer
// and Run now never run a job twice at once. A missed run is caught up only within an hour.
// node server.js                 the tab's HTTP backend (started by the UI as the person)
// node server.js --tick          (root) start every person's due jobs
// node server.js --run <id> [--why scheduled --slot <iso>]   (as the person) one run
// node server.js --self-test     the schedule arithmetic
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HOME = os.homedir();
const SELF = fileURLToPath(import.meta.url);
const STORE = process.env.PAAS_SCHEDULE_STORE || path.join(HOME, '.claude', 'paas-schedule', 'jobs.json');
const OUT = path.join(HOME, 'reports', 'scheduled');
const CATCH_UP_MS = 60 * 60 * 1000;
const RUN_TIMEOUT_MS = 30 * 60 * 1000;
const TIMER_UNIT = '/etc/systemd/system/paas-schedule.timer';
const SCHEDULE_ENV = process.env.PAAS_SCHEDULE_ENV || '/etc/paas/schedule.env';
const AUDIT = '/opt/paas/bin/paas-audit';

// KEY=VALUE lines (# comments, optional quotes); a missing file is {}
function readEnv(file) {
  const env = {};
  let s = '';
  try { s = fs.readFileSync(file, 'utf8'); } catch { return env; }
  for (const line of s.split('\n')) {
    const m = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)=(.*)$/.exec(line);
    if (m) env[m[1]] = m[2].trim().replace(/^(['"])(.*)\1$/, '$2');
  }
  return env;
}
// unattended runs: cheaper model and a spend cap per run. Env vars win, then /etc/paas/schedule.env (root, VM-wide)
// unset: the model of the person's model profile (paas-model env; Claude Code profiles only), else sonnet
let profileModel = { at: 0, model: null };
const MODEL_BIN = process.env.PAAS_MODEL_BIN || '/opt/paas/bin/paas-model';
function modelOfProfile() {
  if (Date.now() - profileModel.at < 30000) return profileModel.model;
  let model = null;
  try {
    if (fs.existsSync(MODEL_BIN)) {
      const e = JSON.parse(execFileSync(MODEL_BIN, ['env', '--json'], { timeout: 10000, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
      if (e.engine === 'claude' && e.model) model = e.model;
    }
  } catch { /* no profile tool or no profile: the old default */ }
  profileModel = { at: Date.now(), model };
  return model;
}
const settings = () => {
  const f = readEnv(SCHEDULE_ENV);
  return { f, model: process.env.PAAS_SCHEDULE_MODEL || f.PAAS_SCHEDULE_MODEL || modelOfProfile() || 'sonnet', budget: process.env.PAAS_SCHEDULE_BUDGET || f.PAAS_SCHEDULE_BUDGET || '2' };
};
const claudeBin = () => process.env.CLAUDE_CLI_PATH || [path.join(HOME, '.local', 'bin', 'claude'), '/usr/local/bin/claude'].find((p) => fs.existsSync(p)) || 'claude';
// root's timer keeps the clock (PAAS_SCHEDULE_CLOCK=ui|system forces one)
const systemClock = () => process.env.PAAS_SCHEDULE_CLOCK === 'system' || (process.env.PAAS_SCHEDULE_CLOCK !== 'ui' && fs.existsSync(TIMER_UNIT));

// ---- jobs.json: read fresh every time; every change under a lock file, so the tab, the timer's runs and Run now
// never write over each other
const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
function load(store = STORE) {
  try { return JSON.parse(fs.readFileSync(store, 'utf8')).jobs || []; } catch { return []; }
}
function withStore(fn) {
  const lock = `${STORE}.lock`;
  fs.mkdirSync(path.dirname(STORE), { recursive: true });
  for (let i = 0; ; i++) {
    try { fs.closeSync(fs.openSync(lock, 'wx')); break; } catch (e) {
      if (e.code !== 'EEXIST') throw e;
      try { if (Date.now() - fs.statSync(lock).mtimeMs > 30000) fs.unlinkSync(lock); } catch { /* gone already */ }   // left by a crash
      if (i > 200) throw new Error('jobs file is busy');
      sleep(50);
    }
  }
  try {
    const jobs = load();
    const r = fn(jobs);
    if (r !== false) {
      fs.writeFileSync(`${STORE}.tmp`, JSON.stringify({ jobs }, null, 2));
      fs.renameSync(`${STORE}.tmp`, STORE);
    }
    return r;
  } finally { try { fs.unlinkSync(lock); } catch { /* ok */ } }
}

// ---- run lock per job: a file holding the pid of the run; a dead pid or a very old file is stale
const runLock = (id, store = STORE) => path.join(path.dirname(store), `run-${String(id).replace(/[^\w-]/g, '')}.lock`);
function lockAlive(file) {
  try {
    const pid = Number(fs.readFileSync(file, 'utf8'));
    if (Date.now() - fs.statSync(file).mtimeMs > RUN_TIMEOUT_MS + 10 * 60000) return false;
    process.kill(pid, 0);
    return true;
  } catch (e) { return e.code === 'EPERM'; }
}
function takeLock(file) {
  if (lockAlive(file)) return false;
  try { fs.unlinkSync(file); } catch { /* none */ }
  try { fs.writeFileSync(file, String(process.pid), { flag: 'wx' }); return true; } catch { return false; }
}

// the latest planned start at or before `now` (a Date), or null when the job never ran in the last week
function lastSlot(job, now = new Date()) {
  const [h, m] = job.time.split(':').map(Number);
  for (let back = 0; back <= 7; back++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - back, h, m);
    if (d > now) continue;
    const wd = d.getDay();
    if (job.repeat === 'weekdays' && (wd === 0 || wd === 6)) continue;
    if (job.repeat === 'weekly' && wd !== Number(job.day)) continue;
    return d;
  }
  return null;
}
function nextSlot(job, now = new Date()) {
  for (let ahead = 0; ahead <= 8; ahead++) {
    const probe = new Date(now.getFullYear(), now.getMonth(), now.getDate() + ahead, 23, 59, 59);
    const s = lastSlot(job, probe);
    if (s && s > now) return s;
  }
  return null;
}
// [{job, slot}] due now: enabled, planned within the catch-up hour, that slot not taken yet
function due(jobs, now = new Date()) {
  const out = [];
  for (const j of jobs) {
    if (!j.enabled || !TIME.test(j.time || '')) continue;
    const s = lastSlot(j, now);
    if (!s || now - s > CATCH_UP_MS || (j.lastSlot && new Date(j.lastSlot) >= s)) continue;
    out.push({ job: j, slot: s });
  }
  return out;
}

const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'job';
const stamp = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`;

// --run: one run, as the person. Prints "started" or "busy: <why>" first (Run now waits for that line).
function runOne(id, why, slot) {
  for (const s of [process.stdout, process.stderr]) s.on('error', () => {});   // Run now closes our pipe after the first line
  const lock = runLock(id);
  let job = null;
  const verdict = withStore((jobs) => {
    const j = jobs.find((x) => x.id === id);
    if (!j) return 'busy: No such job';
    if (slot) {                                       // a scheduled slot: once only, also when the job is busy
      if (j.lastSlot && new Date(j.lastSlot) >= new Date(slot)) return 'busy: already ran';
      j.lastSlot = new Date(slot).toISOString();
    }
    if (!takeLock(lock)) return 'busy: Already running';
    job = { ...j };
    return 'started';
  });
  console.log(verdict);
  if (!job) return;
  const started = new Date();
  const cwd = job.folder.replace(/^~(?=\/|$)/, HOME);
  let proc;
  try { fs.mkdirSync(cwd, { recursive: true }); } catch { /* claude reports the bad folder */ }
  const st = settings();
  // the plugin key is not for Claude's tools; schedule.env fills what the environment leaves unset
  const { PAAS_PLUGIN_KEY, ...env } = { CLAUDE_CODE_ENTRYPOINT: 'paas-ui', ...st.f, ...process.env };
  const args = ['-p', job.prompt, '--output-format', 'json', '--model', st.model, '--max-budget-usd', st.budget];
  let out = '';
  let err = '';
  const finish = (code) => {
    clearTimeout(timer);
    let result = null;
    try { result = JSON.parse(out); } catch { /* not JSON: an error before the run started */ }
    const ok = code === 0 && !!result && !result.is_error;
    const text = result?.result ?? (err || out || `claude exited with code ${code}`);
    const seconds = Math.round((Date.now() - started) / 1000);
    let file = `${slug(job.name)}-${stamp(started)}.md`;
    for (let n = 2; fs.existsSync(path.join(OUT, file)); n++) file = `${slug(job.name)}-${stamp(started)}-${n}.md`;   // two runs in one minute
    try {
      fs.mkdirSync(OUT, { recursive: true });
      fs.writeFileSync(path.join(OUT, file), `# ${job.name}\n\n_${started.toLocaleString()} · ${why} · ${ok ? 'finished' : 'failed'} in ${seconds} s · prompt: ${job.prompt.replace(/\n/g, ' ')}_\n\n${text}\n`);
    } catch (e) { console.error(`report: ${e.message}`); }
    try {
      withStore((jobs) => {
        const j = jobs.find((x) => x.id === job.id);
        if (!j) return false;
        j.runs = [{ at: started.toISOString(), why, ok, seconds, report: file, session: result?.session_id || null, folder: job.folder }, ...(j.runs || [])].slice(0, 20);
        return true;
      });
    } finally { try { fs.unlinkSync(lock); } catch { /* ok */ } }
    // audit, as the person (the journal's _UID is theirs); best effort
    if (fs.existsSync(AUDIT)) {
      const a = spawn(AUDIT, ['log', 'schedule-run', `name=${job.name}`, `ok=${ok}`, `seconds=${seconds}`, `report=${file}`], { stdio: 'ignore' });
      a.on('error', () => {});
    }
    console.log(`${job.name}: ${ok ? 'finished' : 'failed'} in ${seconds} s, ${file}`);
  };
  try { proc = spawn(claudeBin(), args, { cwd, env }); } catch (e) { err = String(e.message || e); finish(127); return; }
  proc.stdout.on('data', (c) => { out += c; });
  proc.stderr.on('data', (c) => { err += c; });
  const timer = setTimeout(() => proc.kill('SIGTERM'), RUN_TIMEOUT_MS);
  let closed = false;
  proc.on('error', (e) => { if (!closed) { closed = true; err = String(e.message || e); finish(127); } });
  proc.on('close', (code) => { if (!closed) { closed = true; finish(code); } });
  for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { err += `\nstopped (${sig})`; proc.kill('SIGTERM'); });
}

// start `--run` detached from this process; resolves with its first line ("started" / "busy: ...")
function startRun(id, why, slot) {
  const { PAAS_PLUGIN_KEY, ...env } = process.env;
  const args = [SELF, '--run', id, '--why', why, ...(slot ? ['--slot', slot.toISOString()] : [])];
  const p = spawn(process.execPath, args, { env, detached: true, stdio: ['ignore', 'pipe', 'ignore'] });
  return new Promise((resolve) => {
    let first = '';
    const done = (v) => { p.stdout.removeAllListeners('data'); p.stdout.destroy(); p.unref(); resolve(v); };
    const t = setTimeout(() => done('started'), 10000);
    p.stdout.on('data', (c) => { first += c; if (first.includes('\n')) { clearTimeout(t); done(first.split('\n')[0]); } });
    p.on('error', (e) => { clearTimeout(t); resolve(`busy: ${e.message}`); });
    p.on('exit', () => { clearTimeout(t); resolve(first.split('\n')[0] || 'busy: the run did not start'); });
  });
}

// --tick (root): each person with a UI account (/etc/paas/users/<user>.env) and due jobs gets their run, as themselves
function tick() {
  const dir = process.env.PAAS_USERS_DIR || '/etc/paas/users';
  let users = [];
  try { users = fs.readdirSync(dir).filter((f) => f.endsWith('.env')).map((f) => f.slice(0, -4)); } catch { return; }
  const systemd = fs.existsSync('/run/systemd/system') && process.env.PAAS_SCHEDULE_NO_SYSTEMD !== '1';
  const limits = systemd ? readEnv('/etc/systemd/system/paas-ui@.service.d/limits.conf') : {};   // the person's UI budget
  for (const u of users) {
    let pw;
    try { pw = execFileSync('getent', ['passwd', u], { encoding: 'utf8' }).trim().split(':'); } catch { continue; }
    const [, , uid, gid, , home, shell] = pw;
    if (!home || Number(uid) === 0) continue;
    const store = path.join(home, '.claude', 'paas-schedule', 'jobs.json');
    const list = due(load(store));
    if (!list.length) continue;
    const uenv = readEnv(path.join(dir, `${u}.env`));
    const env = {
      HOME: home, USER: u, LOGNAME: u, SHELL: shell || '/bin/bash', NODE_ENV: 'production', CLAUDE_CODE_ENTRYPOINT: 'paas-ui',
      PATH: uenv.PATH || '/opt/paas/ui/node/bin:/usr/local/bin:/usr/bin:/bin', LANG: process.env.LANG || 'C.UTF-8',
    };
    for (const k of ['CLAUDE_CLI_PATH', 'PAAS_SCHEDULE_MODEL', 'PAAS_SCHEDULE_BUDGET']) {
      const v = process.env[k] || uenv[k];
      if (v) env[k] = v;
    }
    for (const { job, slot } of list) {
      const run = [process.execPath, SELF, '--run', job.id, '--why', 'scheduled', '--slot', slot.toISOString()];
      let cmd;
      let args;
      if (systemd) {     // its own transient unit: a long run does not hold up the next tick, and is not killed with it
        const who = /^\d+$/.test(u) ? uid : u;   // an all-digit name would be read as a UID
        cmd = 'systemd-run';
        args = ['--quiet', '--collect', `--unit=paas-schedule-u${uid}-${job.id}-${Date.now().toString(36)}`, `--uid=${who}`, `--gid=${gid}`,
          `--working-directory=${home}`, '-p', 'UMask=0022', ...Object.entries(limits).flatMap(([k, v]) => ['-p', `${k}=${v}`]),
          ...Object.entries(env).flatMap(([k, v]) => ['-E', `${k}=${v}`]), ...run];
      } else {           // no systemd (tests, containers): runuser, detached
        cmd = 'runuser';
        args = ['-u', u, '--', 'env', '-i', ...Object.entries(env).map(([k, v]) => `${k}=${v}`), 'sh', '-c', 'cd "$HOME" 2>/dev/null || cd /; exec "$@"', 'sh', ...run];
      }
      console.log(`${u}: starting "${job.name}" (planned ${slot.toISOString()})`);
      const p = spawn(cmd, args, { detached: true, stdio: 'ignore' });
      p.on('error', (e) => console.error(`${u}: ${cmd}: ${e.message}`));
      p.unref();
    }
  }
}

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
function clean(b) {
  const job = {
    name: String(b.name || '').trim().slice(0, 80), prompt: String(b.prompt || '').trim().slice(0, 8000),
    folder: String(b.folder || '~/chats').trim() || '~/chats', repeat: ['daily', 'weekdays', 'weekly'].includes(b.repeat) ? b.repeat : 'daily',
    time: String(b.time || ''), day: Math.min(Math.max(Number(b.day) || 0, 0), 6), enabled: b.enabled !== false,
  };
  if (!job.name) return 'Give the schedule a name.';
  if (!job.prompt) return 'Write what Claude should do: a question, or a skill such as /morning-check.';
  if (!TIME.test(job.time)) return 'Pick a time, for example 07:00.';
  if (!/^(~|\/)[\w./ -]*$/.test(job.folder) || job.folder.includes('..')) return 'Folder must start with ~ or /, for example ~/chats.';
  return job;
}

function body(req) {
  return new Promise((resolve, reject) => {
    let s = '';
    req.on('data', (c) => { s += c; if (s.length > 100000) req.destroy(); });
    req.on('end', () => { try { resolve(JSON.parse(s || '{}')); } catch (e) { reject(e); } });
  });
}

const view = (j) => ({ ...j, running: lockAlive(runLock(j.id)), next: j.enabled ? nextSlot(j)?.toISOString() || null : null });
const routes = {
  'GET /jobs': () => {
    const st = settings();
    return { jobs: load().map(view), now: new Date().toISOString(), tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
      clock: systemClock() ? 'system' : 'ui', model: st.model, budget: st.budget };
  },
  'POST /job': (b) => {
    const job = clean(b);
    if (typeof job === 'string') return { ok: false, out: job };
    withStore((jobs) => {
      const old = jobs.find((x) => x.id === b.id);
      if (old) Object.assign(old, job, { lastSlot: lastSlot(job)?.toISOString() || null });   // no instant run after an edit
      else jobs.push({ ...job, id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, runs: [], lastSlot: lastSlot(job)?.toISOString() || null });
    });
    return { ok: true };
  },
  'POST /job-delete': (b) => {
    withStore((jobs) => { const i = jobs.findIndex((x) => x.id === b.id); if (i < 0) return false; jobs.splice(i, 1); return true; });
    return { ok: true };
  },
  'POST /run': async (b) => {
    if (!load().some((x) => x.id === b.id)) return { ok: false, out: 'No such job' };
    const r = await startRun(String(b.id), 'run now');
    return r === 'started' ? { ok: true } : { ok: false, out: r.replace(/^busy: /, '') };
  },
  'GET /report': (_b, q) => {
    const name = path.basename(String(q.get('file') || ''));
    try { return { ok: true, text: fs.readFileSync(path.join(OUT, name), 'utf8') }; } catch { return { ok: false, out: 'Report not found' }; }
  },
};

function serve() {
  // the fallback clock: only while root's timer is not installed (checked each time, so installing it later just works)
  setInterval(() => {
    if (systemClock()) return;
    for (const { job, slot } of due(load())) startRun(job.id, 'scheduled', slot).catch(() => {});
  }, 30000);
  const server = http.createServer(async (req, res) => {
    // only this user's UI may call (it sends the key it gave this process; other users on the VM cannot read it)
    if (process.env.PAAS_PLUGIN_KEY && req.headers['x-paas-key'] !== process.env.PAAS_PLUGIN_KEY) { res.writeHead(403); res.end('{"error":"forbidden"}'); return; }
    res.setHeader('Content-Type', 'application/json');
    const url = new URL(req.url, 'http://x');
    const fn = routes[`${req.method} ${url.pathname}`];
    if (!fn) { res.writeHead(404); res.end('{"error":"not found"}'); return; }
    try {
      res.end(JSON.stringify(await fn(req.method === 'POST' ? await body(req) : {}, url.searchParams)));
    } catch (e) {
      res.writeHead(500); res.end(JSON.stringify({ error: String(e.message || e) }));
    }
  });
  server.listen(0, '127.0.0.1', () => console.log(JSON.stringify({ ready: true, port: server.address().port })));
}

const argv = process.argv.slice(2);
const opt = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
if (argv[0] === '--self-test') {          // node server.js --self-test: the schedule arithmetic
  const at = (s) => new Date(s);
  const eq = (a, b) => { if (String(a) !== String(b)) { console.error(`FAIL ${a} != ${b}`); process.exit(1); } };
  eq(lastSlot({ repeat: 'daily', time: '07:00' }, at('2026-10-27T08:00')), at('2026-10-27T07:00'));
  eq(lastSlot({ repeat: 'daily', time: '07:00' }, at('2026-10-27T06:59')), at('2026-10-26T07:00'));
  eq(lastSlot({ repeat: 'weekdays', time: '07:00' }, at('2026-10-26T06:00')), at('2026-10-23T07:00'));   // Mon early -> Fri
  eq(nextSlot({ repeat: 'weekdays', time: '07:00' }, at('2026-10-24T09:00')), at('2026-10-26T07:00'));   // Sat -> Mon
  eq(nextSlot({ repeat: 'weekly', day: 3, time: '18:30' }, at('2026-10-28T19:00')), at('2026-11-04T18:30'));
  const j = { enabled: true, repeat: 'daily', time: '07:00' };
  eq(due([j], at('2026-10-27T07:30')).length, 1);                                 // within the catch-up hour
  eq(due([j], at('2026-10-27T08:01')).length, 0);                                 // too late: skipped
  eq(due([{ ...j, lastSlot: at('2026-10-27T07:00').toISOString() }], at('2026-10-27T07:30')).length, 0);   // slot taken
  eq(due([{ ...j, enabled: false }], at('2026-10-27T07:30')).length, 0);
  eq(JSON.stringify(readEnv('/nonexistent')), '{}');
  console.log('schedule self-test ok');
  process.exit(0);
} else if (argv[0] === '--tick') tick();
else if (argv[0] === '--run') runOne(String(argv[1] || ''), opt('--why') || 'run now', opt('--slot'));
else serve();
