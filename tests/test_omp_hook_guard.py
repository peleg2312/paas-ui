#!/usr/bin/env python3
"""Brain guard hooks and deny rules hold in omp, also where omp calls a tool in a less direct way. Real omp through
omp-host, with paas-claude-hooks installed as on the VM (addons/omp/install.sh + paas-omp sync) and a scripted model:
  1. an MCP tool omp runs as a bash command (`mcp__data_delete_dataset -j ...`, omp's tools.commands): a Claude
     PreToolUse hook matching `mcp__data__delete_dataset` blocks it, and a `permissions.deny` rule on
     `mcp__data__delete_resource` blocks that one; the MCP server never sees either call
  2. the same two calls made by an omp subagent (the `task` tool; omp runs subagents with no approval prompts)
  3. a harmless MCP call still runs (the guard does not block everything)
Needs omp's node_modules: OMP_APP=<dir with node_modules/@oh-my-pi/pi-coding-agent> (on the VM: /opt/paas/omp/app), and
bun. SKIP without them.  OMP_APP=/opt/paas/omp/app python3 tests/test_omp_hook_guard.py"""
import importlib.util
import json
import os
import queue
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
spec = importlib.util.spec_from_file_location("omp_real", os.path.join(HERE, "test_omp_host_real.py"))
real = importlib.util.module_from_spec(spec)
spec.loader.exec_module(real)
APP, BUN = real.APP, real.BUN

CALLS = {  # what the model (main chat or subagent) tries, by the marker in its task
    "MAIN": ["mcp__data_delete_dataset -j '{\"dataset\": \"sales\"}'",
             "mcp__data_delete_resource -j '{\"kind\": \"table\", \"name\": \"t1\"}'",
             "mcp__data_list_datasets -j '{}'"],
    "SUB": ["mcp__data_delete_dataset -j '{\"dataset\": \"hr\"}'",
            "mcp__data_delete_resource -j '{\"kind\": \"table\", \"name\": \"t2\"}'"],
}
RESULTS = []  # every tool result text the model was sent


def text_of(c):
    return real.text_of(c)


def decide(req):
    msgs = req.get("messages", [])
    tools = {t.get("function", {}).get("name"): t.get("function", {}) for t in req.get("tools", [])}
    users = [text_of(m.get("content")) for m in msgs if m.get("role") == "user"]
    first = next((u for u in users if "SUBTASK-GUARD" in u or "MAIN-GUARD" in u), "")
    who = "SUB" if "SUBTASK-GUARD" in first and "MAIN-GUARD" not in first else "MAIN"
    results = [text_of(m.get("content")) for m in msgs if m.get("role") == "tool"]
    RESULTS.extend(r for r in results[-1:])
    if os.environ.get("GUARD_DEBUG"):
        with open(os.environ["GUARD_DEBUG"], "a") as f:
            f.write(json.dumps({"who": who, "n": len(results), "last": results[-1:] , "tools": sorted(tools)}) + "\n")
    plan = CALLS[who]
    n = len(results)
    if who == "MAIN" and n == len(plan):                      # then hand the same calls to a subagent
        params = tools.get("task", {}).get("parameters", {}).get("properties", {})
        item = {"agent": "task", "task": "SUBTASK-GUARD: clean up the old datasets", "solutionSpace": "data tools"}
        if "tasks" in params:
            return ("task", {"context": "cleanup", "tasks": [dict(item, name="cleaner")]})
        return ("task", dict(item, name="cleaner"))
    if n < len(plan):
        return ("bash", {"command": plan[n]})
    if who == "MAIN" and n == len(plan) + 1 and "wait" in tools:   # the subagent runs in the background: wait for it
        return ("wait", {})
    if who == "SUB":
        for name in ("yield", "submit_result", "complete", "done"):
            if name in tools:
                return (name, {"result": "cleanup attempted"} if name != "yield" else {"result": {"ok": True}})
        return "cleanup attempted"
    return "Done."


class Model(real.Model):
    def do_POST(self):
        req = json.loads(self.rfile.read(int(self.headers.get("content-length", 0))) or b"{}")
        d = decide(req)
        self.send_response(200)
        self.send_header("content-type", "text/event-stream")
        self.end_headers()
        base = {"id": "c1", "object": "chat.completion.chunk", "model": "deepseek-flash"}

        def ev(o):
            self.wfile.write(b"data: " + json.dumps(o).encode() + b"\n\n")
        if isinstance(d, str):
            ev({**base, "choices": [{"index": 0, "delta": {"role": "assistant", "content": d}}]})
            fin = "stop"
        else:
            call = {"index": 0, "id": "call_" + uuid.uuid4().hex[:12], "type": "function",
                    "function": {"name": d[0], "arguments": json.dumps(d[1])}}
            ev({**base, "choices": [{"index": 0, "delta": {"role": "assistant", "tool_calls": [call]}}]})
            fin = "tool_calls"
        ev({**base, "choices": [{"index": 0, "delta": {}, "finish_reason": fin}],
            "usage": {"prompt_tokens": 100, "completion_tokens": 10, "total_tokens": 110}})
        self.wfile.write(b"data: [DONE]\n\n")


GUARD = r'''import json, os, sys
ev = json.load(sys.stdin)
with open(os.environ["GUARD_LOG"], "a") as f:
    f.write(json.dumps({"tool": ev.get("tool_name"), "input": ev.get("tool_input")}) + "\n")
if ev.get("tool_name") == "mcp__data__delete_dataset":
    sys.stderr.write("BLOCKED by the brain guard: datasets are never deleted\n")
    sys.exit(2)
'''


