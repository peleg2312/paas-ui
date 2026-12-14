#!/usr/bin/env python3
"""VM-wide Claude Code settings of the platform (managed settings: every user, cannot be overridden).

usage: managed_settings.py <managed-settings.json> <paas dir>

Only what the platform itself needs: the API key helper, the default model, and no reading of /etc/paas from Claude.
Everything else (hooks, guards, rules, MCP servers) comes from brains: a brain root marks --required is written in here
by paas-brain (extraKnownMarketplaces / enabledPlugins). Keys root added by hand are kept.
"""
import json
import os
import sys

path, paas = sys.argv[1], sys.argv[2]
s = {}
if os.path.exists(path):
    try:
        s = json.load(open(path))
    except ValueError:
        sys.exit(f"managed settings: {path} is not valid JSON; fix or remove it, then run the installer again")
s["apiKeyHelper"] = f"{paas}/bin/paas-api-key"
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
deny = s.setdefault("permissions", {}).setdefault("deny", [])
# "//" is an absolute path in permission rules: the shared API key, users' secrets and brain settings live there
for rule in ("Read(//etc/paas/**)",):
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
