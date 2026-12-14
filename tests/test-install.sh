#!/bin/sh
# End-to-end test of install.sh on Rocky Linux 9 with systemd (a container): the platform with two brains of different
# shapes (a folder brain, default; a git brain that is a plugin marketplace, required), people switching brains on and
# off, a brain that brings its own UI tab, an update of a brain, a second run of the installer, and sign-ins through the
# gate. Needs docker, the UI bundle in ui/bundle, and on the host:
#   CLAUDE_PKG  a folder with node_modules/.bin/claude (npm install --prefix <dir> @anthropic-ai/claude-code)
#   GIT_PREFIX  optional: a folder with bin/git, for an image without git (mounted at the same path)
#   sh tests/test-install.sh
set -eu
ROOT=$(cd "$(dirname "$0")/.." && pwd)
C=paas-install-test
I=${TEST_IMAGE:-geerlingguy/docker-rockylinux9-ansible:latest}     # Rocky 9 with systemd
: "${CLAUDE_PKG:?set CLAUDE_PKG to a folder with node_modules/.bin/claude}"
docker rm -f $C >/dev/null 2>&1 || true
EXTRA=""; [ -z "${GIT_PREFIX:-}" ] || EXTRA="-v $GIT_PREFIX:$GIT_PREFIX:ro -e GIT_PREFIX=$GIT_PREFIX"
# shellcheck disable=SC2086
docker run -d --name $C --platform linux/amd64 --privileged --cgroupns=host -v /sys/fs/cgroup:/sys/fs/cgroup:rw \
  -v "$ROOT:/repo:ro" -v "$CLAUDE_PKG:/opt/claude-pkg:ro" $EXTRA $I /usr/lib/systemd/systemd >/dev/null
trap 'docker rm -f $C >/dev/null 2>&1' EXIT
docker exec -i $C bash -s <<'EOS'
set -u
for i in $(seq 30); do systemctl is-system-running 2>/dev/null | grep -Eq 'running|degraded' && break; sleep 1; done
# container only: logind leaves su hanging in its optional pam_systemd session step (a VM is fine)
sed -i '/pam_systemd/d' /etc/pam.d/system-auth /etc/pam.d/password-auth
[ -z "${GIT_PREFIX:-}" ] || ln -sf "$GIT_PREFIX/bin/git" /usr/local/bin/git
ln -sf /opt/claude-pkg/node_modules/.bin/claude /usr/local/bin/claude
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
  --api-key-file /tmp/key --people 4 > /tmp/install.log 2>&1
check "install.sh exits 0"                  "$?" 0
tail -12 /tmp/install.log
check "gate running"                        "$(systemctl is-active paas-gate)" active
check "root's UI running"                   "$(systemctl is-active paas-ui@root)" active
M=/etc/claude-code/managed-settings.json
check "managed: API key helper"             "$(has '"apiKeyHelper": "/opt/paas/bin/paas-api-key"' $M)" yes
check "managed: required brain's plugins"   "$(has '"ops@teamx": true' $M) $(has '"guard@teamx": true' $M)" "yes yes"
check "brains on the VM"                    "$(paas-brain list | awk '{print $1 $2}' | tr '\n' ' ')" "onexample onteamx "
check "brain files readable by paas-users"  "$(stat -c %G /opt/paas/brains/teamx)" paas-users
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
check "alice: the platform tabs, no Users"  "$(ls /home/alice/.claude-code-ui/plugins | grep -cE '^paas-(brain|help|reports|schedule|status|browser)$') $(ls /home/alice/.claude-code-ui/plugins | grep -c paas-users)" "6 0"
check "alice: required brain stays on"      "$(runuser -u alice -- sh -c 'cd; paas-brain off teamx' 2>&1 | grep -c required)" 1
runuser -u alice -- sh -c 'cd; paas-brain off example' >/dev/null
check "alice: example off"                  "$(has brain-example $H/settings.json) $(has brains/example $H/CLAUDE.md) $(runuser -u alice -- sh -c 'cd; claude plugin list' | grep -c brain-example)" "no no 0"
check "alice: off survives a provision"     "$(paas-user provision alice >/dev/null; python3 -c "import json;print(' '.join(sorted(json.load(open('$H/paas-brains.json'))['on'])))")" teamx
runuser -u alice -- sh -c 'cd; paas-brain on example' >/dev/null
check "alice: example on again"             "$(runuser -u alice -- sh -c 'cd; claude plugin list' | grep -c brain-example@paas-example)" 1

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

# the installer again, no flags: remembered, idempotent
sh /repo/install.sh > /tmp/install2.log 2>&1
check "install.sh again"                    "$? $(grep -c 'brains: example=' /tmp/install2.log)" "0 1"
check "alice keeps her brains"              "$(python3 -c "import json;print(' '.join(sorted(json.load(open('$H/paas-brains.json'))['on'])))")" "example teamx"
check "services after the second run"       "$(systemctl is-active paas-gate paas-ui@root | sort -u)" active

# removing a brain
paas-brain remove example >/dev/null; paas-user provision --all >/dev/null 2>&1
check "removed brain off for everyone"      "$(has brain-example $H/settings.json) $(has brains/example $H/CLAUDE.md)" "no no"
check "secrets: API key, users' env"        "$(stat -c '%a %G' /etc/paas/api-key) $(stat -c %a /etc/paas/users/alice.env)" "640 paas-users 600"
[ $FAIL = 0 ] && echo "RESULT: all passed" || { echo "RESULT: FAILED"; journalctl -u paas-gate --no-pager | grep -iE "bob|provision" | tail -10; ls -la /home/bob/.claude 2>&1 | head; exit 1; }
EOS
