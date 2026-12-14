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
