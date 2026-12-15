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
// node server.js --run <id> --why webhook --event <file>      (as the person) one run for a webhook event (docs/TRIGGERS.md)
// node server.js --start <user> <id> --event <file>           (root; the gate) start that webhook run as the person
// node server.js --self-test     the schedule arithmetic
// A job's trigger is "time" (repeat/time/day) or "webhook" (hook: filters, tokenHash: SHA-256 of its secret token; the
// token itself is shown once and never stored). The gate (server/gate.js) checks the token and the filters (triggers.cjs).
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import triggers from './triggers.cjs';

const HOME = os.homedir();
const SELF = fileURLToPath(import.meta.url);
const STORE = process.env.PAAS_SCHEDULE_STORE || path.join(HOME, '.claude', 'paas-schedule', 'jobs.json');
const OUT = path.join(HOME, 'reports', 'scheduled');
const CATCH_UP_MS = 60 * 60 * 1000;
const RUN_TIMEOUT_MS = 30 * 60 * 1000;
const TIMER_UNIT = '/etc/systemd/system/paas-schedule.timer';
const SCHEDULE_ENV = process.env.PAAS_SCHEDULE_ENV || '/etc/paas/schedule.env';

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
    if (!j.enabled || j.trigger === 'webhook' || !TIME.test(j.time || '')) continue;
    const s = lastSlot(j, now);
    if (!s || now - s > CATCH_UP_MS || (j.lastSlot && new Date(j.lastSlot) >= s)) continue;
    out.push({ job: j, slot: s });
  }
  return out;
}

const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'job';
const stamp = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`;

// --run: one run, as the person. Prints "started" or "busy: <why>" first (Run now waits for that line).
const WEBHOOK_DENY = ['Bash', 'Write', 'Edit', 'MultiEdit', 'NotebookEdit'];
function runOne(id, why, slot, eventFile) {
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
  // a webhook run: the event (written by the gate, readable only by this person) becomes a summary after the prompt;
  // the raw payload is kept beside the report, for reference only (nothing in it is ever run)
  let prompt = job.prompt;
  let base = null;
  let whyLine = why;
  let eventLabel = null;
  if (eventFile) {
    let ev = null;
    try {
      const fd = fs.openSync(eventFile, fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW);
      try { if (fs.fstatSync(fd).size <= 2 * 1024 * 1024) ev = JSON.parse(fs.readFileSync(fd, 'utf8')); } finally { fs.closeSync(fd); }
    } catch (e) { console.error(`event: ${e.message}`); }
    if (ev && typeof ev === 'object') {
      eventLabel = triggers.label(ev.payload, ev.gitlabEvent);
      whyLine = `webhook: ${eventLabel}`;
      try {
        fs.mkdirSync(OUT, { recursive: true });
        for (let n = 1; !base; n++) {
          const b = `${slug(job.name)}-${stamp(started)}${n > 1 ? `-${n}` : ''}`;
          if (fs.existsSync(path.join(OUT, `${b}.md`))) continue;
          try { fs.writeFileSync(path.join(OUT, `${b}.event.json`), JSON.stringify(ev, null, 2), { flag: 'wx', mode: 0o600 }); base = b; } catch (e) { if (e.code !== 'EEXIST') throw e; }
        }
      } catch (e) { console.error(`event payload: ${e.message}`); }
      prompt = triggers.promptWithEvent(job.prompt, triggers.summary(ev.payload, ev.gitlabEvent), base ? path.join(OUT, `${base}.event.json`) : null);
    } else whyLine = 'webhook: (event unreadable)';
  }
  const cwd = job.folder.replace(/^~(?=\/|$)/, HOME);
  let proc;
  try { fs.mkdirSync(cwd, { recursive: true }); } catch { /* claude reports the bad folder */ }
  const st = settings();
  // the plugin key is not for Claude's tools; schedule.env fills what the environment leaves unset
  const { PAAS_PLUGIN_KEY, ...env } = { CLAUDE_CODE_ENTRYPOINT: 'paas-ui', ...st.f, ...process.env };
  const args = ['-p', prompt, '--output-format', 'json', '--model', st.model, '--max-budget-usd', st.budget,
    // with an appended line Claude Code's prompt opens "You are Claude Code, ..." (without: "You are a Claude agent"):
    // LLM gateways that admit only Claude Code refuse the other (403 not_whitelisted)
    '--append-system-prompt', 'This run was started by a PaaS schedule.'];
  // a webhook run reads text other people wrote (commit messages, comments): no shell, no file edits, and nothing
  // auto-accepted whatever the person's own settings say. Time-triggered runs keep the person's settings.
  if (eventFile) args.push('--permission-mode', 'default', '--disallowedTools', ...WEBHOOK_DENY);
  let out = '';
  let err = '';
  const finish = (code) => {
    clearTimeout(timer);
    let result = null;
    try { result = JSON.parse(out); } catch { /* not JSON: an error before the run started */ }
    const ok = code === 0 && !!result && !result.is_error;
    const text = result?.result ?? (err || out || `claude exited with code ${code}`);
    const seconds = Math.round((Date.now() - started) / 1000);
    let file = base ? `${base}.md` : `${slug(job.name)}-${stamp(started)}.md`;
    for (let n = 2; !base && fs.existsSync(path.join(OUT, file)); n++) file = `${slug(job.name)}-${stamp(started)}-${n}.md`;   // two runs in one minute
    try {
      fs.mkdirSync(OUT, { recursive: true });
      fs.writeFileSync(path.join(OUT, file), `# ${job.name}\n\n_${started.toLocaleString()} · ${whyLine.replace(/[_\n]/g, ' ')} · ${ok ? 'finished' : 'failed'} in ${seconds} s · prompt: ${job.prompt.replace(/\n/g, ' ')}_\n\n${text}\n${base ? `\n---\n_Event payload: ${base}.event.json_\n` : ''}`);
    } catch (e) { console.error(`report: ${e.message}`); }
    try {
      withStore((jobs) => {
        const j = jobs.find((x) => x.id === job.id);
        if (!j) return false;
        j.runs = [{ at: started.toISOString(), why, ...(eventLabel ? { event: eventLabel } : {}), ok, seconds, report: file, session: result?.session_id || null, folder: job.folder }, ...(j.runs || [])].slice(0, 20);
        return true;
      });
    } finally { try { fs.unlinkSync(lock); } catch { /* ok */ } }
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

