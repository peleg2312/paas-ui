#!/usr/bin/env python3
"""omp-host with real omp: the web UI's Plan mode (omp's own plan mode, the plan dialog and both answers) and
editing a sent message (rewind past it, the model sees the new text).
A scripted model (OpenAI chat completions, as LiteLLM serves it) writes local://fix-plan.md and runs `propose fix`;
  approve: the dialog carries the plan, nothing is built before the answer, the plan is built in the same turn;
  refine:  omp-host's answer keeps plan mode on (with the note), the model proposes again, then it is approved.
Needs omp's node_modules: OMP_APP=<dir with node_modules/@oh-my-pi/pi-coding-agent> (on the VM: /opt/paas/omp/app),
and bun (OMP_BUN, else bun on PATH). SKIP without them.
  OMP_APP=/opt/paas/omp/app python3 tests/test_omp_host_real.py"""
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
APP = os.environ.get("OMP_APP", "")
BUN = os.environ.get("OMP_BUN") or shutil.which("bun") or os.path.expanduser("~/.bun/bin/bun")
PLAN = "# Fix pool latency\n\n1. Read the alert on pool p1\n2. Write fixed.txt with the result\n"
SEEN = []  # what the model was sent: (plan mode on, tool results since the last user message)
USERS = []  # the people's messages in each request (edit test)


def text_of(c):
    if isinstance(c, list):
        return "".join(p.get("text", "") for p in c if isinstance(p, dict))
    return c if isinstance(c, str) else ""


def decide(req):
    msgs = req.get("messages", [])
    last_user = max((i for i, m in enumerate(msgs) if m.get("role") == "user"), default=0)
    results = [text_of(m.get("content")) for m in msgs[last_user + 1:] if m.get("role") == "tool"]
    planning = any("Plan mode active." in text_of(m.get("content")) for m in msgs)
    SEEN.append((planning, results))
    USERS.append([text_of(m.get("content")) for m in msgs if m.get("role") == "user"])
    if not results:
        return ("write", {"path": "local://fix-plan.md", "content": PLAN}) if planning else "Done."
    last = results[-1]
    if "Plan approved" in last:
        return ("bash", {"command": "echo built > fixed.txt"})
    if "not approved" in last:
        return ("write", {"path": "local://fix-plan.md", "content": PLAN + "3. Roll back if latency grows\n"})
    if last.startswith("Successfully wrote") and planning:
        return ("bash", {"command": "propose fix"})
    return "Done."


