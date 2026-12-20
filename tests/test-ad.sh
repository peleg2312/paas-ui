#!/bin/sh
# Active Directory sign-in, end to end (docs/AD-SIGN-IN.md): a real AD domain controller (Samba AD DC, LDAPS with its
# own CA) and a Rocky Linux 9 VM with systemd, installed by `paas install --config` from a paas.yaml with ad: in it.
# paas installs sssd and writes its settings (not joined: LDAPS + a service account; the DC given as name=IP, so
# /etc/hosts too), then people sign in through the gate with
# their bare AD name: in an allowed group (directly, through a nested group, with a space in its name) yes; in none,
# a wrong password or a disabled account no. CORP\name and name@domain are taken too. Needs docker and the internet
# (dnf for sssd; the DC image from Docker Hub). Passwords are random and never printed.
#   GIT_PREFIX  optional: a folder with bin/git, for an image without git (as in test-install.sh)
#   sh tests/test-ad.sh
set -eu
ROOT=$(cd "$(dirname "$0")/.." && pwd)
NET=paas-ad-test; DC=paas-ad-dc; C=paas-ad-vm
I=${TEST_IMAGE:-geerlingguy/docker-rockylinux9-ansible:latest}
DCI=${DC_IMAGE:-instantlinux/samba-dc:latest}
cleanup() { docker rm -f $C $DC >/dev/null 2>&1 || true; docker network rm $NET >/dev/null 2>&1 || true; rm -rf "$SEC"; }
SEC=$(mktemp -d); trap cleanup EXIT
docker rm -f $C $DC >/dev/null 2>&1 || true; docker network rm $NET >/dev/null 2>&1 || true
docker network create $NET >/dev/null
pw() { printf '%sAa1!' "$(openssl rand -hex 10)"; }
for u in samba-admin-password svc-paas alice bob carol dave erin; do pw > "$SEC/$u"; done
chmod 755 "$SEC"; chmod 644 "$SEC"/*

echo "== the domain controller (corp.test)"
docker run -d --name $DC --hostname dc1 --network $NET --network-alias dc1.corp.test --privileged \
  -e REALM=corp.test -e WORKGROUP=CORP -e NETBIOS_NAME=DC1 -v "$SEC:/run/secrets:ro" "$DCI" >/dev/null
for i in $(seq 90); do docker exec $DC sh -c 'test -f /var/lib/samba/private/tls/ca.pem && samba-tool user list' >/dev/null 2>&1 && break; sleep 2; done
docker exec -i $DC sh -s <<'EOS' 2>&1 | grep -v -e deprecated -e '^$' | sed 's/^/   /'
set -e
st() { samba-tool "$@" > /tmp/st.out 2>&1 || { cat /tmp/st.out; exit 1; }; grep -v deprecated /tmp/st.out || true; }
for u in svc-paas alice bob carol dave erin; do st user create $u "$(cat /run/secrets/$u)"; done
st user disable erin
st group add AI-Users; st group add "Storage Eng"; st group add Storage-Leads
st group addmembers AI-Users alice,erin
st group addmembers "Storage Eng" bob
st group addmembers Storage-Leads carol
st group addmembers "Storage Eng" Storage-Leads
EOS
DCIP=$(docker inspect -f "{{(index .NetworkSettings.Networks \"$NET\").IPAddress}}" $DC)
docker cp $DC:/var/lib/samba/private/tls/ca.pem "$SEC/corp-ca.pem"; chmod 644 "$SEC/corp-ca.pem"

echo "== the VM"
EXTRA=""; [ -z "${GIT_PREFIX:-}" ] || EXTRA="-v $GIT_PREFIX:$GIT_PREFIX:ro -e GIT_PREFIX=$GIT_PREFIX"
# shellcheck disable=SC2086
docker run -d --name $C --platform linux/amd64 --network $NET --privileged --cgroupns=host -v /sys/fs/cgroup:/sys/fs/cgroup:rw \
  -v "$ROOT:/repo:ro" -v "$SEC:/lab:ro" -e DCIP="$DCIP" $EXTRA $I /usr/lib/systemd/systemd >/dev/null
docker exec -i $C bash -s <<'EOS'
set -u
for i in $(seq 30); do systemctl is-system-running 2>/dev/null | grep -Eq 'running|degraded' && break; sleep 1; done
FAIL=0
check() { if [ "$2" = "$3" ]; then echo "ok   $1"; else echo "FAIL $1: got '$2', want '$3'"; FAIL=1; fi; }
if [ -n "${GIT_PREFIX:-}" ]; then cp -a "$GIT_PREFIX" /opt/gitenv && chmod -R a+rX /opt/gitenv && ln -sf /opt/gitenv/bin/git /usr/local/bin/git; fi
command -v git >/dev/null || dnf -y -q install git >/dev/null
python3 -c 'import yaml' 2>/dev/null || dnf -y -q install python3-pyyaml >/dev/null
mkdir -p /etc/paas/secrets; chmod 750 /etc/paas/secrets; cp /lab/svc-paas /etc/paas/secrets/ad-bind; chmod 600 /etc/paas/secrets/ad-bind
cp /lab/corp-ca.pem /root/corp-ca.pem
cat > /root/paas.yaml <<YAML
site:
  people_at_once: 4
sign_in:
  groups: [paas-users, AI-Users, Storage Eng]
ad:
  domain: corp.test
  servers: [dc1.corp.test=$DCIP]
  bind_user: svc-paas
  bind_password: ad-bind
  ca: /root/corp-ca.pem
addons: {kit: false, headroom: false, rtk: false, schedule: true, sandbox: false, login_banner: false}
YAML
python3 /repo/server/paas install --config /root/paas.yaml > /tmp/install.log 2>&1; rc=$?
grep -A8 '== ad:' /tmp/install.log | sed 's/^/   /'; tail -8 /tmp/install.log | sed 's/^/   /'
check "paas install --config (with ad:) exits 0" $rc 0
# container only: logind leaves su hanging in its optional pam_systemd step (as in test-gate.sh); authselect wrote these
sed -i '/pam_systemd/d' /etc/pam.d/system-auth /etc/pam.d/password-auth
check "sssd.conf root 600, the password not in the log" "$(stat -c %a%U /etc/sssd/sssd.conf) $(grep -c -F "$(cat /lab/svc-paas)" /tmp/install.log)" "600root 0"
check "/etc/hosts has the DC" "$(grep -c "^$DCIP[[:space:]]dc1.corp.test" /etc/hosts)" 1
check "authselect sssd" "$(authselect current -r | cut -d' ' -f1)" sssd
check "allowed-groups has the AD groups" "$(grep -v '^#' /etc/paas/allowed-groups | tr '\n' ',')" "paas-users,ai-users,storage eng,"
check "paas doctor: sssd active" "$(paas doctor | grep -c 'sssd.service *active')" 1
check "the VM sees alice by her bare name" "$(getent passwd alice | cut -d: -f1,6,7)" "alice:/home/alice:/bin/bash"
check "ALICE is the same account" "$(id -un ALICE 2>/dev/null)" alice
check "carol in storage eng through storage-leads" "$(id -nG carol | tr ' ' '\n' | grep -c -x -e eng -e storage)" 2
check "a group with a space resolves" "$(getent group 'storage eng' | cut -d: -f1)" "storage eng"
paas ad test carol > /tmp/t1.log 2>&1; rc=$?
check "paas ad test carol: all good" "$rc $(tail -1 /tmp/t1.log)" "0 all good"
paas ad test dave > /tmp/t2.log 2>&1; rc=$?
check "paas ad test dave: not allowed" "$rc $(grep -c 'FAIL dave may sign in' /tmp/t2.log)" "1 1"
cat /lab/bob | paas ad test 'CORP\bob' --password > /tmp/t3.log 2>&1
check "paas ad test CORP\\bob --password" "$(grep -c "ok   bob's password against AD: accepted" /tmp/t3.log)" 1
[ $FAIL = 0 ] || { tail -60 /tmp/install.log; cat /tmp/t1.log; journalctl -u sssd -n 30 --no-pager; }

G=https://127.0.0.1:3001
signin() { printf 'username=%s&password=%s' "$1" "$(cat /lab/$2 2>/dev/null || echo "$2")" > /tmp/f; curl -ks -o /tmp/out -w %{http_code} -d @/tmp/f $G/paas-gate/login; rm -f /tmp/f; }
check "sign-in page names the domain" "$(curl -ks $G/ | grep -c 'Sign in with your corp.test account')" 1
check "alice (AI-Users) signs in"            "$(signin alice alice)" 200
check "her home was made"                   "$(stat -c %U /home/alice)" alice
check "CORP\\alice signs in"                "$(signin 'CORP%5Calice' alice)" 200
check "alice@corp.test signs in"            "$(signin 'alice%40corp.test' alice)" 200
check "bob (Storage Eng, with a space)"     "$(signin bob bob)" 200
check "carol (nested group)"                "$(signin carol carol)" 200
check "dave (in no sign-in group): 401"     "$(signin dave dave)" 401
check "bob, wrong password: 401"            "$(signin bob wrong-password)" 401
check "erin (disabled in AD): 401"          "$(signin erin erin)" 401
check "no AD password in the gate log"      "$(journalctl -u paas-gate | grep -c -F -e "$(cat /lab/alice)" -e "$(cat /lab/bob)")" 0
# ad: off takes paas's files away again
paas config set ad off >/dev/null && paas apply > /tmp/off.log 2>&1 || cat /tmp/off.log
check "ad: off removes sssd.conf and the hosts lines" "$([ -e /etc/sssd/sssd.conf ] && echo kept || echo gone) $(grep -c dc1.corp.test /etc/hosts)" "gone 0"
[ $FAIL = 0 ] && echo "RESULT: all passed" || { echo "RESULT: FAILED"; journalctl -u paas-gate -n 30 --no-pager; journalctl -u sssd -n 30 --no-pager; exit 1; }
EOS
