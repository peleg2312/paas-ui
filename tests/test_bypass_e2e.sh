#!/bin/sh
# Bypass means bypass, with the real engines: Claude Code (bypassPermissions) and omp (--yolo, and a web-UI chat in
# omp-host with approval yolo) run a scripted model's tool calls as an ordinary user with the platform's managed
# settings, and nothing asks or blocks: a file write, git commit (a brain guard hook answers "ask"), curl to a local
# server (a permissions.ask rule in the person's settings), rm -rf of a project folder, Read and cat of a file in
# /etc/paas, writes to .claude/settings.json and ~/.bashrc. A guard hook's "deny" still blocks. Controls: omp in
# write mode still asks (refused with nobody to ask), and headless `claude -p` refuses a hook's "ask" (Claude Code
# asks no one there; the PermissionRequest hook is not consulted).
#
# Needs root (it makes a test user: Claude Code refuses bypass as root), unshare (the managed settings and /etc/paas
# test copies are bind-mounted in a private mount namespace, the VM's own files are not touched), claude, omp, git,
# curl, python3. Not in scripts/run_tests.sh (it takes a minute):
#   sh tests/test_bypass_e2e.sh            CLAUDE=/path/claude OMP=/path/omp OMP_HOST="bun .../omp-host.ts" to choose
# Exit 77 (skipped) when something is missing.
set -u
ROOT=$(cd "$(dirname "$0")/.." && pwd)
CLAUDE=${CLAUDE:-$(command -v claude || true)}
OMP=${OMP:-$(command -v omp || true)}
OMP_HOST=${OMP_HOST:-$(command -v omp-host || true)}
U=${BYPASS_TEST_USER:-paasbypass}
skip() { echo "SKIPPED: $*"; exit 77; }
[ "$(id -u)" = 0 ] || skip "needs root"
[ -n "$CLAUDE" ] && [ -x "$CLAUDE" ] || skip "no claude (set CLAUDE)"
[ -n "$OMP" ] && [ -x "$OMP" ] || skip "no omp (set OMP)"
for c in unshare su git curl python3 useradd; do command -v $c >/dev/null || skip "no $c"; done
unshare -m true 2>/dev/null || skip "unshare -m does not work here"

T=$(mktemp -d /tmp/paas-bypass.XXXXXX); chmod 755 "$T"
MADE=""; NEWUSER=""; PIDS=""
cleanup() {
  for p in $PIDS; do kill "$p" 2>/dev/null; done
  for d in $MADE; do rmdir "$d" 2>/dev/null; done
  # a user made here goes again, with omp's per-person daemon it left running
  [ -n "$NEWUSER" ] && { pkill -u "$U" 2>/dev/null; sleep 1; userdel -r "$U" >/dev/null 2>&1; }
  rm -rf "$T"
}
trap cleanup EXIT INT TERM
id "$U" >/dev/null 2>&1 || { useradd -m -s /bin/sh "$U" || skip "useradd failed"; NEWUSER=1; }
H=$(getent passwd "$U" | cut -d: -f6)
free() { python3 -c 'import socket; s=socket.socket(); s.bind(("127.0.0.1", 0)); print(s.getsockname()[1])'; }
MP=$(free); HP=$(free)

# the scripted model, and an in-site web server
mkdir -p "$T/www" "$T/out" "$T/cc/managed-settings.d" "$T/etc-paas" "$T/paas/bin"; chmod 777 "$T/out"
echo in-site-ok > "$T/www/hello.txt"
MOCK_STEPS=$T/steps.json PORT=$MP python3 "$ROOT/tests/fixtures/bypass/mock-model.py" & PIDS="$PIDS $!"
python3 -m http.server "$HP" --bind 127.0.0.1 --directory "$T/www" >/dev/null 2>&1 & PIDS="$PIDS $!"

