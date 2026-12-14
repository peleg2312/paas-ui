// >>> paas shared (generated from ../shared.js; edit that file and run sync-shared.py)
// Shared UI helpers for the tab plugins. Tabs are loaded through a Blob URL and cannot import siblings,
// so sync-shared.py pastes this block at the top of every index.js. Use: root element gets class "paas".
const PAAS_CSS = `
.paas{font:14px/1.5 Inter,ui-sans-serif,system-ui,sans-serif;color:hsl(var(--foreground));padding:16px 28px 40px;max-width:1120px;margin:0 auto;box-sizing:border-box}
.paas *,.paas *::before,.paas *::after{box-sizing:border-box}
.paas h2{font-size:18px;font-weight:600;line-height:1.3;margin:0}
.paas h3{font-size:14px;font-weight:600;margin:0}
.paas .sub{color:hsl(var(--muted-foreground));font-size:13px}
.paas .head{display:flex;gap:8px 16px;flex-wrap:wrap;align-items:center;justify-content:space-between;padding:0 0 10px;margin-bottom:16px;border-bottom:1px solid hsl(var(--border))}
.paas .head>div:first-child{min-width:0;flex:1 1 320px;display:flex;gap:4px 12px;flex-wrap:wrap;align-items:baseline}.paas .head .sub{margin-top:0;max-width:70ch}
.paas .head .actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.paas .row{display:flex;gap:8px 12px;flex-wrap:wrap;align-items:center}
.paas .spread{display:flex;gap:8px 12px;flex-wrap:wrap;align-items:center;justify-content:space-between}
.paas .card{border:1px solid hsl(var(--border));background:hsl(var(--card));border-radius:12px;padding:16px 20px;margin-top:16px;transition:border-color .15s}
.paas .card[data-id]:hover,.paas .grid .item:hover{border-color:hsl(var(--primary))}
.paas .grid .item.have{border-color:hsl(var(--primary));box-shadow:0 0 0 3px hsl(var(--ring)/.2)}
.paas .sec-label{margin:24px 0 8px;font:600 12px/1.4 inherit;color:hsl(var(--muted-foreground));text-transform:uppercase;letter-spacing:.08em}
.paas .btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:36px;padding:0 16px;border:1px solid transparent;border-radius:10px;font:600 13px/1.4 inherit;cursor:pointer;color:hsl(222 47% 11%);background:var(--paas-gradient,hsl(var(--primary)));transition:opacity .15s,background-color .15s,border-color .15s}
.paas .btn:hover:not(:disabled){opacity:.92}
.paas .btn.ghost{background:none;color:hsl(var(--foreground));border-color:hsl(var(--border));font-weight:500}
.paas .btn.ghost:hover:not(:disabled){background:hsl(var(--accent));opacity:1}
.paas .btn.link{background:none;border-color:transparent;color:hsl(var(--primary));font-weight:500;padding:0 8px}
.paas .btn.link:hover:not(:disabled){background:hsl(var(--accent));opacity:1}
.paas .btn.danger{background:none;color:hsl(var(--destructive));border-color:hsl(var(--destructive))}
.paas .btn.danger.solid{background:hsl(var(--destructive));color:hsl(var(--background))}
.paas .btn.sm{min-height:30px;padding:0 12px;font-size:12px}
.paas .btn.link.sm{padding:0 8px}
.paas .btn:disabled,.paas .btn[aria-busy=true]{opacity:.55;cursor:not-allowed}
.paas .btn[aria-busy=true]{cursor:progress}
.paas .btn svg,.paas .ico{width:16px;height:16px;flex:none;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.paas .field{display:flex;flex-direction:column;gap:4px;margin:0 0 12px}
.paas .field>label{font-weight:600;font-size:13px}
.paas .field input,.paas .field select,.paas .field textarea{width:100%;min-height:36px;padding:7px 12px;border:1px solid hsl(var(--input));border-radius:10px;background:hsl(var(--background));color:inherit;font:inherit}
.paas .field textarea{min-height:90px;resize:vertical}
.paas .field .hint{font-size:12px;color:hsl(var(--muted-foreground))}
.paas .field.invalid input,.paas .field.invalid select,.paas .field.invalid textarea{border-color:hsl(var(--destructive))}
.paas .field .error{font-size:12px;color:hsl(var(--destructive))}
.paas .tag,.paas .badge{display:inline-flex;align-items:center;gap:4px;font-size:12px;font-weight:500;line-height:18px;border-radius:999px;padding:0 8px;color:hsl(var(--muted-foreground));background:none;border:1px solid hsl(var(--border));white-space:nowrap}
.paas .tags{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.paas .pill{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:600;line-height:20px;border-radius:999px;padding:0 10px;color:hsl(var(--foreground));background:hsl(var(--muted))}
.paas .pill::before{content:'';width:8px;height:8px;border-radius:50%;background:currentColor;flex:none}
.paas .pill.ok::before{background:hsl(var(--primary))}
.paas .pill.warn{border:1px dashed hsl(var(--muted-foreground))}.paas .pill.warn::before{background:hsl(var(--muted-foreground));border-radius:2px}
.paas .pill.fail{color:hsl(var(--destructive));background:color-mix(in srgb,hsl(var(--destructive)) 12%,transparent)}.paas .pill.fail::before{border-radius:0;clip-path:polygon(50% 0,100% 100%,0 100%)}
.paas .table-wrap{overflow:auto;max-height:min(60vh,560px);-webkit-overflow-scrolling:touch}
.paas table{width:100%;border-collapse:collapse;font-size:14px}
.paas th,.paas td{padding:10px 12px;text-align:left;border-bottom:1px solid hsl(var(--border));vertical-align:middle}
.paas th{position:sticky;top:0;z-index:1;background:hsl(var(--card));color:hsl(var(--muted-foreground));font-weight:600;font-size:12px;text-transform:uppercase;letter-spacing:.06em;white-space:nowrap}
.paas tr:last-child td{border-bottom:0}
.paas th.n,.paas td.n{text-align:right;font-variant-numeric:tabular-nums}
.paas .seg{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;border:1px solid hsl(var(--border));border-radius:10px;padding:3px;width:max-content;max-width:100%}
.paas .seg::-webkit-scrollbar,.paas .subtabs::-webkit-scrollbar{display:none}
.paas .seg button{flex:none;min-height:30px;padding:0 14px;border:0;border-radius:8px;background:none;color:hsl(var(--muted-foreground));font:500 13px/1.4 inherit;cursor:pointer;white-space:nowrap}
.paas .seg button:hover{color:hsl(var(--foreground))}
.paas .seg button[aria-pressed=true],.paas .seg button[aria-selected=true]{background:hsl(var(--accent));color:hsl(var(--foreground))}
.paas .subtabs{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;border-bottom:1px solid hsl(var(--border));margin-bottom:16px}
.paas .subtabs button{position:relative;flex:none;min-height:40px;padding:0 14px;border:0;background:none;color:hsl(var(--muted-foreground));font:500 14px/1.4 inherit;cursor:pointer;white-space:nowrap}
.paas .subtabs button:hover{color:hsl(var(--foreground))}
.paas .subtabs button[aria-selected=true]{color:hsl(var(--foreground));font-weight:600}
.paas .subtabs button[aria-selected=true]::after{content:'';position:absolute;left:10px;right:10px;bottom:-1px;height:2px;border-radius:2px;background:var(--paas-gradient,hsl(var(--primary)))}
.paas .tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin-top:16px}
.paas .tile{border:1px solid hsl(var(--border));background:hsl(var(--card));border-radius:12px;padding:16px;min-width:0}
.paas .tile .k{font-size:12px;font-weight:500;color:hsl(var(--muted-foreground));text-transform:uppercase;letter-spacing:.06em}
.paas .tile .v{font-size:28px;line-height:1.2;font-weight:600;margin-top:4px;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.paas .tile .v.sm{font-size:18px;line-height:1.5}
.paas .tile .v small,.paas .tile .u{font-size:13px;font-weight:400;color:hsl(var(--muted-foreground))}
.paas .tile .sub{margin-top:2px}
.paas .gauge{height:4px;border-radius:4px;background:hsl(var(--muted));margin-top:12px;overflow:hidden}
.paas .gauge i{display:block;height:100%;border-radius:4px;background:var(--paas-gradient,hsl(var(--primary)))}
.paas .gauge.warn i{background:hsl(var(--foreground)/.55)}.paas .gauge.fail i{background:hsl(var(--destructive))}
.paas .live{min-height:20px;font-size:13px;color:hsl(var(--muted-foreground))}
.paas .live:empty{min-height:0}
.paas .live.err,.paas .alert{color:hsl(var(--destructive))}
.paas .alert{border:1px solid hsl(var(--destructive));border-radius:12px;padding:14px 16px;margin-top:16px;display:flex;gap:12px;flex-wrap:wrap;align-items:center;justify-content:space-between}
.paas .empty{padding:48px 16px;margin-top:16px;text-align:center;color:hsl(var(--muted-foreground));display:flex;flex-direction:column;gap:8px;align-items:center;max-width:46ch;margin-inline:auto}
.paas .empty .ei{width:48px;height:48px;border-radius:50%;background:hsl(var(--muted));color:hsl(var(--muted-foreground));display:grid;place-items:center;margin-bottom:4px}
.paas .empty .ei svg{width:22px;height:22px}
.paas .empty .et{font-size:15px;font-weight:600;color:hsl(var(--foreground))}
.paas .empty .btn{margin-top:8px}
.paas .skel{display:flex;flex-direction:column;gap:12px;margin-top:16px}
.paas .skel i{display:block;border-radius:8px;background:linear-gradient(90deg,hsl(var(--muted)) 25%,hsl(var(--muted-foreground)/.18) 50%,hsl(var(--muted)) 75%);background-size:200% 100%;animation:paas-shimmer 1.4s linear infinite}
.paas .skel .sk-card{border:1px solid hsl(var(--border));border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:10px;background:hsl(var(--card))}
.paas .skel .sk-card i:nth-child(1){height:14px;width:34%}.paas .skel .sk-card i:nth-child(2){height:12px;width:82%}.paas .skel .sk-card i:nth-child(3){height:12px;width:56%}
.paas .skel .sk-row{height:36px}.paas .skel .sk-head{height:14px;width:100%;opacity:.7}
@keyframes paas-shimmer{from{background-position:200% 0}to{background-position:-200% 0}}
.paas .confirm{border:1px solid hsl(var(--border));border-radius:12px;padding:12px 14px;display:flex;flex-direction:column;gap:8px;background:hsl(var(--card))}
.paas .confirm.danger{border-color:hsl(var(--destructive))}
.paas .confirm label{display:flex;gap:8px;align-items:flex-start;font-size:13px}
.paas .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.paas :focus-visible{outline:2px solid hsl(var(--ring));outline-offset:2px}
@media (pointer:coarse){.paas .btn,.paas .btn.sm,.paas .seg button,.paas .subtabs button,.paas .field input,.paas .field select{min-height:44px}.paas .confirm input[type=checkbox]{width:24px;height:24px}}
@media (max-width:640px){.paas{padding:16px 16px 32px}.paas .tiles{grid-template-columns:1fr 1fr;gap:10px}.paas .tile .v{font-size:24px}}
@media (prefers-reduced-motion:reduce){.paas *{animation:none!important;transition:none!important;scroll-behavior:auto!important}}`;

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmtSize = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : n >= 1024 ? `${(n / 1024).toFixed(0)} KB` : `${n} B`);
const fmtTime = (ms) => new Date(ms).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

