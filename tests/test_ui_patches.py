"""In-place web UI fixes (ui/build/brand/compact_summary.py, lazy_plugins.py): python3 tests/test_ui_patches.py (stdlib; node optional)"""
import json, os, shutil, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "ui", "build", "brand"))
import compact_summary  # noqa: E402
import lazy_plugins  # noqa: E402

# the upstream shape (dist-server JS of claudecodeui 1.37.5): the normaliser draws a flagged string as the summary
JS = """function isInternalContent(content) {
    return false;
}
export class ClaudeSessionsProvider {
    normalizeMessageRows(raw, sessionId) {
        const c = raw.message.content;
        if (raw.isCompactSummary === true && typeof c === 'string') return [{ role: 'assistant', isCompactSummary: true, content: c }];
        return [{ role: 'user', content: Array.isArray(c) ? c.map((p) => p.text).join('') : c }];
    }
    normalizeMessage(rawMessage, sessionId) {
        const messages = this.normalizeMessageRows(rawMessage, sessionId);
        return messages;
    }
}
"""
TS = JS.replace("normalizeMessage(rawMessage, sessionId) {", "normalizeMessage(rawMessage: unknown, sessionId: string | null): NormalizedMessage[] {")

tmp = tempfile.mkdtemp()
js, ts = os.path.join(tmp, "p.mjs"), os.path.join(tmp, "p.ts")
open(js, "w").write(JS)
open(ts, "w").write(TS)
assert compact_summary.patch(js) and not compact_summary.patch(js), "patched once, then left alone"
assert compact_summary.patch(ts, ts=True)
t = open(ts).read()
assert "function paasCompactSummary(raw: any): any {" in t and "rawMessage = paasCompactSummary(rawMessage);" in t
open(os.path.join(tmp, "bad.js"), "w").write("export class X {}\n")
r = subprocess.run([sys.executable, os.path.join(HERE, "..", "ui", "build", "brand", "compact_summary.py"), os.path.join(tmp, "bad.js")], capture_output=True, text=True)
assert r.returncode == 1 and "upstream text not found" in r.stderr, r
print("patch ok")

node = shutil.which("node")
if node:
    test = os.path.join(tmp, "t.mjs")
    open(test, "w").write("""import { ClaudeSessionsProvider as C } from './p.mjs';
const p = new C(), row = (content, extra) => ({ type: 'user', ...extra, message: { role: 'user', content } });
const pre = 'This session is being continued from a previous conversation that ran out of context.';
const out = [row([{ type: 'text', text: pre }]), row([{ type: 'text', text: 'S' }], { isCompactSummary: true }), row(pre),
             row([{ type: 'text', text: 'hello' }]), row([{ type: 'text', text: pre }], { isMeta: true })]
  .map((r) => p.normalizeMessage(r, 's')[0].role);
console.log(out.join(','));
""")
    o = subprocess.run([node, test], capture_output=True, text=True)
    assert o.stdout.strip() == "assistant,assistant,assistant,user,user", o.stdout + o.stderr
    print("summary rows drawn as the summary, the user's own text as theirs: ok")

# ---- lazy tab servers (lazy_plugins.py): the upstream shape of plugin-process.service.js / plugins.routes.js (1.37.5),
# trimmed to what the patch touches; cross-spawn and the registry are stubbed so node can run it
PROC = """import path from 'path';
import { spawn } from 'node:child_process';
import { scanPlugins, getPluginsConfig, getPluginDir } from './plugin-registry.service.js';
const runningPlugins = new Map();
const startingPlugins = new Map();
export function startPluginServer(name, pluginDir, serverEntry) {
    if (runningPlugins.has(name)) {
        return Promise.resolve(runningPlugins.get(name).port);
    }
    if (startingPlugins.has(name)) {
        return startingPlugins.get(name);
    }
    const startPromise = new Promise((resolve, reject) => {
        const pluginProcess = spawn('node', [path.join(pluginDir, serverEntry)], { cwd: pluginDir, stdio: ['ignore', 'pipe', 'pipe'] });
        let resolved = false;
        pluginProcess.stdout.on('data', (data) => {
            if (resolved)
                return;
            for (const line of data.toString().split('\\n')) {
                try {
                    const msg = JSON.parse(line.trim());
                    if (msg.ready && typeof msg.port === 'number') {
                        resolved = true;
                        runningPlugins.set(name, { process: pluginProcess, port: msg.port });
                        pluginProcess.on('exit', () => {
                            runningPlugins.delete(name);
                        });
                        resolve(msg.port);
                    }
                }
                catch { }
            }
        });
        pluginProcess.on('exit', (code) => {
            clearTimeout(timeout);
            runningPlugins.delete(name);
            if (!resolved) { resolved = true; reject(new Error('exited ' + code)); }
        });
        const timeout = setTimeout(() => {}, 1);
    }).finally(() => {
        startingPlugins.delete(name);
    });
    startingPlugins.set(name, startPromise);
    return startPromise;
}
export function getPluginPort(name) {
    return runningPlugins.get(name)?.port ?? null;
}
export function stopAllPlugins() { for (const [, e] of runningPlugins) e.process.kill(); }
export async function startEnabledPluginServers() {
    const plugins = scanPlugins();
    const config = getPluginsConfig();
    for (const plugin of plugins) {
        const pluginDir = getPluginDir(plugin.name);
        if (!pluginDir)
            continue;
        try {
            await startPluginServer(plugin.name, pluginDir, plugin.server);
        }
        catch (err) {
        }
    }
}
"""
ROUTES = """import fs from 'node:fs';
import http from 'node:http';
import express from 'express';
    router.all('/:name/rpc/*', async (req, res, next) => {
        try {
            const { port, secrets } = await service.prepareRpc(routeParameter(req.params.name));
            const headers = {};
"""
pd = os.path.join(tmp, "plugins")
os.makedirs(pd)
for n, t in (("plugin-process.service.js", PROC), ("plugins.routes.js", ROUTES)):
    open(os.path.join(pd, n), "w").write(t)
