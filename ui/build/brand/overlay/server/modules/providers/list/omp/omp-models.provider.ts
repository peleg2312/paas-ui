import { readFile } from 'node:fs/promises';

import spawn from 'cross-spawn';

import { type ConfiguredModel, readAgentJson, readConfiguredModels } from '@/modules/providers/list/omp/omp-config.js';
import { findOmpSessionFile } from '@/modules/providers/list/omp/omp-paths.js';
import { buildOmpEnv, resolveOmpBinary } from '@/modules/providers/list/omp/omp-runtime.provider.js';
import type { IProviderModels } from '@/shared/interfaces.js';
import type {
  AnyRecord,
  ProviderCurrentActiveModel,
  ProviderModelOption,
  ProviderModelsDefinition,
} from '@/shared/types.js';
import { buildDefaultProviderCurrentActiveModel, readObjectRecord, readOptionalString } from '@/shared/utils.js';

/** When omp's models cannot be read: its configured default, with the efforts the UI offers omp (capabilities). */
const DEFAULT_OPTION: ProviderModelOption = {
  value: 'default',
  label: 'Default (omp config)',
  effort: { values: ['off', 'low', 'high', 'max'].map((value) => ({ value })) },
};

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

/** omp's thinking levels, least to most; `off` is not one (no --thinking off is sent as no reasoning). */
const OMP_LEVELS = ['minimal', 'low', 'medium', 'high', 'xhigh', 'max'];
/** What omp offers a reasoning model that declares no ladder of its own. */
const OMP_DEFAULT_LEVELS = ['minimal', 'low', 'medium', 'high', 'xhigh'];

/**
 * The effort menu of one model: `off`, then one entry per level the model really tells apart. A DeepSeek model
 * behind LiteLLM (compat.reasoningEffortMap: minimal/low -> low, medium/high/xhigh -> high, max -> max) gets
 * off/low/high, and max too once its models.yml entry declares DeepSeek's ladder (thinking.efforts low/high/max,
 * which install.sh writes): five levels that reach the model as two would be five choices for two behaviours.
 * Undefined for a model without reasoning. Exported for tests.
 */
export function ompEffortFor(model: AnyRecord, defaultLevel?: string): ProviderModelOption['effort'] {
  if (model.reasoning !== true) {
    return undefined;
  }
  const thinking = model.thinking;
  const declared = Array.isArray(thinking)
    ? thinking
    : Array.isArray(readObjectRecord(thinking)?.efforts) ? (readObjectRecord(thinking)?.efforts as unknown[]) : null;
  const levels = (declared ?? OMP_DEFAULT_LEVELS)
    .filter((level): level is string => typeof level === 'string' && OMP_LEVELS.includes(level));
  const map = readObjectRecord(readObjectRecord(model.compat)?.reasoningEffortMap);
  const wireOf = (level: string) => (map && typeof map[level] === 'string' ? (map[level] as string) : level);
  // one level per distinct wire value; the level named like its wire value stands for the group when there is one
  const byWire = new Map<string, string>();
  for (const level of levels) {
    const wire = wireOf(level);
    const current = byWire.get(wire);
    if (!current || (current !== wire && level === wire)) {
      byWire.set(wire, level);
    }
  }
  const values = ['off', ...byWire.values()];
  const declaredDefault = readOptionalString(readObjectRecord(thinking)?.defaultLevel);
  const preferred = [defaultLevel, declaredDefault, 'high'].find((level) => level && values.includes(level));
  // behind LiteLLM with no way to turn thinking off (no compat.reasoningDisableMode), omp sends its lowest tier
  const offIsLowest = Boolean(map) && !readOptionalString(readObjectRecord(model.compat)?.reasoningDisableMode);
  return {
    default: preferred,
    values: values.map((value) => (value === 'off' && offIsLowest
      ? { value, description: 'The least thinking this model allows (it cannot be switched off here)' }
      : { value })),
  };
}

/**
 * The catalog from the person's omp config files: the models in models.yml (what this site actually serves; omp's
 * own listing also names catalog models nobody can reach here), with "<model> (default)" first, config.yml's
 * default model and offering its effort menu (the composer only offers effort for the model it has selected, and
 * "Default" is selected in a new chat). Null when the files name no model. Exported for tests.
 */
export function buildOmpCatalogFromConfig(models: AnyRecord | null, config: AnyRecord | null): ProviderModelsDefinition | null {
  const configured = readConfiguredModels(models);
  if (!configured.length) {
    return null;
  }
  const defaultLevel = readOptionalString(config?.defaultThinkingLevel);
  const defaultSelector = readOptionalString(readObjectRecord(config?.modelRoles)?.default);
  const defaultModel = configured.find((entry) => entry.selector === defaultSelector) ?? configured[0];
  const label = (entry: ConfiguredModel) => readOptionalString(entry.model.name) ?? readOptionalString(entry.model.id) ?? entry.selector;
  const describe = (entry: ConfiguredModel) => {
    const context = typeof entry.model.contextWindow === 'number' ? entry.model.contextWindow : null;
    return context ? `${entry.selector}, ${context.toLocaleString('en-US')} tokens` : entry.selector;
  };
  const options: ProviderModelOption[] = [{
    value: 'default',
    // the chip shows the label without its "(...)": the model's name
    label: `${label(defaultModel)} (default)`,
    description: describe(defaultModel),
    effort: ompEffortFor(defaultModel.model, defaultLevel),
  }];
  for (const entry of configured) {
    options.push({ value: entry.selector, label: label(entry), description: describe(entry), effort: ompEffortFor(entry.model, defaultLevel) });
  }
  return { OPTIONS: options, DEFAULT: 'default' };
}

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
    options.push({
      value: selector,
      label: readOptionalString(model.name) ?? id ?? selector,
      description: contextWindow ? `${selector}, ${contextWindow} tokens` : selector,
      effort: ompEffortFor(model),
    });
  }

  return { OPTIONS: options, DEFAULT: 'default' };
}

async function loadOmpModels(): Promise<ProviderModelsDefinition> {
  // the person's own config first: no omp process (its start probes providers and runs the launcher's route
  // check), and only the models this site serves
  const fromConfig = buildOmpCatalogFromConfig(readAgentJson('models.yml'), readAgentJson('config.yml'));
  if (fromConfig) {
    return fromConfig;
  }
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
