#!/usr/bin/env python3
"""omp per person: the team models.yml addons/omp/install.sh writes (DeepSeek compat block by model id or --compat),
paas-omp sync (model profiles keep discovery + compat, extensions, --check writes nothing), paas-omp route
(Headroom on, off, or in front of another LiteLLM), an omp profile's own key (`paas-model api-key --engine omp`) and
the launchers' first line (a full sync for a person not provisioned yet). Standard library only; no omp bundle needed."""
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
PAAS_OMP = os.path.join(ROOT, "server", "paas-omp")
MARK = "# managed by paas (paas-omp sync); delete this line to keep your own"
T = tempfile.mkdtemp(prefix="paas-omp-test.")

# install.sh's model writer, run alone (the bundle part of install.sh is not needed for it)
src = open(os.path.join(ROOT, "addons", "omp", "install.sh")).read()
WRITER = re.search(r"<<'PY'\n(.*?)\nPY\n", src, re.S).group(1)


def team(etc, model, compat="auto", url="http://127.0.0.1:4000/v1"):
    os.makedirs(etc, exist_ok=True)
    r = subprocess.run([sys.executable, "-", etc, url, model, model, "262144", "65536", "echo sk", compat],
                       input=WRITER, capture_output=True, text=True, timeout=30)
    assert r.returncode == 0, r.stderr
    text = open(os.path.join(etc, "models.yml")).read()
    assert text.startswith(MARK + "\n")
    return json.loads(text.split("\n", 1)[1])["providers"]["litellm"]


def model_of(provider):
    return provider["models"][0]


p = team(os.path.join(T, "etc-auto"), "deepseek-flash")
c = model_of(p)["compat"]
assert p["discovery"] == {"type": "litellm"} and p["type"] == "litellm"
assert c["maxTokensField"] == "max_tokens" and c["supportsToolChoice"] is False
assert c["requiresReasoningContentForToolCalls"] is True and c["requiresAssistantContentForToolCalls"] is True
assert c["supportsDeveloperRole"] is False and c["reasoningContentField"] == "reasoning_content"
assert c["reasoningEffortMap"]["xhigh"] == "high" and c["reasoningEffortMap"]["max"] == "max"
assert "compat" not in model_of(team(os.path.join(T, "etc-qwen"), "qwen3-coder"))            # auto: not DeepSeek
assert "compat" in model_of(team(os.path.join(T, "etc-alias"), "team-model", "deepseek"))      # forced for an alias
assert "compat" not in model_of(team(os.path.join(T, "etc-none"), "deepseek-flash", "none"))
cfg = open(os.path.join(T, "etc-auto", "config.yml")).read()
cfgj = json.loads("".join(l for l in cfg.splitlines(True) if not l.startswith("#")))           # config.yml parses as JSON
# omp's own retry budget for one in-house gateway (omp 19.6.1 settings retry.maxRetries / retry.baseDelayMs; default 10)
assert cfgj["retry"] == {"maxRetries": 3, "baseDelayMs": 2000}, cfgj.get("retry")

# a person's sync against the team files
ETC = os.path.join(T, "etc-auto")
os.makedirs(os.path.join(ETC, "extensions"))
open(os.path.join(ETC, "extensions", "paas-claude-hooks.ts"), "w").write("export default function () {}\n")
os.makedirs(os.path.join(T, "omp"))
ROUTE = os.path.join(T, "route.json")


def run(home, *args, env=None, rc=0):
    e = dict(os.environ, HOME=home, PAAS_OMP_ETC=ETC, PAAS_OMP_DIR=os.path.join(T, "omp"), PAAS_KIT_ROUTE=ROUTE,
             PAAS_MODEL_BIN=os.path.join(T, "no-paas-model"), PAAS_CLAUDE_MANAGED=os.path.join(T, "cc", "managed-settings.json"))
    for k in ("OMP_AGENT_DIR", "CLAUDE_HOME", "CLAUDE_JSON", "PAAS_OMP_EXT"):
        e.pop(k, None)
    e.update(env or {})
    r = subprocess.run([sys.executable, PAAS_OMP, *args], capture_output=True, text=True, timeout=30, env=e)
    assert r.returncode == rc, (args, r.returncode, r.stdout, r.stderr)
    return r.stdout


def snapshot(d):
    out = {}
    for root, _, files in os.walk(d):
        for f in files:
            p = os.path.join(root, f)
            out[p] = open(p, "rb").read()
    return out


