#!/bin/sh
# The web UI's files (CloudCLI, branded; offline bundle from build/build-bundle.sh) into /opt/paas/ui. Run as root by
# install.sh; safe to re-run: unpacks only when the bundle changed. The per-user services run it (server/paas-ui@.service).
#   sh ui/install-ui.sh            (UI_DIR to install elsewhere)
# Each bundle gets its own folder, /opt/paas/ui-releases/<first 12 of its checksum>, and /opt/paas/ui is a link to the
# current one. A UI or run host that is still running keeps reading the files of the release it started from (node
# resolves its own files through the link once, at start), so an update never changes code under a running chat; it moves
# to the new release when it restarts (paas-user refresh: at once when idle, after its run otherwise). A release no
# process uses any more is deleted at the next run.
set -eu
HERE=$(cd "$(dirname "$0")" && pwd)
B=$HERE/bundle
DST=${UI_DIR:-/opt/paas/ui}
REL=$DST-releases
[ -f "$B/VERSION" ] && ls "$B"/paas-ui-*.part-* >/dev/null 2>&1 || { echo "ui: no bundle in $B (ui/build/build-bundle.sh)"; exit 1; }
case "$(uname -s)-$(uname -m)" in
  Linux-x86_64) ;;
  *) echo "ui: the bundle is for Linux x86_64, not $(uname -s)-$(uname -m)"; exit 1 ;;
esac
V=$(cat "$B/VERSION")
SUM=$(cat "$B/SHA256SUMS")
ID=$(printf '%s' "$SUM" | cut -c1-12)
mkdir -p "$REL"; chmod 755 "$REL"
# an install from before releases: /opt/paas/ui is the folder itself. It becomes the release of the bundle it came from
# (the same files: nothing running notices, nothing restarts)
if [ -d "$DST" ] && [ ! -L "$DST" ]; then
  OLD=$(cut -c1-12 "$DST/.bundle-sum" 2>/dev/null || true); OLD=${OLD:-legacy}
  rm -rf "${REL:?}/$OLD"; mv "$DST" "$REL/$OLD"; ln -s "$REL/$OLD" "$DST"
fi
T=$REL/$ID
# a new build keeps the same VERSION, so the bundle's checksum decides whether to unpack it
if [ "$SUM" != "$(cat "$T/.bundle-sum" 2>/dev/null || true)" ]; then
  echo "installing web UI $V (release $ID) into $T..."
  TMP=$REL/.unpack-$ID; rm -rf "$TMP" "$T"; mkdir -p "$TMP"
  cat "$B"/paas-ui-"$V".tar.gz.part-* > "$TMP/paas-ui-$V.tar.gz"
  (cd "$TMP" && sha256sum -c "$B/SHA256SUMS" >/dev/null) || { echo "ui: checksum mismatch"; rm -rf "$TMP"; exit 1; }
  tar --no-same-owner -xzf "$TMP/paas-ui-$V.tar.gz" -C "$TMP" && rm -f "$TMP/paas-ui-$V.tar.gz"   # root's tar would keep the build machine's uid
  find "$TMP/paas-ui" -name '._*' -type f -delete
  mv "$TMP/paas-ui" "$T"; rm -rf "$TMP"
  cp "$B/SHA256SUMS" "$T/.bundle-sum"
  # compiled code kept for the old files (NODE_COMPILE_CACHE in paas-ui@.service): never read again, so dropped
  find /var/cache/paas-ui -mindepth 2 -delete 2>/dev/null || true
  command -v restorecon >/dev/null 2>&1 && restorecon -R "$T" 2>/dev/null || true   # SELinux (RHEL 9 enforcing): labels of the place
  chmod -R a+rx "$T/node/bin" 2>/dev/null || true   # every file there is a program
fi
# root's, never a person's: a release unpacked before --no-same-owner belonged to uid 1001 (the build machine's user),
# i.e. whoever got that uid on the VM, who could then change the code paas-ui@root runs
find "$T" ! -user root -exec chown -h root:root {} + 2>/dev/null || true
find "$T" ! -type l -perm /022 -exec chmod go-w {} + 2>/dev/null || true
# user names may start with a digit (AD accounts such as 897xxx): the bundled sign-in check (built before that rule changed)
# is widened in place, on every run, so an installed bundle gets it without being rebuilt; a no-op once it has the new rule
# Bypass for every account emulated by the UI (Claude in default mode, every approval allowed by the UI, the read-only
# guard's asks included: bypass never prompts); brand.py does it for new builds, this for an installed one
CR="$T/app/dist-server/server/modules/providers/list/claude/claude-runtime.provider.js"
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
# Claude chats open as Claude Code (brand.py and chat.py do it for new builds, this for an installed bundle): LLM gateways
# that admit only Claude Code refuse a system prompt that does not start with "You are Claude Code" (403 not_whitelisted).
# Claude Code writes that opening only when something is appended to its preset; a plain chat (Tools off) keeps the preset
# too, with its own rules appended. Checked before it is written: each change at exactly one place, and node --check on
# the result; otherwise the file stays as it is. UIs running the edited release restart when idle (restart-pending).
[ ! -f "$CR" ] || python3 - "$CR" "$T/node/bin/node" <<'EOP' || echo "ui: Claude Code prompt fix not applied (see above)"
import os, re, subprocess, sys, tempfile
p, node = sys.argv[1], sys.argv[2]
s = open(p).read(); o = s
pre = re.compile(r"(sdkOptions\.systemPrompt = \{\s*type: 'preset',\s*excludeDynamicSections: true,)(?!\s*append:)")
if len(pre.findall(s)) == 1:
    s = pre.sub(r"\1 append: 'You are running in the PaaS web UI.',", s)
