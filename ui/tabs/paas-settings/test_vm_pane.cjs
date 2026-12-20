// Settings tab (root only): mounts index.js with a stubbed host api in headless Chromium: the health rows, an add-on switch,
// a check that reports problems, and a save. Needs playwright; run_tests.sh skips it otherwise:
//   node ui/tabs/paas-settings/test_vm_pane.cjs
let chromium;
try { ({ chromium } = require('playwright')); } catch { console.log('skipped: playwright not installed'); process.exit(77); }
const http = require('http');
const fs = require('fs');
const path = require('path');

const HTML = `<!doctype html><meta charset="utf-8"><title>vm</title><style>:root{--foreground:0 0% 0%;--muted-foreground:0 0% 40%;--border:0 0% 80%;--background:0 0% 100%;--input:0 0% 80%;--destructive:0 80% 50%;--primary:220 80% 50%;--muted:0 0% 95%}</style>
<div id="root"></div>
<script type="module">
  import { mount } from './index.js';
  const calls = [];
  let addons = { headroom: true, rtk: false };
  const api = { rpc: async (method, route, body) => {
    calls.push([method, route, body]);
    if (route === 'context') return body ? { ok: true, tokens: body.tokens } : { ok: true, tokens: null };
    if (route === 'vm') return { ok: true, text: 'site: {people_at_once: 4}\\n', addons,
      doctor: { config: [], services: { 'paas-gate.service': 'active', 'paas-apply.timer': 'active' }, drift: { vm: 0, people: { bob: 2 } } } };
    if (route === 'vm-addon') { addons = { ...addons, [body.name]: body.on }; return { ok: true, out: body.name + ' saved; applying now' }; }
    if (route === 'vm-check') return body.text.includes('nope') ? { ok: false, problems: ['site.people_at_once: should be a number'] } : { ok: true, problems: [] };
    if (route === 'vm-save') return { ok: true, out: 'Saved; applying now' };
    return { ok: true };
  } };
  window.__calls = calls;
  mount(document.getElementById('root'), api);
</script>`;

(async () => {
  const srv = http.createServer((req, res) => {
    if (req.url === '/index.js') { res.setHeader('content-type', 'text/javascript'); res.end(fs.readFileSync(path.join(__dirname, 'index.js'))); return; }
    res.setHeader('content-type', 'text/html'); res.end(HTML);
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`http://127.0.0.1:${srv.address().port}/`);
  await page.locator('.vm-health tr').first().waitFor({ timeout: 10000 });
  const health = await page.locator('.vm-health').textContent();
  for (const want of ['Valid', 'paas-apply.timer', 'bob 2']) if (!health.includes(want)) throw new Error(`health lacks ${want}: ${health}`);
  if ((await page.locator('.head h2').textContent()).trim() !== 'Settings') throw new Error('no Settings title');
  // the context window card sits between the add-ons and the file, and saves
  if (!(await page.evaluate(() => { const c = document.querySelector('.ctx'); return c.previousElementSibling.classList.contains('vm-adds') && c.nextElementSibling.classList.contains('vm-file'); }))) throw new Error('context card not between add-ons and file');
  await page.locator('.f-cst', { hasText: '200,000' }).waitFor({ timeout: 5000 });
  await page.locator('.f-ctx').fill('400000');
  await page.locator('.f-cs').click();
  await page.locator('.f-cst', { hasText: '400,000' }).waitFor({ timeout: 5000 });
  await page.locator('[data-k=rtk]').click();
  await page.waitForFunction(() => window.__calls.some((c) => c[1] === 'vm-addon' && c[2].name === 'rtk' && c[2].on === true));
  await page.locator('[data-k=rtk][aria-checked=true]').waitFor({ timeout: 5000 }); // a switch now (was a Turn on/off button)
  if ((await page.locator('.vm-text').inputValue()) !== 'site: {people_at_once: 4}\n') throw new Error('file text not shown');
  await page.locator('.vm-text').fill('site: {people_at_once: nope}\n');
  await page.locator('.vm-check').click();
  await page.locator('.vm-probs li').waitFor({ timeout: 5000 });
  await page.locator('.vm-text').fill('site: {people_at_once: 6}\n');
  await page.locator('.vm-save').click();
  await page.waitForFunction(() => window.__calls.some((c) => c[1] === 'vm-save' && c[2].text.includes('6')));
  if (await page.locator('.vm-probs li').count()) throw new Error('problems still shown after a good save');
  if (errors.length) throw new Error(errors.join('\n'));
  await page.screenshot({ path: process.env.SHOT || '/tmp/vm-pane.png', fullPage: true });
  console.log('ok: Settings tab (health, add-on switch, context window, check, save)');
  await browser.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
