#!/usr/bin/env python3
"""headroom-check: does Headroom, as paas-kit runs it, change what the model reads? Run it on the VM after an install
or a Headroom / paas-kit update (no root needed, nothing of the running service is touched):

    python3 scripts/headroom-check.py [--profile safe|full] [--keep]

It starts a second Headroom exactly as the service does (`paas-kit run-headroom`, the kit's flags, environment and
headroom-site/sitecustomize.py, the workers of /etc/paas-kit/kit.json) on a free port, in front of a local recording
model instead of LiteLLM, and sends it 32 realistic tool results (kubectl / oc JSON with failing pods, pytest and
compiler errors, a 3000-line log with the error near the end, repeated log lines, git diff and diff -u, file reads by
the read tool and by cat / tail / sed -n, grep, find, df, ps, MCP JSON with nulls / booleans / floats / unicode,
JSON tables with values that are easy to get wrong, base64 / minified lines, CSV, HTML), in both API shapes
(Anthropic Messages as Claude Code sends them, OpenAI chat/completions as omp sends them), once as the newest
message and once with later turns after it. For each it compares what reached the model with what was sent:

    IDENTICAL   byte for byte
    DATA-EQUAL  JSON only: written more compactly (no spaces, or a list of objects as a [N]{schema} table), and
                every value, type, number and missing / null / "" distinction reads back the same (tables decoded
                with Headroom's own decoder); key order may differ
    LOSS        anything else (the first difference is shown) - exit status 1

It also checks a pasted log + JSON in the person's own message, lists every change Headroom makes to the rest of a
request (tools, system prompt, parameters), and runs an 18-request session in each format: each request must start
with the previous one byte for byte (the model server's prefix cache keeps working) and the last request must still
hold every tool result, repeated ones included. It says nothing about answer quality; for that compare pass rates with the real model:
scripts/ab-engines.py (see its --help: Headroom on vs `paas-kit headroom omp off`).
Env: PAAS_KIT (paas-kit command, default: on PATH, else /opt/paas-kit/kit/bin/paas-kit), PAAS_KIT_DIR (default
/opt/paas-kit), PAAS_KIT_ETC (where kit.json is read, default /etc/paas-kit)."""
import decimal
import json
import os
import random
import shutil
import socket
import subprocess
import sys
import tempfile
import threading
import time
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

KIT_DIR = os.environ.get("PAAS_KIT_DIR", "/opt/paas-kit")
KIT_ETC = os.environ.get("PAAS_KIT_ETC", "/etc/paas-kit")

try:   # Headroom's own decoder of its [N]{schema} tables; re-run under Headroom's Python when it is not importable
    from headroom.transforms.compaction_codec import expand_compacted, is_compacted
except ImportError:
    py = os.path.join(KIT_DIR, "venv", "headroom", "bin", "python")
    if os.path.exists(py) and not os.environ.get("_HRCHECK"):
        os.execve(py, [py, os.path.abspath(__file__)] + sys.argv[1:], dict(os.environ, _HRCHECK="1"))
    sys.exit(f"headroom-check: Headroom is not importable (looked for {py})")


# ---- corpus ----------------------------------------------------------------------------------------------------------
def _pods(n=180, ns="payments"):
    r = random.Random(7)
    items = []
    for i in range(n):
        bad = i in (17, 93, 151)
        phase = "Running" if not bad else ("Pending" if i == 93 else "Running")
        cs = {"name": "app", "ready": not bad, "restartCount": 0 if not bad else 41 + i,
              "image": f"registry.internal/pay/api:1.{i % 7}.{i % 3}", "imageID": f"sha256:{r.getrandbits(128):032x}",
              "started": not bad,
              "state": {"running": {"startedAt": f"2026-12-1{i % 9}T0{i % 10}:1{i % 6}:00Z"}} if not bad else
                       {"waiting": {"reason": "CrashLoopBackOff" if i != 93 else "ImagePullBackOff",
                                    "message": "back-off 5m0s restarting failed container=app pod=api-" + str(i)}},
              "lastState": {} if not bad else {"terminated": {"exitCode": 137, "reason": "OOMKilled", "finishedAt": "2026-12-14T09:00:0%dZ" % (i % 10)}}}
        items.append({"apiVersion": "v1", "kind": "Pod",
                      "metadata": {"name": f"api-{i:03d}-{r.getrandbits(20):05x}", "namespace": ns, "uid": f"{r.getrandbits(64):016x}",
                                   "labels": {"app": "api", "pod-template-hash": "7d9f8c6b5", "tier": "backend" if i % 4 else None},
                                   "annotations": {"note": "ünïcødé ✓ 日本"} if i == 5 else {},
                                   "creationTimestamp": f"2026-12-0{1 + i % 9}T00:00:00Z", "resourceVersion": str(100000 + i * 37)},
                      "spec": {"nodeName": f"worker-{i % 12}", "containers": [{"name": "app", "resources": {"limits": {"memory": "512Mi", "cpu": "500m"}, "requests": {"cpu": 0.25, "memory": "256Mi"}}}],
                               "priority": 0, "preemptionPolicy": None, "hostNetwork": False},
                      "status": {"phase": phase, "podIP": f"10.128.{i // 250}.{i % 250}", "qosClass": "Burstable",
                                 "conditions": [{"type": "Ready", "status": "False" if bad else "True"}],
                                 "containerStatuses": [cs]}})
    return {"apiVersion": "v1", "kind": "List", "items": items, "metadata": {"resourceVersion": ""}}


