#!/bin/sh
# End-to-end test of install.sh on Rocky Linux 9 with systemd (a container): the platform with two brains of different
# shapes (a folder brain, default; a git brain that is a plugin marketplace, required), people switching brains on and
# off, a brain that brings its own UI tab, an update of a brain, a second run of the installer, and sign-ins through the
# gate. Needs docker, the UI bundle in ui/bundle, and on the host:
#   CLAUDE_PKG  a folder with node_modules/.bin/claude (npm install --prefix <dir> @anthropic-ai/claude-code)
#   GIT_PREFIX  optional: a folder with bin/git, for an image without git (mounted at the same path)
#   PY312_PREFIX optional: a folder with bin/python3.12 (paas-kit needs it; without it the kit checks are skipped)
#   sh tests/test-install.sh
set -eu
ROOT=$(cd "$(dirname "$0")/.." && pwd)
C=paas-install-test
I=${TEST_IMAGE:-geerlingguy/docker-rockylinux9-ansible:latest}     # Rocky 9 with systemd
# CLAUDE_PKG is optional: without it Claude Code comes from addons/claude-code (what a VM without it gets)
docker rm -f $C >/dev/null 2>&1 || true
EXTRA=""; [ -z "${GIT_PREFIX:-}" ] || EXTRA="-v $GIT_PREFIX:$GIT_PREFIX:ro -e GIT_PREFIX=$GIT_PREFIX"
[ -z "${PY312_PREFIX:-}" ] || EXTRA="$EXTRA -v $PY312_PREFIX:$PY312_PREFIX:ro -e PY312_PREFIX=$PY312_PREFIX -e PY312=1"   # conda: same path
# shellcheck disable=SC2086
docker run -d --name $C --platform linux/amd64 --privileged --cgroupns=host -v /sys/fs/cgroup:/sys/fs/cgroup:rw \
  -v "$ROOT:/repo:ro" ${CLAUDE_PKG:+-v "$CLAUDE_PKG:/opt/claude-pkg:ro" -e CLAUDE_PKG=1} $EXTRA $I /usr/lib/systemd/systemd >/dev/null
trap 'docker rm -f $C >/dev/null 2>&1' EXIT
docker exec -i $C bash -s <<'EOS'
set -u
for i in $(seq 30); do systemctl is-system-running 2>/dev/null | grep -Eq 'running|degraded' && break; sleep 1; done
# container only: logind leaves su hanging in its optional pam_systemd session step (a VM is fine)
sed -i '/pam_systemd/d' /etc/pam.d/system-auth /etc/pam.d/password-auth
if [ -n "${GIT_PREFIX:-}" ]; then cp -a "$GIT_PREFIX" /opt/gitenv && chmod -R a+rX /opt/gitenv && ln -sf /opt/gitenv/bin/git /usr/local/bin/git; fi
[ -z "${PY312:-}" ] || ln -sf "$PY312_PREFIX/bin/python3.12" /usr/local/bin/python3.12
[ -z "${CLAUDE_PKG:-}" ] || ln -sf /opt/claude-pkg/node_modules/.bin/claude /usr/local/bin/claude
export GIT_AUTHOR_NAME=t GIT_AUTHOR_EMAIL=t@t GIT_COMMITTER_NAME=t GIT_COMMITTER_EMAIL=t@t
FAIL=0
check() { if [ "$2" = "$3" ]; then echo "ok   $1"; else echo "FAIL $1: got '$2', want '$3'"; FAIL=1; fi; }
has() { if grep -q -- "$1" "$2" 2>/dev/null; then echo yes; else echo no; fi; }

