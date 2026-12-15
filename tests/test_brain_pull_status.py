"""paas-brain sync-status: the VM brains a person has on, pulled lately or not (root's pulls.json), and whether the
person is on the VM copy's version. No root: python3 tests/test_brain_pull_status.py"""
import json, os, subprocess, sys, tempfile, time

here = os.path.dirname(os.path.abspath(__file__))
tool = os.path.join(here, "..", "server", "paas-brain")
base = tempfile.mkdtemp(prefix="pullst-")
brains, etc, claude = (os.path.join(base, x) for x in ("brains", "etc", "claude"))
for d in (brains, etc, claude):
    os.makedirs(d)
env = {**os.environ, "PAAS_BRAINS": brains, "PAAS_BRAINS_ETC": etc, "CLAUDE_HOME": claude,
       "GIT_CONFIG_GLOBAL": os.path.join(base, "gitconfig"), "GIT_AUTHOR_NAME": "t", "GIT_AUTHOR_EMAIL": "t@x",
       "GIT_COMMITTER_NAME": "t", "GIT_COMMITTER_EMAIL": "t@x"}
g = lambda *a: subprocess.run(["git", *a], env=env, check=True, capture_output=True, text=True).stdout.strip()
d = os.path.join(brains, "storage")
g("init", "-q", "-b", "main", d)
open(os.path.join(d, "CLAUDE.md"), "w").write("rules\n")
g("-C", d, "add", "."); g("-C", d, "commit", "-qm", "one")
head = g("-C", d, "rev-parse", "HEAD")


def rows():
    r = subprocess.run([sys.executable, tool, "sync-status", "--json"], env=env, capture_output=True, text=True)
    assert r.returncode == 0, r.stderr
    return {x["name"]: x for x in json.loads(r.stdout)["brains"]}


def on(h):
    json.dump({"on": {"storage": {"head": h, "plugins": [], "marketplace": "storage"}}}, open(os.path.join(claude, "paas-brains.json"), "w"))


def pulls(**rec):
    json.dump({"storage": rec}, open(os.path.join(etc, "pulls.json"), "w"))


on(head)
assert rows()["storage"]["state"] == "stale"                     # never pulled by root
pulls(at=int(time.time()), ok=True)
assert rows()["storage"]["state"] == "ok", rows()
pulls(at=int(time.time()) + 1, ok=False, message="fatal: Authentication failed for 'https://git.example/storage.git/'")
r = rows()["storage"]
assert r["state"] == "failed" and "Authentication failed" in r["error"]["message"], r
pulls(at=int(time.time()), ok=True)
on("0" * 40)                                                     # the copy moved on, this person still has the old one
assert rows()["storage"]["state"] == "outdated"
pulls(at=int(time.time()) - 3 * 86400, ok=True)
on(head)
assert rows()["storage"]["state"] == "stale"
print("ok: VM brain pull status (stale, ok, failed, outdated)")