def _pytest():
    lines = ["============================= test session starts ==============================",
             "platform linux -- Python 3.12.3, pytest-8.3.4, pluggy-1.5.0", "rootdir: /srv/app", "collected 412 items", ""]
    for f in range(30):
        lines.append(f"tests/test_mod{f:02d}.py " + "." * (10 + f % 7) + ("F" if f in (4, 21) else "") + f"  [{(f + 1) * 3}%]")
    lines += ["", "=================================== FAILURES ===================================",
              "_____________________________ test_refund_rounding ______________________________", "",
              "    def test_refund_rounding():", "        amt = refund(Decimal('10.005'))", ">       assert amt == Decimal('10.01')",
              "E       AssertionError: assert Decimal('10.00') == Decimal('10.01')", "E        +  where Decimal('10.00') = refund(Decimal('10.005'))", "",
              "tests/test_mod04.py:88: AssertionError", "_____________________________ test_idempotency_key _____________________________", "",
              "    def test_idempotency_key():", ">       r = client.post('/pay', headers={'Idempotency-Key': 'k1'})",
              "E       requests.exceptions.ConnectionError: HTTPConnectionPool(host='localhost', port=8080): Max retries exceeded",
              "", "tests/test_mod21.py:12: ConnectionError", "=========================== short test summary info ============================",
              "FAILED tests/test_mod04.py::test_refund_rounding - AssertionError: assert Decimal('10.00') == Decimal('10.01')",
              "FAILED tests/test_mod21.py::test_idempotency_key - requests.exceptions.ConnectionError: HTTPConnectionPool(...)",
              "======================== 2 failed, 410 passed in 14.21s ========================="]
    return "\n".join(lines) + "\n"


def _compiler():
    out = []
    for i in range(60):
        out.append(f"src/lib/handler{i % 9}.ts({10 + i},{5 + i % 13}): error TS2345: Argument of type 'string | undefined' is not assignable to parameter of type 'string'.")
        out.append(f"  Type 'undefined' is not assignable to type 'string'.")
    out.append("src/main.c:42:17: error: 'cfg' undeclared (first use in this function); did you mean 'cfgp'?")
    out.append("   42 |     return cfg->port;")
    out.append("      |            ^~~")
    out.append("Found 61 errors in 9 files.")
    return "\n".join(out) + "\n"


def _long_log(n=3000):
    r = random.Random(3)
    out = []
    for i in range(n):
        lvl = "INFO"
        msg = f"request id={r.getrandbits(32):08x} path=/api/v1/orders status=200 dur={r.random() * 80:.3f}ms"
        if i % 97 == 0: lvl, msg = "WARN", "slow query: SELECT * FROM orders WHERE customer_id=$1 took 1203ms"
        if i == n - 37: lvl, msg = "ERROR", "payment-gateway: x509: certificate has expired or is not yet valid: current time 2026-12-14T10:00:01Z is after 2026-12-13T23:59:59Z"
        if i == n - 36: lvl, msg = "ERROR", "Traceback (most recent call last):\n  File \"/srv/app/gw.py\", line 211, in charge\n    resp = sess.post(url, json=body, timeout=5)\nssl.SSLCertVerificationError: [SSL: CERTIFICATE_VERIFY_FAILED]"
        out.append(f"2026-12-14T10:{i // 60 % 60:02d}:{i % 60:02d}.{i % 1000:03d}Z {lvl:5s} [worker-{i % 4}] {msg}")
    return "\n".join(out) + "\n"


def _repetitive_log():
    out = []
    for i in range(400):
        out.append("W1214 10:00:00.000000       1 reflector.go:539] failed to list *v1.Secret: secrets is forbidden")
        if i % 50 == 0: out.append(f"I1214 10:00:{i // 50:02d}.000000       1 leaderelection.go:250] attempting to acquire leader lease kube-system/ctrl... ({i})")
    out.append("E1214 10:05:00.000000       1 main.go:88] fatal: lease lost, exiting")
    return "\n".join(out) + "\n"


def _git_diff():
    d = ["diff --git a/src/pay/refund.py b/src/pay/refund.py", "index 3f2a1c9..8b7e4d0 100644", "--- a/src/pay/refund.py", "+++ b/src/pay/refund.py"]
    for h in range(12):
        d += [f"@@ -{10 + h * 30},7 +{10 + h * 30},8 @@ def f{h}(x):", "     ctx = load()", "     if not ctx:", "-        return None", f"+        log.warning('no ctx %s', {h})", "+        return None", "     return compute(ctx, x)", "", "     # unchanged trailing"]
    return "\n".join(d) + "\n"


def _json_file():
    r = random.Random(11)
    cfg = {"service": "payments", "version": "2.14.0", "replicas": 3, "ratio": 0.75, "big": 12345678901234567890, "exp": 1e-07, "neg": -0.0,
           "flags": {"beta": True, "legacy": False, "unset": None}, "name_utf8": "Zürich — 東京 🚀",
           "routes": [{"path": f"/api/v{v}/r{i}", "methods": ["GET", "POST"] if i % 2 else ["GET"], "timeout_ms": 1000 + i * 10, "auth": None if i % 5 == 0 else "jwt"} for v in (1, 2) for i in range(40)],
           "limits": [{"tenant": f"t{i}", "rps": r.randint(1, 500), "burst": r.random()} for i in range(60)]}
    return json.dumps(cfg, indent=2, ensure_ascii=False) + "\n"


