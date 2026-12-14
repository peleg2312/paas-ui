"""My connections (paas-market connections / connect / disconnect), as root with a test user and a temp HOME:
python3 tests/test_market_connections.py"""
import http.server, json, os, pwd, shutil, socket, subprocess, sys, tempfile, threading, time, urllib.request

if os.geteuid() != 0:
    sys.exit("skip: needs root (makes a test user)")
here = os.path.dirname(os.path.abspath(__file__))
tool = os.path.abspath(os.path.join(here, "..", "market", "paas_market.py"))
tab = os.path.abspath(os.path.join(here, "..", "ui", "tabs", "paas-market"))
USER = "mkcx"
GOOD, OPS, PLAIN, STDIO = "good-token-1234567890", "ops-secret-abcdef123", "plain-secret-zyx987", "stdio-secret-qwe555"
SECRETS = (GOOD, OPS, PLAIN, STDIO)
if subprocess.run(["id", USER], capture_output=True).returncode:
    subprocess.run(["useradd", "-m", USER], check=True)
base = tempfile.mkdtemp(prefix="mkcx-")
os.chmod(base, 0o755)
home = os.path.join(base, "home")
mk = os.path.join(base, "marketplace")
log = os.path.join(base, "audit.log")
claude = shutil.which("claude") or ""
env = {"PAAS_MARKET": mk, "PAAS_PLUGINS": os.path.join(base, "plugins"), "PAAS_SOURCES": os.path.join(base, "sources"),
       "PAAS_TEAMS": os.path.join(base, "teams"), "PAAS_AUDIT_BIN": os.path.join(base, "audit"),
       "PATH": f"{os.path.dirname(claude) + ':' if claude else ''}/usr/bin:/bin", "HOME": home}


class H(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def do_GET(self):
        auth = self.headers.get("Authorization", "")
        want = {"/auth": GOOD, "/ops": OPS, "/plain": PLAIN}.get(self.path)
        if self.path == "/oauth":
            self.send_response(401)
            self.send_header("WWW-Authenticate", 'Bearer resource_metadata="http://127.0.0.1/.well-known/oauth-protected-resource"')
        elif self.path == "/err":
            self.send_response(503)
        elif want and auth != f"Bearer {want}":
            self.send_response(401)
            self.send_header("WWW-Authenticate", "Bearer")
        else:
            self.send_response(405 if self.path == "/ok" else 200)    # an MCP endpoint may refuse GET: still reachable
        self.send_header("Content-Length", "0")
        self.end_headers()


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), H)
threading.Thread(target=srv.serve_forever, daemon=True).start()
U = f"http://127.0.0.1:{srv.server_address[1]}"
hang = socket.socket()                                    # accepts and never answers
hang.bind(("127.0.0.1", 0))
hang.listen(16)
held = []
threading.Thread(target=lambda: [held.append(hang.accept()) for _ in iter(int, 1)], daemon=True).start()
HANG = f"http://127.0.0.1:{hang.getsockname()[1]}/mcp"


def run(*args, stdin="", ok=True, extra=None):
    e = {**env, **(extra or {})}
    cmd = ["runuser", "-u", USER, "--", "env", "-i"] + [f"{k}={v}" for k, v in e.items()] + [sys.executable, tool, *args]
    r = subprocess.run(cmd, input=stdin, capture_output=True, text=True, timeout=60)
    for s in SECRETS:
        assert s not in r.stdout + r.stderr, (args, "token printed")
    assert (r.returncode == 0) == ok, (args, r.stdout, r.stderr)
    return r.stdout


def conns(*flags, extra=None):
    t = time.time()
    out = json.loads(run("connections", "--json", *flags, extra=extra))
    return {r["id"]: r for r in out}, time.time() - t


def cj():
    return json.load(open(os.path.join(home, ".claude.json")))


def settings():
    return json.load(open(os.path.join(home, ".claude", "settings.json")))


