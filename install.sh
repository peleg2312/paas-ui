#!/bin/sh
# PaaS web UI on a RHEL 9 / Rocky 9 VM: one command, as root. Safe to re-run; an update is `git pull` and the same command.
#
#   sh install.sh [--brain <name>=<git url>]... [--default-brain <name>]... [--required-brain <name>]...
#                 [--groups "grp1,grp2"] [--people N] [--api-key-file F] [--git-host H --git-token-file F]
#                 [--library <folder with docs-library-*.part-*>] [--kit-upstream <model url>] [--no-kit]
#                 [--omp-url <LiteLLM url> --omp-model <id> [--omp-name L] [--omp-context N] [--omp-compat auto|deepseek|none]] [--no-omp]
#                 [--market-git <git url> [--market-branch B]]
#                 [--docs-port N] [--plain-http | --https] [--login-banner | --no-login-banner] [--sandbox on|off] [--claude] [--dry-run]
#
# What it sets up (nothing about any particular brain):
#   /opt/paas/ui            the web UI (ui/bundle), run once per person by systemd (paas-ui@<user>, 127.0.0.1 only)
#   /opt/paas/gate          the sign-in gate on https://<vm>:3001: Linux / AD password, then each person's own UI
#   /opt/paas/ui-tabs       the UI tabs every person gets (Brain, Marketplace, Reports, Schedule, Browser, Status, Help;
#                           Users and Settings for root)
#   /opt/paas/bin           paas-user (people), paas-brain (brains), paas-market, paas-team, paas-open, helpers
#   /opt/paas/tools         shared tools linked to ~/.claude/tools: decks, reports, the databases server, add-docs
#   /opt/paas/plugins       Claude Code plugins offered in the Marketplace (Chrome DevTools, UI UX Pro Max, code-graph ...)
#   /opt/paas/marketplace   the Marketplace: skills, agents, MCP servers and plugins people add; brains as sections
#   /opt/paas/library       the docs library searched by docs-local (empty unless --library, or filled by root / brains)
#   /opt/paas/brains/<name> the brains root added (any git repository with Claude Code content)
#   /etc/paas               settings and secrets: api-key, allowed-groups, users/, tls/, brains/, git/, install.conf
#   /etc/claude-code/managed-settings.json   API key helper, default model, required brains (the platform writes it;
#                           root's own additions: /etc/claude-code/managed-settings.d/*.json; see docs/SETTINGS.md)
#
# --brain NAME=URL     add a brain (cloned once; later runs pull it). Repeat for as many as you want.
# --default-brain NAME on for people who sign in for the first time.   --required-brain NAME  on for everyone, always.
# --brain-groups NAME=G1,G2  a team brain: only members of these Linux / AD groups see it; its default / required apply
#                      to them only (group names with spaces: paas-brain set NAME --groups "..." afterwards).
# --groups             directory (AD) groups whose members may sign in, besides the local group paas-users.
# --people N           people working at the same time (sizes each person's memory and CPU budget).
# --git-host H         with --git-token-file F: a token for every https repository on H (private brains).
# --market-git URL     keep the Marketplace in this git repository (e.g. https://gitlab.example/ai/marketplace.git, an
#                      empty project is fine), laid out as a Claude Code plugin marketplace: what people publish is
#                      committed and pushed as them, and anyone outside the VM adds it with /plugin marketplace add URL
#                      (omp: omp plugin marketplace add URL). Push access: --git-host H --git-token-file F with a token
#                      that may write there. --market-branch B: another branch than main. docs/MARKETPLACE-GIT.md
# --library DIR        install the documentation library from DIR (e.g. storage-mcp-servers/library: its .part-* files).
# --docs-port N        the docs service for laptops and other VMs (default 8443): the library and each team's knowledge
#                      over MCP (HTTPS, one token: /etc/paas/docs-token). --plain-http: it and the Marketplace for other
#                      VMs answer plain http (token still required); --https goes back.
# --claude             install the Claude Code in addons/claude-code even when one is installed (it is installed anyway
#                      when claude is missing); the older version stays in /opt/paas/claude for going back.
# --login-banner       the banner with a system card at every SSH / console login (--no-login-banner removes it).
# --sandbox on|off     Claude Code's Bash sandbox (bubblewrap) for everyone: Claude's shell commands write only in the
#                      person's home and /tmp and reach only the model gateway and git hosts (docs/SANDBOX.md). Off by default.
# paas-kit (addons/paas-kit: rtk shorter shell output, Headroom smaller model input, ast-grep) is installed too, for
# everyone; it needs python3.12 (dnf install python3.12). --kit-upstream URL: the model address Headroom forwards to,
# when it is not found by itself. --no-kit: leave it out (--kit brings it back).
# omp (addons/omp: the Oh My Pi coding agent, a second engine beside Claude Code) with a self-hosted model behind LiteLLM:
# --omp-url URL       LiteLLM's OpenAI-compatible address, e.g. http://litellm:4000/v1 (key: /etc/paas/api-key)
# --omp-model ID      the model id LiteLLM serves, e.g. deepseek-flash; --omp-name LABEL, --omp-context TOKENS (524288)
# --omp-compat MODE   DeepSeek wire settings in omp's models.yml: auto (when the model id says deepseek), deepseek, none
# --no-omp            leave it out (--omp brings it back). Needs addons/omp/bundle (sh addons/omp/build-bundle.sh). docs/OMP.md
# Flags are remembered in /etc/paas/install.conf, so later runs need none. Secrets are asked once when missing (with a
# terminal) or read from the --*-file flags; they are never printed.
set -eu
umask 022           # what this writes (units, drop-ins, /opt/paas) must never be writable by others, whatever the caller's umask
HERE=$(cd "$(dirname "$0")" && pwd -P)   # the real folder: run from /opt/paas/source (a link), the link below must not point at itself
# The usual way is paas (server/paas): one settings file, /etc/paas/paas.yaml (docs/ADMIN.md). Run with no flags, this
# hands over to `paas install`; paas then runs this script itself (PAAS_FROM_APPLY=1). Flags still work as before.
if [ $# = 0 ] && [ -z "${PAAS_FROM_APPLY:-}" ] && python3 -c 'import yaml' 2>/dev/null; then
  exec python3 "$HERE/server/paas" install
fi
P=/opt/paas
ETC=/etc/paas
CONF=$ETC/install.conf
DRY=0; BRAINS=""; DEFAULTS=""; REQUIRED=""; BRAIN_GROUPS=""; GROUPS_CSV=""; PEOPLE=""; API_KEY_FILE=""; GIT_HOST=""; GIT_TOKEN_FILE=""; LIBRARY=""; NO_KIT=""; KIT_UPSTREAM=""; DOCS_PORT=""; SCHEME=""; LOGIN_BANNER=""; SANDBOX=""; MARKET_GIT=""; MARKET_BRANCH=""; MARKET_SERVE=""
OMP_URL=""; OMP_MODEL=""; OMP_NAME=""; OMP_CONTEXT=""; OMP_COMPAT=""; NO_OMP=""
[ -f "$CONF" ] && . "$CONF"
while [ $# -gt 0 ]; do
  case "$1" in
    --brain) case "$2" in *=*) ;; *) echo "install: --brain wants <name>=<git url>"; exit 1 ;; esac
             n=${2%%=*}; kept=""; for x in $BRAINS; do case "$x" in "$n="*) ;; *) kept="${kept:+$kept }$x" ;; esac; done
             BRAINS="${kept:+$kept }$2"; shift 2 ;;
    --default-brain) DEFAULTS="$DEFAULTS $2"; shift 2 ;;
    --required-brain) REQUIRED="$REQUIRED $2"; shift 2 ;;
    --brain-groups) case "$2" in *=?*) ;; *) echo "install: --brain-groups wants <name>=<group>,<group>"; exit 1 ;; esac
             BRAIN_GROUPS="$BRAIN_GROUPS $2"; shift 2 ;;
    --groups) GROUPS_CSV=$(printf '%s' "$2" | tr 'A-Z' 'a-z' | sed 's/[[:blank:]]*,[[:blank:]]*/,/g; s/^[[:blank:]]*//; s/[[:blank:]]*$//'); shift 2 ;;   # AD names may have spaces
    --people) case "$2" in ''|*[!0-9]*) echo "install: --people wants a number"; exit 1 ;; esac; PEOPLE=$2; shift 2 ;;
    --api-key-file) API_KEY_FILE=$2; shift 2 ;;
    --git-host) GIT_HOST=$(printf '%s' "$2" | tr 'A-Z' 'a-z'); shift 2 ;;
    --git-token-file) GIT_TOKEN_FILE=$2; shift 2 ;;
    --market-git) MARKET_GIT=$2; shift 2 ;;
    --market-branch) MARKET_BRANCH=$2; shift 2 ;;
    --no-kit) NO_KIT=1; shift ;;
    --claude) CLAUDE_NEW=1; shift ;;
    --docs-port) case "$2" in ''|*[!0-9]*) echo "install: --docs-port wants a port number"; exit 1 ;; esac; DOCS_PORT=$2; shift 2 ;;
    --plain-http) SCHEME=http; shift ;;
    --https) SCHEME=https; shift ;;
    --login-banner) LOGIN_BANNER=1; shift ;;
    --no-login-banner) LOGIN_BANNER=0; shift ;;
    --sandbox) case "${2:-}" in on|off) SANDBOX=$2 ;; *) echo "install: --sandbox wants on or off"; exit 1 ;; esac; shift 2 ;;
    --kit) NO_KIT=""; shift ;;
    --kit-upstream) KIT_UPSTREAM=$2; shift 2 ;;
    --omp-url) OMP_URL=$2; shift 2 ;;
    --omp-model) OMP_MODEL=$2; shift 2 ;;
    --omp-name) OMP_NAME=$2; shift 2 ;;
    --omp-context) case "$2" in ''|*[!0-9]*) echo "install: --omp-context wants a number"; exit 1 ;; esac; OMP_CONTEXT=$2; shift 2 ;;
    --omp-compat) case "$2" in auto|deepseek|none) OMP_COMPAT=$2 ;; *) echo "install: --omp-compat wants auto, deepseek or none"; exit 1 ;; esac; shift 2 ;;
    --no-omp) NO_OMP=1; shift ;;
    --omp) NO_OMP=""; shift ;;
    --library) LIBRARY=$(cd "$2" && pwd) || { echo "install: --library: no folder $2"; exit 1; }; shift 2 ;;
    --dry-run) DRY=1; shift ;;
    -h|--help) sed -n '2,/^set -eu/{/^set -eu/!p;}' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "install: unknown option $1 (try --help)"; exit 1 ;;
  esac
