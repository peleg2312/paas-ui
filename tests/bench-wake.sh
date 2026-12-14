#!/bin/sh
# How long a person waits after the idle stop: their instance is stopped (as the gate's idle sweep does), then the
# page, the API and the chat WebSocket are timed through the gate, 5 rounds. Rocky Linux 9 + systemd in docker,
# set up like tests/test-gate.sh.   sh tests/bench-wake.sh
set -eu
ROOT=$(cd "$(dirname "$0")/.." && pwd)
C=paas-wake-bench
docker rm -f $C >/dev/null 2>&1 || true
I=${TEST_IMAGE:-geerlingguy/docker-rockylinux9-ansible:latest}
docker run -d --name $C --platform linux/amd64 --privileged --cgroupns=host -v /sys/fs/cgroup:/sys/fs/cgroup:rw \
  -v "$ROOT:/repo:ro" $I /usr/lib/systemd/systemd >/dev/null
trap 'docker rm -f $C >/dev/null 2>&1' EXIT
docker exec -i $C bash -s <<'EOS'
set -u
for i in $(seq 30); do systemctl is-system-running 2>/dev/null | grep -Eq 'running|degraded' && break; sleep 1; done
sed -i '/pam_systemd/d' /etc/pam.d/system-auth /etc/pam.d/password-auth
sh /repo/ui/install-ui.sh >/tmp/install-ui.log 2>&1 || { tail -20 /tmp/install-ui.log; exit 1; }
sh /repo/server/install-gate.sh >/tmp/install-gate.log 2>&1 || { tail -20 /tmp/install-gate.log; exit 1; }
P=$(openssl rand -hex 12); useradd -m -G paas-users peleg; echo "peleg:$P" | chpasswd
printf 'username=peleg&password=%s' "$P" > /tmp/f
G=https://127.0.0.1:3001
curl -ks -c /tmp/jar -o /tmp/out -d @/tmp/f $G/paas-gate/login >/dev/null
T=$(sed -n "s/.*localStorage.setItem('auth-token', \"\([^\"]*\)\").*/\1/p" /tmp/out)
COOKIE=$(awk '$6 == "paas_gate" { print "paas_gate=" $7 }' /tmp/jar)
cat > /tmp/ws.js <<'EOF'
const WebSocket = require('/opt/paas/ui/app/node_modules/ws');
const t0 = Date.now();
const ws = new WebSocket(process.argv[2], { headers: { cookie: process.argv[3] }, rejectUnauthorized: false });
ws.on('open', () => { console.log(Date.now() - t0); process.exit(0); });
ws.on('error', () => { console.log('error'); process.exit(1); });
setTimeout(() => { console.log('timeout'); process.exit(1); }, 90000);
EOF
ms() { echo $(( ($(date +%s%N) - $1) / 1000000 )); }
echo "round  page(ms)  api(ms)  ws(ms)  [warm: page api ws]"
for r in 1 2 3 4 5; do
  systemctl stop paas-ui@peleg; sleep 1
  t=$(date +%s%N); curl -ks -b /tmp/jar -o /dev/null -H 'accept: text/html' $G/; page=$(ms $t)
  t=$(date +%s%N); curl -ks -b /tmp/jar -o /dev/null -H "Authorization: Bearer $T" $G/api/projects; api=$(ms $t)
  systemctl stop paas-ui@peleg; sleep 1
  wsc=$(/opt/paas/ui/node/bin/node /tmp/ws.js "wss://127.0.0.1:3001/ws?token=$T" "$COOKIE")
  t=$(date +%s%N); curl -ks -b /tmp/jar -o /dev/null -H 'accept: text/html' $G/; wp=$(ms $t)
  t=$(date +%s%N); curl -ks -b /tmp/jar -o /dev/null -H "Authorization: Bearer $T" $G/api/projects; wa=$(ms $t)
  ww=$(/opt/paas/ui/node/bin/node /tmp/ws.js "wss://127.0.0.1:3001/ws?token=$T" "$COOKIE")
  echo "$r      $page      $api      $wsc      [$wp $wa $ww]"
done
echo "-- gate log"; journalctl -u paas-gate --no-pager -o short-precise | grep -E "starting|stopping" | tail -4
echo "-- instance start (systemd)"; journalctl -u paas-ui@peleg --no-pager -o short-precise | grep -E "Started|Starting|Ready" | tail -4
EOS
