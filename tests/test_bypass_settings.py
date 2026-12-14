#!/usr/bin/env python3
"""Bypass means bypass: what managed_settings.py writes for it, and that paas-settings keeps it that way.

- The platform's own deny rules (Read(//etc/paas/**), WebFetch, WebSearch, NotebookEdit) are gone, also from a file an
  older install wrote; a deny rule root put in the main file by hand stays; drop-ins are never touched.
- The managed PermissionRequest hook is there once (a second run changes nothing), root's own PermissionRequest hooks
  stay after it, and the hook answers allow only for a session in bypassPermissions.
- CLAUDE_CODE_ATTRIBUTION_HEADER=0 (one system prompt for every session: the model server's prefix cache hits).
- As root: paas-settings' VM drift check reports an old file with the deny rules, and fix_vm removes them.
The real-binary check (Claude Code and omp in bypass, no prompt, no block) is tests/test_bypass_e2e.sh.
python3 tests/test_bypass_settings.py
"""
import importlib.machinery
import importlib.util
import json
import os
import shutil
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MS = os.path.join(ROOT, "server", "managed_settings.py")
OLD_DENY = ["Read(//etc/paas/**)", "WebFetch", "WebSearch", "NotebookEdit"]
d = tempfile.mkdtemp(prefix="paas-bypass-test-")
path = os.path.join(d, "cc", "managed-settings.json")
os.makedirs(os.path.join(d, "cc", "managed-settings.d"))
ENV = dict(os.environ, PAAS_MODELS_DIR=os.path.join(d, "models"))
ENV.pop("PAAS_SANDBOX", None)


def write(p, v):
    with open(p, "w") as f:
        json.dump(v, f, indent=2)


def run():
    r = subprocess.run([sys.executable, MS, path, os.path.join(d, "opt")], env=ENV, capture_output=True, text=True, timeout=30)
    assert r.returncode == 0, r.stderr
    with open(path) as f:
        return json.load(f)


try:
    # an older install's file, with a deny rule and a PermissionRequest hook root added by hand
    mine = {"type": "command", "command": "/usr/local/bin/root-approver"}
    write(path, {"model": "sonnet", "permissions": {"deny": OLD_DENY + ["Bash(shutdown:*)"], "allow": ["Bash(ls:*)"]},
                 "hooks": {"PermissionRequest": [{"hooks": [mine]}]}})
    kit = os.path.join(d, "cc", "managed-settings.d", "60-paas-kit.json")
    write(kit, {"permissions": {"deny": ["WebFetch", "WebSearch"]}})
    s = run()
    assert s["permissions"]["deny"] == ["Bash(shutdown:*)"], s["permissions"]          # root's own rule stays
    assert "Bash(ls:*)" in s["permissions"]["allow"]
    groups = s["hooks"]["PermissionRequest"]
    assert len(groups) == 2 and groups[1] == {"hooks": [mine]}, groups                  # ours first, root's kept
    ours = groups[0]["hooks"][0]
    assert ours["type"] == "command" and "# paas: bypass" in ours["command"]
    assert s["env"]["CLAUDE_CODE_ATTRIBUTION_HEADER"] == "0"
    assert s["model"] == "sonnet"
    with open(path) as f:
        first = f.read()
    run()
    with open(path) as f:
        assert f.read() == first, "a second run changed the file"
    with open(kit) as f:
        assert json.load(f)["permissions"]["deny"] == ["WebFetch", "WebSearch"]          # drop-ins are root's
    # only root's rule gone too: no empty deny list left behind
    s["permissions"]["deny"] = []
    write(path, s)
    assert "deny" not in run()["permissions"]

    # the hook as Claude Code runs it (sh -c, the event on stdin): allow in bypass, nothing in any other mode
    def hook(mode):
        ev = {"hook_event_name": "PermissionRequest", "permission_mode": mode, "tool_name": "Bash",
              "tool_input": {"command": "git commit -m x"}}
        r = subprocess.run(["sh", "-c", ours["command"]], input=json.dumps(ev), capture_output=True, text=True, timeout=30)
        assert r.returncode == 0, r.stderr
        return r.stdout.strip()
    out = json.loads(hook("bypassPermissions"))
    assert out == {"hookSpecificOutput": {"hookEventName": "PermissionRequest", "decision": {"behavior": "allow"}}}, out
    for mode in ("default", "acceptEdits", "plan", "auto", "dontAsk"):
        assert hook(mode) == "", mode

    # paas-settings (root only): an old file is drift, and the fix takes the deny rules out
    if os.geteuid() == 0:
        write(path, {"model": "opus", "permissions": {"deny": OLD_DENY}})
        exe = os.path.join(d, "paas-managed-settings")                   # as installed: an executable
        shutil.copy(MS, exe)
        os.chmod(exe, 0o755)
        os.environ.update(PAAS_MANAGED_SETTINGS=path, PAAS_MANAGED_SETTINGS_BIN=exe, PAAS_BRAIN_BIN=os.path.join(d, "none"),
                          PAAS_DIR=os.path.join(d, "opt"), PAAS_MODELS_DIR=os.path.join(d, "models"))
        loader = importlib.machinery.SourceFileLoader("paas_settings", os.path.join(ROOT, "server", "paas-settings"))
        spec = importlib.util.spec_from_loader("paas_settings", loader)
        ps = importlib.util.module_from_spec(spec)
        loader.exec_module(ps)
        items = ps.check_vm_platform()
        assert items and "permissions" in items[0]["detail"], items
        ps.fix_vm()
        with open(path) as f:
            assert "deny" not in json.load(f)["permissions"]
        assert ps.check_vm_platform() == [], ps.check_vm_platform()
        print("paas-settings: old deny rules are drift; fix removes them")
    else:
        print("paas-settings drift part not run (needs root)")
    print("bypass settings: ok")
finally:
    shutil.rmtree(d, ignore_errors=True)
