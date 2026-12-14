import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Copy, Check, Users } from 'lucide-react';

import { useComposerMenuAnchor } from '@/modules/chat/hooks/useComposerMenuAnchor';
import { ComposerMenuHeading, ComposerMenuSeparator, ComposerMenuSurface } from '@/modules/chat/composer/ComposerMenuPrimitives';

/**
 * "Share live", a chip next to the Brain chip: the owner shares this chat, while it runs, with colleagues signed in to
 * the same VM (docs/LIVE-SHARE.md). Each person watches, or watches and sends. The gate's owner API does the work:
 * GET /paas-gate/live-people, GET /paas-gate/live?session=, POST /paas-gate/live, POST /paas-gate/live/<id>/revoke.
 * No gate (dev, 404/401 on live-people): nothing is drawn and nothing is polled.
 */
type Role = 'watch' | 'send';
type Choice = 'off' | Role;
type Online = { name: string; role: Role; since?: number };
type Share = {
  id: string;
  owner: string;
  sessionId: string;
  title?: string;
  people: Record<string, Role>;
  created: number;
  expires: number;
  url: string;
  online: Online[];
};

const HOURS = [1, 8, 24] as const;
const CHOICES: { value: Choice; label: string }[] = [
  { value: 'off', label: 'Off' },
  { value: 'watch', label: 'Watch' },
  { value: 'send', label: 'Watch and send' },
];
const SEND_WARNING = "Their messages run as you, with your files, keys and this chat's permission mode.";