// el('<div>..</div>') -> first element (html is trusted markup; pass user text through esc)
const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

const ICONS = {
  refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  warning: '<path d="M12 3 2 21h20L12 3zM12 10v5M12 18h.01"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
  external: '<path d="M14 4h6v6M20 4 10 14M18 14v6H4V6h6"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  unlock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7-2.6"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M16 7l3 3"/>',
  play: '<path d="M7 4v16l13-8z"/>',
  pause: '<path d="M8 4v16M16 4v16"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-5-5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5h13L22 12v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6z"/>',
  file: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 7 0 0 1 14 0M16 4.5a3.5 3.5 0 0 1 0 7M22 20a7 7 0 0 0-4-6.3"/>',
  box: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
};
// icon('trash') -> inline SVG markup, decorative (put the words next to it)
const icon = (name) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[name] || ''}</svg>`;

// header('Reports', 'Files your agents made', '<button class="btn">..</button>') -> markup: title + subtitle left, actions (optional) right, hairline under
const header = (title, subtitle, actions) => `<div class="head"><div><h2>${esc(title)}</h2>${subtitle ? `<div class="sub">${esc(subtitle)}</div>` : ''}</div>${actions ? `<div class="actions">${actions}</div>` : ''}</div>`;

// errorBlock(message, onRetry) -> element: plain-words error with Try again
function errorBlock(message, onRetry) {
  const b = el(`<div class="alert" role="alert"><span>The UI server did not answer (${esc(message)})</span></div>`);
  if (onRetry) {
    const r = el(`<button type="button" class="btn ghost">${icon('refresh')}Try again</button>`);
    r.addEventListener('click', onRetry);
    b.append(r);
  }
  return b;
}

// skeleton('cards'|'table'|'list') -> markup: shimmering blocks shaped like the content (static under reduced motion)
function skeleton(kind = 'cards') {
  const rows = (n, c) => Array.from({ length: n }, () => `<i class="${c}"></i>`).join('');
  const body = kind === 'table' ? `<i class="sk-head"></i>${rows(5, 'sk-row')}`
    : kind === 'list' ? rows(6, 'sk-row') : Array.from({ length: 3 }, () => '<div class="sk-card"><i></i><i></i><i></i></div>').join('');
  return `<div class="skel" role="status" aria-busy="true"><span class="sr">Loading</span>${body}</div>`;
}

// tags(['a', ['b', 'tooltip'], 'c'], 2) -> markup: at most max quiet outline tags, then a "+n" with the rest in its tooltip
const tags = (list, max = 2) => {
  const l = list.filter(Boolean).map((t) => (Array.isArray(t) ? t : [t, '']));
  const one = ([t, tip]) => `<span class="tag"${tip ? ` title="${esc(tip)}"` : ''}>${esc(t)}</span>`;
  return `<span class="tags">${l.slice(0, max).map(one).join('')}${l.length > max ? `<span class="tag" title="${esc(l.slice(max).map((x) => x[0]).join(', '))}">+${l.length - max}</span>` : ''}</span>`;
};

// emptyBlock('One line of help', 'Refresh', fn, {icon:'inbox', title:'No reports yet'}) -> element; button only when both label and handler are given
function emptyBlock(text, actionLabel, onAction, o = {}) {
  const b = el(`<div class="empty"><span class="ei">${icon(o.icon || 'inbox')}</span>${o.title ? `<span class="et">${esc(o.title)}</span>` : ''}<span>${esc(text)}</span></div>`);
  if (actionLabel && onAction) {
    const a = el(`<button type="button" class="btn ghost">${esc(actionLabel)}</button>`);
    a.addEventListener('click', onAction);
    b.append(a);
  }
  return b;
}

// statusLine(container) -> {say(text), error(text)}; two live regions that stay in the page (polite status, assertive alert)
function statusLine(container) {
  const s = el('<div class="live" role="status" aria-live="polite"></div>');
  const a = el('<div class="live err" role="alert" aria-live="assertive"></div>');
  container.append(s, a);
  return { say: (t) => { a.textContent = ''; s.textContent = t || ''; }, error: (t) => { s.textContent = ''; a.textContent = t || ''; } };
}

// confirmInline(button, {title, text, confirmLabel, danger, checkbox}) -> Promise<{ok, checked}>
// hides the button and shows the question in its place; Cancel has focus, Escape cancels; checkbox is a label string, unchecked at start
function confirmInline(button, o = {}) {
  return new Promise((resolve) => {
    const box = el(`<div class="confirm${o.danger ? ' danger' : ''}" role="group" aria-label="${esc(o.title || 'Confirm')}">
      ${o.title ? `<b>${esc(o.title)}</b>` : ''}${o.text ? `<span class="sub">${esc(o.text)}</span>` : ''}
      ${o.checkbox ? `<label><input type="checkbox"> <span>${esc(o.checkbox)}</span></label>` : ''}
      <div class="row"><button type="button" class="btn ghost sm c-no">Cancel</button>
      <button type="button" class="btn sm c-yes${o.danger ? ' danger solid' : ''}">${esc(o.confirmLabel || 'Confirm')}</button></div></div>`);
    const done = (ok) => {
      const checked = !!box.querySelector('input')?.checked;
      box.remove(); button.hidden = false; button.focus(); resolve({ ok, checked });
    };
    box.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); done(false); } });
    box.querySelector('.c-no').addEventListener('click', () => done(false));
    box.querySelector('.c-yes').addEventListener('click', () => done(true));
    button.hidden = true;
    button.after(box);
    box.querySelector('.c-no').focus();
  });
}

// const restore = busy(btn, 'Saving...'); try { await work } finally { restore() }
function busy(button, label) {
  const html = button.innerHTML;
  button.disabled = true; button.setAttribute('aria-busy', 'true');
  if (label) button.textContent = label;
  return () => { button.disabled = false; button.removeAttribute('aria-busy'); button.innerHTML = html; };
}
// <<< paas shared

// Help tab: how to use this UI - chats, commands, modes, every tab, the terminal, the safety rules, common fixes.
// Plain content, searchable; nothing is sent anywhere.
const k = (s) => `<kbd>${s}</kbd>`;
const tab = (s) => `<span class="tb">${s}</span>`;

const SECTIONS = [
  { id: 'start', title: 'Start here', body: `
    <p>This is Claude in your browser, on a shared machine. Every person has their own workspace, chats and settings.
    What Claude knows and can do comes from the <b>brains</b> you switch on.</p>
    <div class="grid">
      <div class="card"><h3>1. Pick your brains</h3><p>${tab('Brain')}: switch on the ones you want. Each adds skills, helper agents, rules and connections.</p></div>
      <div class="card"><h3>2. Start a chat</h3><p>New chat, then ask in plain words. A new chat picks up the brains you just switched on.</p></div>
      <div class="card"><h3>3. Keep the results</h3><p>Files Claude saves under <code>~/reports</code> show up in ${tab('Reports')}.</p></div>
    </div>` },
  { id: 'brains', title: 'Brains', body: `
    <p>A brain is a git repository of Claude Code content: skills (routines you call with <code>/name</code>), agents,
    MCP servers (connections to other systems), hooks and a <code>CLAUDE.md</code> of rules. Your admin adds brains to
    this machine; you choose which are on for you. You can have several on at once.</p>
    <ul><li><b>On / off</b>: ${tab('Brain')} → Switch on. Start a new chat to use it. Tabs a brain brings appear after a page reload.</li>
    <li><b>What it holds</b>: open "What it holds" on a brain's card.</li>
    <li><b>Required</b> brains are on for everyone (for example a safety guard) and cannot be switched off.</li>
    <li><b>Brain chip</b> in the message box: switch it to <b>Plain chat</b> for a quick question with no tools (faster, cheaper).</li>
    <li>In a terminal: <code>paas-brain list</code>, <code>paas-brain on &lt;name&gt;</code>, <code>paas-brain off &lt;name&gt;</code>.</li></ul>` },
  { id: 'chats', title: 'Chats and projects', body: `
    <ul><li><b>Chats</b>: everyday questions, no project folder.</li>
    <li><b>Projects</b>: a folder you work in (code, documents). Claude reads and edits files there; ${tab('Files')}, ${tab('Shell')} and ${tab('Git')} work on it.</li>
    <li>${k('Enter')} sends, ${k('Shift')}+${k('Enter')} adds a line. Type <code>/</code> for commands and the skills of your brains.</li>
    <li>Paste or drop files and screenshots into the message box.</li></ul>` },
  { id: 'modes', title: 'Permission modes', body: `
    <ul><li><b>Default</b>: Claude asks before it edits files or runs commands.</li>
    <li><b>Accept edits</b>: file edits without asking; commands still ask.</li>
    <li><b>Auto</b> / <b>Bypass</b>: fewer or no questions. A brain's guard (a hook) can still block or ask for a step.</li></ul>` },
  { id: 'tabs', title: 'The tabs', body: `
    <table><tbody>
    <tr><td>${tab('Brain')}</td><td>Your brains: switch on and off, see what each holds. Root also adds brains from git.</td></tr>
    <tr><td>${tab('Reports')}</td><td>Files Claude saved in <code>~/reports</code>: open, download.</td></tr>
    <tr><td>${tab('Schedule')}</td><td>Prompts that run by themselves at set times; the answers land in <code>~/reports/scheduled</code>.</td></tr>
    <tr><td>${tab('Browser')}</td><td>Apps you run on this machine (type a port such as <code>8000/docs</code>) and HTML files in your home folder.</td></tr>
    <tr><td>${tab('Status')}</td><td>This machine's health and your usage (tokens, estimated cost).</td></tr>
    <tr><td>${tab('Users')}</td><td>Root only: add people, reset passwords, lock or remove accounts.</td></tr>
    </tbody></table>
    <p>Brains can bring tabs of their own: they appear once the brain is on and the page is reloaded.</p>` },
  { id: 'terminal', title: 'Terminal', body: `
    <ul><li>${tab('Shell')} is a terminal on this machine, as you. <code>claude</code> there is the same Claude with the same brains.</li>
    <li><code>paas-open 8000/docs</code> shows a page in the Browser tab.</li></ul>` },
  { id: 'fixes', title: 'Common fixes', body: `
    <dl>
    <dt>A brain I switched on does nothing</dt><dd>Start a new chat: running chats keep the brains they started with.</dd>
    <dt>A brain's tab is missing</dt><dd>Reload the page once after switching the brain on.</dd>
    <dt>Too many "allow?" questions</dt><dd>Switch the permission mode to <b>Auto</b> or <b>Accept edits</b>.</dd>
    <dt>"Your workspace did not start"</dt><dd>Wait a minute and sign in again; if it keeps happening, tell your admin (<code>journalctl -u paas-ui@&lt;you&gt;</code>).</dd>
    </dl>
    <p>Anything else: ask Claude in a chat.</p>` },
];

