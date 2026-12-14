#!/bin/sh
# Chats tab, end to end as real accounts (run as root on a test machine): search and sharing over the tab server's HTTP
# routes, the drop folder's permissions between people, and that a copied chat resumes in Claude Code.
#   sh ui/tabs/paas-chats/test_chats.sh            (CLAUDE=/path/to/claude to run the resume check; skipped without it)
# Makes accounts pcalice pcbob (paas-users), pcdave (group pcad: an AD group reached by an ACL), pceve (neither),
# and /opt/paas/shared-chats (or $SD) the way install.sh should. Removes the accounts at the end (KEEP=1 keeps them).
set -u
HERE=$(cd "$(dirname "$0")" && pwd)
SD=${SD:-/opt/paas/shared-chats}
CLAUDE=${CLAUDE:-}
MOCK_PORT=${MOCK_PORT:-18091}
pass=0; fail=0
ok() { pass=$((pass + 1)); echo "  ok   $1"; }
no() { fail=$((fail + 1)); echo "  FAIL $1"; }
check() { if eval "$2"; then ok "$1"; else no "$1"; fi; }
[ "$(id -u)" = 0 ] || { echo "run as root"; exit 2; }

getent group paas-users >/dev/null || groupadd paas-users
getent group pcad >/dev/null || groupadd pcad
for u in pcalice pcbob pcdave pceve; do id "$u" >/dev/null 2>&1 || useradd -m "$u"; done
usermod -aG paas-users pcalice; usermod -aG paas-users pcbob; usermod -aG pcad pcdave

# --- the drop folder, as install.sh should make it: people write, nobody lists, only the owner deletes; files 0640
rm -rf "$SD"; install -d -m 3730 -o root -g paas-users "$SD"
setfacl -m d:u::rw,d:g::r,d:o::-,d:m::r "$SD"                 # every new file: owner rw, group r, others nothing
setfacl -m g:pcad:wx,d:g:pcad:r "$SD"                         # an AD sign-in group (in no local group): same rights
echo "drop folder: $(stat -c '%A %U:%G' "$SD")"

# --- each person's copy of the tab (as paas-user provision does) and some chats for alice
for u in pcalice pcbob pcdave pceve; do
  h=$(getent passwd "$u" | cut -d: -f6); rm -rf "$h/.claude" "$h/.cache/paas-chats" "$h/chats"
  mkdir -p "$h/.claude-code-ui/plugins" "$h/chats"; rm -rf "$h/.claude-code-ui/plugins/paas-chats"
  cp -R "$HERE" "$h/.claude-code-ui/plugins/paas-chats"; chown -R "$u:" "$h/.claude-code-ui" "$h/chats"
done
runuser -u pcalice -- python3 "$HERE/test_gen_chats.py" /home/pcalice 30 3 >/dev/null
KNOWN=11111111-2222-4333-8444-555555555555

PIDS=
start() {   # start <user> -> prints the port of that person's tab server
  h=$(getent passwd "$1" | cut -d: -f6); f=$(mktemp)
  runuser -u "$1" -- env -i HOME="$h" PATH=/usr/local/bin:/usr/bin:/bin:$(dirname "$(command -v node)") PAAS_PLUGIN_KEY="key-$1" \
    node "$h/.claude-code-ui/plugins/paas-chats/server.js" >"$f" 2>&1 &
  PIDS="$PIDS $!"
  for _ in $(seq 50); do grep -q ready "$f" && break; sleep 0.1; done
  sed -n 's/.*"port":\([0-9]*\).*/\1/p' "$f" | head -1
}
A=$(start pcalice); B=$(start pcbob); D=$(start pcdave); E=$(start pceve)
get() { curl -s -H "x-paas-key: key-$1" "http://127.0.0.1:$2/$3"; }
post() { curl -s -H "x-paas-key: key-$1" -H 'content-type: application/json' -d "$4" "http://127.0.0.1:$2/$3"; }
pj() { printf "%s" "$1"; }
j() { python3 -c "import json,sys; d=json.load(sys.stdin); print(eval(sys.argv[1]))" "$1"; }

