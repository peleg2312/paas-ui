#!/usr/bin/env python3
"""Tab backends (plugin servers) on demand: upstream starts one `node server.js` per enabled tab when the web UI starts
and keeps it for ever (~50 MB each, six per signed-in person). With this, only a tab whose manifest.json says
"keepAlive": true, or that PAAS_PLUGIN_KEEP_ALIVE names (default: paas-schedule, the Schedule clock, unless root's
paas-schedule.timer is installed), starts with the UI.
Any other starts on its first RPC call (upstream's prepareRpc already does that; concurrent first calls share one start)
and is stopped after PAAS_PLUGIN_IDLE_MINUTES (default 15; 0 = never) with no call and none in flight.
PAAS_PLUGIN_LAZY=0 starts every tab with the UI again, as upstream does.

    python3 lazy_plugins.py <dist-server/server/modules/plugins>     an installed bundle, in place

Idempotent: a replacement already made is left alone. When upstream text is not found nothing is written (the files
must change together) and it exits 1 with a warning."""
import os
import re
import sys

MARK = "paas: lazy tab servers (ui/build/brand/lazy_plugins.py)"

HELPERS = """const startingPlugins = new Map();
// %s: started on first use, stopped when idle, except keepAlive ones
const PAAS_IDLE_RAW = process.env.PAAS_PLUGIN_IDLE_MINUTES;
const PAAS_IDLE_MIN = PAAS_IDLE_RAW === undefined || PAAS_IDLE_RAW === '' || !(Number(PAAS_IDLE_RAW) >= 0) ? 15 : Number(PAAS_IDLE_RAW);
const PAAS_IDLE_MS = PAAS_IDLE_MIN * 60000;
// the Schedule tab keeps the clock itself unless root's paas-schedule.timer is installed
const PAAS_KEEP_ALIVE = new Set((process.env.PAAS_PLUGIN_KEEP_ALIVE ?? (fs.existsSync('/etc/systemd/system/paas-schedule.timer') ? '' : 'paas-schedule')).split(/[\\s,]+/).filter(Boolean));
const paasLastUse = new Map(); // name -> ms of the last request
const paasBusy = new Map(); // name -> requests in flight
function paasKeepAlive(name, pluginDir) {
    if (PAAS_KEEP_ALIVE.has(name))
        return true;
    try {
        return JSON.parse(fs.readFileSync(path.join(pluginDir || getPluginDir(name) || '', 'manifest.json'), 'utf8')).keepAlive === true;
    }
    catch {
        return false;
    }
}
/** Marks a request to a plugin server as in flight; call the returned function when it is answered. */
export function paasTrackPluginRequest(name) {
    paasLastUse.set(name, Date.now());
    paasBusy.set(name, (paasBusy.get(name) || 0) + 1);
    let done = false;
    return () => {
        if (done)
            return;
        done = true;
        paasBusy.set(name, Math.max(0, (paasBusy.get(name) || 1) - 1));
        paasLastUse.set(name, Date.now());
    };
}
if (PAAS_IDLE_MS > 0) {
    setInterval(() => {
        const now = Date.now();
        for (const [name, entry] of runningPlugins) {
            if ((paasBusy.get(name) || 0) > 0 || now - (paasLastUse.get(name) ?? now) < PAAS_IDLE_MS || paasKeepAlive(name))
                continue;
            // out of the map first: a request from now on starts a fresh server instead of reaching this one
            runningPlugins.delete(name);
            console.log(`[Plugins] Server for "${name}" idle ${PAAS_IDLE_MIN} min, stopped (starts again on its next request)`);
            entry.process.kill('SIGTERM');
            setTimeout(() => { if (entry.process.exitCode === null && entry.process.signalCode === null) entry.process.kill('SIGKILL'); }, 5000).unref();
        }
    }, Math.min(60000, PAAS_IDLE_MS)).unref();
}""" % MARK

