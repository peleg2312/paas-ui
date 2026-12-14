#!/bin/sh
# Claude Code (the claude command) for everyone on the VM, offline: the Linux x86_64 binary packed in this folder.
#   sh addons/claude-code/install.sh           install VERSION into /opt/paas/claude/<version>, link /usr/local/bin/claude
# install.sh runs it when claude is missing, or with --claude (replace an older one). Other versions stay in place until
# removed by hand, so going back is one link. Refresh this copy on a machine with internet: sh addons/claude-code/fetch.sh
set -eu
HERE=$(cd "$(dirname "$0")" && pwd)
[ "$(id -u)" = 0 ] || { echo "claude-code: run as root"; exit 1; }
case "$(uname -s)-$(uname -m)" in Linux-x86_64) ;; *) echo "claude-code: this copy is for Linux x86_64"; exit 1 ;; esac
V=$(cat "$HERE/VERSION"); D=/opt/paas/claude/$V
mkdir -p /opt/paas/claude
if [ ! -x "$D/claude" ]; then
  T=$(mktemp -d /opt/paas/claude/.new.XXXXXX)
  cat "$HERE"/claude-"$V"-linux-x64.gz.part-* > "$T/claude-$V-linux-x64.gz"
  (cd "$T" && sha256sum -c "$HERE/SHA256SUMS" >/dev/null) || { rm -rf "$T"; echo "claude-code: checksum mismatch"; exit 1; }
  gunzip "$T/claude-$V-linux-x64.gz"
  mkdir -p "$D"; mv "$T/claude-$V-linux-x64" "$D/claude"; rm -rf "$T"
  chmod 755 "$D/claude"; chmod -R a+rX /opt/paas/claude
  command -v restorecon >/dev/null 2>&1 && restorecon -R /opt/paas/claude 2>/dev/null || true
fi
ln -sfn "$D/claude" /usr/local/bin/claude
echo "claude-code: $("$D/claude" --version 2>/dev/null || echo "$V") at /usr/local/bin/claude"
