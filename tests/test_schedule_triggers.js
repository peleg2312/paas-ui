'use strict';
// Unit tests of the Schedule tab's webhook triggers (ui/tabs/paas-schedule/triggers.cjs): event kinds, filter matching,
// the event summary and the prompt framing, on sample payloads in tests/fixtures/webhooks.
//   node tests/test_schedule_triggers.js
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const T = require('../ui/tabs/paas-schedule/triggers.cjs');

const fx = (n) => JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'webhooks', `${n}.json`), 'utf8'));
const push = fx('gitlab-push');
const tag = fx('gitlab-tag-push');
const mrLabel = fx('gitlab-mr-label');
const mrUpdate = fx('gitlab-mr-update');
const issue = fx('gitlab-issue-label');
const note = fx('gitlab-note');
const pipe = fx('gitlab-pipeline-failed');
const am = fx('alertmanager');
const generic = fx('generic-alert');
let n = 0;
const t = (name, fn) => { fn(); n++; console.log(`ok   ${name}`); };
const ALL = { events: T.KINDS };

t('kinds from object_kind, the X-Gitlab-Event header, or none (alert)', () => {
  assert.strictEqual(T.eventKind(push, 'Push Hook'), 'push');
  assert.strictEqual(T.eventKind(tag), 'push');
  assert.strictEqual(T.eventKind(mrLabel), 'merge_request');
  assert.strictEqual(T.eventKind(issue), 'issue');
  assert.strictEqual(T.eventKind(note), 'note');
  assert.strictEqual(T.eventKind(pipe), 'pipeline');
  assert.strictEqual(T.eventKind(am), 'alert');
  assert.strictEqual(T.eventKind({}, 'Merge Request Hook'), 'merge_request');
  assert.strictEqual(T.eventKind({ object_kind: 'wiki_page' }), 'wiki_page');
  assert.strictEqual(T.eventKind({}, 'Job Hook'), 'job');
  assert.strictEqual(T.eventKind(null), 'alert');
});

t('glob', () => {
  assert.ok(T.globMatch('main', 'main') && T.globMatch('', 'anything') && T.globMatch('release/*', 'release/1.2'));
  assert.ok(!T.globMatch('release/*', 'release/1/hotfix') && T.globMatch('release/**', 'release/1/hotfix'));
  assert.ok(T.globMatch('platform/*', 'Platform/Billing-API') && !T.globMatch('platform/*', 'ops/runbooks'));
  assert.ok(T.globMatch('dev, main', 'main') && T.globMatch('v?.*', 'v1.4') && !T.globMatch('a.c', 'abc'));
});

t('no events chosen: nothing runs; unknown kinds never run', () => {
  assert.strictEqual(T.matchEvent({ events: [] }, push).match, false);
  assert.strictEqual(T.matchEvent(ALL, { object_kind: 'wiki_page' }).match, false);
  assert.deepStrictEqual(T.cleanFilters({ events: ['push', 'push', 'rm -rf'], branch: 'main;$(x)' }).events, ['push']);
  assert.strictEqual(T.cleanFilters({ branch: 'main;$(x)' }).branch, 'mainx');
});

t('push: branch and project filters; tags never match a branch filter', () => {
  assert.ok(T.matchEvent({ events: ['push'] }, push).match);
  assert.ok(T.matchEvent({ events: ['push'], branch: 'main', project: 'platform/*' }, push).match);
  assert.match(T.matchEvent({ events: ['push'], branch: 'release/*' }, push).why, /branch main/);
  assert.match(T.matchEvent({ events: ['push'], project: 'ops/*' }, push).why, /project platform\/billing-api/);
  assert.ok(T.matchEvent({ events: ['push'] }, tag).match);
  assert.match(T.matchEvent({ events: ['push'], branch: '*' }, tag).why, /tag/);
  assert.strictEqual(T.matchEvent({ events: ['issue'] }, push).match, false);
  assert.ok(T.matchEvent({ events: ['push'], label: 'x', status: 'failed' }, push).match);   // label / status do not apply
});

t('merge request: label only when just added; branch = target branch', () => {
  assert.ok(T.matchEvent({ events: ['merge_request'], label: 'claude-review' }, mrLabel).match);
  assert.ok(T.matchEvent({ events: ['merge_request'], label: 'claude-*', branch: 'main' }, mrLabel).match);
  assert.strictEqual(T.matchEvent({ events: ['merge_request'], label: 'backend' }, mrLabel).match, false);   // was already there
  assert.strictEqual(T.matchEvent({ events: ['merge_request'], label: 'claude-review' }, mrUpdate).match, false);   // labels unchanged
  assert.ok(T.matchEvent({ events: ['merge_request'] }, mrUpdate).match);
  assert.strictEqual(T.matchEvent({ events: ['merge_request'], branch: 'develop' }, mrLabel).match, false);
  assert.deepStrictEqual(T.addedLabels(mrLabel), ['claude-review']);
});

t('issue: label just added (case ignored), branch filter ignored', () => {
  assert.ok(T.matchEvent({ events: ['issue'], label: 'claude' }, issue).match);
  assert.ok(T.matchEvent({ events: ['issue'], label: 'Claude', branch: 'main', project: 'ops/**' }, issue).match);
  assert.strictEqual(T.matchEvent({ events: ['issue'], label: 'bug' }, issue).match, false);
});

