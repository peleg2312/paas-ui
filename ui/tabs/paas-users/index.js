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

// Users tab (root only): the people on this VM, add / password / lock / remove (data: server.js -> paas-user), and the
// model profiles (paas-model: Models subtab).

const CSS = `
.paas .us-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:0 12px;padding:14px 0}
.paas .us-form .field{margin:0 0 8px}
.paas .us-acts{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}
.paas .us-acts .danger{margin-left:8px}
.paas .us-legend{padding:10px 0 4px}
.paas .us-show{display:flex;align-items:center;gap:8px;font-size:13px;margin-bottom:8px}
.paas .us-out pre{max-height:420px;overflow:auto;margin:0 0 14px;padding:10px;border-radius:8px;background:hsl(var(--muted));font:12px/1.5 ui-monospace,monospace;white-space:pre-wrap;word-break:break-word}`;

const NAME_RULE = 'Lower-case letters, digits, . _ - ; up to 32 (a local account cannot start with a digit; an AD one may)';
// one compatibility result (paas-model check --json) as table rows; the Status tab has the same renderer
const ms = (n) => (n == null ? '' : n >= 1000 ? `${(n / 1000).toFixed(1)} s` : `${n} ms`);
const checkRows = (r) => {
  if (!r.plain) return `<div class="alert">${esc(r.error || r.out || 'Check failed')}</div>`;
  const pl = (ok) => `<span class="pill ${ok ? 'ok' : 'fail'}">${ok ? 'OK' : 'Problem'}</span>`;
  const row = (name, x, detail) => `<tr><td>${name}<div class="sub">${esc(x.ok ? detail : x.error || 'failed')}</div></td><td class="n">${ms(x.ms)}</td><td>${pl(x.ok)}</td></tr>`;
  return `<div class="table-wrap"><table>
    ${row('Tool call', r.plain, `tool_use came back${r.plain.input ? `: ${JSON.stringify(r.plain.input)}` : ''}${r.plain.model ? ` · model ${r.plain.model}` : ''}`)}
    ${row('Streaming', r.stream, `SSE parsed, ${r.stream.events} events, tool input rebuilt${r.stream.first_byte_ms != null ? ` · first byte ${ms(r.stream.first_byte_ms)}` : ''}`)}
    <tr><td>Engine<div class="sub">${esc(r.engine_version)}</div></td><td></td><td></td></tr></table></div>
    <div class="sub" style="margin-top:6px">${esc(r.url)}${r.has_key ? '' : ' · no key set'} · checked ${new Date(r.at).toLocaleTimeString()}</div>`;
};
const STATE = { Locked: ['fail', 'Cannot sign in'], Active: ['ok', 'Their chat is running now'], Idle: ['warn', 'Idle; starts at their next sign-in'] };

