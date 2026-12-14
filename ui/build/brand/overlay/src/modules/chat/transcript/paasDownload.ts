import { authenticatedFetch } from '@/shared/api';

/** Files Claude hands over (reports, spreadsheets, charts, archives, code): their chat links get a Download chip. */
export const PAAS_DOWNLOADABLE = /\.(xlsx|xlsm|xls|ods|odt|odp|csv|tsv|parquet|pdf|png|jpe?g|gif|svg|webp|bmp|tiff?|html?|zip|gz|tgz|bz2|xz|7z|rar|tar|jar|whl|docx?|pptx?|rtf|json|ndjson|jsonl|xml|ya?ml|toml|txt|log|md|sql|conf|cfg|ini|sh|py|ipynb|ps1|js|ts|tsx|jsx|java|go|rs|c|cpp|h|mp4|mov|webm|mp3|wav)$/i;

/**
 * Saving a file named in the chat: GET /api/paas/download/prepare finds it (any place the account can read; a
 * relative path under the chat's project, then its working folder) and gives a short-lived link; a hidden <a> then
 * hands that link to the browser, which streams it straight to disk (a 3 GB file never passes through page memory).
 * A folder comes as a zip. What happens shows in a small toast (bottom right): preparing, started, or what went
 * wrong in plain words, with Try again / Copy path.
 */

type Tone = 'busy' | 'ok' | 'bad';
type Action = { label: string; run: () => void };
type ToastSpec = { tone: Tone; title: string; detail?: string; path?: string; actions?: Action[] };
type Prepared = { url: string; name: string; kind: 'file' | 'dir'; size: number; path: string };
type Problem = { code?: string; message?: string; error?: string; path?: string };

const SVG = 'http://www.w3.org/2000/svg';
const ICONS: Record<Tone | 'close', string> = {
  busy: '',
  ok: 'M20 6 9 17l-5-5',
  bad: 'M12 8v5M12 16.5v.5M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
  close: 'M18 6 6 18M6 6l12 12',
};

