"""Marketplace usage counts and ratings (feedback/<user>.json), as root with two test users:
python3 tests/test_market_feedback.py"""
import json, os, pwd, shutil, subprocess, sys, tempfile, time

if os.geteuid() != 0:
    sys.exit("skip: needs root (makes test users)")
here = os.path.dirname(os.path.abspath(__file__))
tool = os.path.join(here, "..", "market", "paas_market.py")
base = tempfile.mkdtemp(prefix="mkfb-")
os.chmod(base, 0o755)
scratch = os.path.join(base, "scratch")                          # where the test users plant their own files
os.mkdir(scratch)
os.chmod(scratch, 0o1777)
mk = os.path.join(base, "marketplace")
fb = os.path.join(mk, "feedback")
log = os.path.join(base, "audit.log")
env = {"PAAS_MARKET": mk, "PAAS_PLUGINS": os.path.join(base, "plugins"), "PAAS_SOURCES": os.path.join(base, "sources"),
       "PAAS_TEAMS": os.path.join(base, "teams"), "PAAS_AUDIT_BIN": os.path.join(base, "audit"), "PATH": "/usr/bin:/bin"}
open(env["PAAS_AUDIT_BIN"], "w").write(f'#!/bin/sh\necho "$(id -un) $*" >> {log}\n')
os.chmod(env["PAAS_AUDIT_BIN"], 0o755)
open(log, "w").close()
os.chmod(log, 0o666)
USERS = ("mkfa", "mkfb", "mkfc")
for u in USERS:
    if subprocess.run(["id", u], capture_output=True).returncode:
        subprocess.run(["useradd", "-m", u], check=True)


def run(user, *args, ok=True):
    home = pwd.getpwnam(user).pw_dir if user != "root" else "/root"
    cmd = ([] if user == "root" else ["runuser", "-u", user, "--"]) + ["env", f"HOME={home}"] + [f"{k}={v}" for k, v in env.items()]
    r = subprocess.run(cmd + [sys.executable, tool, *args], capture_output=True, text=True)
    assert (r.returncode == 0) == ok, (args, r.stdout, r.stderr)
    return r.stdout


def as_user(user, fn):
    """run fn in a child that is that user (to plant files the way they could)"""
    pid = os.fork()
    if pid == 0:
        pw = pwd.getpwnam(user)
        os.setgid(pw.pw_gid)
        os.setuid(pw.pw_uid)
        try:
            fn()
            os._exit(0)
        except BaseException as e:
            print(e)
            os._exit(1)
    return os.waitpid(pid, 0)[1] == 0


def rows(user="mkfa"):
    return {r["id"]: r for r in json.loads(run(user, "list", "--json"))}


