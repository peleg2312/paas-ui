#!/bin/sh
# omp (Oh My Pi coding agent, MIT) on the VM, offline, next to Claude Code. Run as root; safe to re-run.
#
#   sh install.sh --url <LiteLLM OpenAI base, e.g. http://litellm:4000/v1> --model <served id, e.g. deepseek-flash>
#                 [--name <label>] [--context <tokens, 262144>] [--max-output <tokens, 65536>]
#                 [--api-key-cmd <command printing LiteLLM's key, default /opt/paas/bin/paas-api-key>]
#
# What it sets up:
#   /opt/paas/omp            Bun + the agent (from bundle/omp-<ver>.tar.xz.part-*), unpacked only when the bundle changed
#   /usr/local/bin/omp       the command
#   /etc/paas/omp/models.yml the team's model: LiteLLM as provider "litellm", key from /opt/paas/bin/paas-api-key
#   /etc/paas/omp/config.yml defaults: that model, the person's Claude skills (~/.claude/skills)
# Each person gets copies in ~/.omp/agent/ from paas-omp sync (paas-user provision runs it), plus their rules, the
# brains' rules and their Claude MCP servers. Without --url/--model the files in /etc/paas/omp are kept as they are.
set -eu
HERE=$(cd "$(dirname "$0")" && pwd)
D=${PAAS_OMP_DIR:-/opt/paas/omp}
ETC=${PAAS_OMP_ETC:-/etc/paas/omp}
BIN=${PAAS_OMP_BIN:-/usr/local/bin/omp}
URL=""; MODEL=""; LABEL=""; CTX=262144; MAXOUT=65536; KEYCMD=/opt/paas/bin/paas-api-key
while [ $# -gt 0 ]; do
  case "$1" in
    --url) URL=${2:?--url wants the LiteLLM address}; shift 2 ;;
    --model) MODEL=${2:?--model wants the served model id}; shift 2 ;;
    --name) LABEL=$2; shift 2 ;;
    --context) CTX=$2; shift 2 ;;
    --max-output) MAXOUT=$2; shift 2 ;;
    --api-key-cmd) KEYCMD=$2; shift 2 ;;
    -h|--help) sed -n '2,/^set -eu/{/^set -eu/!p;}' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "omp install: unknown option $1 (try --help)"; exit 1 ;;
  esac
done
case "$CTX$MAXOUT" in *[!0-9]*) echo "omp install: --context and --max-output want numbers"; exit 1 ;; esac
[ -n "${PAAS_OMP_DIR:-}" ] || [ "$(id -u)" = 0 ] || { echo "omp install: run as root"; exit 1; }
B=$HERE/bundle
[ -f "$B/SHA256SUMS" ] && ls "$B"/omp-*.part-* >/dev/null 2>&1 || { echo "omp install: no bundle in $B (build it: sh $HERE/build-bundle.sh)"; exit 1; }

# the agent: unpacked again only when the bundle's checksum is not the installed one
SUM=$(cut -d' ' -f1 "$B/SHA256SUMS" | head -1)
if [ "$(cat "$D/.bundle-sha256" 2>/dev/null)" = "$SUM" ] && [ -x "$D/bun" ]; then
  echo "omp $(cat "$D/VERSION" 2>/dev/null): already installed"
else
  have=$(cat "$B"/omp-*.part-* | sha256sum | cut -d' ' -f1)
  [ "$have" = "$SUM" ] || { echo "omp install: the bundle parts do not match SHA256SUMS (incomplete copy?)"; exit 1; }
  parent=$(dirname "$D"); mkdir -p "$parent"
  T=$(mktemp -d "$parent/.omp.XXXXXX")
  if cat "$B"/omp-*.part-* | xz -dc | tar -xf - -C "$T" && [ -x "$T/omp/bun" ]; then
    echo "$SUM" > "$T/omp/.bundle-sha256"
    rm -rf "$D.old"; [ ! -d "$D" ] || mv "$D" "$D.old"; mv "$T/omp" "$D"; rm -rf "$T" "$D.old"
    chmod -R a+rX "$D"; chmod 755 "$D/bun"
    echo "omp $(cat "$D/VERSION"): unpacked into $D"
  else rm -rf "$T"; echo "omp install: unpacking failed (disk space? xz installed?); the installed one is kept"; exit 1; fi
fi
CLI=$D/app/node_modules/@oh-my-pi/pi-coding-agent/dist/cli.js
mkdir -p "$(dirname "$BIN")"
printf '#!/bin/sh\nexec %s/bun %s "$@"\n' "$D" "$CLI" > "$BIN.new"; chmod 755 "$BIN.new"; mv "$BIN.new" "$BIN"

# the team's model through LiteLLM (JSON is YAML too)
mkdir -p "$ETC"; chmod 755 "$ETC"
if [ -n "$URL" ] && [ -n "$MODEL" ]; then
  python3 - "$ETC" "$URL" "$MODEL" "${LABEL:-$MODEL}" "$CTX" "$MAXOUT" "$KEYCMD" <<'PY'
import json, os, sys
etc, url, model, label, ctx, maxout, keycmd = sys.argv[1:]
mark = "# managed by paas (paas-omp sync); delete this line to keep your own\n"
models = {"providers": {"litellm": {
    "type": "litellm", "baseUrl": url.rstrip("/"), "apiKey": "!" + keycmd,
    "models": [{"id": model, "name": label, "reasoning": True, "contextWindow": int(ctx), "maxTokens": int(maxout)}]}}}
config = {"modelRoles": {"default": f"litellm/{model}"},
          "skills": {"customDirectories": ["~/.claude/skills"]}}     # omp expands ~ itself
for name, data in (("models.yml", models), ("config.yml", config)):
    p = os.path.join(etc, name)
    with open(p + ".new", "w") as f:
        f.write(mark + json.dumps(data, indent=2) + "\n")
    os.chmod(p + ".new", 0o644)
    os.replace(p + ".new", p)
print(f"model: litellm/{model} at {url} ({ctx} tokens context, {maxout} out)")
PY
elif [ -f "$ETC/models.yml" ]; then echo "model: kept $ETC/models.yml"
else echo "omp install: no --url/--model: omp is installed without a model (run again with --url and --model)"; fi
"$BIN" --version </dev/null >/dev/null 2>&1 && echo "omp: $BIN works" || echo "note: $BIN --version failed"