echo "search (alice)"
check "a call without the plugin key is refused" '[ "$(curl -s -o /dev/null -w %{http_code} http://127.0.0.1:$A/status)" = 403 ]'
sleep 1; get pcalice $A status >/dev/null
check "FTS5 index in use" '[ "$(get pcalice $A status | j "d[\"fts\"]")" = True ]'
R=$(get pcalice $A 'search?q=zebrafish%20rotat')
check "finds the chat by two words (prefix)" '[ "$(pj "$R" | j "d[\"results\"][0][\"id\"]")" = $KNOWN ]'
check "title as the sidebar shows it (custom-title)" '[ "$(pj "$R" | j "d[\"results\"][0][\"title\"]")" = "Quokka cert rotation" ]'
check "snippet marks the words" 'pj "$R" | j "d[\"results\"][0][\"snippets\"][0][\"text\"]" | grep -q "$(printf "\002")zebrafish"'
check "phrase search" '[ "$(get pcalice $A "search?q=%22quokka%20runbook%22" | j "len(d[\"results\"])")" = 1 ]'
check "folder filter" '[ "$(get pcalice $A "search?q=zebrafish&folder=/srv/data/etl" | j "len(d[\"results\"])")" = 0 ] && [ "$(get pcalice $A "search?q=zebrafish&folder=/home/pcalice/chats" | j "len(d[\"results\"])")" = 1 ]'
check "date filter" '[ "$(get pcalice $A "search?q=zebrafish&to=1000" | j "len(d[\"results\"])")" = 0 ]'
check "tool outputs only with tools=1" '[ "$(get pcalice $A "search?q=config.yml" | j "len(d[\"results\"])")" = 0 ] && [ "$(get pcalice $A "search?q=config.yml&tools=1" | j "len(d[\"results\"])")" = 1 ]'
check "FTS syntax in the box is harmless" '[ "$(get pcalice $A "search?q=%22%20OR%20NEAR(%2A" | j "\"error\" in d")" = False ]'
check "chat list with titles" '[ "$(get pcalice $A chats | j "d[\"total\"]")" = 31 ]'
check "folders" '[ "$(get pcalice $A folders | j "len(d[\"folders\"])")" -ge 2 ]'

echo "share (alice)"
P=$(get pcalice $A "preview?session=$KNOWN&tools=1")
check "preview hides secrets" '! pj "$P" | grep -q -e hunter2 -e sk-ant-api03 && [ "$(pj "$P" | j "d[\"stats\"][\"redacted\"]")" = 2 ]'
check "preview drops the step that reads ~/.claude credentials" '[ "$(pj "$P" | j "d[\"stats\"][\"private\"]")" = 1 ] && ! pj "$P" | grep -q credentials'
check "preview leaves out an output over the cap" '[ "$(pj "$P" | j "d[\"stats\"][\"outputsDropped\"]")" = 1 ]'
check "preview without tool steps" '[ "$(get pcalice $A "preview?session=$KNOWN" | j "sum(p[\"t\"]!=\"text\" for m in d[\"messages\"] for p in m[\"parts\"])")" = 0 ]'
check "no share for a made-up chat id" '[ "$(post pcalice $A share "{\"session\":\"../../etc/passwd\",\"mode\":\"view\"}" | j "d[\"code\"]")" = 400 ]'
S1=$(post pcalice $A share "{\"session\":\"$KNOWN\",\"mode\":\"copy\",\"tools\":true,\"expiresDays\":7}" | j 'd["id"]')
S2=$(post pcalice $A share "{\"session\":\"$KNOWN\",\"mode\":\"view\",\"exclude\":[2,3],\"title\":\"Cert notes\"}" | j 'd["id"]')
check "share ids are 128-bit hex" 'echo "$S1$S2" | grep -Eq "^[0-9a-f]{64}$"'
check "share file: alice, group paas-users, 0640" '[ "$(stat -c "%a %U %G" "$SD/$S1.json")" = "640 pcalice paas-users" ]'
check "share file holds no secret" '! grep -q -e hunter2 -e sk-ant-api03 -e credentials "$SD/$S1.json"'
check "excluded messages are not in the file" '! grep -q runbook "$SD/$S2.json"'
check "my shares lists both" '[ "$(get pcalice $A myshares | j "len(d[\"shares\"])")" = 2 ]'