// (root) start one `--run` as the person u (its passwd fields pw), in its own systemd unit (runuser without systemd), so a
// long run holds up nothing and is not killed with its starter. The one way the timer and webhooks start runs.
function startAs(u, pw, dir, job, runArgs) {
  const [, , uid, gid, , home, shell] = pw;
  const systemd = fs.existsSync('/run/systemd/system') && process.env.PAAS_SCHEDULE_NO_SYSTEMD !== '1';
  const limits = systemd ? readEnv('/etc/systemd/system/paas-ui@.service.d/limits.conf') : {};   // the person's UI budget
  const uenv = readEnv(path.join(dir, `${u}.env`));
  const env = {
    HOME: home, USER: u, LOGNAME: u, SHELL: shell || '/bin/bash', NODE_ENV: 'production', CLAUDE_CODE_ENTRYPOINT: 'paas-ui',
    PATH: uenv.PATH || '/opt/paas/ui/node/bin:/usr/local/bin:/usr/bin:/bin', LANG: process.env.LANG || 'C.UTF-8',
  };
  for (const k of ['CLAUDE_CLI_PATH', 'PAAS_SCHEDULE_MODEL', 'PAAS_SCHEDULE_BUDGET']) {
    const v = process.env[k] || uenv[k];
    if (v) env[k] = v;
  }
  const run = [process.execPath, SELF, '--run', job.id, ...runArgs];
  let cmd;
  let args;
  if (systemd) {
    const who = /^\d+$/.test(u) ? uid : u;   // an all-digit name would be read as a UID
    cmd = 'systemd-run';
    args = ['--quiet', '--collect', `--unit=paas-schedule-u${uid}-${job.id}-${Date.now().toString(36)}`, `--uid=${who}`, `--gid=${gid}`,
      `--working-directory=${home}`, '-p', 'UMask=0022', ...Object.entries(limits).flatMap(([k, v]) => ['-p', `${k}=${v}`]),
      ...Object.entries(env).flatMap(([k, v]) => ['-E', `${k}=${v}`]), ...run];
  } else {           // no systemd (tests, containers): runuser, detached
    cmd = 'runuser';
    args = ['-u', u, '--', 'env', '-i', ...Object.entries(env).map(([k, v]) => `${k}=${v}`), 'sh', '-c', 'cd "$HOME" 2>/dev/null || cd /; exec "$@"', 'sh', ...run];
  }
  const p = spawn(cmd, args, { detached: true, stdio: 'ignore' });
  p.on('error', (e) => console.error(`${u}: ${cmd}: ${e.message}`));
  p.unref();
}
const usersDir = () => process.env.PAAS_USERS_DIR || '/etc/paas/users';
function passwd(u) {
  try { return execFileSync('getent', ['passwd', u], { encoding: 'utf8' }).trim().split(':'); } catch { return null; }
}

