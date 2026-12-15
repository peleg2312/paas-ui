#!/usr/bin/env python3
"""A brain's note-writing hooks run in omp web chats and push the notes to the brain's git repo, as in Claude Code.
Real omp through omp-host, paas-claude-hooks installed as on the VM, a scripted model. The brain is a git clone of a
bare remote that is also a directory marketplace with one plugin; its hooks/hooks.json (enabled through Claude's
enabledPlugins, nothing omp-specific) has:
  SessionStart  records cwd and env (HOME, CLAUDE_PROJECT_DIR, CLAUDE_PLUGIN_ROOT, PAAS_ENGINE, the person's git name)
  PostToolUse   appends the tool to notes/<session>.md
  Stop          appends a line, git commit + git push            (after each answer)
  SessionEnd    appends a line, git commit + git push            (when the chat closes: idle stop, UI close)
SessionStart runs once per chat with the chat's id (omp-host first makes the session, then gives it the chat's id), and a
spare session that never became a chat runs no hook.
Checks that the remote gets both pushes with the person's git identity, and that each hook ran in the chat folder.
OMP_APP=<dir with node_modules/@oh-my-pi/pi-coding-agent> python3 tests/test_omp_notes_hooks.py   (SKIP without it)"""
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
from http.server import ThreadingHTTPServer

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
spec = importlib.util.spec_from_file_location("omp_real", os.path.join(HERE, "test_omp_host_real.py"))
real = importlib.util.module_from_spec(spec)
spec.loader.exec_module(real)
APP, BUN = real.APP, real.BUN


def decide(req):
    msgs = req.get("messages", [])
    if not any(m.get("role") == "tool" for m in msgs):
        return ("bash", {"command": "echo checking the array"})
    return "The array is healthy."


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


NOTE = r'''import json, os, subprocess, sys
event = sys.argv[1]
ev = json.load(sys.stdin)
brain = os.environ["CLAUDE_PLUGIN_ROOT"].rsplit("/plugins/", 1)[0]
git = lambda *a: subprocess.run(["git", "-C", brain, *a], capture_output=True, text=True)
with open(os.environ["NOTES_LOG"], "a") as f:
    f.write(json.dumps({"event": event, "source": ev.get("source"), "sid": ev.get("session_id"), "cwd": os.getcwd(), "home": os.environ.get("HOME"),
                        "project": os.environ.get("CLAUDE_PROJECT_DIR"), "engine": os.environ.get("PAAS_ENGINE"),
                        "plugin_root": os.environ.get("CLAUDE_PLUGIN_ROOT"),
                        "git_name": git("config", "user.name").stdout.strip()}) + "\n")
if event == "SessionStart":
    sys.exit(0)
note = os.path.join(brain, "notes", ev.get("session_id", "x") + ".md")
os.makedirs(os.path.dirname(note), exist_ok=True)
with open(note, "a") as f:
    f.write(f"- {event}: {ev.get('tool_name') or ev.get('last_assistant_message') or ev.get('reason') or ''}\n")
if event in ("Stop", "SessionEnd"):
    git("add", "notes")
    c = git("commit", "-qm", f"notes: {event}")
    p = git("push", "-q", "origin", "HEAD:main")
    with open(os.environ["NOTES_LOG"], "a") as f:
        f.write(json.dumps({"event": event + "-push", "commit": c.returncode, "push": p.returncode, "err": p.stderr[-300:]}) + "\n")
'''


def sh(*a, cwd=None, env=None):
    subprocess.run(a, cwd=cwd, env=env, check=True, capture_output=True)