echo "open and copy (bob, dave via ACL group, eve outside)"
V=$(get pcbob $B "shared?id=$S1")
check "bob opens the copy link; sharer from the file owner" '[ "$(pj "$V" | j "d[\"from\"], d[\"mode\"], d[\"mine\"]")" = "('"'"'pcalice'"'"', '"'"'copy'"'"', False)" ]'
check "bob opens the read-only link" '[ "$(get pcbob $B "shared?id=$S2" | j "d[\"title\"]")" = "Cert notes" ]'
check "dave (AD group via ACL) opens it" '[ "$(get pcdave $D "shared?id=$S1" | j "d[\"from\"]")" = pcalice ]'
check "eve (no group) cannot" '[ "$(get pceve $E "shared?id=$S1" | j "d[\"code\"]")" = 403 ]'
check "bob cannot list the folder" '! runuser -u pcbob -- ls "$SD" >/dev/null 2>&1'
check "bob cannot delete alice's share" '! runuser -u pcbob -- rm -f "$SD/$S1.json" 2>/dev/null && [ -f "$SD/$S1.json" ]'
overwrite() { runuser -u pcbob -- sh -c "echo x > '$SD/${1:-}.json'" 2>/dev/null && return 0; echo '{}' > /tmp/pcx.json; chmod 644 /tmp/pcx.json
  runuser -u pcbob -- cp /tmp/pcx.json /tmp/pcx-bob.json && runuser -u pcbob -- mv -f /tmp/pcx-bob.json "$SD/${1:-}.json" 2>/dev/null; }