done
say() { printf '\n== %s\n' "$*"; }
# group names one per line on stdin -> the numeric ids of those this VM knows (AD names may have spaces: "storage eng";
# ACLs by id never split or misread them)
gids_of() { sed 's/#.*//; s/[[:blank:]]*$//; s/^[[:blank:]]*//' | grep -v '^$' | grep -vix paas-users | while IFS= read -r g; do
  getent group "$g" 2>/dev/null | cut -d: -f3; done; }
allowed_gids() { [ -f "$ETC/allowed-groups" ] && gids_of < "$ETC/allowed-groups"; }
note() { printf '   %s\n' "$*"; }
TODO=""
FAILED=""   # optional add-ons whose install failed: named again in the last line
todo() { TODO="$TODO
 - $*"; }
FQ=$(hostname -f 2>/dev/null || hostname)
say "plan for $FQ"
note "brains: ${BRAINS:-none}  defaults:${DEFAULTS:- none}  required:${REQUIRED:- none}"
note "sign-in groups: paas-users${GROUPS_CSV:+,$GROUPS_CSV}  people at once: ${PEOPLE:-auto}"
[ -n "$NO_OMP" ] || [ -z "$OMP_URL" ] || note "omp: litellm/$OMP_MODEL at $OMP_URL"
[ "$DRY" = 0 ] || { echo; echo "dry run: nothing changed"; exit 0; }
[ "$(id -u)" = 0 ] || { echo "install: run as root"; exit 1; }

say "[1/11] packages"
MISSING=""
for c in git python3 openssl setfacl runuser systemctl; do command -v "$c" >/dev/null 2>&1 || MISSING="$MISSING $c"; done
[ -z "$MISSING" ] || { echo "missing:$MISSING  ->  dnf install git python3 openssl acl util-linux systemd"; exit 1; }
CLAUDE=$(command -v claude 2>/dev/null || true)
if [ -z "$CLAUDE" ] || [ -n "${CLAUDE_NEW:-}" ]; then   # Claude Code itself, offline, from addons/claude-code
  sh "$HERE/addons/claude-code/install.sh" | sed 's/^/   /' || todo "Claude Code did not install (see above)"
  CLAUDE=$(command -v claude 2>/dev/null || true)
fi
if [ -n "$CLAUDE" ]; then note "claude: $CLAUDE ($("$CLAUDE" --version 2>/dev/null | head -1))"
else todo "Claude Code is missing: sh addons/claude-code/install.sh"; fi
mkdir -p "$ETC"; chmod 755 "$ETC"
{ echo "# written by install.sh; run it again without flags to reuse these"
  for v in BRAINS DEFAULTS REQUIRED BRAIN_GROUPS GROUPS_CSV PEOPLE GIT_HOST LIBRARY NO_KIT KIT_UPSTREAM DOCS_PORT SCHEME LOGIN_BANNER SANDBOX MARKET_GIT MARKET_BRANCH MARKET_SERVE OMP_URL OMP_MODEL OMP_NAME OMP_CONTEXT OMP_COMPAT NO_OMP; do eval "printf '%s=%s\n' $v \"'\$$v'\""; done; } > "$CONF"
chmod 644 "$CONF"

say "[2/11] accounts group, folders, tools"
getent group paas-users >/dev/null || groupadd paas-users
mkdir -p "$P/bin" "$P/brains" "$P/teams" "$ETC/users" "$ETC/tls" "$ETC/brains" "$ETC/git" /etc/claude-code
chmod 755 "$P" "$P/bin" "$P/brains" "$ETC/brains" "$ETC/git"; chmod 700 "$ETC/users"
chgrp paas-users "$P/teams"; chmod 750 "$P/teams"            # team repositories (Brain tab, Team section; paas-team)
for t in paas-user paas-brain paas-omp paas-open paas-git-credential paas-git-login paas-model paas-ad; do install -m 755 "$HERE/server/$t" "$P/bin/$t"; done
install -d -m 750 -o root -g paas-users "$ETC/models"     # model profiles (paas-model): <name>.env, <name>.key, default
install -m 755 "$HERE/tools/claude-tools/paas-team" "$P/bin/paas-team"; ln -sfn "$P/bin/paas-team" /usr/local/bin/paas-team
install -m 755 "$HERE/tools/claude-tools/paas-library" "$P/bin/paas-library"
install -m 755 "$HERE/market/paas_market.py" "$P/bin/paas-market"; ln -sfn "$P/bin/paas-market" /usr/local/bin/paas-market
ln -sfn "$P/bin/paas-user" /usr/local/sbin/paas-user
install -m 755 "$HERE/server/paas" "$P/bin/paas"; ln -sfn "$P/bin/paas" /usr/local/sbin/paas   # one admin command, paas.yaml
ln -sfn "$P/bin/paas" /usr/local/bin/paas   # and for everyone (paas brain list, paas model use): sbin is not on every PATH
[ "$HERE" != "$P/source" ] && ln -sfn "$HERE" "$P/source"                                   # where paas apply finds these files again
ln -sfn "$P/bin/paas-brain" /usr/local/bin/paas-brain
ln -sfn "$P/bin/paas-omp" /usr/local/bin/paas-omp
ln -sfn "$P/bin/paas-open" /usr/local/bin/paas-open
printf '#!/bin/sh\n# apiKeyHelper for everyone'"'"'s Claude Code (managed settings): the key root keeps in /etc/paas/api-key\nexec head -n1 /etc/paas/api-key\n' > "$P/bin/paas-api-key"
chmod 755 "$P/bin/paas-api-key"
note "tools in $P/bin"
# sudo on RHEL / Rocky runs commands with its own PATH (secure_path /sbin:/bin:/usr/sbin:/usr/bin), without
# /usr/local/sbin and /usr/local/bin where paas, paas-user, paas-kit, claude and omp are: `sudo paas apply` and
# `sudo -u <name> omp` said "command not found". A sudoers drop-in adds those two root-owned folders to the end of the
# path sudo already uses (checked with visudo first; PAAS_SUDO_PATH=0 leaves sudo as it is).
SUDO_D=/etc/sudoers.d/50-paas-path
if [ "${PAAS_SUDO_PATH:-1}" != 0 ] && [ -d /etc/sudoers.d ] && command -v visudo >/dev/null 2>&1; then
  SP=$(grep -hE '^[[:space:]]*Defaults[[:space:]]+secure_path' /etc/sudoers /etc/sudoers.d/* 2>/dev/null | tail -1 \
       | sed -E 's/^[^=]*=[[:space:]]*//; s/^"//; s/"[[:space:]]*$//')
  case ":$SP:" in
    ::) rm -f "$SUDO_D" ;;                                     # no secure_path: sudo keeps the caller's PATH
    *) T=$(mktemp); NEW=$SP
       case ":$NEW:" in *:/usr/local/sbin:*) ;; *) NEW=$NEW:/usr/local/sbin ;; esac
       case ":$NEW:" in *:/usr/local/bin:*) ;; *) NEW=$NEW:/usr/local/bin ;; esac
       [ "$NEW" != "$SP" ] || { rm -f "$T"; T=""; }
       [ -z "$T" ] || printf '# paas install.sh: sudo finds paas, paas-kit, claude and omp (in /usr/local/sbin, /usr/local/bin)\nDefaults secure_path = %s\n' "$NEW" > "$T"
       if [ -z "$T" ]; then :                                   # it has both already
       elif visudo -cqf "$T" >/dev/null 2>&1; then install -m 440 -o root -g root "$T" "$SUDO_D"; note "sudo: $NEW ($SUDO_D)"
       else note "sudo: path not changed (visudo refused $NEW)"; fi
       [ -z "$T" ] || rm -f "$T" ;;
  esac
