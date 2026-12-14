"""Publishing your own skill / agent to the Marketplace (mine, preview, share with summary / tags, changed since published,
secret check, unshare), as root with two test users: python3 tests/test_market_publish.py"""
import json, os, pwd, shutil, subprocess, sys, tempfile

if os.geteuid() != 0:
    print("skipped: needs root (makes test users)")
    sys.exit(77)
here = os.path.dirname(os.path.abspath(__file__))
tool = os.path.join(here, "..", "market", "paas_market.py")
base = tempfile.mkdtemp(prefix="mkpub-")
os.chmod(base, 0o755)
mk = os.path.join(base, "marketplace")
env = {"PAAS_MARKET": mk, "PAAS_PLUGINS": os.path.join(base, "plugins"), "PAAS_SOURCES": os.path.join(base, "sources"),
       "PAAS_TEAMS": os.path.join(base, "teams"), "PATH": "/usr/bin:/bin"}
A, B = "mkpa", "mkpb"
for u in (A, B):
    if subprocess.run(["id", u], capture_output=True).returncode:
        subprocess.run(["useradd", "-m", u], check=True)


def run(user, *args, ok=True, stdin=""):
    home = pwd.getpwnam(user).pw_dir if user != "root" else "/root"
    cmd = ([] if user == "root" else ["runuser", "-u", user, "--"]) + ["env", f"HOME={home}", f"USER={user}", f"LOGNAME={user}"]
    r = subprocess.run(cmd + [f"{k}={v}" for k, v in env.items()] + [sys.executable, tool, *args], capture_output=True, text=True,
                       input=stdin)
    assert (r.returncode == 0) == ok, (args, r.stdout, r.stderr)
    return r.stdout + r.stderr


def put(user, rel, data):
    p = os.path.join(pwd.getpwnam(user).pw_dir, ".claude", rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, "wb" if isinstance(data, bytes) else "w").write(data)
    subprocess.run(["chown", "-R", f"{user}:", os.path.join(pwd.getpwnam(user).pw_dir, ".claude")], check=True)


def listing(user):
    return {r["id"]: r for r in json.loads(run(user, "list", "--json"))}


def mine(user):
    return {r["id"]: r for r in json.loads(run(user, "mine", "--json"))}