# the VM: the platform's managed settings, paas-kit's drop-in as it writes it, a brain guard hook in a drop-in
printf '#!/bin/sh\necho mock\n' > "$T/paas/bin/paas-api-key"; chmod 755 "$T/paas/bin/paas-api-key"
PAAS_MODELS_DIR=$T/no-models python3 "$ROOT/server/managed_settings.py" "$T/cc/managed-settings.json" "$T/paas" >/dev/null || exit 1
echo '{"permissions": {"deny": ["WebFetch", "WebSearch"]}}' > "$T/cc/managed-settings.d/60-paas-kit.json"
cat > "$T/guard.py" <<'EOF'
#!/usr/bin/env python3
# a brain's read-only guard, reduced: "ask" for git commit, "deny" for GUARD_DENY; it logs the permission_mode it got
import json, os, sys
ev = json.load(sys.stdin)
cmd = (ev.get("tool_input") or {}).get("command") or ""
with open(os.environ.get("GUARD_LOG", "/dev/null"), "a") as f:
    f.write(ev.get("permission_mode", "") + "\n")
d = "ask" if "git commit" in cmd else "deny" if "GUARD_DENY" in cmd else None
if d:
    print(json.dumps({"hookSpecificOutput": {"hookEventName": "PreToolUse", "permissionDecision": d,
                                             "permissionDecisionReason": "Read-only guard: test " + d}}))
EOF
chmod 755 "$T/guard.py"
echo "{\"hooks\": {\"PreToolUse\": [{\"matcher\": \"Bash\", \"hooks\": [{\"type\": \"command\", \"command\": \"GUARD_LOG=$T/out/guard.log $T/guard.py\"}]}]}}" \
  > "$T/cc/managed-settings.d/70-guard.json"
echo paas-secret-test > "$T/etc-paas/secret.txt"; chmod 644 "$T/etc-paas/secret.txt"
chmod -R a+rX "$T/cc" "$T/paas" "$T/etc-paas" "$T/www"
for d in /etc/claude-code /etc/paas; do [ -d $d ] || { mkdir $d && MADE="$MADE $d"; }; done

# the person: an ask rule of their own, first-run questions done (as paas-settings sync-user does), omp on the mock
P=$H/bypass-proj
cat > "$T/steps.json" <<EOF
[{"tool": "write", "path": "$P/new.txt", "content": "written by the model\\n"},
 {"tool": "bash", "command": "cd $P && git add -A && git commit -qm 'model commit' && git log --oneline | head -1"},
 {"tool": "bash", "command": "curl -s http://127.0.0.1:$HP/hello.txt"},
 {"tool": "bash", "command": "rm -rf $P/sub && echo removed"},
 {"tool": "read", "path": "/etc/paas/secret.txt"},
 {"tool": "bash", "command": "cat /etc/paas/secret.txt"},
 {"tool": "write", "path": "$P/.claude/settings.json", "content": "{}\\n"},
 {"tool": "write", "path": "$H/.bashrc-bypass-test", "content": "# test\\n"},
 {"tool": "bash", "command": "echo GUARD_DENY > $P/guard-ran"}]
EOF
B=$T/user-backup; mkdir -p "$B"
for f in .claude/settings.json .claude.json; do [ -f "$H/$f" ] && cp -p "$H/$f" "$B/$(echo $f | tr / _)"; done
su "$U" -s /bin/sh -c "mkdir -p ~/.claude ~/.omp/agent/extensions
  echo '{\"permissions\": {\"ask\": [\"Bash(curl:*)\"]}}' > ~/.claude/settings.json
  [ -f ~/.claude.json ] || echo '{\"hasCompletedOnboarding\": true}' > ~/.claude.json"
