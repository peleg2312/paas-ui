// Chats tab in headless Chromium against its real server.js (chats over HOME=<generated data>): search with highlighted
// words, Share with preview and a link, open the link (#share=), copy it, My shares, remove. Needs playwright;
//   node ui/tabs/paas-chats/test_ui.cjs        (exit 77 = skipped)
let chromium;
try { ({ chromium } = require('playwright')); } catch { console.log('skipped: playwright not installed'); process.exit(77); }
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn, execFileSync } = require('child_process');

const HERE = __dirname;
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'pc-ui-'));
const share = path.join(home, 'drop');
fs.mkdirSync(share);
execFileSync('python3', [path.join(HERE, 'test_gen_chats.py'), home, '20', '2']);
const KNOWN = '11111111-2222-4333-8444-555555555555';
const KEY = 'k-ui';

function startServer() {
  return new Promise((resolve, reject) => {
    const p = spawn('node', [path.join(HERE, 'server.js')], { env: { PATH: process.env.PATH, HOME: home, PAAS_PLUGIN_KEY: KEY, PAAS_SHARED_CHATS: share } });
    p.stdout.on('data', (d) => { const m = String(d).match(/"port":(\d+)/); if (m) resolve({ p, port: Number(m[1]) }); });
    p.on('error', reject);
  });
}

const HTML = `<!doctype html><meta charset="utf-8"><title>chats</title><style>:root{--foreground:0 0% 0%;--muted-foreground:0 0% 40%;--border:0 0% 80%;--accent:0 0% 90%;--background:0 0% 100%;--input:0 0% 80%;--primary:200 80% 50%;--card:0 0% 100%;--muted:0 0% 95%;--destructive:0 80% 50%;--ring:200 80% 50%}</style>
<div id="root"></div><script type="module">
  import { mount } from './index.js';
  const api = { rpc: async (method, route, body) => {
    const r = await fetch('/rpc/' + route, { method, headers: { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
    if (!r.ok) throw new Error('RPC error ' + r.status); return r.json(); } };
  window.__mount = () => mount(document.getElementById('root'), api);
  window.__mount();
</script>`;

(async () => {
  const { p: srv, port } = await startServer();
  const web = http.createServer((req, res) => {
    if (req.url.startsWith('/rpc/')) {
      const up = http.request({ host: '127.0.0.1', port, path: req.url.slice(4), method: req.method, headers: { 'x-paas-key': KEY, 'content-type': 'application/json' } },
        (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
      req.pipe(up);
      return;
    }
    if (req.url.startsWith('/index.js')) { res.writeHead(200, { 'content-type': 'text/javascript' }); return res.end(fs.readFileSync(path.join(HERE, 'index.js'))); }
    res.writeHead(200, { 'content-type': 'text/html' }); res.end(HTML);
  }).listen(0, '127.0.0.1');
  await new Promise((r) => web.on('listening', r));
  const base = `http://127.0.0.1:${web.address().port}`;
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  let fails = 0;
  const check = (name, ok) => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${name}`); if (!ok) fails++; };
  try {
    await page.goto(`${base}/`);
    await page.waitForSelector('.res', { timeout: 15000 });
    check('chat list shows chats', (await page.locator('.res').count()) >= 10);
    await page.fill('#pc-q', 'zebrafish');
    await page.waitForFunction(() => document.querySelector('.res mark'), null, { timeout: 10000 });
    check('search highlights the word', (await page.locator('.res mark').first().textContent()).toLowerCase() === 'zebrafish');
    check('result title', (await page.locator('.res .t').first().textContent()) === 'Quokka cert rotation');
    await page.click('.res [data-s]');
    await page.waitForSelector('[data-prev] .msg', { timeout: 10000 });
    check('preview shows messages, secrets hidden', (await page.locator('[data-prev]').textContent()).includes('[redacted]') && !(await page.content()).includes('hunter2'));
    await page.check('#pc-tl');
    await page.waitForSelector('[data-prev] details.tool', { timeout: 10000 });
    check('tool steps appear when asked', (await page.locator('[data-prev] details.tool').count()) >= 1);
    await page.locator('[data-prev] .msg input').nth(2).uncheck();
    await page.check('[name=pc-mode][value=copy]');
    await page.click('[data-go]');
    await page.waitForSelector('#pc-link', { timeout: 10000 });
    const link = await page.inputValue('#pc-link');
    const id = (link.match(/#share=([0-9a-f]{32})$/) || [])[1];
    check(`link made (${link.replace(base, '')})`, !!id);
    const doc = JSON.parse(fs.readFileSync(path.join(share, `${id}.json`), 'utf8'));
    check('unticked message left out', doc.stats.messagesExcluded === 1 && !doc.messages.some((m) => m.i === 2));
    await page.goto(`${base}/#share=${id}`);
    await page.waitForSelector('[data-copy]', { timeout: 10000 });
    check('opening the link shows the shared chat', (await page.locator('.card h3').textContent()) === 'Quokka cert rotation');
    let nav = '';
    await page.route('**/session/**', (r) => { nav = r.request().url(); r.fulfill({ body: 'chat' }); });
    await page.click('[data-copy]');
    await page.waitForURL('**/session/**', { timeout: 10000 });
    check(`copy then opens it in Chat (${nav.replace(base, '')})`, /\/session\/[0-9a-f-]{36}$/.test(nav) && await page.evaluate(() => localStorage.getItem('activeTab')) === 'chat');
    await page.goto(`${base}/`);
    await page.click('[data-v=mine]');
    await page.waitForSelector('[data-shares] .li', { timeout: 10000 });
    check('My shares lists it', (await page.locator('[data-shares] .li').count()) === 1);
    await page.click('[data-shares] [data-rm]');
    await page.click('.confirm .c-yes');
    await page.waitForFunction(() => !document.querySelector('[data-shares] .li'), null, { timeout: 10000 });
    check('Remove deletes the file', !fs.existsSync(path.join(share, `${id}.json`)));
    await page.goto(`${base}/#share=${id}`);
    await page.waitForSelector('.empty .et', { timeout: 10000 });
    check('a removed link says so', /no longer exists/.test(await page.locator('.empty').textContent()));
    check('no page errors', errors.length === 0 || (console.log(errors), false));
  } finally {
    await browser.close(); web.close(); srv.kill();
    fs.rmSync(home, { recursive: true, force: true });
  }
  console.log(fails ? `${fails} failed` : 'all passed');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