async function gate<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(`/paas-gate/${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    credentials: 'same-origin',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) {
    let msg = `${res.status}`;
    try { msg = ((await res.json()) as { error?: string }).error || msg; } catch { /* not JSON */ }
    throw Object.assign(new Error(msg), { status: res.status });
  }
  return res.json() as Promise<T>;
}

const absoluteUrl = (url: string) => { try { return new URL(url, window.location.origin).href; } catch { return url; } };

function until(expires: number): string {
  const mins = Math.max(0, Math.round((expires * 1000 - Date.now()) / 60000));
  return mins >= 60 ? `${Math.floor(mins / 60)} h ${mins % 60} min left` : `${mins} min left`;
}

type Person = { name: string; team: boolean };
const NAME_RE = /^[a-z0-9_][a-z0-9_.-]{0,63}$/;

function PaasLiveShare({ sessionId, title }: { sessionId: string | null; title?: string }) {
  const [present, setPresent] = useState<boolean | null>(null);
  const [people, setPeople] = useState<Person[]>([]);
  const [query, setQuery] = useState('');
  const [share, setShare] = useState<Share | null>(null);
  const [choices, setChoices] = useState<Record<string, Choice>>({});
  const [hours, setHours] = useState<number>(8);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const close = useCallback(() => setIsOpen(false), []);
  const { triggerRef, menuRef, anchor, updateAnchor } = useComposerMenuAnchor(isOpen, close, 24 * 16);
  const linkRef = useRef<HTMLInputElement | null>(null);

  // Is the gate there? Asked once per mount; 404/401 (or no answer) = dev / no gate: render nothing, never poll.
  const loadPeople = useCallback(async (first: boolean) => {
    try {
      const { people: list } = await gate<{ people: Array<Person | string> }>('live-people');
      setPeople(Array.isArray(list) ? list.map((p) => (typeof p === 'string' ? { name: p, team: false } : p)) : []);
      setPresent(true);
    } catch {
      if (first) setPresent(false); // a later hiccup keeps the chip
    }
  }, []);
  useEffect(() => { void loadPeople(true); }, [loadPeople]);

  const refresh = useCallback(async () => {
    if (!sessionId) return;
    try {
      const { shares } = await gate<{ shares: Share[] }>(`live?session=${encodeURIComponent(sessionId)}`);
      const live = (shares || []).find((s) => s.sessionId === sessionId) ?? null;
      setShare(live);
    } catch (e) {
      if ((e as { status?: number }).status === 401 || (e as { status?: number }).status === 404) setPresent(false);
    }
  }, [sessionId]);

  // Mounted per chat (keyed by its session id in ChatComposer): look for this chat's share once the gate answered.
  useEffect(() => {
    if (present && sessionId) void refresh();
  }, [present, sessionId, refresh]);

  // Poll: 5 s with the menu open, 20 s closed while this chat has a share, never without the gate.
  useEffect(() => {
    if (!present || !sessionId || (!isOpen && !share)) return undefined;
    const timer = window.setInterval(() => { void refresh(); }, isOpen ? 5000 : 20000);
    return () => window.clearInterval(timer);
  }, [present, sessionId, isOpen, share, refresh]);

  const open = () => {
    updateAnchor();
    if (!isOpen) {
      setError('');
      setChoices(Object.fromEntries(Object.entries(share?.people ?? {})));
      void loadPeople(false);
      void refresh();
    }
    setIsOpen((current) => !current);
  };

  const submit = async () => {
    if (!sessionId) return;
    const picked = Object.fromEntries(Object.entries(choices).filter(([, c]) => c !== 'off')) as Record<string, Role>;
    if (Object.keys(picked).length === 0) { setError('Pick at least one person.'); return; }
    setBusy(true); setError('');
    try {
      await gate('live', { sessionId, title: title || undefined, people: picked, hours });
      await refresh();
    } catch (e) {
      setError(`Could not share: ${(e as Error).message}`);
    } finally { setBusy(false); }
  };

  const revoke = async (name?: string) => {
    if (!share) return;
    setBusy(true); setError('');
    try {
      await gate(`live/${encodeURIComponent(share.id)}/revoke`, name ? { name } : {});
      if (name) setChoices((c) => ({ ...c, [name]: 'off' }));
      else setChoices({});
      await refresh();
    } catch (e) {
      setError(`Could not revoke: ${(e as Error).message}`);
    } finally { setBusy(false); }
  };

  const copy = async () => {
    if (!share) return;
    const url = absoluteUrl(share.url);
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      linkRef.current?.select();
      try { document.execCommand('copy'); } catch { /* selected: the person can copy it */ }
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  if (!present || !sessionId) return null;

  const online = share?.online ?? [];
  const watching = online.length;
  const label = watching > 0 ? `${watching} watching` : 'Share';
  const heading = share ? 'Shared live' : 'Share this chat live';
  // Only the people already chosen are listed: a VM can have hundreds of AD users. Typing suggests matches among
  // those who have signed in here (teammates first, as the gate sorts them); a name nobody signed in with can be typed.
  const q = query.trim().toLowerCase();
  const chosen = Array.from(new Set([...Object.keys(share?.people ?? {}), ...Object.keys(choices).filter((n) => choices[n] !== 'off')]));
  const team = people.filter((p) => p.team).map((p) => p.name);
  const known = people.map((p) => p.name);
  const matches = q ? known.filter((n) => n.includes(q) && !chosen.includes(n)).slice(0, 8) : [];
  const suggestions = [...matches, ...(q && !matches.length && NAME_RE.test(q) && !known.includes(q) && !chosen.includes(q) ? [q] : [])];
  const names = [...chosen, ...suggestions];
  const all = known;
  const anySend = Object.values(choices).includes('send');
  const changed = names.some((n) => (choices[n] ?? 'off') !== (share?.people[n] ?? 'off'));

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={open}
        className={`flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-medium transition-colors ${
          share
            ? 'border-emerald-300/60 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-600/40 dark:bg-emerald-900/15 dark:text-emerald-300 dark:hover:bg-emerald-900/25'
            : 'border-border/60 bg-muted/50 text-muted-foreground hover:bg-muted'
        }`}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={`${label}: ${heading}`}
        title={share ? `Shared live with ${Object.keys(share.people).join(', ') || 'nobody'}` : 'Share this chat live with colleagues'}
      >
        <span className="relative">
          <Users className="h-4 w-4 shrink-0" />
          {watching > 0 && <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-background" />}
        </span>
        <span className="hidden sm:inline">{label}</span>
      </button>
      {isOpen && anchor && createPortal(
        <ComposerMenuSurface anchor={anchor} menuRef={menuRef} ariaLabel={heading}>
          <ComposerMenuHeading>{heading}</ComposerMenuHeading>
          <div className="px-2.5 pb-1">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find a colleague by sign-in name"
              aria-label="Find a colleague"
              className="w-full rounded-md border border-border/60 bg-background px-2 py-1 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary/40"
            />
          </div>
          {names.length === 0 ? (
            <p className="px-2.5 py-1.5 text-xs text-muted-foreground">
              {q ? 'No one by that name. Type their full sign-in name to add them.'
                : 'Not shared yet. Type a colleague\u2019s sign-in name above, then pick Watch or Watch and send.'}
            </p>
          ) : (
            <div className="space-y-1 px-2.5 py-1">
              {names.map((name) => {
                const choice = choices[name] ?? 'off';
                const isOnline = online.some((o) => o.name === name);
                return (
                  <div key={name} className="flex items-center gap-2 text-sm">
                    <span className="flex min-w-0 flex-1 items-center gap-1.5 truncate">
                      {isOnline && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" title="Online now" />}
                      <span className="truncate">{name}</span>
                      {team.includes(name) && <span className="shrink-0 text-[10px] text-muted-foreground">team</span>}
                      {!all.includes(name) && <span className="shrink-0 text-[10px] text-muted-foreground">not signed in yet</span>}
                    </span>
                    <div className="flex shrink-0 overflow-hidden rounded-md border border-border/60 text-[11px]" role="radiogroup" aria-label={`Access for ${name}`}>
                      {CHOICES.map((c) => (
                        <button
                          key={c.value}
                          type="button"
                          role="radio"
                          aria-checked={choice === c.value}
                          onClick={() => { setChoices((prev) => ({ ...prev, [name]: c.value })); if (c.value !== 'off' && suggestions.includes(name)) setQuery(''); }}
                          className={`px-1.5 py-0.5 transition-colors ${
                            choice === c.value
                              ? c.value === 'send' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300' : 'bg-accent text-foreground'
                              : 'text-muted-foreground hover:bg-muted'
                          }`}
                        >
                          {c.label}
                        </button>
                      ))}
                    </div>
                    {share?.people[name] && (
                      <button type="button" disabled={busy} onClick={() => { void revoke(name); }}
                        className="shrink-0 text-[11px] text-destructive hover:underline disabled:opacity-50">
                        Revoke
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          {anySend && (
            <p className="mx-2.5 my-1 rounded-md border border-red-200 bg-red-50 px-2 py-1 text-xs text-red-700 dark:border-red-800/50 dark:bg-red-900/20 dark:text-red-300">
              {SEND_WARNING}
            </p>
          )}
          <div className="flex items-center gap-2 px-2.5 py-1.5">
            <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
              Expires in
              <select
                value={hours}
                onChange={(e) => setHours(Number(e.target.value))}
                className="rounded-md border border-border/60 bg-background py-0.5 pl-1.5 pr-6 text-xs text-foreground"
              >
                {HOURS.map((h) => <option key={h} value={h}>{h} h</option>)}
              </select>
            </label>
            <button
              type="button"
              disabled={busy || names.length === 0 || (Boolean(share) && !changed)}
              onClick={() => { void submit(); }}
              className="ml-auto rounded-md bg-primary px-3 py-1 text-xs font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
            >
              {share ? 'Update' : 'Share'}
            </button>
          </div>
          {error && <p className="px-2.5 pb-1 text-xs text-destructive">{error}</p>}
          {share && (
            <>
              <ComposerMenuSeparator />
              <div className="flex items-center gap-1.5 px-2.5 py-1">
                <input
                  ref={linkRef}
                  readOnly
                  value={absoluteUrl(share.url)}
                  onFocus={(e) => e.currentTarget.select()}
                  className="min-w-0 flex-1 rounded-md border border-border/60 bg-muted/40 px-1.5 py-0.5 text-xs text-foreground"
                  aria-label="Link to the live chat"
                />
                <button type="button" onClick={() => { void copy(); }}
                  className="flex shrink-0 items-center gap-1 rounded-md border border-border/60 px-2 py-0.5 text-xs hover:bg-muted">
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <p className="px-2.5 py-1 text-xs text-muted-foreground">
                {watching > 0
                  ? `Online now: ${online.map((o) => `${o.name}${o.role === 'send' ? ' (can send)' : ''}`).join(', ')}`
                  : 'Nobody is watching right now.'}
                {' · '}{until(share.expires)}
              </p>
              <div className="px-2.5 pb-1.5 pt-0.5">
                <button type="button" disabled={busy} onClick={() => { void revoke(); }}
                  className="rounded-md border border-destructive/40 px-2 py-0.5 text-xs font-medium text-destructive hover:bg-destructive/10 disabled:opacity-50">
                  Stop sharing
                </button>
              </div>
            </>
          )}
        </ComposerMenuSurface>,
        document.body,
      )}
    </>
  );
}

export default memo(PaasLiveShare);
