#!/bin/sh
# Build the offline "Peleg As A Service" web UI bundle (CloudCLI, siteboon/claudecodeui, AGPL-3.0, branded by
# brand/brand.py) for the RHEL 9 x86_64 VM: Node.js + the built app + its Linux node_modules, split into
# ui/bundle/paas-ui-<version>.tar.gz.part-* (45 MB each, like the library). Needs internet, git, node/npm and
# docker (colima on a Mac). The client and server are built here (plain JS); the native modules (better-sqlite3,
# node-pty, bcrypt) are installed in a Rocky Linux 9 x86_64 container so they match the VM.
#   sh ui/build/build-bundle.sh
set -eu
HERE=$(cd "$(dirname "$0")" && pwd)
COMMIT=5223ff3                           # siteboon/claudecodeui, 1.37.13 (2026-12-10): bump deliberately, re-check brand.py
NODE=v22.20.0
W=${WORK:-$HERE/../../work-ui}
mkdir -p "$W"
[ -d "$W/claudecodeui" ] || git clone -q https://github.com/siteboon/claudecodeui "$W/claudecodeui"
git -C "$W/claudecodeui" fetch -q --depth 50 origin 2>/dev/null || true
# a fresh copy per build (branding edits the sources), removed at the end
SRCDIR=$(mktemp -d "$W/build.XXXXXX")
trap 'rm -rf "$SRCDIR"' EXIT
git clone -q --shared "$W/claudecodeui" "$SRCDIR" && cd "$SRCDIR" && git checkout -q "$COMMIT"
VERSION=$(node -p "require('./package.json').version")-paas
# upstream's lock file names a mirror for some packages: the same tarballs (same integrity hashes) from the npm registry
sed -i.orig 's#https://registry.npmmirror.com/#https://registry.npmjs.org/#g' package-lock.json && rm -f package-lock.json.orig
python3 "$HERE/brand/brand.py" .
# @vscode/ripgrep's install asks api.github.com where its binary is (rate limits, proxies that allow only github.com):
# its download cache is filled from the release download itself, so the install never needs the API
RG_PKG=$(node -p "(require('./package-lock.json').packages['node_modules/@vscode/ripgrep'] || {}).version || ''")
RG_VER=${RG_VER:-v15.0.1}                 # the ripgrep release @vscode/ripgrep $RG_PKG installs (its lib/postinstall.js)
rg_seed() {   # rg_seed <tmp dir> <target>: the asset into <tmp dir>/vscode-ripgrep-cache-<package version>/
  [ -n "$RG_PKG" ] || return 0
  a="ripgrep-$RG_VER-$2.tar.gz"; d="$1/vscode-ripgrep-cache-$RG_PKG"; mkdir -p "$d"
  [ -s "$d/$a" ] || curl -fsSL -o "$d/$a" "https://github.com/microsoft/ripgrep-prebuilt/releases/download/$RG_VER/$a" || rm -f "$d/$a"
}
case "$(uname -s)-$(uname -m)" in
  Linux-x86_64) rg_seed "${TMPDIR:-/tmp}" x86_64-unknown-linux-musl ;;
  Darwin-arm64) rg_seed "${TMPDIR:-/tmp}" aarch64-apple-darwin ;;
  Darwin-x86_64) rg_seed "${TMPDIR:-/tmp}" x86_64-apple-darwin ;;
esac
find server -name "*.test.ts" -delete -o -name "*.test.js" -delete    # upstream tests break the server tsc build
# dev dependencies for the build: reuse the checkout's when the lock file is the same (saves a minute)
if [ -d "$W/claudecodeui/node_modules" ] && cmp -s package-lock.json "$W/claudecodeui/package-lock.json"; then
  ln -s "$W/claudecodeui/node_modules" node_modules
else
  npm ci --no-audit --no-fund --loglevel=error >/dev/null
fi
npm run build >/dev/null

echo "== Linux x86_64 runtime (Node.js + native modules)"
# cached by package-lock + Node version: the emulated x86 container (10-25 min on a Mac) only runs when they change
KEY=$({ cat package-lock.json; echo "$NODE"; } | { command -v sha256sum >/dev/null 2>&1 && sha256sum || shasum -a 256; } | cut -c1-16)
CACHE=$W/cache/runtime-$KEY.tar
STAGE=$W/stage && rm -rf "$STAGE" && mkdir -p "$STAGE/paas-ui/app"
cp -R dist dist-server server shared scripts package.json package-lock.json README.md LICENSE NOTICE "$STAGE/paas-ui/app/"
(cd "$STAGE/paas-ui/app" && npm pkg delete scripts.prepare scripts.preserver >/dev/null)   # no husky / dev hooks at run time
cp "$HERE/brand/logo.svg" "$STAGE/paas-ui/"
echo "$VERSION" > "$STAGE/paas-ui/VERSION"
if [ -f "$CACHE" ]; then
  echo "runtime from cache ($CACHE)"
