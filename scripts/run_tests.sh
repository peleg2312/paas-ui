#!/bin/sh
# Every quick test of the repository (no containers): sh scripts/run_tests.sh   (PY=python3 by default)
# The container tests are separate: sh tests/test-install.sh, sh tests/test-gate.sh and sh tests/test-upgrade.sh (see
# their headers; CI runs all of them, .github/workflows/test.yml).
# Also separate (root, real claude + omp, ~1 min): sh tests/test_bypass_e2e.sh, bypass in both engines.
# A suite that cannot import its deps, exits 77, or exits 0 with a line that starts "skipped:" / "SKIPPED" (the whole
# suite did not run), or ends with a "skip: ..." line (needs root) prints SKIP. A passing suite that only mentions a skipped part ("fit check skipped") is a PASS.
cd "$(dirname "$0")/.." || exit 1
PY=${PY:-python3}
case $PY in */*) PY=$(cd "$(dirname "$PY")" && pwd)/$(basename "$PY") ;; esac   # absolute: run() cds
P=0; F=0; S=0
run() { # dir command interpreter
  out=$(cd "$1" && "$3" $2 2>&1); rc=$?
  if [ $rc = 0 ] && ! echo "$out" | grep -q -E "^([^ ]+: )?(skipped:|SKIPPED)"; then echo "PASS  $1/$2"; P=$((P+1))
  elif [ $rc = 77 ] || [ $rc = 0 ] || echo "$out" | grep -q -E "ModuleNotFoundError|ImportError|^skip: "; then
    echo "SKIP  $1/$2 ($(echo "$out" | tail -1 | cut -c1-90))"; S=$((S+1))
  else echo "FAIL  $1/$2"; echo "$out" | tail -15; F=$((F+1)); fi
}
for t in tests/test_*.py; do run tests "$(basename "$t")" "$PY"; done
run addons/paas-kit test_rtk_hook.py "$PY"                  # the kit guard: model-typed calls refused, mentions allowed
run addons/paas-kit test_headroom_route.py "$PY"            # engine routes and Headroom's flags / environment
if command -v node >/dev/null; then
  run ui/tabs/paas-schedule "server.js --self-test" node
  run server "gate.js --self-test" node                     # idle stop and allowed-groups logic
  run tests "test_gate_e2e.js" node                         # the real gate with a fake workspace: live share, sign-in limits, locks
  run ui/tabs/paas-brain "test_team_card.cjs" node          # the Team card in headless Chromium (SKIP without playwright)
  run ui/tabs/paas-brain "test_external_brain.cjs" node     # an external brain in the Brain tab (SKIP without playwright)
  run ui/tabs/paas-brain "test_sync_bar.cjs" node           # the brain sync line and its fixes (SKIP without playwright)
  run ui/tabs/paas-settings "test_vm_pane.cjs" node         # root's Settings tab: health, add-ons, context window, paas.yaml check and save
  run ui/tabs/paas-status "test_checks.cjs" node             # certificate days left, model gateway probe
  run ui/tabs "test_shared_server.cjs" node                   # a failed command as one plain sentence (shared-server.js)
  run ui/build/brand/tests "test_download_path.mjs" node      # chat downloads: which file a path means, secrets refused, folder zip
  for f in ui/tabs/*/index.js ui/tabs/*/server.js; do node --check "$f" >/dev/null 2>&1 || { echo "FAIL  node --check $f"; F=$((F+1)); }; done
else echo "SKIP  node tests (no node)"; S=$((S+1)); fi
run ui/build/brand/tests "test_brand_applies.sh" sh          # brand.py + its patches on a fresh pinned upstream (SKIP offline)
run ui/tabs "sync-shared.py --check" "$PY"                  # every tab carries the current shared block
for f in install.sh server/install-gate.sh server/paas-user server/paas-git-credential ui/install-ui.sh scripts/*.sh tests/*.sh addons/*/install.sh; do
  sh -n "$f" || { echo "FAIL  sh -n $f"; F=$((F+1)); }
done
"$PY" -c "import ast,sys; [ast.parse(open(f).read()) for f in sys.argv[1:]]" server/paas server/paas-ad server/paas-brain server/paas-settings server/paas-omp server/managed_settings.py market/paas_market.py tools/claude-tools/paas-team \
  && { echo "PASS  python syntax"; P=$((P+1)); } || { echo "FAIL  python syntax"; F=$((F+1)); }
run . "install.sh --dry-run --brain example=brains/example --groups a,b" sh   # the install plans without root
echo "RESULT pass=$P fail=$F skip=$S"
[ $F = 0 ]
