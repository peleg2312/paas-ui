import { memo, useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Cpu, MessageCircle, Wrench } from 'lucide-react';

import { authenticatedFetch } from '@/shared/api';

import { useComposerMenuAnchor } from '@/modules/chat/hooks/useComposerMenuAnchor';
import { ComposerMenuHeading, ComposerMenuItem, ComposerMenuSurface } from '@/modules/chat/composer/ComposerMenuPrimitives';

/**
 * Tools on / Plain chat, a chip next to the model in the message box. Tools on (default): the brains this person has on,
 * their tools and notes. Off: a plain chat for simple questions, no tools, no library, ~35k fewer tokens and no MCP start-up.
 * The server reads `brain` from the message options (claude-runtime.provider: plain prompt, no tools, no MCP).
 * Remembered in the browser; a plain session can be switched back on at any message.
 */
const KEY = 'paas-brain';
const EVENT = 'paas-brain';

const read = (): boolean => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } };

/** The current setting, read at send time. */
export function brainOn(): boolean { return read(); }

export function setBrain(on: boolean): void {
  try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* storage may be blocked */ }
  window.dispatchEvent(new Event(EVENT));
}

const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  window.addEventListener('storage', cb);
  return () => { window.removeEventListener(EVENT, cb); window.removeEventListener('storage', cb); };
};

export function useBrain(): boolean { return useSyncExternalStore(subscribe, read, () => true); }

const ON = {
  icon: Wrench,
  label: 'Tools on',
  trigger: 'border-border/60 bg-muted/50 text-muted-foreground hover:bg-muted',
  title: 'Tools on: the tools, skills and rules of the brains you have on. Click to switch to a plain chat.',
};
const OFF = {
  icon: MessageCircle,
  label: 'Plain chat',
  trigger: 'border-amber-300/60 bg-amber-50 text-amber-700 hover:bg-amber-100 dark:border-amber-600/40 dark:bg-amber-900/15 dark:text-amber-300 dark:hover:bg-amber-900/25',
  title: 'Plain chat: no tools or library. Click to switch tools on.',
};

/**
 * Engine and model, under the tools pick: the VM's model profiles (paas-model, the Status tab's backend). Each profile is
 * an engine (Claude Code or omp) with a model; picking one applies to new chats. Hidden when the VM has no profiles.
 */
type Profile = { name: string; label?: string; engine?: string; model?: string };
type ModelInfo = { profiles: Profile[]; current?: { profile?: string | null; source?: string; name?: string | null; why?: string } };
const MODEL_RPC = '/api/plugins/paas-status/rpc/model';
const profileLabel = (p: Profile) => (p.label && p.label !== p.name ? p.label : `${p.engine === 'omp' ? 'omp' : 'Claude Code'} · ${p.model || p.name}`);
// paas-model current --json: { profile, source: mine | brain | default | none }
const curName = (m: ModelInfo) => m.current?.profile ?? m.current?.name ?? null;
const curWhy = (m: ModelInfo) => m.current?.source ?? m.current?.why ?? '';

function useModelProfiles(isOpen: boolean) {
  const [info, setInfo] = useState<ModelInfo | null>(null);
  useEffect(() => {
    if (!isOpen) return;
    let live = true;
    authenticatedFetch(MODEL_RPC).then((r) => (r.ok ? r.json() : null)).then((d) => {
      if (live) setInfo(d && Array.isArray(d.profiles) && d.profiles.length ? d : null);
    }).catch(() => { if (live) setInfo(null); });
    return () => { live = false; };
  }, [isOpen]);
  const use = useCallback(async (name: string | null) => {
    const r = await authenticatedFetch(`${MODEL_RPC}-use`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) });
    const d = r.ok ? await r.json().catch(() => null) : null;
    if (d && Array.isArray(d.profiles)) setInfo(d);
  }, []);
  return { info, use };
}

/**
 * Is the brain in step with git (the Brain tab's sync-status: the team brain's last sync, the VM brains' pulls)? Read
 * from the person's files only (no git call) when the chip appears and every 10 minutes; a warning shows as a dot on
 * the chip and a line in its menu, so nobody works on a stale brain without knowing.
 */
type SyncItem = { kind: string; name: string; title: string; level: 'ok' | 'warn' | 'bad'; text: string };
const SYNC_RPC = '/api/plugins/paas-brain/rpc/sync-status';