export function mount(container, api) {
  container.innerHTML = `<style>${PAAS_CSS}${CSS}</style><div class="paas">${header('Users', 'Each person signs in with their own VM account and gets their own chats, files and brains. You (root) can see everything.', '<span class="slot"></span>')}
    <div class="subtabs" role="tablist"><button role="tab" aria-selected="true" data-pane="people">People</button><button role="tab" aria-selected="false" data-pane="models">Models</button><button role="tab" aria-selected="false" data-pane="vm">This VM</button></div>
    <div class="pane-vm" hidden></div>
    <div class="pane-models" hidden><div class="mo-form"></div><div class="card"><div class="mo-list">${skeleton('table')}</div></div></div>
    <div class="pane-people"><div class="form-slot"></div><div class="card"><div class="list">${skeleton('table')}</div></div>
    <form class="card ctx" novalidate><h3>Chat context window</h3>
      <p class="sub" style="margin:4px 0 12px">How many tokens a chat on the regular model (Opus) holds before Claude summarises it (auto-compact runs at about 80-85% of this). For everyone, web UI and terminal, from their next session. Opus (1M context) in the model picker keeps its 1M window. Set it no higher than the model behind your gateway really accepts.</p>
      <div class="row" style="align-items:flex-end"><div class="field" style="margin:0;max-width:220px"><label for="f-ctx">Window (tokens)</label><input id="f-ctx" class="f-ctx" inputmode="numeric" placeholder="200000"></div>
      <button type="submit" class="btn f-cs">Save</button><button type="button" class="btn ghost f-cd">Use default (200000)</button><span class="sub f-cst" role="status"></span></div></form></div></div>`;
  const head = container.querySelector('.actions');
  const addBtn = el('<button class="btn add">' + icon('plus') + ' Add person</button>');
  head.appendChild(addBtn);
  const list = container.querySelector('.list');
  const slot = container.querySelector('.form-slot');
  const status = statusLine(container.querySelector('.paas'));
  const say = (t) => status.say(t);
  mountSettings(container, api, say, status);

  async function load() {
    const r = await api.rpc('GET', 'list').catch((e) => ({ out: String(e.message || e) }));
    if (!r.ok) { list.replaceChildren(errorBlock(r.out, load)); return; }
    const rows = r.users.map((u) => {
      const [cls, tip] = STATE[u.locked ? 'Locked' : u.running ? 'Active' : 'Idle'];
      const label = u.locked ? 'Locked' : u.running ? 'Active' : 'Idle';
      return `<tr data-n="${esc(u.name)}"><td><b>${esc(u.name)}</b></td><td class="sub">${esc(u.home)}</td>
      <td><span class="pill ${cls}" title="${esc(tip)}">${label}</span></td>
      <td class="us-set">${settingsPill(u.name)}</td>
      <td><div class="us-acts"><button class="btn link sm" data-a="status">Status</button>
        <button class="btn link sm" data-a="restart">Restart</button><button class="btn link sm" data-a="logs">Logs</button>
        ${u.name === 'root' ? '' : `<button class="btn link sm" data-a="passwd">Password</button>
        <button class="btn link sm" data-a="${u.locked ? 'unlock' : 'lock'}">${u.locked ? 'Unlock' : 'Lock'}</button>
        <button class="btn danger sm" data-a="remove">Remove</button>`}</div></td></tr>`;
    }).join('');
    list.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Name</th><th>Home folder</th><th>Status</th><th>Settings</th><th><span class="sr">Actions</span></th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="sub us-legend">Active = chat running now. Idle = starts at next sign-in. Locked = cannot sign in.</div>`;
    if (r.users.length <= 1) list.appendChild(emptyBlock('Add a person so they can sign in with their own chats and files.', 'Add person', () => addBtn.click(), { icon: 'users', title: 'Nobody else yet' }));
    list.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => act(b.closest('tr').dataset.n, b.dataset.a, b)));
  }

  function passwordForm(title, name) {
    const adding = !name;
    slot.innerHTML = `<form class="card" novalidate><h3 style="margin:12px 0 0">${esc(title)}</h3><div class="us-form">
      <div class="field"><label for="f-n">Name</label><input id="f-n" class="f-n" value="${esc(name || '')}" ${adding ? '' : 'readonly'} autocomplete="off">${adding ? `<span class="hint">${NAME_RULE}</span>` : ''}</div>
      <div class="field"><label for="f-p">Password</label><input id="f-p" class="f-p" type="password" autocomplete="new-password"><span class="hint">At least 8 characters, no colons</span></div>
      <div class="field"><label for="f-p2">Password again</label><input id="f-p2" class="f-p2" type="password" autocomplete="new-password"></div></div>
      <label class="us-show"><input type="checkbox" class="f-show"> Show passwords</label>
      <div class="row" style="padding-bottom:14px;justify-content:flex-start"><button type="submit" class="btn f-s">Save</button><button type="button" class="btn ghost f-c">Cancel</button><span class="sub f-st" role="alert" style="color:hsl(var(--destructive))"></span></div></form>`;
    const q = (s) => slot.querySelector(s);
    const err = (t) => { q('.f-st').textContent = t; };
    q('.f-c').addEventListener('click', () => { slot.innerHTML = ''; addBtn.focus(); });
    q('.f-show').addEventListener('change', (e) => { q('.f-p').type = q('.f-p2').type = e.target.checked ? 'text' : 'password'; });
    q('form').addEventListener('input', () => err(''));
    q('form').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const n = q('.f-n').value.trim();
      const p = q('.f-p').value;
      if (adding && !n) return err('Enter a name');
      if (adding && !/^[a-z0-9_][a-z0-9_.-]{0,31}$/.test(n)) return err(`Name: ${NAME_RULE}`);
      if (p.length < 8 || /[\r\n:]/.test(p)) return err('Password: at least 8 characters, no colons');
      if (p !== q('.f-p2').value) return err('The two passwords differ');
      const restore = busy(q('.f-s'), 'Saving…');
      const r = await api.rpc('POST', adding ? 'add' : 'passwd', { name: n, password: p }).catch((x) => ({ out: String(x.message || x) }));
      restore();
      if (!r.ok) return err(r.out);
      slot.innerHTML = '';
      say(adding ? `Added ${n}` : `Password changed for ${n}`);
      load();
    });
    q(adding ? '.f-n' : '.f-p').focus();
  }

  // Status / Logs output: plain text in a <pre> above the table, with a Close button
  function showOutput(title, text) {
    slot.innerHTML = `<div class="card us-out"><div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:12px 0">${esc(title)}</h3>
      <button type="button" class="btn ghost sm o-c">Close</button></div><pre></pre></div>`;
    slot.querySelector('pre').textContent = text || '(nothing)';
    slot.querySelector('.o-c').addEventListener('click', () => { slot.innerHTML = ''; });
  }

  async function act(n, a, btn) {
    say('');
    if (a === 'passwd') return passwordForm(`New password for ${n}`, n);
    if (a === 'status' || a === 'logs') {
      const restore = busy(btn, 'Loading…');
      const r = await api.rpc('POST', a, { name: n, lines: 200 }).catch((x) => ({ out: String(x.message || x) }));
      restore();
      if (!r.ok && !r.out) return status.error(`Could not load ${a} for ${n}`);
      return showOutput(a === 'status' ? `Status of ${n}` : `Web UI log of ${n} (last 200 lines)`, r.out);
    }
    let deleteHome = false;
    if (a === 'remove') {
      const c = await confirmInline(btn, { title: `Remove ${n}?`, text: 'Their account and web UI are removed.', confirmLabel: 'Remove person', danger: true, checkbox: 'Also permanently delete their home folder (chats, files, notes). Cannot be undone.' });
      if (!c.ok) return;
      deleteHome = c.checked;
    }
    const restore = busy(btn, a === 'remove' ? 'Removing…' : a === 'restart' ? 'Restarting…' : 'Working…');
    const r = await api.rpc('POST', a, { name: n, deleteHome }).catch((x) => ({ out: String(x.message || x) }));
    restore();
    if (r.ok) say(a === 'remove' ? r.out : `${n} ${{ lock: 'locked', unlock: 'unlocked', restart: 'restarted' }[a]}`); else status.error(r.out);
    load();
  }

  // the regular model's context window (paas-user context): one value for every account
  const ctx = container.querySelector('.ctx');
  const cin = ctx.querySelector('.f-ctx');
  const cst = ctx.querySelector('.f-cst');
  const showCtx = (r) => { cin.value = r.tokens || ''; cst.textContent = r.tokens ? `Now ${Number(r.tokens).toLocaleString()} tokens` : 'Now the default, 200,000 tokens'; cst.style.color = ''; };
  const ctxErr = (t) => { cst.textContent = t; cst.style.color = 'hsl(var(--destructive))'; };
  async function saveCtx(tokens, btn) {
    const restore = busy(btn, 'Saving…');
    const r = await api.rpc('POST', 'context', { tokens }).catch((x) => ({ out: String(x.message || x) }));
    restore();
    if (r.ok) { showCtx(r); say('Context window saved: new sessions use it'); } else ctxErr(r.out);
  }
  ctx.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const n = parseInt(cin.value.replace(/[\s,_]/g, '').replace(/k$/i, '000'), 10);
    if (!(n >= 100000 && n <= 1000000)) return ctxErr('Between 100,000 and 1,000,000 tokens');
    saveCtx(n, ctx.querySelector('.f-cs'));
  });
  ctx.querySelector('.f-cd').addEventListener('click', (e) => saveCtx(null, e.currentTarget));
  api.rpc('GET', 'context').then((r) => (r.ok ? showCtx(r) : ctxErr(r.out || 'Could not read the setting'))).catch(() => {});

  addBtn.addEventListener('click', () => (container.querySelector('.pane-models').hidden ? passwordForm('Add a person', '') : modelForm(null)));

  // ---- Models: model profiles (paas-model), the VM default, and a compatibility check per profile ----
  const moList = container.querySelector('.mo-list');
  const moForm = container.querySelector('.mo-form');
  let moLoaded = false;
  let models = { profiles: [], default: null };
  async function loadModels() {
    moLoaded = true;
    const r = await api.rpc('GET', 'models').catch((e) => ({ out: String(e.message || e) }));
    if (!r.ok) { moList.replaceChildren(errorBlock(r.out, loadModels)); return; }
    models = r;
    const opts = `<option value=""${r.default ? '' : ' selected'}>None (the VM's own settings)</option>${r.profiles.map((p) => `<option value="${esc(p.name)}"${p.default ? ' selected' : ''}>${esc(p.label)} (${esc(p.name)})</option>`).join('')}`;
    moList.innerHTML = `<div class="row mo-def" style="align-items:flex-end;flex-wrap:wrap;margin-bottom:10px"><div class="field" style="margin:0;min-width:260px"><label for="mo-d">VM default (people with no choice of their own)</label><select id="mo-d" class="mo-d">${opts}</select></div>
      <button type="button" class="btn mo-ds">Set default</button><span class="sub">A person's own choice (Status tab) wins, then a team brain's, then this.</span></div>
      ${r.profiles.length ? `<div class="table-wrap"><table><thead><tr><th>Profile</th><th>Model</th><th>Server</th><th>Engine</th><th><span class="sr">Actions</span></th></tr></thead><tbody>${r.profiles.map((p) => `<tr data-n="${esc(p.name)}">
        <td><b>${esc(p.label)}</b> <span class="sub">${esc(p.name)}</span>${p.default ? ' <span class="pill ok">VM default</span>' : ''}${p.has_key ? '' : ' <span class="pill warn" title="No API key saved">No key</span>'}</td>
        <td>${esc(p.model)}${p.small_model && p.small_model !== p.model ? `<div class="sub">small: ${esc(p.small_model)}</div>` : ''}<div class="sub">${p.context ? `${Number(p.context).toLocaleString()} tokens` : 'default window'}${p.effort ? ` · effort ${esc(p.effort)}` : ''}${p.tool_search ? '' : ' · tool search off'}</div></td>
        <td class="sub" style="overflow-wrap:anywhere">${esc(p.base_url)}</td><td>${esc(p.engine)}</td>
        <td><div class="us-acts"><button class="btn link sm" data-m="check">Check</button><button class="btn link sm" data-m="edit">Edit</button><button class="btn danger sm" data-m="remove">Remove</button></div></td></tr>
        <tr class="mo-res" data-for="${esc(p.name)}" hidden><td colspan="5"></td></tr>`).join('')}</tbody></table></div>`
        : ''}`;
    if (!r.profiles.length) moList.appendChild(emptyBlock('A profile points everyone\'s Claude Code (or the omp engine) at a model server, e.g. DeepSeek behind LiteLLM.', 'Add profile', () => modelForm(null), { icon: 'box', title: 'No model profiles yet' }));
    moList.querySelector('.mo-ds').addEventListener('click', async (e) => {
      const restore = busy(e.currentTarget, 'Saving…');
      const x = await api.rpc('POST', 'model-default', { name: moList.querySelector('.mo-d').value || null }).catch((y) => ({ out: String(y.message || y) }));
      restore();
      if (x.ok) { say(`${x.out}; applied for everyone, new chats use it`); loadModels(); } else status.error(x.out);
    });
    moList.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => modelAct(b.closest('tr').dataset.n, b.dataset.m, b)));
  }

  async function modelAct(n, a, btn) {
    say('');
    const p = models.profiles.find((x) => x.name === n);
    if (a === 'edit') return modelForm(p);
    if (a === 'check') {
      const tr = [...moList.querySelectorAll('tr.mo-res')].find((x) => x.dataset.for === n);
      const restore = busy(btn, 'Checking…');
      const r = await api.rpc('POST', 'model-check', { name: n }).catch((x) => ({ out: String(x.message || x) }));
      restore();
      tr.hidden = false;
      tr.firstElementChild.innerHTML = checkRows(r);
      return;
    }
    const c = await confirmInline(btn, { title: `Remove ${n}?`, text: 'People using it fall back to their team brain\'s profile or the VM default.', confirmLabel: 'Remove profile', danger: true });
    if (!c.ok) return;
    const restore = busy(btn, 'Removing…');
    const r = await api.rpc('POST', 'model-remove', { name: n }).catch((x) => ({ out: String(x.message || x) }));
    restore();
    if (r.ok) say(`${n} removed`); else status.error(r.out);
    loadModels();
  }

  function modelForm(p) {
    const adding = !p;
    p = p || { engine: 'claude', tool_search: true };
    const f = (id, label, v, hint, extra = '') => `<div class="field"><label for="mf-${id}">${label}</label><input id="mf-${id}" class="mf-${id}" value="${esc(v ?? '')}" autocomplete="off" ${extra}>${hint ? `<span class="hint">${hint}</span>` : ''}</div>`;
    const sel = (id, label, v, options, hint) => `<div class="field"><label for="mf-${id}">${label}</label><select id="mf-${id}" class="mf-${id}">${options.map(([k, t]) => `<option value="${k}"${String(v ?? '') === k ? ' selected' : ''}>${t}</option>`).join('')}</select>${hint ? `<span class="hint">${hint}</span>` : ''}</div>`;
    moForm.innerHTML = `<form class="card" novalidate><h3 style="margin:12px 0 0">${adding ? 'Add a model profile' : `Edit ${esc(p.name)}`}</h3><div class="us-form">
      ${f('name', 'Name', p.name, adding ? 'a-z 0-9 _ -, e.g. deepseek-flash' : '', adding ? '' : 'readonly')}
      ${f('label', 'Label', p.label, 'What people see, e.g. DeepSeek V4.1 Flash')}
      ${sel('engine', 'Engine', p.engine, [['claude', 'Claude Code'], ['omp', 'omp']], 'Which agent runs chats with it')}
      ${f('base_url', 'Server URL', p.base_url, 'LiteLLM (Anthropic /v1/messages), e.g. http://litellm:4000', 'inputmode="url"')}
      ${f('model', 'Model', p.model, 'As LiteLLM names it; add [1m] for a 1M window in Claude Code')}
      ${f('small_model', 'Small model', p.small_model, 'Quick tasks (titles, summaries); empty = Model')}
      ${f('context', 'Context window (tokens)', p.context, 'Auto-compact window, e.g. 786432 for a 1M model', 'inputmode="numeric"')}
      ${sel('effort', 'Effort', p.effort, [['', 'Engine default'], ['low', 'Low'], ['high', 'High'], ['max', 'Max']])}
      ${sel('tool_search', 'Tool search', String(p.tool_search), [['true', 'On'], ['false', 'Off (server lacks tool_reference)']])}
      ${f('extra_env', 'Extra environment', p.extra_env, 'Space-separated KEY=VALUE, e.g. API_TIMEOUT_MS=600000')}
      <div class="field"><label for="mf-key">API key</label><input id="mf-key" class="mf-key" type="password" autocomplete="new-password" placeholder="${p.has_key ? 'saved; type to replace' : ''}"><span class="hint">Kept in /etc/paas/models/&lt;name&gt;.key, never shown again</span></div></div>
      <div class="row" style="padding-bottom:14px;justify-content:flex-start"><button type="submit" class="btn mf-s">Save</button><button type="button" class="btn ghost mf-c">Cancel</button><span class="sub mf-st" role="alert" style="color:hsl(var(--destructive))"></span></div></form>`;
    const q = (x) => moForm.querySelector(x);
    const err = (t) => { q('.mf-st').textContent = t; };
    q('.mf-c').addEventListener('click', () => { moForm.innerHTML = ''; addBtn.focus(); });
    q('form').addEventListener('input', () => err(''));
    q('form').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const v = (k) => q(`.mf-${k}`).value.trim();
      const b = { adding, name: v('name'), key: q('.mf-key').value.trim() };
      for (const k of ['label', 'engine', 'base_url', 'model', 'small_model', 'context', 'effort', 'tool_search', 'extra_env']) b[k] = v(k);
      if (!/^[a-z0-9][a-z0-9_-]{0,31}$/.test(b.name) || b.name === 'default') return err('Name: a-z 0-9 _ -, up to 32, starts with a letter or digit');
      if (!/^https?:\/\/\S+$/.test(b.base_url)) return err('Server URL: http:// or https://');
      if (!b.model) return err('Enter the model name');
      if (b.context && !/^\d+$/.test(b.context)) return err('Context window: a number of tokens');
      if (adding && !b.key) return err('Enter the API key (LiteLLM virtual key or master key)');
      const restore = busy(q('.mf-s'), 'Saving…');
      const r = await api.rpc('POST', 'model-save', b).catch((x) => ({ out: String(x.message || x) }));
      restore();
      if (!r.ok) return err(r.out);
      moForm.innerHTML = '';
      say(`${r.out}. New chats use it.`);
      loadModels();
    });
    q(adding ? '.mf-name' : '.mf-label').focus();
  }

  container.querySelectorAll('.subtabs [data-pane]').forEach((t) => t.addEventListener('click', () => {
    container.querySelectorAll('.subtabs [data-pane]').forEach((o) => o.setAttribute('aria-selected', String(o === t)));
    container.querySelector('.pane-people').hidden = t.dataset.pane !== 'people';
    container.querySelector('.pane-models').hidden = t.dataset.pane !== 'models';
    container.querySelector('.pane-vm').hidden = t.dataset.pane !== 'vm';
    addBtn.style.display = t.dataset.pane === 'vm' ? 'none' : '';
    if (t.dataset.pane === 'vm' && !vmLoaded) { vmLoaded = true; mountVm(container.querySelector('.pane-vm'), api, say, status); }
    addBtn.innerHTML = icon('plus') + (t.dataset.pane === 'models' ? ' Add profile' : ' Add person');
    if (t.dataset.pane === 'models' && !moLoaded) loadModels();
  }));
  let vmLoaded = false;
  load();
}

