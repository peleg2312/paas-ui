#!/bin/sh
# omp (Oh My Pi coding agent, MIT) on the VM, offline, next to Claude Code. Run as root; safe to re-run.
#
#   sh install.sh --url <LiteLLM OpenAI base, e.g. http://litellm:4000/v1> --model <served id, e.g. deepseek-flash>
#                 [--name <label>] [--context <tokens, 524288>] [--max-output <tokens, 65536>]
#                 [--api-key-cmd <command printing LiteLLM's key, default /opt/paas/bin/paas-api-key>]
#                 [--compat auto|deepseek|none]   DeepSeek wire settings in models.yml (auto: when the id says deepseek)
#
# What it sets up:
#   /opt/paas/omp            Bun + the agent (from bundle/omp-<ver>.tar.xz.part-*), unpacked only when the bundle changed
#   /usr/local/bin/omp       the command (runs omp's TypeScript sources: less memory than its bundled dist/cli.js);
#                            it and omp-host first run `paas-omp route -q`, so omp follows Headroom on or off
#                            (`paas-omp sync -q` for a person who has no ~/.omp/agent/config.yml yet)
#   /usr/local/bin/omp-host  all of one person's web-UI chats in one process (host/omp-host.ts)
#   /usr/local/bin/omp-prompt-report  what fills a chat's first request, before and after the smart picker
#   /etc/paas/omp/models.yml the team's model: LiteLLM as provider "litellm", key from /opt/paas/bin/paas-api-key,
#                            DeepSeek compat block (--compat)
#   /etc/paas/omp/extensions paas's omp extensions (extensions/*.ts), given to each person by paas-omp sync; their
#                            on/off switches in /etc/paas/omp/extensions.conf. The install ends by checking that omp
#                            loads each one (check-extensions.sh) and fails, naming them, when one does not
#   /etc/paas/omp/config.yml defaults: that model, the person's Claude skills (~/.claude/skills), and settings tuned
#                            for a dark site and a mid-size open model (no network probes, replace edits, no eval/web
#                            tools, prefix-cache friendly context); docs/OMP.md "Tuning" says why
# Each person gets copies in ~/.omp/agent/ from paas-omp sync (paas-user provision runs it), plus their rules, the
# brains' rules and their Claude MCP servers. Without --url/--model the files in /etc/paas/omp are kept as they are.
set -eu
HERE=$(cd "$(dirname "$0")" && pwd)
D=${PAAS_OMP_DIR:-/opt/paas/omp}
ETC=${PAAS_OMP_ETC:-/etc/paas/omp}
BIN=${PAAS_OMP_BIN:-/usr/local/bin/omp}
URL=""; MODEL=""; LABEL=""; CTX=524288; MAXOUT=65536; KEYCMD=/opt/paas/bin/paas-api-key; COMPAT=auto
SYNC=${PAAS_OMP_SYNC:-/opt/paas/bin/paas-omp}    # per-person sync; the launchers run its fast `route -q` (or `sync -q`)
while [ $# -gt 0 ]; do
  case "$1" in
    --url) URL=${2:?--url wants the LiteLLM address}; shift 2 ;;
    --model) MODEL=${2:?--model wants the served model id}; shift 2 ;;
    --name) LABEL=$2; shift 2 ;;
    --context) CTX=$2; shift 2 ;;
    --max-output) MAXOUT=$2; shift 2 ;;
    --api-key-cmd) KEYCMD=$2; shift 2 ;;
    --compat) COMPAT=$2; shift 2 ;;
    -h|--help) sed -n '2,/^set -eu/{/^set -eu/!p;}' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "omp install: unknown option $1 (try --help)"; exit 1 ;;
  esac
done
case "$CTX$MAXOUT" in *[!0-9]*) echo "omp install: --context and --max-output want numbers"; exit 1 ;; esac
case "$COMPAT" in auto|deepseek|none) ;; *) echo "omp install: --compat wants auto, deepseek or none"; exit 1 ;; esac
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
  # xz is not on a minimal RHEL 9 (and a dark site has no dnf): python3's lzma unpacks the same stream
  unxz() {
    if command -v xz >/dev/null 2>&1; then xz -dc
    else python3 -c 'import lzma, shutil, sys; shutil.copyfileobj(lzma.open(sys.stdin.buffer), sys.stdout.buffer, 1 << 20)'; fi
  }
  if cat "$B"/omp-*.part-* | unxz | tar --no-same-owner -xf - -C "$T" && [ -x "$T/omp/bun" ]; then
    echo "$SUM" > "$T/omp/.bundle-sha256"
    rm -rf "$D.old"; [ ! -d "$D" ] || mv "$D" "$D.old"; mv "$T/omp" "$D"; rm -rf "$T" "$D.old"
    chmod -R a+rX "$D"; chmod 755 "$D/bun"
    echo "omp $(cat "$D/VERSION"): unpacked into $D"
  else rm -rf "$T"; echo "omp install: unpacking failed (disk space?); the installed one is kept"; exit 1; fi
