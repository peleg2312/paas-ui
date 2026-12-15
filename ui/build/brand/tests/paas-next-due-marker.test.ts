// Peleg As A Service: the UI leaves the next send-later time in ~/.cloudcli/paas-next-scheduled-message, so root's
// paas-schedule timer can start an idle-stopped UI in time (darksite F18).
// Run on a branded checkout (brand.py applied):
//   mkdir -p <checkout>/server/modules/scheduled-messages/tests
//   cp ui/build/brand/tests/paas-next-due-marker.test.ts <checkout>/server/modules/scheduled-messages/tests/
//   npx tsx --tsconfig server/tsconfig.json --test server/modules/scheduled-messages/tests/paas-next-due-marker.test.ts
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { closeConnection, initializeDatabase, sessionsDb, userDb } from '@/modules/database/index.js';
import { dispatchDueScheduledMessages } from '@/modules/scheduled-messages/services/scheduled-message-dispatcher.service.js';
import { nextDueMarkerPath, resetNextDueMarkerCache } from '@/modules/scheduled-messages/services/next-due-marker.service.js';
import { scheduledMessagesService } from '@/modules/scheduled-messages/services/scheduled-messages.service.js';
import { chatRunRegistry, connectedClients } from '@/modules/websocket/index.js';

test('the marker holds the earliest pending time, follows cancel and send, and goes when nothing is pending', async () => {
  const home = await mkdtemp(path.join(tmpdir(), 'paas-next-due-'));
  const previous = { HOME: process.env.HOME, DATABASE_PATH: process.env.DATABASE_PATH };
  process.env.HOME = home;
  process.env.DATABASE_PATH = path.join(home, 'db', 'auth.db');
  closeConnection();
  await initializeDatabase();
  resetNextDueMarkerCache();
  const marker = nextDueMarkerPath();
  assert.equal(marker, path.join(home, '.cloudcli', 'paas-next-scheduled-message'));
  const read = () => (existsSync(marker) ? readFileSync(marker, 'utf8').trim() : null);
  try {
    const userId = Number(userDb.createUser('scheduler', 'hash').id);
    sessionsDb.createAppSession('s1', 'claude', home, 'Scheduled session');
    const later = new Date(Date.now() + 3 * 3600_000).toISOString();
    const sooner = new Date(Date.now() + 3600_000).toISOString();

    const a = scheduledMessagesService.schedule({ userId, sessionId: 's1', content: 'later', scheduledFor: later });
    assert.equal(read(), later);
    const b = scheduledMessagesService.schedule({ userId, sessionId: 's1', content: 'sooner', scheduledFor: sooner });
    assert.equal(read(), sooner);                                   // the earliest one
    scheduledMessagesService.cancel(userId, b.id);
    assert.equal(read(), later);                                    // back to the other one

    // due now: the dispatcher sends it (a runtime that runs nothing), the marker goes
    const runtime = { run: async () => {}, hasBackgroundWork: () => false } as never;
    const sent = await dispatchDueScheduledMessages(runtime, new Date(Date.now() + 4 * 3600_000));
    assert.equal(sent, 1);
    assert.equal(read(), null);
    assert.ok(a.id);
  } finally {
    chatRunRegistry.clearAll();
    connectedClients.clear();
    closeConnection();
    for (const [k, v] of Object.entries(previous)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
    await rm(home, { recursive: true, force: true });
  }
});
