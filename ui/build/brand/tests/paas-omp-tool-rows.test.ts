// Peleg As A Service: omp runs MCP tools as bash commands (`mcp__grafana_query_range -j '{...}'`), so an omp chat
// showed every MCP call as a raw shell line. A line that only runs one MCP command is now that tool's own card, named
// `mcp__<server>__<tool>` like Claude's (server names from ~/.omp/agent/mcp.json and omp's installed plugins), with its
// arguments; grep / glob are the Grep / Glob rows. Run on a branded checkout (brand.py applied):
//   cp ui/build/brand/tests/paas-omp-tool-rows.test.ts <checkout>/server/modules/providers/tests/
//   npx tsx --tsconfig server/tsconfig.json --test server/modules/providers/tests/paas-omp-tool-rows.test.ts
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { mapOmpToolCall, mcpCommandCall, ompMcpServers, shellWords } from '@/modules/providers/list/omp/omp-tool-mapping.js';

const home = fs.mkdtempSync(path.join(os.tmpdir(), 'omp-rows-'));
process.env.HOME = home;
fs.mkdirSync(path.join(home, '.omp', 'agent'), { recursive: true });
fs.writeFileSync(path.join(home, '.omp', 'agent', 'mcp.json'), JSON.stringify({ mcpServers: { grafana: {}, 'docs-local': {} } }));
const plug = path.join(home, '.omp', 'plugins', 'cache', 'storage-brain');
fs.mkdirSync(plug, { recursive: true });
fs.writeFileSync(path.join(plug, '.mcp.json'), JSON.stringify({ mcpServers: { 'paas-brain': {}, paas: {} } }));
fs.writeFileSync(path.join(home, '.omp', 'plugins', 'installed_plugins.json'),
  JSON.stringify({ plugins: { 'storage@storage-brain': [{ installPath: plug }] } }));
ompMcpServers(null);

test('shell words: quotes, and anything more than one command is refused', () => {
  assert.deepEqual(shellWords(`a -j '{"q":"x y"}' --n "two words"`), ['a', '-j', '{"q":"x y"}', '--n', 'two words']);
  for (const more of ['a | b', 'a; b', 'a && b', 'a > f', 'a "$X"', 'a $(b)', 'a\nb', "a 'open"]) assert.equal(shellWords(more), null, more);
});

test('one MCP command line is that tool, with its arguments', () => {
  const q = mapOmpToolCall('bash', { command: `mcp__grafana_query_range -j '{"query":"rate(nfs_ops[5m])","start":"now-1h"}'` });
  assert.deepEqual(q, { toolName: 'mcp__grafana__query_range', toolInput: { query: 'rate(nfs_ops[5m])', start: 'now-1h' } });
  // the longest server name wins (paas_brain before paas), flags as well as JSON
  const s = mapOmpToolCall('bash', { command: 'mcp__paas_brain_search_docs --query "NFS stale handle" --top 3' });
  assert.deepEqual(s, { toolName: 'mcp__paas_brain__search_docs', toolInput: { query: 'NFS stale handle', top: 3 } });
  assert.equal(mapOmpToolCall('bash', { command: 'mcp__docs_local_search -j {}' }).toolName, 'mcp__docs_local__search');
  // a server omp does not list here: still a tool card, under "mcp"
  assert.equal(mcpCommandCall('mcp__unknown_thing -j \'{"a":1}\'')?.toolName, 'mcp__mcp__unknown_thing');
});

test('anything else stays a Bash row', () => {
  for (const command of ['mcp__grafana_query_range --help', 'mcp__grafana_query_range -j \'{"q":1}\' | jq .', 'which mcp__grafana_query_range',
    'ls -la', 'mcp__grafana_query_range positional', 'mcp__grafana_query_range -j \'not json\'']) {
    assert.deepEqual(mapOmpToolCall('bash', { command }), { toolName: 'Bash', toolInput: { command } }, command);
  }
  assert.deepEqual(mapOmpToolCall('bash', {}), { toolName: 'Bash', toolInput: { command: '' } });
});

test('grep and glob are the search rows', () => {
  assert.deepEqual(mapOmpToolCall('grep', { pattern: 'ESTALE', path: 'src', i: true }), { toolName: 'Grep', toolInput: { pattern: 'ESTALE', path: 'src' } });
  assert.deepEqual(mapOmpToolCall('glob', { pattern: '**/*.py' }), { toolName: 'Glob', toolInput: { pattern: '**/*.py' } });
});