def _yaml_file():
    out = ["apiVersion: apps/v1", "kind: Deployment", "metadata:", "  name: api", "  namespace: payments", "spec:", "  replicas: 3", "  template:", "    spec:", "      containers:"]
    for i in range(25):
        out += [f"        - name: sidecar-{i}", f"          image: registry.internal/sidecar:{i}.0", "          env:", f"            - name: MODE_{i}", f"              value: \"{'on' if i % 2 else 'off'}\"", "          resources:", "            limits: {cpu: 100m, memory: 64Mi}", "            # keep in sync with quota", ""]
    return "\n".join(out) + "\n"


def _py_file():
    out = ['"""refund logic"""', "from decimal import Decimal, ROUND_HALF_UP", "import logging", "", "log = logging.getLogger(__name__)", ""]
    for i in range(70):
        out += [f"def calc_{i}(amount: Decimal, rate: Decimal = Decimal('0.{i:02d}')) -> Decimal:",
                f"    \"\"\"compute item {i}\"\"\"", "    if amount <= 0:", "        raise ValueError(f'bad amount {amount}')",
                "    value = (amount * rate).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)", "    log.debug('calc %s', value)", "    return value", "", ""]
    return "\n".join(out)


def _grep():
    return "\n".join(f"src/pay/mod{i % 23}.py:{10 + i * 3}:    raise PaymentError('declined code=' + str(code))  # {i}" for i in range(220)) + "\n"


def _df_ps():
    df = ["Filesystem      Size  Used Avail Use% Mounted on"] + [f"/dev/mapper/vg-lv{i:<3}  50G   {20 + i}G   {30 - i}G  {40 + i * 2}% /data/{i}" for i in range(25)] + ["/dev/sda1        20G   20G     0 100% /"]
    ps = ["USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND"] + \
         [f"app      {1000 + i:7d}  {i % 9}.{i % 10}  {i % 5}.{i % 7} {100000 + i * 13:6d} {20000 + i * 7:5d} ?        Ssl  09:{i % 60:02d}   0:{i % 60:02d} /usr/bin/python3 -m worker --queue=q{i} --concurrency=4" for i in range(150)]
    return "\n".join(df) + "\n", "\n".join(ps) + "\n"


def _mcp():
    r = random.Random(5)
    return json.dumps({"result": {"cluster": "prod-eu", "generatedAt": "2026-12-14T10:00:00Z", "alerts": [
        {"id": i, "name": f"KubePodCrashLooping-{i}", "severity": ["critical", "warning", "info"][i % 3], "active": i % 4 != 0,
         "value": round(r.uniform(0, 100), 4), "threshold": 90.0 if i % 2 else 85.5, "silenced": None if i % 6 else {"by": "oncall", "until": None},
         "labels": {"namespace": "payments", "pod": f"api-{i:03d}", "üñí": "çödé"}, "annotations": {"summary": f"Pod api-{i:03d} restarting \"too often\"\t(x{i})", "runbook": None},
         "history": [{"t": 1765706400 + k * 60, "v": round(r.random(), 6)} for k in range(3)]} for i in range(120)],
        "page": {"next": None, "total": 120, "approx": False}}}, ensure_ascii=False)


def _api_curl():
    r = random.Random(9)
    return json.dumps([{"id": 10 ** 15 + i, "sku": f"SKU-{i:05d}", "price": [9.99, 10.0, 1e21, 0.1 + 0.2, 100][i % 5], "qty": i % 7, "tags": [] if i % 3 else ["sale"],
                        "desc": "  leading and trailing spaces  " if i == 3 else ("line1\nline2" if i == 4 else f"item {i}"), "deleted": i == 77, "meta": None}
                       for i in range(250)])


def _dense():
    import base64
    blob = base64.b64encode(bytes(random.Random(1).getrandbits(8) for _ in range(6000))).decode()
    return "bundle.min.js:\n" + "!function(e){var t={};function n(r){if(t[r])return t[r].exports;" * 60 + "\n" + "cert: " + blob + "\n"


def _csv():
    return "id,name,amount,status\n" + "\n".join(f"{i},cust{i},{i * 3.5:.2f},{'failed' if i in (44, 199) else 'ok'}" for i in range(300)) + "\n"


def _html():
    return "<html><head><title>Runbook</title><style>.a{}</style></head><body><nav>menu</nav><h1>Restart procedure</h1>" + "".join(f"<p>Step {i}: run <code>oc rollout restart deploy/api-{i}</code> and wait for <b>Ready</b>.</p>" for i in range(80)) + "<footer>c</footer></body></html>"


