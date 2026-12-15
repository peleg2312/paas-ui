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


def scheme_and_ca(e):
    """A gateway on https only, with the site's own CA (the dark-site VM): an http address that does not answer becomes
    https when https answers with a trusted certificate (the site's CA from kit.json "ca"); untrusted, it stays as given
    and says what to do; an http address that answers is kept. Headroom is given the VM's list plus the site's CA."""
    import ssl
    d = os.path.join(e.tmp, "tls")
    os.makedirs(d)
    sh = lambda *a: subprocess.run(a, cwd=d, capture_output=True, check=True)
    try:
        sh("openssl", "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", "ca.key", "-out", "ca.pem", "-days", "2",
           "-subj", "/CN=Site Test CA", "-addext", "basicConstraints=critical,CA:TRUE",
           "-addext", "keyUsage=critical,keyCertSign,cRLSign")
        sh("openssl", "req", "-newkey", "rsa:2048", "-nodes", "-keyout", "srv.key", "-out", "srv.csr", "-subj", "/CN=127.0.0.1")
        open(os.path.join(d, "ext"), "w").write("subjectAltName=IP:127.0.0.1\nauthorityKeyIdentifier=keyid,issuer\n"
                                                "basicConstraints=CA:FALSE\n")
        sh("openssl", "x509", "-req", "-in", "srv.csr", "-CA", "ca.pem", "-CAkey", "ca.key", "-CAcreateserial", "-out",
           "srv.pem", "-days", "2", "-extfile", "ext")
    except (OSError, subprocess.CalledProcessError):
        print("skip scheme/CA checks (no openssl)")
        return True
    port = free_port()
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", port), Health)
    ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    ctx.load_cert_chain(os.path.join(d, "srv.pem"), os.path.join(d, "srv.key"))
    srv.socket = ctx.wrap_socket(srv.socket, server_side=True)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    plain = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Health)     # an http address that answers
    threading.Thread(target=plain.serve_forever, daemon=True).start()
    ok = True
    try:
        url = f"http://127.0.0.1:{port}"
        e.conf(upstream=url, headroom=True)
        r = e.run("answering-scheme", url)
        ok &= check("scheme: https only, CA not trusted: kept as given, says how to fix",
                    r.stdout.strip() == url and "paas-kit headroom ca" in r.stderr, (r.stdout, r.stderr))
        e.conf(upstream=url, headroom=True, ca=os.path.join(d, "ca.pem"))
        r = e.run("answering-scheme", url)
        ok &= check("scheme: http does not answer, https does with the site CA: https",
                    r.stdout.strip() == f"https://127.0.0.1:{port}", (r.stdout, r.stderr))
        r = e.run("answering-scheme", f"http://127.0.0.1:{plain.server_address[1]}")
        ok &= check("scheme: an http address that answers is kept",
                    r.stdout.strip() == f"http://127.0.0.1:{plain.server_address[1]}", (r.stdout, r.stderr))
        e.run("headroom", "upstream", url)
        c = json.load(open(f"{e.tmp}/etc/kit.json"))
        ok &= check("headroom upstream <http>: saved as https", c["upstream"] == f"https://127.0.0.1:{port}", c)
        for k in ("SSL_CERT_FILE", "REQUESTS_CA_BUNDLE"):      # the service has neither (a site's own setting wins)
            e.env.pop(k, None)
        out = e.run("run-headroom").stdout.splitlines()
        env = dict(l.split("=", 1) for l in out[1:] if "=" in l)
        bundle = env.get("SSL_CERT_FILE", "")
        text = open(bundle).read() if os.path.exists(bundle) else ""
        ok &= check("run-headroom: SSL_CERT_FILE = the VM's list plus the site CA",
                    bundle == f"{e.tmp}/etc/ca-bundle.pem" and open(os.path.join(d, "ca.pem")).read().strip() in text
                    and env.get("REQUESTS_CA_BUNDLE") == bundle and text.count("BEGIN CERTIFICATE") > 1, bundle)
    finally:
        srv.shutdown()
        plain.shutdown()
    return ok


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
    ok &= check("headroom-site: other programs unaffected", r.stdout.strip() == "fine", r.stderr)
    return ok & site_safe(tmp)


