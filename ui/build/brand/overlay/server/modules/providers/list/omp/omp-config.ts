import fsSync from 'node:fs';
import path from 'node:path';

import { getOmpAgentDir } from '@/modules/providers/list/omp/omp-paths.js';
import type { AnyRecord } from '@/shared/types.js';
import { readObjectRecord, readOptionalString } from '@/shared/utils.js';

/**
 * The person's omp config as the UI needs it: the models of ~/.omp/agent/models.yml and the default model of
 * config.yml. Read straight from the files (small, read in well under a millisecond), so the model menu and the
 * context meter do not depend on running omp.
 */

/** A file of omp's agent dir as JSON (paas writes models.yml and config.yml as JSON with whole-line # comments). */
export function readAgentJson(name: string): AnyRecord | null {
  try {
    const text = fsSync.readFileSync(path.join(getOmpAgentDir(), name), 'utf8');
    return readObjectRecord(JSON.parse(text.split('\n').filter((line) => !line.trimStart().startsWith('#')).join('\n')));
  } catch {
    return null;
  }
}

export type ConfiguredModel = { selector: string; model: AnyRecord };

/** The models of ~/.omp/agent/models.yml, as provider/id with their entries. */
export function readConfiguredModels(models: AnyRecord | null): ConfiguredModel[] {
  const out: ConfiguredModel[] = [];
  const providers = readObjectRecord(models?.providers) ?? {};
  for (const [providerName, rawProvider] of Object.entries(providers)) {
    const list = readObjectRecord(rawProvider)?.models;
    for (const raw of Array.isArray(list) ? list : []) {
      const model = readObjectRecord(raw);
      const id = readOptionalString(model?.id);
      if (model && id) {
        out.push({ selector: `${providerName}/${id}`, model });
      }
    }
  }
  return out;
}

/** The context window of `selector` (provider/id; the default model when absent), from models.yml; 0 when unknown. */
export function readOmpContextWindow(selector?: string | null): number {
  const configured = readConfiguredModels(readAgentJson('models.yml'));
  const wanted = selector && selector !== 'default'
    ? selector
    : readOptionalString(readObjectRecord(readAgentJson('config.yml')?.modelRoles)?.default);
  const entry = configured.find((candidate) => candidate.selector === wanted)
    ?? configured.find((candidate) => wanted && candidate.selector.endsWith(`/${wanted}`))
    ?? (configured.length === 1 ? configured[0] : undefined);
  const context = entry?.model.contextWindow;
  return typeof context === 'number' && context > 0 ? context : 0;
}