OLD_HELPERS = re.compile(r"const startingPlugins = new Map\(\);\n// " + re.escape(MARK) + r".*?\n    \}, Math\.min\(60000, PAAS_IDLE_MS\)\)\.unref\(\);\n\}", re.S)

# (file, old, new): each is skipped when `new` is already there
REPLACEMENTS = [
    ("plugin-process.service.js", "import path from 'path';\n", "import path from 'path';\nimport fs from 'fs';\n"),
    ("plugin-process.service.js", "const startingPlugins = new Map();", HELPERS),
    # a stopped server's late exit must not drop the new server started in its place
    ("plugin-process.service.js",
     """                        runningPlugins.set(name, { process: pluginProcess, port: msg.port });
                        pluginProcess.on('exit', () => {
                            runningPlugins.delete(name);
                        });""",
     """                        runningPlugins.set(name, { process: pluginProcess, port: msg.port });
                        paasLastUse.set(name, Date.now());
                        pluginProcess.on('exit', () => {
                            if (runningPlugins.get(name)?.process === pluginProcess)
                                runningPlugins.delete(name);
                        });"""),
    ("plugin-process.service.js",
     """        pluginProcess.on('exit', (code) => {
            clearTimeout(timeout);
            runningPlugins.delete(name);""",
     """        pluginProcess.on('exit', (code) => {
            clearTimeout(timeout);
            if (runningPlugins.get(name)?.process === pluginProcess)
                runningPlugins.delete(name);"""),
    ("plugin-process.service.js",
     "    return runningPlugins.get(name)?.port ?? null;",
     "    const entry = runningPlugins.get(name);\n    if (entry)\n        paasLastUse.set(name, Date.now());\n    return entry?.port ?? null;"),
    ("plugin-process.service.js",
     """        if (!pluginDir)
            continue;
        try {
            await startPluginServer(plugin.name, pluginDir, plugin.server);""",
     """        if (!pluginDir)
            continue;
        if (process.env.PAAS_PLUGIN_LAZY !== '0' && !paasKeepAlive(plugin.name, pluginDir))
            continue; // started on its first request
        try {
            await startPluginServer(plugin.name, pluginDir, plugin.server);"""),
    ("plugins.routes.js", "import express from 'express';\n",
     "import express from 'express';\nimport { paasTrackPluginRequest } from './plugin-process.service.js';\n"),
    ("plugins.routes.js",
     "            const { port, secrets } = await service.prepareRpc(routeParameter(req.params.name));\n",
     "            const { port, secrets } = await service.prepareRpc(routeParameter(req.params.name));\n"
     "            res.on('close', paasTrackPluginRequest(routeParameter(req.params.name)));\n"),
]


def patch(directory):
    """Returns the files changed; raises LookupError (nothing written) when upstream text is missing."""
    texts, missing = {}, []
    for name, old, new in REPLACEMENTS:
        if name not in texts:
            texts[name] = open(os.path.join(directory, name), encoding="utf-8").read()
        s = texts[name]
        if new in s:
            continue
        if new is HELPERS and MARK in s:   # an older version of the helpers: replaced by this one
            texts[name] = OLD_HELPERS.sub(lambda m: HELPERS, s, count=1)
            continue
        if s.count(old) != 1:
            missing.append(f"{name}: {old.strip().splitlines()[0][:70]}")
            continue
        texts[name] = s.replace(old, new, 1)
    if missing:
        raise LookupError("; ".join(missing))
    changed = []
    for name, s in texts.items():
        p = os.path.join(directory, name)
        if open(p, encoding="utf-8").read() != s:
            open(p, "w", encoding="utf-8").write(s)
            changed.append(name)
    return changed


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    try:
        changed = patch(sys.argv[1])
    except (LookupError, OSError) as e:
        sys.exit(f"lazy tab servers: WARNING not applied, upstream text not found in {sys.argv[1]} "
                 f"(update ui/build/brand/lazy_plugins.py): {e}")
    print("lazy tab servers: " + (f"patched {', '.join(changed)} in " if changed else "already in ") + sys.argv[1])
