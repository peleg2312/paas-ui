#!/bin/sh
# Upgrade test on Rocky Linux 9 with systemd (a container): install an older version of the code (OLD_REV, default
# HEAD~1), give a person some state (a schedule job, a shared chat, a chat in ~/.claude/projects), then move the source
# to the code in this working tree the way an admin does (git pull && paas apply; a VM without paas.yaml runs
# install.sh with no flags) and check that the people, their state and /etc/paas survived and the gate still answers.
# Needs docker, git history for OLD_REV, and on the host (see tests/test-install.sh):
#   GIT_PREFIX   a folder with bin/git, for an image without git (mounted at the same path); git is required
#   PY312_PREFIX optional: a folder with bin/python3.12 (paas-kit)
#   CLAUDE_PKG   optional: a folder with node_modules/.bin/claude (else Claude Code comes from addons/claude-code)
#   OLD_REV=<commit> sh tests/test-upgrade.sh
set -eu
ROOT=$(cd "$(dirname "$0")/.." && pwd)
C=paas-upgrade-test
I=${TEST_IMAGE:-geerlingguy/docker-rockylinux9-ansible:latest}     # Rocky 9 with systemd
OLD_REV=${OLD_REV:-HEAD~1}
W=$(mktemp -d)
mkdir "$W/old" "$W/new"
git -C "$ROOT" archive "$OLD_REV" | tar -x -C "$W/old"                     # the old release, as committed
tar -C "$ROOT" --exclude=./.git -cf - . | tar -x -C "$W/new"              # the new code: this working tree
chmod -R a+rX "$W"
echo "upgrade: $(git -C "$ROOT" rev-parse --short "$OLD_REV") -> working tree ($(git -C "$ROOT" rev-parse --short HEAD))"
docker rm -f $C >/dev/null 2>&1 || true
EXTRA=""; [ -z "${GIT_PREFIX:-}" ] || EXTRA="-v $GIT_PREFIX:$GIT_PREFIX:ro -e GIT_PREFIX=$GIT_PREFIX"
[ -z "${PY312_PREFIX:-}" ] || EXTRA="$EXTRA -v $PY312_PREFIX:$PY312_PREFIX:ro -e PY312_PREFIX=$PY312_PREFIX -e PY312=1"   # conda: same path
# shellcheck disable=SC2086
docker run -d --name $C --platform linux/amd64 --privileged --cgroupns=host -v /sys/fs/cgroup:/sys/fs/cgroup:rw \
  -v "$W/old:/old:ro" -v "$W/new:/new:ro" ${CLAUDE_PKG:+-v "$CLAUDE_PKG:/opt/claude-pkg:ro" -e CLAUDE_PKG=1} $EXTRA \
  $I /usr/lib/systemd/systemd >/dev/null
[ -n "${KEEP:-}" ] || trap 'docker rm -f $C >/dev/null 2>&1; rm -rf "$W"' EXIT   # KEEP=1: leave the container to look into
docker exec -i $C bash -s <<'EOS'
set -u
for i in $(seq 30); do systemctl is-system-running 2>/dev/null | grep -Eq 'running|degraded' && break; sleep 1; done
# container only: logind leaves su hanging in its optional pam_systemd session step (a VM is fine)
sed -i '/pam_systemd/d' /etc/pam.d/system-auth /etc/pam.d/password-auth
if [ -n "${GIT_PREFIX:-}" ]; then cp -a "$GIT_PREFIX" /opt/gitenv && chmod -R a+rX /opt/gitenv && ln -sf /opt/gitenv/bin/git /usr/local/bin/git; fi
[ -z "${PY312:-}" ] || ln -sf "$PY312_PREFIX/bin/python3.12" /usr/local/bin/python3.12
[ -z "${CLAUDE_PKG:-}" ] || ln -sf /opt/claude-pkg/node_modules/.bin/claude /usr/local/bin/claude
command -v git >/dev/null || { echo "FAIL no git in the container (set GIT_PREFIX)"; exit 1; }
export GIT_AUTHOR_NAME=t GIT_AUTHOR_EMAIL=t@t GIT_COMMITTER_NAME=t GIT_COMMITTER_EMAIL=t@t
FAIL=0
check() { if [ "$2" = "$3" ]; then echo "ok   $1"; else echo "FAIL $1: got '$2', want '$3'"; FAIL=1; fi; }
sum() { sha256sum "$1" 2>/dev/null | cut -c1-64; }
same() { [ "$(sum "$1")" = "$(sum "$2")" ]; }                         # the image has no cmp
brains() { python3 -c 'import json,sys; print(" ".join(sorted(json.load(open(sys.argv[1])).get("on", {}))))' "$1" 2>/dev/null; }   # which brains, not their commit
yaml() { python3 -c 'import yaml' 2>/dev/null; }

