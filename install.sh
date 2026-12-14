#!/bin/sh
# PaaS web UI on a RHEL 9 / Rocky 9 VM: one command, as root. Safe to re-run; an update is `git pull` and the same command.
#
#   sh install.sh [--brain <name>=<git url>]... [--default-brain <name>]... [--required-brain <name>]...
#                 [--groups "grp1,grp2"] [--people N] [--api-key-file F] [--git-host H --git-token-file F] [--dry-run]
#
# What it sets up (nothing about any particular brain):
#   /opt/paas/ui            the web UI (ui/bundle), run once per person by systemd (paas-ui@<user>, 127.0.0.1 only)
#   /opt/paas/gate          the sign-in gate on https://<vm>:3001: Linux / AD password, then each person's own UI
#   /opt/paas/ui-tabs       the UI tabs every person gets (Brain, Reports, Schedule, Browser, Status, Help; Users for root)
#   /opt/paas/bin           paas-user (people), paas-brain (brains), paas-open, the git credential helper, the API key helper
#   /opt/paas/brains/<name> the brains root added (any git repository with Claude Code content)
#   /etc/paas               settings and secrets: api-key, allowed-groups, users/, tls/, brains/, git/, install.conf
#   /etc/claude-code/managed-settings.json   API key helper, default model, required brains
#
# --brain NAME=URL     add a brain (cloned once; later runs pull it). Repeat for as many as you want.
# --default-brain NAME on for people who sign in for the first time.   --required-brain NAME  on for everyone, always.
# --groups             directory (AD) groups whose members may sign in, besides the local group paas-users.
# --people N           people working at the same time (sizes each person's memory and CPU budget).
# --git-host H         with --git-token-file F: a token for every https repository on H (private brains).
# Flags are remembered in /etc/paas/install.conf, so later runs need none. Secrets are asked once when missing (with a
# terminal) or read from the --*-file flags; they are never printed.
set -eu
HERE=$(cd "$(dirname "$0")" && pwd)
P=/opt/paas
ETC=/etc/paas
CONF=$ETC/install.conf
DRY=0; BRAINS=""; DEFAULTS=""; REQUIRED=""; GROUPS_CSV=""; PEOPLE=""; API_KEY_FILE=""; GIT_HOST=""; GIT_TOKEN_FILE=""
[ -f "$CONF" ] && . "$CONF"
while [ $# -gt 0 ]; do
  case "$1" in
    --brain) case "$2" in *=*) ;; *) echo "install: --brain wants <name>=<git url>"; exit 1 ;; esac
             n=${2%%=*}; kept=""; for x in $BRAINS; do case "$x" in "$n="*) ;; *) kept="${kept:+$kept }$x" ;; esac; done
             BRAINS="${kept:+$kept }$2"; shift 2 ;;
    --default-brain) DEFAULTS="$DEFAULTS $2"; shift 2 ;;
    --required-brain) REQUIRED="$REQUIRED $2"; shift 2 ;;
    --groups) GROUPS_CSV=$(printf '%s' "$2" | tr 'A-Z' 'a-z' | tr -d ' '); shift 2 ;;
    --people) case "$2" in ''|*[!0-9]*) echo "install: --people wants a number"; exit 1 ;; esac; PEOPLE=$2; shift 2 ;;
    --api-key-file) API_KEY_FILE=$2; shift 2 ;;
    --git-host) GIT_HOST=$(printf '%s' "$2" | tr 'A-Z' 'a-z'); shift 2 ;;
    --git-token-file) GIT_TOKEN_FILE=$2; shift 2 ;;
    --dry-run) DRY=1; shift ;;
    -h|--help) sed -n '2,/^set -eu/{/^set -eu/!p;}' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "install: unknown option $1 (try --help)"; exit 1 ;;
  esac