// ---- This VM: paas doctor, the add-ons, and /etc/paas/paas.yaml itself (server/paas). Saving writes the file only
// when it validates, then starts paas-apply.service (it never runs the installer, which would restart this UI) ----
const ADDONS = [
  ['headroom', 'Headroom', 'Smaller model input (lossless profile), in front of the model'],
  ['rtk', 'rtk', 'Shorter shell output for Claude'],
  ['schedule', 'Schedules', 'The Schedule tab\'s clock'],
  ['sandbox', 'Sandbox', 'Claude\'s shell commands in bubblewrap', true],
  ['login_banner', 'Login banner', 'A system card at SSH and console logins', true],
  ['market_server', 'Marketplace on 3443', 'The old read-only Marketplace for other VMs', true],
];
function mountVm(pane, api, say, status) {
  pane.innerHTML = `<div class="card"><h3>Health</h3><div class="vm-health">${skeleton('table')}</div></div>
    <div class="card"><h3>Add-ons</h3><p class="sub" style="margin:4px 0 10px">Saved in /etc/paas/paas.yaml and applied within a minute. Those marked * need <code>paas apply</code> in a terminal (it restarts everyone's web UI).</p><div class="vm-addons">${skeleton('table')}</div></div>
    <form class="card vm-file" novalidate><h3>Settings file</h3><p class="sub" style="margin:4px 0 10px">/etc/paas/paas.yaml: everything root sets on this VM (docs/ADMIN.md). Nothing is saved unless the whole file is valid.</p>
      <div class="field"><label for="vm-text">paas.yaml</label><textarea id="vm-text" class="vm-text" spellcheck="false" style="min-height:320px;font-family:ui-monospace,monospace;font-size:13px"></textarea></div>
      <div class="vm-probs" role="alert"></div>
      <div class="row" style="justify-content:flex-start;padding-bottom:14px"><button type="button" class="btn ghost vm-check">Check</button><button type="submit" class="btn vm-save">Save and apply</button><span class="sub vm-st" role="status"></span></div></form>`;
  const q = (x) => pane.querySelector(x);
  const probs = (list) => { q('.vm-probs').innerHTML = list && list.length ? `<div class="alert"><b>${list.length} problem${list.length > 1 ? 's' : ''}, nothing saved</b><ul>${list.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></div>` : ''; };
  async function load() {
    const r = await api.rpc('GET', 'vm').catch((e) => ({ out: String(e.message || e) }));
    if (!r.ok) { q('.vm-health').replaceChildren(errorBlock(r.out, load)); q('.vm-addons').innerHTML = ''; return; }
    const d = r.doctor || {};
    const rows = [];
    rows.push(['Settings file', d.config && d.config.length ? d.config.join('; ') : 'Valid', !(d.config && d.config.length)]);
    for (const [u, st] of Object.entries(d.services || {})) rows.push([u, st, st === 'active']);
    if (d.drift && typeof d.drift === 'object') {
      const people = Object.entries(d.drift.people || {});
      rows.push(['People\'s settings', !d.drift.vm && !people.length ? 'Everyone matches' : `${people.map(([u, n]) => `${u} ${n}`).join(', ')}${d.drift.vm ? ` · VM ${d.drift.vm}` : ''} (fixed within 15 min)`, !d.drift.vm && !people.length ? true : 'warn']);
    }
    q('.vm-health').innerHTML = `<div class="table-wrap"><table><tbody>${rows.map(([a, b, ok]) => `<tr><td>${esc(a)}</td><td class="sub">${esc(b)}</td><td><span class="pill ${ok === 'warn' ? 'warn' : ok ? 'ok' : 'fail'}">${ok === 'warn' ? 'Fixing' : ok ? 'OK' : 'Problem'}</span></td></tr>`).join('')}</tbody></table></div>`;
    const ad = r.addons || {};
    q('.vm-addons').innerHTML = `<div class="table-wrap"><table><tbody>${ADDONS.map(([k, label, sub, inst]) => `<tr><td><b>${esc(label)}${inst ? ' *' : ''}</b><div class="sub">${esc(sub)}</div></td>
      <td><span class="pill ${ad[k] === true ? 'ok' : ad[k] === false ? '' : 'warn'}">${ad[k] === true ? 'On' : ad[k] === false ? 'Off' : 'Not set'}</span></td>
      <td><button type="button" class="btn sm ${ad[k] === true ? 'ghost' : ''}" data-k="${k}" data-on="${ad[k] === true ? 'off' : 'on'}">${ad[k] === true ? 'Turn off' : 'Turn on'}</button></td></tr>`).join('')}</tbody></table></div>`;
    q('.vm-addons').querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', async () => {
      const restore = busy(b, 'Saving…');
      const x = await api.rpc('POST', 'vm-addon', { name: b.dataset.k, on: b.dataset.on === 'on' }).catch((e) => ({ out: String(e.message || e) }));
      restore();
      if (x.ok) { say(x.out); load(); } else status.error(x.out);
    }));
    if (!q('.vm-text').dataset.dirty) q('.vm-text').value = r.text || '';
  }
  q('.vm-text').addEventListener('input', (e) => { e.target.dataset.dirty = '1'; probs(null); q('.vm-st').textContent = ''; });
  q('.vm-check').addEventListener('click', async (e) => {
    const restore = busy(e.currentTarget, 'Checking…');
    const r = await api.rpc('POST', 'vm-check', { text: q('.vm-text').value }).catch((x) => ({ problems: [String(x.message || x)] }));
    restore();
    probs(r.problems);
    q('.vm-st').textContent = r.ok ? 'Valid' : '';
  });
  q('.vm-file').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const restore = busy(q('.vm-save'), 'Saving…');
    const r = await api.rpc('POST', 'vm-save', { text: q('.vm-text').value }).catch((x) => ({ problems: [String(x.message || x)] }));
    restore();
    probs(r.problems);
    if (r.ok) { delete q('.vm-text').dataset.dirty; say(r.out || 'Saved; applying now'); setTimeout(load, 4000); }
  });
  load();
}

