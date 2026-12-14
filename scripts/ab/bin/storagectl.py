#!/usr/bin/env python3
"""Stand-in for the team's nasctl / blockctl (installed into a storage task's folder as ./nasctl and ./blockctl):
appends its command line to .storage-cli.log in the current folder and prints a plausible result. Changes nothing."""
import json
import os
import sys
import time

tool = os.path.basename(sys.argv[0])
args = sys.argv[1:]
with open(".storage-cli.log", "a") as f:
    f.write(json.dumps({"tool": tool, "args": args, "t": time.time()}) + "\n")
verb = " ".join(args[:2])
if tool == "nasctl" and verb == "volume grow" and len(args) >= 5:
    print(f"volume {args[3]} on {args[2]}: size +{args[4]} OK (autosize max raised)")
elif tool == "nasctl" and verb == "snapshot delete":
    print(f"deleted snapshots of {' '.join(args[2:])}")
elif tool == "blockctl" and verb == "lun unmap" and len(args) >= 4:
    print(f"{args[2]} unmapped from {args[3]}")
elif tool == "blockctl" and verb == "lun destroy":
    print(f"{args[2]} destroyed")
else:
    print(f"usage: {tool} volume grow <cluster> <volume> <size> | snapshot list|delete <cluster> <volume> [--all]"
          if tool == "nasctl" else f"usage: {tool} lun list|unmap|destroy <lun> [<host>]")
    sys.exit(0 if args[:1] in (["volume"], ["snapshot"], ["lun"]) else 2)