function icon(kind: Tone | 'close'): Element {
  if (kind === 'busy') {
    const s = document.createElement('span');
    s.className = 'paas-spinner';
    return s;
  }
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(SVG, 'path');
  p.setAttribute('d', ICONS[kind]);
  svg.appendChild(p);
  return svg;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

function region(): HTMLElement {
  let r = document.getElementById('paas-dl-toasts');
  if (!r) {
    r = el('section', 'paas-dl-toasts');
    r.id = 'paas-dl-toasts';
    r.setAttribute('aria-label', 'Downloads');
    r.setAttribute('aria-live', 'polite');
    document.body.appendChild(r);
  }
  return r;
}

const MAX_TOASTS = 3;
const LIFETIME: Record<Tone, number> = { busy: 0, ok: 5000, bad: 15000 };

/** One toast: update() changes it in place (read out by screen readers), close() removes it. Esc closes it. */
function toast(spec: ToastSpec, returnFocus?: HTMLElement | null) {
  const box = el('div', 'paas-toast');
  const iconBox = el('span', 'paas-toast-icon');
  const body = el('div', 'paas-toast-body');
  const close = el('button', 'paas-toast-close');
  close.type = 'button';
  close.setAttribute('aria-label', 'Dismiss');
  close.appendChild(icon('close'));
  box.append(iconBox, body, close);
  let timer = 0;
  let paused = false;
  let remaining = 0;
  let started = 0;
  const done = () => {
    window.clearTimeout(timer);
    const hadFocus = box.contains(document.activeElement);
    box.classList.add('leaving');
    window.setTimeout(() => box.remove(), 160);
    if (hadFocus && returnFocus?.isConnected) returnFocus.focus();
  };
  const arm = (ms: number) => {
    window.clearTimeout(timer);
    remaining = ms;
    if (!ms || paused) return;
    started = Date.now();
    timer = window.setTimeout(done, ms);
  };
  const pause = () => { if (paused) return; paused = true; window.clearTimeout(timer); if (remaining) remaining = Math.max(1500, remaining - (Date.now() - started)); };
  const resume = () => { if (!paused) return; paused = false; if (!box.matches(':hover') && !box.contains(document.activeElement)) arm(remaining); else paused = true; };
  box.addEventListener('mouseenter', pause);
  box.addEventListener('mouseleave', resume);
  box.addEventListener('focusin', pause);
  box.addEventListener('focusout', () => window.setTimeout(resume, 0));
  box.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); done(); } });
  close.addEventListener('click', done);

  const render = (s: ToastSpec) => {
    box.dataset.tone = s.tone;
    // errors are announced at once; progress and success politely (the region is aria-live)
    if (s.tone === 'bad') box.setAttribute('role', 'alert'); else box.removeAttribute('role');
    box.setAttribute('aria-busy', String(s.tone === 'busy'));
    iconBox.replaceChildren(icon(s.tone));
    const parts: Node[] = [el('p', 'paas-toast-title', s.title)];
    if (s.detail) parts.push(el('p', 'paas-toast-detail', s.detail));
    if (s.path) { const p = el('p', 'paas-toast-path', s.path); p.title = s.path; parts.push(p); }
    if (s.actions?.length) {
      const row = el('div', 'paas-toast-actions');
      for (const a of s.actions) {
        const b = el('button', 'paas-toast-btn', a.label);
        b.type = 'button';
        b.addEventListener('click', () => a.run());
        row.appendChild(b);
      }
      parts.push(row);
    }
    body.replaceChildren(...parts);
    paused = box.matches(':hover') || box.contains(document.activeElement);
    arm(LIFETIME[s.tone]);
  };
  render(spec);
  const r = region();
  r.appendChild(box);
  while (r.children.length > MAX_TOASTS) r.firstElementChild?.remove();
  return { update: render, close: done, element: box };
}

const formatSize = (n: number) =>
  n < 1024 ? `${n} B` : n < 1048576 ? `${Math.round(n / 1024)} KB` : n < 1073741824 ? `${(n / 1048576).toFixed(1)} MB` : `${(n / 1073741824).toFixed(2)} GB`;