const CSS = `
.ph .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.ph nav a:focus-visible,.ph nav input:focus-visible{outline:2px solid hsl(var(--ring,var(--foreground)));outline-offset:1px}
.ph{font:14px/1.6 Inter,ui-sans-serif,system-ui,sans-serif;color:hsl(var(--foreground));height:100%;display:grid;grid-template-columns:230px 1fr;min-height:0}
.ph nav{border-right:1px solid hsl(var(--border));padding:24px 12px;overflow:auto}
.ph nav input{width:100%;box-sizing:border-box;background:hsl(var(--background));border:1px solid hsl(var(--border));border-radius:10px;padding:7px 11px;color:inherit;font:inherit;margin-bottom:12px}
.ph nav a{display:block;padding:6px 12px;border-radius:8px;color:hsl(var(--muted-foreground));text-decoration:none;font-size:13.5px}
.ph nav a[hidden]{display:none}
.ph nav a:hover{background:hsl(var(--accent)/.6);color:hsl(var(--foreground))}.ph nav a.on{background:hsl(var(--accent));color:hsl(var(--foreground));font-weight:600}
.ph main{overflow:auto;padding:0 32px 60px;min-height:0}.ph .in{max-width:820px}
.ph section{border:1px solid hsl(var(--border));background:hsl(var(--card));border-radius:12px;padding:20px 24px;margin-bottom:16px;scroll-margin-top:12px}
.ph ul{list-style:disc}.ph ol{list-style:decimal}.ph ul ul{list-style:circle}
.ph section h2{font-size:17px;font-weight:600;margin:0 0 12px}.ph h3{font-size:14px;margin:14px 0 6px}.ph p{margin:0 0 10px}.ph ul,.ph ol{margin:0 0 10px;padding-left:20px}.ph li{margin:3px 0}
.ph code{font:12.5px ui-monospace,SFMono-Regular,Menlo,monospace;background:hsl(var(--muted));border-radius:6px;padding:1px 6px}
.ph kbd{font:600 11.5px ui-monospace,SFMono-Regular,Menlo,monospace;border:1px solid hsl(var(--border));border-bottom-width:2px;border-radius:6px;padding:0 6px;background:hsl(var(--background))}
.ph .tb{font-weight:600;border-radius:6px;padding:0 6px;background:hsl(var(--primary)/.15)}
.ph .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin:12px 0}
.ph .card{border:1px solid hsl(var(--border));border-radius:12px;padding:16px;margin:0;background:hsl(var(--background))}.ph .card h3{margin:0 0 4px}.ph .card p{margin:0;font-size:13px;color:hsl(var(--muted-foreground))}
.ph table{border-collapse:collapse;width:100%;font-size:13px;margin:6px 0 12px}.ph td,.ph th{border:0;border-bottom:1px solid hsl(var(--border));padding:10px 12px;text-align:left;vertical-align:top}.ph th{position:static;background:none;font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:hsl(var(--muted-foreground))}
.ph .note{border-left:3px solid hsl(var(--primary));padding:6px 12px;background:hsl(var(--muted)/.4);border-radius:0 8px 8px 0}
.ph dt{font-weight:600;margin-top:10px}.ph dd{margin:2px 0 0;color:hsl(var(--muted-foreground))}.ph .ex li{font-style:italic}
.ph .none{color:hsl(var(--muted-foreground));padding:30px 0}
@media (max-width:760px){.ph{grid-template-columns:1fr;grid-template-rows:auto 1fr}.ph nav{border-right:0;border-bottom:1px solid hsl(var(--border));padding:10px;display:flex;gap:6px;overflow-x:auto;flex-wrap:nowrap}
.ph nav input{min-width:150px;margin:0}.ph nav a{white-space:nowrap;padding:10px 12px}.ph main{padding:0 14px 40px}.ph section{padding:16px}}`;

