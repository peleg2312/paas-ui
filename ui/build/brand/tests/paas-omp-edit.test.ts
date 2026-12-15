// Peleg As A Service: "Edit" on a sent message in an omp chat. History gives each user message its omp entry id as
// transcriptAnchorId (what the composer's edit sends back); omp-host rewinds past that entry (tests/test_omp_host_real.py).
// Run on a branded checkout (brand.py applied):
//   cp ui/build/brand/tests/paas-omp-edit.test.ts <checkout>/server/modules/providers/tests/
//   npx tsx --tsconfig server/tsconfig.json --test server/modules/providers/tests/paas-omp-edit.test.ts
import assert from 'node:assert/strict';
import test from 'node:test';

import { OmpSessionsProvider } from '@/modules/providers/list/omp/omp-sessions.provider.js';
import { providerCapabilitiesService } from '@/modules/providers/services/provider-capabilities.service.js';

test('user messages carry their omp entry id as the edit anchor', () => {
  const rows = new OmpSessionsProvider().normalizeHistoryEntries([
    { type: 'message', id: 'u1', parentId: null, timestamp: '2026-12-15T10:00:00Z', message: { role: 'user', content: 'is pool p1 healthy?' } },
    { type: 'message', id: 'a1', parentId: 'u1', timestamp: '2026-12-15T10:00:01Z', message: { role: 'assistant', content: [{ type: 'text', text: 'Yes.' }], stopReason: 'stop' } },
  ], 's1');
  const user = rows.find((r) => r.kind === 'text' && r.role === 'user');
  assert.equal(user?.transcriptAnchorId, 'u1');
  assert.equal(rows.find((r) => r.role === 'assistant')?.transcriptAnchorId, undefined);
});

test('omp chats offer Edit', () => {
  assert.equal(providerCapabilitiesService.getProviderCapabilities('omp').supportsMessageEditing, true);
});