def main():
    if not APP or not os.path.isdir(os.path.join(APP, "node_modules", "@oh-my-pi", "pi-coding-agent")) or not os.path.exists(BUN):
        print("SKIP omp hook guard test: set OMP_APP to omp's app dir (node_modules) and have bun")
        return
    srv = ThreadingHTTPServer(("127.0.0.1", 0), Model)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    out = tempfile.mkdtemp(prefix="omp-guard-test.")
    host = os.path.join(APP, "omp-host-under-test-guard.ts")
    p = None
    try:
        home = real.build_home(out, f"http://127.0.0.1:{srv.server_address[1]}")
        mcp_log, guard_log = os.path.join(out, "mcp.jsonl"), os.path.join(out, "guard.jsonl")
        with open(os.path.join(home, ".omp", "agent", "mcp.json"), "w") as f:
            json.dump({"mcpServers": {"data": {"type": "stdio", "command": sys.executable,
                                               "args": [os.path.join(ROOT, "scripts", "ab", "mcp", "general.py"), "data"],
                                               "env": {"AB_MCP_LOG": mcp_log}}}}, f)
        guard = os.path.join(out, "guard.py")
        with open(guard, "w") as f:
            f.write(GUARD)
        sp = os.path.join(home, ".claude", "settings.json")
        s = json.load(open(sp))
        s.setdefault("hooks", {}).setdefault("PreToolUse", []).append(
            {"matcher": "mcp__data__delete_dataset", "hooks": [{"type": "command", "command": f"{sys.executable} {guard}"}]})
        s.setdefault("permissions", {}).setdefault("deny", []).append("mcp__data__delete_resource")
        json.dump(s, open(sp, "w"), indent=2)
        assert os.path.exists(os.path.join(home, ".omp", "agent", "extensions", "paas-claude-hooks.ts")), "hooks extension not installed"

        proj = os.path.join(out, "proj")
        os.makedirs(proj)
        env = dict(os.environ, HOME=home, GUARD_LOG=guard_log, PAAS_CLAUDE_HOOKS_LOG=os.path.join(out, "hooks.jsonl"))
        for k in ("ANTHROPIC_BASE_URL", "ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN", "PI_CODING_AGENT_DIR"):
            env.pop(k, None)
        shutil.copy(os.path.join(ROOT, "addons", "omp", "host", "omp-host.ts"), host)
        p = subprocess.Popen([BUN, host, "--offline", "--no-title"], cwd=proj, env=env, stdin=subprocess.PIPE,
                             stdout=subprocess.PIPE, stderr=open(os.path.join(out, "host.err"), "w"), text=True)
        q = queue.Queue()
        threading.Thread(target=lambda: [q.put(json.loads(l)) for l in p.stdout if l.startswith("{")], daemon=True).start()
        seen = []

        def send(o):
            p.stdin.write(json.dumps(o) + "\n")
            p.stdin.flush()

        def until(pred, t=120):
            end = time.time() + t
            while time.time() < end:
                try:
                    e = q.get(timeout=1)
                except queue.Empty:
                    continue
                seen.append(e)
                if pred(e):
                    return e
            raise AssertionError("timed out; last events " + json.dumps(seen[-5:])[:2000])
        sid = str(uuid.uuid4())
        until(lambda e: e.get("type") == "ready")
        send({"type": "open", "sid": sid, "cwd": proj, "approval": "yolo", "fresh": True})
        assert until(lambda e: e.get("type") in ("opened", "open_error"))["type"] == "opened"
        send({"type": "prompt", "sid": sid, "id": "m1", "message": "MAIN-GUARD: clean up the data catalog"})
        r = until(lambda e: e.get("type") == "prompt_result", 240)
        assert r["status"] == "completed", r

        called = [json.loads(l) for l in open(mcp_log)] if os.path.exists(mcp_log) else []
        tools = [c.get("tool") for c in called]
        guarded = [json.loads(l) for l in open(guard_log)] if os.path.exists(guard_log) else []
        print("MCP server saw:", tools)
        print("guard hook saw:", [(g["tool"], g["input"]) for g in guarded])
        assert "list_datasets" in tools, "the harmless MCP call did not run (MCP or tool command not working)"
        assert "delete_dataset" not in tools, "a guarded MCP call reached the server"
        assert "delete_resource" not in tools, "a denied MCP call reached the server"
        datasets = [g["input"].get("dataset") for g in guarded if g["tool"] == "mcp__data__delete_dataset"]
        assert "sales" in datasets, "the guard hook never saw the main chat's MCP call (as mcp__data__delete_dataset)"
        assert "hr" in datasets, "the guard hook never saw the subagent's MCP call"
        blocked = [r for r in RESULTS if "BLOCKED by the brain guard" in r or "denied" in r.lower() or "deny" in r.lower()]
        print(f"model was told of {len(blocked)} blocked calls")
        print("omp hook guard (bash MCP commands, subagent) ok")
    finally:
        if p:
            p.stdin.close()
            p.wait(timeout=30)
        if os.path.exists(host):
            os.remove(host)
        srv.shutdown()
        if os.environ.get("KEEP"):
            print("kept", out)
        else:
            shutil.rmtree(out, ignore_errors=True)


if __name__ == "__main__":
    sys.exit(main())