# the old release: a git checkout on the VM (install.sh links /opt/paas/source to it), installed with flags
S=/srv/paas-src
cp -R /old $S && chmod -R a+rX $S                 # root's copy: git refuses a repository owned by someone else
git -C $S init -q -b main && git -C $S add -A && git -C $S commit -qm old
echo sk-test-not-a-real-key > /tmp/key
sh $S/install.sh --brain example=$S/brains/example --default-brain example --api-key-file /tmp/key --people 3 \
  --kit-upstream http://127.0.0.1:9 > /tmp/install-old.log 2>&1
check "old install.sh exits 0"              "$?" 0
tail -5 /tmp/install-old.log
# a VM run the usual way: install.sh with no flags writes /etc/paas/paas.yaml (when the old code has paas)
if [ -f $S/server/paas ] && yaml; then
  sh $S/install.sh > /tmp/install-old2.log 2>&1
  check "old install.sh again (paas.yaml)"  "$?" 0
fi

# a person with state
PW=$(openssl rand -hex 12)
printf '%s\n' "$PW" | paas-user add alice > /tmp/alice.log 2>&1
check "paas-user add alice"                 "$?" 0
echo "alice:$PW" | chpasswd
H=/home/alice/.claude
runuser -u alice -- mkdir -p $H/paas-schedule $H/projects/-home-alice
cat > /tmp/jobs.json <<'EOJ'
{"jobs":[{"id":"upgrade-test","name":"Morning summary","prompt":"Summarize yesterday","repeat":"daily","time":"07:00","day":0,"enabled":false}]}
EOJ
runuser -u alice -- cp /tmp/jobs.json $H/paas-schedule/jobs.json
CHAT=$H/projects/-home-alice/11111111-2222-4333-8444-555555555555.jsonl
cat > /tmp/chat.jsonl <<'EOJ'
{"type":"user","sessionId":"11111111-2222-4333-8444-555555555555","cwd":"/home/alice","message":{"role":"user","content":"hello before the upgrade"}}
{"type":"assistant","sessionId":"11111111-2222-4333-8444-555555555555","cwd":"/home/alice","message":{"role":"assistant","content":[{"type":"text","text":"hello"}]}}
EOJ
runuser -u alice -- cp /tmp/chat.jsonl $CHAT
SID=$(openssl rand -hex 16); SHARE=/opt/paas/shared-chats/$SID.json
printf '{"v":1,"id":"%s","title":"Before the upgrade","from":"alice","fromName":"","created":1,"expires":null,"mode":"view","folder":null,"model":null,"version":null,"tools":false,"stats":{},"messages":[{"role":"user","text":"hello"}]}' "$SID" > /tmp/share.json
runuser -u alice -- sh -c "umask 027; cp /tmp/share.json $SHARE"
check "shared chat written"                 "$(test -f $SHARE && echo yes)" yes
J0=$(sum $H/paas-schedule/jobs.json); C0=$(sum $CHAT); S0=$(sum $SHARE); B0=$(brains $H/paas-brains.json)
K0=$(sum /etc/paas/api-key); PORT0=$(sed -n 's/^SERVER_PORT=//p' /etc/paas/users/alice.env)
CONF0=$(. /etc/paas/install.conf; echo $BRAINS / $DEFAULTS)      # unquoted: spacing may differ
UID0=$(id -u alice); ETC0=$(cd /etc/paas && find . -type f | sort)

