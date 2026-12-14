#!/usr/bin/env python3
"""VM-wide Claude Code settings of the platform (managed settings: every user, cannot be overridden).

usage: managed_settings.py <managed-settings.json> <paas dir>

Only what the platform itself needs: the API key helper, the default model, and no reading of /etc/paas from Claude.
Everything else (hooks, guards, rules, MCP servers) comes from brains: a brain root marks --required is written in here
by paas-brain (extraKnownMarketplaces / enabledPlugins). Keys root added by hand are kept.
"""
import json
import os
import re
import sys

path, paas = sys.argv[1], sys.argv[2]
s = {}
if os.path.exists(path):
    try:
        s = json.load(open(path))
    except ValueError:
        sys.exit(f"managed settings: {path} is not valid JSON; fix or remove it, then run the installer again")
# paas-model api-key: the key of the person's model profile (/etc/paas/models), else the site's own helper (e.g. an
# SSO per-person key) kept in /etc/paas/models/site-helper, else /etc/paas/api-key (paas-api-key). A helper root set
# by hand is moved there once, so it keeps working for everyone without a profile key
ours = (f"{paas}/bin/paas-api-key", f"{paas}/bin/paas-model api-key")
cur = s.get("apiKeyHelper")
models_dir = os.environ.get("PAAS_MODELS_DIR", "/etc/paas/models")
if isinstance(cur, str) and cur.strip() and cur not in ours and os.path.isdir(models_dir):
    with open(os.path.join(models_dir, "site-helper"), "w") as f:
        f.write(cur.strip() + "\n")
    os.chmod(os.path.join(models_dir, "site-helper"), 0o644)
    print(f"managed settings: your apiKeyHelper ({cur}) is kept as the fallback in {models_dir}/site-helper")
s["apiKeyHelper"] = f"{paas}/bin/paas-model api-key" if os.path.exists(f"{paas}/bin/paas-model") else (cur if cur and cur not in ours else f"{paas}/bin/paas-api-key")
s.setdefault("model", "opus")
# the look in the terminal (UI only, no tokens); paas-user copies these into each person's own settings once
s["statusLine"] = {"type": "command", "command": f"python3 {paas}/banner/paas-statusline.py", "padding": 0}
s["theme"] = "custom:paas"                                   # ~/.claude/themes/paas.json; /theme to change
s["preferredNotifChannel"] = "terminal_bell"
s.setdefault("promptSuggestionEnabled", False)
s["spinnerTipsOverride"] = {"label": "Tip", "tips": [
    "Brain tab: switch on the brains you want; a new chat picks them up",
    "Marketplace: add single skills, agents, MCP servers and plugins to your own Claude",
    "Paste an error or a log line and ask \"explain this\"",
    "Schedule: let a prompt run by itself every morning",
    "Teach it a fact once: it is kept in your notes for every session"]}
# from fresh-main's merge_settings.py, the platform part (the storage hooks and lines belong to the storage brain):
# an air-gapped VM: tool schemas loaded on demand, no auto-update or other outside traffic, no tools that need internet
env = s.setdefault("env", {})
env.setdefault("ENABLE_CODE_SECURITY_REVIEW", "0")
# managed env beats the person's own env, so tool search stays VM-wide only while no model profile turns it off
# (TOOL_SEARCH=false: a model server without tool_reference support); then paas-model apply sets it per person
models = os.environ.get("PAAS_MODELS_DIR", "/etc/paas/models")
try:
    off = [f for f in os.listdir(models) if f.endswith(".env")
           and re.search(r"^\s*TOOL_SEARCH=[\"']?(false|0|no|off)\b", open(os.path.join(models, f)).read(), re.M | re.I)]
except OSError:
    off = []
if off:
    env.pop("ENABLE_TOOL_SEARCH", None)
else:
    env.setdefault("ENABLE_TOOL_SEARCH", "true")
for k in ("CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC", "DISABLE_AUTOUPDATER"):
    env.setdefault(k, "1")
env.pop("CLAUDE_CODE_DISABLE_1M_CONTEXT", None)                # opus[1m] stays selectable (paas-user context sets the window)
allow = s.setdefault("permissions", {}).setdefault("allow", [])
for rule in ("mcp__plugin_chrome-devtools_chrome-devtools", "mcp__plugin_presentations_deck"):   # Marketplace plugins' tools
    if rule not in allow:
        allow.append(rule)
amenv = s.setdefault("autoMode", {}).setdefault("environment", ["$defaults"])
for line in (
    "Host containment: Claude Code runs on a shared, air-gapped RHEL 9 VM (no internet), one Linux account per person. "
    "Editing files in the person's home and projects, running scripts and tests, and building and running their own "
    "apps and local services on this VM is the intended work",
    "Source control: the offline git server configured as the git remote(s) on this VM, and all repos on it"):
    if line not in amenv:
        amenv.append(line)
deny = s.setdefault("permissions", {}).setdefault("deny", [])
# "//" is an absolute path in permission rules: the shared API key, users' secrets and brain settings live there
for rule in ("Read(//etc/paas/**)", "WebFetch", "WebSearch", "NotebookEdit"):
    if rule not in deny:
        deny.append(rule)
os.makedirs(os.path.dirname(path), exist_ok=True)
tmp = path + ".new"
with open(tmp, "w") as f:
    json.dump(s, f, indent=2)
    f.write("\n")
os.chmod(tmp, 0o644)
os.replace(tmp, path)
print(f"managed settings: {path} (API key helper, model {s['model']})")