# a team brain in git, shaped as a plugin marketplace with two plugins and a tab
B=/srv/teamx; mkdir -p $B/.claude-plugin $B/plugins/ops/skills/triage $B/plugins/ops/.claude-plugin $B/plugins/guard/.claude-plugin $B/plugins/guard/agents $B/paas/tabs/teamx-board
echo '{"name":"teamx","owner":{"name":"team x"},"plugins":[{"name":"ops","source":"./plugins/ops"},{"name":"guard","source":"./plugins/guard"}]}' > $B/.claude-plugin/marketplace.json
echo '{"name":"ops","description":"Team X operations"}' > $B/plugins/ops/.claude-plugin/plugin.json
echo '{"name":"guard"}' > $B/plugins/guard/.claude-plugin/plugin.json
printf -- '---\nname: triage\ndescription: Triage an alert\n---\nSteps.\n' > $B/plugins/ops/skills/triage/SKILL.md
printf -- '---\nname: checker\ndescription: Checks a plan\n---\nCheck it.\n' > $B/plugins/guard/agents/checker.md
printf '# Team X rules\nAlways name the source.\n' > $B/CLAUDE.md
echo '{"name":"teamx-board","displayName":"Board","version":"1.0.0","type":"module","slot":"tab","entry":"index.js"}' > $B/paas/tabs/teamx-board/manifest.json
echo 'export function mount(c){c.textContent="board"} export function unmount(c){c.innerHTML=""}' > $B/paas/tabs/teamx-board/index.js
git -C $B init -q -b main && git -C $B add -A && git -C $B commit -qm one
echo sk-test-not-a-real-key > /tmp/key

sh /repo/install.sh --brain example=/repo/brains/example --brain teamx=$B --default-brain example --required-brain teamx \
  --api-key-file /tmp/key --people 4 --kit-upstream http://127.0.0.1:9 --login-banner > /tmp/install.log 2>&1
check "install.sh exits 0"                  "$?" 0
tail -12 /tmp/install.log
check "gate running"                        "$(systemctl is-active paas-gate)" active
check "root's UI running"                   "$(systemctl is-active paas-ui@root)" active
M=/etc/claude-code/managed-settings.json
check "managed: API key helper"             "$(has '"apiKeyHelper": "/opt/paas/bin/paas-model api-key"' $M)" yes
check "managed: required brain's plugins"   "$(has '"ops@teamx": true' $M) $(has '"guard@teamx": true' $M)" "yes yes"
check "brains on the VM"                    "$(paas-brain list | awk '{print $1 $2}' | tr '\n' ' ')" "onexample onteamx "
check "brain files readable by paas-users"  "$(stat -c %G /opt/paas/brains/teamx)" paas-users
if [ -n "${PY312:-}" ]; then
check "paas-kit: rtk, ast-grep on the PATH"  "$(command -v rtk >/dev/null && echo rtk) $(command -v ast-grep >/dev/null && echo ast-grep)" "rtk ast-grep"
check "paas-kit: settings for everyone"     "$(ls /etc/claude-code/managed-settings.d/ 2>/dev/null | grep -c paas-kit)" 1
for i in $(seq 30); do systemctl is-active -q paas-headroom && break; sleep 2; done   # its first start loads the venv
check "paas-kit: Headroom running"          "$(systemctl is-active paas-headroom)" active
systemctl is-active -q paas-headroom || journalctl -u paas-headroom -n 25 --no-pager
check "paas-kit: status"                    "$(paas-kit status >/dev/null 2>&1; echo $?)" 0
fi
[ -n "${CLAUDE_PKG:-}" ] || check "Claude Code from addons/claude-code" "$(readlink /usr/local/bin/claude | grep -c '^/opt/paas/claude/') $(claude --version >/dev/null 2>&1; echo $?)" "1 0"
for i in $(seq 20); do curl -ks -o /dev/null https://127.0.0.1:8443/health && break; sleep 1; done
check "docs service on 8443"                "$(systemctl is-active paas-docs) $(curl -ks -o /dev/null -w %{http_code} https://127.0.0.1:8443/health)" "active 200"
check "docs service wants its token"        "$(curl -ks -o /dev/null -w %{http_code} -X POST https://127.0.0.1:8443/mcp -d '{}')" 401
check "Marketplace for other VMs on 3443"    "$(systemctl is-active paas-market-serve)" active
check "login banner"                        "$(test -f /etc/profile.d/zz-paas-banner.sh && echo 1) $(test -f /usr/local/share/paas/paas-banner.py && echo 1)" "1 1"
check "no storage words in the platform"    "$(grep -rilE 'powermax|powerflex|ontap|netapp|storage (array|brain|system|team)' /opt/paas/ui-tabs /opt/paas/bin | wc -l)" 0

