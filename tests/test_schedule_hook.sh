#!/bin/sh
# Webhook triggers end to end (docs/TRIGGERS.md), on this machine, as root: a throwaway person "hooktest", the Schedule
# tab's backend as that person (makes a webhook job and its token), the gate on a spare port, a fake claude that records
# its prompt. Needs /opt/paas/ui (node-pty), /etc/paas/gate.key and /etc/paas/tls (a self-signed pair is fine). Leaves
# /etc/paas as it was apart from users/hooktest.env, which it removes again.
#   sh tests/test_schedule_hook.sh
set -u
REPO=$(cd "$(dirname "$0")/.." && pwd)
NODE=${PAAS_NODE:-$(command -v node)}
U=hooktest
T=/tmp/paas-hooktest
PORT=${HOOK_TEST_PORT:-3901}
G=https://127.0.0.1:$PORT
FX=$REPO/tests/fixtures/webhooks
FAIL=0
check() { if [ "$2" = "$3" ]; then echo "ok   $1"; else echo "FAIL $1: got '$2', want '$3'"; FAIL=1; fi; }

[ "$(id -u)" = 0 ] || { echo "run as root"; exit 2; }
rm -rf $T; mkdir -p $T/out; chmod 755 $T; chmod 777 $T/out
id $U >/dev/null 2>&1 || useradd -m $U
H=$(getent passwd $U | cut -d: -f6)
cat > $T/claude <<'EOF'
#!/bin/sh
# fake claude: keeps its prompt, answers like `claude -p --output-format json`
n=$(date +%s%N); printf '%s' "$2" > /tmp/paas-hooktest/out/prompt-$n; shift 2; echo "$*" > /tmp/paas-hooktest/out/args-$n
echo '{"type":"result","is_error":false,"result":"fake answer","session_id":"sess-hooktest"}'
EOF
chmod 755 $T/claude
printf 'SERVER_PORT=49990\nCLAUDE_CLI_PATH=%s/claude\nPATH=%s:/usr/local/bin:/usr/bin:/bin\n' $T "$(dirname "$NODE")" > /etc/paas/users/$U.env
cleanup() {
  kill $TAB $GATE 2>/dev/null
  rm -f /etc/paas/users/$U.env
  userdel -r $U >/dev/null 2>&1
  rm -rf $T
}
trap cleanup EXIT

# the tab's backend, as the person
runuser -u $U -- env -i HOME=$H USER=$U PATH=/usr/bin:/bin PAAS_SCHEDULE_CLOCK=system "$NODE" "$REPO/ui/tabs/paas-schedule/server.js" > $T/tab.out 2>&1 &
TAB=$!
for i in $(seq 50); do grep -q ready $T/tab.out && break; sleep 0.1; done
TP=$(sed -n 's/.*"port":\([0-9]*\).*/\1/p' $T/tab.out)
tab() { curl -s -X "$1" -H 'content-type: application/json' ${3:+-d "$3"} "http://127.0.0.1:$TP/$2"; }
R=$(tab POST job '{"name":"Review labelled MRs","prompt":"Review what the event points at","trigger":"webhook","hook":{"events":["push","merge_request","alert"],"branch":"main","label":"claude-*","project":"platform/*"}}')
TOKEN=$(echo "$R" | sed -n 's/.*"token":"\([0-9a-f]*\)".*/\1/p')
ID=$(echo "$R" | sed -n 's/.*"id":"\([a-z0-9]*\)".*/\1/p')
check "tab: new webhook job answers a 64-hex token" "${#TOKEN}" 64
J=$H/.claude/paas-schedule/jobs.json
check "jobs.json keeps only the SHA-256 of the token" "$(grep -c "$TOKEN" $J) $(grep -c "\"tokenHash\": \"$(printf %s "$TOKEN" | sha256sum | cut -c1-64)\"" $J)" "0 1"
check "tab: GET /jobs hides the hash, says a token is set" "$(tab GET jobs | grep -c tokenHash) $(tab GET jobs | grep -o '"hasToken":true' | head -1)" '0 "hasToken":true'
check "tab: --tick ignores webhook jobs" "$(PAAS_USERS_DIR=/etc/paas/users "$NODE" "$REPO/ui/tabs/paas-schedule/server.js" --tick | grep -c $U)" 0

# the gate, on a spare port
GATE_PORT=$PORT GATE_IDLE_MINUTES=0 GATE_HOOK_PER_MINUTE=3 PAAS_SCHEDULE_JS=$REPO/ui/tabs/paas-schedule/server.js PAAS_HOOK_DIR=$T/hooks \
  "$NODE" "$REPO/server/gate.js" > $T/gate.log 2>&1 &
