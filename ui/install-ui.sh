#!/bin/sh
# The web UI's files (CloudCLI, branded; offline bundle from build/build-bundle.sh) into /opt/paas/ui. Run as root by
# install.sh; safe to re-run: unpacks only when the bundle changed. The per-user services run it (server/paas-ui@.service).
#   sh ui/install-ui.sh            (UI_DIR to install elsewhere)
set -eu
HERE=$(cd "$(dirname "$0")" && pwd)
B=$HERE/bundle
DST=${UI_DIR:-/opt/paas/ui}
[ -f "$B/VERSION" ] && ls "$B"/paas-ui-*.part-* >/dev/null 2>&1 || { echo "ui: no bundle in $B (ui/build/build-bundle.sh)"; exit 1; }
case "$(uname -s)-$(uname -m)" in
  Linux-x86_64) ;;
  *) echo "ui: the bundle is for Linux x86_64, not $(uname -s)-$(uname -m)"; exit 1 ;;
esac
V=$(cat "$B/VERSION")
# a new build keeps the same VERSION, so the bundle's checksum decides whether to unpack it
if [ "$(cat "$B/SHA256SUMS")" != "$(cat "$DST/.bundle-sum" 2>/dev/null || true)" ]; then
  echo "installing web UI $V into $DST..."
  TMP=$(mktemp -d)
  cat "$B"/paas-ui-"$V".tar.gz.part-* > "$TMP/ui.tar.gz"
  (cd "$TMP" && mv ui.tar.gz "paas-ui-$V.tar.gz" && sha256sum -c "$B/SHA256SUMS" >/dev/null) || { echo "ui: checksum mismatch"; rm -rf "$TMP"; exit 1; }
  tar -xzf "$TMP/paas-ui-$V.tar.gz" -C "$TMP"
  find "$TMP/paas-ui" -name '._*' -type f -delete
  rm -rf "$DST"; mkdir -p "$(dirname "$DST")"; mv "$TMP/paas-ui" "$DST"; rm -rf "$TMP"
  cp "$B/SHA256SUMS" "$DST/.bundle-sum"
  # compiled code kept for the old files (NODE_COMPILE_CACHE in paas-ui@.service): never read again, so dropped
  find /var/cache/paas-ui -mindepth 2 -delete 2>/dev/null || true
  # unpacked under /tmp and moved: the files keep /tmp's SELinux label, which systemd may not execute (RHEL 9 enforcing)
  command -v restorecon >/dev/null 2>&1 && restorecon -R "$DST" 2>/dev/null || true
  chmod -R a+rx "$DST/node/bin" 2>/dev/null || true   # every file there is a program
fi
# user names may start with a digit (AD accounts such as 897xxx): the bundled sign-in check (built before that rule changed)
# is widened in place, on every run, so an installed bundle gets it without being rebuilt; a no-op once it has the new rule
# Bypass for every account emulated by the UI (Claude in default mode, every approval allowed by the UI, the read-only
# guard's asks included: bypass never prompts); brand.py does it for new builds, this for an installed one
CR="$DST/app/dist-server/server/modules/providers/list/claude/claude-runtime.provider.js"
[ ! -f "$CR" ] || python3 - "$CR" <<'EOP'
import sys
p = sys.argv[1]; s = open(p).read(); o = s
s = s.replace("if (sdkOptions.permissionMode === 'bypassPermissions' && process.getuid?.() === 0) {",
              "if (sdkOptions.permissionMode === 'bypassPermissions') {")
s = s.replace("TOOLS_REQUIRING_INTERACTION.has(toolName) || (guardAsk && (!bypass || /^Read-only guard: CRITICAL/.test(String(context?.decisionReason || ''))));",
              "TOOLS_REQUIRING_INTERACTION.has(toolName) || (guardAsk && !bypass);")
if s != o:
    open(p, "w").write(s)
EOP
# a compaction summary is drawn as the compaction row's summary, not as a message the user sent (build/brand/compact_summary.py)
CS="$DST/app/dist-server/server/modules/providers/list/claude/claude-sessions.provider.js"
[ ! -f "$CS" ] || python3 "$HERE/build/brand/compact_summary.py" "$CS" >/dev/null || echo "ui: compaction summary fix not applied (see above)"
[ ! -d "$DST/app/dist-server/server/modules/plugins" ] || python3 "$HERE/build/brand/lazy_plugins.py" "$DST/app/dist-server/server/modules/plugins" >/dev/null || echo "ui: lazy tab servers not applied (see above)"
SA="$DST/app/dist-server/server/modules/auth/system-auth.js"
[ ! -f "$SA" ] || sed -i 's#/^\[a-z_\]\[a-z0-9_.-\]\*\$/#/^[a-z0-9_][a-z0-9_.-]*$/#' "$SA"
# the built JS / CSS / SVG files, also as .br and .gz beside them: the gate sends those (5 MB on a first visit becomes
# about 1.2 MB); made once per file, so a re-run with the same bundle does nothing
[ ! -d "$DST/app/dist/assets" ] || "$DST/node/bin/node" "$HERE/precompress.js" "$DST/app/dist/assets" || echo "ui: precompressing skipped (see above)"
chmod -R a+rX "$DST"
echo "ui: $(cat "$DST/VERSION" 2>/dev/null || echo files) in $DST"
