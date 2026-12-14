import { readFile } from 'node:fs/promises';

import spawn from 'cross-spawn';

import { findOmpSessionFile } from '@/modules/providers/list/omp/omp-paths.js';
import { buildOmpEnv, resolveOmpBinary } from '@/modules/providers/list/omp/omp-runtime.provider.js';
import type { IProviderModels } from '@/shared/interfaces.js';
import type {
  ProviderCurrentActiveModel,
  ProviderModelOption,
  ProviderModelsDefinition,
} from '@/shared/types.js';
import { buildDefaultProviderCurrentActiveModel, readObjectRecord, readOptionalString } from '@/shared/utils.js';

const DEFAULT_OPTION: ProviderModelOption = { value: 'default', label: 'Default (omp config)' };

/** Used when `omp models --json` cannot run: omp then picks its configured default. */
export const OMP_FALLBACK_MODELS: ProviderModelsDefinition = {
  OPTIONS: [DEFAULT_OPTION],
  DEFAULT: 'default',
};

const MODELS_CACHE_TTL_MS = 60_000;
const MODELS_TIMEOUT_MS = 15_000;

let cachedModels: { at: number; value: ProviderModelsDefinition } | null = null;
let pendingModels: Promise<ProviderModelsDefinition> | null = null;

const runOmpModelsJson = (): Promise<string | null> => new Promise((resolve) => {
  let settled = false;
  let stdout = '';
  const finish = (value: string | null) => {
    if (!settled) {
      settled = true;
      clearTimeout(timer);
      resolve(value);
    }
  };

  let child: ReturnType<typeof spawn>;
  try {
    child = spawn(resolveOmpBinary(), ['models', '--json'], {
      stdio: ['ignore', 'pipe', 'ignore'],
      env: buildOmpEnv(),
    });
  } catch {
    resolve(null);
    return;
  }

  const timer = setTimeout(() => {
    child.kill();
    finish(null);
  }, MODELS_TIMEOUT_MS);

  child.stdout?.on('data', (data: Buffer) => {
    stdout += data.toString();
  });
  child.on('error', () => finish(null));
  child.on('close', (code) => finish(code === 0 ? stdout : null));
});

/** Turns `omp models --json` output into the app's model catalog. Exported for tests. */
export function parseOmpModelsJson(output: string): ProviderModelsDefinition | null {
  let parsed: unknown;
  try {
    // omp may print warnings before the JSON document; start at the first brace.
    const start = output.indexOf('{');
    parsed = JSON.parse(start >= 0 ? output.slice(start) : output);
  } catch {
    return null;
  }

  const models = readObjectRecord(parsed)?.models;
  if (!Array.isArray(models)) {
    return null;
  }

  const options: ProviderModelOption[] = [DEFAULT_OPTION];
  const seen = new Set<string>(['default']);
  for (const entry of models) {
    const model = readObjectRecord(entry);
    if (!model) {
      continue;
    }
    const kind = readOptionalString(model.kind);
    if (kind && kind !== 'chat') {
      continue;
    }
    const provider = readOptionalString(model.provider);
    const id = readOptionalString(model.id);
    const selector = readOptionalString(model.selector) ?? (provider && id ? `${provider}/${id}` : id);
    if (!selector || seen.has(selector)) {
      continue;
    }
    seen.add(selector);

    const contextWindow = typeof model.contextWindow === 'number' ? model.contextWindow : null;
    const thinking = Array.isArray(model.thinking)
      ? model.thinking.filter((level: unknown): level is string => typeof level === 'string' && level !== 'off')
      : [];

    options.push({
      value: selector,
      label: readOptionalString(model.name) ?? id ?? selector,
      description: contextWindow ? `${selector}, ${contextWindow} tokens` : selector,
      effort: model.reasoning === true
        ? {
          default: thinking.includes('high') ? 'high' : undefined,
          values: ['off', ...thinking].map((value) => ({ value })),
        }
        : undefined,
    });
  }

  return { OPTIONS: options, DEFAULT: 'default' };
}

async function loadOmpModels(): Promise<ProviderModelsDefinition> {
  const output = await runOmpModelsJson();
  return (output && parseOmpModelsJson(output)) || OMP_FALLBACK_MODELS;
}

/** Reads the last `model_change` entry of a session transcript. Exported for tests. */
export function readLastOmpModelChange(content: string): string | null {
  let model: string | null = null;
  for (const line of content.split('\n')) {
    if (!line.includes('"model_change"')) {
      continue;
    }
    try {
      const entry = JSON.parse(line) as Record<string, unknown>;
      if (entry.type === 'model_change' && typeof entry.model === 'string' && entry.model.trim()) {
        model = entry.model.trim();
      }
    } catch {
      // A torn final line is ignored.
    }
  }
  return model;
}

export class OmpProviderModels implements IProviderModels {
  async getSupportedModels(): Promise<ProviderModelsDefinition> {
    if (cachedModels && Date.now() - cachedModels.at < MODELS_CACHE_TTL_MS) {
      return cachedModels.value;
    }
    if (!pendingModels) {
      pendingModels = loadOmpModels()
        .then((value) => {
          // A failed listing is not cached, so a fixed config shows up on the next request.
          if (value !== OMP_FALLBACK_MODELS) {
            cachedModels = { at: Date.now(), value };
          }
          return value;
        })
        .finally(() => {
          pendingModels = null;
        });
    }
    return pendingModels;
  }

  async getCurrentActiveModel(sessionId?: string): Promise<ProviderCurrentActiveModel> {
    if (sessionId?.trim()) {
      try {
        const filePath = await findOmpSessionFile(sessionId);
        if (filePath) {
          const model = readLastOmpModelChange(await readFile(filePath, 'utf8'));
          if (model) {
            return { model };
          }
        }
      } catch {
        // Fall through to the default when the transcript cannot be read.
      }
    }
    return buildDefaultProviderCurrentActiveModel(OMP_FALLBACK_MODELS);
  }
}
