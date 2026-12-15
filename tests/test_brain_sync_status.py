"""paas-team sync-status: is the active team brain in step with its git repository (no root, no network):
python3 tests/test_brain_sync_status.py"""
import json, os, subprocess, sys, tempfile, time

here = os.path.dirname(os.path.abspath(__file__))
tool = os.path.join(here, "..", "tools", "claude-tools", "paas-team")
base = tempfile.mkdtemp(prefix="syncst-")
home = os.path.join(base, "claude")
env = {**os.environ, "CLAUDE_HOME": home, "PAAS_TEAMS": os.path.join(base, "none"), "GIT_CONFIG_GLOBAL": os.path.join(base, "gitconfig"),
       "GIT_AUTHOR_NAME": "t", "GIT_AUTHOR_EMAIL": "t@x", "GIT_COMMITTER_NAME": "t", "GIT_COMMITTER_EMAIL": "t@x"}
g = lambda *a, cwd=None: subprocess.run(["git", *a], cwd=cwd, env=env, check=True, capture_output=True, text=True)


def status(*extra):
    r = subprocess.run([sys.executable, tool, "sync-status", "--json", *extra], env=env, capture_output=True, text=True)
    assert r.returncode == 0, r.stderr
    return json.loads(r.stdout)


assert status()["state"] == "none"
bare = os.path.join(base, "alpha.git")
g("init", "-q", "--bare", "-b", "main", bare)
work = os.path.join(base, "work")
g("clone", "-q", bare, work)
open(os.path.join(work, "README.md"), "w").write("alpha\n")
g("-C", work, "add", ".")
g("-C", work, "commit", "-qm", "one")
g("-C", work, "push", "-q", "origin", "HEAD:main")
tdir = os.path.join(home, "brain", "teams", "alpha")
g("clone", "-q", bare, tdir)
open(os.path.join(home, "brain", "team"), "w").write("alpha\n")

d = status()
assert d["state"] == "ok" and d["team"] == "alpha" and d["behind"] == 0 and d["last_sync"], d

# a teammate pushed: after a check the clone knows it is behind
open(os.path.join(work, "notes.md"), "w").write("new\n")
g("-C", work, "add", "."); g("-C", work, "commit", "-qm", "two"); g("-C", work, "push", "-q", "origin", "HEAD:main")
d = status("--fetch")
assert d["state"] == "behind" and d["behind"] == 1, d

# the server goes away: the check fails and says so; a second check within 5 minutes does not fetch again
g("-C", tdir, "remote", "set-url", "origin", os.path.join(base, "gone.git"))
os.remove(os.path.join(home, "brain", ".sync-state.json"))
d = status("--fetch")
assert d["state"] == "failed" and d["error"]["kind"] == "missing", d
t0 = d["checked"]
assert status("--fetch")["checked"] == t0

# never the password of a remote url; failure kinds from git's words
g("-C", tdir, "remote", "set-url", "origin", "https://alice:secret@git.example/alpha.git")
assert "secret" not in json.dumps(status()), status()
sys.path.insert(0, os.path.dirname(tool))
import importlib.machinery, importlib.util
spec = importlib.util.spec_from_loader("paas_team", importlib.machinery.SourceFileLoader("paas_team", tool))
pt = importlib.util.module_from_spec(spec); spec.loader.exec_module(pt)
for text, kind in (("fatal: Authentication failed for 'https://git.example/a.git/'", "auth"),
                   ("remote: HTTP Basic: Access denied", "auth"),
                   ("fatal: unable to access 'https://g/': Could not resolve host: g", "unreachable"),
                   ("fatal: unable to access 'https://g/': CONNECT tunnel failed, response 403", "unreachable"),
                   ("fatal: Not possible to fast-forward, aborting.", "conflict"),
                   ("error: Your local changes to the following files would be overwritten by merge", "local")):
    assert pt.failure_kind(text) == kind, (text, pt.failure_kind(text))

# a sync recorded as failed by auth
g("-C", tdir, "remote", "set-url", "origin", bare)
rec = {"team": "alpha", "at": int(time.time()) + 1, "ok": False, "what": "sync", "kind": "auth", "message": "Authentication failed"}
open(os.path.join(home, "brain", ".sync-state.json"), "w").write(json.dumps(rec))
assert status()["error"]["kind"] == "auth"

# the sync itself records success (no notes-check here: a plain pull)
r = subprocess.run([sys.executable, tool, "sync"], env=env, capture_output=True, text=True)
d = status()
assert d["state"] == "ok" and d["behind"] == 0 and "error" not in d, (r.stdout, r.stderr, d)

# old: not read from the remote for over a day
old = time.time() - 2 * 86400
for p in (os.path.join(tdir, ".git", "FETCH_HEAD"), os.path.join(tdir, ".git", "packed-refs"),
          os.path.join(home, "brain", ".sync-state.json")):
    if os.path.exists(p):
        os.utime(p, (old, old))
st = json.load(open(os.path.join(home, "brain", ".sync-state.json")))
st["at"] = int(old)
open(os.path.join(home, "brain", ".sync-state.json"), "w").write(json.dumps(st))
assert status()["state"] == "stale", status()

# no remote
g("-C", tdir, "remote", "remove", "origin")
assert status()["state"] == "no_remote"
print("ok: brain sync status (ok, behind, failed unreachable / auth, stale, no remote)")