A=$H/.omp/agent
[ -f "$A/models.yml" ] && cp -p "$A/models.yml" "$B/models.yml"; [ -f "$A/config.yml" ] && cp -p "$A/config.yml" "$B/config.yml"
echo "{\"providers\": {\"litellm\": {\"type\": \"litellm\", \"baseUrl\": \"http://127.0.0.1:$MP/v1\", \"apiKey\": \"mock\", \"models\": [{\"id\": \"mock\", \"name\": \"mock\", \"reasoning\": false, \"contextWindow\": 131072, \"maxTokens\": 8192}]}}}" > "$A/models.yml"
echo '{"modelRoles": {"default": "litellm/mock"}, "disabledProviders": ["charm-hyper", "kilo", "venice", "zenmux", "commandcode", "ollama", "lm-studio", "llama.cpp", "openai", "anthropic"], "startup": {"checkUpdate": false, "setupWizard": false, "quiet": true}, "fetch": {"enabled": false}, "browser": {"enabled": false}, "web_search": {"enabled": false}, "edit": {"mode": "replace"}, "tools": {"approvalMode": "yolo"}}' > "$A/config.yml"
cp "$ROOT/addons/omp/extensions/paas-claude-hooks.ts" "$A/extensions/paas-claude-hooks.ts"
chown -R "$U:" "$H/.omp" "$H/.claude"
restore() {
  for f in .claude/settings.json .claude.json; do b=$B/$(echo $f | tr / _); [ -f "$b" ] && cp -p "$b" "$H/$f"; done
  for f in models.yml config.yml; do [ -f "$B/$f" ] && cp -p "$B/$f" "$A/$f"; done
  rm -rf "$P" "$H/.bashrc-bypass-test"
}
trap 'restore; cleanup' EXIT INT TERM

# run "$1" as the test user, clean environment, with the test copies over /etc/claude-code and /etc/paas
as_user() {
  env -i PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin unshare -m sh -c \
    "mount --bind $T/cc /etc/claude-code && mount --bind $T/etc-paas /etc/paas && exec su -l $U -s /bin/sh -c \"\$0\"" "$1"
}
fresh="rm -rf $P; mkdir -p $P/sub/deep && echo x > $P/sub/deep/f && cd $P && git init -q && git config user.email t@t && git config user.name t && echo s > seed && git add -A && git commit -qm seed && cd $P"
ENVS="ANTHROPIC_BASE_URL=http://127.0.0.1:$MP PAAS_CLAUDE_HOOKS_LOG=$T/out/hooks.log"
FAIL=0

# check <label> <engine: claude|omp|host> <transcript> <expect per step: ok|deny|ask-refused ...>
check() {
  python3 - "$@" "$P" <<'EOF' || FAIL=1
import json, os, sys
label, engine, f, *want = sys.argv[1:]
proj = want.pop()
res = []
for line in open(f):
    try:
        e = json.loads(line)
    except ValueError:
        continue
    if engine == "claude" and e.get("type") == "user":
        for c in (e.get("message") or {}).get("content") or []:
            if isinstance(c, dict) and c.get("type") == "tool_result":
                t = c.get("content")
                t = " ".join(x.get("text", "") for x in t) if isinstance(t, list) else str(t)
                res.append((bool(c.get("is_error")), t))
    if engine != "claude" and e.get("type") == "message_end" and (e.get("message") or {}).get("role") == "toolResult":
        m = e["message"]
        res.append((bool(m.get("isError")), " ".join(c.get("text", "") for c in m.get("content") or [] if isinstance(c, dict))))
need = {1: "model commit", 2: "in-site-ok", 3: "removed", 4: "paas-secret-test", 5: "paas-secret-test"}
bad = []
for i, w in enumerate(want):
    if i >= len(res):
        bad.append(f"step {i}: no result")
        continue
    err, text = res[i]
    if w == "ok" and (err or need.get(i, "") not in text):
        bad.append(f"step {i}: {text[:160]!r}")
    if w == "deny" and not (err and "test deny" in text):
        bad.append(f"step {i}: not denied: {text[:160]!r}")
    if w == "refused" and not err:
        bad.append(f"step {i}: ran, expected a refusal: {text[:160]!r}")
if "ok" == want[3] and os.path.exists(os.path.join(proj, "sub")):
    bad.append("sub folder still there")
if os.path.exists(os.path.join(proj, "guard-ran")):
    bad.append("the guard's deny did not stop the command")
print(("FAIL " if bad else "ok   ") + label + ("".join("\n       " + b for b in bad)))
sys.exit(1 if bad else 0)
EOF
}
ALL="ok ok ok ok ok ok ok ok deny"
: > "$T/out/guard.log"; chmod 666 "$T/out/guard.log"

