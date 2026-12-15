#!/bin/sh
# One package that installs or upgrades paas-ui on an air-gapped VM and keeps the changes made on that VM.
# Built where git and the full history are (a PC with a clone); carried to the VM; run there as root.
#
#   sh scripts/make-offline-installer.sh [<rev>] [<out dir>]     default rev: origin/main (else HEAD), out: here
#   sh scripts/make-offline-installer.sh --allow-stale-ui ...     build even when ui/bundle is older than ui/build
#   --storage DIR   a clone of storage-mcp-servers (default: a cached copy from GitHub, made here). With it the package
#                   also moves a VM that runs the older web UI from the test_temp zips and keeps the changes made there
#   --no-storage    leave that out (a VM that already runs paas-ui)
#   --delta-from <old>   a small package for a VM that runs paas-ui <old> (installed by this installer): only the
#                   files changed since <old>; the VM's <old> copy gives the rest, and any other VM is refused
#                   (paas-ui-offline-<rev>-from-<old>.tar; implies --no-storage)
#
# Holds: the whole repository at <rev> (UI bundle, omp, Claude Code, paas-kit add-ons included), every earlier version
# of its text files (to find and merge the VM's own changes) and the installer (scripts/offline/). Needs a full clone
# (git fetch --unshallow) and python3. On the VM:
#   tar -xf paas-ui-offline-<rev>.tar && cd paas-ui-offline-<rev> && sh install.sh plan && sh install.sh
# docs/OFFLINE-INSTALL.md
set -eu
ROOT=$(cd "$(dirname "$0")/.." && pwd)
STALE=0; REV=""; OUT=$PWD; STORAGE=""; NO_STORAGE=0; DELTA=""
while [ $# -gt 0 ]; do
  case "$1" in --allow-stale-ui) STALE=1 ;; --no-storage) NO_STORAGE=1 ;; --storage) STORAGE=$2; shift ;; --delta-from) DELTA=$2; NO_STORAGE=1; shift ;;
  -h|--help) sed -n '2,19p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
  *) if [ -z "$REV" ] && git -C "$ROOT" rev-parse -q --verify "$1^{commit}" >/dev/null; then REV=$1; else OUT=$1; fi ;; esac
  shift
done
if [ "$NO_STORAGE" = 0 ] && [ -z "$STORAGE" ]; then   # its history only (text files): small, and public on GitHub
  STORAGE=${XDG_CACHE_HOME:-$HOME/.cache}/paas-ui/storage-mcp-servers.git
  if [ -d "$STORAGE" ]; then git -C "$STORAGE" fetch -q origin '+refs/heads/*:refs/heads/*' || echo "make-offline-installer: could not update $STORAGE; using it as it is"
  else mkdir -p "$(dirname "$STORAGE")"
    GIT_LFS_SKIP_SMUDGE=1 git clone -q --bare --filter=blob:limit=1m https://github.com/peleg2312/storage-mcp-servers.git "$STORAGE" \
      || { echo "make-offline-installer: cannot clone storage-mcp-servers (give --storage DIR, or --no-storage)"; exit 1; }
  fi
fi
cd "$ROOT"
[ "$(git rev-parse --is-shallow-repository)" = false ] || { echo "make-offline-installer: a shallow clone; run git fetch --unshallow"; exit 1; }
if [ -z "$REV" ]; then git rev-parse -q --verify origin/main >/dev/null && REV=origin/main || REV=HEAD; fi
SHA=$(git rev-parse "$REV^{commit}"); SHORT=$(git rev-parse --short=7 "$SHA")
SRC=$(git rev-parse "$SHA:ui/build"); BUILT=$(git show "$SHA:ui/bundle/SOURCE" 2>/dev/null || true)
if [ "$SRC" != "$BUILT" ]; then
  echo "make-offline-installer: ui/bundle at $SHORT was built from an older ui/build (run the UI bundle workflow on main,"
  echo "  then git pull); --allow-stale-ui builds anyway, with the older web UI"
  [ "$STALE" = 1 ] || exit 1
fi
NAME=paas-ui-offline-$SHORT
if [ -n "$DELTA" ]; then
  BSHA=$(git rev-parse "$DELTA^{commit}"); BSHORT=$(git rev-parse --short=7 "$BSHA"); NAME=$NAME-from-$BSHORT
  STORAGE=""
fi
W=$(mktemp -d); trap 'rm -rf "$W"' EXIT
mkdir -p "$W/$NAME/src"
echo "1/4 the repository at $SHORT"
git archive "$SHA" | tar -x -C "$W/$NAME/src"
echo "2/4 checksums"
(cd "$W/$NAME/src" && find . -type f | sed 's#^\./##' | LC_ALL=C sort | tr '\n' '\0' | xargs -0 sha256sum) > "$W/$NAME/SHA256SUMS"
if [ -n "$DELTA" ]; then   # leave out what <old> already has (DELTA.json lists it); the web UI as its changed files
  python3 -I "$ROOT/scripts/offline/make_delta.py" "$ROOT" "$BSHA" "$SHA" "$W/$NAME"
  find "$W/$NAME/src" -depth -type d -empty -delete
  mkdir -p "$W/$NAME/src"
fi
echo "3/4 earlier versions (to keep the VM's own changes)"
if [ -n "$STORAGE" ]; then
  SREV=$(git -C "$STORAGE" rev-parse -q --verify main 2>/dev/null || git -C "$STORAGE" rev-parse HEAD)
  python3 -I "$ROOT/scripts/offline/build_history.py" "$ROOT" "$SHA" "$W/$NAME/history" --also storage "$STORAGE" "$SREV"
else
  python3 -I "$ROOT/scripts/offline/build_history.py" "$ROOT" "$SHA" "$W/$NAME/history"
fi
cp "$ROOT/scripts/offline/install.sh" "$ROOT/scripts/offline/paas_offline.py" "$ROOT/scripts/offline/README.txt" "$W/$NAME/"
python3 -I - "$W/$NAME/REV.json" <<PY
import json, subprocess, sys
f = lambda x: subprocess.run(["git", "-C", "$ROOT", "show", "-s", "--format=" + x, "--date=short", "$SHA"], capture_output=True, text=True).stdout.strip()
json.dump({"sha": "$SHA", "short": "$SHORT", "date": f("%ad"), "subject": f("%s"),
           "ui": subprocess.run(["git", "-C", "$ROOT", "show", "$SHA:ui/bundle/VERSION"], capture_output=True, text=True).stdout.strip()}, open(sys.argv[1], "w"), indent=1)
PY
echo "4/4 the package"
mkdir -p "$OUT"
tar -C "$W" -cf "$OUT/$NAME.tar" "$NAME"
(cd "$OUT" && sha256sum "$NAME.tar" > "$NAME.tar.sha256")
echo "$OUT/$NAME.tar ($(du -h "$OUT/$NAME.tar" | cut -f1)), checksum in $NAME.tar.sha256"
echo "on the VM: tar -xf $NAME.tar && cd $NAME && sudo sh install.sh plan && sudo sh install.sh"