def base_url(home):
    text = open(os.path.join(home, ".omp", "agent", "models.yml")).read()
    assert text.startswith(MARK + "\n")
    return json.loads(text.split("\n", 1)[1])["providers"]["litellm"]["baseUrl"]


# --check on a fresh home: everything is pending, nothing is written
H = os.path.join(T, "home")
os.makedirs(H)
st = json.loads(run(H, "sync", "--check", "--json", rc=1))
assert st["installed"] and not st["in_sync"]
assert {os.path.basename(c["path"]) for c in st["changes"]} >= {"models.yml", "config.yml", "AGENTS.md", "paas-claude-hooks.ts"}
assert snapshot(H) == {}, snapshot(H)
run(H, "sync", "-q")
assert json.loads(run(H, "sync", "--check", "--json"))["in_sync"] is True
before = snapshot(H)
# a drifted file shows up in --check and stays drifted
ext = os.path.join(H, ".omp", "agent", "extensions", "paas-claude-hooks.ts")
assert open(ext).readline().rstrip("\n") == "// " + MARK[2:]
with open(ext, "a") as f:
    f.write("// edited\n")
st = json.loads(run(H, "sync", "--check", "--json", rc=1))
assert [(os.path.basename(c["path"]), c["action"]) for c in st["changes"]] == [("paas-claude-hooks.ts", "update")]
assert open(ext).read().endswith("// edited\n")
run(H, "sync", "-q")
assert snapshot(H) == before

# extensions: one gone from /etc is removed, the person's own file is never touched
open(os.path.join(ETC, "extensions", "extra.ts"), "w").write("export default function () {}\n")
own = os.path.join(H, ".omp", "agent", "extensions", "mine.ts")
open(own, "w").write("// my own\n")
assert "extra.ts" in run(H, "sync")
os.remove(os.path.join(ETC, "extensions", "extra.ts"))
assert "removed extra.ts" in run(H, "sync")
assert not os.path.exists(os.path.join(H, ".omp", "agent", "extensions", "extra.ts")) and open(own).read() == "// my own\n"
assert json.loads(run(H, "status", "--json"))["extensions"] == ["paas-claude-hooks.ts"]

# route: Headroom in front of this LiteLLM, Headroom off, Headroom in front of another LiteLLM, no route file
LITELLM = "http://127.0.0.1:4000/v1"
HR = "http://127.0.0.1:8787/v1"
cases = [({"omp": {"via_headroom": True, "base_url": HR, "upstream": "http://127.0.0.1:4000/"}}, HR),
         ({"omp": {"via_headroom": False, "base_url": HR, "upstream": LITELLM}}, LITELLM),
         ({"omp": {"via_headroom": True, "base_url": HR, "upstream": "http://other:4000/v1"}}, LITELLM),
         (None, LITELLM)]
for route, want in cases:
    if route is None:
        os.remove(ROUTE)
    else:
        json.dump(route, open(ROUTE, "w"))
    run(H, "route", "-q")
    assert base_url(H) == want, (route, base_url(H))
    assert json.loads(run(H, "sync", "--check", "--json"))["in_sync"] is True, route   # sync agrees with route
    run(H, "sync", "-q")
    assert base_url(H) == want
assert model_of(json.loads(open(os.path.join(H, ".omp", "agent", "models.yml")).read().split("\n", 1)[1])
                ["providers"]["litellm"])["compat"]["maxTokensField"] == "max_tokens"
# the person's own models.yml (no marker line) is never rerouted
json.dump(cases[0][0], open(ROUTE, "w"))
mine = os.path.join(T, "home-own", ".omp", "agent")
os.makedirs(mine)
open(os.path.join(mine, "models.yml"), "w").write('{"providers": {"litellm": {"baseUrl": "http://x/v1"}}}\n')
run(os.path.join(T, "home-own"), "route", "-q")
assert open(os.path.join(mine, "models.yml")).read() == '{"providers": {"litellm": {"baseUrl": "http://x/v1"}}}\n'
os.remove(ROUTE)

# a model profile (paas-model) keeps the team's discovery and compat blocks, with its own address, model and context
PM = os.path.join(T, "paas-model")


