#!/usr/bin/env python3
"""F17: the gate's idle stop and `paas-user refresh` must not kill an omp reply. omp-host keeps a busy marker
(~/.omp/run/busy-<pid>) only while a prompt runs; paas-user's omp_busy (and the gate's ompBusy, gate.js --self-test)
count a marker only when its pid is a live omp-host of that uid.
  1. omp-host.ts under Bun with omp's modules stubbed: no marker idle, a marker during a prompt, none after it,
     a dead host's marker removed at start, none after stdin closes (SKIP of this part without bun).
  2. paas-user's omp_busy against a fake /proc."""
import json
import os
import re
import shutil
import subprocess
import tempfile
import time

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
T = tempfile.mkdtemp(prefix="omp-busy-test.")

STUBS = {
    "cli/args.ts": "export function parseArgs(a: string[]) { return { args: a }; }\n",
    "main.ts": """
export async function runRootCommand(_p: any, _r: any, hooks: any) {
  const factory = async (cwd: string) => ({ session: {
    sessionId: "s1", sessionFile: cwd + "/s1.jsonl", settings: {},
    sessionManager: { ensureOnDisk: async () => {} },
    newSession: async () => {}, switchSession: async () => true, setThinkingLevel() {},
    subscribe() { return () => {}; },
    async prompt(_m: string) {
      if (_m === "refused") throw new Error('403 {"type":"error","error":{"type":"permission_error","message":"client not allowed: not_whitelisted"}}');
      const gate = process.env.STUB_RELEASE as string;
      const fs = await import("node:fs");
      while (!fs.existsSync(gate)) await new Promise((r) => setTimeout(r, 20));
    },
    async waitForIdle() {}, async abort() {}, async dispose() {},
  } });
  await hooks.runAcpMode(factory);
}
""",
    "sdk.ts": "export async function createAgentSession() { return {}; }\n",
    "session/session-listing.ts": "export async function resolveResumeTarget() { return undefined; }\n",
    "tools/settings.ts": "export const cfgToolsApprovalMode = { override() {} };\n",
    # F15: omp-host re-reads the person's config when models.yml/config.yml change; the stub logs each reload
    "config/settings.ts": """
import * as fs from "node:fs";
export class Settings {
  static get instance() {
    return { async reloadFromDisk() { fs.appendFileSync(process.env.STUB_RELOADS as string, "reload\\n"); } };
  }
}
""",
    "modes/runtime-init.ts": "export async function initializeExtensions() {}\n",
    "plan-mode/plan-files.ts": "export async function readPlanFile() { return null; }\n",
    "modes/rpc/rpc-session-events.ts": "export class RpcSessionEventForwarder { constructor(_o: any) {} setFilter() {} forward() {} }\n",
    "modes/rpc/rpc-mode.ts": """
export class RpcPendingExtensionRequests { get(_id: string) { return undefined; } rejectAll(_r: string) {} }
const no = async () => undefined;
export const requestRpcAskDialog = no, requestRpcDialog = no, requestRpcEditor = no, requestRpcFormDialog = no,
  requestRpcInput = no, requestRpcSelect = no;
""",
}