GATE=$!
for i in $(seq 50); do grep -q listening $T/gate.log && break; sleep 0.1; done
URL=$G/paas-gate/hook/$U/$ID
post() {   # post <fixture> <extra curl args...> -> status + body
  f=$1; shift
  curl -ks -o $T/resp -w '%{http_code}' -H 'content-type: application/json' --data-binary @"$f" "$@"; printf ' '; cat $T/resp
}
code() { post "$@" | cut -d' ' -f1; }
reports() { ls $H/reports/scheduled/*.md 2>/dev/null | wc -l; }
wait_reports() { for i in $(seq 100); do [ "$(reports)" -ge "$1" ] && return; sleep 0.1; done; }
wait_idle() { for i in $(seq 100); do ls $H/.claude/paas-schedule/run-*.lock >/dev/null 2>&1 || return; sleep 0.1; done; }

check "wrong token: 403"                 "$(code $FX/gitlab-push.json -H 'X-Gitlab-Token: nope' $URL)" 403
check "no token: 403"                    "$(code $FX/gitlab-push.json $URL)" 403
check "unknown person: same 403"         "$(code $FX/gitlab-push.json -H "X-Gitlab-Token: $TOKEN" $G/paas-gate/hook/nobodyhere/$ID)" 403
check "unknown job: same 403"            "$(code $FX/gitlab-push.json -H "X-Gitlab-Token: $TOKEN" $G/paas-gate/hook/$U/zzzz9)" 403
check "bad path: 404"                    "$(code $FX/gitlab-push.json -H "X-Gitlab-Token: $TOKEN" $G/paas-gate/hook/$U/../x)" 404
check "GET is not a webhook (sign-in)"   "$(curl -ks -o /dev/null -w %{http_code} -H 'accept: application/json' $URL?token=$TOKEN)" 401
check "MR, labels unchanged: skipped"    "$(post $FX/gitlab-mr-update.json -H "X-Gitlab-Token: $TOKEN" $URL)" '200 {"ok":true,"skipped":"label claude-* was not just added"}'
check "issue: not an event of the job"   "$(code $FX/gitlab-issue-label.json -H "X-Gitlab-Token: $TOKEN" $URL)" 200
check "tag push: no branch, skipped"     "$(post $FX/gitlab-tag-push.json -H "X-Gitlab-Token: $TOKEN" $URL | grep -c skipped)" 1
check "over 1 MB: 413"                   "$(head -c 1100000 /dev/zero | tr '\0' a | curl -ks -o /dev/null -w %{http_code} --data-binary @- -H "X-Gitlab-Token: $TOKEN" $URL)" 413

check "push to main: 202"                "$(post $FX/gitlab-push.json -H "X-Gitlab-Token: $TOKEN" -H 'X-Gitlab-Event: Push Hook' $URL)" '202 {"ok":true,"started":true,"event":"push"}'
wait_reports 1; wait_idle
REP=$(ls $H/reports/scheduled/*.md | head -1)
check "report in ~/reports/scheduled, header says the event" "$(sed -n 3p "$REP" | grep -c 'webhook: push platform/billing-api · finished')" 1
check "report owned by the person"       "$(stat -c %U "$REP")" $U
check "raw payload kept beside it"       "$(grep -c '"user_username": "dana"' "${REP%.md}.event.json")" 1
P=$(ls $T/out/prompt-* | head -1)
check "prompt: person's prompt first"    "$(head -1 "$P")" "Review what the event points at"
check "prompt: event as untrusted data"  "$(grep -c 'untrusted' "$P") $(grep -c '^~~~~ event$' "$P") $(grep -c '^branch: main$' "$P")" "1 1 1"
check "webhook run: no shell, no edits"  "$(grep -c -- '--permission-mode default --disallowedTools Bash Write Edit MultiEdit NotebookEdit' $(ls $T/out/args-* | head -1))" 1
check "prompt: commit titles"            "$(grep -c 'b6568db1 Fix rounding in invoice totals' "$P")" 1
check "runs[]: webhook, event, session"  "$(grep -c '"why": "webhook"' $J) $(grep -c '"event": "push platform/billing-api"' $J) $(grep -c sess-hooktest $J)" "1 1 1"

check "MR label added, X-Paas-Token: 202" "$(code $FX/gitlab-mr-label.json -H "X-Paas-Token: $TOKEN" $URL)" 202
wait_reports 2; wait_idle
check "alert, ?token=: 202"              "$(code $FX/alertmanager.json "$URL?token=$TOKEN")" 202
wait_reports 3; wait_idle
check "alert report header"              "$(grep -l 'webhook: alert Disk almost full on db-02' $H/reports/scheduled/*.md | wc -l)" 1
check "4th run in a minute: 429"         "$(code $FX/gitlab-push.json -H "X-Gitlab-Token: $TOKEN" $URL)" 429
check "event files: the person's, 0600"  "$(stat -c '%U %a' $T/hooks/* | sort -u)" "$U 600"

R2=$(tab POST job-token "{\"id\":\"$ID\"}")
T2=$(echo "$R2" | sed -n 's/.*"token":"\([0-9a-f]*\)".*/\1/p')
check "new token: the old one is refused" "$(code $FX/gitlab-mr-update.json -H "X-Gitlab-Token: $TOKEN" $URL) $(code $FX/gitlab-mr-update.json -H "X-Gitlab-Token: $T2" $URL)" "403 200"
mv $J $J.real; ln -s $J.real $J
check "jobs.json a symlink: refused"     "$(code $FX/gitlab-mr-update.json -H "X-Gitlab-Token: $T2" $URL)" 403
rm $J; mv $J.real $J
touch /etc/paas/users/$U.locked                 # a locked person: the webhook and the clock start nothing
check "locked: webhook refused"          "$(code $FX/gitlab-mr-update.json -H "X-Gitlab-Token: $T2" $URL)" 403
tab POST job "{\"name\":\"Due now\",\"prompt\":\"hi\",\"time\":\"$(date +%H:%M)\"}" >/dev/null
check "locked: --tick starts nothing"    "$(PAAS_USERS_DIR=/etc/paas/users "$NODE" "$REPO/ui/tabs/paas-schedule/server.js" --tick | grep -c $U)" 0
rm -f /etc/paas/users/$U.locked
check "gate log names refusals"          "$(grep -c 'webhook refused.*wrong token' $T/gate.log)" 3
cd "$REPO" && check "gate self-test"     "$("$NODE" server/gate.js --self-test)" "gate self-test ok"
[ $FAIL = 0 ] && echo "webhook tests: all ok" || { echo "--- gate log"; tail -20 $T/gate.log; }
exit $FAIL
