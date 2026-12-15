#!/usr/bin/env python3
"""The offline installer (scripts/offline/): finds the version a VM copy came from, keeps the VM's own changes, merges,
stops on conflicts with the VM unchanged, refuses to start over on a cut-off install, and rolls back.
Runs against a tiny git repository and a folder that stands in for / (PAAS_OFFLINE_ROOT): no root, no systemd.
  python3 tests/test_offline.py
"""
import json
import os
import shutil
import subprocess
import sys
import tempfile

REPO = os.path.dirname(os.path.dirname(os.path.realpath(__file__)))
OFF = os.path.join(REPO, "scripts", "offline")
if not shutil.which("git"):
    print("skipped: no git")
    sys.exit(0)

T = tempfile.mkdtemp(prefix="offline-test-")
fails = 0


def ok(cond, what):
    global fails
    print(("PASS  " if cond else "FAIL  ") + what)
    fails += 0 if cond else 1


def sh(*a, cwd=None, env=None, check=True):
    r = subprocess.run(list(a), cwd=cwd, env=env, capture_output=True, text=True)
    if check and r.returncode != 0:
        print(r.stdout, r.stderr)
        raise SystemExit(f"failed: {a}")
    return r


def write(p, text, mode=None):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w") as f:
        f.write(text)
    if mode:
        os.chmod(p, mode)


# ---- the merge used when the VM has neither git nor diff3
sys.path.insert(0, OFF)
import paas_offline as po  # noqa: E402
L = lambda xs: "".join(x + "\n" for x in xs).encode()  # noqa: E731
b0 = L([f"l{i}" for i in range(20)])
r, bad = po.merge3_py(L([f"l{i}" if i != 3 else "mine" for i in range(20)]), b0,
                      L([f"l{i}" if i != 15 else "new" for i in range(20)] + ["tail"]))
ok(not bad and b"mine" in r and b"new" in r and r.endswith(b"tail\n"), "python merge: edits in different places merge")
r, bad = po.merge3_py(L([f"l{i}" if i != 3 else "mine" for i in range(20)]), b0, L([f"l{i}" if i != 3 else "new" for i in range(20)]))
ok(bad and r.count(b"<<<<<<< yours") == 1, "python merge: the same line on both sides is a conflict")
r, bad = po.merge3_py(L(["a", "x", "b"]), L(["a", "b"]), L(["b"]))
ok(bad, "python merge: an edit right beside the other side's is a conflict (as git)")

# ---- a repository with two releases
g = os.path.join(T, "repo")
os.makedirs(g)
sh("git", "init", "-q", "-b", "main", g)
sh("git", "-C", g, "config", "user.email", "t@t")
sh("git", "-C", g, "config", "user.name", "t")
lines = "".join(f"line {i}\n" for i in range(1, 31))
write(f"{g}/install.sh", "#!/bin/sh\necho install v1\n", 0o755)
write(f"{g}/server/gate.js", "// gate v1\n" + lines)
write(f"{g}/server/paas-user", "#!/bin/sh\necho user v1\n", 0o755)
write(f"{g}/server/both.txt", lines)
write(f"{g}/server/clash.txt", "a\nb\nc\n")
write(f"{g}/server/old-only.txt", "removed later\n")
write(f"{g}/ui/tabs/paas-brain/index.js", "brain v1\n")
write(f"{g}/ui/bundle/VERSION", "1.0\n")
write(f"{g}/ui/bundle/SHA256SUMS", "aaa\n")
sh("git", "-C", g, "add", "-A")
sh("git", "-C", g, "commit", "-qm", "v1")
V1 = sh("git", "-C", g, "rev-parse", "HEAD").stdout.strip()
write(f"{g}/install.sh", "#!/bin/sh\necho install v2\n", 0o755)
write(f"{g}/server/gate.js", "// gate v2\n" + lines)
write(f"{g}/server/both.txt", lines.replace("line 25\n", "line 25 new\n"))
write(f"{g}/server/clash.txt", "a\nB-new\nc\n")
os.remove(f"{g}/server/old-only.txt")
write(f"{g}/server/added.txt", "new file\n")
write(f"{g}/ui/bundle/VERSION", "2.0\n")
write(f"{g}/ui/bundle/SHA256SUMS", "bbb\n")
write(f"{g}/ui/bundle/SOURCE", sh("git", "-C", g, "rev-parse", "HEAD:ui").stdout.strip() + "\n")
sh("git", "-C", g, "add", "-A")
sh("git", "-C", g, "commit", "-qm", "v2")
V2 = sh("git", "-C", g, "rev-parse", "HEAD").stdout.strip()