check "bob cannot overwrite or replace it" '! overwrite $S1 && grep -q pcalice "$SD/$S1.json"'
check "revoke through bob's tab is refused" '[ "$(post pcbob $B revoke "{\"id\":\"$S1\"}" | j "d[\"code\"]")" = 403 ] && [ -f "$SD/$S1.json" ]'
check "a read-only share cannot be copied" '[ "$(post pcbob $B copy "{\"id\":\"$S2\"}" | j "d[\"code\"]")" = 403 ]'
check "a wrong id is a clean 404" '[ "$(get pcbob $B "shared?id=0123456789abcdef0123456789abcdef" | j "d[\"code\"]")" = 404 ]'
check "a path as id is refused" '[ "$(get pcbob $B "shared?id=..%2F..%2Fetc%2Fpasswd" | j "d[\"code\"]")" = 400 ]'
C=$(post pcbob $B copy "{\"id\":\"$S1\"}")
NS=$(pj "$C" | j 'd["session"]'); NP=$(pj "$C" | j 'd["path"]')
check "copy lands in bob's ~/chats project, owned by bob, 0600" '[ "$NP" = "/home/pcbob/.claude/projects/-home-pcbob-chats/$NS.jsonl" ] && [ "$(stat -c "%U %a" "$NP")" = "pcbob 600" ]'
check "copy is valid JSONL, alternating turns, a parent chain, the new id" 'python3 - "$NP" "$NS" <<EOP
import json, sys
L = [json.loads(l) for l in open(sys.argv[1])]
m = [l for l in L if l["type"] in ("user", "assistant")]
assert all(l["sessionId"] == sys.argv[2] for l in L)
assert [l["type"] for l in m] == ["user", "assistant"] * (len(m) // 2) and len(m) >= 4
assert m[0]["parentUuid"] is None and all(m[i]["parentUuid"] == m[i-1]["uuid"] for i in range(1, len(m)))
assert L[-1]["type"] == "custom-title" and "pcalice" in L[-1]["customTitle"]
EOP'
sleep 0.5
check "bob finds the copy in his own search" '[ "$(get pcbob $B "search?q=zebrafish" | j "d[\"results\"][0][\"id\"]")" = "$NS" ]'

if [ -n "$CLAUDE" ]; then
  echo "resume the copy in Claude Code ($($CLAUDE --version 2>/dev/null))"
  sed "s/listen(18080)/listen($MOCK_PORT)/" /tmp/mock/m.js > /tmp/pc-mock.cjs
  node /tmp/pc-mock.cjs > /tmp/pc-mock.log 2>&1 & MP=$!; sleep 0.5
  OUT=$(cd /home/pcbob/chats && runuser -u pcbob -- env HOME=/home/pcbob PATH="$PATH" ANTHROPIC_BASE_URL=http://127.0.0.1:$MOCK_PORT ANTHROPIC_API_KEY=x \
    timeout 90 "$CLAUDE" -p --resume "$NS" "hi, continuing" </dev/null 2>/dev/null)
  kill $MP 2>/dev/null
  N=$(sed -n 's/.*"msgs":\([0-9]*\).*/\1/p' /tmp/pc-mock.log | sort -n | tail -1)
  check "claude -p --resume <copy> answers ('$OUT')" '[ "$OUT" = ok ]'
  check "the request carried the copied history ($N messages)" '[ "${N:-0}" -ge 5 ]'
  check "claude appended to the same chat file" 'grep -q "hi, continuing" "$NP"'
else echo "  skip resume check (CLAUDE= not set)"; fi

echo "remove and expire"
check "alice revokes" '[ "$(post pcalice $A revoke "{\"id\":\"$S1\"}" | j "d[\"existed\"]")" = True ] && [ ! -e "$SD/$S1.json" ]'
check "bob then gets 'no longer exists'" '[ "$(get pcbob $B "shared?id=$S1" | j "d[\"code\"]")" = 404 ]'
S3=$(post pcalice $A share "{\"session\":\"$KNOWN\",\"mode\":\"view\",\"expiresDays\":0.00001}" | j 'd["id"]'); sleep 1.2
check "an expired link says so" '[ "$(get pcbob $B "shared?id=$S3" | j "d[\"code\"]")" = 410 ]'
check "my shares removes my expired share from the folder" '[ "$(get pcalice $A myshares | j "len(d[\"shares\"])")" = 1 ] && [ ! -e "$SD/$S3.json" ]'
check "no shared-chats folder: a plain message" '[ "$(echo "{\"session\":\"$KNOWN\",\"mode\":\"view\"}" | runuser -u pcalice -- env HOME=/home/pcalice PAAS_SHARED_CHATS=/nonexistent python3 -I /home/pcalice/.claude-code-ui/plugins/paas-chats/chats.py share | j "d[\"code\"]")" = 503 ]'
check "scan fallback without FTS5 finds the same chat" '[ "$(echo "{\"q\":\"zebrafish\"}" | runuser -u pcalice -- env HOME=/home/pcalice PAAS_CHATS_NO_FTS=1 python3 -I /home/pcalice/.claude-code-ui/plugins/paas-chats/chats.py search | j "d[\"mode\"], d[\"results\"][0][\"id\"]")" = "('"'"'scan'"'"', '"'"'$KNOWN'"'"')" ]'

for p in $PIDS; do kill "$p" 2>/dev/null; done
for u in pcalice pcbob pcdave pceve; do pkill -u "$u" -f paas-chats/server.js 2>/dev/null; done; sleep 1   # runuser does not pass the kill on
if [ -z "${KEEP:-}" ]; then for u in pcalice pcbob pcdave pceve; do userdel -r "$u" 2>/dev/null; done; groupdel pcad 2>/dev/null; rm -rf "$SD"; fi
echo "$pass passed, $fail failed"
[ "$fail" = 0 ]