# a new person: the default and the required brain, installed into their own Claude Code
PW=$(openssl rand -hex 12)
printf '%s\n' "$PW" | paas-user add alice > /tmp/alice.log 2>&1
check "paas-user add alice"                 "$?" 0
H=/home/alice/.claude
check "alice: brains on"                    "$(python3 -c "import json;print(' '.join(sorted(json.load(open('$H/paas-brains.json'))['on'])))")" "example teamx"
check "alice: plugins enabled"              "$(has '"brain-example@paas-example": true' $H/settings.json) $(has '"ops@teamx": true' $H/settings.json)" "yes yes"
check "alice: claude sees the plugins"      "$(runuser -u alice -- sh -c 'cd; claude plugin list' | grep -cE 'brain-example@paas-example|ops@teamx|guard@teamx')" 3
check "alice: rules of both brains"         "$(has '@/opt/paas/brains/example/CLAUDE.md' $H/CLAUDE.md) $(has '@/opt/paas/brains/teamx/CLAUDE.md' $H/CLAUDE.md)" "yes yes"
check "alice: the brain's tab"              "$(ls /home/alice/.claude-code-ui/plugins | grep -c brain-teamx-teamx-board)" 1
check "alice: Marketplace tab"               "$(ls /home/alice/.claude-code-ui/plugins | grep -c '^paas-market$')" 1
check "Marketplace: general items + plugins" "$(python3 -c "import json;print(len(json.load(open('/opt/paas/marketplace/index.json')))>=5)") $(ls -d /opt/paas/plugins/*/ | wc -l | awk '{print ($1>=15)}')" "True 1"
check "Marketplace: brains are sections"   "$(runuser -u alice -- sh -c 'cd; paas-market list --json' | python3 -c "import json,sys;d=json.load(sys.stdin);d=d.get('items',d) if isinstance(d,dict) else d;print(sorted({i.get('source') for i in d if i.get('source')}))")" "['example', 'teamx']"
check "alice: tools, library, look linked"  "$(readlink $H/tools) $(readlink $H/brain/library) $(readlink $H/banner)" "/opt/paas/tools /opt/paas/library /opt/paas/banner"
check "docs library searchable"             "$(runuser -u alice -- python3 /opt/paas/library/search.py sources >/dev/null 2>&1; echo $?)" 0
check "managed: status line and theme"      "$(has '"theme": "custom:paas"' $M) $(has 'paas-statusline.py' $M)" "yes yes"
check "alice: the platform tabs, no Users/Settings" "$(ls /home/alice/.claude-code-ui/plugins | grep -cE '^paas-(brain|help|reports|schedule|status|browser)$') $(ls /home/alice/.claude-code-ui/plugins | grep -cE '^paas-(users|settings)$')" "6 0"
check "root: Users and Settings tabs"      "$(ls /root/.claude-code-ui/plugins | grep -cE '^paas-(users|settings)$')" 2
check "alice: required brain stays on"      "$(runuser -u alice -- sh -c 'cd; paas-brain off teamx' 2>&1 | grep -c required)" 1
runuser -u alice -- sh -c 'cd; paas-brain off example' >/dev/null
check "alice: example off"                  "$(has brain-example $H/settings.json) $(has brains/example $H/CLAUDE.md) $(runuser -u alice -- sh -c 'cd; claude plugin list' | grep -c brain-example)" "no no 0"
check "alice: off survives a provision"     "$(paas-user provision alice >/dev/null; python3 -c "import json;print(' '.join(sorted(json.load(open('$H/paas-brains.json'))['on'])))")" teamx
runuser -u alice -- sh -c 'cd; paas-brain on example' >/dev/null
check "alice: example on again"             "$(runuser -u alice -- sh -c 'cd; claude plugin list' | grep -c brain-example@paas-example)" 1