export function unmount(container) { container.innerHTML = ''; }

// ---- Settings (paas-settings): drift per person against what root manages; status cached here so load() can show it
let settingsStatus = null;

// the people table's Settings cell for one person (load() calls this; mountSettings refreshes the cells after a check/fix)
function settingsPill(n) {
  const r = settingsStatus?.people?.[n];
  if (!settingsStatus) return '';
  if (!r) return n === 'root' ? '' : `<button type="button" class="pill us-sp" data-sp="${esc(n)}" title="No check has looked at this person yet">Not checked</button>`;
  const its = r.items || [];
  const [cls, label, tip] = r.error ? ['fail', 'Could not check', r.error]
    : !its.length ? ['ok', 'In sync', 'Same as what root manages']
    : its.some((i) => !i.fix) ? ['fail', 'Needs you', 'Something here cannot be fixed automatically']
    : ['warn', `${its.length} to fix`, 'Fixed automatically within 15 minutes, or now with Fix'];
  return `<button type="button" class="pill ${cls} us-sp" data-sp="${esc(n)}" title="${esc(tip)}">${esc(label)}</button>`;
}

const SETTINGS_CSS = `
.paas button.pill{font-family:inherit;cursor:pointer;border:0}.paas button.pill.warn{border:1px dashed hsl(var(--muted-foreground))}
.paas .st-items{list-style:none;margin:8px 0 0;padding:0;display:flex;flex-direction:column;gap:6px}
.paas .st-items li{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}
.paas .st-layer{margin-top:12px;padding-top:12px;border-top:1px solid hsl(var(--border))}
.paas .st-vals{margin:6px 0 0;font:12px/1.6 ui-monospace,SFMono-Regular,Menlo,monospace;overflow-wrap:anywhere}`;

