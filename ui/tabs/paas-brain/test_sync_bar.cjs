// Brain tab, sync bar: mounts index.js with a stubbed host api in headless Chromium. A brain in step shows one quiet
// line; a failed or stale one a warning with its fix (Sync now runs team-sync, Update my copy runs brains-sync), and the
// remote is checked once (sync-status?fetch=1) after the quick read. SHOTS=<dir> also saves light / dark, desktop / phone
// pictures. Needs playwright; run_tests.sh skips it otherwise:  node ui/tabs/paas-brain/test_sync_bar.cjs
let chromium;
try { ({ chromium } = require('playwright')); } catch { console.log('skipped: playwright not installed'); process.exit(77); }
const http = require('http');
const fs = require('fs');
const path = require('path');

const PLUGIN = path.join(__dirname, 'index.js');
// the host's colour tokens (light and .dark), so pictures look like the real page
const css = fs.readFileSync(path.join(__dirname, '..', '..', 'build', 'brand', 'paas.css'), 'utf8');
const vars = (css.match(/^:root \{[\s\S]*?^\}/m) || [''])[0] + '\n' + (css.match(/^\.dark \{[\s\S]*?^\}/m) || [''])[0];
const now = Math.floor(Date.now() / 1000);
const HTML = (scenario) => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>sync</title>
<style>${vars} body{margin:0;background:hsl(var(--background));color:hsl(var(--foreground))}</style>
<div id="root"></div>
<script type="module">
  import { mount } from './index.js';
  const calls = [];
  const scenario = ${JSON.stringify(scenario)};
  let fixed = false;
  const items = {
    ok: [{ kind: 'team', name: 'storage', title: 'Storage team', level: 'ok', state: 'ok', text: 'Synced 4 min ago', action: null }],
    bad: [
      { kind: 'team', name: 'storage', title: 'Storage team', level: 'bad', state: 'failed', action: 'sync',
        text: 'Sync failed 12 min ago: the git server refused your sign-in. Sign out and in again, or add a token in Settings, Git.',
        detail: "fatal: Authentication failed for 'https://gitlab.corp.local/storage/storage-brain.git/'" },
      { kind: 'vm', name: 'platform', title: 'Platform rules', level: 'warn', state: 'outdated', action: 'apply',
        text: 'A newer version is on the VM: you still have the old one' },
    ],
  };
  const api = {
    rpc: async (method, route, body) => {
      calls.push([method, route, body]);
      if (route.startsWith('sync-status')) return { ok: true, items: fixed ? items.ok : items[scenario], level: fixed ? 'ok' : scenario === 'ok' ? 'ok' : 'bad' };
      if (route === 'team-sync') { fixed = true; return { ok: true, out: 'brain: in sync' }; }
      if (route === 'brains-sync') return { ok: true, out: '' };
      if (route === 'overview') return { library: { sources: '1,204 documents', version: '' }, pluginTeam: 'storage', hooks: [], mcp: [], skills: [], agents: [], inbox: [], external: null,
        memory: [{ name: 'notes.md', text: '# Notes', editable: true }], captures: [], canShare: false };
      if (method === 'GET' && route === 'team') return { installed: true, active: 'storage', teams: [{ name: 'storage', title: 'Storage team', local: true, skills: 12, agents: 3, mcp: [] }] };
      return { ok: true, out: '' };
    },
  };
  window.__calls = calls;
  location.hash = '#brain-docs';
  mount(document.getElementById('root'), api);
</script>`;

(async () => {
  let scenario = 'bad';
  const srv = http.createServer((req, res) => {
    if (req.url === '/index.js') { res.setHeader('content-type', 'text/javascript'); res.end(fs.readFileSync(PLUGIN)); return; }
    res.setHeader('content-type', 'text/html'); res.end(HTML(scenario));
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const port = srv.address().port;
  const browser = await chromium.launch();
  const errors = [];
  const open = async (sc, opts = {}) => {
    scenario = sc;
    const page = await browser.newPage(opts);
    page.on('pageerror', (e) => errors.push(String(e)));
    if (opts.dark) await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => document.documentElement.classList.add('dark')));
    await page.goto(`http://127.0.0.1:${port}/`);
    await page.locator('.syncbar:not([hidden]) .sb').first().waitFor({ timeout: 10000 });
    return page;
  };
  try {
    const page = await open('bad');
    const rows = page.locator('.syncbar .sb');
    if (await rows.count() !== 2) throw new Error('two rows expected');
    if (!(await rows.nth(0).getAttribute('class')).includes('bad')) throw new Error('first row should be bad');
    if (!(await rows.nth(0).textContent()).includes('refused your sign-in')) throw new Error('auth text missing');
    await page.waitForFunction(() => window.__calls.some((c) => c[1] === 'sync-status?fetch=1'));
    await rows.nth(1).locator('button').click();
    await page.waitForFunction(() => window.__calls.some((c) => c[1] === 'brains-sync'));
    await page.locator('.syncbar .sb').nth(0).locator('button').click();
    await page.waitForFunction(() => window.__calls.some((c) => c[1] === 'team-sync'));
    await page.waitForFunction(() => document.querySelector('.syncbar .sb.ok'));
    if (!(await page.locator('.syncbar').textContent()).includes('Synced 4 min ago')) throw new Error('not refreshed after sync');
    await page.close();
    if (process.env.SHOTS) {
      fs.mkdirSync(process.env.SHOTS, { recursive: true });
      for (const sc of ['bad', 'ok']) for (const dark of [false, true]) for (const [dev, vp] of [['desktop', { width: 1280, height: 520 }], ['phone', { width: 390, height: 640 }]]) {
        const p = await open(sc, { viewport: vp, deviceScaleFactor: 2, dark });
        await p.waitForTimeout(400);
        await p.screenshot({ path: path.join(process.env.SHOTS, `brain-sync-${sc}-${dev}-${dark ? 'dark' : 'light'}.png`) });
        await p.close();
      }
    }
    if (errors.length) throw new Error(errors.join('\n'));
    console.log('ok: sync bar (failed + outdated with fixes, remote checked once, quiet line when synced)');
  } finally {
    await browser.close();
    srv.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