# ---- the older place of the web UI (storage-mcp-servers), as a VM installed from the test_temp zips has it
sg = os.path.join(T, "storage")
os.makedirs(sg)
sh("git", "init", "-q", "-b", "main", sg)
sh("git", "-C", sg, "config", "user.email", "t@t")
sh("git", "-C", sg, "config", "user.name", "t")
write(f"{sg}/brain/multiuser/install-multiuser.sh", "#!/bin/sh\necho old\n", 0o755)
write(f"{sg}/brain/multiuser/paas-user", "#!/bin/sh\necho user v1\n", 0o755)
write(f"{sg}/brain/multiuser/gate.js", "// gate v1\n" + lines)
write(f"{sg}/brain/ui/plugins/paas-brain/index.js", "brain v1\n")
write(f"{sg}/docs-search-mcp/server.py", "print('docs')\n")
sh("git", "-C", sg, "add", "-A")
sh("git", "-C", sg, "commit", "-qm", "storage 1")
S1 = sh("git", "-C", sg, "rev-parse", "HEAD").stdout.strip()

# ---- the package (the same steps as make-offline-installer.sh, without the ui/build check)
pk = os.path.join(T, "pkg")
os.makedirs(f"{pk}/src")
sh("sh", "-c", f"git -C {g} archive {V2} | tar -x -C {pk}/src")
sh("sh", "-c", f"cd {pk}/src && find . -type f | sed 's#^\\./##' | sort | xargs sha256sum > ../SHA256SUMS")
sh(sys.executable, "-I", f"{OFF}/build_history.py", g, V2, f"{pk}/history", "--also", "storage", sg, "main")
for f in ("install.sh", "paas_offline.py"):
    shutil.copy2(f"{OFF}/{f}", pk)
json.dump({"sha": V2, "short": V2[:7], "date": "2026-01-01", "subject": "v2", "ui": "2.0"}, open(f"{pk}/REV.json", "w"))

# ---- the VM: v1 installed from a copy without .git, with changes of its own
root = os.path.join(T, "root")
old = os.path.join(root, "root", "paas-ui")
os.makedirs(old)
sh("sh", "-c", f"git -C {g} archive {V1} | tar -x -C {old}")
write(f"{old}/server/paas-user", "#!/bin/sh\necho user MINE\n", 0o755)          # only I changed it
write(f"{old}/server/both.txt", lines.replace("line 3\n", "line 3 mine\n"))     # both, different lines
write(f"{old}/server/clash.txt", "a\nB-mine\nc\n")                               # both, same line
write(f"{old}/my-notes.txt", "my own file\n")                                     # a file of my own
os.makedirs(f"{root}/opt/paas/gate")
os.makedirs(f"{root}/opt/paas/bin")
os.makedirs(f"{root}/etc/paas")
os.makedirs(f"{root}/etc/systemd/system")
os.symlink("/root/paas-ui", f"{root}/opt/paas/source")
write(f"{root}/opt/paas/gate/gate.js", "// gate v1\n" + lines.replace("line 10\n", "line 10 HAND\n"))  # edited in place
write(f"{root}/opt/paas/bin/paas-user", "#!/bin/sh\necho user v1\n", 0o755)
write(f"{root}/etc/paas/install.conf", "PEOPLE=5\n")
write(f"{root}/etc/systemd/system/paas-gate.service", "[Service]\n")

