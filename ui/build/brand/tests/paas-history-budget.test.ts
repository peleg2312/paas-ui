// Peleg As A Service: a history page stops at ~256 KB as well as at `limit` messages, and a multi-megabyte reply is
// sent as its start (contentTruncatedFrom) - a chat with five 5 MB replies opened in ~16 s before, ~1.4 s after.
// Run on a branded checkout (brand.py applied):
//   cp ui/build/brand/tests/paas-history-budget.test.ts <checkout>/server/modules/providers/tests/
//   npx tsx --tsconfig server/tsconfig.json --test server/modules/providers/tests/paas-history-budget.test.ts
import assert from 'node:assert/strict';
import test from 'node:test';

import {
  capPageByBytes,
  HISTORY_PAGE_MAX_BYTES,
  HISTORY_TEXT_MAX_CHARS,
  messageWireBytes,
  truncateLongTexts,
} from '@/modules/providers/services/history-page-budget.js';
import { sliceTailPage } from '@/shared/index.js';
import type { NormalizedMessage } from '@/shared/types.js';

const msg = (i: number, size: number, role: 'user' | 'assistant' = 'assistant'): NormalizedMessage => ({
  id: `m${i}`, sessionId: 's', timestamp: new Date(1_700_000_000_000 + i * 1000).toISOString(), provider: 'claude',
  kind: 'text', role, content: 'x'.repeat(size),
});

// what sessionsService.fetchHistory does for a paged read
function page(all: NormalizedMessage[], limit: number, offset: number) {
  const sliced = sliceTailPage(all, limit, offset);
  const capped = capPageByBytes(truncateLongTexts(sliced.page, HISTORY_TEXT_MAX_CHARS), HISTORY_PAGE_MAX_BYTES);
  return { messages: capped.page, hasMore: sliced.hasMore || capped.trimmed };
}

test('small messages: the page is limit messages, untouched', () => {
  const all = Array.from({ length: 50 }, (_, i) => msg(i, 200));
  const p = page(all, 20, 0);
  assert.equal(p.messages.length, 20);
  assert.equal(p.messages[19].id, 'm49');
  assert.equal(p.hasMore, true);
  assert.equal(p.messages[0], all[30]);           // same objects: nothing copied when nothing is cut
});

test('a page stops at the byte budget and keeps the newest messages', () => {
  const all = Array.from({ length: 20 }, (_, i) => msg(i, 50_000));
  const p = page(all, 20, 0);
  assert.ok(p.messages.length < 20 && p.messages.length >= 4, `got ${p.messages.length}`);
  assert.equal(p.messages.at(-1)?.id, 'm19');
  assert.equal(p.hasMore, true);
  const bytes = p.messages.reduce((n, m) => n + messageWireBytes(m), 0);
  assert.ok(bytes <= HISTORY_PAGE_MAX_BYTES, `${bytes} bytes`);
});

test('the newest message is always sent, whatever its size', () => {
  const huge = { ...msg(1, 400_000), kind: 'tool_use' as const, toolInput: { big: 'y'.repeat(400_000) } };
  const r = capPageByBytes([msg(0, 10), huge], HISTORY_PAGE_MAX_BYTES);
  assert.deepEqual(r.page.map((m) => m.id), ['m1']);
  assert.equal(r.trimmed, true);
});

test('a multi-megabyte reply is sent as its start, with the whole length', () => {
  const all = [msg(0, 30, 'user'), msg(1, 5_000_000), msg(2, 30, 'user'), msg(3, 5_000_000)];
  const p = page(all, 20, 0);
  const last = p.messages.at(-1)!;
  assert.equal(last.content?.length, HISTORY_TEXT_MAX_CHARS);
  assert.equal(last.contentTruncatedFrom, 5_000_000);
  assert.equal(all[3].content?.length, 5_000_000);  // the cached history is not changed
  assert.equal(p.messages.length, 4);              // 2 x 64 KB fits the budget: the whole chat in one page
  assert.equal(p.hasMore, false);
  // a user's own long text is left alone (only replies are cut)
  assert.equal(truncateLongTexts([msg(9, 100_000, 'user')], HISTORY_TEXT_MAX_CHARS)[0].contentTruncatedFrom, undefined);
});

test('"load older" by the count received walks the whole chat, each message once, in order', () => {
  const all = Array.from({ length: 60 }, (_, i) => msg(i, i % 7 === 0 ? 2_000_000 : 40_000 + i * 100));
  const seen: string[] = [];
  let offset = 0;
  for (let guard = 0; guard < 100; guard++) {
    const p = page(all, 20, offset);
    seen.unshift(...p.messages.map((m) => m.id));
    offset += p.messages.length;                     // what the client does (useSessionStore: slot.offset)
    if (!p.hasMore) break;
  }
  assert.deepEqual(seen, all.map((m) => m.id));
});