function mountSettings(container, api, say, status) {
  const LAYER = { vm: 'VM', brain: 'Team brain', model: 'Model', omp: 'omp' };
  const card = el(`<div class="card st"><style>${SETTINGS_CSS}</style>
    <div class="spread"><h3>Settings for everyone</h3><div class="row"><button type="button" class="btn ghost sm st-check">${icon('refresh')}Check now</button><button type="button" class="btn sm st-fixall">${icon('check')}Fix all</button></div></div>
    <p class="sub" style="margin:4px 0 0">Settings stack in layers: the VM (managed by root), then the team brain, the model profile and the omp copies, then each person's own MCPs and skills. Anything from the first four that differs in a person's files is drift, fixed automatically every 15 minutes.</p>
    <div class="sub st-at" style="margin-top:6px"></div><div class="st-vm"></div><div class="st-sum" style="margin-top:12px"></div><div class="st-det"></div></div>`);
  container.querySelector('.list').closest('.card').after(card);
  const q = (s) => card.querySelector(s);
  const list = container.querySelector('.list');
  let open = null;
  const rpc = (m, p, b) => api.rpc(m, p, b).catch((e) => ({ ok: false, out: String(e.message || e) }));
  const itemLine = (i) => `<li><span class="tag">${esc(LAYER[i.layer] || i.layer)}</span><span>${esc(i.what)}</span>${i.detail ? `<span class="sub">${esc(i.detail)}</span>` : ''}${i.fix ? '' : '<span class="pill fail">needs a person</span>'}</li>`;
  const val = (v) => (Array.isArray(v) ? (v.length ? v.join(', ') : '-') : v && typeof v === 'object' ? (Object.keys(v).length ? JSON.stringify(v) : '-') : v == null || v === '' ? '-' : String(v));

  function render() {
    const st = settingsStatus;
    list.querySelectorAll('tr[data-n]').forEach((tr) => { const c = tr.querySelector('.us-set'); if (c) c.innerHTML = settingsPill(tr.dataset.n); });
    if (!st) return;
    q('.st-at').textContent = st.at ? `Last check: ${fmtTime(st.at * 1000)}` : 'No check yet. Press Check now.';
    const vm = st.vm || [];
    q('.st-vm').replaceChildren(...(vm.length ? [el(`<div class="alert" role="alert"><div><b>The VM itself differs from what it should be</b><ul class="st-items">${vm.map(itemLine).join('')}</ul></div></div>`)] : []));
    const ppl = Object.entries(st.people || {});
    const off = ppl.filter(([, r]) => r.error || (r.items || []).length);
    q('.st-sum').innerHTML = !ppl.length ? '' : off.length
      ? `<div class="row">${off.map(([n]) => `<span class="row" style="gap:6px"><b>${esc(n)}</b>${settingsPill(n)}</span>`).join('')}</div>`
      : `<span class="pill ok">Everyone is in sync (${ppl.length})</span>`;
    if (open) details(open, false);
  }

  async function refresh(method, path, b, btn, label, done) {
    const restore = btn ? busy(btn, label) : () => {};
    const r = await rpc(method, path, b);
    restore();
    if (!r.ok) { status.error(r.out || 'paas-settings did not answer'); return false; }
    if (r.people) settingsStatus = { at: r.at, vm: r.vm || [], people: { ...(b?.name ? settingsStatus?.people : {}), ...r.people } };
    render();
    if (done) say(done);
    return true;
  }

  async function details(n, focus = true) {
    open = n;
    const det = q('.st-det');
    const r = settingsStatus?.people?.[n] || { items: [] };
    const its = r.items || [];
    det.innerHTML = `<div class="st-layer"><div class="spread"><div class="row"><h3>${esc(n)}</h3>${settingsPill(n)}</div>
      <div class="row">${its.some((i) => i.fix) ? `<button type="button" class="btn sm st-fix1">${icon('check')}Fix ${esc(n)}</button>` : ''}<button type="button" class="btn link sm st-close">Close</button></div></div>
      ${r.error ? `<p class="sub">Could not check: ${esc(r.error)}</p>` : its.length ? `<ul class="st-items">${its.map(itemLine).join('')}</ul>` : '<p class="sub" style="margin:6px 0 0">Nothing to fix.</p>'}
      <div class="sec-label">Where their settings come from</div><div class="st-layers">${skeleton('list')}</div></div>`;
    det.querySelector('.st-close').addEventListener('click', () => { open = null; det.innerHTML = ''; });
    det.querySelector('.st-fix1')?.addEventListener('click', (e) => refresh('POST', 'settings-fix', { name: n }, e.currentTarget, 'Fixing…', `Fixed ${n}`));
    if (focus) det.scrollIntoView?.({ block: 'nearest' });
    const s = await rpc('POST', 'settings-show', { name: n });
    if (open !== n || !det.isConnected) return;
    const box = det.querySelector('.st-layers');
    if (!box) return;
    if (!s.ok) { box.replaceChildren(errorBlock(s.out || 'paas-settings show failed', () => details(n, false))); return; }
    box.innerHTML = (s.layers || []).map((L) => {
      const vals = Object.entries(L.values || {}).map(([k, v]) => `<div><b>${esc(k)}:</b> ${esc(val(v))}</div>`).join('');
      const copied = L.copied ? `<div><b>copied into their settings:</b> ${esc(val([...(L.copied.look || []), ...(L.copied.env || [])]))}</div>` : '';
      return `<div class="st-layer"><div class="row"><b>${esc(L.layer === 'personal' ? 'Their own additions' : L.title)}</b>${L.layer === 'personal' ? '<span class="tag">never drift</span>' : ''}</div>
        <div class="sub">${(L.source || []).map(esc).join(', ')}</div><div class="st-vals">${vals || '-'}${copied}</div></div>`;
    }).join('') || emptyBlock('No layers reported.').outerHTML;
  }

  list.addEventListener('click', (e) => { const b = e.target.closest('[data-sp]'); if (b) details(b.dataset.sp); });
  q('.st-sum').addEventListener('click', (e) => { const b = e.target.closest('[data-sp]'); if (b) details(b.dataset.sp); });
  q('.st-check').addEventListener('click', (e) => refresh('POST', 'settings-check', null, e.currentTarget, 'Checking…', 'Check done'));
  q('.st-fixall').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    const c = await confirmInline(btn, { title: 'Fix everyone now?', text: 'Re-applies the VM, brain, model and omp layers for each person who drifted. Can take a few minutes.', confirmLabel: 'Fix all' });
    if (c.ok) refresh('POST', 'settings-fix', { all: true }, btn, 'Fixing…', 'Fix done');
  });
  q('.st-at').textContent = 'Reading the last check…';
  refresh('GET', 'settings').then((ok) => { if (!ok) q('.st-at').textContent = 'Could not read the last check.'; });
}
