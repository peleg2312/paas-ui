"""The Marketplace in git (paas-market git setup / sync): published skills, agents and MCP servers become plugins of a
standard Claude Code plugin marketplace in a git repository (commits by the people who published them, no tokens), plugins
others push there show in the Marketplace, unpublish removes them. As root with two test users and a local bare repository:
python3 tests/test_market_git.py"""
import json, os, pwd, shutil, subprocess, sys, tempfile

if os.geteuid() != 0:
    print("skipped: needs root (makes test users)")
    sys.exit(77)
here = os.path.dirname(os.path.abspath(__file__))
tool = os.path.join(here, "..", "market", "paas_market.py")
base = tempfile.mkdtemp(prefix="mkgit-")
os.chmod(base, 0o755)
mk = os.path.join(base, "marketplace")
repo = os.path.join(base, "remote.git")
clone = os.path.join(base, "market-git")
fake = os.path.join(base, "claude")      # a stand-in claude: mcp add-json / remove in ~/.claude.json, plugin commands logged
open(fake, "w").write("""#!/usr/bin/env python3
import json, os, sys
a = sys.argv[1:]
f = os.path.expanduser("~/.claude.json")
d = json.load(open(f)) if os.path.exists(f) else {}
if a[:2] == ["mcp", "add-json"]:
    d.setdefault("mcpServers", {})[a[4]] = json.loads(a[5])
elif a[:2] == ["mcp", "remove"]:
    d.get("mcpServers", {}).pop(a[-1], None)
elif a[:1] == ["plugin"]:
    open(os.path.expanduser("~/plugin-calls"), "a").write(" ".join(a) + "\\n")
json.dump(d, open(f, "w"))
""")
os.chmod(fake, 0o755)
env = {"CLAUDE_CLI_PATH": fake, "PAAS_MARKET": mk, "PAAS_PLUGINS": os.path.join(base, "plugins"), "PAAS_SOURCES": os.path.join(base, "sources"),
       "PAAS_TEAMS": os.path.join(base, "teams"), "PAAS_MARKET_GIT_CFG": os.path.join(base, "etc", "git.json"),
       "PAAS_MARKET_GIT": clone, "PATH": "/usr/bin:/bin", "GIT_CONFIG_GLOBAL": "/dev/null"}
A, B = "mkga", "mkgb"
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
    open(p, "w").write(data)
    subprocess.run(["chown", "-R", f"{user}:", os.path.join(pwd.getpwnam(user).pw_dir, ".claude")], check=True)


def git(*args, cwd=None):
    return subprocess.run(["git", "-c", "safe.directory=*", *args], cwd=cwd, capture_output=True, text=True, check=True,
                          env={**os.environ, "GIT_CONFIG_GLOBAL": "/dev/null"}).stdout


def listing(user):
    return {r["id"]: r for r in json.loads(run(user, "list", "--json"))}


def remote_tree():
    out = os.path.join(base, f"check-{len(os.listdir(base))}")
    git("clone", "-q", repo, out)
    return out


