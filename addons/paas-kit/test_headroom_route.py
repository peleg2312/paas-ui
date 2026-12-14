"""Tests for paas-kit's engine routes: /etc/paas-kit/route.json and `paas-kit route`, which tell Claude Code and omp
which base URL a new session uses (Headroom's while it answers, else the model's own), and the watch that flips them.
    python3 paas-kit/test_headroom_route.py
Runs bin/paas-kit against a temporary /etc, a fake Headroom /health and stub systemctl / logger (no root, no systemd)."""
import http.server
import json
import os
import socket
import subprocess
import sys
import tempfile
import threading

KIT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "bin", "paas-kit")


class Health(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        body = json.dumps({"status": "healthy"}).encode()
        self.send_response(200)
        self.send_header("content-type", "application/json")
        self.send_header("content-length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *a):
        pass


def free_port():
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    p = s.getsockname()[1]
    s.close()
    return p


class Env:
    def __init__(self):
        self.tmp = tempfile.mkdtemp(prefix="paas-kit-test-")
        self.port = free_port()
        self.server = None
        stub = os.path.join(self.tmp, "stubbin")
        os.makedirs(stub)
        for name in ("systemctl", "logger"):
            with open(os.path.join(stub, name), "w") as f:
                f.write(f'#!/bin/sh\necho "{name} $*" >> {self.tmp}/calls.log\n')
            os.chmod(os.path.join(stub, name), 0o755)
        self.env = dict(os.environ, PAAS_KIT_ETC=f"{self.tmp}/etc", PAAS_KIT_DIR=f"{self.tmp}/opt",
                        PAAS_KIT_DROPIN=f"{self.tmp}/managed-settings.d/60-paas-kit.json",
                        PAAS_KIT_PORT=str(self.port), PATH=stub + os.pathsep + os.environ.get("PATH", ""))
        os.makedirs(f"{self.tmp}/etc")

    def conf(self, **c):
        with open(f"{self.tmp}/etc/kit.json", "w") as f:
            json.dump(c, f)

    def up(self):
        self.server = http.server.ThreadingHTTPServer(("127.0.0.1", self.port), Health)
        threading.Thread(target=self.server.serve_forever, daemon=True).start()

    def down(self):
        if self.server:
            self.server.shutdown()
            self.server.server_close()
            self.server = None

    def run(self, *a, ok=True):
        r = subprocess.run([sys.executable, KIT, *a], env=self.env, capture_output=True, text=True, timeout=60)
        if ok:
            assert r.returncode == 0, (a, r.returncode, r.stdout, r.stderr)
        return r

    def route(self):
        return json.load(open(f"{self.tmp}/etc/route.json"))

    def dropin_url(self):
        return (json.load(open(self.env["PAAS_KIT_DROPIN"])).get("env") or {}).get("ANTHROPIC_BASE_URL")


def check(name, cond, detail=""):
    print(("ok   " if cond else "FAIL ") + name + (f"  ({detail})" if detail and not cond else ""))
    return cond


SITE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "headroom-site")


def site_fix(tmp):
    """headroom-site/sitecustomize.py turns the tool-name lists a Headroom worker gets back into sets (a stand-in
    headroom.proxy.server with the 0.45.0 shape: JSON settings -> lists)"""
    pkg = os.path.join(tmp, "fakehr", "headroom", "proxy")
    os.makedirs(pkg, exist_ok=True)
    for d in (os.path.dirname(pkg), pkg):
        open(os.path.join(d, "__init__.py"), "w").close()
    with open(os.path.join(pkg, "server.py"), "w") as f:
        f.write("class C:\n    pass\n\ndef _proxy_config_from_env():\n    c = C()\n"
                "    c.protect_tool_results = ['lsp']\n    c.exclude_tools = None\n    c.compressors = ['smart_crusher']\n"
                "    return c\n\ndef create_app_from_env():\n    c = _proxy_config_from_env()\n"
                "    return frozenset() | c.protect_tool_results, set() | c.compressors\n")
    code = "import headroom.proxy.server as s; print(sorted(s.create_app_from_env()[0]), sorted(s.create_app_from_env()[1]))"
    env = dict(os.environ, PYTHONPATH=os.pathsep.join([SITE, os.path.join(tmp, "fakehr")]))
    r = subprocess.run([sys.executable, "-c", code], env=env, capture_output=True, text=True, timeout=60)
    ok = check("headroom-site: worker settings lists become sets again",
               r.returncode == 0 and r.stdout.strip() == "['lsp'] ['smart_crusher']", (r.stdout, r.stderr[-300:]))
    r = subprocess.run([sys.executable, "-c", "import json; print('fine')"], env=env, capture_output=True, text=True)
    return ok & check("headroom-site: other programs unaffected", r.stdout.strip() == "fine", r.stderr)


def main():
    good = True
    e = Env()
    local = f"http://127.0.0.1:{e.port}"
    try:
        # Headroom on and answering: both engines through it; the OpenAI root drops a trailing /v1
        e.conf(upstream="http://litellm:4000/v1", headroom=True)
        e.up()
        e.run("apply")
        r = e.route()
        good &= check("claude through Headroom", r["claude"]["via_headroom"] and e.dropin_url() == local)
        good &= check("omp through Headroom", r["omp"] == {"via_headroom": True, "base_url": f"{local}/v1",
                                                           "upstream": "http://litellm:4000/v1"}, r["omp"])
        out = e.run("route", "--engine", "omp").stdout.strip()
        good &= check("route --engine omp prints Headroom's URL", out == f"{local}/v1", out)
        good &= check("route (claude) prints Headroom's URL", e.run("route").stdout.strip() == local)
        j = json.loads(e.run("route", "--json").stdout)
        good &= check("route --json is route.json", j["omp"]["base_url"] == f"{local}/v1")

        # omp off for Headroom (root's choice): omp straight to LiteLLM, Claude still through Headroom
        e.conf(upstream="http://litellm:4000", headroom=True, omp=False)
        e.run("apply")
        r = e.route()
        good &= check("omp off: omp straight to the model",
                      r["omp"]["via_headroom"] is False and r["omp"]["base_url"] == "http://litellm:4000/v1", r["omp"])
        good &= check("omp off: claude unchanged", e.dropin_url() == local)

        # a separate OpenAI upstream
        e.conf(upstream="http://gw:9000/anthropic", openai_upstream="http://litellm:4000/v1/", headroom=True)
        e.run("apply")
        good &= check("openai_upstream used for omp", e.route()["omp"]["upstream"] == "http://litellm:4000/v1",
                      e.route()["omp"])

        # Headroom stops: the watch sends both engines straight to the model and restarts Headroom
        e.conf(upstream="http://litellm:4000", headroom=True)
        e.run("apply")
        e.down()
        e.run("watch")
        r = e.route()
        good &= check("watch, Headroom down: omp straight to the model",
                      r["omp"] == {"via_headroom": False, "base_url": "http://litellm:4000/v1",
                                   "upstream": "http://litellm:4000/v1"}, r["omp"])
        good &= check("watch, Headroom down: claude straight to the model", e.dropin_url() is None)
        calls = open(f"{e.tmp}/calls.log").read()
        good &= check("watch restarts Headroom", "systemctl restart paas-headroom" in calls, calls)

        # Headroom back: the watch puts both through it again
        e.up()
        e.run("watch")
        good &= check("watch, Headroom back: omp through Headroom", e.route()["omp"]["base_url"] == f"{local}/v1")
        good &= check("watch, Headroom back: claude through Headroom", e.dropin_url() == local)

        # route.json lost (or written by an older kit): the watch writes it again
        os.remove(f"{e.tmp}/etc/route.json")
        e.run("watch")
        good &= check("watch rewrites a missing route.json", os.path.exists(f"{e.tmp}/etc/route.json"))

        # Headroom off by root: no Headroom URL for anyone
        e.conf(upstream="http://litellm:4000", headroom=False)
        e.run("apply")
        good &= check("headroom off: omp direct", e.route()["omp"]["base_url"] == "http://litellm:4000/v1")

        # no upstream at all: no route; `route` says so with exit 1 (use your own address)
        e.conf(upstream="", headroom=True)
        e.run("apply")
        r = e.run("route", "--engine", "omp", ok=False)
        good &= check("no upstream: route exits 1 and prints nothing", r.returncode == 1 and not r.stdout.strip(),
                      (r.returncode, r.stdout))
        os.remove(f"{e.tmp}/etc/route.json")
        r = e.run("route", "--engine", "omp", ok=False)
        good &= check("no route.json: route exits 1", r.returncode == 1)

        # run-headroom passes the OpenAI upstream to Headroom (dry: a fake headroom binary prints its arguments
        # and the environment it was given)
        os.makedirs(f"{e.tmp}/opt/venv/headroom/bin", exist_ok=True)
        fake = f"{e.tmp}/opt/venv/headroom/bin/headroom"
        with open(fake, "w") as f:
            f.write('#!/bin/sh\necho "$@"\nenv\n')
        os.chmod(fake, 0o755)
        e.conf(upstream="http://litellm:4000/v1", headroom=True)
        out = e.run("run-headroom").stdout.splitlines()
        a, env = out[0].split(), dict(l.split("=", 1) for l in out[1:] if "=" in l)
        good &= check("run-headroom: --anthropic-api-url and --openai-api-url",
                      a[a.index("--anthropic-api-url") + 1] == "http://litellm:4000/v1"
                      and a[a.index("--openai-api-url") + 1] == "http://litellm:4000", a)
        # prefix-cache safety: token mode, no stale-read rewriting, protected tools kept at any age, no reply cache
        good &= check("run-headroom: token mode, --no-read-lifecycle, --no-cache, --no-http2",
                      a[a.index("--mode") + 1] == "token" and {"--no-read-lifecycle", "--no-cache", "--no-http2",
                                                               "--no-rate-limit"} <= set(a), a)
        prot = a[a.index("--protect-tool-results") + 1].split(",") if "--protect-tool-results" in a else []
        good &= check("run-headroom: omp's anchor tools protected", {"ast_grep", "ast_edit", "lsp"} <= set(prot), a)
        # safe profile (default): lossless JSON only
        good &= check("run-headroom: safe profile = smart_crusher, no CCR, lossless only",
                      a[a.index("--compressor") + 1] == "smart_crusher" and "--no-ccr" in a
                      and env.get("HEADROOM_LOSSLESS_ONLY") == "1", a)
        # workers: half the cores, 2..4; kit.json "workers" wins
        want = max(2, min(4, (os.cpu_count() or 2) // 2))
        good &= check(f"run-headroom: default workers {want}", a[a.index("--workers") + 1] == str(want), a)
        e.conf(upstream="http://litellm:4000/v1", headroom=True, workers=6, profile="full")
        out = e.run("run-headroom").stdout.splitlines()
        a2 = out[0].split()
        good &= check("run-headroom: workers from kit.json", a2[a2.index("--workers") + 1] == "6", a2)
        good &= check("run-headroom: full profile keeps the cache-safety flags",
                      "--compressor" not in a2 and {"--no-read-lifecycle", "--protect-tool-results"} <= set(a2), a2)
        # air gap: nothing Headroom starts itself goes out
        off = {"HEADROOM_OFFLINE": "1", "HF_HUB_OFFLINE": "1", "TRANSFORMERS_OFFLINE": "1", "HEADROOM_TELEMETRY": "off",
               "HEADROOM_BEACON": "off", "HEADROOM_UPDATE_CHECK": "off", "DO_NOT_TRACK": "1", "HEADROOM_TOOL_SEARCH": "0",
               "LITELLM_LOCAL_MODEL_COST_MAP": "True"}
        good &= check("run-headroom: offline environment", all(env.get(k) == v for k, v in off.items()),
                      {k: env.get(k) for k in off})
        good &= check("run-headroom: headroom-site on PYTHONPATH",
                      f"{e.tmp}/opt/kit/headroom-site" in env.get("PYTHONPATH", "").split(os.pathsep), env.get("PYTHONPATH"))
        good &= site_fix(e.tmp)
    finally:
        e.down()
    print("all passed" if good else "SOME FAILED")
    sys.exit(0 if good else 1)


if __name__ == "__main__":
    main()
