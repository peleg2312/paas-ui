#!/usr/bin/env python3
"""paas-cleanup: old scheduled reports, old or expired shared chats and old /tmp/paas-* files go; everything else stays
(other reports, folders, links, fresh files); the days come from cleanup.env (0 keeps); --dry-run deletes nothing."""
import json
import os
import pwd
import subprocess
import sys
import tempfile
import time

CLEAN = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "server", "paas-cleanup")
d = tempfile.mkdtemp()
home, etc, shared, tmp = (os.path.join(d, x) for x in ("home", "etc", "shared", "tmp"))
me = pwd.getpwnam("nobody") if os.geteuid() == 0 else pwd.getpwuid(os.geteuid())   # root cleans as the person
home = os.path.join(d, "homes", me.pw_name)
sched = os.path.join(home, "reports", "scheduled")
os.chmod(d, 0o755)
for x in (sched, etc, os.path.join(etc, "users"), shared, os.path.join(tmp, "paas-dir")):
    os.makedirs(x)
now = time.time()


def mk(p, days, text="x"):
    with open(p, "w") as f:
        f.write(text)
    os.utime(p, (now - days * 86400, now - days * 86400))
    return p


old_report = mk(os.path.join(sched, "daily-2026-01-01-0900.md"), 100)
old_event = mk(os.path.join(sched, "hook-2026-01-01-0900.event.json"), 100)
new_report = mk(os.path.join(sched, "daily-2026-12-01-0900.md"), 10)
own_report = mk(os.path.join(home, "reports", "mine.md"), 400)          # not the Schedule tab's: kept
old_share = mk(os.path.join(shared, "a" * 32 + ".json"), 200, json.dumps({"expires": None}))
expired = mk(os.path.join(shared, "b" * 32 + ".json"), 1, json.dumps({"expires": int(now * 1000) - 1}))
live = mk(os.path.join(shared, "c" * 32 + ".json"), 1, json.dumps({"expires": int(now * 1000) + 86400000}))
old_tmp = mk(os.path.join(tmp, "paas-kit-install.log"), 8)
other_tmp = mk(os.path.join(tmp, "other.log"), 80)
os.symlink(old_tmp, os.path.join(tmp, "paas-link"))
with open(os.path.join(etc, "users", me.pw_name + ".env"), "w") as f:   # where paas-user keeps each person's file
    f.write("SERVER_PORT=41001\n")
if os.geteuid() == 0:
    # another person's folder behind a link in this person's home: root must not delete there for them
    other = os.path.join(d, "other")
    os.makedirs(other)
    theirs = mk(os.path.join(other, "theirs.md"), 100)
    subprocess.run(["chown", "-R", f"{me.pw_uid}:{me.pw_gid}", home], check=True)
    home2 = os.path.join(d, "homes", "daemon")
    os.makedirs(os.path.join(home2, "reports"))
    os.symlink(other, os.path.join(home2, "reports", "scheduled"))
    with open(os.path.join(etc, "users", "daemon.env"), "w") as f:
        f.write("SERVER_PORT=41002\n")
env = dict(os.environ, PAAS_ETC=etc, PAAS_SHARED_CHATS=shared, PAAS_TMP=tmp, PAAS_CLEANUP_HOMES=os.path.join(d, "homes"))


def run(*a):
    r = subprocess.run([sys.executable, CLEAN, *a], env=env, capture_output=True, text=True, timeout=30)
    assert r.returncode == 0, r.stderr
    return r.stdout


out = run("--dry-run")
assert "5 file(s) to delete" in out, out
assert os.path.exists(old_report) and os.path.exists(expired)
open(os.path.join(etc, "cleanup.env"), "w").write("REPORT_DAYS=0\nSHARED_CHAT_DAYS=365 # a year\n")
run()
assert os.path.exists(old_report) and os.path.exists(old_event) and os.path.exists(old_share)   # 0 keeps, 365 > 200
assert not os.path.exists(expired) and not os.path.exists(old_tmp)
os.remove(os.path.join(etc, "cleanup.env"))
run()
for p in (old_report, old_event, old_share):
    assert not os.path.exists(p), p
for p in (new_report, own_report, live, other_tmp, os.path.join(tmp, "paas-dir")):
    assert os.path.exists(p), p
assert os.path.islink(os.path.join(tmp, "paas-link"))                    # links are never followed or removed
if os.geteuid() == 0:
    assert os.path.exists(theirs)
print("ok")