def profile(model):
    with open(PM, "w") as f:
        f.write("#!/bin/sh\necho '%s'\n" % json.dumps({"profile": "big", "base_url": "http://litellm2:4000",
                                                       "model": model, "label": "Big", "context": 131072}))
    os.chmod(PM, 0o755)


profile("deepseek-v4-pro")
H2 = os.path.join(T, "home2")
os.makedirs(H2)
run(H2, "sync", "-q", env={"PAAS_MODEL_BIN": PM})
prov = json.loads(open(os.path.join(H2, ".omp", "agent", "models.yml")).read().split("\n", 1)[1])["providers"]["litellm"]
m = model_of(prov)
assert prov["discovery"] == {"type": "litellm"} and prov["baseUrl"] == "http://litellm2:4000/v1" and prov["apiKey"] == "!" + PM + " api-key --engine omp"
assert m["id"] == "deepseek-v4-pro" and m["name"] == "Big" and m["contextWindow"] == 131072 and m["maxTokens"] == 65536
assert m["compat"]["supportsToolChoice"] is False and m["reasoning"] is True
json.dump({"omp": {"via_headroom": True, "base_url": HR, "upstream": "http://litellm2:4000"}}, open(ROUTE, "w"))
run(H2, "route", "-q")
assert base_url(H2) == HR                                       # the profile's LiteLLM is what Headroom must front
json.dump({"omp": {"via_headroom": True, "base_url": HR, "upstream": LITELLM}}, open(ROUTE, "w"))
run(H2, "sync", "-q", env={"PAAS_MODEL_BIN": PM})
assert base_url(H2) == "http://litellm2:4000/v1"                # Headroom fronts the team LiteLLM, not this one
os.remove(ROUTE)
profile("qwen3-coder")                                          # another family: the DeepSeek compat is not carried over
run(H2, "sync", "-q", env={"PAAS_MODEL_BIN": PM})
m = model_of(json.loads(open(os.path.join(H2, ".omp", "agent", "models.yml")).read().split("\n", 1)[1])["providers"]["litellm"])
assert m["id"] == "qwen3-coder" and "compat" not in m

# F14: an omp model profile's key reaches omp. omp runs models.yml's apiKey command (`paas-model api-key --engine omp`);
# it prints the profile's own key, never the VM's (the Claude path, `paas-model api-key`, is unchanged)
PAAS_MODEL = os.path.join(ROOT, "server", "paas-model")
MD, CH = os.path.join(T, "models"), os.path.join(T, "claude-home")
os.makedirs(MD)
os.makedirs(CH)
open(os.path.join(T, "vm-key"), "w").write("sk-vm\n")
for n, eng in (("ompp", "omp"), ("cl", "claude")):
    open(os.path.join(MD, n + ".env"), "w").write(
        f"ENGINE={eng}\nBASE_URL=http://litellm3:4000\nMODEL=deepseek-omp\nKEY_FILE={os.path.join(MD, n + '.key')}\n")
    open(os.path.join(MD, n + ".key"), "w").write(f"sk-{n}\n")
PM_ENV = {"PAAS_MODELS_DIR": MD, "CLAUDE_HOME": CH, "PAAS_API_KEY_BIN": os.path.join(T, "no-helper"),
          "PAAS_API_KEY_FILE": os.path.join(T, "vm-key"), "PAAS_BRAINS": os.path.join(T, "no-brains"),
          "PAAS_BRAINS_ETC": os.path.join(T, "no-brains"), "PAAS_MANAGED_SETTINGS": os.path.join(T, "cc", "managed-settings.json")}


def pm(*args, rc=0, env=None):
    e = {k: v for k, v in os.environ.items() if k not in ("ANTHROPIC_AUTH_TOKEN", "ANTHROPIC_API_KEY")}
    e.update(HOME=T, **PM_ENV, **(env or {}))
    r = subprocess.run([sys.executable, PAAS_MODEL, *args], capture_output=True, text=True, timeout=30, env=e)
    assert r.returncode == rc, (args, r.returncode, r.stdout, r.stderr)
    return r.stdout.strip()


def mine(profile):
    json.dump({"profile": profile, "applied": profile} if profile else {}, open(os.path.join(CH, "paas-model.json"), "w"))