elif "append: 'You are running in the PaaS web UI.'" not in s:
    sys.exit("ui: the Claude chat prompt was not found once in " + p)
plain = "sdkOptions.systemPrompt = PAAS_PLAIN_PROMPT;"
if s.count(plain) == 1:
    s = s.replace(plain, "sdkOptions.systemPrompt = { type: 'preset', preset: 'claude_code', excludeDynamicSections: true, append: PAAS_PLAIN_PROMPT };")
if s == o:
    sys.exit(0)
fd, tmp = tempfile.mkstemp(suffix=".mjs", dir=os.path.dirname(p))
try:
    with os.fdopen(fd, "w") as f:
        f.write(s)
    r = subprocess.run([node, "--check", tmp], capture_output=True, text=True)
    if r.returncode != 0:
        sys.exit("ui: the edited file did not pass node --check, left as it was:\n" + r.stderr[-800:])
finally:
    os.unlink(tmp)
open(p, "w").write(s)                     # the same file (owner, mode, SELinux label kept)
print("ui: Claude chats now open as Claude Code (gateways that admit only Claude Code)")
# a running UI keeps the code it started with: each person's restarts when idle (install.sh: paas-user refresh --all)
users, pending = os.environ.get("PAAS_USERS_ETC", "/etc/paas/users"), os.environ.get("PAAS_RESTART_PENDING", "/run/paas/restart-pending")
names = [f[:-4] for f in os.listdir(users) if f.endswith(".env")] if os.path.isdir(users) else []
if names:
    os.makedirs(pending, exist_ok=True)
    for n in names:
        open(os.path.join(pending, n), "a").close()
EOP
# a compaction summary is drawn as the compaction row's summary, not as a message the user sent (build/brand/compact_summary.py)
CS="$T/app/dist-server/server/modules/providers/list/claude/claude-sessions.provider.js"
[ ! -f "$CS" ] || python3 "$HERE/build/brand/compact_summary.py" "$CS" >/dev/null || echo "ui: compaction summary fix not applied (see above)"
[ ! -d "$T/app/dist-server/server/modules/plugins" ] || python3 "$HERE/build/brand/lazy_plugins.py" "$T/app/dist-server/server/modules/plugins" >/dev/null || echo "ui: lazy tab servers not applied (see above)"
SA="$T/app/dist-server/server/modules/auth/system-auth.js"
[ ! -f "$SA" ] || sed -i 's#/^\[a-z_\]\[a-z0-9_.-\]\*\$/#/^[a-z0-9_][a-z0-9_.-]*$/#' "$SA"
# the built JS / CSS / SVG files, also as .br and .gz beside them: the gate sends those (5 MB on a first visit becomes
# about 1.2 MB); made once per file, so a re-run with the same bundle does nothing
[ ! -d "$T/app/dist/assets" ] || "$T/node/bin/node" "$HERE/precompress.js" "$T/app/dist/assets" || echo "ui: precompressing skipped (see above)"
chmod -R a+rX "$T"
# switch: one rename, so a UI starting at this moment sees either the old release or the new one, never a half
if [ "$(readlink "$DST" 2>/dev/null || true)" != "$T" ]; then
  ln -sfn "$T" "$DST.new" && mv -Tf "$DST.new" "$DST"
  echo "ui: release $ID is current (running UIs move to it when they restart: paas-user refresh)"
fi
# releases nothing runs from any more (program, working folder or a loaded file) are deleted; one in use is kept
for r in "$REL"/*/; do
  r=${r%/}; [ "$r" != "$T" ] && [ -d "$r" ] || continue
  used=0
  for pd in /proc/[0-9]*; do
    case "$(readlink "$pd/exe" 2>/dev/null || true)|$(readlink "$pd/cwd" 2>/dev/null || true)|" in *"$r/"*|*"$r|"*) used=1; break ;; esac
  done
  [ $used = 1 ] || ! grep -qsF "$r/" /proc/[0-9]*/maps 2>/dev/null || used=1
  if [ $used = 0 ]; then rm -rf "$r"; echo "ui: old release $(basename "$r") removed"; fi
done
echo "ui: $(cat "$T/VERSION" 2>/dev/null || echo files) in $DST (release $ID)"