try:
    open(env["PAAS_AUDIT_BIN"], "w").write(f'#!/bin/sh\necho "$(id -un) $*" >> {log}\n')
    os.chmod(env["PAAS_AUDIT_BIN"], 0o755)
    open(log, "w").close()
    os.chmod(log, 0o666)
    # the marketplace's personal-token item the person added
    os.makedirs(os.path.join(mk, "items", "mcp"))
    json.dump({"description": "x", "token": "personal", "server": {"type": "http", "url": f"{U}/auth"}},
              open(os.path.join(mk, "items", "mcp", "market-auth.json"), "w"))
    json.dump([], open(os.path.join(mk, "index.json"), "w"))
    # the person's Claude: user-scope servers, one project server, a team brain plugin with ${OPS_TOKEN} and one without
    c = os.path.join(home, ".claude")
    plug = os.path.join(c, "plugins", "cache", "paas-brains", "paas-brain-ops", "1.0.0")
    os.makedirs(os.path.join(plug, ".claude-plugin"))
    json.dump({"name": "paas-brain-ops"}, open(os.path.join(plug, ".claude-plugin", "plugin.json"), "w"))
    mcp_json = {"mcpServers": {"ops-api": {"type": "http", "url": f"{U}/ops", "headers": {"Authorization": "Bearer ${OPS_TOKEN}"}},
                               "ops-plain": {"type": "http", "url": f"{U}/plain"},
                               "ops-tool": {"command": "${CLAUDE_PLUGIN_ROOT}/bin/tool"}}}
    json.dump(mcp_json, open(os.path.join(plug, ".mcp.json"), "w"))
    os.makedirs(os.path.join(plug, "bin"))
    open(os.path.join(plug, "bin", "tool"), "w").write("#!/bin/sh\n")
    os.chmod(os.path.join(plug, "bin", "tool"), 0o755)
    json.dump({"version": 2, "plugins": {"paas-brain-ops@paas-brains": [{"scope": "user", "installPath": plug, "version": "1.0.0"}],
                                         "off-plugin@x": [{"scope": "user", "installPath": plug}]}},
              open(os.path.join(c, "plugins", "installed_plugins.json"), "w"))
    json.dump({"enabledPlugins": {"paas-brain-ops@paas-brains": True, "off-plugin@x": False}}, open(os.path.join(c, "settings.json"), "w"))
    json.dump({"installed": {"mcp/market-auth": "v1"}}, open(os.path.join(c, "paas-market.json"), "w"))
    json.dump({"mcpServers": {
        "mine-ok": {"type": "http", "url": f"{U}/ok?api_key=hide-me"},
        "market-auth": {"type": "http", "url": f"{U}/auth"},
        "oauth-srv": {"type": "http", "url": f"{U}/oauth"},
        "down-srv": {"type": "sse", "url": f"{U}/err"},
        "hang-srv": {"type": "http", "url": HANG},
        "tool-stdio": {"command": "sh", "args": ["-c", "true", "--token", "argv-secret"], "env": {"API_TOKEN": ""}},
        "missing-cmd": {"command": "/nonexistent/bin/x"}},
        "projects": {"/srv/app": {"mcpServers": {"proj-srv": {"type": "http", "url": f"{U}/ok"}}}}},
        open(os.path.join(home, ".claude.json"), "w"))
    subprocess.run(["chown", "-R", f"{USER}:", home], check=True)
    os.chmod(home, 0o700)
    before_plugin = open(os.path.join(plug, ".mcp.json")).read()

    # 1. every server, its source, its status; the hanging one within the time cap; nothing secret in the output
    r, took = conns()
    assert took < 10, took
    ids = set(r)
    assert {"user:mine-ok", "user:market-auth", "user:oauth-srv", "user:hang-srv", "user:tool-stdio", "user:missing-cmd",
            "plugin:paas-brain-ops@paas-brains:ops-api", "plugin:paas-brain-ops@paas-brains:ops-plain",
            "plugin:paas-brain-ops@paas-brains:ops-tool", "project:/srv/app:proj-srv"} <= ids, ids
    assert not any("off-plugin" in i for i in ids), ids
    st = {k: v["status"] for k, v in r.items()}
    OPSID, PLID = "plugin:paas-brain-ops@paas-brains:ops-api", "plugin:paas-brain-ops@paas-brains:ops-plain"
    assert st["user:mine-ok"] == "ok" and r["user:mine-ok"]["source"] == "mine", r["user:mine-ok"]
    assert "hide-me" not in json.dumps(r) and "argv-secret" not in json.dumps(r), "secrets in addresses"
    assert r["user:market-auth"]["source"] == "market" and st["user:market-auth"] == "needs_token" and r["user:market-auth"]["needs_token"]
    assert st["user:oauth-srv"] == "sign_in", r["user:oauth-srv"]
    assert st["user:down-srv"] == "unreachable" and st["user:hang-srv"] == "unreachable", (r["user:down-srv"], r["user:hang-srv"])
    assert st["user:tool-stdio"] == "needs_token" and st["user:missing-cmd"] == "unreachable"
    assert r[OPSID]["source"] == "team" and r[OPSID]["from"] == "Team brain ops" and st[OPSID] == "needs_token" and r[OPSID]["can_connect"]
    assert st[PLID] == "needs_token" and r[PLID]["can_connect"]
    assert st["plugin:paas-brain-ops@paas-brains:ops-tool"] == "ok", r["plugin:paas-brain-ops@paas-brains:ops-tool"]
    assert not r["project:/srv/app:proj-srv"]["can_connect"]
    print(f"connections: {len(r)} servers in {took:.1f}s (one hangs; probe 5 s)")

    # 2. cached for 60 s: the next call does not wait for the hanging server
    _, took2 = conns()
    assert took2 < 2, took2
    # 3. the overall cap holds even when one probe could wait longer
    r3, took3 = conns("--fresh", extra={"PAAS_CONN_TIMEOUT": "30", "PAAS_CONN_CAP": "3"})
    assert took3 < 6 and r3["user:hang-srv"]["status"] == "unreachable", (took3, r3["user:hang-srv"])
    assert os.stat(os.path.join(home, ".cache", "paas-market", "connections.json")).st_mode & 0o077 == 0

    # 4. connect: plugin ${VAR} -> settings.json env (plugin cache untouched)
    run("connect", "ops-api", stdin=OPS + "\n")
    assert settings()["env"]["OPS_TOKEN"] == OPS and settings()["enabledPlugins"]["paas-brain-ops@paas-brains"] is True
    assert os.stat(os.path.join(home, ".claude", "settings.json")).st_mode & 0o077 == 0
    assert open(os.path.join(plug, ".mcp.json")).read() == before_plugin
    # marketplace item (user scope) -> its Authorization header, via the claude command when there is one
    run("connect", "user:market-auth", stdin=GOOD)
    assert cj()["mcpServers"]["market-auth"]["headers"]["Authorization"] == f"Bearer {GOOD}"
    # plugin server without ${VAR} -> a user-scope copy with the same URL (Claude Code keeps the manual one); without claude
    run("mcp-connect", PLID, stdin=PLAIN, extra={"CLAUDE_CLI_PATH": "/nonexistent/claude"})
    o = cj()["mcpServers"]["ops-plain"]
    assert o["url"] == f"{U}/plain" and o["headers"]["Authorization"] == f"Bearer {PLAIN}", o
    assert oct(os.stat(os.path.join(home, ".claude.json")).st_mode & 0o777) == "0o600"
    # stdio -> its token variable in env
    run("connect", "tool-stdio", stdin=STDIO)
    assert cj()["mcpServers"]["tool-stdio"]["env"]["API_TOKEN"] == STDIO
    run("connect", "ops-api", stdin="", ok=False)                         # no token: nothing changes
    run("connect", "proj-srv", stdin="x", ok=False)                       # added for one folder: not here
    run("connect", "oauth-srv", stdin="\n", ok=False)
    r, _ = conns("--fresh")
    for i in (OPSID, "user:market-auth", PLID, "user:tool-stdio"):
        assert r[i]["token_set"] and r[i]["status"] == "ok" and r[i]["can_disconnect"], r[i]
    assert "user:ops-plain" not in r, "the override is shown on the plugin's row"
    text = open(log).read()
    assert f"{USER} log mcp-connect name=ops-api" in text and "name=ops-plain" in text, text

    # 5. the tab's backend: the token travels in the POST body and on stdin, the answer never has it
    p = subprocess.Popen(["runuser", "-u", USER, "--", "env", "-i"] + [f"{k}={v}" for k, v in env.items()]
                         + [f"PAAS_MARKET_BIN={tool}", "node", os.path.join(tab, "server.js")], stdout=subprocess.PIPE, text=True)
    try:
        port = json.loads(p.stdout.readline())["port"]

        def post(path, body):
            req = urllib.request.Request(f"http://127.0.0.1:{port}/{path}", data=json.dumps(body).encode(), method="POST",
                                         headers={"Content-Type": "application/json"})
            return json.loads(urllib.request.build_opener(urllib.request.ProxyHandler({})).open(req, timeout=30).read())
        a = post("connect", {"id": "user:market-auth", "token": GOOD + "2"})
        assert a["ok"] and GOOD not in json.dumps(a), a
        assert cj()["mcpServers"]["market-auth"]["headers"]["Authorization"] == f"Bearer {GOOD}2"
        assert not post("connect", {"id": "user:market-auth", "token": ""})["ok"]
        assert not post("connect", {"id": "../../etc", "token": "x"})["ok"]
        b = post("connections", {"fresh": True})
        assert b["ok"] and not any(s in json.dumps(b) for s in SECRETS) and len(b["rows"]) == len(r), b
        assert post("disconnect", {"id": "user:market-auth"})["ok"]
    finally:
        p.terminate()

    # 6. disconnect takes each token out again, and only that
    run("disconnect", OPSID)
    assert "OPS_TOKEN" not in settings().get("env", {}) and settings()["enabledPlugins"]
    run("disconnect", PLID, extra={"CLAUDE_CLI_PATH": "/nonexistent/claude"})
    assert "ops-plain" not in cj()["mcpServers"]
    run("disconnect", "tool-stdio")
    assert cj()["mcpServers"]["tool-stdio"]["env"] == {"API_TOKEN": ""}
    assert "headers" not in cj()["mcpServers"]["market-auth"] and cj()["mcpServers"]["market-auth"]["url"] == f"{U}/auth"
    r, _ = conns("--fresh")
    for i in (OPSID, "user:market-auth", PLID, "user:tool-stdio"):
        assert not r[i]["token_set"] and r[i]["status"] == "needs_token", r[i]
    assert "name=ops-api" in open(log).read().split("mcp-disconnect", 1)[1]
    assert open(os.path.join(plug, ".mcp.json")).read() == before_plugin
    # the remote-marketplace connect / disconnect still mean what they meant
    assert "https://<vm>:3443" in subprocess.run([sys.executable, tool, "connect", "http://x"], capture_output=True, text=True,
                                                 env={**env, "HOME": base}).stderr

    # 7. the tab: syntax, imports, shared block in sync
    subprocess.run(["node", "--check", os.path.join(tab, "index.js")], check=True)
    subprocess.run(["node", "--check", os.path.join(tab, "server.js")], check=True)
    m = subprocess.run(["node", "--input-type=module", "-e", f"const m = await import({json.dumps('file://' + os.path.join(tab, 'index.js'))});"
                        "if (typeof m.mount !== 'function' || typeof m.unmount !== 'function') process.exit(1)"], capture_output=True, text=True)
    assert m.returncode == 0, m.stderr
    subprocess.run([sys.executable, os.path.join(here, "..", "ui", "tabs", "sync-shared.py"), "--check"], check=True)
    print("ok")
finally:
    srv.shutdown()
    shutil.rmtree(base, ignore_errors=True)
    subprocess.run(["userdel", "-r", USER], capture_output=True)
