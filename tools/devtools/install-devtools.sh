#!/bin/sh
# Offline Python dev tools for Claude Code on the VM (run by install.sh; safe to re-run):
#   ruff                 lint (the brain's post-edit hook) and formatter
#   basedpyright         type checker; its language server runs as pyright-langserver for the pyright-lsp plugin
#   pypdf                reads PDFs for add-docs (your own documents into the library)
#   python-pptx          designed PowerPoint decks (the make-deck skill, ~/.claude/tools/deck.py; lxml and Pillow: Python 3.9 / 3.12)
#   psycopg, pymongo     drivers of the read-only "databases" MCP server (brain/claude/tools/db_mcp.py)
# Wheels in ./wheels (Linux x86_64; drivers for Python 3.9 and 3.12; node.js comes as a wheel too). Uses python3.12
# when installed (RHEL 9: dnf install python3.12), else python3. Into ~/.claude/devtools-venv,
# commands linked into ~/.local/bin (not when DEVTOOLS_VENV picks another venv).
set -eu
HERE=$(cd "$(dirname "$0")" && pwd)
VENV=${DEVTOOLS_VENV:-$HOME/.claude/devtools-venv}
BIN=$HOME/.local/bin
case "$(uname -s)-$(uname -m)" in
  Linux-x86_64) ;;
  *) echo "devtools: wheels are for Linux x86_64, skipped on $(uname -s)-$(uname -m)"; exit 0 ;;
esac
PY=$(command -v python3.12 || command -v python3)
W=$HERE/wheels
# the wheels (name and size), Python and this script: when they match the stamp of the last good install, the venv is
# kept as it is. Otherwise a fresh venv is built under the same name (a venv records its own path) with the old one set
# aside, and the old one comes back if ruff or basedpyright do not install
SUM=$({ "$PY" -V; cat "$0"; cd "$W" && LC_ALL=C find . -type f -printf '%p %s\n' | LC_ALL=C sort; } 2>&1 | sha256sum | cut -d' ' -f1)
if [ "$SUM" = "$(cat "$VENV/.devtools-sum" 2>/dev/null || true)" ] && "$VENV/bin/python" -c '' 2>/dev/null; then
  echo "devtools: unchanged, $VENV kept"
else
  rm -rf "$VENV.old"; [ ! -d "$VENV" ] || mv "$VENV" "$VENV.old"
  back() { rm -rf "$VENV"; [ ! -d "$VENV.old" ] || mv "$VENV.old" "$VENV"; echo "devtools: $1"; exit 0; }
  "$PY" -m venv "$VENV" || back "$PY -m venv failed, skipped"
  pipi() { "$VENV/bin/python" -m pip install -q --no-index --find-links "$W" "$@"; }
  pipi ruff basedpyright || back "ruff / basedpyright did not install; the previous tools are kept"
  pipi pypdf || echo "devtools: pypdf not installed (add-docs reads no PDFs)"
  pipi python-pptx \
    || echo "devtools: python-pptx not installed for $("$VENV/bin/python" --version) (wheels: Python 3.9 / 3.12; the make-deck skill needs it)"
  pipi "psycopg[binary]" pymongo \
    || echo "devtools: database drivers not installed for $("$VENV/bin/python" --version) (wheels: Python 3.9 / 3.12)"
  rm -rf "$VENV.old"
  echo "$SUM" > "$VENV/.devtools-sum"
fi
[ -n "${DEVTOOLS_VENV:-}" ] && { echo "devtools: installed in $VENV"; exit 0; }
mkdir -p "$BIN"
ln -sf "$VENV/bin/ruff" "$BIN/ruff"
ln -sf "$VENV/bin/basedpyright" "$BIN/basedpyright"
ln -sf "$VENV/bin/basedpyright-langserver" "$BIN/pyright-langserver"   # the name the pyright-lsp plugin starts
echo "devtools: $("$BIN/ruff" --version), $("$BIN/basedpyright" --version 2>/dev/null | head -1) in $VENV (linked in $BIN)"
case ":$PATH:" in *":$BIN:"*) ;; *) echo "devtools: add $BIN to PATH (e.g. in ~/.bashrc) so Claude Code finds them" ;; esac
