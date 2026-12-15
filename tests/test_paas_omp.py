#!/usr/bin/env python3
"""omp per person: the team models.yml addons/omp/install.sh writes (DeepSeek compat block by model id or --compat),
paas-omp sync (model profiles keep discovery + compat, extensions, --check writes nothing) and paas-omp route
(Headroom on, off, or in front of another LiteLLM). Standard library only; no omp bundle needed."""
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
             PAAS_MODEL_BIN=os.path.join(T, "no-paas-model"))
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
assert prov["discovery"] == {"type": "litellm"} and prov["baseUrl"] == "http://litellm2:4000/v1" and prov["apiKey"] == "!" + PM + " api-key"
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

shutil.rmtree(T)
print("paas-omp ok")