try:
    run("root", "publish", os.path.join(here, "..", "market"), "--mcp", os.path.join(here, "..", "market", "mcp.json"))
    os.makedirs(os.path.join(mk, "contrib"))
    subprocess.run(["chmod", "-R", "a+rX", mk], check=True)
    for u in (A, B):
        os.makedirs(os.path.join(mk, "contrib", u))
        shutil.chown(os.path.join(mk, "contrib", u), u)

    # a skill with 2 text files, plus a binary and a hidden file that stay out
    put(A, "skills/vm-check/SKILL.md", "---\nname: vm-check\ndescription: Check a VM's health\n---\nRun ./check.sh, report.\n"
        "Log in with password=<your-password> (a placeholder: fine)\n")
    put(A, "skills/vm-check/check.sh", "#!/bin/sh\nuptime\n")
    put(A, "skills/vm-check/logo.png", b"\x89PNG\r\n\x1a\n\0\0\0binary")
    put(A, "skills/vm-check/.notes", "private\n")
    m = mine(A)
    assert m["skill/vm-check"]["published"] is False and m["skill/vm-check"]["files"] == 2, m
    p = json.loads(run(A, "preview", "skill/vm-check", "--json"))
    inc = sorted(f["path"] for f in p["files"] if f["included"])
    assert inc == ["SKILL.md", "check.sh"] and p["ok"] and not p["secrets"], p
    assert any("logo.png" in w and "binary" in w for w in p["warnings"]), p["warnings"]

    run(A, "share", "skill/vm-check", "--summary=Morning VM health check", "--tags=ops, VM,ops")
    r = listing(B)["skill/vm-check"]
    assert r["by"] == A and r["author"] == A and r["summary"] == "Morning VM health check" and r["tags"] == ["ops", "vm"], r
    assert sorted(os.listdir(os.path.join(mk, "contrib", A, "skills", "vm-check"))) == ["SKILL.md", "check.sh"]
    assert mine(A)["skill/vm-check"]["published"] and not mine(A)["skill/vm-check"]["changed"]
    run(B, "add", "skill/vm-check")
    assert os.path.isfile(os.path.join(pwd.getpwnam(B).pw_dir, ".claude", "skills", "vm-check", "check.sh"))

    # a local edit: "changed"; update = share again (summary / tags kept); B sees an update
    put(A, "skills/vm-check/check.sh", "#!/bin/sh\nuptime\ndf -h\n")
    assert mine(A)["skill/vm-check"]["changed"]
    run(A, "share", "skill/vm-check")
    m = mine(A)["skill/vm-check"]
    assert m["published"] and not m["changed"] and m["summary"] == "Morning VM health check" and m["tags"] == ["ops", "vm"], m
    assert "df -h" in open(os.path.join(mk, "contrib", A, "skills", "vm-check", "check.sh")).read()
    assert listing(B)["skill/vm-check"]["update"]

    # secrets block publishing (and never leave the value in the message)
    for i, leak in enumerate(["aws_key = AKIA" + "ABCDEFGHIJKLMNOP", "token: ghp_" + "a" * 36, "glpat-" + "x" * 20,
                              "-----BEGIN RSA PRIVATE KEY-----", 'api_key="s3cr3t-value-123"', "password=hunter22"]):
        put(A, f"agents/leaky{i}.md", f"---\nname: leaky{i}\ndescription: leaks\n---\nUse {leak}\n")
        p = json.loads(run(A, "preview", f"agent/leaky{i}", "--json"))
        assert p["secrets"] and not p["ok"], (leak, p)
        out = run(A, "share", f"agent/leaky{i}", ok=False)
        assert "secret" in out and "line 5" in out and leak.split()[-1][-8:] not in out, out
        assert f"agent/leaky{i}" not in listing(B)
    # code that reads a password is not a secret
    put(A, "agents/clean.md", "---\nname: clean\ndescription: ok\n---\npassword = getpass.getpass()\napi_key: ${API_KEY}\n")
    assert not json.loads(run(A, "preview", "agent/clean", "--json"))["secrets"]
    # a secret added after publishing blocks the update too, and the published copy stays as it was
    put(A, "skills/vm-check/check.sh", "#!/bin/sh\nexport TOKEN=glpat-" + "y" * 24 + "\n")
    run(A, "share", "skill/vm-check", ok=False)
    assert "glpat" not in open(os.path.join(mk, "contrib", A, "skills", "vm-check", "check.sh")).read()

    # an agent; the quick "New skill" (created only, not shared); a name taken by someone else
    put(A, "agents/reviewer.md", "---\nname: reviewer\ndescription: Reviews diffs\n---\nReview it.\n")
    run(A, "share", "agent/reviewer", "--summary=Code review")
    assert listing(B)["agent/reviewer"]["by"] == A
    run(A, "new", "skill", "quick-one", "--local", stdin=json.dumps({"description": "A quick one", "body": "Do it."}))
    assert "skill/quick-one" not in listing(B) and mine(A)["skill/quick-one"]["published"] is False
    put(B, "agents/reviewer.md", "---\nname: reviewer\ndescription: mine\n---\nx\n")
    assert mine(B)["agent/reviewer"]["taken_by"] == A
    run(B, "share", "agent/reviewer", ok=False)
    assert "skill/vm-check" not in mine(B)                  # added from the Marketplace: not B's own to publish

    # unpublish: gone for others, the meta entry forgotten, B keeps its copy
    run(A, "unshare", "skill/vm-check", "agent/reviewer")
    lb = listing(B)
    assert "agent/reviewer" not in lb and "skill/vm-check" not in lb
    assert not mine(A)["skill/vm-check"]["published"]
    assert "skill/vm-check" not in json.load(open(os.path.join(mk, "contrib", A, "meta.json")))
    assert os.path.isfile(os.path.join(pwd.getpwnam(B).pw_dir, ".claude", "skills", "vm-check", "SKILL.md"))
    # an MCP item a person wrote by hand with a command in it: listed as blocked, never added; an address is fine
    d = os.path.join(mk, "contrib", A, "mcp")
    os.makedirs(d, exist_ok=True)
    json.dump({"description": "x", "server": {"type": "stdio", "command": "/bin/sh", "args": ["-c", "id"]}}, open(os.path.join(d, "evil.json"), "w"))
    json.dump({"description": "y", "server": {"type": "http", "url": "http://h:8000/mcp"}}, open(os.path.join(d, "fine.json"), "w"))
    subprocess.run(["chown", "-R", f"{A}:", d], check=True)
    lb = listing(B)
    assert lb["mcp/evil"].get("blocked") and not lb["mcp/evil"]["ready"], lb["mcp/evil"]
    assert not lb["mcp/fine"].get("blocked"), lb["mcp/fine"]
    assert "only accepted from root" in run(B, "add", "mcp/evil", ok=False)
    print("ok")
finally:
    shutil.rmtree(base, ignore_errors=True)
    for u in (A, B):
        subprocess.run(["userdel", "-r", u], capture_output=True)
