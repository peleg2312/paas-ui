import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Copy, Check, Radio, Search, ShieldAlert, Users, X } from 'lucide-react';

import { useComposerMenuAnchor } from '@/modules/chat/hooks/useComposerMenuAnchor';
import { ComposerMenuSurface } from '@/modules/chat/composer/ComposerMenuPrimitives';

/**
 * "Share live", a chip next to the Tools on chip: the owner shares this chat, while it runs, with colleagues signed in to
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
  expires: number | null;
  url: string;
  online: Online[];
};

const ROLES: { value: Role; label: string }[] = [
  { value: 'watch', label: 'Watch' },
  { value: 'send', label: 'Watch & send' },
];
const AVATAR_COLORS = ['bg-sky-500', 'bg-violet-500', 'bg-amber-500', 'bg-rose-500', 'bg-teal-500', 'bg-indigo-500', 'bg-lime-600', 'bg-fuchsia-500'];

function Avatar({ name, online = false }: { name: string; online?: boolean }) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return (
    <span className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold uppercase text-white ${AVATAR_COLORS[h % AVATAR_COLORS.length]}`}>
      {name.slice(0, 1)}
      {online && <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-card" title="Watching now" />}
    </span>
  );
}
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


type Person = { name: string; team: boolean };
const NAME_RE = /^[a-z0-9_][a-z0-9_.-]{0,63}$/;

function PaasLiveShare({ sessionId, title }: { sessionId: string | null; title?: string }) {
  const [present, setPresent] = useState<boolean | null>(null);
  const [people, setPeople] = useState<Person[]>([]);
  const [query, setQuery] = useState('');
  const [share, setShare] = useState<Share | null>(null);
  const [choices, setChoices] = useState<Record<string, Choice>>({});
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
      await gate('live', { sessionId, title: title || undefined, people: picked });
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
  const chosenOn = chosen.filter((n) => (choices[n] ?? 'off') !== 'off').length;
  const pick = (name: string, role: Role) => { setChoices((prev) => ({ ...prev, [name]: role })); setQuery(''); };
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
          <div className="w-[23rem] max-w-full space-y-3 p-2">
            {/* header */}
            <div className="flex items-start gap-3">
              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] ${share ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-primary/10 text-primary'}`}>
                <Radio className="h-[18px] w-[18px]" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-foreground">{heading}</p>
                  {watching > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />Live
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {share
                    ? `${Object.keys(share.people).length} ${Object.keys(share.people).length === 1 ? 'person has' : 'people have'} access · ${watching > 0 ? `${watching} watching now` : 'nobody watching now'}`
                    : 'Colleagues follow this chat as it runs, and can type into it if you let them.'}
                </p>
              </div>
            </div>

            {/* search */}
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Add a colleague by sign-in name"
                aria-label="Find a colleague"
                className="h-9 w-full rounded-[10px] border border-border bg-muted/40 pl-8 pr-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary/50 focus:bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            {/* suggestions while typing */}
            {q && (
              <div className="overflow-hidden rounded-[10px] border border-border bg-card shadow-sm">
                {suggestions.length === 0 ? (
                  <p className="px-3 py-2.5 text-xs text-muted-foreground">No one by that name. Type their full sign-in name to add them.</p>
                ) : suggestions.map((name) => (
                  <div key={name} className="flex items-center gap-2.5 border-b border-border/60 px-2.5 py-2 last:border-b-0 hover:bg-muted/40">
                    <Avatar name={name} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-foreground">{name}</p>
                      <p className="text-[11px] text-muted-foreground">{team.includes(name) ? 'Your team' : known.includes(name) ? 'Signed in here before' : 'Not signed in here yet'}</p>
                    </div>
                    <button type="button" onClick={() => pick(name, 'watch')}
                      className="rounded-lg border border-border px-2 py-1 text-xs font-medium text-foreground hover:bg-muted">Watch</button>
                    <button type="button" onClick={() => pick(name, 'send')}
                      className="rounded-lg border border-red-300/60 px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-500/40 dark:text-red-300 dark:hover:bg-red-500/10">+ Send</button>
                  </div>
                ))}
              </div>
            )}

            {/* people with access (or about to get it) */}
            {chosen.length > 0 ? (
              <div>
                <p className="mb-1.5 px-0.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">People with access</p>
                <div className="overflow-hidden rounded-[10px] border border-border bg-card shadow-sm">
                  {chosen.map((name) => {
                    const choice = choices[name] ?? share?.people[name] ?? 'off';
                    const isOnline = online.some((o) => o.name === name);
                    const saved = share?.people[name];
                    return (
                      <div key={name} className={`flex items-center gap-2.5 border-b border-border/60 px-2.5 py-2 last:border-b-0 ${choice === 'off' ? 'opacity-50' : ''}`}>
                        <Avatar name={name} online={isOnline} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm text-foreground">{name}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {choice === 'off' ? 'Will lose access' : isOnline ? 'Watching now' : !saved ? 'Not shared yet' : team.includes(name) ? 'Your team' : 'Has the link'}
                          </p>
                        </div>
                        <div className="flex shrink-0 rounded-lg bg-muted p-0.5 text-[11px] font-medium" role="radiogroup" aria-label={`Access for ${name}`}>
                          {ROLES.map((r) => (
                            <button key={r.value} type="button" role="radio" aria-checked={choice === r.value}
                              onClick={() => setChoices((prev) => ({ ...prev, [name]: r.value }))}
                              className={`rounded-md px-2 py-1 transition-colors ${choice === r.value
                                ? r.value === 'send' ? 'bg-background text-red-700 shadow-sm dark:text-red-300' : 'bg-background text-foreground shadow-sm'
                                : 'text-muted-foreground hover:text-foreground'}`}>
                              {r.label}
                            </button>
                          ))}
                        </div>
                        <button type="button" disabled={busy} title={saved ? `Remove ${name} now` : `Don't add ${name}`} aria-label={saved ? `Revoke ${name}` : `Remove ${name}`}
                          onClick={() => { if (saved) void revoke(name); else setChoices((prev) => ({ ...prev, [name]: 'off' })); }}
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:hover:bg-red-500/10 dark:hover:text-red-400">
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : !q && (
              <div className="flex flex-col items-center rounded-[10px] border border-dashed border-border px-4 py-5 text-center">
                <Users className="mb-1.5 h-5 w-5 text-muted-foreground" />
                <p className="text-xs text-muted-foreground">Not shared with anyone yet. Search for a colleague above.</p>
              </div>
            )}

            {anySend && (
              <div className="flex gap-2 rounded-[10px] border border-red-200 bg-red-50 px-2.5 py-2 text-xs text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200">
                <ShieldAlert className="mt-px h-4 w-4 shrink-0" />
                <span><span className="font-semibold">Send access runs as you.</span> {SEND_WARNING}</span>
              </div>
            )}

            {(changed || !share) && chosen.length > 0 && (
              <button type="button" disabled={busy || !changed} onClick={() => { void submit(); }}
                className="flex h-9 w-full items-center justify-center gap-2 rounded-[10px] bg-primary text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 disabled:opacity-50">
                <Radio className="h-4 w-4" />
                {share ? 'Save changes' : `Share live with ${chosenOn} ${chosenOn === 1 ? 'person' : 'people'}`}
              </button>
            )}
            {error && <p className="text-xs text-destructive">{error}</p>}

            {share && (
              <div className="space-y-2 rounded-[10px] border border-border bg-muted/30 p-2.5">
                <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Link for the people above</p>
                <div className="flex items-center gap-1.5">
                  <input ref={linkRef} readOnly value={absoluteUrl(share.url)} onFocus={(e) => e.currentTarget.select()} aria-label="Link to the live chat"
                    className="h-8 min-w-0 flex-1 rounded-lg border border-border bg-background px-2 font-mono text-[11px] text-foreground" />
                  <button type="button" onClick={() => { void copy(); }}
                    className={`flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors ${copied ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-primary/10 text-primary hover:bg-primary/15'}`}>
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <div className="flex items-center justify-between pt-0.5">
                  <p className="text-[11px] text-muted-foreground">Only the people above can open it. It lasts until you stop sharing.</p>
                  <button type="button" disabled={busy} onClick={() => { void revoke(); }}
                    className="ml-2 shrink-0 rounded-lg px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-500/10">
                    Stop sharing
                  </button>
                </div>
              </div>
            )}
          </div>
        </ComposerMenuSurface>,
        document.body,
      )}
    </>
  );
}

export default memo(PaasLiveShare);
