// Peleg As A Service: which file a chat reference means and how it is sent (overlay/server/modules/paas/download-path.ts).
//   node ui/build/brand/tests/test_download_path.mjs        (scripts/run_tests.sh runs it; Node 22.18+ reads the .ts as is)
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
let mod;
try { mod = await import(path.join(HERE, '../overlay/server/modules/paas/download-path.ts')); } catch (e) {
  if (/ERR_UNKNOWN_FILE_EXTENSION|strip-types|Unknown file extension/.test(String(e?.code || e?.message))) {
    console.log(`skipped: this Node (${process.version}) cannot load .ts files`); process.exit(77);
  }
  throw e;
}
const { resolveReference, referenceVariants, contentDisposition, parseRange, zipDirectory, defaultBlocked, expandHome } = mod;

const T = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'paas-dl-')));
const home = path.join(T, 'home', 'alice');
const project = path.join(home, 'proj');
const cwd = path.join(project, 'sub');
const shared = path.join(T, 'srv', 'shared');
const secrets = path.join(T, 'etc-paas');
for (const d of [home, project, cwd, shared, secrets, path.join(home, 'reports')]) fs.mkdirSync(d, { recursive: true });
const write = (p, s = 'x') => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); return p; };
write(path.join(project, 'app.py'), 'print(1)\n');
write(path.join(cwd, 'only-in-cwd.csv'), 'a,b\n');
write(path.join(project, 'both.txt'), 'project');
write(path.join(cwd, 'both.txt'), 'cwd');
write(path.join(home, 'notes.md'), '# hi');
write(path.join(home, 'reports', 'q3.xlsx'), 'xlsx');
write(path.join(shared, 'Quarter report 2026 – final ✓.pdf'), '%PDF');
write(path.join(T, 'tmp-out.json'), '{}');
write(path.join(secrets, 'api-key'), 'secret');
const blocked = [secrets, ...defaultBlocked(home, path.join(home, '.cloudcli', 'auth.db'))];
write(path.join(home, '.cloudcli', 'auth.db'), 'db');
const opts = { home, bases: [project, cwd, home, path.join(home, 'reports')], blocked };
const R = (ref, o = opts) => resolveReference(ref, o);
let n = 0;
const ok = (ref, expectReal, extra = {}) => {
  const r = R(ref);
  assert.equal(r.ok, true, `${ref}: ${r.message}`);
  assert.equal(r.real, fs.realpathSync(expectReal), ref);
  for (const [k, v] of Object.entries(extra)) assert.equal(r[k], v, `${ref} ${k}`);
  n++;
  return r;
};
const no = (ref, code, status) => {
  const r = R(ref);
  assert.equal(r.ok, false, `${ref} should be refused`);
  assert.equal(r.code, code, `${ref}: ${r.message}`);
  if (status) assert.equal(r.status, status);
  assert.ok(r.message.length > 10);
  n++;
  return r;
};

// absolute, anywhere readable: outside the project, /tmp, another user's shared folder
ok(path.join(T, 'tmp-out.json'), path.join(T, 'tmp-out.json'));
ok(path.join(shared, 'Quarter report 2026 – final ✓.pdf'), path.join(shared, 'Quarter report 2026 – final ✓.pdf'), { name: 'Quarter report 2026 – final ✓.pdf', kind: 'file', size: 4 });
// ~ and ~user
ok('~/notes.md', path.join(home, 'notes.md'));
assert.equal(expandHome('~', home), home);
assert.equal(expandHome('~zz-nobody-here/x.txt', home), path.join(T, 'home', 'zz-nobody-here', 'x.txt'));
// relative: the project folder first, then the chat's working folder, then home and ~/reports
ok('app.py', path.join(project, 'app.py'));
ok('./app.py', path.join(project, 'app.py'));
ok('only-in-cwd.csv', path.join(cwd, 'only-in-cwd.csv'));
ok('both.txt', path.join(project, 'both.txt'));
ok('q3.xlsx', path.join(home, 'reports', 'q3.xlsx'));
ok('sub/../app.py', path.join(project, 'app.py'));
// spellings Claude writes: line suffixes, quotes, file://, %-encoding, a full stop after the name
for (const ref of ['app.py:12', 'app.py:12:3', 'app.py#L12', 'app.py#L3-L9', '`app.py`', '"app.py"', '<app.py>', 'app.py.', 'app.py),', ' app.py \n'])
  ok(ref, path.join(project, 'app.py'));
