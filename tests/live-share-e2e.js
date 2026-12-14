// Run on a VM (or container) where the gate and the instances of alice, bob and eve run, signed in (cookies in
// /tmp/e2e/<user>.jar, sign-in pages in /tmp/e2e/<user>.out), the model pointed at tests/fake-anthropic.js. See docs/LIVE-SHARE.md.
// End-to-end test of live shared chats through the real gate and two people's real UI instances (fake model).
const fs = require('fs');
const https = require('https');
const WebSocket = require('/opt/paas/ui/app/node_modules/ws');
const G = 'https://127.0.0.1:3001';
let FAIL = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : ' ' + extra}`); if (!ok) FAIL++; };
const cookie = (u) => fs.readFileSync(`/tmp/e2e/${u}.jar`, 'utf8').split('\n').filter((l) => l.includes('paas_gate')).map((l) => { const p = l.split('\t'); return `${p[5]}=${p[6]}`; })[0];
const token = (u) => /localStorage.setItem\('auth-token', "([^"]+)"/.exec(fs.readFileSync(`/tmp/e2e/${u}.out`, 'utf8'))[1];
function req(u, method, path, body, extraHeaders = {}) {
  return new Promise((resolve) => {
    const h = { cookie: cookie(u), authorization: `Bearer ${token(u)}`, ...extraHeaders };
    if (body !== undefined) h['content-type'] = 'application/json';
    const r = https.request(G + path, { method, headers: h, rejectUnauthorized: false }, (res) => {
      let d = ''; res.on('data', (c) => { d += c; }); res.on('end', () => { let j = null; try { j = JSON.parse(d); } catch {} resolve({ status: res.statusCode, json: j, text: d, headers: res.headers }); });
    });
    if (body !== undefined) r.end(JSON.stringify(body)); else r.end();
  });
}
function sock(url, headers) {
  const ws = new WebSocket(url, { headers, rejectUnauthorized: false });
  const frames = [];
  const waiters = [];
  ws.on('message', (d) => { const f = JSON.parse(String(d)); frames.push(f); for (const w of [...waiters]) if (w.test(f)) { waiters.splice(waiters.indexOf(w), 1); w.resolve(f); } });
  ws.waitFor = (test, ms = 60000, label = '') => {
    const hit = frames.find(test);
    if (hit) return Promise.resolve(hit);
    return new Promise((resolve) => { const w = { test, resolve }; waiters.push(w); setTimeout(() => { if (waiters.includes(w)) { waiters.splice(waiters.indexOf(w), 1); resolve(null); } }, ms); });
  };
  ws.frames = frames;
  ws.opened = new Promise((resolve) => { ws.on('open', () => resolve(true)); ws.on('error', () => resolve(false)); ws.on('unexpected-response', (_q, r) => { ws.status = r.statusCode; resolve(false); }); });
  ws.closed = new Promise((resolve) => ws.on('close', () => resolve(true)));
  return ws;
}
const viewer = (u, id) => sock(`wss://127.0.0.1:3001/paas-gate/live/${id}/ws`, { cookie: cookie(u), origin: G });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  // alice: a chat in her project, with one answered message, in bypass mode
  const created = await req('alice', 'POST', '/api/providers/sessions', { provider: 'claude', projectPath: '/home/alice/proj', permissionMode: 'bypassPermissions' });
  const sid = created.json?.data?.sessionId;
  check('alice creates a chat', created.status === 201 && sid, JSON.stringify(created.json));
  const a = sock(`wss://127.0.0.1:3001/ws?token=${token('alice')}`, { cookie: cookie('alice'), origin: G });
  check('alice chat socket opens', await a.opened);
  a.send(JSON.stringify({ type: 'chat.send', sessionId: sid, content: 'hello from alice', options: { permissionMode: 'bypassPermissions', toolsSettings: { allowedTools: [], disallowedTools: [], skipPermissions: false } } }));
  check('alice gets an answer', !!await a.waitFor((f) => f.kind === 'complete' && f.sessionId === sid, 90000), JSON.stringify(a.frames.slice(-3)));

  // sharing
  const people = await req('alice', 'GET', '/paas-gate/live-people');
  const names = (people.json?.people || []).map((p) => p.name);
  check('people list has bob and eve, not alice', names.includes('bob') && names.includes('eve') && !names.includes('alice'), people.text);
  check('teammates come first (eve shares a group with alice)', names[0] === 'eve' && people.json.people[0].team === true, people.text.slice(0, 200));
  const bad = await req('alice', 'POST', '/paas-gate/live', { sessionId: sid, people: { bob: 'admin' } });
  check('role must be watch or send', bad.status === 400, bad.text);
  const noJson = await req('alice', 'POST', '/paas-gate/live', undefined, { 'content-type': 'text/plain' });
  check('share needs JSON (no form CSRF)', noJson.status === 415 || noJson.status === 400, String(noJson.status));
  const sh = await req('alice', 'POST', '/paas-gate/live', { sessionId: sid, title: 'E2E chat', people: { bob: 'send' } });
  const id = sh.json?.share?.id;
  check('alice shares with bob (send)', sh.status === 200 && /^[A-Za-z0-9_-]{32}$/.test(id || ''), sh.text);
  const mode = fs.statSync(`/etc/paas/live/${id}.json`).mode & 0o777;
  check('share file is root-only 600', mode === 0o600, mode.toString(8));
  check('a share has no expiry (until revoked)', sh.json.share.expires === null, String(sh.json.share.expires));

  // eve is not invited
  const eveInfo = await req('eve', 'GET', `/paas-gate/live/${id}/info`);
  check('eve (not invited) gets 403 on info', eveInfo.status === 403, String(eveInfo.status));
  const eveWs = viewer('eve', id);
  check('eve (not invited) cannot open the socket', !(await eveWs.opened) && eveWs.status === 403, String(eveWs.status));
  const bobOwn = await req('bob', 'GET', `/paas-gate/live?session=${sid}`);
  check('bob does not see alice\'s shares in the owner list', bobOwn.status === 200 && bobOwn.json.shares.length === 0, bobOwn.text);
  const bobRevoke = await req('bob', 'POST', `/paas-gate/live/${id}/revoke`, {});
  check('bob cannot revoke alice\'s share', bobRevoke.status === 404, String(bobRevoke.status));
  const page = await req('bob', 'GET', `/paas-gate/live/${id}`);
  check('bob gets the viewer page', page.status === 200 && /<html/i.test(page.text) && /frame-ancestors 'none'/.test(page.headers['content-security-policy'] || ''), String(page.status));
  const anon = await new Promise((resolve) => https.get(`${G}/paas-gate/live/${id}`, { rejectUnauthorized: false }, (r) => resolve(r)));
  check('signed out: the link goes to sign-in and comes back', anon.statusCode === 302 && anon.headers.location === `/#paas-live=${id}`, `${anon.statusCode} ${anon.headers.location}`);
  const crossOrigin = sock(`wss://127.0.0.1:3001/paas-gate/live/${id}/ws`, { cookie: cookie('bob'), origin: 'https://evil.example' });
  check('a socket from another site is refused', !(await crossOrigin.opened), String(crossOrigin.status));

  // bob watches: history, presence
  const b = viewer('bob', id);
  check('bob opens the live socket', await b.opened);
  const hello = await b.waitFor((f) => f.kind === 'paas_live_hello', 20000);
  check('bob gets the hello with role send', hello && hello.role === 'send' && hello.owner === 'alice' && hello.viewer === 'bob', JSON.stringify(hello).slice(0, 300));
  check('hello carries the history (alice\'s message and the answer)', hello && JSON.stringify(hello.messages).includes('hello from alice') && JSON.stringify(hello.messages).includes('One, two, three'), JSON.stringify(hello?.messages).slice(0, 400));
  check('presence lists bob', !!await b.waitFor((f) => f.kind === 'paas_live_presence' && f.viewers.some((v) => v.name === 'bob')));
  const online = await req('alice', 'GET', `/paas-gate/live?session=${sid}`);
  check('alice sees bob online', online.json?.shares?.[0]?.online?.some((o) => o.name === 'bob' && o.role === 'send'), online.text);

  // alice sends: bob sees the prompt and the stream live
  a.send(JSON.stringify({ type: 'chat.send', sessionId: sid, content: 'second question from alice', options: { permissionMode: 'bypassPermissions', toolsSettings: { allowedTools: [], disallowedTools: [], skipPermissions: false } } }));
  check('bob sees alice\'s prompt live', !!await b.waitFor((f) => f.kind === 'paas_live_user' && f.content === 'second question from alice' && f.from === null));
  check('bob sees the answer stream (stream_delta)', !!await b.waitFor((f) => f.kind === 'stream_delta' && typeof f.seq === 'number' && f.runId));
  check('bob sees the run complete', !!await b.waitFor((f) => f.kind === 'complete', 60000));
  await sleep(500);

  // bob sends: runs as alice, in her mode, labelled, alice's tab follows it
  const aBefore = a.frames.length;
  b.send(JSON.stringify({ type: 'live.send', content: 'please run ls' }));
  const bu = await b.waitFor((f) => f.kind === 'paas_live_user' && f.from === 'bob');
  check('bob\'s prompt is labelled with his name', bu && bu.content.startsWith('**bob** (shared live):'), JSON.stringify(bu));
  const tu = await b.waitFor((f) => f.kind === 'tool_use' && f.toolName === 'Bash', 60000);
  check('bob\'s message runs a tool (Bash) in alice\'s session', !!tu, JSON.stringify(b.frames.slice(-5)).slice(0, 500));
  const tr = await b.waitFor((f) => f.kind === 'tool_result', 60000);
  check('the tool ran without a prompt (alice\'s bypass mode) and as alice', tr && /fake-anthropic\.js/.test(JSON.stringify(tr)), JSON.stringify(tr).slice(0, 300));
  check('bob sees that run complete', !!await b.waitFor((f) => f.kind === 'complete' && f.seq > 0 && b.frames.indexOf(f) > b.frames.indexOf(tr), 60000));
  await sleep(2000);
  const aFrames = a.frames.slice(aBefore);
  check('alice\'s open tab followed the run (processing + tool + complete)', aFrames.some((f) => f.kind === 'chat_subscribed' && f.isProcessing) && aFrames.some((f) => f.kind === 'tool_use') && aFrames.some((f) => f.kind === 'complete'), JSON.stringify(aFrames.map((f) => f.kind)));
  const hist = await req('alice', 'GET', `/api/providers/sessions/${sid}/messages`);
  check('alice\'s transcript keeps bob\'s name on his message', /\*\*bob\*\* \(shared live\)/.test(hist.text), hist.text.slice(0, 300));

  const late = viewer('bob', id);
  const lh = await late.waitFor((f) => f.kind === 'paas_live_hello', 20000);
  check('a later hello carries the history', lh && JSON.stringify(lh.messages).includes('hello from alice'), JSON.stringify(lh && lh.messages).slice(0, 200));
  late.close();
  // eve gets watch access
  const sh2 = await req('alice', 'POST', '/paas-gate/live', { sessionId: sid, title: 'E2E chat', people: { bob: 'send', eve: 'watch' } });
  check('sharing again keeps the same link', sh2.json?.share?.id === id, sh2.text);
  const e = viewer('eve', id);
  check('eve opens the live socket (watch)', await e.opened);
  const eh = await e.waitFor((f) => f.kind === 'paas_live_hello');
  check('eve is watch-only', eh && eh.role === 'watch');
  check('bob sees eve join', !!await b.waitFor((f) => f.kind === 'paas_live_presence' && f.viewers.some((v) => v.name === 'eve')));
  e.send(JSON.stringify({ type: 'live.send', content: 'eve tries to type' }));
  const ro = await e.waitFor((f) => f.kind === 'paas_live_error');
  check('eve cannot send (READ_ONLY)', ro && ro.code === 'READ_ONLY', JSON.stringify(ro));
  e.send(JSON.stringify({ type: 'live.abort' }));
  e.send(JSON.stringify({ type: 'live.permission', requestId: 'x', allow: true }));
  await sleep(1500);
  check('eve\'s message never reached the session', !JSON.stringify((await req('alice', 'GET', `/api/providers/sessions/${sid}/messages`)).json).includes('eve tries to type'));

  // the instance's /paas-live refuses anything but the gate's signed handshake (local users can reach the port)
  const port = Number(/SERVER_PORT=(\d+)/.exec(fs.readFileSync('/etc/paas/users/alice.env', 'utf8'))[1]);
  const direct = sock(`ws://127.0.0.1:${port}/paas-live`, {});
  check('direct /paas-live without the handshake is refused', !(await direct.opened));
  const exp = Math.floor(Date.now() / 1000) + 60;
  const forged = sock(`ws://127.0.0.1:${port}/paas-live`, { 'x-paas-live': `alice|${sid}|eve|send|${exp}|${'0'.repeat(64)}` });
  check('a forged handshake is refused', !(await forged.opened));
  const bobSecret = /JWT_SECRET=(\S+)/.exec(fs.readFileSync('/etc/paas/users/bob.env', 'utf8'))[1];
  const f2 = `alice|${sid}|eve|send|${exp}`;
  const wrongKey = sock(`ws://127.0.0.1:${port}/paas-live`, { 'x-paas-live': `${f2}|${require('crypto').createHmac('sha256', bobSecret).update(f2).digest('hex')}` });
  check('a handshake signed with another instance\'s secret is refused', !(await wrongKey.opened));

  // revoke: bob loses access at once, eve keeps it
  const rv = await req('alice', 'POST', `/paas-gate/live/${id}/revoke`, { name: 'bob' });
  check('alice revokes bob', rv.status === 200, rv.text);
  check('bob\'s socket closes at once', await Promise.race([b.closed, sleep(3000).then(() => false)]));
  check('bob\'s info is 403 now', (await req('bob', 'GET', `/paas-gate/live/${id}/info`)).status === 403);
  check('eve is still connected', e.readyState === WebSocket.OPEN);
  check('eve sees bob leave', !!await e.waitFor((f) => f.kind === 'paas_live_presence' && !f.viewers.some((v) => v.name === 'bob')));
  const stop = await req('alice', 'POST', `/paas-gate/live/${id}/revoke`, {});
  check('alice stops sharing', stop.status === 200);
  check('eve\'s socket closes at once', await Promise.race([e.closed, sleep(3000).then(() => false)]));
  check('the share file is gone', !fs.existsSync(`/etc/paas/live/${id}.json`));
  a.close();
  console.log(FAIL ? `${FAIL} FAILED` : 'all passed');
  process.exit(FAIL ? 1 : 0);
})();
