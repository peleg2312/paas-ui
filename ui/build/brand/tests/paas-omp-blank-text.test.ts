// Peleg As A Service: DeepSeek (through LiteLLM) writes a blank text block ("\n\n", ".") beside most tool calls. In an
// omp chat each one was an empty row with a lone dot between the steps of a turn. Live and after a reload, a block
// with no letter or digit (and at most 3 marks) is no row; a real reply still streams from its first character.
// Run on a branded checkout (brand.py applied):
//   cp ui/build/brand/tests/paas-omp-blank-text.test.ts <checkout>/server/modules/providers/tests/
//   npx tsx --tsconfig server/tsconfig.json --test server/modules/providers/tests/paas-omp-blank-text.test.ts
import assert from 'node:assert/strict';
import test from 'node:test';

import { isBlankOmpText, OmpLiveStream } from '@/modules/providers/list/omp/omp-live-stream.js';
import { OmpSessionsProvider } from '@/modules/providers/list/omp/omp-sessions.provider.js';
import type { NormalizedMessage } from '@/shared/types.js';

const update = (assistantMessageEvent: Record<string, unknown>) => ({ type: 'message_update', message: { role: 'assistant' }, assistantMessageEvent });

test('blank text', () => {
  for (const blank of ['', '\n\n', ' . ', '...', '—']) assert.equal(isBlankOmpText(blank), true, JSON.stringify(blank));
  for (const real of ['ok', '1', 'שלום', 'Done.', '. . . .']) assert.equal(isBlankOmpText(real), false, JSON.stringify(real));
});

test('live: a blank block is no row; a real one streams whole', () => {
  const sent: NormalizedMessage[] = [];
  const live = new OmpLiveStream('s1', (m) => sent.push(m));
  [
    { type: 'message_start', message: { role: 'assistant', timestamp: 1797290005000, content: [] } },
    update({ type: 'text_delta', contentIndex: 0, delta: '\n' }),
    update({ type: 'text_delta', contentIndex: 0, delta: '.' }),
    update({ type: 'text_end', contentIndex: 0, content: '\n.' }),
    update({ type: 'text_delta', contentIndex: 1, delta: '\n' }),
    update({ type: 'text_delta', contentIndex: 1, delta: 'Found ' }),
    update({ type: 'text_delta', contentIndex: 1, delta: 'it' }),
    update({ type: 'text_end', contentIndex: 1, content: '\nFound it' }),
  ].forEach((event) => live.handle(event));
  const rows = sent.filter((m) => m.kind === 'stream_delta' || m.kind === 'text' || m.kind === 'stream_end');
  assert.deepEqual(rows.map((m) => [m.kind, m.partId ?? m.id, m.offset, m.content]), [
    ['stream_delta', 'omp_1797290005000_1', 0, '\nFound '],
    ['stream_delta', 'omp_1797290005000_1', 7, 'it'],
    ['text', 'omp_1797290005000_1', undefined, '\nFound it'],
    ['stream_end', 'omp_1797290005000_1', undefined, undefined],
  ]);
});

test('history: a blank block is no row', () => {
  const history = new OmpSessionsProvider().normalizeHistoryEntries([
    { id: 'e2', timestamp: '2026-12-14T23:13:29.000Z', message: { role: 'assistant', timestamp: 1797290005000, stopReason: 'toolUse',
      content: [{ type: 'text', text: '.' }, { type: 'toolCall', id: 'c1', name: 'bash', arguments: { command: 'ls' } }] } },
  ], 's1');
  assert.deepEqual(history.map((m) => m.kind), ['tool_use']);
});