try:
    run("root", "publish", os.path.join(here, "..", "market"), "--mcp", os.path.join(here, "..", "market", "mcp.json"))
    st = os.stat(fb)
    assert st.st_mode & 0o7777 == 0o1777, oct(st.st_mode)            # world-writable, sticky
    os.makedirs(os.path.join(mk, "contrib"))
    subprocess.run(["chmod", "-R", "a+rX", mk], check=True)
    for u in USERS:
        os.makedirs(os.path.join(mk, "contrib", u))
        shutil.chown(os.path.join(mk, "contrib", u), u)

    a, b = "skill/mcp-builder", "skill/theme-factory"
    run("mkfa", "add", a, b)
    run("mkfb", "add", a)
    run("mkfa", "rate", a, "up")
    run("mkfb", "rate", a, "down")
    run("mkfb", "rate", b, "up")
    run("mkfb", "rate", b, "clear")
    run("mkfb", "rate", "skill/nope", "up", ok=False)
    run("mkfb", "rate", a, "sideways", ok=False)
    r = rows()
    assert (r[a]["users"], r[a]["up"], r[a]["down"], r[a]["mine"]) == (2, 1, 1, "up"), r[a]
    assert (r[b]["users"], r[b]["up"], r[b]["down"], r[b]["mine"]) == (1, 0, 0, ""), r[b]
    assert r[a]["by"] == "platform" and r[a]["updated"].startswith("20") and r[a]["updated"].endswith("Z"), r[a]
    assert rows("mkfb")[a]["mine"] == "down"

    run("mkfb", "remove", a)
    assert rows()[a]["users"] == 1
    lines = open(log).read().splitlines()
    for want in ("mkfa log market-add item=skill/mcp-builder", "mkfa log market-rate item=skill/mcp-builder vote=up",
                 "mkfb log market-rate item=skill/theme-factory vote=clear", "mkfb log market-remove item=skill/mcp-builder"):
        assert want in lines, (want, lines)

    # an existing install (state from before feedback existed) is counted at the next list
    data = json.load(open(os.path.join(fb, "mkfa.json")))
    data["installed"] = []
    json.dump(data, open(os.path.join(fb, "mkfa.json"), "w"))
    assert rows()[b]["users"] == 1

    # forgeries: mkfb writes a file named after root and one after a missing user, and links mkfc.json to a copy of its own
    def plant():
        fake = {"installed": [b], "ratings": {b: 1}}
        json.dump(fake, open(os.path.join(fb, "root.json"), "w"))
        json.dump(fake, open(os.path.join(fb, "no-such-user-xyz.json"), "w"))
        json.dump(fake, open(os.path.join(scratch, "real.json"), "w"))
        os.symlink(os.path.join(scratch, "real.json"), os.path.join(fb, "mkfc.json"))
    assert as_user("mkfb", plant)
    assert not as_user("mkfb", lambda: open(os.path.join(fb, "mkfa.json"), "w").write("{}"))   # not another's file
    r = rows()
    assert (r[b]["users"], r[b]["up"]) == (1, 0), r[b]

    # mkfc cannot write over the link mkfb planted (sticky folder): an error, nothing followed
    run("mkfc", "rate", b, "up", ok=False)
    assert json.load(open(os.path.join(scratch, "real.json")))["ratings"][b] == 1
    assert as_user("mkfb", lambda: os.remove(os.path.join(fb, "mkfc.json")))
    # its own link is replaced by a plain file, the target untouched
    def own_link():
        open(os.path.join(scratch, "mkfc-target.json"), "w").write("{}")
        os.symlink(os.path.join(scratch, "mkfc-target.json"), os.path.join(fb, "mkfc.json"))
    assert as_user("mkfc", own_link)
    run("mkfc", "rate", b, "up")
    assert not os.path.islink(os.path.join(fb, "mkfc.json")) and open(os.path.join(scratch, "mkfc-target.json")).read() == "{}"
    assert rows()[b]["up"] == 1

    # shared items carry the person and the time they shared it; re-indexing keeps "updated" while nothing changed
    sk = os.path.join(pwd.getpwnam("mkfa").pw_dir, ".claude", "skills", "my-notes")
    os.makedirs(sk, exist_ok=True)
    open(os.path.join(sk, "SKILL.md"), "w").write("---\nname: my-notes\ndescription: notes\n---\nbody\n")
    subprocess.run(["chown", "-R", "mkfa:", os.path.dirname(os.path.dirname(sk))], check=True)
    run("mkfa", "share", "skill/my-notes")
    r = rows("mkfb")["skill/my-notes"]
    assert r["by"] == "mkfa" and r["updated"], r
    before = {i["name"]: i["updated"] for i in json.load(open(os.path.join(mk, "index.json")))}
    time.sleep(1.1)
    run("root", "reindex")
    assert before == {i["name"]: i["updated"] for i in json.load(open(os.path.join(mk, "index.json")))}

    # cheap: 300 more people's files still list fast
    for i in range(300):
        json.dump({"installed": [a, b], "ratings": {a: 1}}, open(os.path.join(fb, f"ghost{i}.json"), "w"))
    t = time.time()
    rows()
    took = time.time() - t
    assert took < 3, took
    print(f"ok (list with 300 extra feedback files: {took:.2f}s)")
finally:
    shutil.rmtree(base, ignore_errors=True)
    for u in USERS:
        subprocess.run(["userdel", "-r", u], capture_output=True)
