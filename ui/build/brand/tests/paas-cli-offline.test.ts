// Peleg As A Service: the Settings page never asks registry.npmjs.org for the latest CLI and never runs `claude update`
// (darksite egress #2, #4): updates come with `paas upgrade`. PAAS_CLI_UPDATES=1 gives the upstream behaviour back.
// Run on a branded checkout (brand.py applied):
//   mkdir -p <checkout>/server/modules/providers/tests
//   cp ui/build/brand/tests/paas-cli-offline.test.ts <checkout>/server/modules/providers/tests/
//   npx tsx --tsconfig server/tsconfig.json --test server/modules/providers/tests/paas-cli-offline.test.ts
import assert from 'node:assert/strict';
import test from 'node:test';

const realFetch = globalThis.fetch;
const fetched: string[] = [];
globalThis.fetch = (async (input: unknown) => {
  fetched.push(String(input));
  throw new Error('no network at a dark site');
}) as typeof fetch;

const fakeProvider = (id: string) => ({
  id,
  auth: { checkInstalled: () => ({ installed: true, version: '2.1.346' }) },
}) as never;

test('status: installed version, no registry lookup, no update command, reason "platform"', async () => {
  delete process.env.PAAS_CLI_UPDATES;
  const { createProviderCliService } = await import('@/modules/providers/services/provider-cli.service.js');
  const service = createProviderCliService({ resolveProvider: fakeProvider, listBusyProviders: async () => [] });
  const t0 = Date.now();
  const status = await service.getCliStatus('claude');
  assert.equal(status.installedVersion, '2.1.346');
  assert.equal(status.updateUnavailableReason, 'platform');
  assert.equal(status.updateCommand, null);
  assert.equal(status.latestVersion, null);
  assert.equal(status.updateAvailable, false);
  assert.deepEqual(fetched, []);
  assert.ok(Date.now() - t0 < 1000);
});

test('update: refused at once, nothing is run', async () => {
  const { createProviderCliService } = await import('@/modules/providers/services/provider-cli.service.js');
  const service = createProviderCliService({ resolveProvider: fakeProvider, listBusyProviders: async () => [] });
  await assert.rejects(service.updateCli('claude'), (error: { statusCode?: number; message?: string }) => {
    assert.equal(error.statusCode, 403);
    assert.match(String(error.message), /managed by your admin/);
    return true;
  });
  assert.deepEqual(fetched, []);
});

test('the default service (what the routes use) is offline too', async () => {
  const { providerCliService } = await import('@/modules/providers/services/provider-cli.service.js');
  await assert.rejects(providerCliService.updateCli('claude'), /managed by your admin/);
  globalThis.fetch = realFetch;
});