# a fake install.sh run: copies what the real one copies for the check, adds a unit the old version did not have
fake = (f"cp server/gate.js {root}/opt/paas/gate/gate.js && cp server/paas-user {root}/opt/paas/bin/paas-user && "
        f"mkdir -p {root}/opt/paas/ui-tabs && cp -R ui/tabs/. {root}/opt/paas/ui-tabs/ && "
        f"mkdir -p {root}/opt/paas/ui && cp ui/bundle/SHA256SUMS {root}/opt/paas/ui/.bundle-sum && "
        f"echo '[Timer]' > {root}/etc/systemd/system/paas-apply.timer && echo 'x: 1' > {root}/etc/paas/paas.yaml && "
        f"ln -sfn \"$PAAS_SOURCE\" {root}/opt/paas/source")
env = dict(os.environ, PAAS_OFFLINE_ROOT=root, PAAS_OFFLINE_FAKE_INSTALL=fake)
dst = f"{root}/opt/paas-ui/releases/{V2[:7]}"


def run(*a, extra=None):
    e = dict(env, **(extra or {}))
    return subprocess.run([sys.executable, f"{pk}/paas_offline.py"] + list(a), env=e, capture_output=True, text=True)


r = run("plan"); print(r.stdout, r.stderr) if os.environ.get("DEBUG") else None
out = r.stdout + r.stderr
ok(r.returncode == 0 and f"it came from {V1[:7]}" in out, "plan finds the version the copy came from")
ok("server/paas-user" in out and "your change" in out, "plan lists my change")
ok("gate.js" in out and "edited by hand" in out, "plan finds the hand edit in /opt/paas")
ok(not os.path.exists(dst), "plan changes nothing")

r = run("--yes")
ok(r.returncode == 2 and "server/clash.txt" in r.stdout, "a conflict stops before anything is installed")
ok(os.readlink(f"{root}/opt/paas/source") == "/root/paas-ui", "after a conflict the VM still runs the old copy")
ok(not os.path.exists(f"{root}/etc/paas/.offline-upgrade.json"), "after a conflict no install is under way")
both = open(f"{dst}/server/both.txt").read()
ok("line 3 mine" in both and "line 25 new" in both and "<<<<<<<" not in both, "changes on both sides in different lines merge")
ok(open(f"{dst}/server/paas-user").read().endswith("user MINE\n"), "a file only I changed stays mine")
ok(os.stat(f"{dst}/server/paas-user").st_mode & 0o111, "and keeps its mode")
ok(open(f"{dst}/install.sh").read().endswith("v2\n"), "a file only the new version changed is the new one")
ok(open(f"{dst}/my-notes.txt").read() == "my own file\n", "a file of my own is kept")
ok(os.path.exists(f"{dst}/server/added.txt") and not os.path.exists(f"{dst}/server/old-only.txt"), "added and removed files follow the new version")
g2 = open(f"{dst}/server/gate.js").read()
ok("gate v2" in g2 and "line 10 HAND" in g2, "the hand edit in /opt/paas is merged into the new gate.js")
ok(open(f"{dst}/ui/bundle/VERSION").read() == "2.0\n", "the UI bundle is the package's")
ok("B-mine" in open(f"{dst}/.offline/your-changes.patch").read(), "my changes are saved as a patch")

r = run("--yes")
ok(r.returncode == 2, "running again with the conflict unfixed still stops")
write(f"{dst}/server/clash.txt", "a\nB-mine-and-new\nc\n")
r = run("--yes")
ok(r.returncode == 0, "after fixing the conflict it installs" + ("" if r.returncode == 0 else ": " + r.stdout[-600:] + r.stderr[-600:]))
ok(os.path.realpath(f"{root}/opt/paas/source") == os.path.realpath(dst), "/opt/paas/source is the new copy")
rel = json.load(open(f"{root}/etc/paas/.offline-release.json"))
ok(rel["rev"] == V2 and os.path.isdir(rel["backup"]), "the release and its backup are recorded")
r = run("check")
ok(r.returncode == 0, "check passes after the install" + ("" if r.returncode == 0 else ": " + r.stdout[-400:]))