fi

say "[3/11] the web UI"
sh "$HERE/ui/install-ui.sh"
# Schedule tab clock for everyone (root timer, every minute): jobs run while nobody is signed in; the tab's own clock
# stays off while /etc/systemd/system/paas-schedule.timer exists. Model / spend cap VM-wide: /etc/paas/schedule.env
install -m 755 "$HERE/server/paas-schedule" "$P/bin/paas-schedule"
install -m 644 "$HERE/server/paas-schedule.service" "$HERE/server/paas-schedule.timer" /etc/systemd/system/
systemctl daemon-reload; systemctl enable -q --now paas-schedule.timer 2>/dev/null || true
rm -rf "$P/ui-tabs.new"; cp -R "$HERE/ui/tabs" "$P/ui-tabs.new"
find "$P/ui-tabs.new" -maxdepth 1 -type f -delete               # shared.js and the sync script are build-time only
find "$P/ui-tabs.new" -name 'test_*' -type f -delete             # the tabs' own tests stay in the repository
rm -rf "$P/ui-tabs"; mv "$P/ui-tabs.new" "$P/ui-tabs"; chmod -R a+rX "$P/ui-tabs"
# Chats tab: shared chats (docs/CHATS.md). People can write a share but not list the folder; each share is readable by
# the sign-in groups (paas-users, and the AD groups of --groups through ACLs) and only its owner may delete it
install -d -m 3730 -o root -g paas-users "$P/shared-chats"
if command -v setfacl >/dev/null 2>&1; then
  setfacl -m d:u::rw,d:g::r,d:o::-,d:m::r "$P/shared-chats"
  for g in $(printf '%s' "$GROUPS_CSV" | tr ',' '\n' | gids_of); do setfacl -m "g:$g:wx,d:g:$g:r" "$P/shared-chats"; done