assert lazy_plugins.patch(pd) == ["plugin-process.service.js", "plugins.routes.js"] and lazy_plugins.patch(pd) == [], "patched once, then left alone"
r = open(os.path.join(pd, "plugins.routes.js")).read()
assert "res.on('close', paasTrackPluginRequest(routeParameter(req.params.name)));" in r and r.count("paasTrackPluginRequest }") == 1
p = open(os.path.join(pd, "plugin-process.service.js")).read()
assert p.count(lazy_plugins.MARK) == 1 and "continue; // started on its first request" in p
# an older version of the helpers is replaced, not doubled
open(os.path.join(pd, "plugin-process.service.js"), "w").write(p.replace("idle ${PAAS_IDLE_MIN} min", "idle (old)"))
assert lazy_plugins.patch(pd) == ["plugin-process.service.js"] and open(os.path.join(pd, "plugin-process.service.js")).read() == p
# upstream changed: a warning, exit 1, and no file written (they must change together)
bad = os.path.join(tmp, "bad-plugins")
os.makedirs(bad)
open(os.path.join(bad, "plugin-process.service.js"), "w").write(PROC.replace("const startingPlugins = new Map();", "const starting = new Map();"))
open(os.path.join(bad, "plugins.routes.js"), "w").write(ROUTES)
r = subprocess.run([sys.executable, os.path.join(HERE, "..", "ui", "build", "brand", "lazy_plugins.py"), bad], capture_output=True, text=True)
assert r.returncode == 1 and "WARNING not applied" in r.stderr, r
assert open(os.path.join(bad, "plugins.routes.js")).read() == ROUTES
print("lazy tab servers patch ok")

if node:
    open(os.path.join(pd, "package.json"), "w").write('{"type":"module"}')
    for name, keep in (("tab-a", False), ("tab-k", True)):
        d = os.path.join(tmp, "tabs", name)
        os.makedirs(d)
        open(os.path.join(d, "manifest.json"), "w").write(json.dumps({"name": name, "server": "server.js", "keepAlive": keep}))
        open(os.path.join(d, "server.js"), "w").write("const s = require('http').createServer(() => {}); s.listen(0, '127.0.0.1', () => console.log(JSON.stringify({ ready: true, port: s.address().port })));\n")
    open(os.path.join(pd, "plugin-registry.service.js"), "w").write(f"""import path from 'path';
const dir = {json.dumps(os.path.join(tmp, "tabs"))};
export const scanPlugins = () => ['tab-a', 'tab-k'].map((name) => ({{ name, server: 'server.js' }}));
export const getPluginsConfig = () => ({{}});
export const getPluginDir = (name) => path.join(dir, name);
""")
    test = os.path.join(pd, "t.mjs")
    open(test, "w").write(f"""import * as P from './plugin-process.service.js';
const dir = {json.dumps(os.path.join(tmp, "tabs"))};
const out = [];
await P.startEnabledPluginServers();
out.push(`boot:${{P.getPluginPort('tab-a') === null}},${{P.getPluginPort('tab-k') !== null}}`);
const [a, b] = await Promise.all([P.startPluginServer('tab-a', dir + '/tab-a', 'server.js'), P.startPluginServer('tab-a', dir + '/tab-a', 'server.js')]);
out.push(`shared:${{a === b && P.getPluginPort('tab-a') === a}}`);
const done = P.paasTrackPluginRequest('tab-a');
await new Promise((r) => setTimeout(r, 900));
out.push(`busy:${{P.getPluginPort('tab-a') === a}}`);
done();
await new Promise((r) => setTimeout(r, 900));
out.push(`idle:${{P.getPluginPort('tab-a') === null}},${{P.getPluginPort('tab-k') !== null}}`);
const c = await P.startPluginServer('tab-a', dir + '/tab-a', 'server.js');
out.push(`again:${{typeof c === 'number' && P.getPluginPort('tab-a') === c}}`);
console.log(out.join(' '));
P.stopAllPlugins();
process.exit(0);
""")
    # 0.005 min = 0.3 s idle (swept every 0.3 s)
    o = subprocess.run([node, test], capture_output=True, text=True, timeout=30,
                       env={**os.environ, "PAAS_PLUGIN_IDLE_MINUTES": "0.005", "PAAS_PLUGIN_KEEP_ALIVE": ""})
    assert o.stdout.strip().splitlines()[-1:] == ["boot:true,true shared:true busy:true idle:true,true again:true"], o.stdout + o.stderr
    print("tab servers: keepAlive at boot, others on first use (one start), kept while busy, stopped when idle: ok")
print("ui patches ok")
