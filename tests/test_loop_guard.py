#!/usr/bin/env python3
"""addons/omp/extensions/paas-loop-guard.ts: identical tool calls are counted per reply (same tool, same arguments,
key order ignored), the model gets one note at `warn`, the reply is stopped at `stop`; and the install switch.
With omp itself (/opt/paas/omp, or $PAAS_TEST_OMP_DIR = an unpacked omp bundle dir holding bun and app/), a real
headless omp runs against a mock OpenAI server that answers every request with the same call (`bash "."`, then a
tool that does not exist): the 4th request carries the note and no 7th request is made. Without Bun the TypeScript
parts are skipped and only the install checks run. Python 3.9 standard library."""
import http.server
import json
import os
import shutil
import subprocess
import sys
import tempfile
import threading

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
EXT = os.path.join(REPO, "addons", "omp", "extensions", "paas-loop-guard.ts")

UNIT = r"""
import * as G from %(ext)s;
const out: Record<string, unknown> = {};
const c = new G.LoopCounter(3, 6);
const actions: string[] = [];
for (let i = 0; i < 7; i++) actions.push(c.add("bash", i %% 2 ? { command: ".", timeout: 5 } : { timeout: 5, command: "." }).action);
out.actions = actions;
const other = new G.LoopCounter(3, 6);
// two calls taking turns still count each one
const alt: string[] = [];
for (let i = 0; i < 6; i++) alt.push(other.add(i %% 2 ? "read" : "bash", { path: "." }).action);
out.alt = alt;
const off = new G.LoopCounter(3, 0);
out.neverStop = Array.from({ length: 10 }, () => off.add("run", {}).action).filter(a => a === "stop").length;
out.describe = G.describeCall("bash", { command: "." });
out.describeEmpty = G.describeCall("run", {});
out.note = G.warnNote('bash {"command":"."}', 3, "bash: .: filename argument required");
console.log(JSON.stringify(out));
"""


def find_bun():
    for c in (os.environ.get("PAAS_TEST_BUN"), "/opt/paas/omp/bun", shutil.which("bun"), os.path.expanduser("~/.bun/bin/bun")):
        if c and os.path.isfile(c) and os.access(c, os.X_OK):
            return c
    return None


def find_omp():
    for d in (os.environ.get("PAAS_TEST_OMP_DIR"), "/opt/paas/omp"):
        if d and os.path.isfile(os.path.join(d, "bun")) and os.path.isfile(os.path.join(d, "app", "node_modules", ".bin", "omp")):
            return d
    return None


def check_install(fails):
    inst = open(os.path.join(REPO, "addons", "omp", "install.sh")).read()
    if '"loop-guard = on|' not in inst:
        fails.append("install.sh: no loop-guard = on switch in extensions.conf")
    if '"efforts": ["low", "high", "max"]' not in inst:
        fails.append("install.sh: the DeepSeek model gets no low/high/max thinking ladder")


def unit(bun, fails):
    d = tempfile.mkdtemp()
    try:
        p = os.path.join(d, "t.ts")
        with open(p, "w") as f:
            f.write(UNIT % {"ext": json.dumps(EXT)})
        r = subprocess.run([bun, p], capture_output=True, text=True, timeout=120)
        if r.returncode != 0:
            fails.append("unit script failed: " + r.stderr[-800:])
            return
        out = json.loads(r.stdout.strip().splitlines()[-1])
    finally:
        shutil.rmtree(d, ignore_errors=True)
    if out["actions"] != ["none", "none", "warn", "none", "none", "stop", "none"]:
        fails.append(f"same call 7 times (keys in another order): {out['actions']}")
    if out["alt"] != ["none", "none", "none", "none", "warn", "warn"]:
        fails.append(f"two calls taking turns: {out['alt']}")
    if out["neverStop"] != 0:
        fails.append("stop = 0 still stopped")
    if out["describe"] != 'bash {"command":"."}' or out["describeEmpty"] != "run (no arguments)":
        fails.append(f"describeCall: {out['describe']!r} {out['describeEmpty']!r}")
    if "3 times" not in out["note"] or "filename argument required" not in out["note"] or "Do not call it again" not in out["note"]:
        fails.append(f"warn note: {out['note']!r}")


