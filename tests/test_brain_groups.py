#!/usr/bin/env python3
"""Team brains: a brain with "groups" is offered, defaulted and required only for members of those Linux / AD groups
(id -nG, compared case-insensitively). Runs as root in a throw-away container or VM: it creates the groups and users
below (prefixed tbg-) and removes them again. A fake `claude` on PATH records the plugin calls; a fake paas-audit records
the audit lines; the brains are folders, so no git or network is needed.
  python3 tests/test_brain_groups.py
"""
import json
import os
import shutil
import subprocess
import sys
import tempfile

if os.geteuid() != 0:
    print("skipped: needs root (creates users and groups)")
    sys.exit(0)

HERE = os.path.dirname(os.path.abspath(__file__))
T = tempfile.mkdtemp(prefix="tbg-")
os.chmod(T, 0o755)
BIN = os.path.join(T, "bin")
os.makedirs(BIN)
BRAIN = os.path.join(BIN, "paas-brain")
shutil.copy(os.path.join(HERE, "..", "server", "paas-brain"), BRAIN)
LOG = os.path.join(T, "log")
os.makedirs(LOG)
os.chmod(LOG, 0o1777)
for f in ("claude.calls", "audit.log"):                                         # every test account appends
    open(os.path.join(LOG, f), "w").close()
    os.chmod(os.path.join(LOG, f), 0o666)
for name, body in (("claude", 'echo "$(id -un) $*" >> %s/claude.calls\n' % LOG),
                   ("paas-audit", 'echo "$(id -un) $*" >> %s/audit.log\n' % LOG)):
    with open(os.path.join(BIN, name), "w") as f:
        f.write("#!/bin/sh\n" + body)
for f in os.listdir(BIN):
    os.chmod(os.path.join(BIN, f), 0o755)
ENV = {"PATH": BIN + ":/usr/bin:/bin:/usr/sbin:/sbin", "PAAS_BRAINS": os.path.join(T, "brains"),
       "PAAS_BRAINS_ETC": os.path.join(T, "etc"), "PAAS_MANAGED_SETTINGS": os.path.join(T, "cc", "managed-settings.json"),
       "PAAS_AUDIT": os.path.join(BIN, "paas-audit")}
os.makedirs(os.path.join(T, "cc"))

USERS = {"tbg-alice": ["Storage-Team"], "tbg-bob": ["tbg-support"], "tbg-carol": ["Storage-Team"], "tbg-dave": []}


def sh(*cmd, check=True):
    r = subprocess.run(cmd, capture_output=True, text=True)
    assert not check or r.returncode == 0, (cmd, r.stdout, r.stderr)
    return r


def drop_accounts():
    for u in USERS:
        sh("userdel", "-r", u, check=False)
    for g in ("Storage-Team", "tbg-support"):
        sh("groupdel", g, check=False)