else todo "setfacl missing (dnf install acl): AD groups cannot share chats yet"; fi
install -m 644 "$HERE/server/paas-ui@.service" "$HERE/server/paas-runner@.service" "$HERE/server/paas-runner@.socket" /etc/systemd/system/
# one resource budget per person (/etc/paas/limits.env): their UI, their run host (the chat engines) and everything those
# start share the slice paas-<name>.slice (paas-user writes it into each person's units); each unit is held to it too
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
for d in paas-ui@.service paas-runner@.service paas-.slice; do
  mkdir -p "/etc/systemd/system/$d.d"
  { echo "# written by install.sh from /etc/paas/limits.env (RAM ${RAM_MB} MB, ${CORES} cores, ${N} people)"
    case $d in *.slice) echo "# every paas-<name>.slice: one person's UI and run host together"; echo "[Slice]" ;; *) echo "[Service]" ;; esac
    echo "MemoryHigh=${PAAS_MEMORY_HIGH:-${HIGH_MB}M}"
    echo "MemoryMax=${PAAS_MEMORY_MAX:-$(( HIGH_MB + HIGH_MB / 2 ))M}"
    echo "CPUWeight=${PAAS_CPU_WEIGHT:-100}"
    echo "TasksMax=${PAAS_TASKS_MAX:-512}"; } > "/etc/systemd/system/$d.d/limits.conf"
done
[ ! -f /etc/systemd/system/paas-ui@.service.d/context.conf ] || cp /etc/systemd/system/paas-ui@.service.d/context.conf /etc/systemd/system/paas-runner@.service.d/   # paas user context: the engine reads it too
systemctl daemon-reload