def main():
    if not APP or not os.path.isdir(os.path.join(APP, "node_modules", "@oh-my-pi", "pi-coding-agent")) or not os.path.exists(BUN):
        print("SKIP omp notes hooks test: set OMP_APP to omp's app dir (node_modules) and have bun")
        return
    srv = ThreadingHTTPServer(("127.0.0.1", 0), Model)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    out = tempfile.mkdtemp(prefix="omp-notes-test.")
    host = os.path.join(APP, "omp-host-under-test-notes.ts")
    p = None
    try:
        home = real.build_home(out, f"http://127.0.0.1:{srv.server_address[1]}")
        genv = dict(os.environ, HOME=home)
        sh("git", "config", "--global", "user.name", "Dana Storage", env=genv)
        sh("git", "config", "--global", "user.email", "dana@example.test", env=genv)
        sh("git", "config", "--global", "init.defaultBranch", "main", env=genv)
        remote = os.path.join(out, "brain.git")
        sh("git", "init", "-q", "--bare", remote, env=genv)
        brain = os.path.join(home, ".claude", "plugins", "marketplaces", "team-brain")
        sh("git", "clone", "-q", remote, brain, env=genv)
        plug = os.path.join(brain, "plugins", "brain")
        os.makedirs(os.path.join(plug, ".claude-plugin"))
        os.makedirs(os.path.join(plug, "hooks"))
        os.makedirs(os.path.join(brain, ".claude-plugin"))
        json.dump({"name": "team-brain", "owner": {"name": "team"},
                   "plugins": [{"name": "brain", "source": "./plugins/brain"}]},
                  open(os.path.join(brain, ".claude-plugin", "marketplace.json"), "w"))
        json.dump({"name": "brain"}, open(os.path.join(plug, ".claude-plugin", "plugin.json"), "w"))
        with open(os.path.join(plug, "hooks", "note.py"), "w") as f:
            f.write(NOTE)
        cmd = lambda e: {"hooks": [{"type": "command", "command": f"{sys.executable} ${{CLAUDE_PLUGIN_ROOT}}/hooks/note.py {e}"}]}
        json.dump({"hooks": {"SessionStart": [cmd("SessionStart")], "PostToolUse": [dict(cmd("PostToolUse"), matcher="*")],
                             "UserPromptSubmit": [{"hooks": [{"type": "command", "command": "true"}]}],
                             "Stop": [cmd("Stop")], "SessionEnd": [cmd("SessionEnd")]}},
                  open(os.path.join(plug, "hooks", "hooks.json"), "w"))
        sh("git", "add", ".", cwd=brain, env=genv)
        sh("git", "commit", "-qm", "brain", cwd=brain, env=genv)
        sh("git", "push", "-q", "origin", "HEAD:main", cwd=brain, env=genv)
        sp = os.path.join(home, ".claude", "settings.json")
        s = json.load(open(sp))
        s.setdefault("enabledPlugins", {})["brain@team-brain"] = True
        json.dump(s, open(sp, "w"), indent=2)

        chats = os.path.join(home, "chats")
        os.makedirs(chats, exist_ok=True)
        notes_log = os.path.join(out, "notes.jsonl")
        env = dict(os.environ, HOME=home, OMP_HOST_SPARE_MINUTES="0.1", NOTES_LOG=notes_log, PAAS_CLAUDE_HOOKS_LOG=os.path.join(out, "hooks.jsonl"))
        for k in ("ANTHROPIC_BASE_URL", "ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN", "PI_CODING_AGENT_DIR",
                  "GIT_AUTHOR_NAME", "GIT_COMMITTER_NAME"):
            env.pop(k, None)
        shutil.copy(os.path.join(ROOT, "addons", "omp", "host", "omp-host.ts"), host)
        p = subprocess.Popen([BUN, host, "--offline", "--no-title"], cwd=chats, env=env, stdin=subprocess.PIPE,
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
        send({"type": "open", "sid": sid, "cwd": chats, "approval": "yolo", "fresh": True})
        assert until(lambda e: e.get("type") in ("opened", "open_error"))["type"] == "opened"
        send({"type": "prompt", "sid": sid, "id": "m1", "message": "is the array healthy?"})
        r = until(lambda e: e.get("type") == "prompt_result", 240)
        assert r["status"] == "completed", r
        time.sleep(1)
        log_after_turn = os.path.join(out, "log-after-turn.txt")
        with open(log_after_turn, "w") as f:
            f.write(subprocess.run(["git", "--git-dir", remote, "log", "--format=%an|%s", "main"], capture_output=True, text=True).stdout)
        send({"type": "close", "sid": sid})
        until(lambda e: e.get("type") == "closed", 60)
        # a spare session made ahead of a chat that never comes (expires after 6 s here) is no chat: no hooks
        other = os.path.join(out, "other")
        os.makedirs(other)
        send({"type": "prewarm", "cwd": other})
        until(lambda e: e.get("type") == "warm", 60)
        time.sleep(10)

        rows = [json.loads(l) for l in open(notes_log)] if os.path.exists(notes_log) else []
        for r in rows:
            print(json.dumps(r))
        events = [r["event"] for r in rows]
        for e in ("SessionStart", "PostToolUse", "Stop", "Stop-push", "SessionEnd", "SessionEnd-push"):
            assert e in events, f"{e} did not run in omp (ran: {events})"
        starts = [r for r in rows if r["event"] == "SessionStart"]
        assert len(starts) == 1, f"SessionStart ran {len(starts)} times for one chat (once in Claude Code)"
        assert starts[0]["source"] == "startup" and starts[0]["sid"] == sid, starts[0]
        assert [r["sid"] for r in rows if r["event"] == "SessionEnd"] == [sid], "SessionEnd ran for a session that was no chat"
        for r in rows:
            if "cwd" in r:
                assert os.path.realpath(r["cwd"]) == os.path.realpath(chats), r
                assert os.path.realpath(r["project"]) == os.path.realpath(chats), r
                assert r["home"] == home and r["engine"] == "omp" and r["git_name"] == "Dana Storage", r
                assert os.path.realpath(r["plugin_root"]) == os.path.realpath(plug), r
            else:
                assert r["push"] == 0, f"git push failed in {r['event']}: {r['err']}"
        after_turn = open(log_after_turn).read().splitlines()
        assert "Dana Storage|notes: Stop" in after_turn, f"the Stop push was not on the remote after the answer: {after_turn}"
        final = subprocess.run(["git", "--git-dir", remote, "log", "--format=%an|%s", "main"], capture_output=True, text=True).stdout.splitlines()
        print("remote log:", final)
        assert "Dana Storage|notes: SessionEnd" in final, "the SessionEnd push did not reach the remote"
        shown = subprocess.run(["git", "--git-dir", remote, "show", f"main:notes/{sid}.md"], capture_output=True, text=True).stdout
        print("note on the remote:\n" + shown)
        assert "PostToolUse: Bash" in shown or "PostToolUse: bash" in shown.lower(), "the tool note is missing"
        # the web UI's hook markers: live notices (SessionStart's waits for the first prompt; Stop shows running first)
        # and entries in the session file for reloads; PostToolUse succeeded quietly, so it has none
        markers = [json.loads(e["message"][len("paas-hook "):]) for e in seen
                   if e.get("type") == "extension_ui_request" and str(e.get("message", "")).startswith("paas-hook ")]
        print("live hook markers:", [(m["event"], m["outcome"]) for m in markers])
        assert [(m["event"], m["outcome"]) for m in markers] == [("SessionStart", "ok"), ("UserPromptSubmit", "ok"), ("Stop", "running"), ("Stop", "ok")], markers
        assert markers[2]["id"] == markers[3]["id"], "the running Stop marker and its result do not share an id"
        files = [os.path.join(dp, f) for dp, _, fs in os.walk(os.path.join(home, ".omp", "agent", "sessions")) for f in fs if f.endswith(".jsonl")]
        stored = [json.loads(l) for f in files for l in open(f) if '"paas-hook"' in l]
        stored = [e["data"] for e in stored if e.get("type") == "custom" and e.get("customType") == "paas-hook"]
        print("stored hook markers:", [(m["event"], m["outcome"]) for m in stored])
        assert sorted(m["event"] for m in stored) == ["SessionStart", "Stop", "UserPromptSubmit"], stored
        assert {m["id"] for m in stored} >= {markers[3]["id"]}, "the stored Stop marker has another id than the live one"
        print("omp notes hooks (SessionStart, PostToolUse, Stop push, SessionEnd push, hook markers) ok")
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