# a cut-off install: the marker stays, a new run refuses, check says so
json.dump({"at": "x", "phase": "installing", "backup": rel["backup"], "new_source": dst, "old_source": old},
          open(f"{root}/etc/paas/.offline-upgrade.json", "w"))
r = run("--yes")
ok(r.returncode == 3 and "rollback" in r.stderr, "a cut-off install is not started over")
r = run("check")
ok(r.returncode == 1 and "did not finish" in r.stdout, "check reports the cut-off install")
r = run("resume")
ok(r.returncode == 0 and not os.path.exists(f"{root}/etc/paas/.offline-upgrade.json"), "resume finishes it from the same backup")

# a failed check undoes the install by itself
r = run("rollback")
ok(r.returncode == 0, "rollback runs" + ("" if r.returncode == 0 else ": " + r.stderr[-400:]))
ok(os.readlink(f"{root}/opt/paas/source") == "/root/paas-ui", "rollback points /opt/paas/source at the old copy")
ok("line 10 HAND" in open(f"{root}/opt/paas/gate/gate.js").read() and "gate v1" in open(f"{root}/opt/paas/gate/gate.js").read(),
   "rollback puts the old installed files back")
ok(not os.path.exists(f"{root}/etc/systemd/system/paas-apply.timer"), "rollback removes units the new version added")
ok(not os.path.exists(f"{root}/etc/paas/paas.yaml") and os.path.exists(f"{root}/etc/paas/install.conf"),
   "rollback sets aside settings files the new version wrote, keeps the old ones")

r = run("--yes", extra={"PAAS_OFFLINE_FAKE_INSTALL": "exit 1"}); print(r.returncode, r.stdout[-1500:], r.stderr[-800:]) if os.environ.get("DEBUG") else None
ok(r.returncode == 4 and os.readlink(f"{root}/opt/paas/source") == "/root/paas-ui", "a failed install is undone by itself")

# ---- a VM on the older web UI from storage-mcp-servers (test_temp zips): the move to paas-ui
root2 = os.path.join(T, "root2")
sc = os.path.join(root2, "root", "storage-mcp-servers")
os.makedirs(sc)
sh("sh", "-c", f"git -C {sg} archive {S1} | tar -x -C {sc}")
write(f"{sc}/brain/multiuser/paas-user", "#!/bin/sh\necho user v1\necho my extra line\n", 0o755)  # my change
write(f"{sc}/docs-search-mcp/server.py", "print('docs mine')\n")                               # not part of paas-ui
write(f"{root2}/opt/paas/ui-plugins/paas-brain/index.js", "brain v1\n")
write(f"{root2}/opt/paas/gate/gate.js", "// gate v1\n" + lines.replace("line 20\n", "line 20 HAND\n"))  # hand edit
write(f"{root2}/opt/paas/ui/index.html", "old ui\n")                                           # a folder, not a link
write(f"{root2}/etc/paas/multiuser.conf", "GITLAB_HOST='gitlab.x'\nTEAM_URLS='san=https://gitlab.x/brain-san.git'\n"
      "GROUPS_CSV='storage-team'\nPEOPLE='6'\n")
write(f"{root2}/etc/claude-code/managed-settings.json", json.dumps({"apiKeyHelper": "/opt/paas/bin/paas-api-key",
      "hooks": {"PreToolUse": [{"matcher": "Bash"}]}, "permissions": {"deny": ["WebFetch"]}}))