mine("ompp")
assert pm("api-key", "--engine", "omp") == "sk-ompp"
assert pm("api-key") == "sk-vm"                                 # Claude Code with an omp profile: the VM's key, as before
assert pm("api-key", "--engine", "claude") == "sk-vm"
os.remove(os.path.join(MD, "ompp.key"))
assert pm("api-key", "--engine", "omp", rc=1) == ""             # no key of its own: none, never the VM's
open(os.path.join(MD, "ompp.key"), "w").write("sk-ompp\n")
mine("cl")
assert pm("api-key") == "sk-cl" and pm("api-key", "--engine", "omp") == "sk-cl"   # omp on a Claude profile: its key
mine(None)
assert pm("api-key") == "sk-vm" and pm("api-key", "--engine", "omp") == "sk-vm"   # no profile: the VM's key
pm("api-key", "--engine", "gpt", rc=1)
# paas-omp sync with the real paas-model: models.yml's key command prints the omp profile's key
mine("ompp")
PMW = os.path.join(T, "paas-model-wrapped")
with open(PMW, "w") as f:
    f.write("#!/bin/sh\n" + "".join(f"export {k}='{v}'\n" for k, v in PM_ENV.items()) +
            f"exec {sys.executable} {PAAS_MODEL} \"$@\"\n")
os.chmod(PMW, 0o755)
H3 = os.path.join(T, "home3")
os.makedirs(H3)
run(H3, "sync", "-q", env={"PAAS_MODEL_BIN": PMW})
prov = json.loads(open(os.path.join(H3, ".omp", "agent", "models.yml")).read().split("\n", 1)[1])["providers"]["litellm"]
assert prov["apiKey"] == "!" + PMW + " api-key --engine omp" and model_of(prov)["id"] == "deepseek-omp", prov
r = subprocess.run(["sh", "-c", prov["apiKey"][1:]], capture_output=True, text=True, timeout=30, env=dict(os.environ, HOME=T))
assert r.returncode == 0 and r.stdout.strip() == "sk-ompp", (r.stdout, r.stderr)

# egress #3: the omp and omp-host launchers run a full `paas-omp sync -q` for a person with no config.yml yet (ssh'ed
# in before their first web sign-in), else the fast `route -q`
m = re.search(r'^ROUTE="(.*?)"$', src, re.S | re.M)
assert m, "install.sh: ROUTE= not found"
LOG = os.path.join(T, "sync.log")
STUB = os.path.join(T, "sync-stub")
open(STUB, "w").write(f'#!/bin/sh\necho "$*" >> {LOG}\n')
os.chmod(STUB, 0o755)
LAUNCH = os.path.join(T, "launcher")
subprocess.run(["sh", "-c", f'SYNC={STUB}; ROUTE="{m.group(1)}"; printf \'#!/bin/sh\\n%s\\necho started\\n\' "$ROUTE" > {LAUNCH}'],
               check=True, timeout=10)
os.chmod(LAUNCH, 0o755)
assert src.count('"$ROUTE"') == 3, "every launcher (omp, omp-host, omp-prompt-report) carries the same first line"


def launch(home, **env):
    if os.path.exists(LOG):
        os.remove(LOG)
    e = dict(os.environ, HOME=home)
    e.pop("OMP_AGENT_DIR", None)
    e.update(env)
    r = subprocess.run([LAUNCH], capture_output=True, text=True, timeout=10, env=e)
    assert r.returncode == 0 and r.stdout == "started\n", (r.returncode, r.stdout, r.stderr)
    return open(LOG).read().strip()


