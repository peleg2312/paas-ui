// Peleg As A Service: omp's own plan mode in the web UI (omp-host, the chat's Plan mode). The model submits its plan
// with `propose <slug>` (a bash command when omp mounts tool commands, else a tool); the chat draws the plan card
// (ExitPlanMode) as soon as the call is written, fills in the plan when omp asks to approve it, and a reload reads
// the plan again from the session's `local` folder.
// Run on a branded checkout (brand.py applied):
//   cp ui/build/brand/tests/paas-omp-plan.test.ts <checkout>/server/modules/providers/tests/
//   npx tsx --tsconfig server/tsconfig.json --test server/modules/providers/tests/paas-omp-plan.test.ts
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { OmpLiveStream } from '@/modules/providers/list/omp/omp-live-stream.js';
import { fillOmpPlanCards } from '@/modules/providers/list/omp/omp-sessions.provider.js';
import { mapOmpToolCall, ompPlanFileName, refineOmpToolInput } from '@/modules/providers/list/omp/omp-tool-mapping.js';
import type { NormalizedMessage } from '@/shared/types.js';

const PLAN = '# Fix pool latency\n\n1. Read the alert\n2. Check the array\n';

test('propose as a bash command or a tool is the plan card', () => {
  for (const command of ['propose fix-pool-latency', ' propose "fix-pool-latency" ', 'propose fix-pool-latency-plan']) {
    assert.deepEqual(mapOmpToolCall('bash', { command }), {
      toolName: 'ExitPlanMode',
      toolInput: { plan: '', planFile: 'local://fix-pool-latency-plan.md' },
    }, command);
  }
  assert.equal(mapOmpToolCall('propose', { title: 'fix-pool-latency' }).toolName, 'ExitPlanMode');
  // anything more than one slug stays a shell command
  for (const command of ['propose a b', 'propose x; rm -rf /', 'echo propose x']) {
    assert.equal(mapOmpToolCall('bash', { command }).toolName, 'Bash', command);
  }
});

test('plan file name is a plain name in local://', () => {
  assert.equal(ompPlanFileName({ planFile: 'local://fix-plan.md' }), 'fix-plan.md');
  for (const planFile of ['local://../x-plan.md', 'local://a/b-plan.md', '/etc/passwd', 'local://x-plan.txt']) {
    assert.equal(ompPlanFileName({ planFile }), null, planFile);
  }
});

test('the result details keep the plan omp-host showed', () => {
  const input = mapOmpToolCall('bash', { command: 'propose fix' }).toolInput;
  assert.deepEqual(refineOmpToolInput('bash', input, { details: { planContent: PLAN } }), { plan: PLAN, planFile: 'local://fix-plan.md' });
  assert.equal(refineOmpToolInput('bash', { command: 'ls' }, { details: { planContent: PLAN } }), null);
});

test('live: the open plan card gets the plan when omp asks', () => {
  const sent: NormalizedMessage[] = [];
  const live = new OmpLiveStream('s1', (m) => sent.push(m));
  assert.equal(live.showPlan(PLAN), null, 'no card yet');
  live.handle({ type: 'tool_execution_start', toolCallId: 't1', toolName: 'bash', args: { command: 'propose fix' } });
  const shown = live.showPlan(PLAN);
  assert.equal(shown?.toolName, 'ExitPlanMode');
  const last = sent.filter((m) => m.kind === 'tool_use').at(-1);
  assert.equal((last?.toolInput as { plan: string }).plan, PLAN);
  assert.equal(last?.status, 'in_progress');
  // the text result (no details) leaves the plan on the card
  live.handle({ type: 'tool_execution_end', toolCallId: 't1', toolName: 'bash', result: { content: [{ type: 'text', text: 'Plan approved' }] } });
  const final = sent.filter((m) => m.kind === 'tool_use').at(-1);
  assert.equal((final?.toolInput as { plan: string }).plan, PLAN);
});

test('history: an empty card reads its plan file next to the transcript', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'omp-plan-'));
  const sessionFile = path.join(dir, '2026-12-15_abc.jsonl');
  mkdirSync(path.join(dir, '2026-12-15_abc', 'local'), { recursive: true });
  writeFileSync(path.join(dir, '2026-12-15_abc', 'local', 'fix-plan.md'), PLAN);
  const rows = [
    { kind: 'tool_use', toolName: 'ExitPlanMode', toolInput: { plan: '', planFile: 'local://fix-plan.md' } },
    { kind: 'tool_use', toolName: 'ExitPlanMode', toolInput: { plan: '', planFile: 'local://gone-plan.md' } },
    { kind: 'tool_use', toolName: 'ExitPlanMode', toolInput: { plan: 'kept', planFile: 'local://fix-plan.md' } },
  ] as NormalizedMessage[];
  await fillOmpPlanCards(rows, sessionFile);
  assert.deepEqual(rows.map((r) => (r.toolInput as { plan: string }).plan), [PLAN, '', 'kept']);
});