def host_part():
    bun = shutil.which("bun") or os.path.expanduser("~/.bun/bin/bun")
    if not os.access(bun, os.X_OK):
        print("omp-host part skipped (no bun)")
        return
    app = os.path.join(T, "app")
    pkg = os.path.join(app, "node_modules", "@oh-my-pi", "pi-coding-agent")
    for rel, text in STUBS.items():
        os.makedirs(os.path.dirname(os.path.join(pkg, rel)), exist_ok=True)
        open(os.path.join(pkg, rel), "w").write(text)
    open(os.path.join(pkg, "package.json"), "w").write('{"name":"@oh-my-pi/pi-coding-agent","type":"module"}')
    utils = os.path.join(app, "node_modules", "@oh-my-pi", "pi-utils")
    os.makedirs(utils)
    open(os.path.join(utils, "package.json"), "w").write('{"name":"@oh-my-pi/pi-utils","type":"module","main":"index.ts"}')
    open(os.path.join(utils, "index.ts"), "w").write("export function getAgentDir() { return process.env.STUB_AGENT as string; }\n")
    agent, reloads = os.path.join(T, "agent"), os.path.join(T, "reloads")
    os.makedirs(agent)
    open(os.path.join(agent, "config.yml"), "w").write("{}\n")
    shutil.copy(os.path.join(ROOT, "addons", "omp", "host", "omp-host.ts"), os.path.join(app, "omp-host.ts"))
    run_dir = os.path.join(T, "run")
    os.makedirs(run_dir)
    open(os.path.join(run_dir, "busy-999999"), "w").write("999999\n")   # a crashed host's marker
    release = os.path.join(T, "release")
    # the launcher's `paas-omp route -q`, stubbed: logs each run
    route, route_log, route_cmd = os.path.join(T, "route.json"), os.path.join(T, "route-runs"), os.path.join(T, "paas-omp")
    open(route, "w").write('{"omp": {"via_headroom": true}}\n')
    open(route_cmd, "w").write(f"#!/bin/sh\necho \"$*\" >> {route_log}\n")
    os.chmod(route_cmd, 0o755)
    env = dict(os.environ, OMP_HOST_BUSY_DIR=run_dir, STUB_RELEASE=release, STUB_AGENT=agent, STUB_RELOADS=reloads,
               PAAS_KIT_ROUTE=route, PAAS_OMP_SYNC=route_cmd)
    p = subprocess.Popen([bun, os.path.join(app, "omp-host.ts")], cwd=app, env=env, text=True,
                         stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE)

    def frame(want):
        while True:
            line = p.stdout.readline()
            assert line, "omp-host ended: " + p.stderr.read()
            f = json.loads(line)
            if f.get("type") == want:
                return f

    def send(cmd):
        p.stdin.write(json.dumps(cmd) + "\n")
        p.stdin.flush()

    try:
        pid = frame("ready")["pid"]
        marker = os.path.join(run_dir, f"busy-{pid}")
        assert not os.path.exists(os.path.join(run_dir, "busy-999999")), "a dead host's marker is removed at start"
        send({"type": "open", "sid": "c1", "cwd": T, "fresh": True})
        frame("opened")
        assert not os.path.exists(marker), "an idle host has no busy marker"
        send({"type": "prompt", "sid": "c1", "id": "m1", "message": "hi"})
        for _ in range(250):
            if os.path.exists(marker):
                break
            time.sleep(0.02)
        assert os.path.exists(marker), "busy marker while the prompt runs"
        assert open(marker).read().strip() == str(pid)
        open(release, "w").close()
        assert frame("prompt_result")["status"] == "completed"
        assert not os.path.exists(marker), "marker gone once no prompt runs"
        # F15: unchanged files, no reload; a model switch rewrote config.yml: the next open reloads, once
        send({"type": "open", "sid": "c2", "cwd": T, "fresh": True})
        frame("opened")
        assert not os.path.exists(reloads), "no reload while the files are unchanged"
        open(os.path.join(agent, "config.yml"), "w").write('{"modelRoles": {"default": "litellm/other"}}\n')
        send({"type": "open", "sid": "c3", "cwd": T, "fresh": True})
        frame("opened")
        send({"type": "open", "sid": "c4", "cwd": T, "fresh": True})
        frame("opened")
        assert open(reloads).read() == "reload\n", open(reloads).read()
        # Headroom switched off (route.json rewritten): the next open runs `paas-omp route -q` once, the one after does not
        assert not os.path.exists(route_log), "no route run while route.json is unchanged"
        time.sleep(0.05)
        open(route, "w").write('{"omp": {"via_headroom": false}}\n')
        send({"type": "open", "sid": "c5", "cwd": T, "fresh": True})
        frame("opened")
        send({"type": "open", "sid": "c6", "cwd": T, "fresh": True})
        frame("opened")
        assert open(route_log).read() == "route -q\n", open(route_log).read()
        # a gateway that admits only Claude Code: the refusal says so and what to do, with the gateway's words kept
        send({"type": "prompt", "sid": "c5", "id": "m9", "message": "refused"})
        r = frame("prompt_result")
        msg = r["error"]["message"]
        assert r["status"] == "error" and "admits only Claude Code" in msg and "openai-upstream" in msg and msg.endswith("not_whitelisted\"}}"), msg
        # a second prompt, and stdin closing while it runs: the marker goes with the process
        os.unlink(release)
        send({"type": "prompt", "sid": "c1", "id": "m2", "message": "again"})
        for _ in range(250):
            if os.path.exists(marker):
                break
            time.sleep(0.02)
        assert os.path.exists(marker)
        open(release, "w").close()
        p.stdin.close()
        p.wait(timeout=20)
        assert not os.path.exists(marker), "marker gone after exit"
    finally:
        if p.poll() is None:
            p.kill()
    print("omp-host busy marker ok")


def paas_user_part():
    src = open(os.path.join(ROOT, "server", "paas-user")).read()
    fn = re.search(r"^omp_busy\(\) \{\n.*?^\}\n", src, re.S | re.M).group(0)
    proc, d = os.path.join(T, "proc"), os.path.join(T, "home-run")
    os.makedirs(d)

    def ps(pid, argv):
        os.makedirs(os.path.join(proc, str(pid)), exist_ok=True)
        open(os.path.join(proc, str(pid), "cmdline"), "w").write("\0".join(argv) + "\0")

    ps(101, ["/opt/paas/omp/bun", "/opt/paas/omp/app/omp-host.ts", "--offline", "--no-title"])
    ps(102, ["/usr/bin/sleep", "100"])
    uid = os.getuid()

    def busy(u=uid, dirpath=d):
        r = subprocess.run(["sh", "-c", fn + 'omp_busy "$1" "$2" "$3"', "sh", dirpath, str(u), proc])
        return r.returncode == 0

    assert not busy(), "no marker: idle"
    assert not busy(dirpath=os.path.join(T, "nothing")), "no folder"
    assert not busy(u=""), "no uid"
    open(os.path.join(d, "busy-999"), "w").write("999\n")
    assert not busy(), "dead pid"
    open(os.path.join(d, "busy-102"), "w").write("102\n")
    assert not busy(), "pid reused by another program"
    open(os.path.join(d, "busy-101"), "w").write("101\n")
    assert busy(), "live omp-host with a marker"
    assert not busy(u=uid + 1), "another uid's process"
    print("paas-user omp_busy ok")


try:
    paas_user_part()
    host_part()
finally:
    shutil.rmtree(T, ignore_errors=True)