NEW = os.path.join(T, "home-new")
os.makedirs(NEW)
assert launch(NEW) == "sync -q"
assert launch(H3) == "route -q"                                  # synced before: config.yml there
assert launch(NEW, OMP_AGENT_DIR=os.path.join(H3, ".omp", "agent")) == "route -q"
assert launch(H3, OMP_AGENT_DIR=os.path.join(T, "nowhere")) == "sync -q"
os.remove(STUB)
os.remove(LOG)
r = subprocess.run([LAUNCH], capture_output=True, text=True, timeout=10, env=dict(os.environ, HOME=NEW))
assert r.returncode == 0 and r.stdout == "started\n" and not os.path.exists(LOG)   # no paas-omp: omp still starts
# and that sync works for a person without root (when this test runs as root: as nobody, in a home of their own)
if os.geteuid() == 0:
    import pwd
    nobody = pwd.getpwnam("nobody")
    for d in (T, ETC, os.path.join(ETC, "extensions"), os.path.join(T, "omp")):
        os.chmod(d, 0o755)
    for f in os.listdir(ETC):
        if os.path.isfile(os.path.join(ETC, f)):
            os.chmod(os.path.join(ETC, f), 0o644)
    os.chmod(os.path.join(ETC, "extensions", "paas-claude-hooks.ts"), 0o644)
    NB = os.path.join(T, "home-nobody")
    os.makedirs(NB)
    os.chown(NB, nobody.pw_uid, nobody.pw_gid)
    e = dict(os.environ, HOME=NB, PAAS_OMP_ETC=ETC, PAAS_OMP_DIR=os.path.join(T, "omp"), PAAS_KIT_ROUTE=ROUTE,
             PAAS_MODEL_BIN=os.path.join(T, "no-paas-model"))
    for k in ("OMP_AGENT_DIR", "CLAUDE_HOME", "CLAUDE_JSON", "PAAS_OMP_EXT"):
        e.pop(k, None)
    r = subprocess.run([sys.executable, PAAS_OMP, "sync", "-q"], capture_output=True, text=True, timeout=30, env=e,
                       user=nobody.pw_uid, group=nobody.pw_gid, extra_groups=[], cwd="/")
    assert r.returncode == 0, (r.stdout, r.stderr)
    cfg = open(os.path.join(NB, ".omp", "agent", "config.yml")).read()
    assert cfg.startswith(MARK) and "disabledProviders" in cfg
    assert os.stat(os.path.join(NB, ".omp", "agent", "config.yml")).st_uid == nobody.pw_uid
# --- addons/omp/install.sh on a minimal VM (no xz, no diffutils) and its extension check (darksite F6, F7) ---------
# A tiny bundle (xz stream, made with python's lzma) whose "bun" is a stand-in omp: like omp >= 19 it refuses to start
# without a models.yml in its agent dir ("No default model selected"), else answers ready + the command list.
import io, lzma, tarfile  # noqa: E401,E402
A = os.path.join(T, "addon")
shutil.copytree(os.path.join(ROOT, "addons", "omp"), A, ignore=shutil.ignore_patterns("bundle"))
os.makedirs(os.path.join(A, "bundle"))
FAKE_OMP = """#!/bin/sh
[ "$1" = --version ] && { echo 19.6.1; exit 0; }
[ -f "$OMP_AGENT_DIR/models.yml" ] || { echo "No default model selected. Or create $OMP_AGENT_DIR/models.yml" >&2; exit 1; }
read -r line
echo '{"type":"ready"}'
echo '{"id":"paas-probe","success":true,"data":{"commands":[]}}'
"""
buf = io.BytesIO()
with tarfile.open(fileobj=buf, mode="w") as tf:
    for name, data, mode in (("omp/bun", FAKE_OMP, 0o755), ("omp/VERSION", "19.6.1\n", 0o644),
                             ("omp/app/node_modules/@oh-my-pi/pi-coding-agent/dist/cli.js", "", 0o644)):
        ti = tarfile.TarInfo(name)
        ti.size, ti.mode = len(data.encode()), mode
        tf.addfile(ti, io.BytesIO(data.encode()))
blob = lzma.compress(buf.getvalue(), format=lzma.FORMAT_XZ)
open(os.path.join(A, "bundle", "omp-19.6.1.tar.xz.part-aa"), "wb").write(blob)
import hashlib  # noqa: E402
open(os.path.join(A, "bundle", "SHA256SUMS"), "w").write(hashlib.sha256(blob).hexdigest() + "  omp-19.6.1.tar.xz\n")
# a PATH without xz (and without cmp): every tool of the host but those
NOXZ = os.path.join(T, "noxz-bin")
os.makedirs(NOXZ)
for d in (os.path.dirname(sys.executable), "/usr/local/bin", "/usr/bin", "/bin", "/usr/sbin", "/sbin"):
    for n in (os.listdir(d) if os.path.isdir(d) else []):
        if n in ("xz", "unxz", "xzcat", "cmp") or os.path.lexists(os.path.join(NOXZ, n)):
            continue
        os.symlink(os.path.join(d, n), os.path.join(NOXZ, n))
W = os.path.join(T, "omp-vm")
env = {**os.environ, "PATH": NOXZ, "PAAS_OMP_DIR": os.path.join(W, "opt", "omp"), "PAAS_OMP_ETC": os.path.join(W, "etc"),
       "PAAS_OMP_BIN": os.path.join(W, "bin", "omp"), "PAAS_OMP_SYNC": "/nonexistent"}