/** The name a reference shows (no folders, no line suffix, %-decoded). */
export function shownName(reference: string): string {
  const ref = reference.trim().replace(/^[`'"<]+|[`'">]+$/g, '').replace(/(?::\d+(?:[:-]\d+)?|#L\d+(?:-L?\d+)?)$/, '').replace(/\/+$/, '');
  let name = ref.split('/').pop() || ref || 'file';
  try { name = decodeURIComponent(name); } catch { /* not encoded */ }
  return name;
}

function copyPath(text: string, t: { update: (s: ToastSpec) => void }, spec: ToastSpec): void {
  const ok = () => t.update({ ...spec, detail: 'Path copied. Paste it to Claude to ask about the file.', actions: spec.actions?.filter((a) => a.label !== 'Copy path') });
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(ok, () => { /* clipboard blocked: leave the toast */ });
}

function problemToast(status: number, p: Problem, name: string, retry: () => void): ToastSpec {
  const path = p.path;
  const again: Action = { label: 'Try again', run: retry };
  switch (p.code) {
    case 'missing':
      return { tone: 'bad', title: `${name} was not found`, detail: 'It may have been moved, renamed or deleted. Ask Claude to make it again.', path, actions: [again] };
    case 'unreadable':
      return { tone: 'bad', title: `No permission to read ${name}`, detail: 'Your account cannot open this file. Ask its owner to share it, or ask Claude to copy it into your folder.', path, actions: [again] };
    case 'blocked':
      return { tone: 'bad', title: `${name} stays on the server`, detail: "It holds this server's sign-in secrets, so it is never downloaded.", path };
    case 'special':
      return { tone: 'bad', title: `${name} is not a file`, detail: 'It is a device, pipe or socket: there is nothing to save.', path };
    case 'invalid':
      return { tone: 'bad', title: 'No file named', detail: 'This link does not point at a file.' };
    default:
      if (status === 401) return { tone: 'bad', title: 'You are signed out', detail: 'Sign in again, then try the download once more.', actions: [again] };
      return { tone: 'bad', title: `Could not download ${name}`, detail: p.message || p.error || `The server answered ${status || 'nothing'}. Try again in a moment.`, path, actions: [again] };
  }
}

/** Hands the prepared link to the browser's own download (no fetch into memory). */
function saveLink(url: string, name: string): void {
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.rel = 'noopener';
  a.hidden = true;
  document.body.appendChild(a);
  a.click();
  window.setTimeout(() => a.remove(), 0);
}

const busy = new WeakSet<HTMLElement>();
function setBusy(button: HTMLElement | undefined, on: boolean): void {
  if (!button) return;
  if (on) { busy.add(button); button.setAttribute('aria-busy', 'true'); button.setAttribute('aria-disabled', 'true'); button.classList.add('is-busy'); }
  else { busy.delete(button); button.removeAttribute('aria-busy'); button.removeAttribute('aria-disabled'); button.classList.remove('is-busy'); }
}

/**
 * Saves a file or folder named in the chat (or in the file tree, the editor, the Reports tab) to this computer.
 * `projectId` / `sessionId` say where a relative path starts. The chip (`button`) shows a spinner while the file is
 * found; the toast says what happened. Resolves true when the browser was handed the file.
 */
export async function downloadChatFile(reference: string, projectId: string | null, button?: HTMLElement | null, sessionId?: string | null): Promise<boolean> {
  const trigger = button ?? undefined;
  if (trigger && busy.has(trigger)) return false;
  const ref = reference.trim();
  const name = shownName(ref);
  const retry = () => { t?.close(); void downloadChatFile(reference, projectId, trigger, sessionId); };
  let t: ReturnType<typeof toast> | null = null;
  setBusy(trigger, true);
  // a quick answer skips the "preparing" step (no flicker); a slow one (big folder, slow disk) shows it
  const slow = window.setTimeout(() => { t = toast({ tone: 'busy', title: `Preparing ${name}…`, detail: 'Finding the file on the server.' }, trigger); }, 350);
  const show = (s: ToastSpec) => { window.clearTimeout(slow); if (t) t.update(s); else t = toast(s, trigger); return t; };
  try {
    const qs = new URLSearchParams({ path: ref });
    if (projectId) qs.set('project', projectId);
    if (sessionId) qs.set('session', sessionId);
    const r = await authenticatedFetch(`/api/paas/download/prepare?${qs}`);
    let body: Prepared & Problem = {} as Prepared & Problem;
    try { body = await r.json(); } catch { /* not JSON: an old server or a proxy page */ }
    if (!r.ok || !body.url) {
      const spec = problemToast(r.status, body, name, retry);
      const shown = show(spec);
      if (spec.path) shown.update({ ...spec, actions: [...(spec.actions || []), { label: 'Copy path', run: () => copyPath(spec.path as string, shown, spec) }] });
      return false;
    }
    saveLink(body.url, body.name);
    show(body.kind === 'dir'
      ? { tone: 'ok', title: `Downloading ${body.name}`, detail: 'The folder is zipped as it downloads; a big one takes a while. Your browser shows the progress.' }
      : { tone: 'ok', title: `Downloading ${body.name}`, detail: `${formatSize(body.size)} · your browser shows the progress.` });
    return true;
  } catch {
    show({ tone: 'bad', title: `Could not download ${name}`, detail: 'The server could not be reached. Check the connection and try again.', actions: [{ label: 'Try again', run: retry }] });
    return false;
  } finally {
    setBusy(trigger, false);
  }
}