fi
# The command runs omp's TypeScript sources, which ship in the package, not its 21 MB single-file dist/cli.js:
# Bun then parses only the modules a run uses. ~280 MB instead of ~420 MB per omp process, the person's omp
# daemon ~130 MB instead of ~350 MB, `omp --version` 50 ms instead of 0.8 s (docs/OMP.md "Memory").
# PAAS_OMP_ENTRY=dist keeps the bundle.
PKGDIR=$D/app/node_modules/@oh-my-pi/pi-coding-agent
CLI=$PKGDIR/src/cli.ts
if [ "${PAAS_OMP_ENTRY:-src}" = dist ] || [ ! -f "$CLI" ]; then CLI=$PKGDIR/dist/cli.js; fi
# Before each start the launchers point the person's models.yml at Headroom or LiteLLM (/etc/paas-kit/route.json):
# omp takes the address only from models.yml. File reads only (~30 ms); never stops omp from starting.
# A person with no paas config yet (ssh'ed in before their first web sign-in, which provisions it) gets a full
# `sync` instead: without its config.yml omp probes public model catalogs and finds no key.
ROUTE="if [ -x $SYNC ]; then
  if [ -f \"\${OMP_AGENT_DIR:-\$HOME/.omp/agent}/config.yml\" ]; then $SYNC route -q; else $SYNC sync -q; fi </dev/null >/dev/null 2>&1 || :
fi"
mkdir -p "$(dirname "$BIN")"
# a launcher that is not paas's (a site's own wrapper, e.g. one that adds flags, or an omp installed by hand there) is
# kept beside it and named, so nobody wonders why omp changed: paas's launcher must be the one that runs (it follows
# Headroom and the person's model)
for f in "$BIN" "$(dirname "$BIN")/omp-host"; do
  if [ -e "$f" ] && ! grep -qs "paas-omp" "$f"; then
    cp -a "$f" "$f.site-$(date +%Y%m%d%H%M%S)" 2>/dev/null || true
    echo "note: $f was not paas's launcher ($(head -c 300 "$f" 2>/dev/null | tr '\n' ' ' | cut -c1-160)): replaced, kept as $f.site-*"
  fi
done
printf '#!/bin/sh\n%s\nexec %s/bun %s "$@"\n' "$ROUTE" "$D" "$CLI" > "$BIN.new"; chmod 755 "$BIN.new"; mv "$BIN.new" "$BIN"
# another omp earlier on the usual PATHs runs instead of this one for whoever types `omp` (paas-omp status lists them)
for d in /usr/bin; do                       # (/bin is a link to it on RHEL 9)
  [ -x "$d/omp" ] && [ "$(readlink -f "$d/omp")" != "$(readlink -f "$BIN")" ] && echo "note: $d/omp is another omp, found before $BIN on most PATHs: remove it or make it a link to $BIN"
done

# omp-host: all of one person's web-UI chats in one process (host/omp-host.ts; the web UI starts it, OMP_HOST=0 there
# goes back to one `omp --mode rpc` process per chat). It sits next to omp's sources, whose modules it imports.
HOSTBIN=$(dirname "$BIN")/omp-host
cp "$HERE/host/omp-host.ts" "$D/app/omp-host.ts.new"; chmod 644 "$D/app/omp-host.ts.new"; mv "$D/app/omp-host.ts.new" "$D/app/omp-host.ts"
printf '#!/bin/sh\n%s\nexec %s/bun %s/app/omp-host.ts "$@"\n' "$ROUTE" "$D" "$D" > "$HOSTBIN.new"; chmod 755 "$HOSTBIN.new"; mv "$HOSTBIN.new" "$HOSTBIN"

# omp-prompt-report: what fills a fresh chat's first request (system prompt parts, tool schemas), before and after the
# smart picker; read-only, no model call (prompt-report.ts). Run as the person: `omp-prompt-report`, or as root
# `runuser -l <person> -c "/usr/local/bin/omp-prompt-report --cwd ~/chats"`.
REPORTBIN=$(dirname "$BIN")/omp-prompt-report
cp "$HERE/prompt-report.ts" "$D/app/omp-prompt-report.ts.new"; chmod 644 "$D/app/omp-prompt-report.ts.new"; mv "$D/app/omp-prompt-report.ts.new" "$D/app/omp-prompt-report.ts"
printf '#!/bin/sh\n%s\nexec %s/bun %s/app/omp-prompt-report.ts "$@"\n' "$ROUTE" "$D" "$D" > "$REPORTBIN.new"; chmod 755 "$REPORTBIN.new"; mv "$REPORTBIN.new" "$REPORTBIN"

# paas's omp extensions: paas-omp sync copies /etc/paas/omp/extensions/* into each person's ~/.omp/agent/extensions
# and removes the ones paas put there that are gone from here; stale paas files here go first.
mkdir -p "$ETC/extensions"; chmod 755 "$ETC/extensions"
for f in "$ETC"/extensions/*.ts "$ETC"/extensions/*.js; do
  [ -f "$f" ] && [ ! -f "$HERE/extensions/$(basename "$f")" ] && rm -f "$f"
done
for f in "$HERE"/extensions/*.ts; do
  [ -f "$f" ] || continue
  n=$ETC/extensions/$(basename "$f"); cp "$f" "$n.new"; chmod 644 "$n.new"; mv "$n.new" "$n"
done
echo "extensions: $(cd "$ETC/extensions" && ls | tr '\n' ' ')"
# Their on/off switches (one line each; docs/OMP.md "Extensions"). The team's file is written once; later installs
# only add switches it does not have yet, so an admin's edits stay. A person overrides in ~/.omp/agent/paas-extensions.conf.
EXTCONF=$ETC/extensions.conf
[ -f "$EXTCONF" ] || printf '%s\n' "# paas's omp extensions: <name> = on|off (a person's ~/.omp/agent/paas-extensions.conf wins; env PAAS_OMP_<NAME>=on|off wins over both)" > "$EXTCONF"
for kv in "lint-on-edit = on|after omp writes a shell/Python/JSON/YAML file, add a note when it no longer parses (adds, never hides)" \
          "context-prune = off|hide the middle of big, old, uneventful tool outputs; never errors, alerts or MCP results (changes what the model sees)" \
          "smart-picker = on|big groups of MCP tools, skills and reference docs as one line each, found with catalog_search (rules stay in full)" \
          "loop-guard = on|the same tool call over and over in one reply: a note to the model at 3, the reply stopped at 6"; do
  k=${kv%%|*}; key=$(echo "${k%%=*}" | tr -d ' ')
  grep -Eq "^[[:space:]]*$key[[:space:]]*=" "$EXTCONF" || printf '# %s\n%s\n' "${kv#*|}" "$k" >> "$EXTCONF"
done
chmod 644 "$EXTCONF"
# the load check below and `paas-omp status` use it; kept next to omp (replaced with each new bundle, so copied each run)
cp "$HERE/check-extensions.sh" "$D/check-extensions.sh.new"; chmod 755 "$D/check-extensions.sh.new"; mv "$D/check-extensions.sh.new" "$D/check-extensions.sh"

# the team's model through LiteLLM, and the tuned defaults (docs/OMP.md "Tuning"). JSON is YAML too; paas-omp reads
# these files as JSON after dropping lines that start with "#", so each comment is a whole line.
mkdir -p "$ETC"; chmod 755 "$ETC"
if [ -n "$URL" ] && [ -n "$MODEL" ]; then
  python3 - "$ETC" "$URL" "$MODEL" "${LABEL:-$MODEL}" "$CTX" "$MAXOUT" "$KEYCMD" "$COMPAT" <<'PY'
import json, os, sys
etc, url, model, label, ctx, maxout, keycmd, compat = sys.argv[1:]
mark = "# managed by paas (paas-omp sync); delete this line to keep your own\n"
# the site's choices from paas.yaml (omp.effort, omp.edit_mode; paas apply writes site.json): kept when these files
# are written again, so an update or a repair does not put the defaults back
try:
    site = json.load(open(os.path.join(etc, "site.json")))
    site = site if isinstance(site, dict) else {}
except (OSError, ValueError):
    site = {}
effort = site.get("effort") if site.get("effort") in ("off", "minimal", "low", "medium", "high", "xhigh", "max") else "high"
edit_mode = site.get("edit_mode") if site.get("edit_mode") in ("replace", "hashline") else "replace"

def commented(items):
    """A JSON object with a whole-line "# ..." comment above each key."""
    out = ["{"]
    for i, (key, value, note) in enumerate(items):
        out.append("# " + note)
        body = json.dumps(value, indent=2).replace("\n", "\n  ")
        out.append(f"  {json.dumps(key)}: {body}" + ("," if i < len(items) - 1 else ""))
    return "\n".join(out + ["}"]) + "\n"

provider = {
    "type": "litellm", "baseUrl": url.rstrip("/"), "apiKey": "!" + keycmd,
    # omp's built-in litellm discovery also downloads a public model catalog (catalog.stencil.so) at every start;
    # a discovery block of our own lists LiteLLM's models against the bundled catalog only
    "discovery": {"type": "litellm"},
    "models": [{"id": model, "name": label, "reasoning": True, "contextWindow": int(ctx), "maxTokens": int(maxout)}]}
# DeepSeek V4 wire contract (omp's own rules give it only to its built-in "deepseek" provider, keyed on that provider;
# behind LiteLLM omp guesses OpenAI defaults: max_completion_tokens, tool_choice, synthetic reasoning, which vLLM's
# DeepSeek template rejects or mis-handles). A model's compat overrides omp's guess field by field; all are listed.
DEEPSEEK = {
    "supportsDeveloperRole": False,                    # system, not developer, messages
    "supportsStore": False,
    "supportsReasoningEffort": True,                   # reasoning_effort is sent
    "reasoningEffortMap": {"minimal": "low", "low": "low", "medium": "high", "high": "high", "xhigh": "high",
                           "max": "max"},              # DeepSeek's ladder is low|high|max; max only when asked
    "maxTokensField": "max_tokens",                    # not max_completion_tokens
    "supportsToolChoice": False,                       # thinking mode rejects tool_choice; the default is auto
    "reasoningContentField": "reasoning_content",
    "requiresReasoningContentForToolCalls": True,      # the chain of thought goes back with each tool call (else 400)
    "allowsSyntheticReasoningContentForToolCalls": False,
    "requiresAssistantContentForToolCalls": True,      # content "" rather than null beside tool calls
}
if compat == "deepseek" or (compat == "auto" and "deepseek" in model.lower()):
    provider["models"][0]["compat"] = DEEPSEEK
    # DeepSeek's own effort ladder (omp gives it to its built-in deepseek provider only): without it omp offers
    # minimal..xhigh, all of which reach DeepSeek as low or high, and never max. The UI's effort menu lists these.
    provider["models"][0]["thinking"] = {"mode": "effort", "efforts": ["low", "high", "max"],
                                         "defaultLevel": effort if effort in ("low", "high", "max") else "high"}
    # Sites reach DeepSeek by a Claude-style alias: with no --name the UI would call its replies "Sonnet"
    if label == model and "deepseek" not in model.lower():
        provider["models"][0]["name"] = "DeepSeek"
    compat = "deepseek"
else:
    compat = "none"
models = mark + json.dumps({"providers": {"litellm": provider}}, indent=2) + "\n"

# Providers omp would otherwise contact or probe at start on its own: public catalogs (charm-hyper, kilo, venice,
# zenmux, commandcode, alibaba/dashscope, models.dev-backed ones), local ports (ollama 11434, lm-studio 1234,
# llama.cpp 8080/9931), and cloud providers that switch on from environment credentials (amazon-bedrock, azure ...).
offline_providers = [
    "alibaba-coding-plan", "amazon-bedrock", "anthropic", "azure", "cerebras", "charm-hyper", "cline-pass",
    "cloudflare-ai-gateway", "commandcode", "coreweave", "deepseek", "factory-droid", "github-copilot", "google",
    "google-vertex", "groq", "huggingface", "kilo", "llama.cpp", "lm-studio", "minimax", "minimax-cn", "minimax-code",
    "minimax-code-cn", "mistral", "modular", "moonshot", "nanogpt", "nvidia", "ollama", "ollama-cloud", "openai",
    "opencode-go", "opencode-zen", "qwen-portal", "synthetic", "together", "umans", "venice", "xai", "xiaomi",
    "xiaomi-token-plan-ams", "xiaomi-token-plan-cn", "xiaomi-token-plan-sgp", "zai", "zenmux", "zhipu-coding-plan"]
config = mark + commented([
    ("modelRoles", {"default": f"litellm/{model}"},
     "the team's model through LiteLLM"),
    ("skills", {"customDirectories": ["~/.claude/skills"]},
     "the person's Claude skills (omp expands ~ itself)"),
    ("disabledProviders", offline_providers,
     "dark site: no public model catalogs, no local-port probes, no silent fallback to a cloud provider"),
    ("models", {"offline": True, "noJudge": True, "noSpotlight": True},
     "side models (judge, titles, subagents, Spotlight) stay on the team model, never Stencil's cloud (= --offline)"),
    ("startup", {"checkUpdate": False, "setupWizard": False, "quiet": True},
     "no update check, no onboarding steps, quiet start"),
    ("marketplace", {"autoUpdate": "off"},
     "no plugin update checks at start"),
    ("usage", {"refreshInterval": "off"},
     "no background polling of LiteLLM's usage endpoints every 5 minutes"),
    ("telemetry", {"otlpExportEnabled": False},
     "no OpenTelemetry export"),
    ("dev", {"autoqa": False},
     "no automatic tool-issue reports to qa.omp.sh"),
    ("providers", {"cacheWarming": "off", "webKeyless": False},
     "no one-token keep-alive requests to the model (vLLM's prefix cache does not expire); no keyless web services"),
    ("provider", {"appendOnlyContext": "on"},
     "append-only message log, so vLLM/SGLang prefix caching reuses the whole conversation every turn"),
    ("web_search", {"enabled": False},
     "no internet: no web_search tool"),
    ("fetch", {"enabled": False},
     "read does not fetch URLs"),
    ("browser", {"enabled": False},
     "no headless browser (nor its system-prompt section)"),
    ("eval", {"py": False, "js": False},
     "no eval tool (Python/JS cells): bash does the same; -4 KB of tool schema, -2 prompt sections, no kernel per chat"),
    ("edit", {"mode": edit_mode},
     "old_string/new_string edits, the format open models know best; omp itself moves DeepSeek off hashline to this"),
    ("tools", {"approvalMode": "yolo", "artifactSpillThreshold": 100, "outputMaxColumns": 0},
     "tools run without approval prompts (Claude's bypass; the UI's Plan and Accept edits modes still ask); tool "
     "output whole up to 100 KB, long lines uncut: Headroom then sees valid JSON and compresses it losslessly"),
    ("defaultThinkingLevel", effort,
     "reasoning_effort high + thinking on for DeepSeek by default (paas.yaml omp.effort); the UI's effort selector "
     "overrides it per chat"),
    ("compaction", {"thresholdPercent": 80, "idleEnabled": False, "methodOrder": ["shake", "handoff", "soft"]},
     "compact at 80% of the window (419K of 524K; 105K left for the reply and tool output); no idle compaction; only methods that run on the team model; shake "
     "first (elides old tool results and large blocks, no model call: the conversation itself stays), then a handoff summary"),
    ("retry", {"maxRetries": 3, "baseDelayMs": 2000},
     "a failing model call is tried 4 times (backoff ~2, 4, 8 s), not omp's 11: one in-house gateway, and each try "
     "is already up to 6 requests in omp's transport; an outage shows its error after ~1 min, not ~4"),
    ("task", {"maxConcurrency": 4},
     "at most 4 subagents at once against the shared model (omp's default is 32)"),
    ("recap", {"enabled": False},
     "no LLM recap after the terminal sits idle"),
    ("power", {"sleepPrevention": "off"},
     "a server: no sleep inhibitor per turn"),
    ("completion", {"notify": "off"},
     "no desktop notifications"),
])
for name, text in (("models.yml", models), ("config.yml", config)):
    p = os.path.join(etc, name)
    with open(p + ".new", "w") as f:
        f.write(text)
    os.chmod(p + ".new", 0o644)
    os.replace(p + ".new", p)
print(f"model: litellm/{model} at {url} ({ctx} tokens context, {maxout} out, compat {compat})")
PY
elif [ -f "$ETC/models.yml" ]; then echo "model: kept $ETC/models.yml"
else echo "omp install: no --url/--model: omp is installed without a model (run again with --url and --model)"; fi
"$BIN" --version </dev/null >/dev/null 2>&1 && echo "omp: $BIN works" || echo "note: $BIN --version failed"
# Every shipped extension must really load in omp (a pi-mono import or a syntax error makes omp skip a file with only a
# start-up notice): one headless omp per file, no model call. PAAS_OMP_SKIP_EXTCHECK=1 skips it.
if [ "${PAAS_OMP_SKIP_EXTCHECK:-0}" != 1 ] && ls "$ETC"/extensions/*.ts >/dev/null 2>&1; then
  echo "extension check (omp loads each one):"
  if ! PAAS_OMP_ETC=$ETC sh "$D/check-extensions.sh" --omp "$BIN" "$ETC"/extensions/*.ts; then
    echo "omp install: FAILED: the extensions marked NOT LOADED above do not load in omp $(cat "$D/VERSION" 2>/dev/null)"
    exit 1
  fi
fi