function useBrainSync(isOpen: boolean) {
  const [items, setItems] = useState<SyncItem[]>([]);
  useEffect(() => {
    let live = true;
    const load = () => authenticatedFetch(SYNC_RPC).then((r) => (r.ok ? r.json() : null)).then((d) => {
      if (live) setItems(d && Array.isArray(d.items) ? d.items : []);
    }).catch(() => { /* no Brain tab here: no warning */ });
    load();
    const t = window.setInterval(load, 10 * 60 * 1000);
    return () => { live = false; window.clearInterval(t); };
  }, [isOpen]);
  return items.filter((x) => x.level !== 'ok');
}

function ComposerBrainMenu() {
  const on = useBrain();
  const [isOpen, setIsOpen] = useState(false);
  const close = useCallback(() => setIsOpen(false), []);
  const { triggerRef, menuRef, anchor, updateAnchor } = useComposerMenuAnchor(isOpen, close, 22 * 16);
  const active = on ? ON : OFF;
  const Icon = active.icon;
  const heading = 'What should the next message use?';
  const { info: models, use: pickModel } = useModelProfiles(isOpen);
  const syncIssues = useBrainSync(isOpen);
  const syncBad = syncIssues.some((x) => x.level === 'bad');
  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => { updateAnchor(); setIsOpen((current) => !current); }}
        className={`flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-medium transition-colors ${active.trigger}`}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={`${active.label}: ${heading}${syncIssues.length ? ` (brain: ${syncIssues[0].text})` : ''}`}
        title={syncIssues.length ? `${active.title}\n\nBrain ${syncIssues[0].title}: ${syncIssues[0].text}` : active.title}
      >
        <span className="relative inline-flex">
          <Icon className="h-4 w-4 shrink-0" />
          {syncIssues.length > 0 && (
            <span
              aria-hidden="true"
              className={`absolute -right-1 -top-1 h-2 w-2 rounded-full ring-2 ring-background ${syncBad ? 'bg-red-500' : 'bg-amber-500'}`}
            />
          )}
        </span>
        <span className="hidden sm:inline">{active.label}</span>
      </button>
      {isOpen && anchor && createPortal(
        <ComposerMenuSurface anchor={anchor} menuRef={menuRef} ariaLabel={heading}>
          {syncIssues.length > 0 && (
            <div
              role="note"
              className={`mx-1 mb-1 flex gap-2 rounded-md px-2.5 py-2 text-xs leading-snug ${syncBad ? 'bg-red-50 text-red-800 dark:bg-red-900/20 dark:text-red-200' : 'bg-amber-50 text-amber-800 dark:bg-amber-900/20 dark:text-amber-200'}`}
            >
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                {syncIssues.map((x) => (
                  <span key={`${x.kind}-${x.name}`} className="block"><b className="font-semibold">{x.title}</b>: {x.text}</span>
                ))}
                <span className="block opacity-80">Open the Brain tab to sync.</span>
              </span>
            </div>
          )}
          <ComposerMenuHeading>{heading}</ComposerMenuHeading>
          <ComposerMenuItem
            icon={<Wrench className="h-4 w-4" />}
            label="Tools on"
            description="The brains you have on: their skills, agents, tools and the docs library. Slower to start, answers from your systems."
            isSelected={on}
            onSelect={() => { setBrain(true); setIsOpen(false); }}
          />
          <ComposerMenuItem
            icon={<MessageCircle className="h-4 w-4" />}
            label="Plain chat"
            description="No tools, no library: quick answers to general questions. Questions about your own systems get a note to switch tools on."
            isSelected={!on}
            onSelect={() => { setBrain(false); setIsOpen(false); }}
            className="text-amber-700 dark:text-amber-300"
          />
          {models && (
            <>
              <ComposerMenuHeading>Engine · model (new chats)</ComposerMenuHeading>
              {models.profiles.map((p) => (
                <ComposerMenuItem
                  key={p.name}
                  icon={<Cpu className="h-4 w-4" />}
                  label={profileLabel(p)}
                  description={curName(models) === p.name && curWhy(models) !== 'mine' ? (curWhy(models) === 'brain' ? 'Set by your brain' : 'The default on this VM') : undefined}
                  isSelected={curName(models) === p.name}
                  onSelect={() => { void pickModel(p.name); }}
                />
              ))}
            </>
          )}
        </ComposerMenuSurface>,
        document.body,
      )}
    </>
  );
}

export default memo(ComposerBrainMenu);