def _adversarial():
    rows = []
    vals_s = ["null", None, "", "123", "true", " pad ", 'q"uote', "a,b", "line\nbreak", "tab\there", "cr\rx", "back\\slash", "emoji 🚀 ü", "[1]{x:int}", "<<ccr:abc,json,10>>", "-", "0", "NaN"]
    nums = [1, 1.0, 2.5, 18446744073709551617, -9223372036854775809, 1.7976931348623157e308, 5e-324, -0.0, 0.1, 100000000000000000000.0, 3]
    for i in range(72):
        o = {"id": i, "s": vals_s[i % len(vals_s)], "n": nums[i % len(nums)], "b": [True, False, None][i % 3],
             "nested": {"k": i % 4, "deep": {"x": [i, None, "y"]}} if i % 5 else None, "arr": list(range(i % 4)),
             "a.b": f"dotted{i}", "a": {"b": f"real{i}"} if i % 2 else {"b": None}, "we{ird:key,": i * 2, "": "emptykey"}
        if i % 7 == 0: del o["s"]
        if i % 11 == 0: o["extra"] = {"only": "sometimes"}
        rows.append(o)
    return json.dumps(rows, ensure_ascii=False)


def _adv_ints():
    return json.dumps([{"name": f"n{i}", "v": v} for i, v in enumerate([1, 2, 3.0, 4, 1e3, 12345678901234567890123, -1, 0, 7.25, 1e-10] * 6)])


def _tricky_table():
    ss = ["null", None, "", "123", "true", " pad ", 'q"uote', "a,b", "line\nbreak", "tab\there", "emoji 🚀 ü", "[1]{x:int}", "NaN", "-0"]
    out = []
    for i in range(240):
        o = {"id": 10 ** 18 + i if i % 3 else 18446744073709551615 + i, "name": f"svc-{i}", "s": ss[i % len(ss)], "f": [1.0, 2.5, 1e21, 0.1, -0.0, 5e-324, 1.7976931348623157e308][i % 7],
             "ok": [True, False][i % 2], "tags": ["x"] * (i % 3), "owner": {"team": f"t{i % 5}", "pager": None if i % 4 else "p"}}
        if i % 13 == 0: del o["s"]
        out.append(o)
    return json.dumps(out, ensure_ascii=False)


def _plain_diff():
    d = ["--- a/etc/app.conf\t2026-12-14 10:00:00", "+++ b/etc/app.conf\t2026-12-14 10:05:00"]
    for h in range(12):
        d += [f"@@ -{1 + h * 20},7 +{1 + h * 20},7 @@", " # section", " a=1", " b=2", f"-port={8000 + h}", f"+port={9000 + h}", " c=3", " d=4", " e=5"]
    return "\n".join(d) + "\n"

def corpus():
    df, ps = _df_ps()
    big_err = json.dumps({"kind": "Status", "status": "Failure", "message": "admission webhook denied", "details": {"causes": [{"field": f"spec.containers[{i}].image", "reason": "FieldValueInvalid", "message": f"image tag latest not allowed ({i})"} for i in range(150)]}}, indent=2)
    C = [   # name, omp tool, Claude Code tool, arguments, output, failed
        ("kubectl_pods_json", "bash", "Bash", {"command": "kubectl get pods -n payments -o json"}, json.dumps(_pods(), indent=4), False),
        ("oc_pods_json_compact", "bash", "Bash", {"command": "oc get pods -o json | jq -c ."}, json.dumps(_pods(90, "shop")), False),
        ("pytest_fail", "bash", "Bash", {"command": "pytest -q"}, _pytest(), True),
        ("compiler_errors", "bash", "Bash", {"command": "npx tsc --noEmit; make"}, _compiler(), True),
        ("long_log_error_end", "bash", "Bash", {"command": "oc logs deploy/api --tail=3000"}, _long_log(), False),
        ("repetitive_log", "bash", "Bash", {"command": "kubectl logs -n kube-system ctrl-0"}, _repetitive_log(), False),
        ("ansi_log", "bash", "Bash", {"command": "npm test"}, "".join(f"\x1b[32m✓\x1b[0m test {i} passes\n" for i in range(150)) + "\x1b[31m✗ test 150 fails: expected 2 got 3\x1b[0m\n" * 3, False),
        ("git_diff", "bash", "Bash", {"command": "git diff"}, _git_diff(), False),
        ("plain_diff_u", "bash", "Bash", {"command": "diff -u a/etc/app.conf b/etc/app.conf"}, _plain_diff(), False),
        ("read_json", "read", "Read", {"path": "/srv/app/config.json"}, _json_file(), False),
        ("read_yaml", "read", "Read", {"path": "/srv/app/deploy.yaml"}, _yaml_file(), False),
        ("read_py", "read", "Read", {"path": "/srv/app/refund.py"}, _py_file(), False),
        ("cat_json_file", "bash", "Bash", {"command": "cat config.json"}, _json_file(), False),
        ("cd_cat_json", "bash", "Bash", {"command": "cd /srv/app && cat config.json"}, _json_file(), False),
        ("tail_json_log", "bash", "Bash", {"command": "tail -n 200 /var/log/app.jsonl"}, json.dumps([{"ts": i, "level": "info", "msg": f"ok {i}"} for i in range(200)]), False),
        ("sed_n_yaml", "bash", "Bash", {"command": "sed -n '1,400p' deploy.yaml"}, _yaml_file(), False),
        ("grep_tool", "grep", "Grep", {"pattern": "PaymentError"}, _grep(), False),
        ("bash_grep", "bash", "Bash", {"command": "grep -rn PaymentError src"}, _grep(), False),
        ("find_paths", "bash", "Bash", {"command": "find src -name '*.py'"}, "".join(f"src/pkg/mod{i // 10}/file{i}.py\n" for i in range(300)), False),
        ("df", "bash", "Bash", {"command": "df -h"}, df, False),
        ("ps", "bash", "Bash", {"command": "ps aux"}, ps, False),
        ("mcp_alerts", "mcp_prom_alerts", "mcp__prom__alerts", {"cluster": "prod-eu"}, _mcp(), False),
        ("curl_api_json", "bash", "Bash", {"command": "curl -s http://api/items"}, _api_curl(), False),
        ("tricky_table", "bash", "Bash", {"command": "curl -s http://api/svc"}, _tricky_table(), False),
        ("adversarial_json", "mcp_prom_alerts", "mcp__prom__alerts", {"q": "x"}, _adversarial(), False),
        ("adv_numbers", "bash", "Bash", {"command": "curl -s http://api/n"}, _adv_ints(), False),
        ("adv_pretty", "bash", "Bash", {"command": "curl -s http://api/a | jq ."}, json.dumps(json.loads(_adversarial()), indent=2, ensure_ascii=False), False),
        ("big_json_error", "bash", "Bash", {"command": "oc apply -f bad.yaml -o json"}, big_err + "\nError from server: admission webhook denied the request\nexit status 1\n", True),
        ("big_error_json_only", "mcp_prom_alerts", "mcp__prom__alerts", {"q": "x"}, big_err, True),
        ("dense_minified_b64", "bash", "Bash", {"command": "cat dist/bundle.min.js; cat cert.b64"}, _dense(), False),
        ("csv", "bash", "Bash", {"command": "cat report.csv"}, _csv(), False),
        ("html_fetch", "fetch", "WebFetch", {"url": "http://wiki/runbook"}, _html(), False),
    ]
    return [dict(name=a, omp_tool=b, cc_tool=c, args=d, content=e, error=f) for a, b, c, d, e, f in C]