def site_safe(tmp):
    """headroom-site/sitecustomize.py, the no-loss patches (stand-ins with the 0.45.0 names): every shell file read
    verbatim, is_error results verbatim at any size (text-matched errors keep the 8000 limit), and with PAAS_KIT_SAFE=1
    no DiffCompressor and tool definitions left as sent"""
    root = os.path.join(tmp, "fakehr2", "headroom")
    for d in (root, os.path.join(root, "transforms"), os.path.join(root, "proxy")):
        os.makedirs(d, exist_ok=True)
        open(os.path.join(d, "__init__.py"), "w").close()
    with open(os.path.join(root, "transforms", "content_router.py"), "w") as f:
        f.write("from dataclasses import dataclass\n"
                "def content_has_strong_error_indicators(t):\n    return 'Error' in t\n"
                "def _read_output_should_be_protected(t):\n    return not t.startswith('{')\n"
                "@dataclass\nclass ContentRouterConfig:\n    error_protection_max_chars: int = 8000\n"
                "    def __post_init__(self):\n        self.ok = True\n"
                "class ContentRouter:\n    def _get_diff_compressor(self):\n        return 'diff'\n")
    with open(os.path.join(root, "proxy", "tool_schema_compaction.py"), "w") as f:
        f.write("def compact_tools(payload):\n    return {'tools': []}, True, 10, 5\n")
    code = ("import headroom.transforms.content_router as r, headroom.proxy.tool_schema_compaction as t\n"
            "c = r.ContentRouterConfig()\n"
            "print(r._read_output_should_be_protected('{\"a\": 1}'), c.ok, c.error_protection_max_chars > 10**9,"
            " r.content_has_strong_error_indicators('Error x'), r.content_has_strong_error_indicators('Error' * 2000),"
            " r.ContentRouter()._get_diff_compressor(), t.compact_tools({'tools': [1]})[1])")
    env = dict(os.environ, PYTHONPATH=os.pathsep.join([SITE, os.path.join(tmp, "fakehr2")]))
    env.pop("PAAS_KIT_SAFE", None)
    full = subprocess.run([sys.executable, "-c", code], env=env, capture_output=True, text=True, timeout=60)
    safe = subprocess.run([sys.executable, "-c", code], env=dict(env, PAAS_KIT_SAFE="1"), capture_output=True, text=True, timeout=60)
    ok = check("headroom-site: reads verbatim, is_error any size, text-matched errors up to 8000 (every profile)",
               full.stdout.split()[:5] == ["True", "True", "True", "True", "False"], (full.stdout, full.stderr[-300:]))
    ok &= check("headroom-site: profile full keeps DiffCompressor and tool-schema compaction",
                full.stdout.split()[5:] == ["diff", "True"], full.stdout)
    return ok & check("headroom-site: profile safe: no DiffCompressor, tool definitions as sent",
                      safe.stdout.split()[5:] == ["None", "False"], (safe.stdout, safe.stderr[-300:]))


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
        # safe profile: text as printed (no folds, no DiffCompressor), tool definitions as sent, none of the "coding"
        # savings profile's lossy defaults; --lossless not used (it stops SmartCrusher in 0.45.0)
        safe = {"HEADROOM_LOSSLESS_COMPACTION": "0", "PAAS_KIT_SAFE": "1", "HEADROOM_OUTPUT_SHAPER": "0",
                "HEADROOM_LOSSLESS_THEN_LOSSY": "0", "HEADROOM_CODE_AWARE_ENABLED": "0",
                "HEADROOM_DEDUPE": "0", "HEADROOM_PROTECT_READS": "1"}
        good &= check("run-headroom: safe profile keeps text, tools and earlier messages as sent",
                      all(env.get(k) == v for k, v in safe.items()) and "--lossless" not in a, {k: env.get(k) for k in safe})
        # workers: half the cores, 2..4; kit.json "workers" wins
        want = max(2, min(4, (os.cpu_count() or 2) // 2))
        good &= check(f"run-headroom: default workers {want}", a[a.index("--workers") + 1] == str(want), a)
        e.conf(upstream="http://litellm:4000/v1", headroom=True, workers=6, profile="full")
        out = e.run("run-headroom").stdout.splitlines()
        a2, env2 = out[0].split(), dict(l.split("=", 1) for l in out[1:] if "=" in l)
        good &= check("run-headroom: full profile: no cross-turn dedup, shell reads verbatim, not the safe patches",
                      env2.get("HEADROOM_DEDUPE") == "0" and env2.get("HEADROOM_PROTECT_READS") == "1"
                      and "PAAS_KIT_SAFE" not in env2, env2)
        good &= check("run-headroom: workers from kit.json", a2[a2.index("--workers") + 1] == "6", a2)
        good &= check("run-headroom: full profile keeps the cache-safety flags",
                      "--compressor" not in a2 and {"--no-read-lifecycle", "--protect-tool-results"} <= set(a2), a2)
        # air gap: nothing Headroom starts itself goes out
        off = {"HEADROOM_OFFLINE": "1", "HF_HUB_OFFLINE": "1", "TRANSFORMERS_OFFLINE": "1", "HEADROOM_TELEMETRY": "off",
               "HEADROOM_BEACON": "off", "HEADROOM_UPDATE_CHECK": "off", "DO_NOT_TRACK": "1", "HEADROOM_TOOL_SEARCH": "0",
               "LITELLM_LOCAL_MODEL_COST_MAP": "True"}
        good &= check("run-headroom: offline environment", all(env.get(k) == v for k, v in off.items()),
                      {k: env.get(k) for k in off})
        # one upstream attempt: the engines retry themselves (retry x retry hammered LiteLLM in an outage)
        good &= check("run-headroom: one upstream attempt (both profiles)",
                      env.get("HEADROOM_RETRY_MAX_ATTEMPTS") == "1" and env2.get("HEADROOM_RETRY_MAX_ATTEMPTS") == "1",
                      (env.get("HEADROOM_RETRY_MAX_ATTEMPTS"), env2.get("HEADROOM_RETRY_MAX_ATTEMPTS")))
        good &= check("run-headroom: headroom-site on PYTHONPATH",
                      f"{e.tmp}/opt/kit/headroom-site" in env.get("PYTHONPATH", "").split(os.pathsep), env.get("PYTHONPATH"))
        good &= scheme_and_ca(e)
        good &= site_fix(e.tmp)
    finally:
        e.down()
    print("all passed" if good else "SOME FAILED")
    sys.exit(0 if good else 1)


if __name__ == "__main__":
    main()