r = subprocess.run(["sh", os.path.join(A, "install.sh"), "--url", "http://127.0.0.1:9/v1", "--model", "deepseek-x",
                    "--api-key-cmd", "echo sk"], env=env, capture_output=True, text=True, timeout=120)
assert r.returncode == 0, r.stdout + r.stderr                   # unpacked with python3's lzma, every extension loaded
assert "unpacked into" in r.stdout and "NOT LOADED" not in r.stdout and "loaded: paas-claude-hooks.ts" in r.stdout, r.stdout
# without the team's models.yml the stand-in refuses to start, and the check says so (it is a real check)
os.remove(os.path.join(W, "etc", "models.yml"))
r = subprocess.run(["sh", os.path.join(A, "check-extensions.sh"), "--omp", env["PAAS_OMP_BIN"],
                    os.path.join(W, "etc", "extensions", "paas-claude-hooks.ts")], env=env, capture_output=True, text=True, timeout=60)
assert r.returncode == 1 and "NOT LOADED" in r.stdout, r.stdout + r.stderr

# Claude Code's names drive omp too. Without a model profile, paas-omp takes the gateway and model from Claude Code's
# settings env (ANTHROPIC_BASE_URL, ANTHROPIC_MODEL), managed over the person's own; paas-kit's Headroom drop-in and an
# alias are skipped. `paas-model api-key --engine omp` takes ANTHROPIC_AUTH_TOKEN / ANTHROPIC_API_KEY before the
# apiKeyHelper chain, as Claude Code does.
CC = os.path.join(T, "cc")
os.makedirs(os.path.join(CC, "managed-settings.d"), exist_ok=True)
H4 = os.path.join(T, "home4")
os.makedirs(os.path.join(H4, ".claude"))
json.dump({"env": {"ANTHROPIC_BASE_URL": "http://mine:4000", "ANTHROPIC_MODEL": "my-model"}}, open(os.path.join(H4, ".claude", "settings.json"), "w"))
run(H4, "sync", "-q")
prov = json.loads(open(os.path.join(H4, ".omp", "agent", "models.yml")).read().split("\n", 1)[1])["providers"]["litellm"]
assert prov["baseUrl"] == "http://mine:4000/v1" and model_of(prov)["id"] == "my-model", prov
cfg4 = json.loads(open(os.path.join(H4, ".omp", "agent", "config.yml")).read().split("\n", 1)[1])
assert cfg4["modelRoles"]["default"] == "litellm/my-model"
json.dump({"env": {"ANTHROPIC_BASE_URL": "https://litellm.site/", "ANTHROPIC_MODEL": "deepseek-v4.1-flash[1m]"}},
          open(os.path.join(CC, "managed-settings.json"), "w"))
json.dump({"env": {"ANTHROPIC_BASE_URL": "http://127.0.0.1:8787"}}, open(os.path.join(CC, "managed-settings.d", "60-paas-kit.json"), "w"))
run(H4, "sync", "-q")
prov = json.loads(open(os.path.join(H4, ".omp", "agent", "models.yml")).read().split("\n", 1)[1])["providers"]["litellm"]
m = model_of(prov)
assert prov["baseUrl"] == "https://litellm.site/v1" and m["id"] == "deepseek-v4.1-flash" and "compat" in m, prov
json.dump({"env": {"ANTHROPIC_MODEL": "sonnet"}}, open(os.path.join(CC, "managed-settings.d", "10-alias.json"), "w"))
run(H4, "sync", "-q")                                           # an alias is Claude Code's, LiteLLM can't resolve it
assert model_of(json.loads(open(os.path.join(H4, ".omp", "agent", "models.yml")).read().split("\n", 1)[1])["providers"]["litellm"])["id"] == "deepseek-flash"
os.remove(os.path.join(CC, "managed-settings.d", "10-alias.json"))
run(H4, "sync", "-q", env={"PAAS_MODEL_BIN": PM})               # a model profile still wins over Claude's settings
assert model_of(json.loads(open(os.path.join(H4, ".omp", "agent", "models.yml")).read().split("\n", 1)[1])["providers"]["litellm"])["id"] == "qwen3-coder"
os.remove(os.path.join(CC, "managed-settings.json"))
os.remove(os.path.join(H4, ".claude", "settings.json"))
run(H4, "sync", "-q")                                           # nothing in Claude's settings: the team's file
assert base_url(H4) == LITELLM, base_url(H4)