say "[4/11] shared tools, plugins, docs library, Marketplace"
command -v setfacl >/dev/null 2>&1 || { echo "install: the acl package is required (dnf install acl)"; exit 1; }
swap() {   # swap <source dir> <name under /opt/paas>: copy beside, then rename in, so a failed copy keeps the old one
  rm -rf "$P/$2.new" "$P/$2.old"
  cp -R "$1" "$P/$2.new" || { rm -rf "$P/$2.new"; echo "install: copying $2 failed (disk full?); the installed one is kept"; exit 1; }
  [ ! -e "$P/$2" ] || mv "$P/$2" "$P/$2.old"
  mv "$P/$2.new" "$P/$2"; rm -rf "$P/$2.old"; chmod -R a+rX "$P/$2"
}
swap "$HERE/tools/claude-tools" tools
swap "$HERE/tools/look/banner" banner; swap "$HERE/tools/look/themes" themes     # the terminal look: banner, status line, theme
cat > /etc/profile.d/zz-paas-claude.sh <<'EOB'
# PaaS web UI: the banner inside `claude` for everyone (written by install.sh)
__paas_banner() {
  b=""; d=$PWD
  while [ -n "$d" ]; do
    [ -f "$d/.claude/banner/paas-banner.py" ] && { b="$d/.claude/banner/paas-banner.py"; break; }
    d=${d%/*}
  done
  [ -n "$b" ] || [ ! -f "$HOME/.claude/banner/paas-banner.py" ] || b="$HOME/.claude/banner/paas-banner.py"
  [ -n "$b" ] && python3 "$b" --announce "$1"
}
claude() {
  case "${1:-}" in ""|-*)
    case " $* " in *" -p "*|*" --print "*|*" -v "*|*" --version "*|*" -h "*|*" --help "*|*" --settings "*) ;;
      *) __f="${TMPDIR:-/tmp}/claude-paas-banner-$(id -u).json"
         __paas_banner "$__f" && set -- --settings "$__f" "$@" ;; esac ;;
  esac
  command claude "$@"
}
EOB
chmod 644 /etc/profile.d/zz-paas-claude.sh
cp "$HERE/tools/docs/docs_index.py" "$P/tools/docs_index.py"            # add-docs indexes with it
swap "$HERE/plugins" plugins
for s in "$P"/plugins/*/bin/setup-shared; do                          # a plugin's shared part (code-graph: its environment)
  [ -x "$s" ] && { PAAS_PLUGIN_VENVS="$P/plugin-venvs" "$s" >/dev/null 2>&1 || note "plugin setup: $s failed (each person builds their own on first use)"; }
done
DEVTOOLS_VENV=$P/devtools-venv sh "$HERE/tools/devtools/install-devtools.sh" >/dev/null 2>&1 && note "dev tools: $P/devtools-venv" || note "dev tools: skipped (python3.12 or wheels missing)"
[ ! -d "$P/devtools-venv" ] || chmod -R a+rX "$P/devtools-venv"
ln -sfn "$P/plugins/chrome-devtools/bin/run.sh" /usr/local/bin/paas-chrome   # Chrome on people's PCs (Browser tab)
[ -f "$ETC/chrome-blocked-hosts" ] || printf '# web pages Claude must never open in Chrome (Chrome DevTools plugin), one host per line, *.example.local allowed\n' > "$ETC/chrome-blocked-hosts"
# the docs library: --library installs a prebuilt one (its .part-* files); without one, an empty library that root,
# a brain or add-docs fills. The engine files are always the current ones.
mkdir -p "$P/library"
if [ -n "$LIBRARY" ] && [ -f "$LIBRARY/VERSION" ] && [ "$(cat "$LIBRARY/VERSION")" != "$(cat "$P/library/VERSION" 2>/dev/null)" ]; then
  T=$(mktemp -d /opt/paas/.lib.XXXXXX)
  if (cd "$LIBRARY" && cat docs-library-*.part-* | tar --no-same-owner -xzf - -C "$T") && [ -f "$T/docs-library/docs.db" ]; then
    rm -rf "$P/library.old"; mv "$P/library" "$P/library.old"; mv "$T/docs-library" "$P/library"; rm -rf "$T" "$P/library.old"
    note "docs library $(cat "$P/library/VERSION") from $LIBRARY"
  else rm -rf "$T"; todo "the docs library in $LIBRARY did not unpack (disk space?); the installed one is kept"; fi
fi
cp "$HERE/tools/docs/docs_index.py" "$HERE/tools/docs/docs_text.py" "$HERE/tools/docs/mcp_stdio.py" "$P/library/"
cp "$HERE/tools/docs/search_cli.py" "$P/library/search.py"
if [ ! -f "$P/library/docs.db" ]; then
  mkdir -p "$P/library/docs"; python3 "$P/library/docs_index.py" --docs "$P/library/docs" --db "$P/library/docs.db" >/dev/null \
    && echo local > "$P/library/VERSION" && note "docs library: your own documents only, none yet (Brain tab, add-docs, or --library)"
fi
chmod -R a+rX "$P/library"
# the Marketplace: the general skills and agents (market/), an MCP catalog (/etc/paas/mcp.json when root keeps one, else
# market/mcp.json), the plugins above, and every brain as its own section (paas-brain adds them)
MCP=$ETC/mcp.json; [ -f "$MCP" ] || MCP=$HERE/market/mcp.json
PAAS_MARKET="$P/marketplace" "$P/bin/paas-market" publish "$HERE/market" --mcp "$MCP" >/dev/null
mkdir -p "$P/marketplace/contrib"; chgrp -R paas-users "$P/marketplace"; chmod -R g+rX "$P/marketplace"; chmod 750 "$P/marketplace"; chmod 755 "$P/marketplace/contrib"
note "Marketplace: $(python3 -c "import json,sys; print(len(json.load(open(sys.argv[1]))))" "$P/marketplace/index.json" 2>/dev/null || echo '?') items + $(ls -d "$P"/plugins/*/ | wc -l) plugins"
# the Marketplace for other VMs: read-only HTTPS on 3443 with a token (paas-market connect https://<vm>:3443 <token> there)
getent passwd paas-market >/dev/null || useradd -r -M -d / -s /sbin/nologin paas-market
install -d -m 750 -o root -g paas-market "$ETC/market"
setfacl -m u:paas-market:rx "$P/marketplace" 2>/dev/null || true
[ -s "$ETC/market/token" ] || { umask 077; head -c 24 /dev/urandom | base64 | tr -d '/+=' > "$ETC/market/token"; umask 022; }
install -m 755 "$HERE/server/paas-market-serve.py" "$P/bin/paas-market-serve"
install -m 644 "$HERE/server/paas-market-serve.service" /etc/systemd/system/paas-market-serve.service
# the Marketplace in git (--market-git): root's clone everyone reads, synced every 10 min and right after each Publish
install -m 644 "$HERE/server/paas-market-git.service" "$HERE/server/paas-market-git.timer" "$HERE/server/paas-market-git.path" /etc/systemd/system/
systemctl daemon-reload 2>/dev/null || true

say "[5/11] who may sign in"
# from paas apply always (a group taken out of sign_in.groups must stop signing in); by hand only when --groups was given
if [ -n "$GROUPS_CSV" ] || [ ! -f "$ETC/allowed-groups" ] || [ -n "${PAAS_FROM_APPLY:-}" ]; then
  { echo "# groups whose members may sign in (one per line; local or AD groups); root always may"; echo paas-users
    printf '%s\n' "$GROUPS_CSV" | tr ',' '\n' | grep -v '^$' | grep -vx paas-users || true; } > "$ETC/allowed-groups"
fi
chmod 644 "$ETC/allowed-groups"
grep -v '^#' "$ETC/allowed-groups" | sed 's/#.*//; s/[[:blank:]]*$//; s/^[[:blank:]]*//' | grep -v '^$' | grep -vix paas-users > "$ETC/.groups-check" || true
while IFS= read -r g; do
  if getent group "$g" >/dev/null 2>&1; then note "group $g: known"
  else note "group $g: UNKNOWN here"; todo "group '$g' is unknown on this VM: check its spelling in sign_in.groups, then: paas ad test"; fi
done < "$ETC/.groups-check"; rm -f "$ETC/.groups-check"

say "[6/11] the model gateway (LiteLLM) key"
if [ -n "$API_KEY_FILE" ]; then      # given: stored, replacing an earlier key (rotation)
  k=$(head -n1 "$API_KEY_FILE" 2>/dev/null | tr -d '[:space:]')
  if [ -n "$k" ]; then
    ( umask 077; printf '%s\n' "$k" > "$ETC/api-key.new" ) && chown root:paas-users "$ETC/api-key.new" && chmod 640 "$ETC/api-key.new" \
      && mv -f "$ETC/api-key.new" "$ETC/api-key" && note "stored from $API_KEY_FILE (replaces any earlier key)"
  else todo "--api-key-file $API_KEY_FILE is empty or unreadable: the key in $ETC/api-key was left as it was"; fi
elif [ -s "$ETC/api-key" ]; then note "already set ($ETC/api-key; to replace it: --api-key-file F)"
elif [ -t 0 ]; then
  printf '   the model gateway (LiteLLM) key (not shown; Enter to skip): '; stty -echo 2>/dev/null || true; IFS= read -r k; stty echo 2>/dev/null || true; echo
  k=$(printf '%s' "$k" | tr -d '[:space:]'); [ -z "$k" ] || printf '%s\n' "$k" > "$ETC/api-key"
fi
[ -f "$ETC/api-key" ] || : > "$ETC/api-key"
[ -s "$ETC/api-key" ] || todo "put the model gateway (LiteLLM) key into $ETC/api-key (one line), or pass --api-key-file"
chown root:paas-users "$ETC/api-key"; chmod 640 "$ETC/api-key"
# --- Bash sandbox (--sandbox on|off, docs/SANDBOX.md): bubblewrap + socat from the VM's RHEL repo, then a real test as an
# unprivileged account; managed_settings.py writes or removes its "sandbox" block (PAAS_SANDBOX). Not working: left off.
SB=off
if [ "$SANDBOX" = on ]; then
  command -v bwrap >/dev/null 2>&1 && command -v socat >/dev/null 2>&1 || dnf -y -q --setopt=retries=0 --setopt=timeout=15 install bubblewrap socat >/dev/null 2>&1 || true
  if ! command -v bwrap >/dev/null 2>&1 || ! command -v socat >/dev/null 2>&1; then
    todo "Bash sandbox left off: bubblewrap / socat missing (dnf install bubblewrap socat from the RHEL 9 BaseOS / AppStream media), then run this again"
  elif ! runuser -u nobody -- bwrap --ro-bind / / --dev /dev --proc /proc --unshare-all true 2>/dev/null; then
    todo "Bash sandbox left off: bwrap cannot create a namespace (sysctl user.max_user_namespaces must be > 0; see docs/SANDBOX.md)"
  else SB=on; note "Bash sandbox: on (bwrap $(bwrap --version 2>/dev/null | awk '{print $2}'))"; fi
fi
PAAS_SANDBOX=$SB PAAS_SANDBOX_HOSTS="$GIT_HOST" python3 "$HERE/server/managed_settings.py" /etc/claude-code/managed-settings.json "$P"
# Claude Code's window for the gateway's model: 512K by default (DeepSeek V4.1 Flash; omp gets the same, --omp-context).
# Set once, the first time this install sees no window: `paas-user context <tokens>|default` or Users > Settings change
# it later and stay changed (the marker keeps this line from putting it back).
if [ ! -f "$ETC/.context-default" ]; then
  if [ -z "$("$P/bin/paas-user" context --json 2>/dev/null | python3 -c 'import json,sys; print(json.load(sys.stdin).get("tokens") or "")' 2>/dev/null)" ]; then
    "$P/bin/paas-user" context 524288 >/dev/null && note "Claude Code context window: 524288 tokens (paas user context to change)"
  fi
  : > "$ETC/.context-default"
fi
# settings drift: paas-settings checks every person against the layers (VM, team brain, model, omp) and re-applies;
# it re-runs the platform's managed-settings writer on a copy to find VM pieces that went missing (docs/SETTINGS.md)
install -m 755 "$HERE/server/managed_settings.py" "$P/bin/paas-managed-settings"
install -m 755 "$HERE/server/paas-settings" "$P/bin/paas-settings"; ln -sfn "$P/bin/paas-settings" /usr/local/bin/paas-settings
mkdir -p /etc/claude-code/managed-settings.d; chmod 755 /etc/claude-code/managed-settings.d   # root's own managed additions

say "[7/11] git access for private brains"
if [ -n "$GIT_HOST" ] && [ -n "$GIT_TOKEN_FILE" ]; then
  head -n1 "$GIT_TOKEN_FILE" | "$P/bin/paas-user" git-token "$GIT_HOST" >/dev/null && note "token for every repository on $GIT_HOST: stored"
elif [ -n "$GIT_HOST" ]; then
  if [ -s "$ETC/git/$GIT_HOST.token" ]; then note "token for $GIT_HOST: already stored"
  elif [ -t 0 ]; then "$P/bin/paas-user" git-token "$GIT_HOST" >/dev/null && note "token for $GIT_HOST: stored"
  else todo "paas-user git-token $GIT_HOST   (a token that can read the brains' repositories)"; fi
else note "no --git-host: public or local brains only (paas user git-token <host> adds a token later)"; fi
# the people who may sign in read the API key and git tokens through ACLs (an AD account is in no local group)
for g in $(allowed_gids || true); do
  setfacl -m "g:$g:r" "$ETC/api-key" 2>/dev/null || true
  for d in "$P/marketplace" "$P/teams" "$P/plugin-sources"; do [ -d "$d" ] && setfacl -R -m "g:$g:rX" -m "d:g:$g:rX" "$d" 2>/dev/null || true; done
  for tf in "$ETC"/git/*.token; do [ -f "$tf" ] && setfacl -m "g:$g:r" "$tf" 2>/dev/null || true; done
done
# the model profiles and keys (/etc/paas/models) and the brains' settings (/etc/paas/brains/*.env, e.g. MCP tokens):
# readable by the same groups, or directory accounts send an empty key to the model and no token to the MCP servers
"$P/bin/paas-model" fix-acl 2>/dev/null || true
"$P/bin/paas-brain" env-acl 2>/dev/null || true
# the VM's brains pulled every hour, so people's brains stay in step with git (each pull kept in pulls.json: the Brain
# tab and the Users tab show it)
install -m 644 "$HERE/server/paas-brain-update.service" "$HERE/server/paas-brain-update.timer" /etc/systemd/system/
systemctl daemon-reload; systemctl enable -q --now paas-brain-update.timer 2>/dev/null || true

# the Marketplace in git (--market-git): push access is the token stored above for its host (or paas-user git-token
# <host>/<group>/<project>.git for that repository alone); people on the VM need no git account of their own
if [ -n "$MARKET_GIT" ]; then
  if PAAS_MARKET="$P/marketplace" "$P/bin/paas-market" git setup "$MARKET_GIT" ${MARKET_BRANCH:+--branch "$MARKET_BRANCH"} </dev/null >/dev/null 2>"$ETC/market/git-setup.log"
  then note "Marketplace in git: $MARKET_GIT (outside the VM: /plugin marketplace add $MARKET_GIT)"
  else todo "Marketplace in git: $(tail -n1 "$ETC/market/git-setup.log")   (fix it, then: paas market git sync)"; fi
fi

say "[8/11] brains"
for b in $BRAINS; do
  n=${b%%=*}; u=${b#*=}
  if [ -d "$P/brains/$n" ]; then set -- update "$n"; else set -- add "$n" "$u"; fi
  if out=$("$P/bin/paas-brain" "$@" 2>&1); then printf '%s\n' "$out" | sed 's/^/   /'
  else printf '%s\n' "$out" | sed 's/^/   /'; todo "brain $n: $1 failed (url, network, or a token: paas user git-token <host>)"; fi
done
for n in $DEFAULTS; do [ -d "$P/brains/$n" ] && "$P/bin/paas-brain" set "$n" --default >/dev/null && note "$n: default"; done
for n in $REQUIRED; do [ -d "$P/brains/$n" ] && "$P/bin/paas-brain" set "$n" --required >/dev/null && note "$n: required"; done
for x in $BRAIN_GROUPS; do n=${x%%=*}; [ -d "$P/brains/$n" ] && "$P/bin/paas-brain" set "$n" --groups "${x#*=}" >/dev/null && note "$n: for groups ${x#*=}"; done
"$P/bin/paas-brain" managed
[ -n "$("$P/bin/paas-brain" list 2>/dev/null | grep -v '^no brains')" ] || note "no brains yet: add one with --brain <name>=<git url>, paas brain add, or root's Brain tab"

say "[9/11] the sign-in gate"
sh "$HERE/server/install-gate.sh" | sed 's/^/   /'

if [ -f "$ETC/tls/paas-ui.crt" ]; then
  cp "$ETC/tls/paas-ui.crt" "$P/paas-ui.crt"; chmod 644 "$P/paas-ui.crt"   # the public certificate, for hooks that verify TLS
  cp "$ETC/tls/paas-ui.crt" "$ETC/tls/paas-ui.key" "$ETC/market/"
  [ "${SCHEME:-https}" = http ] && echo PAAS_MARKET_TLS=0 > "$ETC/market/market.env" || echo PAAS_MARKET_TLS=1 > "$ETC/market/market.env"
  chown root:paas-market "$ETC/market"/*; chmod 640 "$ETC/market"/*
  if [ "$MARKET_SERVE" = 0 ]; then           # paas.yaml: off once the Marketplace is in git (other VMs add the git url)
    systemctl disable -q --now paas-market-serve 2>/dev/null || true
    note "Marketplace server on 3443: off (other VMs and laptops add the Marketplace's git url)"
  else
    systemctl daemon-reload; systemctl enable -q paas-market-serve; systemctl restart paas-market-serve
    if command -v firewall-cmd >/dev/null 2>&1 && firewall-cmd --state >/dev/null 2>&1; then firewall-cmd -q --permanent --add-port=3443/tcp && firewall-cmd -q --reload; fi
    note "Marketplace for other VMs: ${SCHEME:-https}://$FQ:3443 (token: cat $ETC/market/token)"
  fi
  # the docs service for laptops and other VMs: the library and every team's knowledge over MCP, one token for everyone
  [ -s "$ETC/docs-token" ] || { umask 077; head -c 24 /dev/urandom | base64 | tr -d '/+=' > "$ETC/docs-token"; umask 022; }
  chown root:paas-market "$ETC/docs-token"; chmod 640 "$ETC/docs-token"
  DPORT=${DOCS_PORT:-8443}
  TLSARGS="--tls-cert $ETC/market/paas-ui.crt --tls-key $ETC/market/paas-ui.key"; [ "${SCHEME:-https}" = http ] && TLSARGS=""
  printf 'PAAS_DOCS_PORT=%s\nPAAS_DOCS_REFRESH=10\nPAAS_DOCS_TLS_ARGS=%s\n' "$DPORT" "$TLSARGS" > "$ETC/docs.env"; chmod 644 "$ETC/docs.env"
  mkdir -p "$P/libraries"; chmod 755 "$P/libraries"
  setfacl -R -m u:paas-market:rX "$P/teams" "$P/library" "$P/libraries" 2>/dev/null || true
  find "$P/teams" "$P/library" "$P/libraries" -type d -exec setfacl -m d:u:paas-market:rX {} + 2>/dev/null || true
  for tf in "$ETC"/git/*.token; do [ -f "$tf" ] && setfacl -m u:paas-market:r "$tf" 2>/dev/null || true; done   # it pulls the team repositories
  install -m 644 "$HERE/server/paas-docs.service" "$HERE/server/paas-brain-docs.service" "$HERE/server/paas-brain-docs.timer" /etc/systemd/system/
  systemctl daemon-reload; systemctl enable -q paas-docs; systemctl restart paas-docs; systemctl enable -q --now paas-brain-docs.timer 2>/dev/null || true
  if command -v firewall-cmd >/dev/null 2>&1 && firewall-cmd --state >/dev/null 2>&1; then firewall-cmd -q --permanent --add-port="$DPORT/tcp" && firewall-cmd -q --reload; fi
  DOCS_URL="${SCHEME:-https}://$FQ:$DPORT/mcp"
  PAAS_MARKET="$P/marketplace" PAAS_TEAMS="$P/teams" "$P/bin/paas-market" setup-docs "$DOCS_URL" < "$ETC/docs-token" >/dev/null 2>&1 || true   # docs-http items
  note "docs service for laptops and other VMs: $DOCS_URL (token: cat $ETC/docs-token)"
fi
# the login banner: a system card at every SSH / console login (--login-banner; --no-login-banner removes it)
if [ "$LOGIN_BANNER" = 1 ]; then sh "$HERE/tools/look/login-banner.sh" >/dev/null 2>&1 && note "login banner: on"
elif [ "$LOGIN_BANNER" = 0 ]; then sh "$HERE/tools/look/login-banner.sh" --remove >/dev/null 2>&1 || true; fi

say "[10/11] paas-kit (rtk, Headroom, ast-grep)"
if [ -n "$NO_KIT" ]; then note "left out (--no-kit)"
elif ! command -v python3.12 >/dev/null 2>&1; then note "needs python3.12"; todo "dnf install -y python3.12, then run this again for paas-kit (rtk, Headroom)"
else
  set --; [ -z "$KIT_UPSTREAM" ] || set -- --upstream "$KIT_UPSTREAM"
  if sh "$HERE/addons/paas-kit/install.sh" "$@" > /tmp/paas-kit-install.log 2>&1; then
    tail -4 /tmp/paas-kit-install.log | sed 's/^/   /'
  else tail -6 /tmp/paas-kit-install.log | sed 's/^/   /'; note "paas-kit: FAILED"; FAILED="${FAILED:+$FAILED, }paas-kit"; todo "paas-kit: see /tmp/paas-kit-install.log (model address: --kit-upstream https://<the model address Claude uses>)"; fi
fi

say "[10b/11] omp (second engine, self-hosted model via LiteLLM)"
if [ -n "$NO_OMP" ]; then note "left out (--no-omp)"
elif ! ls "$HERE"/addons/omp/bundle/omp-*.part-* >/dev/null 2>&1; then note "no bundle"; todo "omp: build addons/omp/bundle (sh addons/omp/build-bundle.sh, with internet), then run this again with --omp-url/--omp-model"
elif [ -z "$OMP_URL" ] || [ -z "$OMP_MODEL" ]; then note "not set up"; todo "omp: run this again with --omp-url <LiteLLM url, e.g. http://litellm:4000/v1> --omp-model <model id> (docs/OMP.md)"
else
  set -- --url "$OMP_URL" --model "$OMP_MODEL"
  [ -z "$OMP_NAME" ] || set -- "$@" --name "$OMP_NAME"; [ -z "$OMP_CONTEXT" ] || set -- "$@" --context "$OMP_CONTEXT"
  [ -z "$OMP_COMPAT" ] || set -- "$@" --compat "$OMP_COMPAT"
  if sh "$HERE/addons/omp/install.sh" "$@" > /tmp/paas-omp-install.log 2>&1; then sed 's/^/   /' /tmp/paas-omp-install.log
  else tail -6 /tmp/paas-omp-install.log | sed 's/^/   /'; note "omp: FAILED"; FAILED="${FAILED:+$FAILED, }omp"
    todo "omp FAILED: it is not installed or not updated; see /tmp/paas-omp-install.log, fix it, then run this again"; fi
fi

say "[11/11] people"
command -v restorecon >/dev/null 2>&1 && restorecon -R "$P" "$ETC" 2>/dev/null || true
chmod -R a+rx "$P/bin" "$P/ui/node/bin" 2>/dev/null || true
"$P/bin/paas-user" add root >/dev/null && note "root: its UI behind the gate"
# every account re-provisioned, 4 at a time: provision writes only the person's own home and files named after them
# (the shared parts are made by mkdir -p / flock), so different people do not touch the same files
grep -l '^SERVER_PORT=' "$ETC"/users/*.env 2>/dev/null | sed 's|.*/||; s|\.env$||' | xargs -r -P4 -I{} sh -c \
  '"$1" provision "$2" >/dev/null || echo "   note: $2 skipped (account not found or provisioning failed); the others continue" >&2' sh "$P/bin/paas-user" {}
note "every account re-provisioned (tabs, brains)"
install -m 644 "$HERE/server/paas-settings.service" "$HERE/server/paas-apply.service" "$HERE/server/paas-apply.timer" /etc/systemd/system/
systemctl disable -q --now paas-settings.timer 2>/dev/null || true; rm -f /etc/systemd/system/paas-settings.timer   # paas-apply.timer does it now
systemctl daemon-reload; systemctl enable -q --now paas-apply.timer 2>/dev/null || todo "systemctl enable --now paas-apply.timer"
# nightly backup (paas backup --homes, last 7 in /var/backups/paas), daily disk clean-up (/etc/paas/cleanup.env) and
# a journal of at most 1 GB
install -m 755 "$HERE/server/paas-cleanup" "$P/bin/paas-cleanup"
install -m 644 "$HERE/server/paas-backup.service" "$HERE/server/paas-backup.timer" "$HERE/server/paas-cleanup.service" "$HERE/server/paas-cleanup.timer" /etc/systemd/system/
[ -f "$ETC/cleanup.env" ] || printf '# paas-cleanup (daily): days to keep; 0 keeps them for ever\nREPORT_DAYS=90\nSHARED_CHAT_DAYS=180\nTMP_DAYS=7\n' > "$ETC/cleanup.env"
mkdir -p /etc/systemd/journald.conf.d
# (no cmp: diffutils is not on a minimal RHEL 9)
if [ "$(sha256sum < "$HERE/server/journald-paas.conf")" != "$(sha256sum 2>/dev/null < /etc/systemd/journald.conf.d/paas.conf)" ]; then
  install -m 644 "$HERE/server/journald-paas.conf" /etc/systemd/journald.conf.d/paas.conf
  systemctl restart systemd-journald 2>/dev/null || true
fi
systemctl daemon-reload; systemctl enable -q --now paas-backup.timer paas-cleanup.timer 2>/dev/null || todo "systemctl enable --now paas-backup.timer paas-cleanup.timer"
note "nightly backup into /var/backups/paas (last 7), daily clean-up ($ETC/cleanup.env)"
SD=$("$P/bin/paas-settings" check --all --json 2>/dev/null | python3 -c 'import json,sys; r=json.load(sys.stdin); print(sum(1 for p in r["people"].values() if p["items"]) + (1 if r["vm"] else 0))' 2>/dev/null || echo "?")
note "settings: ${SD} with differences from what root manages (paas doctor; paas-apply.timer fixes it every 15 min)"
# the people's UIs onto this version, without ending anyone's chat: an instance restarts only if it runs older UI files
# (a new ui/bundle) or older unit settings, and only if no claude / omp of that person is running right now; the others
# restart by themselves once their engine stops (the gate retries every 10 s). Nothing changed: nothing restarts.
US=$(cat /etc/systemd/system/paas-ui@.service /etc/systemd/system/paas-runner@.service /etc/systemd/system/paas-runner@.socket \
  /etc/systemd/system/paas-ui@.service.d/*.conf /etc/systemd/system/paas-runner@.service.d/*.conf /etc/systemd/system/paas-.slice.d/*.conf 2>/dev/null | sha256sum | cut -c1-16)
if [ "$US" != "$(cat "$ETC/.ui-units.sum" 2>/dev/null || true)" ]; then
  mkdir -p /run/paas/restart-pending
  for f in "$ETC"/users/*.env; do [ -f "$f" ] && touch "/run/paas/restart-pending/$(basename "$f" .env)"; done
  echo "$US" > "$ETC/.ui-units.sum"
fi
RF=$("$P/bin/paas-user" refresh --all 2>&1 || true)
note "web UIs: $(printf '%s\n' "$RF" | grep -c 'restarted') restarted on this version, $(printf '%s\n' "$RF" | grep -c 'busy') waiting for a running chat to end"

GP=$(sed -n 's/^GATE_PORT=//p' "$ETC/gate.env" 2>/dev/null | head -1); GP=${GP:-3001}
echo
echo "done. Sign in: https://$FQ:$GP (a Linux or directory account in an allowed group; root always)."
echo "Add people: paas user add <name>   (or root's Users tab).  Add brains: paas brain add <name> <git url>   (or root's Brain tab)."
echo "Settings: /etc/paas/paas.yaml, then paas apply   (paas config import writes it from this install; paas doctor checks)"
echo "Update later: git pull && paas apply"
[ -z "$TODO" ] || { echo; echo "left for you:$TODO"; }
# optional add-ons that failed: one last line that says so (the rest of the VM works, so the exit code stays 0, like
# any other item left for you; paas apply and paas upgrade go on)
[ -z "$FAILED" ] || { echo; echo "FAILED: $FAILED did not install (the rest is installed; see \"left for you\" above)"; }