# a VM tuned by hand before paas.yaml had these settings (how the dark-site VM was): a Headroom address set with
# paas-kit, omp's idle time in a systemd drop-in, the gate's idle time in gate.env
mkdir -p /etc/paas-kit /etc/systemd/system/paas-runner@.service.d
python3 - <<'EOP'
import json
p = "/etc/paas-kit/kit.json"
try:
    c = json.load(open(p))
except (OSError, ValueError):
    c = {}
c["upstream"] = "https://gw.example.test"
json.dump(c, open(p, "w"), indent=2)
EOP
printf '[Service]\nEnvironment=OMP_RPC_IDLE_MINUTES=45\n' > /etc/systemd/system/paas-runner@.service.d/omp-idle.conf
sed -i 's/^GATE_IDLE_MINUTES=.*/GATE_IDLE_MINUTES=240/' /etc/paas/gate.env
systemctl daemon-reload

# the upgrade: the new code into the same checkout (git pull), then paas apply (install.sh with no flags without paas.yaml)
find $S -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp -R /new/. $S/ && chmod -R a+rX $S
git -C $S add -A && git -C $S commit -q --allow-empty -m new
if command -v paas >/dev/null && [ -f /etc/paas/paas.yaml ] && yaml; then
  echo "upgrade: paas apply"; paas apply > /tmp/upgrade.log 2>&1; RC=$?
  check "paas apply ran the installer"      "$(grep -c '^== installer' /tmp/upgrade.log)" 1
else
  echo "upgrade: install.sh"; sh $S/install.sh > /tmp/upgrade.log 2>&1; RC=$?
fi
check "upgrade exits 0"                     "$RC" 0
tail -12 /tmp/upgrade.log
check "new code installed"                  "$(same /opt/paas/bin/paas $S/server/paas && echo paas) $(same /opt/paas/ui-tabs/paas-brain/index.js $S/ui/tabs/paas-brain/index.js && echo tabs)" "paas tabs"

# people and their state survived
check "alice: same account"                 "$(id -u alice) $(id -nG alice | tr ' ' '\n' | grep -c '^paas-users$')" "$UID0 1"
check "alice: schedule job"                 "$(sum $H/paas-schedule/jobs.json)" "$J0"
check "alice: chat in ~/.claude/projects"   "$(sum $CHAT)" "$C0"
check "alice: brain choices"                "$(brains $H/paas-brains.json)" "$B0"
check "shared chat kept"                    "$(sum $SHARE) $(stat -c '%U %a' $SHARE)" "$S0 alice 640"
if [ -f /opt/paas/ui-tabs/paas-chats/chats.py ]; then
  check "shared chat opens"                 "$(echo "{\"id\":\"$SID\"}" | runuser -u alice -- sh -c 'cd; python3 /opt/paas/ui-tabs/paas-chats/chats.py shared' | python3 -c 'import json,sys; print(json.load(sys.stdin).get("title"))')" "Before the upgrade"