def e2e(omp_dir, fails):
    """A real omp against a model that repeats one call forever."""
    for mode in ("bash", "run"):
        seen = []

        class H(http.server.BaseHTTPRequestHandler):
            protocol_version = "HTTP/1.1"

            def do_POST(self):
                body = json.loads(self.rfile.read(int(self.headers.get("content-length", 0))))
                seen.append(sum("paas-loop-guard" in json.dumps(m) for m in body.get("messages", [])))
                n = len(seen)
                name, args = ("bash", {"command": "."}) if mode == "bash" else ("run", {"path": "."})
                chunks = [
                    {"choices": [{"index": 0, "delta": {"role": "assistant", "content": "", "reasoning_content": "again"}}]},
                    {"choices": [{"index": 0, "delta": {"tool_calls": [{"index": 0, "id": f"call_{n}", "type": "function",
                                                                          "function": {"name": name, "arguments": json.dumps(args)}}]}}]},
                    {"choices": [{"index": 0, "delta": {}, "finish_reason": "tool_calls"}],
                     "usage": {"prompt_tokens": 1000, "completion_tokens": 10, "total_tokens": 1010}},
                ]
                data = "".join("data: %s\n\n" % json.dumps(dict(c, id="x", object="chat.completion.chunk", created=1, model="m"))
                               for c in chunks) + "data: [DONE]\n\n"
                self.send_response(200)
                self.send_header("content-type", "text/event-stream")
                self.send_header("content-length", str(len(data)))
                self.end_headers()
                self.wfile.write(data.encode())

            def do_GET(self):
                self.send_response(404)
                self.send_header("content-length", "0")
                self.end_headers()

            def log_message(self, *a):
                pass

        srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), H)
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        home = tempfile.mkdtemp()
        try:
            agent = os.path.join(home, ".omp", "agent")
            os.makedirs(os.path.join(agent, "extensions"))
            shutil.copy(EXT, os.path.join(agent, "extensions"))
            with open(os.path.join(agent, "models.yml"), "w") as f:
                json.dump({"providers": {"litellm": {"type": "litellm", "baseUrl": f"http://127.0.0.1:{srv.server_port}/v1", "apiKey": "k",
                           "models": [{"id": "m", "reasoning": True, "contextWindow": 131072, "maxTokens": 8192,
                                       "compat": {"reasoningContentField": "reasoning_content", "requiresReasoningContentForToolCalls": True,
                                                  "requiresAssistantContentForToolCalls": True, "supportsToolChoice": False}}]}}}, f)
            with open(os.path.join(agent, "config.yml"), "w") as f:
                json.dump({"modelRoles": {"default": "litellm/m"}, "models": {"offline": True},
                           "startup": {"checkUpdate": False, "setupWizard": False, "quiet": True}, "tools": {"approvalMode": "yolo"}}, f)
            env = {**os.environ, "HOME": home, "NO_PROXY": "127.0.0.1", "no_proxy": "127.0.0.1", "PAAS_OMP_ETC": home}
            subprocess.run([os.path.join(omp_dir, "bun"), os.path.join(omp_dir, "app", "node_modules", ".bin", "omp"), "-p", "--mode", "json",
                            "--offline", "--no-title", "--yolo", "look around"], cwd=home, env=env, stdin=subprocess.DEVNULL,
                           capture_output=True, text=True, timeout=180)
        finally:
            srv.shutdown()
            shutil.rmtree(home, ignore_errors=True)
        if len(seen) != 6:
            fails.append(f"{mode}: the model was asked {len(seen)} times, not 6 (the 6th identical call stops the reply)")
        elif seen[:3] != [0, 0, 0] or not all(seen[3:]):
            fails.append(f"{mode}: loop notes per request {seen} (expected none before the 4th request, then one)")
        else:
            print(f"e2e {mode}: requests 1-3 plain, 4-6 carry the note, no 7th request")


def main():
    fails = []
    check_install(fails)
    bun = find_bun()
    if not bun:
        print("skip: no Bun for the TypeScript parts (install checks ran)")
    else:
        unit(bun, fails)
        omp_dir = find_omp()
        if omp_dir:
            e2e(omp_dir, fails)
        else:
            print("no omp bundle: end-to-end run skipped")
    if fails:
        print("FAIL:\n  " + "\n  ".join(fails))
        sys.exit(1)
    print("ok: loop guard")


if __name__ == "__main__":
    main()