# ---- recording model -------------------------------------------------------------------------------------------------
RECORDED = []
LOCK = threading.Lock()


class Model(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *a):
        pass

    def _json(self, obj):
        b = json.dumps(obj).encode()
        self.send_response(200)
        self.send_header("content-type", "application/json")
        self.send_header("content-length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def do_GET(self):
        self._json({"object": "list", "data": [{"id": "m", "object": "model"}]})

    def do_POST(self):
        raw = self.rfile.read(int(self.headers.get("content-length") or 0)).decode("utf-8")
        with LOCK:
            RECORDED.append((self.path, raw))
        body = json.loads(raw or "{}")
        anth = "/messages" in self.path
        if body.get("stream"):
            self.send_response(200)
            self.send_header("content-type", "text/event-stream")
            self.send_header("connection", "close")
            self.end_headers()
            if anth:
                for n, d in [("message_start", {"type": "message_start", "message": {"id": "m1", "type": "message", "role": "assistant", "model": body.get("model"), "content": [], "stop_reason": None, "usage": {"input_tokens": 1, "output_tokens": 0}}}),
                             ("content_block_start", {"type": "content_block_start", "index": 0, "content_block": {"type": "text", "text": ""}}),
                             ("content_block_delta", {"type": "content_block_delta", "index": 0, "delta": {"type": "text_delta", "text": "ok"}}),
                             ("content_block_stop", {"type": "content_block_stop", "index": 0}),
                             ("message_delta", {"type": "message_delta", "delta": {"stop_reason": "end_turn"}, "usage": {"output_tokens": 1}}),
                             ("message_stop", {"type": "message_stop"})]:
                    self.wfile.write(f"event: {n}\ndata: {json.dumps(d)}\n\n".encode())
            else:
                self.wfile.write(("data: " + json.dumps({"id": "x", "object": "chat.completion.chunk", "model": body.get("model"), "choices": [{"index": 0, "delta": {"role": "assistant", "content": "ok"}, "finish_reason": "stop"}]}) + "\n\ndata: [DONE]\n\n").encode())
            self.wfile.flush()
            self.close_connection = True
            return
        if anth:
            self._json({"id": "m1", "type": "message", "role": "assistant", "model": body.get("model"), "content": [{"type": "text", "text": "ok"}], "stop_reason": "end_turn", "usage": {"input_tokens": 1, "output_tokens": 1}})
        else:
            self._json({"id": "x", "object": "chat.completion", "model": body.get("model"), "choices": [{"index": 0, "message": {"role": "assistant", "content": "ok"}, "finish_reason": "stop"}], "usage": {"prompt_tokens": 1, "completion_tokens": 1, "total_tokens": 2}})


def free_port():
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    p = s.getsockname()[1]
    s.close()
    return p


# ---- requests --------------------------------------------------------------------------------------------------------
TOOLS_A = [{"name": n, "description": f"{n} tool.\n\nUsage:\n  - one\n  - two", "input_schema": {"type": "object", "properties": {"command": {"type": "string", "description": "the command", "title": "Command", "examples": ["ls -la"]}, "path": {"type": "string"}}, "required": []}} for n in ("Bash", "Read", "Grep", "WebFetch", "mcp__prom__alerts")]
TOOLS_O = [{"type": "function", "function": {"name": n, "description": f"{n} tool.\n\nUsage:\n  - one\n  - two", "parameters": {"type": "object", "properties": {"command": {"type": "string", "description": "the command", "title": "Command", "examples": ["ls -la"]}, "path": {"type": "string"}}, "required": []}}} for n in ("bash", "read", "grep", "fetch", "mcp_prom_alerts")]


def anthropic_body(c, aged):
    tid = "toolu_" + c["name"]
    tr = {"type": "tool_result", "tool_use_id": tid, "content": c["content"]}
    if c["error"]:
        tr["is_error"] = True
    msgs = [{"role": "user", "content": f"Look into {c['name']}."},
            {"role": "assistant", "content": [{"type": "text", "text": "Running it."}, {"type": "tool_use", "id": tid, "name": c["cc_tool"], "input": c["args"]}]},
            {"role": "user", "content": [tr]}]
    if aged:
        msgs += [{"role": "assistant", "content": [{"type": "text", "text": "Checked."}, {"type": "tool_use", "id": "toolu_x2", "name": "Bash", "input": {"command": "echo ok"}}]},
                 {"role": "user", "content": [{"type": "tool_result", "tool_use_id": "toolu_x2", "content": "ok"}]},
                 {"role": "assistant", "content": [{"type": "text", "text": "Done."}]},
                 {"role": "user", "content": "Now summarise again what you found, and continue."}]
    return {"model": "claude-sonnet-4-5", "max_tokens": 8192, "stream": True, "system": [{"type": "text", "text": "You are a coding agent."}],
            "tools": TOOLS_A, "messages": msgs, "temperature": 1, "metadata": {"user_id": "u1"}}, tid


def openai_body(c, aged):
    tid = "call_" + c["name"]
    msgs = [{"role": "system", "content": "You are a coding agent."}, {"role": "user", "content": f"Look into {c['name']}."},
            {"role": "assistant", "content": "Running it.", "reasoning_content": "I should run it.", "tool_calls": [{"id": tid, "type": "function", "function": {"name": c["omp_tool"], "arguments": json.dumps(c["args"])}}]},
            {"role": "tool", "tool_call_id": tid, "content": c["content"]}]
    if aged:
        msgs += [{"role": "assistant", "content": "Checked.", "tool_calls": [{"id": "call_x2", "type": "function", "function": {"name": "bash", "arguments": "{\"command\": \"echo ok\"}"}}]},
                 {"role": "tool", "tool_call_id": "call_x2", "content": "ok"}, {"role": "assistant", "content": "Done."},
                 {"role": "user", "content": "Now summarise again what you found, and continue."}]
    return {"model": "deepseek-v4", "max_completion_tokens": 8192, "stream": True, "stream_options": {"include_usage": True},
            "tools": TOOLS_O, "messages": msgs, "temperature": 0.6, "reasoning_effort": "high"}, tid


def send(base, fmt, body):
    n0 = len(RECORDED)
    if fmt == "anthropic":
        path, headers = "/v1/messages", {"x-api-key": "sk-check", "anthropic-version": "2023-06-01"}
    else:
        path, headers = "/v1/chat/completions", {"authorization": "Bearer sk-check"}
    req = urllib.request.Request(base + path, data=json.dumps(body).encode(), headers={"content-type": "application/json", **headers})
    with urllib.request.urlopen(req, timeout=300) as r:
        r.read()
    for _ in range(400):
        if len(RECORDED) > n0:
            return RECORDED[-1]
        time.sleep(0.05)
    raise RuntimeError("Headroom forwarded nothing")


def tool_text(fmt, body, tid):
    for m in body["messages"]:
        if fmt == "openai" and m.get("role") == "tool" and m.get("tool_call_id") == tid:
            cc = m["content"]
        elif fmt == "anthropic" and isinstance(m.get("content"), list):
            cc = next((b["content"] for b in m["content"] if b.get("type") == "tool_result" and b.get("tool_use_id") == tid), None)
            if cc is None:
                continue
        else:
            continue
        return cc if isinstance(cc, str) else "".join(x.get("text", "") for x in cc)


# ---- verdicts --------------------------------------------------------------------------------------------------------
def expand(v, orig):
    """expand [N]{schema} tables where the original held a list (a string that only looks like one stays a string)"""
    if isinstance(v, str) and isinstance(orig, list) and is_compacted(v):
        rows = expand_compacted(v)
        if rows is None:
            raise ValueError("table not reversible")
        return [expand(r, o) for r, o in zip(rows, orig)] + rows[len(orig):]
    if isinstance(v, dict):
        return {k: expand(x, orig.get(k) if isinstance(orig, dict) else None) for k, x in v.items()}
    if isinstance(v, list):
        return [expand(x, orig[i] if isinstance(orig, list) and i < len(orig) else None) for i, x in enumerate(v)]
    return v


def norm(v):
    """comparable form: exact decimal value of numbers, int kept apart from 1.0, -0.0 kept, key order ignored"""
    if isinstance(v, bool) or v is None or isinstance(v, str):
        return (type(v).__name__, v)
    if isinstance(v, int):
        return ("int", v)
    if isinstance(v, (float, decimal.Decimal)):
        d = decimal.Decimal(repr(v)) if isinstance(v, float) else v
        return ("num", d.normalize() if d.is_finite() else str(d), str(d).startswith("-"))
    if isinstance(v, dict):
        return ("obj", sorted((k, norm(x)) for k, x in v.items()))
    return ("arr", [norm(x) for x in v])


def first_diff(a, b, p="$"):
    if type(a) != type(b) or (not isinstance(a, (tuple, list)) and a != b):
        return f"{p}: {str(a)[:60]!r} vs {str(b)[:60]!r}"
    if len(a) != len(b):
        return f"{p}: {len(a)} vs {len(b)} items"
    for i, (x, y) in enumerate(zip(a, b)):
        d = first_diff(x, y, f"{p}/{i}")
        if d:
            return d
    return None


def verdict(sent, got):
    if got == sent:
        return "IDENTICAL", ""
    if got is None:
        return "LOSS", "tool result missing"
    dec = json.JSONDecoder(parse_float=decimal.Decimal)
    try:   # a JSON value, possibly followed by text (oc / kubectl print the error after the JSON)
        a, end = dec.raw_decode(sent)
        tail = sent[end:]
    except ValueError:
        lines_s, lines_g = sent.splitlines(), got.splitlines()
        i = next((i for i, (x, y) in enumerate(zip(lines_s, lines_g)) if x != y), min(len(lines_s), len(lines_g)))
        return "LOSS", (f"text changed from line {i + 1}: {lines_s[i][:60]!r} -> {lines_g[i][:60]!r}" if i < min(len(lines_s), len(lines_g))
                        else f"text changed: {len(lines_s)} -> {len(lines_g)} lines")
    try:
        if got[:1] == "[" and is_compacted(got):
            b, gtail = expand(got, a), ""
        else:
            b, gend = dec.raw_decode(got)
            b, gtail = expand(b, a), got[gend:]
    except Exception as e:  # noqa: BLE001
        return "LOSS", f"JSON no longer reads back: {e}"
    if gtail.strip() != tail.strip():
        return "LOSS", "the text after the JSON changed"
    if norm(a) != norm(b):
        return "LOSS", first_diff(norm(a), norm(b)) or "differs"
    return "DATA-EQUAL", "same key order" if json.dumps(a, default=str) == json.dumps(b, default=str) else "key order differs"


def body_changes(sent, got, p=""):
    out = []
    if isinstance(sent, dict) and isinstance(got, dict):
        for k in sorted(set(sent) | set(got)):
            if k not in got:
                out.append(f"removed {p}.{k}")
            elif k not in sent:
                out.append(f"added {p}.{k} = {json.dumps(got[k])[:60]}")
            else:
                out += body_changes(sent[k], got[k], f"{p}.{k}")
    elif isinstance(sent, list) and isinstance(got, list) and len(sent) == len(got):
        for i, (x, y) in enumerate(zip(sent, got)):
            out += body_changes(x, y, f"{p}[{i}]")
    elif sent != got:
        out.append(f"changed {p}")
    return out


def span(raw, key):
    i = raw.index(f'"{key}"')
    j = raw.index("[", i)
    _, end = json.JSONDecoder().raw_decode(raw, j)
    return raw[j:end]


# ---- main ------------------------------------------------------------------------------------------------------------
def main(argv):
    profile = argv[argv.index("--profile") + 1] if "--profile" in argv else None
    keep = "--keep" in argv
    mport, hport = free_port(), free_port()
    srv = ThreadingHTTPServer(("127.0.0.1", mport), Model)
    srv.daemon_threads = True
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    tmp = tempfile.mkdtemp(prefix="headroom-check-")
    try:
        with open(os.path.join(KIT_ETC, "kit.json")) as f:
            conf = json.load(f)
    except (OSError, ValueError):
        conf = {}
    conf.update(upstream=f"http://127.0.0.1:{mport}", openai_upstream="", headroom=True)
    if profile:
        conf["profile"] = profile
    with open(os.path.join(tmp, "kit.json"), "w") as f:
        json.dump(conf, f)
    kit = os.environ.get("PAAS_KIT") or shutil.which("paas-kit") or os.path.join(KIT_DIR, "kit", "bin", "paas-kit")
    env = dict(os.environ, PAAS_KIT_ETC=tmp, PAAS_KIT_PORT=str(hport), PAAS_KIT_DIR=KIT_DIR)
    log = open(os.path.join(tmp, "headroom.log"), "w")
    proc = subprocess.Popen([sys.executable if kit.endswith(".py") else "python3", kit, "run-headroom"], env=env, stdout=log, stderr=log)
    base = f"http://127.0.0.1:{hport}"
    try:
        for _ in range(240):
            try:
                with urllib.request.urlopen(base + "/health", timeout=2) as r:
                    if json.loads(r.read()).get("ready", True):
                        break
            except OSError:
                pass
            if proc.poll() is not None:
                sys.exit(f"headroom-check: Headroom did not start (log: {log.name})")
            time.sleep(0.5)
        print(f"Headroom as paas-kit runs it (profile {conf.get('profile', 'safe')}, {conf.get('workers') or 'default'} workers), "
              f"in front of a recording model\n")
        losses, n_in, n_out, changes, verdicts = 0, 0, 0, {}, {}
        for aged in (False, True):
            for c in CASES:
                for fmt in ("anthropic", "openai"):
                    body, tid = (anthropic_body if fmt == "anthropic" else openai_body)(c, aged)
                    _, raw = send(base, fmt, body)
                    got_body = json.loads(raw)
                    got = tool_text(fmt, got_body, tid)
                    v, note = verdict(c["content"], got)
                    losses += v == "LOSS"
                    verdicts.setdefault((c["name"], fmt), []).append((v, note, len(got or "")))
                    if not aged:
                        n_in += len(c["content"])
                        n_out += len(got or "")
                    judged = "changed .messages[2].content[0].content" if fmt == "anthropic" else "changed .messages[3].content"
                    key = lambda t: t.get("name") or t["function"]["name"]   # noqa: E731
                    if body.get("tools") != got_body.get("tools") and sorted(body["tools"], key=key) == got_body.get("tools"):
                        changes.setdefault(fmt, set()).add("tools put in name order (each definition unchanged)")
                        got_body = dict(got_body, tools=body["tools"])
                    for ch in body_changes(body, got_body):
                        if ch != judged:      # the tool result itself is judged above
                            changes.setdefault(fmt, set()).add(ch)
        print(f"{'tool result':22s} {'format':9s} {'sent':>8s} {'to model':>9s}  verdict (newest message / with later turns)")
        for (name, fmt), vs in verdicts.items():
            (v1, n1, l1), (v2, n2, l2) = vs
            src = next(c for c in CASES if c["name"] == name)
            print(f"{name:22s} {fmt:9s} {len(src['content']):8d} {l1:9d}  {v1}{' (' + n1 + ')' if n1 else ''}"
                  + ("" if (v2, n2, l2) == (v1, n1, l1) else f" / {v2}{' (' + n2 + ')' if n2 else ''} {l2}"))
        print(f"\ntool results: {n_in:,} -> {n_out:,} characters ({100 - 100 * n_out / max(n_in, 1):.1f}% smaller), results with loss: {losses}")
        print("\nother changes Headroom made to the requests:")
        for fmt in sorted(changes):
            for ch in sorted(changes[fmt]):
                print(f"  {fmt:9s} {ch}")
        # a pasted log / JSON in the person's own message
        paste = "Why does this fail?\n\n" + _repetitive_log() + "\n" + json.dumps(json.loads(_api_curl()), indent=2)
        for fmt in ("anthropic", "openai"):
            b, _ = (anthropic_body if fmt == "anthropic" else openai_body)(CASES[0], False)
            b["messages"] = b["messages"][:1] + [{"role": "user", "content": paste}] if fmt == "openai" else [{"role": "user", "content": paste}]
            got = json.loads(send(base, fmt, b)[1])["messages"][-1]["content"]
            got = got if isinstance(got, str) else "".join(x.get("text", "") for x in got)
            ok = got == paste
            losses += not ok
            print(f"{'pasted log + JSON':22s} {fmt:9s} {len(paste):8d} {len(got):9d}  {'IDENTICAL' if ok else 'CHANGED (the person`s own message)'}")
        # a session: each request starts with the previous one (prefix cache), and every tool result is still there
        # in the last request (repeats included: read_json / cat_json_file / cd_cat_json, grep_tool / bash_grep)
        for fmt in ("openai", "anthropic"):
            raws, cs = [], [c for c in CASES if len(c["content"]) < 120000][:18]
            msgs = [{"role": "user", "content": "Investigate the payments service."}]
            for k, c in enumerate(cs):
                b, tid = (anthropic_body if fmt == "anthropic" else openai_body)(c, False)
                turn = b["messages"][1:] if fmt == "anthropic" else b["messages"][2:]
                msgs = msgs + turn
                b["messages"] = msgs if fmt == "anthropic" else [b["messages"][0]] + msgs
                raws.append(send(base, fmt, b)[1])
            # Anthropic: Headroom moves its cache_control marker to the newest message on each request, as Claude Code
            # does with its own; a marker is not prompt text (LiteLLM drops it for OpenAI-format model servers)
            strip = (lambda r: r.replace(',"cache_control":{"type":"ephemeral"}', "")) if fmt == "anthropic" else (lambda r: r)
            bad = [k + 1 for k in range(1, len(raws)) if not strip(span(raws[k], "messages")).startswith(strip(span(raws[k - 1], "messages"))[:-1])
                   or span(raws[k], "tools") != span(raws[k - 1], "tools")]
            last = json.loads(raws[-1])
            lost = []
            for k, c in enumerate(cs):
                tid = ("toolu_" if fmt == "anthropic" else "call_") + c["name"]
                v, note = verdict(c["content"], tool_text(fmt, last, tid))
                if v == "LOSS":
                    lost.append(f"{c['name']} ({note})")
            losses += bool(lost)
            print(f"\nsession ({fmt}, {len(raws)} requests), last request: " + ("every tool result complete" if not lost else "LOST: " + "; ".join(lost)))
            print(f"prefix ({fmt}, {len(raws)} requests): " + ("every request starts with the previous one byte for byte"
                                                                  + (" (cache_control markers aside)" if fmt == "anthropic" else "") + ", tools identical"
                                                                  if not bad else f"requests {bad} do NOT start with the previous one"))
            losses += bool(bad)
        return 1 if losses else 0
    finally:
        proc.terminate()
        try:
            proc.wait(10)
        except subprocess.TimeoutExpired:
            proc.kill()
        srv.shutdown()
        if keep:
            print(f"\nkept: {tmp} (headroom.log)")
        else:
            shutil.rmtree(tmp, ignore_errors=True)


CASES = corpus()

if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
