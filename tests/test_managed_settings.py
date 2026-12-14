#!/usr/bin/env python3
"""managed_settings.py keeps people's chats: cleanupPeriodDays is at least 3650 (Claude Code's default 30 deletes
~/.claude/projects transcripts), a higher value root set is kept, and a second run changes nothing."""
import json
import os
import subprocess
import sys
import tempfile

MS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "server", "managed_settings.py")
d = tempfile.mkdtemp()
path = os.path.join(d, "cc", "managed-settings.json")
env = dict(os.environ, PAAS_MODELS_DIR=os.path.join(d, "models"), PAAS_GIT_DIR=os.path.join(d, "git"),
           PAAS_SANDBOX_DOMAINS=os.path.join(d, "none"))
env.pop("PAAS_SANDBOX", None)


def run():
    r = subprocess.run([sys.executable, MS, path, os.path.join(d, "opt")], env=env, capture_output=True, text=True, timeout=30)
    assert r.returncode == 0, r.stderr
    return json.load(open(path))


assert run()["cleanupPeriodDays"] == 3650                     # a new VM
first = open(path).read()
run()
assert open(path).read() == first                             # idempotent
for root_set, want in ((30, 3650), (9999, 9999), ("x", 3650)):
    s = json.load(open(path))
    s["cleanupPeriodDays"] = root_set
    json.dump(s, open(path, "w"))
    assert run()["cleanupPeriodDays"] == want, (root_set, want)
print("ok")