export function mount(container) {
  container.innerHTML = `<style>${PAAS_CSS}</style><style>${CSS}</style><div class="paas ph"><nav><input type="search" placeholder="Search help…" aria-label="Search help"><div class="sr" role="status" aria-live="polite"></div>
    ${SECTIONS.map((s) => `<a href="#" data-s="${s.id}">${s.title}</a>`).join('')}</nav>
    <main><div class="in">${header('How to use this workspace', 'What every part does and how to get the most out of it.')}
    ${SECTIONS.map((s) => `<section id="ph-${s.id}"><h2>${s.title}</h2>${s.body}</section>`).join('')}
    <div class="none" role="status" hidden>Nothing matches. Try another word, or just ask Claude in a chat.</div></div></main></div>`;
  const main = container.querySelector('main');
  const links = [...container.querySelectorAll('nav a')];
  const secs = [...container.querySelectorAll('section')];
  const none = container.querySelector('.none');
  const live = container.querySelector('nav .sr');
  const mark = (id) => links.forEach((a) => a.classList.toggle('on', a.dataset.s === id));

  links.forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    container.querySelector(`#ph-${a.dataset.s}`)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    mark(a.dataset.s);
  }));
  main.addEventListener('scroll', () => {           // the section at the top is the one marked in the menu
    const top = main.getBoundingClientRect().top + 40;
    const cur = secs.filter((s) => !s.hidden && s.getBoundingClientRect().top <= top).pop() || secs.find((s) => !s.hidden);
    if (cur) mark(cur.id.slice(3));
  });
  container.querySelector('nav input').addEventListener('input', (e) => {
    const words = e.target.value.toLowerCase().split(/\s+/).filter(Boolean);
    let shown = 0;
    secs.forEach((s, i) => {
      const hit = words.every((w) => s.textContent.toLowerCase().includes(w));
      s.hidden = !hit; links[i].hidden = !hit; shown += hit;
    });
    none.hidden = shown > 0;
    live.textContent = words.length ? `${shown} section${shown === 1 ? '' : 's'} match` : '';
    main.scrollTop = 0;
  });
  mark(SECTIONS[0].id);
}

export function unmount(container) { container.innerHTML = ''; }
