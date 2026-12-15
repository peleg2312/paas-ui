#!/usr/bin/env python3
"""omp keeps a copy of each brain plugin (~/.omp/plugins/cache), where Claude Code reads a directory marketplace in place.
paas-brain's omp step must install the plugin again when the brain changes, or omp keeps the old skills and MCP servers
(omp answers a plain `plugin install` of an installed plugin with "already installed").
  1. A fake omp that behaves like omp 19.6.1 here (copies at install, refuses a second install without --force).
  2. Real omp when OMP_APP=<dir with node_modules/@oh-my-pi/pi-coding-agent> (and bun) is set; SKIP otherwise.
Checks: first install; a brain change reaches omp's copy; nothing runs when the brain did not change; a state written
by the old version (no "v") is installed again once; a failed install is retried at the next sync."""
import importlib.machinery
import importlib.util
import json
import os
import shutil
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")
T = tempfile.mkdtemp(prefix="brain-omp-copy.")

FAKE_OMP = r'''#!/usr/bin/env python3
import json, os, shutil, sys
home = os.environ["HOME"]; reg = os.path.join(home, ".omp", "plugins")
os.makedirs(reg, exist_ok=True)
mk_file, inst_file = os.path.join(reg, "marketplaces.json"), os.path.join(reg, "installed_plugins.json")
load = lambda p: json.load(open(p)) if os.path.exists(p) else {}
mks, inst = load(mk_file), load(inst_file)
with open(os.path.join(reg, "calls.log"), "a") as f:
    f.write(" ".join(sys.argv[1:]) + "\n")
a = sys.argv[1:]
if os.environ.get("FAKE_OMP_FAIL") and a[:2] == ["plugin", "install"]:
    print("boom"); sys.exit(1)
if a[:3] == ["plugin", "marketplace", "add"]:
    d = a[3]; name = json.load(open(os.path.join(d, ".claude-plugin", "marketplace.json")))["name"]
    if name in mks: print(f"Marketplace {name} already exists"); sys.exit(1)
    mks[name] = d; json.dump(mks, open(mk_file, "w")); print("added"); sys.exit(0)
if a[:3] == ["plugin", "marketplace", "update"]:
    sys.exit(0 if a[3] in mks else 1)
if a[:2] == ["plugin", "install"]:
    pid = a[2]; plugin, mk = pid.split("@")
    if pid in inst and "--force" not in a:
        print(f'Plugin "{pid}" is already installed. Use force option to reinstall.'); sys.exit(1)
    dst = os.path.join(reg, "cache", plugin)
    m = json.load(open(os.path.join(mks[mk], ".claude-plugin", "marketplace.json")))
    src = next(p["source"] for p in m["plugins"] if p["name"] == plugin)
    shutil.rmtree(dst, ignore_errors=True)
    shutil.copytree(os.path.normpath(os.path.join(mks[mk], src)), dst, ignore=shutil.ignore_patterns(".git"))
    inst[pid] = dst; json.dump(inst, open(inst_file, "w")); sys.exit(0)
sys.exit(0)
'''


def load_brain(home):
    os.environ["HOME"] = home
    os.environ.pop("CLAUDE_HOME", None)
    loader = importlib.machinery.SourceFileLoader("paas_brain", os.path.join(ROOT, "server", "paas-brain"))
    spec = importlib.util.spec_from_loader("paas_brain", loader)
    mod = importlib.util.module_from_spec(spec)
    loader.exec_module(mod)
    return mod


def make_brain(d):
    os.makedirs(os.path.join(d, ".claude-plugin"))
    os.makedirs(os.path.join(d, "skills", "triage"))
    json.dump({"name": "paas-brain-san", "owner": {"name": "t"}, "plugins": [{"name": "paas-brain-san", "source": "./"}]},
              open(os.path.join(d, ".claude-plugin", "marketplace.json"), "w"))
    json.dump({"name": "paas-brain-san", "version": "1.0.0"}, open(os.path.join(d, ".claude-plugin", "plugin.json"), "w"))
    skill(d, "v1")
    for c in (["init", "-q"], ["add", "-A"], ["-c", "user.email=t@t", "-c", "user.name=t", "commit", "-qm", "v1"]):
        subprocess.run(["git", *c], cwd=d, check=True)


def skill(d, text):
    with open(os.path.join(d, "skills", "triage", "SKILL.md"), "w") as f:
        f.write(f"---\nname: triage\ndescription: triage an alert\n---\nStep {text}.\n")


def commit(d, msg):
    subprocess.run(["git", "-c", "user.email=t@t", "-c", "user.name=t", "commit", "-qam", msg], cwd=d, check=True)


def copy_text(home):
    """the skill text in omp's copy of the plugin (fake or real omp layout)"""
    inst = json.load(open(os.path.join(home, ".omp", "plugins", "installed_plugins.json")))
    entry = inst.get("plugins", inst)["paas-brain-san@paas-brain-san"]
    path = entry[0]["installPath"] if isinstance(entry, list) else entry
    return open(os.path.join(path, "skills", "triage", "SKILL.md")).read()


