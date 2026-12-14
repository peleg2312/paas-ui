#!/bin/sh
# The brand step (brand.py: edits, then omp-provider.patch, chatcore.patch, lean.patch) on a fresh copy of the pinned
# upstream commit: catches a patch that no longer applies (paas.css, brand.py or the overlay changed under it).
# Needs an offline upstream clone: $CLAUDECODEUI, or work-ui/claudecodeui (build-bundle.sh's default); SKIP otherwise.
cd "$(dirname "$0")/../../../.." || exit 1
ROOT=$(pwd)
COMMIT=$(sed -n 's/^COMMIT=\([0-9a-f]*\).*/\1/p' ui/build/build-bundle.sh)
UP=${CLAUDECODEUI:-$ROOT/work-ui/claudecodeui}
if ! git -C "$UP" cat-file -e "$COMMIT^{commit}" 2>/dev/null; then echo "skip: no offline claudecodeui clone with $COMMIT (set CLAUDECODEUI)"; exit 77; fi
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
git clone -q --shared "$UP" "$T/src" && git -C "$T/src" checkout -q "$COMMIT" || exit 1
python3 "$ROOT/ui/build/brand/brand.py" "$T/src" || exit 1