// (root) the person's jobs: ~/.claude and ~/.claude/paas-schedule real directories they own, jobs.json a real file of
// theirs (no link, no fifo, not huge); [] otherwise. The same checks as the gate's hookJobs.
function loadAs(home, uid) {
  try {
    const dir1 = path.join(home, '.claude');
    const dir2 = path.join(dir1, 'paas-schedule');
    for (const d of [dir1, dir2]) {
      const st = fs.lstatSync(d);
      if (!st.isDirectory() || st.uid !== Number(uid)) return [];
    }
    const fd = fs.openSync(path.join(dir2, 'jobs.json'), fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK);
    try {
      const st = fs.fstatSync(fd);
      if (!st.isFile() || st.uid !== Number(uid) || st.size > 4 * 1024 * 1024) return [];
      return JSON.parse(fs.readFileSync(fd, 'utf8')).jobs || [];
    } finally { fs.closeSync(fd); }
  } catch { return []; }
}

// (root) when the person's next send-later chat message is due: the UI writes it to ~/.cloudcli/paas-next-scheduled-message
// (one ISO time; no file when none is pending). The same checks as loadAs: a real directory and file of theirs, small.
const NEXT_MESSAGE = path.join('.cloudcli', 'paas-next-scheduled-message');
function nextMessageAs(home, uid) {
  try {
    const st = fs.lstatSync(path.join(home, '.cloudcli'));
    if (!st.isDirectory() || st.uid !== Number(uid)) return null;
    const fd = fs.openSync(path.join(home, NEXT_MESSAGE), fs.constants.O_RDONLY | fs.constants.O_NOFOLLOW | fs.constants.O_NONBLOCK);
    try {
      const f = fs.fstatSync(fd);
      if (!f.isFile() || f.uid !== Number(uid) || f.size > 100) return null;
      const t = new Date(fs.readFileSync(fd, 'utf8').trim());
      return Number.isNaN(t.getTime()) ? null : t;
    } finally { fs.closeSync(fd); }
  } catch { return null; }
}
// Wake the UI for a message due within the next minute (it sends due messages at start and every 30 s), or one missed
// in the last day (the UI was stopped when it came due). Older times are a stale file, not a reason to start every minute.
const WAKE_AHEAD_MS = 60 * 1000;
const WAKE_STALE_MS = 24 * 60 * 60 * 1000;
const shouldWake = (due, now) => Boolean(due) && due.getTime() - now.getTime() <= WAKE_AHEAD_MS && now.getTime() - due.getTime() <= WAKE_STALE_MS;
function wakeUi(u) {
  const systemctl = process.env.PAAS_SCHEDULE_SYSTEMCTL || 'systemctl';   // tests: a stand-in
  if (!process.env.PAAS_SCHEDULE_SYSTEMCTL && (!fs.existsSync('/run/systemd/system') || process.env.PAAS_SCHEDULE_NO_SYSTEMD === '1')) return false;
  try { execFileSync(systemctl, ['is-active', '--quiet', `paas-ui@${u}.service`], { stdio: 'ignore' }); return false; } catch { /* not running */ }
  try { execFileSync(systemctl, ['start', '--no-block', `paas-ui@${u}.service`], { stdio: 'ignore', timeout: 10000 }); return true; } catch (e) {
    console.error(`${u}: could not start paas-ui@${u} for a scheduled message: ${e.message}`);
    return false;
  }
}