fi
# /etc/paas survived
check "/etc/paas: every file still there"   "$(cd /etc/paas && for f in $ETC0; do [ -e "$f" ] || echo "$f"; done)" ""
check "/etc/paas: API key unchanged"        "$(sum /etc/paas/api-key) $(stat -c '%a %G' /etc/paas/api-key)" "$K0 640 paas-users"
check "/etc/paas: alice's port"             "$(sed -n 's/^SERVER_PORT=//p' /etc/paas/users/alice.env)" "$PORT0"
check "/etc/paas: brains remembered"        "$(. /etc/paas/install.conf; echo $BRAINS / $DEFAULTS)" "$CONF0"
yaml && check "paas.yaml after the upgrade" "$(grep -c '^brains:' /etc/paas/paas.yaml 2>/dev/null)" 1
# settings made by hand: kept, and reachable through paas (the first apply after the pull runs the new paas)
if yaml; then
  paas apply > /tmp/apply1.log 2>&1         # (the timer's or the admin's next apply: from c9f680b the pull's own apply is the old paas)
  check "paas apply with the new paas"      "$?" 0
  check "hand-set Headroom address kept"    "$(paas config get headroom.upstream) $(. /etc/paas/install.conf; echo $KIT_UPSTREAM)" "https://gw.example.test https://gw.example.test"
  check "kit.json not reset"                "$(python3 -c 'import json; print(json.load(open("/etc/paas-kit/kit.json"))["upstream"])')" "https://gw.example.test"
  check "doctor names the drop-in"          "$(paas doctor | grep -c 'paas config set omp.idle_minutes 45')" 1
  paas config set omp.idle_minutes 30 omp.effort low gate.idle_minutes 90 cleanup.tmp_days 3 > /tmp/set.log 2>&1
  check "paas config set (several)"         "$?" 0
  paas apply > /tmp/apply2.log 2>&1
  check "paas apply after config set"       "$?" 0
  check "engine.env"                        "$(grep -c '^OMP_RPC_IDLE_MINUTES=30$' /etc/paas/engine.env)" 1
  check "the UI units read engine.env"      "$(systemctl cat paas-ui@alice paas-runner@alice 2>/dev/null | grep -c 'EnvironmentFile=-/etc/paas/engine.env')" 2
  check "run host: engine.env over the drop-in" "$(systemctl show paas-runner@alice -p EnvironmentFiles --value | grep -c engine.env)" 1
  check "gate.env"                          "$(sed -n 's/^GATE_IDLE_MINUTES=//p' /etc/paas/gate.env) $(systemctl is-active paas-gate)" "90 active"
  check "cleanup.env"                       "$(sed -n 's/^TMP_DAYS=//p' /etc/paas/cleanup.env)" 3
  check "paas omp / paas user / paas config keys" "$(paas omp status >/dev/null 2>&1; echo $?) $(paas user list >/dev/null; echo $?) $(paas config keys | grep -c '^omp.effort')" "0 0 1"
  check "a person runs paas brain list"     "$(runuser -u alice -- sh -c 'cd; paas brain list >/dev/null 2>&1; echo $?')" 0
  if command -v sudo >/dev/null; then
    check "sudo paas finds paas"            "$(sudo paas config path)" /etc/paas/paas.yaml
  fi
  check "doctor quiet about the drop-in once paas.yaml has it" "$(paas doctor | grep -c 'outside paas.yaml')" 0
fi
# the services and the gate
check "services after the upgrade"          "$(systemctl is-active paas-gate paas-ui@root | sort -u)" active
printf 'username=alice&password=%s' "$PW" > /tmp/alice.form
for i in $(seq 30); do curl -ks -o /dev/null https://127.0.0.1:3001/paas-gate/login && break; sleep 1; done
check "alice signs in through the gate"     "$(curl -ks -c /tmp/alice.jar -o /dev/null -w %{http_code} -d @/tmp/alice.form https://127.0.0.1:3001/paas-gate/login)" 200
check "a wrong password is refused"         "$(curl -ks -o /dev/null -w %{http_code} -d 'username=alice&password=wrong' https://127.0.0.1:3001/paas-gate/login)" 401
[ $FAIL = 0 ] && echo "RESULT: all passed" || { echo "RESULT: FAILED"; tail -40 /tmp/upgrade.log; journalctl -u paas-gate -n 20 --no-pager; exit 1; }
EOS
