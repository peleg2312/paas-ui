#!/bin/sh
# Is ui/bundle built from the current ui/build? Exit 0 when current, 1 when stale. (make ui-status)
cd "$(dirname "$0")/.." || exit 2
src=$(git rev-parse HEAD:ui/build)
have=$(cat ui/bundle/SOURCE 2>/dev/null || echo none)
if [ "$src" = "$have" ]; then
  echo "ui/bundle is current (built from ui/build $src)"
else
  echo "ui/bundle is STALE: built from $have, ui/build is now $src"
  echo "  build it here: make ui-bundle (test only, do not commit), or run the UI bundle workflow on main"
  exit 1
fi