done
say() { printf '\n== %s\n' "$*"; }
note() { printf '   %s\n' "$*"; }
TODO=""
todo() { TODO="$TODO
 - $*"; }
FQ=$(hostname -f 2>/dev/null || hostname)
say "plan for $FQ"
note "brains: ${BRAINS:-none}  defaults:${DEFAULTS:- none}  required:${REQUIRED:- none}"
note "sign-in groups: paas-users${GROUPS_CSV:+,$GROUPS_CSV}  people at once: ${PEOPLE:-auto}"
[ "$DRY" = 0 ] || { echo; echo "dry run: nothing changed"; exit 0; }
[ "$(id -u)" = 0 ] || { echo "install: run as root"; exit 1; }

say "[1/9] packages"
MISSING=""
for c in git python3 openssl setfacl runuser systemctl; do command -v "$c" >/dev/null 2>&1 || MISSING="$MISSING $c"; done
[ -z "$MISSING" ] || { echo "missing:$MISSING  ->  dnf install git python3 openssl acl util-linux systemd"; exit 1; }
CLAUDE=$(command -v claude 2>/dev/null || true)
[ -n "$CLAUDE" ] && note "claude: $CLAUDE" || { note "claude: not found"; todo "install Claude Code for everyone (e.g. npm install -g @anthropic-ai/claude-code), then run this again"; }
mkdir -p "$ETC"; chmod 755 "$ETC"
{ echo "# written by install.sh; run it again without flags to reuse these"
  for v in BRAINS DEFAULTS REQUIRED GROUPS_CSV PEOPLE GIT_HOST; do eval "printf '%s=%s\n' $v \"'\$$v'\""; done; } > "$CONF"
chmod 644 "$CONF"

say "[2/9] accounts group, folders, tools"
getent group paas-users >/dev/null || groupadd paas-users
mkdir -p "$P/bin" "$P/brains" "$ETC/users" "$ETC/tls" "$ETC/brains" "$ETC/git" /etc/claude-code
chmod 755 "$P" "$P/bin" "$P/brains" "$ETC/brains" "$ETC/git"; chmod 700 "$ETC/users"
for t in paas-user paas-brain paas-open paas-git-credential; do install -m 755 "$HERE/server/$t" "$P/bin/$t"; done
ln -sfn "$P/bin/paas-user" /usr/local/sbin/paas-user
ln -sfn "$P/bin/paas-brain" /usr/local/bin/paas-brain
ln -sfn "$P/bin/paas-open" /usr/local/bin/paas-open
printf '#!/bin/sh\n# apiKeyHelper for everyone'"'"'s Claude Code (managed settings): the key root keeps in /etc/paas/api-key\nexec head -n1 /etc/paas/api-key\n' > "$P/bin/paas-api-key"
chmod 755 "$P/bin/paas-api-key"
note "tools in $P/bin"

say "[3/9] the web UI"
sh "$HERE/ui/install-ui.sh"
rm -rf "$P/ui-tabs.new"; cp -R "$HERE/ui/tabs" "$P/ui-tabs.new"
find "$P/ui-tabs.new" -maxdepth 1 -type f -delete               # shared.js and the sync script are build-time only
rm -rf "$P/ui-tabs"; mv "$P/ui-tabs.new" "$P/ui-tabs"; chmod -R a+rX "$P/ui-tabs"
install -m 644 "$HERE/server/paas-ui@.service" /etc/systemd/system/paas-ui@.service
# one resource budget per person: their UI and everything it starts live in its cgroup (/etc/paas/limits.env)
[ -z "$PEOPLE" ] || { [ -f "$ETC/limits.env" ] && sed -i "s/^PAAS_PEOPLE=.*/PAAS_PEOPLE=$PEOPLE/" "$ETC/limits.env" || printf 'PAAS_PEOPLE=%s\n' "$PEOPLE" > "$ETC/limits.env"; }
RAM_MB=$(awk '/MemTotal/ {print int($2/1024)}' /proc/meminfo); CORES=$(nproc 2>/dev/null || echo 2)
[ -f "$ETC/limits.env" ] || cat > "$ETC/limits.env" <<EOL
# People expected to work at the same time; the per-person memory budget is (RAM - 3 GB) / PAAS_PEOPLE, at least 1.5 GB.
PAAS_PEOPLE=$(( CORES * 2 > 6 ? CORES * 2 : 6 ))
# Fixed values instead (systemd sizes): PAAS_MEMORY_HIGH=2G  PAAS_MEMORY_MAX=3G  PAAS_CPU_WEIGHT=100  PAAS_TASKS_MAX=512
EOL
. "$ETC/limits.env"
N=${PAAS_PEOPLE:-4}; [ "$N" -ge 1 ] || N=1
HIGH_MB=$(( (RAM_MB - 3072) / N )); [ "$HIGH_MB" -ge 1536 ] || HIGH_MB=1536
mkdir -p /etc/systemd/system/paas-ui@.service.d
cat > /etc/systemd/system/paas-ui@.service.d/limits.conf <<EOL
# written by install.sh from /etc/paas/limits.env (RAM ${RAM_MB} MB, ${CORES} cores, ${N} people)
[Service]
MemoryHigh=${PAAS_MEMORY_HIGH:-${HIGH_MB}M}
MemoryMax=${PAAS_MEMORY_MAX:-$(( HIGH_MB + HIGH_MB / 2 ))M}
CPUWeight=${PAAS_CPU_WEIGHT:-100}
TasksMax=${PAAS_TASKS_MAX:-512}
EOL
systemctl daemon-reload

say "[4/9] who may sign in"
if [ -n "$GROUPS_CSV" ] || [ ! -f "$ETC/allowed-groups" ]; then
  { echo "# groups whose members may sign in (one per line; local or AD groups); root always may"; echo paas-users
    printf '%s\n' "$GROUPS_CSV" | tr ',' '\n' | grep -v '^$' | grep -vx paas-users || true; } > "$ETC/allowed-groups"
fi
chmod 644 "$ETC/allowed-groups"
for g in $(grep -v '^#' "$ETC/allowed-groups" | grep -v '^$' | grep -vx paas-users || true); do
  getent group "$g" >/dev/null 2>&1 && note "group $g: known" || { note "group $g: UNKNOWN here"; todo "join the VM to the directory (realm join), or fix the group name in $ETC/allowed-groups"; }
done

say "[5/9] the API key"
if [ -s "$ETC/api-key" ]; then note "already set ($ETC/api-key)"
elif [ -n "$API_KEY_FILE" ]; then head -n1 "$API_KEY_FILE" > "$ETC/api-key"; note "stored from $API_KEY_FILE"
elif [ -t 0 ]; then
  printf '   Anthropic API key (not shown; Enter to skip): '; stty -echo 2>/dev/null || true; IFS= read -r k; stty echo 2>/dev/null || true; echo
  k=$(printf '%s' "$k" | tr -d '[:space:]'); [ -z "$k" ] || printf '%s\n' "$k" > "$ETC/api-key"
fi
[ -f "$ETC/api-key" ] || : > "$ETC/api-key"
[ -s "$ETC/api-key" ] || todo "put the Anthropic API key into $ETC/api-key (one line), or pass --api-key-file"
chown root:paas-users "$ETC/api-key"; chmod 640 "$ETC/api-key"
python3 "$HERE/server/managed_settings.py" /etc/claude-code/managed-settings.json "$P"

say "[6/9] git access for private brains"
if [ -n "$GIT_HOST" ] && [ -n "$GIT_TOKEN_FILE" ]; then
  head -n1 "$GIT_TOKEN_FILE" | "$P/bin/paas-user" git-token "$GIT_HOST" >/dev/null && note "token for every repository on $GIT_HOST: stored"
elif [ -n "$GIT_HOST" ]; then
  if [ -s "$ETC/git/$GIT_HOST.token" ]; then note "token for $GIT_HOST: already stored"
  elif [ -t 0 ]; then "$P/bin/paas-user" git-token "$GIT_HOST" >/dev/null && note "token for $GIT_HOST: stored"
  else todo "paas-user git-token $GIT_HOST   (a token that can read the brains' repositories)"; fi
else note "no --git-host: public or local brains only (paas-user git-token <host> adds a token later)"; fi
# the people who may sign in read the API key and git tokens through ACLs (an AD account is in no local group)
for g in $(grep -v '^#' "$ETC/allowed-groups" | grep -v '^$' | grep -vx paas-users || true); do
  getent group "$g" >/dev/null 2>&1 || continue
  setfacl -m "g:$g:r" "$ETC/api-key" 2>/dev/null || true
  for tf in "$ETC"/git/*.token; do [ -f "$tf" ] && setfacl -m "g:$g:r" "$tf" 2>/dev/null || true; done
done

say "[7/9] brains"
for b in $BRAINS; do
  n=${b%%=*}; u=${b#*=}
  if [ -d "$P/brains/$n" ]; then set -- update "$n"; else set -- add "$n" "$u"; fi
  if out=$("$P/bin/paas-brain" "$@" 2>&1); then printf '%s\n' "$out" | sed 's/^/   /'
  else printf '%s\n' "$out" | sed 's/^/   /'; todo "brain $n: $1 failed (url, network, or a token: paas-user git-token <host>)"; fi
done
for n in $DEFAULTS; do [ -d "$P/brains/$n" ] && "$P/bin/paas-brain" set "$n" --default >/dev/null && note "$n: default"; done
for n in $REQUIRED; do [ -d "$P/brains/$n" ] && "$P/bin/paas-brain" set "$n" --required >/dev/null && note "$n: required"; done
"$P/bin/paas-brain" managed
[ -n "$("$P/bin/paas-brain" list 2>/dev/null | grep -v '^no brains')" ] || note "no brains yet: add one with --brain <name>=<git url>, paas-brain add, or root's Brain tab"

say "[8/9] the sign-in gate"
sh "$HERE/server/install-gate.sh" | sed 's/^/   /'

say "[9/9] people"
command -v restorecon >/dev/null 2>&1 && restorecon -R "$P" "$ETC" 2>/dev/null || true
chmod -R a+rx "$P/bin" "$P/ui/node/bin" 2>/dev/null || true
"$P/bin/paas-user" add root >/dev/null && note "root: its UI behind the gate"
"$P/bin/paas-user" provision --all >/dev/null && note "every account re-provisioned (tabs, brains)"
systemctl try-restart 'paas-ui@*' 2>/dev/null || true

GP=$(sed -n 's/^GATE_PORT=//p' "$ETC/gate.env" 2>/dev/null | head -1); GP=${GP:-3001}
echo
echo "done. Sign in: https://$FQ:$GP (a Linux or directory account in an allowed group; root always)."
echo "Add people: paas-user add <name>   (or root's Users tab).  Add brains: paas-brain add <name> <git url>   (or root's Brain tab)."
echo "Update later: git pull && sh install.sh"
[ -z "$TODO" ] || { echo; echo "left for you:$TODO"; }