try:
    for u in (A, B):
        shutil.rmtree(os.path.join(pwd.getpwnam(u).pw_dir, ".claude"), ignore_errors=True)
    git("init", "-q", "--bare", "-b", "main", repo)
    run("root", "publish", os.path.join(here, "..", "market"), "--mcp", os.path.join(here, "..", "market", "mcp.json"))
    os.makedirs(os.path.join(mk, "contrib"))
    subprocess.run(["chmod", "-R", "a+rX", mk], check=True)
    for u in (A, B):
        os.makedirs(os.path.join(mk, "contrib", u))
        shutil.chown(os.path.join(mk, "contrib", u), u)

    # set up on an empty repository: the first commit is the catalog with the platform's skills and agents
    out = run("root", "git", "setup", repo, "--name", "paas-test")
    assert "paas-test" in out, out
    t = remote_tree()
    m = json.load(open(os.path.join(t, ".claude-plugin", "marketplace.json")))
    assert m["name"] == "paas-test" and m["owner"]["name"] and any(p["name"] == "skill-creator" for p in m["plugins"]), m
    assert os.path.isfile(os.path.join(t, "plugins", "skill-creator", "skills", "skill-creator", "SKILL.md"))
    assert os.path.isfile(os.path.join(t, "plugins", "Explore", "agents", "Explore.md"))
    assert os.path.isfile(os.path.join(t, "README.md"))
    st = json.loads(run(A, "git", "status", "--json"))
    assert st["on"] and st["url"] == repo and st["name"] == "paas-test" and not st["error"], st

    # A publishes a skill and an MCP server with a shared token: in git as A's commits, the token never
    put(A, "skills/vm-check/SKILL.md", "---\nname: vm-check\ndescription: Check a VM's health\n---\nRun uptime.\n")
    run(A, "share", "skill/vm-check", "--summary=Quick VM health", "--tags=vm,ops")
    assert os.listdir(os.path.join(mk, "git-queue")) == [A]            # the path unit's cue
    assert json.loads(run(A, "mine", "--json"))[0]["git"] == "pending"
    secret = "s3cr3t-token-value-123"
    run(A, "new", "mcp", "ticket-api", stdin=json.dumps({"description": "Tickets", "url": "http://tix.example:8000/mcp", "token": secret}))
    run("root", "git", "sync")
    assert os.listdir(os.path.join(mk, "git-queue")) == []
    assert json.loads(run(A, "mine", "--json"))[0]["git"] == "in git"
    t = remote_tree()
    pj = json.load(open(os.path.join(t, "plugins", "vm-check", ".claude-plugin", "plugin.json")))
    pm = json.load(open(os.path.join(t, "plugins", "vm-check", ".claude-plugin", "paas.json")))
    assert pj["author"]["name"] == A and pm["kind"] == "skill" and pj["keywords"] == ["vm", "ops"], pj
    assert pm["summary"] == "Quick VM health" and pm["by"] == A, pm
    mcp = json.load(open(os.path.join(t, "plugins", "ticket-api", ".mcp.json")))
    assert mcp["mcpServers"]["ticket-api"]["headers"]["Authorization"] == "Bearer ${TICKET_API_TOKEN}", mcp
    assert secret not in subprocess.run(["grep", "-r", secret, t], capture_output=True, text=True).stdout
    assert secret not in git("log", "-p", "--all", cwd=t)
    authors = git("log", "--format=%an", cwd=t).split()
    assert authors.count(A) == 2, authors
    m = json.load(open(os.path.join(t, ".claude-plugin", "marketplace.json")))
    assert {"vm-check", "ticket-api"} <= {p["name"] for p in m["plugins"]}

    # root writes the clone everyone reads: a link in a person's folder must not carry a file only root (or A) can read
    # into it, and one broken item must not take the Marketplace or the sync down for the others
    private = os.path.join(base, "root-only")
    open(private, "w").write("---\nname: x\ndescription: ROOT-ONLY-TEXT\n---\nROOT-ONLY-TEXT\n")
    os.chmod(private, 0o600)
    ca = os.path.join(mk, "contrib", B)
    for d in ("agents", "mcp", "skills/leak"):
        os.makedirs(os.path.join(ca, d))
    os.symlink(private, os.path.join(ca, "agents", "leak-agent.md"))
    open(os.path.join(ca, "skills", "leak", "SKILL.md"), "w").write("---\nname: leak\ndescription: ok\n---\nfine\n")
    os.symlink(private, os.path.join(ca, "skills", "leak", "more.md"))
    open(os.path.join(ca, "mcp", "bad.json"), "w").write("[]")
    subprocess.run(["chown", "-R", "-h", f"{B}:", ca], check=True)
    run(A, "list")
    run("root", "git", "sync")
    t2 = remote_tree()
    assert "ROOT-ONLY-TEXT" not in git("log", "-p", "--all", cwd=t2), "a root-only file went into the git marketplace"
    assert os.path.isfile(os.path.join(t2, "plugins", "leak", "skills", "leak", "SKILL.md"))
    shutil.rmtree(ca)
    os.makedirs(ca)
    shutil.chown(ca, B)
    run("root", "git", "sync")
    git("pull", "-q", cwd=t)

    # someone adds a plugin to the repository from outside (a laptop): B sees it, as a plugin, and an agent wrapped the same way
    os.makedirs(os.path.join(t, "plugins", "lint-kit", ".claude-plugin"))
    json.dump({"name": "lint-kit", "description": "Lint commands"}, open(os.path.join(t, "plugins", "lint-kit", ".claude-plugin", "plugin.json"), "w"))
    os.makedirs(os.path.join(t, "plugins", "lint-kit", "commands"))
    open(os.path.join(t, "plugins", "lint-kit", "commands", "lint.md"), "w").write("Run the linter.\n")
    os.makedirs(os.path.join(t, "plugins", "reviewer", ".claude-plugin"))
    os.makedirs(os.path.join(t, "plugins", "reviewer", "agents"))
    json.dump({"name": "reviewer", "description": "Code reviewer", "author": {"name": "dana"}},
              open(os.path.join(t, "plugins", "reviewer", ".claude-plugin", "plugin.json"), "w"))
    json.dump({"kind": "agent", "by": "dana"}, open(os.path.join(t, "plugins", "reviewer", ".claude-plugin", "paas.json"), "w"))
    open(os.path.join(t, "plugins", "reviewer", "agents", "reviewer.md"), "w").write(
        "---\nname: reviewer\ndescription: Code reviewer\n---\nReview it.\n")
    m["plugins"] += [{"name": "lint-kit", "source": "./plugins/lint-kit", "description": "Lint commands"},
                     {"name": "reviewer", "source": "./plugins/reviewer", "description": "Code reviewer"}]
    json.dump(m, open(os.path.join(t, ".claude-plugin", "marketplace.json"), "w"), indent=2)
    git("-c", "user.name=dana", "-c", "user.email=dana@laptop", "add", "-A", cwd=t)
    git("-c", "user.name=dana", "-c", "user.email=dana@laptop", "commit", "-qm", "lint-kit and reviewer", cwd=t)
    git("push", "-q", "origin", "HEAD:main", cwd=t)
    run("root", "git", "sync")
    rows = listing(B)
    assert rows["plugin/lint-kit"]["git"] == "in git" and rows["plugin/lint-kit"]["ready"], rows["plugin/lint-kit"]
    assert rows["agent/reviewer"]["author"] == "dana" and rows["agent/reviewer"]["by"] == "dana", rows["agent/reviewer"]
    assert rows["skill/vm-check"]["author"] == A and rows["skill/vm-check"]["git"] == "in git"
    assert rows["mcp/ticket-api"]["author"] == A
    run(B, "add", "plugin/lint-kit")
    calls = open(os.path.join(pwd.getpwnam(B).pw_dir, "plugin-calls")).read()
    assert f"plugin marketplace add {clone}" in calls and "plugin install lint-kit@paas-test" in calls, calls
    run(B, "add", "agent/reviewer")
    assert os.path.isfile(os.path.join(pwd.getpwnam(B).pw_dir, ".claude", "agents", "reviewer.md"))
    assert "Review it." in run(B, "view", "agent/reviewer")
    # the name is taken for B now
    put(B, "agents/reviewer.md", "---\nname: reviewer\ndescription: mine\n---\nx\n")
    shutil.rmtree(os.path.join(pwd.getpwnam(B).pw_dir, ".claude", "paas-market.json"), ignore_errors=True)
    # dana's plugins survive our sync (not ours to remove), A's unpublish removes A's from git
    run(A, "unshare", "skill/vm-check")
    run("root", "git", "sync")
    t = remote_tree()
    names = {p["name"] for p in json.load(open(os.path.join(t, ".claude-plugin", "marketplace.json")))["plugins"]}
    assert "vm-check" not in names and {"lint-kit", "reviewer", "ticket-api"} <= names, names
    assert not os.path.exists(os.path.join(t, "plugins", "vm-check"))
    assert json.load(open(os.path.join(t, ".claude-plugin", "marketplace.json")))["renames"]["vm-check"] is None
    # a name someone else already has in git is not overwritten: reported instead
    put(A, "skills/lint-kit/SKILL.md", "---\nname: lint-kit\ndescription: another\n---\nx\n")
    run(A, "share", "skill/lint-kit", ok=False)                        # taken: the Marketplace already lists dana's plugin
    # the clone is readable by everyone, and a pushed race is retried
    assert oct(os.stat(clone).st_mode & 0o777) == "0o755"
    run("root", "git", "sync")
    print("ok: git marketplace (setup on an empty repository, publish as commits by the person, no tokens, outside plugins, "
          "unpublish, names taken)")
finally:
    os.environ.get("KEEP") or shutil.rmtree(base, ignore_errors=True)
