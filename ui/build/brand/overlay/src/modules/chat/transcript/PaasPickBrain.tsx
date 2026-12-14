import { useEffect, useState } from 'react';

import { authenticatedFetch } from '@/shared/api';

/**
 * "Pick your brain", under the example prompts of an empty chat, for a person with no brain in use (none on that is not
 * a required one: the same test the Brain tab uses for its first run). Opens the Brain tab on its Brains section: the
 * tab reads sessionStorage 'paas-brain-tab' when it mounts, and the host switches tabs on the 'paas-open-tab' event
 * (brand.py, useProjectsState). Draws nothing while asking, or when the question fails.
 */
const BRAINS_RPC = '/api/plugins/paas-brain/rpc/brains-list';
type BrainRow = { on?: boolean; required?: boolean };

const askNoBrain = (): Promise<boolean> => authenticatedFetch(BRAINS_RPC)
  .then((r) => (r.ok ? r.json() : null))
  .then((d) => !!(d && d.ok && Array.isArray(d.brains) && !d.brains.some((b: BrainRow) => b.on && !b.required)))
  .catch(() => false);

export function openBrainsSection(): void {
  try { sessionStorage.setItem('paas-brain-tab', 'brains'); } catch { /* storage blocked */ }
  window.dispatchEvent(new CustomEvent('paas-open-tab', { detail: 'plugin:paas-brain' }));
}

export default function PaasPickBrain() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    let live = true;
    void askNoBrain().then((none) => { if (live) setShow(none); });
    return () => { live = false; };
  }, []);
  if (!show) return null;
  return (
    <div className="basis-full pt-1 text-center">
      <button
        type="button"
        onClick={openBrainsSection}
        className="text-xs text-muted-foreground underline-offset-4 transition-colors hover:text-primary hover:underline focus-visible:text-primary focus-visible:underline focus-visible:outline-none"
      >
        Pick your brain
      </button>
    </div>
  );
}