def run(label, omp_cmd):
    home = os.path.join(T, label, "home")
    brain = os.path.join(T, label, "brain")
    os.makedirs(home)
    make_brain(brain)
    os.environ["OMP_CLI_PATH"] = omp_cmd
    pb = load_brain(home)
    ids = ["paas-brain-san@paas-brain-san"]

    st, notes = pb.omp_on("san", brain, "paas-brain-san", ids, {})
    assert not notes and st["head"] and st["v"] == pb.OMP_STATE_V, (st, notes)
    assert "Step v1." in copy_text(home), copy_text(home)

    skill(brain, "v2")
    commit(brain, "v2")
    st2, notes = pb.omp_on("san", brain, "paas-brain-san", ids, {"omp": st})
    assert not notes and st2["head"] != st["head"], (st2, notes)
    assert "Step v2." in copy_text(home), "omp kept the old copy after the brain changed"

    log = os.path.join(home, ".omp", "plugins", "calls.log")
    before = open(log).read() if os.path.exists(log) else ""
    st3, _ = pb.omp_on("san", brain, "paas-brain-san", ids, {"omp": st2})
    assert st3 == st2 and (not os.path.exists(log) or open(log).read() == before), "ran omp with nothing changed"

    skill(brain, "v3")                                           # a VM that recorded the old state (no "v") with a stale copy
    commit(brain, "v3")
    old = {"head": pb.version(brain), "plugins": ids, "marketplace": "paas-brain-san"}
    st4, notes = pb.omp_on("san", brain, "paas-brain-san", ids, {"omp": old})
    assert not notes and "Step v3." in copy_text(home), "an old-version state was not installed again"

    if label == "fake":                                         # a failed install is retried at the next sync
        skill(brain, "v4")
        commit(brain, "v4")
        os.environ["FAKE_OMP_FAIL"] = "1"
        st5, notes = pb.omp_on("san", brain, "paas-brain-san", ids, {"omp": st4})
        del os.environ["FAKE_OMP_FAIL"]
        assert notes and st5["head"] == "", (st5, notes)
        st6, notes = pb.omp_on("san", brain, "paas-brain-san", ids, {"omp": st5})
        assert not notes and "Step v4." in copy_text(home), "a failed install was not retried"
    print(f"brain omp copy ({label}) ok")


def run_team(omp_cmd):
    """paas-team (team brains): `use` installs the team plugin in omp, a changed plugin is installed again, a knowledge
    change is not, `off` removes it from omp."""
    home = os.path.join(T, "team", "home")
    tdir = os.path.join(home, ".claude", "brain", "teams", "nas")
    plug = os.path.join(tdir, "paas-brain-nas")
    os.makedirs(os.path.join(tdir, ".claude-plugin"))
    os.makedirs(os.path.join(plug, ".claude-plugin"))
    os.makedirs(os.path.join(plug, "skills", "triage"))
    os.makedirs(os.path.join(tdir, "knowledge", "notes"))
    json.dump({"name": "paas-brain-nas", "owner": {"name": "t"}, "plugins": [{"name": "paas-brain-nas", "source": "./paas-brain-nas"}]},
              open(os.path.join(tdir, ".claude-plugin", "marketplace.json"), "w"))
    json.dump({"name": "paas-brain-nas", "version": "1.0.0"}, open(os.path.join(plug, ".claude-plugin", "plugin.json"), "w"))
    json.dump({"name": "nas"}, open(os.path.join(plug, "team.json"), "w"))
    skill(plug, "v1")
    os.environ.update(HOME=home, OMP_CLI_PATH=omp_cmd)
    os.environ.pop("CLAUDE_HOME", None)
    loader = importlib.machinery.SourceFileLoader("paas_team", os.path.join(ROOT, "tools", "claude-tools", "paas-team"))
    spec = importlib.util.spec_from_loader("paas_team", loader)
    pt = importlib.util.module_from_spec(spec)
    loader.exec_module(pt)
    inst = os.path.join(home, ".omp", "plugins", "installed_plugins.json")
    text = lambda: open(os.path.join(json.load(open(inst))["paas-brain-nas@paas-brain-nas"], "skills", "triage", "SKILL.md")).read()

    pt.omp_team("nas")
    assert "Step v1." in text(), "team plugin not installed in omp"
    log = os.path.join(home, ".omp", "plugins", "calls.log")
    n = len(open(log).read().splitlines())
    with open(os.path.join(tdir, "knowledge", "notes", "x.md"), "w") as f:
        f.write("a note\n")                                    # knowledge is not the plugin: nothing to install
    pt.omp_team("nas")
    assert len(open(log).read().splitlines()) == n, "omp ran for a knowledge change"
    skill(plug, "v2")
    os.utime(os.path.join(plug, "skills", "triage", "SKILL.md"), (1, 1))
    pt.omp_team("nas")
    assert "Step v2." in text(), "omp kept the old team plugin"
    pt.omp_team(None)
    calls = open(log).read()
    assert "uninstall paas-brain-nas@paas-brain-nas" in calls and "marketplace remove paas-brain-nas" in calls, calls
    assert not os.path.exists(os.path.join(tdir, "..", ".omp.json")), "state kept after off"
    print("team brain in omp (fake) ok")


def main():
    fake = os.path.join(T, "fake-omp")
    with open(fake, "w") as f:
        f.write(FAKE_OMP)
    os.chmod(fake, 0o755)
    try:
        run("fake", fake)
        run_team(fake)
        app = os.environ.get("OMP_APP", "")
        bun = os.environ.get("OMP_BUN") or shutil.which("bun") or os.path.expanduser("~/.bun/bin/bun")
        cli = os.path.join(app, "node_modules", "@oh-my-pi", "pi-coding-agent", "src", "cli.ts")
        if app and os.path.exists(cli) and os.path.exists(bun):
            launcher = os.path.join(T, "omp")
            with open(launcher, "w") as f:
                f.write(f"#!/bin/sh\nexec {bun} {cli} \"$@\"\n")
            os.chmod(launcher, 0o755)
            run("real", launcher)
        else:
            print("SKIP real omp part: set OMP_APP to omp's app dir (node_modules) and have bun")
    finally:
        shutil.rmtree(T, ignore_errors=True)


if __name__ == "__main__":
    sys.exit(main())
