#!/bin/sh
# Build the offline omp bundle (Oh My Pi coding agent, npm @oh-my-pi/pi-coding-agent, MIT; runs on Bun) for the
# RHEL 9 x86_64 VM, on a machine with internet: Bun (linux x64) + the agent's node_modules, packed as
# addons/omp/bundle/omp-<version>.tar.xz.part-* (45 MB each, like ui/bundle) with SHA256SUMS and VERSION.
#   sh addons/omp/build-bundle.sh
# Env: OMP_VERSION / BUN_VERSION   versions (pinned below; bump deliberately)
#      BUN_BIN=<path>              a linux-x64 bun binary to use when the release download fails
#      OMP_PREBUILT=<dir>          a dir with package.json + node_modules already holding the agent (skips bun add)
#      WORK=<dir>                  scratch dir (default: a temp dir, removed at the end)
# paas's omp extensions are not in the bundle: they ship as files (addons/omp/extensions, installed and load-checked
# by install.sh), so changing one needs no rebuild and no internet (docs/OMP.md "Extensions").
set -eu
HERE=$(cd "$(dirname "$0")" && pwd)
OMP_VERSION=${OMP_VERSION:-19.6.1}
BUN_VERSION=${BUN_VERSION:-1.4.4}
PKG=@oh-my-pi/pi-coding-agent
W=${WORK:-$(mktemp -d "${TMPDIR:-/tmp}/omp-build.XXXXXX")}
[ -n "${WORK:-}" ] || trap 'rm -rf "$W"' EXIT
STAGE=$W/stage/omp
rm -rf "$W/stage"; mkdir -p "$STAGE/app"

echo "== bun $BUN_VERSION (linux x64)"
if curl -fsSL -o "$W/bun.zip" "https://github.com/oven-sh/bun/releases/download/bun-v$BUN_VERSION/bun-linux-x64.zip" 2>/dev/null \
   && (cd "$W" && rm -rf bun-linux-x64 && python3 -c 'import sys,zipfile; zipfile.ZipFile(sys.argv[1]).extractall(".")' bun.zip) \
   && [ -f "$W/bun-linux-x64/bun" ]; then
  cp "$W/bun-linux-x64/bun" "$STAGE/bun"
elif [ -n "${BUN_BIN:-}" ] && [ -x "$BUN_BIN" ]; then
  echo "release download failed: using BUN_BIN=$BUN_BIN"; cp "$BUN_BIN" "$STAGE/bun"
else
  echo "build-bundle: cannot download bun $BUN_VERSION and no BUN_BIN given"; exit 1
fi
chmod 755 "$STAGE/bun"
got=$("$STAGE/bun" --version)
[ "$got" = "$BUN_VERSION" ] || echo "note: bun reports $got (wanted $BUN_VERSION)"

echo "== $PKG@$OMP_VERSION"
if [ -n "${OMP_PREBUILT:-}" ]; then
  have=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["version"])' "$OMP_PREBUILT/node_modules/$PKG/package.json")
  [ "$have" = "$OMP_VERSION" ] || { echo "build-bundle: $OMP_PREBUILT holds $PKG $have, not $OMP_VERSION"; exit 1; }
  cp -R "$OMP_PREBUILT/package.json" "$OMP_PREBUILT/node_modules" "$STAGE/app/"
  [ ! -f "$OMP_PREBUILT/bun.lock" ] || cp "$OMP_PREBUILT/bun.lock" "$STAGE/app/"
else
  printf '{"name":"paas-omp","private":true}\n' > "$STAGE/app/package.json"
  (cd "$STAGE/app" && "$STAGE/bun" add --no-progress "$PKG@$OMP_VERSION" >/dev/null)
fi
find "$STAGE/app/node_modules" -name '*.map' -type f -delete
CLI=$STAGE/app/node_modules/$PKG/dist/cli.js
[ -f "$CLI" ] || { echo "build-bundle: $CLI missing"; exit 1; }
v=$(HOME=$W/home "$STAGE/bun" "$CLI" --version </dev/null 2>&1 | head -1) || true
echo "omp says: $v"
echo "$OMP_VERSION" > "$STAGE/VERSION"
cp "$STAGE/app/node_modules/$PKG/LICENSE" "$STAGE/LICENSE.omp" 2>/dev/null || true

echo "== packing (xz)"
OUT=${OUT:-$HERE/bundle}
mkdir -p "$OUT"; rm -f "$OUT"/omp-*.part-* "$OUT/SHA256SUMS" "$OUT/VERSION"
NAME=omp-$OMP_VERSION.tar.xz
tar -C "$W/stage" -cf - omp | xz -T0 -6 > "$W/$NAME"
(cd "$OUT" && split -b 45m -a 2 "$W/$NAME" "$NAME.part-")
(cd "$W" && sha256sum "$NAME") > "$OUT/SHA256SUMS"
echo "$OMP_VERSION" > "$OUT/VERSION"
echo "omp $OMP_VERSION: $(du -h "$W/$NAME" | cut -f1) in $(ls "$OUT"/omp-*.part-* | wc -l) parts -> $OUT"
