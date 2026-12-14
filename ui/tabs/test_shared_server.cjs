// explainFailure (shared-server.js): known failures become one plain sentence, the rest stays as it was
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, 'shared-server.js'), 'utf8');
const explainFailure = new Function(`${src}\nreturn explainFailure;`)();
console.error = () => {};   // the full output goes to the log; quiet here
const fail = { code: 128 };
let r = explainFailure(fail, '', "fatal: could not read Username for 'https://git.local': terminal prompts disabled\n", 'paas-team');
assert.equal(r.ok, false);
assert.equal(r.error, "The brain's git server refused the sign-in. Ask your admin to check the git token.");
assert.match(r.out, /^The brain's git server refused the sign-in\..*\nDetails: fatal: could not read Username/);
r = explainFailure(fail, '', 'fatal: unable to access: Could not resolve host: git.local', 'the Marketplace', "the Marketplace's git server");
assert.equal(r.error, "Could not reach the Marketplace's git server. Try again later, or ask your admin.");
r = explainFailure(fail, '', 'remote: Repository not found.\nfatal: repository not found');
assert.match(r.error, /repository was not found/);
r = explainFailure({ code: 1 }, '', 'Traceback (most recent call last):\n  File "x.py", line 3, in <module>\nKeyError: \'name\'\n', 'paas-market');
assert.equal(r.error, 'Something went wrong in paas-market. Ask your admin; details are in the log.');
assert.equal(r.detail, "KeyError: 'name'");
r = explainFailure({ killed: true, signal: 'SIGTERM' }, '', '', 'the Marketplace');
assert.match(r.error, /^The Marketplace took too long/);
r = explainFailure({ code: 'ENOENT', message: 'spawn paas-model ENOENT' }, '', '', 'paas-model');
assert.match(r.error, /^paas-model is not installed/);
r = explainFailure({ code: 1 }, '', 'cp: cannot create: Permission denied', 'paas-user');
assert.match(r.error, /permission denied/);
r = explainFailure({ code: 1 }, '', 'nothing to commit, working tree clean');   // unknown: as it was
assert.deepEqual(r, { ok: false, out: 'nothing to commit, working tree clean' });
assert.deepEqual(explainFailure(null, 'ok\n', ''), { ok: true, out: 'ok' });
console.log('ok');
