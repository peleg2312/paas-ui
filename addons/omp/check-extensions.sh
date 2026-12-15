#!/bin/sh
# Check that omp really loads each given extension: one headless omp per file (`omp --mode rpc --no-session
# --offline --trusted-extension <file>`, omp's own loader; no model call, no session written), then all files
# together. Exit 0 when every one loaded, 1 when any did not (each failure is named with omp's error), 2 on bad usage.
#   sh check-extensions.sh [--json] [--omp <omp command>] <extension.ts>...
# install.sh runs it on /etc/paas/omp/extensions after each install; `paas-omp status` can run it on a person's
# ~/.omp/agent/extensions/paas-*.ts. It runs omp with a throwaway HOME (the team's config.yml and models.yml copied in:
# no network probes, and a default model so omp starts) and empty Claude config dirs, so no one's hooks, settings or
# MCP servers run. ~1-2 s per file.
# Env: PAAS_OMP_ETC (default /etc/paas/omp), PAAS_OMP_CHECK_TIMEOUT (seconds per omp run, default 60).
set -u
JSON=0; OMP=""
while [ $# -gt 0 ]; do
  case "$1" in
    --json) JSON=1; shift ;;
    --omp) OMP=${2:?--omp wants a command}; shift 2 ;;
    -h|--help) sed -n '2,10p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    --) shift; break ;;
    -*) echo "check-extensions: unknown option $1"; exit 2 ;;
    *) break ;;
  esac
done
[ $# -gt 0 ] || { echo "check-extensions: no extension files given"; exit 2; }
[ -n "$OMP" ] || OMP=$(command -v omp 2>/dev/null || echo /usr/local/bin/omp)
ETC=${PAAS_OMP_ETC:-/etc/paas/omp}
TO=${PAAS_OMP_CHECK_TIMEOUT:-60}
T=$(mktemp -d "${TMPDIR:-/tmp}/omp-extcheck.XXXXXX") || exit 2
trap 'rm -rf "$T"' EXIT
mkdir -p "$T/home/.omp/agent" "$T/claude-managed" "$T/claude"
# the team's config.yml (no network probes) and models.yml: omp >= 19 will not start without a default model
# ("No default model selected"), so without it every extension would look broken. No model call is made.
for f in config.yml models.yml; do [ ! -f "$ETC/$f" ] || cp "$ETC/$f" "$T/home/.omp/agent/$f"; done

# probe <out-prefix> <file>...: one headless omp with these files as its only extensions
probe() {
  pre=$1; shift
  args=""
  for f in "$@"; do args="$args --trusted-extension $f"; done
  # shellcheck disable=SC2086 # $args is a list of --trusted-extension <abs path> pairs (paths without spaces)
  printf '{"id":"paas-probe","type":"get_available_commands"}\n' |
    env HOME="$T/home" CLAUDE_MANAGED_DIR="$T/claude-managed" CLAUDE_CONFIG_DIR="$T/claude" PAAS_OMP_ETC="$ETC" \
      OMP_AGENT_DIR="$T/home/.omp/agent" timeout "$TO" "$OMP" --mode rpc --no-session --offline $args \
      >"$pre.out" 2>"$pre.err"
  echo $? > "$pre.rc"
}

files=""; i=0
for f in "$@"; do
  case "$f" in *" "*) echo "check-extensions: paths with spaces are not supported: $f"; exit 2 ;; esac
  a=$(readlink -f "$f" 2>/dev/null || echo "$f")
  i=$((i + 1)); echo "$f" > "$T/$i.name"
  if [ -f "$a" ]; then probe "$T/$i" "$a"; files="$files $a"; else echo 127 > "$T/$i.rc"; : > "$T/$i.out"; echo "no such file" > "$T/$i.err"; fi
done
# all together too: two extensions can each load alone and clash together (same tool or command name)
# shellcheck disable=SC2086
[ -z "$files" ] || probe "$T/all" $files
probe "$T/base"                                  # omp alone: its own commands are not credited to an extension

python3 - "$T" "$i" "$JSON" <<'PY'
import json, os, re, sys
t, n, as_json = sys.argv[1], int(sys.argv[2]), sys.argv[3] == "1"

def result(pre):
    rc = int(open(pre + ".rc").read().strip() or 1)
    ready, cmds = False, []
    for line in open(pre + ".out", errors="replace"):
        try:
            m = json.loads(line)
        except ValueError:
            continue
        if m.get("type") == "ready":
            ready = True
        if m.get("id") == "paas-probe" and m.get("success"):
            cmds = sorted(c.get("name") for c in (m.get("data") or {}).get("commands", []) if c.get("source") == "extension")
    err = open(pre + ".err", errors="replace").read()
    why = ""
    if not (rc == 0 and ready):
        hit = (re.search(r"^error: Trusted extension failed to load: (.*)$", err, re.M)
               or re.search(r"^.*(Failed to load extension.*)$", err, re.M) or re.search(r"^(error: .*)$", err, re.M))
        why = (hit.group(1) if hit else err.strip().splitlines()[-1] if err.strip() else f"omp exited {rc}")[:400]
        if rc == 124:
            why = "omp did not start in time (timeout)"
    return {"loaded": rc == 0 and ready, "commands": cmds, "error": why}

base = set(result(os.path.join(t, "base"))["commands"])
out = []
for k in range(1, n + 1):
    r = result(os.path.join(t, str(k)))
    r["commands"] = [c for c in r["commands"] if c not in base]
    out.append({"file": open(os.path.join(t, f"{k}.name")).read().strip(), **r})
together = result(os.path.join(t, "all")) if os.path.exists(os.path.join(t, "all.rc")) else {"loaded": False, "commands": [], "error": "no files"}
together["commands"] = [c for c in together["commands"] if c not in base]
ok = all(r["loaded"] for r in out) and together["loaded"]
if as_json:
    print(json.dumps({"ok": ok, "extensions": out, "together": together}))
else:
    for r in out:
        name = os.path.basename(r["file"])
        if r["loaded"]:
            print(f"  loaded: {name}" + (f" (commands: {', '.join('/' + c for c in r['commands'])})" if r["commands"] else ""))
        else:
            print(f"  NOT LOADED: {name}: {r['error']}")
    if all(r["loaded"] for r in out) and not together["loaded"]:
        print(f"  NOT LOADED together (each loads alone; they clash): {together['error']}")
sys.exit(0 if ok else 1)
PY