write(f"{root2}/home/alice/.claude/settings.json", json.dumps({"statusLine": {"command": "old"}, "model": "mine"}))
os.makedirs(f"{root2}/opt/paas/teams/nas/.git")
fake2 = (f"mkdir -p {root2}/opt/paas/ui-releases/new && echo new > {root2}/opt/paas/ui-releases/new/index.html && "
         f"rm -rf {root2}/opt/paas/ui && ln -s /opt/paas/ui-releases/new {root2}/opt/paas/ui && "
         f"cp ui/bundle/SHA256SUMS {root2}/opt/paas/ui-releases/new/.bundle-sum && "
         f"cp server/gate.js {root2}/opt/paas/gate/gate.js && mkdir -p {root2}/opt/paas/bin {root2}/opt/paas/ui-tabs && "
         f"cp server/paas-user {root2}/opt/paas/bin/paas-user && cp -R ui/tabs/. {root2}/opt/paas/ui-tabs/ && "
         f"echo '{{\"apiKeyHelper\": \"/opt/paas/bin/paas-model api-key\", \"hooks\": {{\"PreToolUse\": [{{\"matcher\": \"Bash\"}}]}}}}' > {root2}/etc/claude-code/managed-settings.json && "
         f"echo '{{\"model\": \"mine\"}}' > {root2}/home/alice/.claude/settings.json && "
         f"ln -sfn \"$PAAS_SOURCE\" {root2}/opt/paas/source")
env = dict(os.environ, PAAS_OFFLINE_ROOT=root2, PAAS_OFFLINE_FAKE_INSTALL=fake2)
dst2 = f"{root2}/opt/paas-ui/releases/{V2[:7]}"
r = run("plan")
out = r.stdout + r.stderr
ok(r.returncode == 0 and "storage-mcp-servers" in out and f"it came from {S1[:7]}" in out,
   "move: plan finds the storage-mcp-servers copy and its version" + ("" if r.returncode == 0 else ": " + out[-500:]))
ok("brain/multiuser/paas-user  ->  server/paas-user" in out, "move: plan carries my change to its paas-ui place")
ok("docs-search-mcp/server.py" in out and "not part of paas-ui" in out, "move: plan lists changes that stay behind")
r = run("--yes")
ok(r.returncode == 0, "move: installs" + ("" if r.returncode == 0 else ": " + r.stdout[-900:] + r.stderr[-600:]))
pu = open(f"{dst2}/server/paas-user").read() if os.path.exists(f"{dst2}/server/paas-user") else ""
ok("my extra line" in pu and "user MINE" not in pu, "move: my change is in the new paas-user")
ok("line 20 HAND" in open(f"{dst2}/server/gate.js").read() and "gate v2" in open(f"{dst2}/server/gate.js").read(),
   "move: the hand edit of the old gate is merged into the new gate.js")
conf = open(f"{root2}/etc/paas/install.conf").read()
ok("BRAINS='san=https://gitlab.x/brain-san.git nas=/opt/paas/teams/nas'" in conf and "GROUPS_CSV='storage-team'" in conf
   and "PEOPLE='6'" in conf and "GIT_HOST='gitlab.x'" in conf, "move: the old flags become install.conf (teams as brains)")
rel = json.load(open(f"{root2}/etc/paas/.offline-release.json"))
chg = open(os.path.join(rel["backup"], "settings-changes.txt")).read()
ok("changed  apiKeyHelper" in chg and "removed  permissions.deny" in chg and "PreToolUse" not in chg,
   "move: the settings report names what changed and not what was kept")
ok("removed  statusLine" in chg and "home/alice" in chg, "move: each person's settings changes are reported")
r = run("rollback")
ok(r.returncode == 0, "move: rollback runs" + ("" if r.returncode == 0 else ": " + r.stderr[-400:]))
ok(not os.path.lexists(f"{root2}/opt/paas/source") and not os.path.exists(f"{root2}/etc/paas/install.conf"),
   "move: rollback removes the source link and the new install.conf")
ok(os.path.isdir(f"{root2}/opt/paas/ui") and not os.path.islink(f"{root2}/opt/paas/ui")
   and open(f"{root2}/opt/paas/ui/index.html").read() == "old ui\n", "move: rollback puts the old web UI folder back")
ok("deny" in open(f"{root2}/etc/claude-code/managed-settings.json").read(), "move: rollback puts the managed settings back")
ok("statusLine" in open(f"{root2}/home/alice/.claude/settings.json").read(), "move: rollback puts a person's settings back")