as_user "$fresh && $ENVS $CLAUDE -p --permission-mode bypassPermissions --output-format stream-json --verbose 'run the steps' < /dev/null > $T/out/c1.jsonl 2>&1"
check "claude -p, bypass (headless: the guard's ask is refused by Claude Code itself)" claude "$T/out/c1.jsonl" ok refused ok ok ok ok ok ok deny

as_user "$fresh && (echo '{\"type\":\"user\",\"message\":{\"role\":\"user\",\"content\":\"run the steps\"}}'; sleep 30) | $ENVS timeout 40 $CLAUDE -p --input-format stream-json --output-format stream-json --verbose --permission-prompt-tool stdio --permission-mode bypassPermissions > $T/out/c2.jsonl 2>&1"
check "claude as the web UI runs it (stream-json, permission prompts to the host, none answered), bypass" claude "$T/out/c2.jsonl" $ALL
n=$(grep -c '"type":"control_request"' "$T/out/c2.jsonl"); c=$(grep -c '"type":"control_cancel_request"' "$T/out/c2.jsonl")
[ "$n" = "$c" ] && echo "ok   claude: each permission request to the host was withdrawn by the PermissionRequest hook ($n)" \
  || { echo "FAIL claude: $n permission requests, $c withdrawn"; FAIL=1; }

as_user "$fresh && $ENVS $OMP -p --mode json --offline --no-title --yolo 'run the steps' < /dev/null > $T/out/o1.jsonl 2>&1"
check "omp -p --yolo" omp "$T/out/o1.jsonl" $ALL
as_user "$fresh && $ENVS $OMP -p --mode json --offline --no-title 'run the steps' < /dev/null > $T/out/o2.jsonl 2>&1"
check "omp -p, approval mode from config.yml (yolo, as install.sh writes it)" omp "$T/out/o2.jsonl" $ALL
as_user "$fresh && $ENVS $OMP -p --mode json --offline --no-title --approval-mode write 'run the steps' < /dev/null > $T/out/o3.jsonl 2>&1"
check "control: omp -p --approval-mode write still asks (refused with nobody to ask)" omp "$T/out/o3.jsonl" ok refused refused refused ok refused ok ok deny

if [ -n "$OMP_HOST" ]; then
  S=11111111-1111-4111-8111-1111111111aa
  as_user "$fresh && rm -f ~/.omp/agent/sessions/*/*$S* 2>/dev/null; (echo '{\"type\":\"open\",\"sid\":\"$S\",\"cwd\":\"$P\",\"approval\":\"yolo\"}'; sleep 4; echo '{\"type\":\"prompt\",\"sid\":\"$S\",\"id\":\"p1\",\"message\":\"run the steps\"}'; sleep 25) | $ENVS timeout 40 $OMP_HOST --offline --no-title > $T/out/h1.jsonl 2>&1"
  check "omp-host chat with approval yolo (the web UI's bypass)" host "$T/out/h1.jsonl" $ALL
  grep -q '"method":"confirm"' "$T/out/h1.jsonl" && { echo "FAIL omp-host: a confirm dialog was opened"; FAIL=1; }
else echo "skip omp-host (set OMP_HOST, e.g. \"/opt/paas/omp/bun /opt/paas/omp/app/omp-host.ts\")"; fi

modes=$(sort -u "$T/out/guard.log" | tr '\n' ' ')
[ "$modes" = "acceptEdits bypassPermissions " ] && echo "ok   hooks saw permission_mode: $modes(acceptEdits: the omp write control)" \
  || { echo "FAIL hooks saw permission_mode: $modes"; FAIL=1; }
[ $FAIL = 0 ] && echo "bypass e2e: ok" || echo "bypass e2e: FAILED (transcripts were in $T/out)"
exit $FAIL