# switching: a team (Team section, paas-team) and brains (Brains section) side by side, neither disturbs the other
T=/srv/teamy; mkdir -p $T/.claude-plugin $T/plugins/teamy-kit/.claude-plugin $T/plugins/teamy-kit/skills/handover
echo '{"name":"teamy","owner":{"name":"team y"},"plugins":[{"name":"teamy-kit","source":"./plugins/teamy-kit"}]}' > $T/.claude-plugin/marketplace.json
echo '{"name":"teamy-kit"}' > $T/plugins/teamy-kit/.claude-plugin/plugin.json
printf -- '---\nname: handover\ndescription: Shift handover notes\n---\nSteps.\n' > $T/plugins/teamy-kit/skills/handover/SKILL.md
git -C $T init -q -b main && git -C $T add -A && git -C $T commit -qm one && chmod -R a+rX $T
plist() { runuser -u alice -- sh -c 'cd; claude plugin list' 2>/dev/null; }
enabled() { plist | grep -A4 "$1" | grep -c 'enabled'; }
runuser -u alice -- sh -c "cd; paas-team add teamy $T" > /tmp/team-add.log 2>&1
runuser -u alice -- sh -c "cd; paas-team use teamy" > /tmp/team-use.log 2>&1
check "team on: its plugin enabled"         "$(enabled teamy-kit@teamy)" 1
check "team on: brains still enabled"       "$(enabled brain-example@paas-example) $(enabled ops@teamx)" "1 1"
runuser -u alice -- sh -c 'cd; paas-brain off example' >/dev/null
check "brain off: team untouched"           "$(enabled teamy-kit@teamy) $(plist | grep -c brain-example)" "1 0"
runuser -u alice -- sh -c 'cd; paas-brain on example' >/dev/null
runuser -u alice -- sh -c "cd; paas-team use none" > /tmp/team-none.log 2>&1
check "team off: brains still enabled"      "$(enabled brain-example@paas-example) $(enabled ops@teamx)" "1 1"
check "team off: its plugin not enabled"    "$(enabled teamy-kit@teamy)" 0
runuser -u alice -- sh -c "cd; paas-team use teamy" >/dev/null 2>&1
check "team back on, brains on"             "$(enabled teamy-kit@teamy) $(enabled brain-example@paas-example) $(enabled ops@teamx)" "1 1 1"
for i in 1 2 3; do runuser -u alice -- sh -c 'cd; paas-brain off ops; paas-brain on ops' >/dev/null 2>&1; done
check "brain off/on x3: one clean entry"    "$(plist | grep -c 'ops@teamx') $(enabled ops@teamx) $(grep -c 'brain teamx' $H/CLAUDE.md)" "1 1 2"
# the Brain tab's backend, as alice
cd /opt/paas/ui-tabs/paas-brain
runuser -u alice -- sh -c "cd /opt/paas/ui-tabs/paas-brain && HOME=/home/alice /opt/paas/ui/node/bin/node server.js" > /tmp/tab.out 2>&1 &
for i in $(seq 20); do grep -q ready /tmp/tab.out && break; sleep 0.5; done
TP=$(python3 -c "import json;print(json.loads(open('/tmp/tab.out').readline())['port'])")
check "tab: list"                           "$(curl -s 127.0.0.1:$TP/brains-list | python3 -c 'import json,sys;d=json.load(sys.stdin);print(d["root"], [b["name"]+":"+str(b["on"]) for b in d["brains"]])')" "False ['example:True', 'teamx:True']"
check "tab: show"                           "$(curl -s '127.0.0.1:'$TP'/brains-show?name=teamx' | python3 -c 'import json,sys;d=json.load(sys.stdin);print(len(d["plugins"]), d["plugins"][0]["skills"][0]["name"], d["tabs"])')" "2 triage ['teamx-board']"
check "tab: alice cannot add brains"        "$(curl -s -d '{"name":"x","url":"/srv/teamx"}' 127.0.0.1:$TP/brains-add | grep -c 'Only root')" 1
kill %1 2>/dev/null; cd /

# an update of the git brain: a third plugin; people get it at their next provision
mkdir -p $B/plugins/extra/.claude-plugin && echo '{"name":"extra"}' > $B/plugins/extra/.claude-plugin/plugin.json
python3 - $B/.claude-plugin/marketplace.json <<'EOP'
import json, sys
p = sys.argv[1]; m = json.load(open(p)); m["plugins"].append({"name": "extra", "source": "./plugins/extra"}); json.dump(m, open(p, "w"))
EOP
git -C $B add -A && git -C $B commit -qm two
check "paas-brain update"                   "$(paas-brain update teamx | grep -c updated)" 1
paas-user provision --all >/dev/null 2>&1
check "alice gets the new plugin"           "$(runuser -u alice -- sh -c 'cd; claude plugin list' | grep -c extra@teamx) $(has '"extra@teamx": true' $M)" "1 yes"