# ---- a small package (--delta-from): v2 -> v3, only what changed; the rest from the VM's v2 copy
write(f"{g}/install.sh", "#!/bin/sh\necho install v3\n", 0o755)
write(f"{g}/server/v3.txt", "new in v3\n")
sh("git", "-C", g, "add", "-A")
sh("git", "-C", g, "commit", "-qm", "v3")
V3 = sh("git", "-C", g, "rev-parse", "HEAD").stdout.strip()
pk3 = os.path.join(T, "pkg3")
os.makedirs(f"{pk3}/src")
sh("sh", "-c", f"git -C {g} archive {V3} | tar -x -C {pk3}/src")
sh("sh", "-c", f"cd {pk3}/src && find . -type f | sed 's#^\\./##' | sort | xargs sha256sum > ../SHA256SUMS")
def lstree(rev):
    t = {}
    for e in sh("git", "-C", g, "ls-tree", "-r", rev).stdout.splitlines():
        meta, path = e.split("\t", 1)
        mode, _t, blob = meta.split()
        t[path] = (mode, blob)
    return t
tb, tn = lstree(V2), lstree(V3)
take = {p: v for p, v in tn.items() if tb.get(p) == v and v[0] in ("100644", "100755")}
for p in take:
    os.remove(f"{pk3}/src/{p}")
json.dump({"base": V2, "base_short": V2[:7], "take": {p: v[1] for p, v in take.items()},
           "modes": {p: v[0] for p, v in take.items()}}, open(f"{pk3}/DELTA.json", "w"))
sh(sys.executable, "-I", f"{OFF}/build_history.py", g, V3, f"{pk3}/history")
for f in ("install.sh", "paas_offline.py"):
    shutil.copy2(f"{OFF}/{f}", pk3)
json.dump({"sha": V3, "short": V3[:7], "date": "2026-01-02", "subject": "v3", "ui": "2.0"}, open(f"{pk3}/REV.json", "w"))
ok(not os.path.exists(f"{pk3}/src/server/both.txt") and os.path.exists(f"{pk3}/src/server/v3.txt"),
   "delta: the small package holds only what changed")
env = dict(os.environ, PAAS_OFFLINE_ROOT=root, PAAS_OFFLINE_FAKE_INSTALL=fake)


def run3(*a):
    return subprocess.run([sys.executable, f"{pk3}/paas_offline.py"] + list(a), env=env, capture_output=True, text=True)


r = run3("plan")        # the VM runs v1 (rolled back above): refused
ok(r.returncode != 0 and "upgrades paas-ui " + V2[:7] + " only" in r.stderr, "delta: a VM on another version is refused")
ok(not os.path.exists(f"{pk3}/src/server/both.txt"), "delta: nothing is filled in when refused")
os.remove(f"{root}/opt/paas/source")
os.symlink(f"/opt/paas-ui/releases/{V2[:7]}", f"{root}/opt/paas/source")   # the VM runs the merged v2 copy
r = run3("plan")
out = r.stdout + r.stderr
ok(r.returncode == 0 and f"it came from {V2[:7]}" in out, "delta: plan on the v2 VM works" + ("" if r.returncode == 0 else ": " + out[-600:]))
ok(open(f"{pk3}/src/server/both.txt").read() == lines.replace("line 25\n", "line 25 new\n"),
   "delta: a file I changed in the v2 copy is filled in with the pristine v2 version (from history)")
ok(os.stat(f"{pk3}/src/server/paas-user").st_mode & 0o111, "delta: a filled-in file gets its mode")
ok("server/paas-user" in out and "your change" in out, "delta: my changes are still found and kept")

shutil.rmtree(T, ignore_errors=True) if not os.environ.get("KEEP") else print(T)
print(f"{'FAIL' if fails else 'ok'}: offline installer, {fails} failure(s)")
sys.exit(1 if fails else 0)
