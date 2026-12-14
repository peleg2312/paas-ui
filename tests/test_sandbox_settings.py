#!/usr/bin/env python3
"""The Bash sandbox block of managed_settings.py (install.sh --sandbox on|off -> PAAS_SANDBOX): on writes it with the
model gateway, git and root's extra hosts; a second run changes nothing; off removes exactly what it wrote and keeps
what root added inside "sandbox" by hand; no PAAS_SANDBOX leaves the key alone. Then the Status tab's Sandbox check
(ui/tabs/paas-status/server.js sandboxChecks), with a fake bwrap result, and with the real bwrap when it is installed."""
import json
import os
import shutil
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
MS = os.path.join(HERE, "..", "server", "managed_settings.py")
STATUS = os.path.join(HERE, "..", "ui", "tabs", "paas-status", "server.js")
d = tempfile.mkdtemp()
cc, models, git = (os.path.join(d, x) for x in ("cc", "models", "git"))
os.makedirs(os.path.join(cc, "managed-settings.d"))
os.makedirs(models)
os.makedirs(git)
open(os.path.join(models, "a.env"), "w").write("BASE_URL=http://litellm.corp.local:4000\nMODEL=x\n")
open(os.path.join(models, "b.env"), "w").write('BASE_URL="https://gw2.corp.local/v1"\n')
json.dump({"env": {"ANTHROPIC_BASE_URL": "http://127.0.0.1:8787"}}, open(os.path.join(cc, "managed-settings.d", "60-kit.json"), "w"))
for f in ("gitlab.corp.local.token", "gitlab.corp.local__grp__proj.git.token", "gl2.corp.local:8443.token"):
    open(os.path.join(git, f), "w").write("t\n")
open(os.path.join(d, "extra"), "w").write("# mirrors\nnexus.corp.local\n*.pypi.corp.local  # pip\nbad host!\n")
path = os.path.join(cc, "managed-settings.json")
mine = {"model": "sonnet", "sandbox": {"network": {"allowedDomains": ["root.local"]}, "ignoreViolations": {"*": ["/x"]}}}
json.dump(mine, open(path, "w"))
ENV = dict(os.environ, PAAS_MODELS_DIR=models, PAAS_GIT_DIR=git, PAAS_SANDBOX_DOMAINS=os.path.join(d, "extra"))


def run(mode=None, **extra):
    env = dict(ENV, **extra)
    env.pop("PAAS_SANDBOX", None)
    if mode:
        env["PAAS_SANDBOX"] = mode
    r = subprocess.run([sys.executable, MS, path, os.path.join(d, "opt")], env=env, capture_output=True, text=True, timeout=30)
    assert r.returncode == 0, r.stderr
    return open(path).read()


base = run()                                                    # no PAAS_SANDBOX: the root's block is left as it is
assert json.loads(base)["sandbox"] == mine["sandbox"]
on = run("on", PAAS_SANDBOX_HOSTS="newgit.corp.local:443")
sb = json.loads(on)["sandbox"]
assert sb["enabled"] is True and sb["failIfUnavailable"] is True and sb["allowUnsandboxedCommands"] is False
hosts = sb["network"]["allowedDomains"]
assert hosts[:4] == ["litellm.corp.local", "gw2.corp.local", "127.0.0.1", "127.0.0.1:8787"], hosts
for h in ("gitlab.corp.local", "gl2.corp.local", "newgit.corp.local", "localhost", "nexus.corp.local", "*.pypi.corp.local"):
    assert h in hosts, (h, hosts)
assert "bad host!" not in hosts and hosts.count("gitlab.corp.local") == 1
assert hosts[-1] == "root.local" and sb["ignoreViolations"] == {"*": ["/x"]}   # root's own entries kept
assert sb["network"]["allowManagedDomainsOnly"] is True
assert sb["filesystem"]["allowWrite"] == ["~", "/tmp"] and "git push *" in sb["excludedCommands"]
assert run("on", PAAS_SANDBOX_HOSTS="newgit.corp.local:443") == on   # idempotent
os.remove(os.path.join(models, "b.env"))                         # a gateway removed: its host goes on the next run
assert "gw2.corp.local" not in json.loads(run("on"))["sandbox"]["network"]["allowedDomains"]
assert run("off") == base                                        # off: exactly what it added is gone
assert not os.path.exists(os.path.join(cc, ".paas-sandbox.json"))
assert run("off") == base
json.dump({"model": "sonnet"}, open(path, "w"))
run("on")
assert "sandbox" not in json.loads(run("off"))                   # nothing of root's: the key is gone
print("managed settings sandbox block: ok")

node = shutil.which("node")
if not node:
    print("node missing: Status check SKIPPED")
    sys.exit(0)
run("on")
js = f"""
import {{ sandboxChecks }} from {json.dumps(STATUS)};
const fake = (status, stderr) => () => ({{ status, stderr }});
const out = {{
  on_ok: await sandboxChecks({{ managed: {json.dumps(path)}, PATH: '/nonexistent', run: fake(0, '') }}),
  on_fail: await sandboxChecks({{ managed: {json.dumps(path)}, PATH: '/nonexistent', run: fake(1, 'bwrap: No permissions to creating new namespace') }}),
  off: await sandboxChecks({{ managed: '/nonexistent/x.json', PATH: '/nonexistent', run: fake(0, '') }}),
  real: await sandboxChecks({{ managed: {json.dumps(path)} }}),
}};
console.log('RESULT ' + JSON.stringify(out));
process.exit(0);
"""
r = subprocess.run([node, "--input-type=module", "-e", js], capture_output=True, text=True, timeout=60, env=dict(os.environ, PAAS_PLUGIN_KEY="t"))
line = [x for x in r.stdout.splitlines() if x.startswith("RESULT ")]
assert line, (r.stdout, r.stderr)
o = json.loads(line[0][7:])
by = lambda rows: {c["name"]: c for c in rows}
have_bwrap = os.path.exists("/usr/bin/bwrap")
on_ok, on_fail, off = by(o["on_ok"]), by(o["on_fail"]), by(o["off"])
assert on_ok["Sandbox for Claude's commands"]["detail"].startswith("on:")
assert off["Sandbox for Claude's commands"]["detail"].startswith("off")
if have_bwrap:
    assert on_ok["Namespaces"]["status"] == "ok"
    assert on_fail["Namespaces"]["status"] == "fail" and "No permissions" in on_fail["Namespaces"]["detail"]
    assert off["Namespaces"]["status"] == "ok"
else:
    assert on_ok["bubblewrap (bwrap)"]["status"] == "fail" and off["bubblewrap (bwrap)"]["status"] == "warn"
print("Status Sandbox check (this machine):", [(c["name"], c["status"], c["detail"]) for c in o["real"]])
print("Status Sandbox check: ok")