try:
    drop_accounts()                                                             # left over from an interrupted run
    sh("groupadd", "-f", "paas-users")
    for g in ("Storage-Team", "tbg-support"):
        sh("groupadd", g)
    for u, gs in USERS.items():
        sh("useradd", "-m", "-G", ",".join(gs + ["paas-users"]), u)

    def run(user, *args, ok=True):
        pre = [] if user == "root" else ["runuser", "-u", user, "--"]
        home = "/root" if user == "root" else os.path.expanduser("~" + user)
        r = subprocess.run(pre + ["env", "-i", f"HOME={home}"] + [f"{k}={v}" for k, v in ENV.items()] +
                           ["python3", BRAIN, *args], capture_output=True, text=True, cwd="/", timeout=60)
        assert (r.returncode == 0) == ok, (user, args, r.returncode, r.stdout, r.stderr)
        return r.stdout + r.stderr

    def mine(user):
        return {b["name"]: b for b in json.loads(run(user, "list", "--json"))["brains"]}

    def on(user):
        return {n for n, b in mine(user).items() if b["on"]}

    src = os.path.join(HERE, "..", "brains", "example")
    run("root", "add", "everyone", src, "--default")                            # no groups: exactly as before
    run("root", "add", "stor", src, "--default", "--groups", "storage-team")    # case-insensitive against Storage-Team
    run("root", "add", "guard", src, "--required", "--groups=TBG-Support")
    run("root", "add", "extra", src, "--groups", "storage-team,tbg-nobody")      # offered to members, not on by default
    reg = json.load(open(os.path.join(T, "etc", "brains.json")))
    assert reg["stor"]["groups"] == ["storage-team"] and reg["guard"]["groups"] == ["tbg-support"], reg
    assert "groups" not in reg["everyone"]
    managed = json.load(open(ENV["PAAS_MANAGED_SETTINGS"])) if os.path.exists(ENV["PAAS_MANAGED_SETTINGS"]) else {}
    assert not any("guard" in k for k in managed.get("enabledPlugins", {})), managed   # not VM-wide

    for u in USERS:
        run(u, "sync")
    # one team brain each: the team's brain for members, the VM default for people with no team brain
    assert on("tbg-alice") == {"stor"}, on("tbg-alice")
    assert on("tbg-carol") == {"stor"}
    assert on("tbg-bob") == {"guard"}, on("tbg-bob")
    assert on("tbg-dave") == {"everyone"}, on("tbg-dave")

    # visibility: bob does not see storage's brains and cannot switch them on; alice sees "extra" as hers
    assert set(mine("tbg-bob")) == {"everyone", "guard"}, mine("tbg-bob")
    assert mine("tbg-bob")["guard"]["for_me"] and mine("tbg-bob")["guard"]["groups"] == ["tbg-support"]
    assert mine("tbg-alice")["extra"]["for_me"] and not mine("tbg-alice")["extra"]["on"]
    assert "only for members" in run("tbg-bob", "on", "stor", ok=False)
    run("tbg-bob", "show", "stor", ok=False)
    j = json.loads(run("tbg-alice", "show", "stor", "--json"))
    assert j["groups"] == ["storage-team"] and j["for_me"] is True, j
    rl = mine("root")                                                           # root sees all, not a member of any
    assert set(rl) == {"everyone", "stor", "guard", "extra"} and not rl["stor"]["for_me"] and rl["everyone"]["for_me"]

    # off sticks for a group default, refused for a group required (for its members)
    run("tbg-alice", "off", "stor")
    run("tbg-alice", "sync")
    assert on("tbg-alice") == set(), on("tbg-alice")
    assert "required" in run("tbg-bob", "off", "guard", ok=False)
    run("tbg-alice", "on", "extra")
    run("tbg-alice", "sync")                                                    # a brain the person chose stays theirs
    assert on("tbg-alice") == {"extra"}, on("tbg-alice")

    # group changes: bob joins storage -> stor once; carol leaves -> its brains go off
    sh("usermod", "-aG", "Storage-Team", "tbg-bob")
    sh("gpasswd", "-d", "tbg-carol", "Storage-Team")
    run("tbg-bob", "sync")
    run("tbg-carol", "sync")
    assert on("tbg-bob") == {"guard"}, on("tbg-bob")                           # required for his team wins
    assert on("tbg-carol") == set(), on("tbg-carol")
    run("tbg-carol", "off", "guard")                                            # not hers: no required guard
    # root drops the groups: stor becomes a plain default brain (carol already seeded, so not forced on again)
    run("root", "set", "stor", "--no-groups")
    assert "groups" not in json.load(open(os.path.join(T, "etc", "brains.json")))["stor"]
    run("tbg-carol", "sync")
    assert on("tbg-carol") == set(), on("tbg-carol")
    assert "stor" in mine("tbg-carol")

    audit = open(os.path.join(LOG, "audit.log")).read()
    assert "tbg-alice log brain-on name=stor why=group" in audit, audit
    assert "tbg-alice log brain-off name=stor why=person" in audit
    assert "tbg-alice log brain-on name=extra why=person" in audit
    assert "tbg-carol log brain-off name=stor why=group" in audit
    assert "tbg-bob log brain-on name=guard why=group" in audit
    calls = open(os.path.join(LOG, "claude.calls")).read()
    assert "tbg-alice plugin install" in calls and "tbg-bob plugin marketplace add" in calls, calls
    print("brain groups ok")
finally:
    drop_accounts()
    shutil.rmtree(T, ignore_errors=True)