mine(None)
assert pm("api-key", "--engine", "omp", env={"ANTHROPIC_API_KEY": "sk-env"}) == "sk-env"
assert pm("api-key", "--engine", "omp", env={"ANTHROPIC_API_KEY": "sk-env", "ANTHROPIC_AUTH_TOKEN": "sk-tok"}) == "sk-tok"
assert pm("api-key", env={"ANTHROPIC_API_KEY": "sk-env"}) == "sk-vm"             # the Claude path: unchanged
json.dump({"env": {"ANTHROPIC_AUTH_TOKEN": "sk-managed"}}, open(os.path.join(CC, "managed-settings.json"), "w"))
assert pm("api-key", "--engine", "omp") == "sk-managed"
os.remove(os.path.join(CC, "managed-settings.json"))
mine("ompp")
assert pm("api-key", "--engine", "omp", env={"ANTHROPIC_API_KEY": "sk-env"}) == "sk-ompp"   # an omp profile's own key first

# paas-omp check: one tiny request to the person's address. A gateway that admits only Claude Code is named as such;
# a working LiteLLM answers; nothing listening is "not reachable"
import http.server, socket, threading  # noqa: E401,E402


class Gw(http.server.BaseHTTPRequestHandler):
    def do_POST(self):
        n = int(self.headers.get("content-length") or 0)
        self.rfile.read(n)
        only = self.server.server_address[1] == GW_ONLY
        body = (b'{"type":"error","error":{"type":"permission_error","message":"client not allowed: not_whitelisted"}}'
                if only else b'{"choices":[{"message":{"content":"p"}}]}')
        self.send_response(403 if only else 200)
        self.send_header("content-type", "application/json")
        self.send_header("content-length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *a):
        pass


servers = [http.server.ThreadingHTTPServer(("127.0.0.1", 0), Gw) for _ in range(2)]
for srv in servers:
    threading.Thread(target=srv.serve_forever, daemon=True).start()
GW_ONLY, GW_OK = servers[0].server_address[1], servers[1].server_address[1]
s = socket.socket(); s.bind(("127.0.0.1", 0)); DEAD = s.getsockname()[1]; s.close()
H5 = os.path.join(T, "home5")
agent5 = os.path.join(H5, ".omp", "agent")
os.makedirs(agent5)
for port, rc, want in ((GW_ONLY, 1, "admits only Claude Code"), (GW_OK, 0, "answers"), (DEAD, 1, "NOT REACHABLE")):
    doc = {"providers": {"litellm": {"type": "litellm", "baseUrl": f"http://127.0.0.1:{port}/v1", "apiKey": "!echo sk-5",
                                     "models": [{"id": "m"}]}}}
    open(os.path.join(agent5, "models.yml"), "w").write(MARK + "\n" + json.dumps(doc) + "\n")
    out = run(H5, "check", rc=rc)
    assert want in out, out
j = json.loads(run(H5, "check", "--json", rc=1))
assert j["kind"] == "unreachable" and j["url"].endswith(f":{DEAD}/v1"), j
for srv in servers:
    srv.shutdown()

# status names the omp command that runs: paas's launcher, or a site's own wrapper with the flags it adds
bin5 = os.path.join(T, "bin5")
os.makedirs(bin5)
open(os.path.join(bin5, "omp"), "w").write("#!/bin/sh\nexec /nowhere/bun /nowhere/cli.ts --append-system-prompt x \"$@\"\n")
os.chmod(os.path.join(bin5, "omp"), 0o755)
out = run(H5, "status", env={"PATH": bin5 + os.pathsep + os.environ["PATH"]})
assert "NOT paas's launcher" in out and "adds --append-system-prompt" in out and "MISSING: /nowhere/bun /nowhere/cli.ts" in out, out
open(os.path.join(bin5, "omp"), "w").write("#!/bin/sh\n/opt/paas/bin/paas-omp route -q\nexec /bin/true \"$@\"\n")
out = run(H5, "status", env={"PATH": bin5 + os.pathsep + os.environ["PATH"]})
assert "paas's launcher; runs /bin/true" in out, out

shutil.rmtree(T)
print("paas-omp ok")