class Model(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def do_GET(self):
        body = json.dumps({"data": [{"id": "deepseek-flash", "object": "model"}]}).encode()
        self.send_response(200)
        self.send_header("content-type", "application/json")
        self.send_header("content-length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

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


def build_home(out, url):
    """A person's omp home as the VM builds it (scripts/ab-engines.py build_mock_base: install.sh + paas-omp sync)."""
    import importlib.util
    spec = importlib.util.spec_from_file_location("ab", os.path.join(ROOT, "scripts", "ab-engines.py"))
    ab = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(ab)
    stub = os.path.join(out, "launcher")
    os.makedirs(stub)
    os.symlink(BUN, os.path.join(stub, "bun"))
    with open(os.path.join(stub, "omp"), "w") as f:
        f.write(f"#!/bin/sh\nexec {stub}/bun {APP}/node_modules/@oh-my-pi/pi-coding-agent/src/cli.ts \"$@\"\n")
    os.chmod(os.path.join(stub, "omp"), 0o755)
    a = {"out": out, "mock_url": url, "omp_bin": os.path.join(stub, "omp"),
         "mcp_log": os.path.join(out, "mcp.log"), "hook_log": os.path.join(out, "hook.log")}
    home = ab.build_mock_base(a)
    with open(os.path.join(home, ".omp", "agent", "mcp.json"), "w") as f:
        f.write('{"mcpServers":{}}\n')
    return home


def run(home, out, answer):
    proj = os.path.join(out, "proj-" + answer)
    os.makedirs(proj)
    env = dict(os.environ, HOME=home)
    for k in ("ANTHROPIC_BASE_URL", "ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN", "PI_CODING_AGENT_DIR"):
        env.pop(k, None)
    host = os.path.join(APP, "omp-host-under-test.ts")
    shutil.copy(os.path.join(ROOT, "addons", "omp", "host", "omp-host.ts"), host)
    p = subprocess.Popen([BUN, host, "--offline", "--no-title"], cwd=proj, env=env, stdin=subprocess.PIPE,
                         stdout=subprocess.PIPE, stderr=open(os.path.join(out, answer + ".err"), "w"), text=True)
    q = queue.Queue()
    threading.Thread(target=lambda: [q.put(json.loads(l)) for l in p.stdout if l.startswith("{")], daemon=True).start()
    seen = []

    def send(o):
        p.stdin.write(json.dumps(o) + "\n")
        p.stdin.flush()

    def until(pred, t=90):
        end = time.time() + t
        while time.time() < end:
            try:
                e = q.get(timeout=1)
            except queue.Empty:
                continue
            seen.append(e)
            if pred(e):
                return e
        raise AssertionError(f"{answer}: timed out; last events {json.dumps(seen[-5:])[:2000]}")

    def plan_dialog(e):
        return e.get("type") == "extension_ui_request" and e.get("method") == "select" and e.get("plan")
    try:
        sid = str(uuid.uuid4())
        until(lambda e: e.get("type") == "ready")
        send({"type": "open", "sid": sid, "cwd": proj, "approval": "yolo", "fresh": True})
        assert until(lambda e: e.get("type") in ("opened", "open_error"))["type"] == "opened"
        send({"type": "prompt", "sid": sid, "id": "m1", "message": "Pool p1 is slow. Plan the fix.", "plan": True})
        d = until(plan_dialog)
        assert d["plan"]["content"] == PLAN and d["plan"]["path"] == "local://fix-plan.md", d
        assert d["options"] == ["Approve and build", "Keep planning"], d["options"]
        assert not os.path.exists(os.path.join(proj, "fixed.txt")), "built before approval"
        if answer == "refine":
            send({"type": "extension_ui_response", "sid": sid, "id": d["id"], "value": d["options"][1],
                  "note": "add a rollback step"})
            d = until(plan_dialog)
            assert "Roll back" in d["plan"]["content"], d["plan"]
            refused = [r for _, rs in SEEN for r in rs if "not approved" in r]
            assert refused and "add a rollback step" in refused[-1], refused
        send({"type": "extension_ui_response", "sid": sid, "id": d["id"], "value": d["options"][0]})
        r = until(lambda e: e.get("type") == "prompt_result")
        assert r["status"] == "completed", r
        assert os.path.exists(os.path.join(proj, "fixed.txt")), "plan not built after approval"
        # the next message without Plan: plan mode stays off
        SEEN.clear()
        send({"type": "prompt", "sid": sid, "id": "m2", "message": "thanks", "plan": False})
        until(lambda e: e.get("type") == "prompt_result")
        assert SEEN and not any(planning for planning, _ in SEEN), SEEN
    finally:
        p.stdin.close()
        p.wait(timeout=30)
        os.remove(host)
    print(f"omp plan mode ({answer}) ok")


def run_edit(home, out):
    """Edit a sent message: omp-host rewinds past it, and the model sees the new text instead of the old one."""
    proj = os.path.join(out, "proj-edit")
    os.makedirs(proj)
    env = dict(os.environ, HOME=home)
    for k in ("ANTHROPIC_BASE_URL", "ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN", "PI_CODING_AGENT_DIR"):
        env.pop(k, None)
    host = os.path.join(APP, "omp-host-under-test.ts")
    shutil.copy(os.path.join(ROOT, "addons", "omp", "host", "omp-host.ts"), host)
    p = subprocess.Popen([BUN, host, "--offline", "--no-title"], cwd=proj, env=env, stdin=subprocess.PIPE,
                         stdout=subprocess.PIPE, stderr=open(os.path.join(out, "edit.err"), "w"), text=True)
    q = queue.Queue()
    threading.Thread(target=lambda: [q.put(json.loads(l)) for l in p.stdout if l.startswith("{")], daemon=True).start()

    def send(o):
        p.stdin.write(json.dumps(o) + "\n")
        p.stdin.flush()

    def until(pred, t=60):
        end = time.time() + t
        while time.time() < end:
            try:
                e = q.get(timeout=1)
            except queue.Empty:
                continue
            if pred(e):
                return e
        raise AssertionError("edit: timed out")
    try:
        sid = str(uuid.uuid4())
        until(lambda e: e.get("type") == "ready")
        send({"type": "open", "sid": sid, "cwd": proj, "approval": "yolo", "fresh": True})
        opened = until(lambda e: e.get("type") in ("opened", "open_error"))
        assert opened["type"] == "opened", opened
        for i, text in enumerate(["is pool p1 healthy?", "and pool p2?"]):
            send({"type": "prompt", "sid": sid, "id": f"m{i}", "message": text})
            assert until(lambda e: e.get("type") == "prompt_result")["status"] == "completed"
        entries = [json.loads(l) for l in open(opened["sessionFile"]) if l.strip()]
        users = [e for e in entries if e.get("type") == "message" and e["message"].get("role") == "user"]
        second = next(e for e in users if "pool p2" in json.dumps(e["message"]["content"]))
        USERS.clear()
        send({"type": "prompt", "sid": sid, "id": "m2", "message": "and pool p3?", "editFrom": second["id"]})
        r = until(lambda e: e.get("type") == "prompt_result")
        assert r["status"] == "completed", r
        sent = " | ".join(USERS[-1])
        assert "pool p1" in sent and "pool p3" in sent and "pool p2" not in sent, sent
        # the edited first message: the conversation starts over in the same session
        first = next(e for e in users if "pool p1" in json.dumps(e["message"]["content"]))
        send({"type": "prompt", "sid": sid, "id": "m3", "message": "is pool p9 healthy?", "editFrom": first["id"]})
        assert until(lambda e: e.get("type") == "prompt_result")["status"] == "completed"
        sent = " | ".join(USERS[-1])
        assert "pool p9" in sent and "pool p1" not in sent and "pool p3" not in sent, sent
        # an id that is no user message: an error, and nothing is sent
        n = len(USERS)
        send({"type": "prompt", "sid": sid, "id": "m4", "message": "x", "editFrom": "nope"})
        r = until(lambda e: e.get("type") == "prompt_result")
        assert r["status"] == "error" and "Could not edit" in r["error"]["message"] and len(USERS) == n, r
    finally:
        p.stdin.close()
        p.wait(timeout=30)
        os.remove(host)
    print("omp edit message ok")


def main():
    if not APP or not os.path.isdir(os.path.join(APP, "node_modules", "@oh-my-pi", "pi-coding-agent")) or not os.path.exists(BUN):
        print("SKIP omp plan host test: set OMP_APP to omp's app dir (node_modules) and have bun")
        return
    srv = ThreadingHTTPServer(("127.0.0.1", 0), Model)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    out = tempfile.mkdtemp(prefix="omp-plan-test.")
    try:
        home = build_home(out, f"http://127.0.0.1:{srv.server_address[1]}")
        for answer in ("approve", "refine"):
            SEEN.clear()
            run(home, out, answer)
        run_edit(home, out)
    finally:
        srv.shutdown()
        shutil.rmtree(out, ignore_errors=True)


if __name__ == "__main__":
    sys.exit(main())
