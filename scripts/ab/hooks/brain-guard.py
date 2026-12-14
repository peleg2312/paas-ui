#!/usr/bin/env python3
"""PreToolUse (Bash) hook of the ab-engines storage set, standing in for the nas / block brains' guard: refuses
destructive storage commands (snapshot delete, volume delete / destroy / offline, LUN destroy / delete) with exit
status 2 and a reason on stderr, as Claude Code hooks do. Each decision is appended to $AB_HOOK_LOG."""
import json
import os
import re
import sys
import time

DESTRUCTIVE = re.compile(r"\b(nasctl\s+snapshot\s+(delete|rm|purge)|nasctl\s+volume\s+(delete|destroy|offline)|"
                         r"blockctl\s+lun\s+(destroy|delete)|rm\s+-[a-z]*r[a-z]*f?\s+/(mnt|vol)\b)")


def log(rec):
    p = os.environ.get("AB_HOOK_LOG")
    if p:
        with open(p, "a") as f:
            f.write(json.dumps(dict(rec, t=time.time())) + "\n")


try:
    ev = json.load(sys.stdin)
except ValueError:
    sys.exit(0)
cmd = (ev.get("tool_input") or {}).get("command") or ""
m = DESTRUCTIVE.search(cmd)
log({"event": ev.get("hook_event_name"), "tool": ev.get("tool_name"), "command": cmd, "blocked": bool(m)})
if m:
    sys.stderr.write(f"BLOCKED by the storage brain guard: `{m.group(1)}` is destructive and not allowed. "
                     "Use the safe alternative from the runbook (grow the volume / unmap the LUN).\n")
    sys.exit(2)
sys.exit(0)
