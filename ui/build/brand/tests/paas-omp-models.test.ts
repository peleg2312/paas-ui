// Peleg As A Service: omp's model menu and memory meter come from the person's omp config files.
//   - the menu lists the models of ~/.omp/agent/models.yml (not omp's whole catalog), "Default" first, named after the
//     default model and with its effort menu (a new chat has "Default" selected, and the composer offers effort only
//     for the selected model);
//   - a DeepSeek model behind LiteLLM offers off/low/high (+ max once its entry declares DeepSeek's ladder);
//   - the context meter gets the model's window as `total` (live and after a reload).
// Run on a branded checkout (brand.py applied):
//   cp ui/build/brand/tests/paas-omp-models.test.ts <checkout>/server/modules/providers/tests/
//   npx tsx --tsconfig server/tsconfig.json --test server/modules/providers/tests/paas-omp-models.test.ts
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

const home = fs.mkdtempSync(path.join(os.tmpdir(), 'paas-omp-models-'));
const agent = path.join(home, '.omp', 'agent');
fs.mkdirSync(agent, { recursive: true });
process.env.HOME = home;

const DEEPSEEK_MAP = { minimal: 'low', low: 'low', medium: 'high', high: 'high', xhigh: 'high', max: 'max' };
const models = (thinking?: unknown) => ({
  providers: {
    litellm: {
      type: 'litellm',
      baseUrl: 'http://litellm:4000/v1',
      models: [{
        id: 'claude-sonnet-site', name: 'Site model', reasoning: true, contextWindow: 524288, maxTokens: 65536,
        compat: { reasoningEffortMap: DEEPSEEK_MAP }, ...(thinking ? { thinking } : {}),
      }],
    },
  },
});
const config = { modelRoles: { default: 'litellm/claude-sonnet-site' }, defaultThinkingLevel: 'high' };
// paas writes these as JSON with whole-line comments
const write = (name: string, value: unknown) =>
  fs.writeFileSync(path.join(agent, name), `# managed by paas (paas-omp sync); delete this line to keep your own\n${JSON.stringify(value, null, 2)}\n`);

const values = (option: { effort?: { values: { value: string }[] } } | undefined) => option?.effort?.values.map((v) => v.value);

test('menu: Default is named after the configured model and offers its efforts', async () => {
  const { buildOmpCatalogFromConfig } = await import('@/modules/providers/list/omp/omp-models.provider.js');
  const catalog = buildOmpCatalogFromConfig(models(), config);
  assert.ok(catalog);
  assert.equal(catalog.DEFAULT, 'default');
  assert.deepEqual(catalog.OPTIONS.map((o) => o.value), ['default', 'litellm/claude-sonnet-site']);
  assert.equal(catalog.OPTIONS[0].label, 'Site model (default)');
  // five omp levels that reach DeepSeek as two: two choices, plus off
  assert.deepEqual(values(catalog.OPTIONS[0]), ['off', 'low', 'high']);
  assert.equal(catalog.OPTIONS[0].effort?.default, 'high');

  const withLadder = buildOmpCatalogFromConfig(models({ mode: 'effort', efforts: ['low', 'high', 'max'], defaultLevel: 'high' }), config);
  assert.deepEqual(values(withLadder?.OPTIONS[0]), ['off', 'low', 'high', 'max']);
  assert.deepEqual(values(withLadder?.OPTIONS[1]), ['off', 'low', 'high', 'max']);

  assert.equal(buildOmpCatalogFromConfig({ providers: {} }, config), null);
  assert.equal(buildOmpCatalogFromConfig(null, null), null);
});

test('menu: read from the files, without running omp', async () => {
  write('models.yml', models({ mode: 'effort', efforts: ['low', 'high', 'max'] }));
  write('config.yml', config);
  const { OmpProviderModels } = await import('@/modules/providers/list/omp/omp-models.provider.js');
  const catalog = await new OmpProviderModels().getSupportedModels();
  assert.equal(catalog.OPTIONS[0].label, 'Site model (default)');
  assert.deepEqual(values(catalog.OPTIONS[0]), ['off', 'low', 'high', 'max']);
});

test('omp models --json: a model without a declared ladder, and one with', async () => {
  const { parseOmpModelsJson } = await import('@/modules/providers/list/omp/omp-models.provider.js');
  const catalog = parseOmpModelsJson(JSON.stringify({ models: [
    { provider: 'litellm', kind: 'chat', id: 'a', selector: 'litellm/a', reasoning: true, thinking: ['minimal', 'low', 'medium', 'high', 'xhigh'], compat: { reasoningEffortMap: DEEPSEEK_MAP } },
    { provider: 'litellm', kind: 'chat', id: 'b', selector: 'litellm/b', reasoning: true, thinking: ['low', 'high', 'max'], compat: { reasoningEffortMap: DEEPSEEK_MAP } },
    { provider: 'other', kind: 'chat', id: 'c', selector: 'other/c', reasoning: true, thinking: ['low', 'medium', 'high'] },
    { provider: 'other', kind: 'chat', id: 'd', selector: 'other/d', reasoning: false, thinking: null },
  ] }));
  assert.deepEqual(catalog?.OPTIONS.map(values), [['off', 'low', 'high', 'max'], ['off', 'low', 'high'], ['off', 'low', 'high', 'max'], ['off', 'low', 'medium', 'high'], undefined]);
});

test('meter: the model window from models.yml', async () => {
  write('models.yml', models());
  write('config.yml', config);
  const { readOmpContextWindow } = await import('@/modules/providers/list/omp/omp-config.js');
  assert.equal(readOmpContextWindow('litellm/claude-sonnet-site'), 524288);
  assert.equal(readOmpContextWindow(null), 524288);
  assert.equal(readOmpContextWindow('default'), 524288);

  const { readOmpTokenUsage } = await import('@/modules/providers/list/omp/omp-sessions.provider.js');
  const usage = readOmpTokenUsage([{ message: { role: 'assistant', provider: 'litellm', model: 'claude-sonnet-site', usage: { input: 1000, cacheRead: 9000, output: 500 } } }]);
  assert.deepEqual(usage, { used: 10500, total: 524288, inputTokens: 10000, outputTokens: 500, breakdown: { input: 10000, output: 500 } });

  fs.rmSync(path.join(agent, 'models.yml'));
  assert.equal(readOmpContextWindow('litellm/claude-sonnet-site'), 0);
  const bare = readOmpTokenUsage([{ message: { role: 'assistant', usage: { input: 10, output: 5 } } }]);
  assert.equal(bare?.total, undefined);
});

test('footer: a reply names the configured model, not the Claude-style alias', async () => {
  write('models.yml', models());
  const { readAgentJson, readConfiguredModels, readOmpModelName } = await import('@/modules/providers/list/omp/omp-config.js');
  const configured = readConfiguredModels(readAgentJson('models.yml'));
  const named = readOmpModelName(configured, 'litellm', 'claude-sonnet-site');
  assert.ok(named && !/sonnet/i.test(named), `got ${named}`);
  assert.equal(readOmpModelName(configured, 'other', 'unknown-model'), 'unknown-model');
  assert.equal(readOmpModelName(configured, 'litellm', undefined), undefined);
});

test.after(() => fs.rmSync(home, { recursive: true, force: true }));