# sign-in through the gate: a first sign-in provisions with the defaults
useradd -m -G paas-users bob; echo "bob:$PW" | chpasswd
printf 'username=bob&password=%s' "$PW" > /tmp/bob.form
check "bob signs in"                        "$(curl -ks -c /tmp/bob.jar -o /tmp/bob.out -w %{http_code} -d @/tmp/bob.form https://127.0.0.1:3001/paas-gate/login)" 200
check "bob: default + required brains"      "$(python3 -c "import json;print(' '.join(sorted(json.load(open('/home/bob/.claude/paas-brains.json'))['on'])))")" "example teamx"

# the installer again, no flags: remembered, idempotent (with PyYAML it hands over to paas install, which writes
# /etc/paas/paas.yaml from install.conf and runs the installer); nothing changed, so no UI and not the gate restart
# (open chats stay connected and keep running)
cp /etc/paas/install.conf /tmp/install.conf.before
sleep 11   # the gate's update check (every 10 s) has seen bob's first start
PIDS=$(systemctl show -p MainPID --value paas-gate paas-ui@root paas-ui@bob | tr '\n' ' ')
sh /repo/install.sh > /tmp/install2.log 2>&1
check "install.sh again"                    "$? $(grep -c 'brains: example=' /tmp/install2.log)" "0 1"
check "second run restarts nothing"         "$(systemctl show -p MainPID --value paas-gate paas-ui@root paas-ui@bob | tr '\n' ' ')" "$PIDS"
check "UI files: a release, run hosts"      "$(readlink /opt/paas/ui | grep -c '^/opt/paas/ui-releases/') $(systemctl is-active paas-runner@root.socket paas-runner@bob.socket | sort -u)" "1 active"
check "alice keeps her brains"              "$(python3 -c "import json;print(' '.join(sorted(json.load(open('$H/paas-brains.json'))['on'])))")" "example teamx"
check "services after the second run"       "$(systemctl is-active paas-gate paas-ui@root | sort -u)" active

# paas.yaml from this install, then paas apply: the same settings, no installer run when nothing changed
if python3 -c 'import yaml' 2>/dev/null; then
  check "install.sh wrote paas.yaml"        "$(grep -c '^brains:' /etc/paas/paas.yaml) $(paas config import >/dev/null 2>&1; echo $?)" "1 1"
  paas apply > /tmp/paas-apply1.log 2>&1
  check "paas apply keeps install.conf"     "$?:$(grep -v '^#' /etc/paas/install.conf | tr -d "'" | sed 's/= */=/; s/ *$//' | tr -s ' ' | sort)" \
                                            "0:$(grep -v '^#' /tmp/install.conf.before | tr -d "'" | sed 's/= */=/; s/ *$//' | tr -s ' ' | sort)"
  paas apply > /tmp/paas-apply2.log 2>&1
  check "paas apply again skips installer"  "$? $(grep -c 'nothing changed' /tmp/paas-apply2.log)" "0 1"
  check "one timer: paas-apply"             "$(systemctl is-enabled paas-apply.timer) $(systemctl is-enabled paas-settings.timer >/dev/null 2>&1 && echo still || echo gone)" "enabled gone"
  check "paas apply --timer: no installer"  "$(paas apply --timer 2>&1 | grep -c '== installer')" "0"
  check "paas doctor config ok"             "$(paas doctor --json | python3 -c 'import json,sys; print(json.load(sys.stdin)["config"])')" "[]"
else echo "skip paas checks (no python3-pyyaml in the image)"; fi

# removing a brain
paas-brain remove example >/dev/null; paas-user provision --all >/dev/null 2>&1
check "removed brain off for everyone"      "$(has brain-example $H/settings.json) $(has brains/example $H/CLAUDE.md)" "no no"
check "secrets: API key, users' env"        "$(stat -c '%a %G' /etc/paas/api-key) $(stat -c %a /etc/paas/users/alice.env)" "640 paas-users 600"
[ $FAIL = 0 ] && echo "RESULT: all passed" || { echo "RESULT: FAILED"; journalctl -u paas-gate --no-pager | grep -iE "bob|provision" | tail -10; ls -la /home/bob/.claude 2>&1 | head; exit 1; }
EOS