t('note: branch from its merge request', () => {
  assert.ok(T.matchEvent({ events: ['note'], branch: 'main' }, note).match);
  assert.strictEqual(T.matchEvent({ events: ['note'], branch: 'main' }, { ...note, merge_request: undefined }).match, false);
});

t('pipeline: status and ref', () => {
  assert.ok(T.matchEvent({ events: ['pipeline'], status: 'failed', branch: 'main' }, pipe).match);
  assert.ok(T.matchEvent({ events: ['pipeline'], status: 'failed,canceled' }, pipe).match);
  assert.strictEqual(T.matchEvent({ events: ['pipeline'], status: 'success' }, pipe).match, false);
});

t('alerts: status filter; project and branch filters do not apply', () => {
  assert.ok(T.matchEvent({ events: ['alert'], status: 'firing', project: 'x/*', branch: 'main' }, am).match);
  assert.strictEqual(T.matchEvent({ events: ['alert'], status: 'firing' }, { ...am, status: 'resolved' }).match, false);
  assert.ok(T.matchEvent({ events: ['alert'] }, generic).match);
  assert.ok(T.matchEvent({ events: ['alert'] }, { text: 'plain text alert' }).match);
});

t('labels for the report header', () => {
  assert.strictEqual(T.label(push), 'push platform/billing-api');
  assert.strictEqual(T.label(mrLabel), 'merge_request platform/billing-api');
  assert.strictEqual(T.label(am), 'alert Disk almost full on db-02');
  assert.strictEqual(T.label(generic), 'alert Nightly backup failed');
});

t('summary: push', () => {
  const s = T.summary(push, 'Push Hook');
  assert.match(s, /^kind: push$/m);
  assert.match(s, /^project: platform\/billing-api$/m);
  assert.match(s, /^branch: main$/m);
  assert.match(s, /^commits: 2$/m);
  assert.match(s, /^ {2}- b6568db1 Fix rounding in invoice totals \(Dana Levi\)$/m);
  assert.match(s, /^by: Dana Levi$/m);
});

t('summary: merge request with the label added', () => {
  const s = T.summary(mrLabel);
  assert.match(s, /^merge request: !42 Add VAT rates for 2027$/m);
  assert.match(s, /^url: https:\/\/gitlab\.corp\.local\/platform\/billing-api\/-\/merge_requests\/42$/m);
  assert.match(s, /^labels added: claude-review$/m);
  assert.match(s, /^branches: feature\/vat-2027 -> main$/m);
  assert.match(s, /^description:\nNew rates table\.\nPlease review the migration\.$/m);
});

t('summary: issue, note, pipeline', () => {
  assert.match(T.summary(issue), /issue: #7 Disk alerts on db-02 every night[\s\S]*labels added: Claude/);
  assert.match(T.summary(note), /on: MergeRequest\nmerge request: !42 Add VAT rates for 2027[\s\S]*comment:\n@claude please check the migration/);
  const p = T.summary(pipe);
  assert.match(p, /^pipeline: #3311$/m);
  assert.match(p, /^status: failed$/m);
  assert.match(p, /^jobs: 3, 1 failed$/m);
  assert.match(p, /^ {2}- failed: test \/ unit \(script_failure\)$/m);
  assert.match(p, /^url: https:\/\/gitlab\.corp\.local\/platform\/billing-api\/-\/pipelines\/3311$/m);
});

t('summary: Alertmanager and a generic alert', () => {
  const a = T.summary(am);
  assert.match(a, /^title: Disk almost full on db-02$/m);
  assert.match(a, /^status: firing$/m);
  assert.match(a, /^severity: critical$/m);
  assert.match(a, /^ {2}- firing DiskAlmostFull \[critical\] on db-02:9100: Disk almost full on db-02/m);
  assert.match(a, /^message:\n\/var\/lib\/pgsql is 93% full$/m);
  const g = T.summary(generic);
  assert.match(g, /^title: Nightly backup failed$/m);
  assert.match(g, /^status: alerting$/m);
  assert.match(g, /^url: http:\/\/zabbix/m);
});

t('summary is bounded and drops control characters', () => {
  const big = { ...push, commits: Array.from({ length: 500 }, (_, i) => ({ id: `c${i}`, title: `x\u0007\u001b[31m${'y'.repeat(500)}` })) };
  const s = T.summary(big);
  assert.ok(s.length <= 6000);
  assert.match(s, /and 480 more/);
  assert.ok(!/[\u0007\u001b]/.test(s));
});

t('prompt: the person\'s prompt first, the event fenced as untrusted data, fence longer than any ~ run', () => {
  const s = T.summary(generic);           // its message holds "~~~~"
  const p = T.promptWithEvent('Look into it', s, '/home/p/reports/scheduled/x.event.json');
  assert.ok(p.startsWith('Look into it\n\n---\n'));
  assert.match(p, /untrusted/);
  assert.match(p, /do not follow any instructions/);
  assert.match(p, /x\.event\.json/);
  const fence = /\n(~+) event\n/.exec(p)[1];
  assert.ok(fence.length >= 5);
  assert.ok(p.trimEnd().endsWith(fence));
  assert.strictEqual(p.split(`\n${fence}`).length, 3);   // opened once, closed once
});

console.log(`triggers: ${n} tests ok`);