// --tick (root): each person with a UI account (/etc/paas/users/<user>.env, not locked) and due jobs gets their run, as themselves
function tick() {
  const dir = usersDir();
  let users = [];
  try { users = fs.readdirSync(dir).filter((f) => f.endsWith('.env')).map((f) => f.slice(0, -4)); } catch { return; }
  for (const u of users) {
    if (!/^[a-z0-9_][a-z0-9_.-]{0,63}$/.test(u) || fs.existsSync(path.join(dir, `${u}.locked`))) continue;   // locked: no runs
    const pw = passwd(u);
    if (!pw) continue;
    const [, , uid, , , home] = pw;
    if (!home || Number(uid) === 0) continue;
    const next = nextMessageAs(home, uid);
    if (shouldWake(next, new Date()) && wakeUi(u)) console.log(`${u}: starting the web UI for a scheduled message (due ${next.toISOString()})`);
    const list = due(loadAs(home, uid));
    for (const { job, slot } of list) {
      console.log(`${u}: starting "${job.name}" (planned ${slot.toISOString()})`);
      startAs(u, pw, dir, job, ['--why', 'scheduled', '--slot', slot.toISOString()]);
    }
  }
}

// --start <user> <id> --event <file> (root, called by the gate once the token and filters passed): that person's webhook job
function startHook(u, id, eventFile) {
  const dir = usersDir();
  const fail = (m) => { console.error(`${u}: webhook ${id}: ${m}`); process.exitCode = 1; };
  if (!/^[a-z0-9_][a-z0-9_.-]{0,63}$/.test(u) || !/^[a-z0-9]{1,40}$/.test(id)) return fail('bad name or job id');
  if (!eventFile || !path.isAbsolute(eventFile) || /[\n\0]/.test(eventFile)) return fail('bad event file');
  if (!fs.existsSync(path.join(dir, `${u}.env`)) || fs.existsSync(path.join(dir, `${u}.locked`))) return fail('no UI account, or locked');
  const pw = passwd(u);
  if (!pw || !pw[5] || Number(pw[2]) === 0) return fail('no such person');
  const job = loadAs(pw[5], pw[2]).find((j) => j.id === id);
  if (!job || job.trigger !== 'webhook' || !job.enabled) return fail('no such webhook job, or paused');
  console.log(`${u}: starting "${job.name}" (webhook)`);
  startAs(u, pw, dir, job, ['--why', 'webhook', '--event', eventFile]);
}

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
function clean(b) {
  const job = {
    name: String(b.name || '').trim().slice(0, 80), prompt: String(b.prompt || '').trim().slice(0, 8000),
    folder: String(b.folder || '~/chats').trim() || '~/chats', repeat: ['daily', 'weekdays', 'weekly'].includes(b.repeat) ? b.repeat : 'daily',
    time: String(b.time || ''), day: Math.min(Math.max(Number(b.day) || 0, 0), 6), enabled: b.enabled !== false,
    trigger: b.trigger === 'webhook' ? 'webhook' : 'time',
  };
  if (job.trigger === 'webhook') job.hook = triggers.cleanFilters(b.hook);
  if (!job.name) return 'Give the schedule a name.';
  if (!job.prompt) return 'Write what Claude should do: a question, or a skill such as /morning-check.';
  if (job.trigger === 'webhook') {
    if (!job.hook.events.length) return 'Pick at least one event that starts this job.';
    job.time = '';
  } else if (!TIME.test(job.time)) return 'Pick a time, for example 07:00.';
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

// a webhook job's secret: 32 random bytes as hex, shown to the person once; jobs.json keeps only its SHA-256
const newToken = () => { const token = crypto.randomBytes(32).toString('hex'); return { token, tokenHash: crypto.createHash('sha256').update(token).digest('hex') }; };
const slotOf = (job) => (job.trigger === 'webhook' ? null : lastSlot(job)?.toISOString() || null);
const view = ({ tokenHash, ...j }) => ({ ...j, hasToken: !!tokenHash, running: lockAlive(runLock(j.id)),
  next: j.enabled && j.trigger !== 'webhook' ? nextSlot(j)?.toISOString() || null : null });
const routes = {
  'GET /jobs': () => {
    const st = settings();
    return { jobs: load().map(view), now: new Date().toISOString(), tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
      clock: systemClock() ? 'system' : 'ui', model: st.model, budget: st.budget, user: os.userInfo().username };
  },
  'POST /job': (b) => {
    const job = clean(b);
    if (typeof job === 'string') return { ok: false, out: job };
    let fresh = null;    // a new webhook job (or one switched to webhook) gets its token now: the answer is the only copy
    let id = b.id;
    withStore((jobs) => {
      const old = jobs.find((x) => x.id === b.id);
      if (job.trigger === 'webhook' && !old?.tokenHash) fresh = newToken();
      const extra = fresh ? { tokenHash: fresh.tokenHash } : {};
      if (old) {
        Object.assign(old, job, extra, { lastSlot: slotOf(job) });   // no instant run after an edit
        if (job.trigger !== 'webhook') { delete old.hook; delete old.tokenHash; }
      } else {
        id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
        jobs.push({ ...job, ...extra, id, runs: [], lastSlot: slotOf(job) });
      }
    });
    return { ok: true, id, ...(fresh ? { token: fresh.token } : {}) };
  },
  'POST /job-token': (b) => {         // Generate new token: the old one stops working at once
    const t = newToken();
    const ok = withStore((jobs) => { const j = jobs.find((x) => x.id === b.id && x.trigger === 'webhook'); if (!j) return false; j.tokenHash = t.tokenHash; return true; });
    return ok ? { ok: true, token: t.token } : { ok: false, out: 'No such webhook job' };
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
  eq(due([{ ...j, trigger: 'webhook' }], at('2026-10-27T07:30')).length, 0);       // webhook jobs have no clock
  eq(typeof clean({ name: 'a', prompt: 'b', trigger: 'webhook', hook: { events: [] } }), 'string');
  eq(clean({ name: 'a', prompt: 'b', trigger: 'webhook', hook: { events: ['push', 'bogus'] } }).hook.events.join(), 'push');
  {                                                                               // root's reads: a real file of the person only
    const h = fs.mkdtempSync(path.join(os.tmpdir(), 'sched-'));
    const d = path.join(h, '.claude', 'paas-schedule');
    fs.mkdirSync(d, { recursive: true });
    fs.writeFileSync(path.join(h, 'other.json'), JSON.stringify({ jobs: [{ id: 'x' }] }));
    fs.symlinkSync(path.join(h, 'other.json'), path.join(d, 'jobs.json'));
    eq(loadAs(h, process.getuid()).length, 0);                                    // a link: not followed
    fs.unlinkSync(path.join(d, 'jobs.json'));
    fs.writeFileSync(path.join(d, 'jobs.json'), JSON.stringify({ jobs: [{ id: 'y' }] }));
    eq(loadAs(h, process.getuid()).length, 1);
    eq(loadAs(h, process.getuid() + 1).length, 0);                                // not the person's file
    fs.rmSync(h, { recursive: true, force: true });
  }
  {                                                                               // send-later wake: the UI's next-due file
    const h = fs.mkdtempSync(path.join(os.tmpdir(), 'sched-'));
    const me = process.getuid();
    eq(nextMessageAs(h, me), null);                                               // no ~/.cloudcli
    fs.mkdirSync(path.join(h, '.cloudcli'));
    eq(nextMessageAs(h, me), null);                                               // nothing pending
    fs.writeFileSync(path.join(h, NEXT_MESSAGE), '2026-10-27T07:00:00.000Z\n');
    eq(nextMessageAs(h, me).toISOString(), '2026-10-27T07:00:00.000Z');
    eq(nextMessageAs(h, me + 1), null);                                           // not the person's file
    fs.writeFileSync(path.join(h, NEXT_MESSAGE), 'garbage');
    eq(nextMessageAs(h, me), null);
    fs.writeFileSync(path.join(h, 'other'), '2026-10-27T07:00:00.000Z');
    fs.unlinkSync(path.join(h, NEXT_MESSAGE));
    fs.symlinkSync(path.join(h, 'other'), path.join(h, NEXT_MESSAGE));
    eq(nextMessageAs(h, me), null);                                               // a link: not followed
    fs.rmSync(h, { recursive: true, force: true });
    const d = at('2026-10-27T07:00:00Z');
    eq(shouldWake(d, at('2026-10-27T06:58:59Z')), false);                         // too early
    eq(shouldWake(d, at('2026-10-27T06:59:00Z')), true);                          // a minute ahead
    eq(shouldWake(d, at('2026-10-27T09:00:00Z')), true);                          // missed while stopped: still sent
    eq(shouldWake(d, at('2026-10-28T07:00:01Z')), false);                         // a day old: a stale file
    eq(shouldWake(null, d), false);
  }
  console.log('schedule self-test ok');
  process.exit(0);
} else if (argv[0] === '--tick') tick();
else if (argv[0] === '--run') runOne(String(argv[1] || ''), opt('--why') || 'run now', opt('--slot'), opt('--event'));
else if (argv[0] === '--start') startHook(String(argv[1] || ''), String(argv[2] || ''), opt('--event'));
else serve();
