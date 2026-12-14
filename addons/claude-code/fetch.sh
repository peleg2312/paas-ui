#!/bin/sh
# Refresh the offline Claude Code copy in this folder, on a machine with internet and npm (macOS or Linux):
#   sh addons/claude-code/fetch.sh [version]      default: the latest on npm
# Downloads the Linux x86_64 package from the npm registry, packs its binary as 45 MB parts (GitHub's file limit),
# writes SHA256SUMS and VERSION and removes the parts of the previous version. Commit the folder afterwards.
set -eu
HERE=$(cd "$(dirname "$0")" && pwd)
V=${1:-$(npm view @anthropic-ai/claude-code version)}
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
(cd "$T" && npm pack -q "@anthropic-ai/claude-code-linux-x64@$V" >/dev/null && tar -xzf ./*.tgz)
[ -f "$T/package/claude" ] || { echo "fetch: no claude binary in the package"; exit 1; }
gzip -9 -c "$T/package/claude" > "$T/claude-$V-linux-x64.gz"
rm -f "$HERE"/claude-*-linux-x64.gz.part-*
(cd "$HERE" && split -b 45m -a 2 "$T/claude-$V-linux-x64.gz" "claude-$V-linux-x64.gz.part-")
(cd "$T" && { command -v sha256sum >/dev/null 2>&1 && sha256sum "claude-$V-linux-x64.gz" || shasum -a 256 "claude-$V-linux-x64.gz"; }) > "$HERE/SHA256SUMS"
echo "$V" > "$HERE/VERSION"
echo "claude-code $V: $(ls "$HERE"/claude-"$V"-linux-x64.gz.part-* | wc -l) parts in $HERE"