else
  mkdir -p "$W/cache" "$STAGE/in" && cp package.json package-lock.json "$STAGE/in/"
  rg_seed "$STAGE/in" x86_64-unknown-linux-musl          # copied into the container's /tmp below
  (cd "$STAGE/in" && npm pkg delete scripts.prepare scripts.preserver scripts.postinstall >/dev/null)   # postinstall: a macOS-only fix
  # built on the container's own disk (a bind-mounted Mac folder refuses symlinks), only the archive comes out
  # node:22-bullseye has the compilers; its glibc (2.31) is older than RHEL 9's (2.34), so the native modules run there
  # behind an HTTPS proxy (HTTPS_PROXY set): the container shares the host network, and the proxy's CA file
  NET=""; [ -z "${HTTPS_PROXY:-${https_proxy:-}}" ] || NET="--network host -e HTTPS_PROXY -e HTTP_PROXY -e NO_PROXY -e https_proxy -e http_proxy -e no_proxy"
  CA=${NODE_EXTRA_CA_CERTS:-${SSL_CERT_FILE:-}}; [ -z "$CA" ] || NET="$NET -v $CA:/ca.crt:ro -e NODE_EXTRA_CA_CERTS=/ca.crt -e CURL_CA_BUNDLE=/ca.crt"
  # shellcheck disable=SC2086
  docker run --rm --platform linux/amd64 $NET -v "$STAGE:/b" node:22-bullseye bash -ec "
    mkdir -p /w/paas-ui/app && cp /b/in/package.json /b/in/package-lock.json /w/paas-ui/app/
    cp -R /b/in/vscode-ripgrep-cache-* /tmp/ 2>/dev/null || true
    curl -fsSL https://nodejs.org/dist/$NODE/node-$NODE-linux-x64.tar.xz | tar -xJ -C /w/paas-ui
    mv /w/paas-ui/node-$NODE-linux-x64 /w/paas-ui/node
    export PATH=/w/paas-ui/node/bin:\$PATH
    cd /w/paas-ui/app && npm ci --omit=dev --no-audit --no-fund --loglevel=error >/dev/null
    # not used here (~830 MB): the Codex agent, and the SDK's own Claude Code builds - the UI runs the VM's claude
    rm -rf node_modules/@openai/codex-linux-x64* node_modules/@anthropic-ai/claude-agent-sdk-linux-x64*
    find node_modules -name '*.map' -type f -delete
    node -e \"require('better-sqlite3'); require('node-pty'); require('bcrypt'); console.log('native modules OK')\"
    tar -C /w -cf /b/runtime.tar paas-ui/node paas-ui/app/node_modules && chown $(id -u):$(id -g) /b/runtime.tar"
  mv "$STAGE/runtime.tar" "$CACHE"
fi
tar -xf "$CACHE" -C "$STAGE"

echo "== packing"
OUT=${OUT:-$HERE/../bundle} && rm -f "$OUT"/paas-ui-*.part-* && mkdir -p "$OUT"
if tar --version 2>/dev/null | grep -q bsdtar; then MACOPT="--no-mac-metadata --no-xattrs"; else MACOPT=""; fi
# shellcheck disable=SC2086
COPYFILE_DISABLE=1 tar $MACOPT -C "$STAGE" -cf - paas-ui | gzip -6 > "$W/paas-ui-$VERSION.tar.gz"
(cd "$OUT" && split -b 45m -a 2 "$W/paas-ui-$VERSION.tar.gz" "paas-ui-$VERSION.tar.gz.part-")
(cd "$W" && { command -v sha256sum >/dev/null 2>&1 && sha256sum "paas-ui-$VERSION.tar.gz" || shasum -a 256 "paas-ui-$VERSION.tar.gz"; } > "$OUT/SHA256SUMS")
echo "$VERSION" > "$OUT/VERSION"
echo "ui $VERSION: $(du -h "$W/paas-ui-$VERSION.tar.gz" | cut -f1) in $(ls "$OUT"/paas-ui-*.part-* | wc -l) parts -> $OUT"