ok(`file://${encodeURI(path.join(shared, 'Quarter report 2026 – final ✓.pdf'))}`, path.join(shared, 'Quarter report 2026 – final ✓.pdf'));
ok(encodeURI(path.join(shared, 'Quarter report 2026 – final ✓.pdf')), path.join(shared, 'Quarter report 2026 – final ✓.pdf'));
// a file whose real name ends like a line suffix is still found as written
write(path.join(project, 'odd:7'), 'o');
ok('odd:7', path.join(project, 'odd:7'));
assert.deepEqual(referenceVariants('a.py:12').slice(0, 2), ['a.py:12', 'a.py']);
// symlinks: followed when the target is readable, named after the link; never into the secrets
fs.symlinkSync(path.join(shared, 'Quarter report 2026 – final ✓.pdf'), path.join(project, 'latest.pdf'));
ok('latest.pdf', path.join(shared, 'Quarter report 2026 – final ✓.pdf'), { name: 'latest.pdf', path: path.join(project, 'latest.pdf') });
fs.symlinkSync(path.join(secrets, 'api-key'), path.join(project, 'key.txt'));
no('key.txt', 'blocked', 403);
fs.symlinkSync(path.join(project, 'nowhere.txt'), path.join(project, 'dangling.txt'));
no('dangling.txt', 'missing', 404);
// this server's secrets stay refused even when readable
no(path.join(secrets, 'api-key'), 'blocked', 403);
no('~/.cloudcli/auth.db', 'blocked', 403);
if (fs.existsSync('/proc/self/environ')) no('/proc/self/environ', 'blocked', 403);
assert.ok(defaultBlocked('/home/a').includes('/etc/paas'));
// missing, special, empty
no('no-such-file.xlsx', 'missing', 404);
no('/definitely/not/here.pdf', 'missing', 404);
no('', 'invalid', 400);
if (fs.existsSync('/dev/null')) {
  const r = resolveReference('/dev/null', { ...opts, blocked: [secrets] });
  assert.equal(r.code, 'special'); n++;
}
// not readable by this account (the OS is the guard; root reads everything, so only checked as a user)
const isRoot = process.getuid?.() === 0;
if (!isRoot) {
  write(path.join(shared, 'private.txt'), 'p'); fs.chmodSync(path.join(shared, 'private.txt'), 0o000);
  no(path.join(shared, 'private.txt'), 'unreadable', 403);
  fs.mkdirSync(path.join(T, 'locked')); write(path.join(T, 'locked', 'in.txt')); fs.chmodSync(path.join(T, 'locked'), 0o000);
  no(path.join(T, 'locked', 'in.txt'), 'unreadable', 403);
  fs.chmodSync(path.join(T, 'locked'), 0o755);
}
// big files: found from stat alone (nothing read), the size the client shows
const big = path.join(T, 'big.bin');
fs.closeSync(fs.openSync(big, 'w')); fs.truncateSync(big, 5 * 1024 ** 3);
ok(big, big, { size: 5 * 1024 ** 3 });
// folders: offered as <name>.zip
const r = ok(project, project, { kind: 'dir', name: 'proj.zip' });

// Content-Disposition: an ASCII fallback plus the exact name (RFC 5987)
const cd = contentDisposition('Quarter report 2026 – final ✓ "x".pdf');
assert.match(cd, /^attachment; filename="Quarter report 2026 _ final _ _x_.pdf"; filename\*=UTF-8''Quarter%20report%202026%20%E2%80%93%20final%20%E2%9C%93%20%22x%22.pdf$/);
assert.equal(decodeURIComponent(cd.split("UTF-8''")[1]), 'Quarter report 2026 – final ✓ "x".pdf');
assert.doesNotMatch(contentDisposition('a\r\nSet-Cookie: x.txt'), /[\r\n]/);
assert.match(contentDisposition("it's (1).txt"), /filename\*=UTF-8''it%27s%20%281%29.txt/);
// Range
assert.equal(parseRange(undefined, 10), null);
assert.deepEqual(parseRange('bytes=2-5', 10), { start: 2, end: 5 });
assert.deepEqual(parseRange('bytes=4-', 10), { start: 4, end: 9 });
assert.deepEqual(parseRange('bytes=-3', 10), { start: 7, end: 9 });
assert.deepEqual(parseRange('bytes=0-99', 10), { start: 0, end: 9 });
assert.equal(parseRange('bytes=20-30', 10), 'bad');
assert.equal(parseRange('bytes=0-1,4-5', 10), null);

// the folder zip: valid, unicode names, nested and empty folders, secrets and unreadable files left out and listed
write(path.join(project, 'deep', 'a', 'b', 'c.txt'), 'deep');
write(path.join(project, 'data', 'ünïcode name.csv'), 'x,y\n'.repeat(5000));
write(path.join(project, 'img.png'), Buffer.alloc(3000, 7));
fs.mkdirSync(path.join(project, 'empty'));
write(path.join(project, 'zero.txt'), '');
if (!isRoot) { write(path.join(project, 'secret.txt'), 's'); fs.chmodSync(path.join(project, 'secret.txt'), 0o000); }
const zipFile = path.join(T, 'out.zip');
await new Promise((res, rej) => zipDirectory(r.real, { blocked, prefix: 'proj' }).pipe(fs.createWriteStream(zipFile)).on('finish', res).on('error', rej));
const py = spawnSync('python3', ['-I', '-c', `
import json, sys, zipfile
z = zipfile.ZipFile(sys.argv[1])
assert z.testzip() is None
print(json.dumps({i.filename: z.read(i).decode('utf8', 'replace') for i in z.infolist()}))
`, zipFile], { encoding: 'utf8' });
if (py.error) {
  console.log('zip contents not checked (no python3)');
} else {
  assert.equal(py.status, 0, py.stderr);
  const files = JSON.parse(py.stdout);
  assert.equal(files['proj/app.py'], 'print(1)\n');
  assert.equal(files['proj/deep/a/b/c.txt'], 'deep');
  assert.equal(files['proj/data/ünïcode name.csv'], 'x,y\n'.repeat(5000));
  assert.equal(files['proj/img.png'].length, 3000);
  assert.equal(files['proj/zero.txt'], '');
  assert.ok('proj/empty/' in files);
  assert.equal(files['proj/latest.pdf'], '%PDF');           // a link to a readable file: its content
  assert.ok(!('proj/key.txt' in files), 'a link into the secrets is left out');
  assert.match(files['proj/NOT-INCLUDED.txt'], /key\.txt/);
  assert.match(files['proj/NOT-INCLUDED.txt'], /dangling\.txt/);
  if (!isRoot) { assert.ok(!('proj/secret.txt' in files)); assert.match(files['proj/NOT-INCLUDED.txt'], /secret\.txt/); }
  n++;
}

fs.rmSync(T, { recursive: true, force: true });
console.log(`download paths: ${n} checks passed`);
