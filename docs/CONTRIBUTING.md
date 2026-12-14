# Working on paas-ui: branches, merges and the built UI

Many changes land in parallel, so these rules keep merges quick.

## The built web UI (ui/bundle) is never in a pull request

`ui/bundle/` (about 195 MB of `paas-ui-*.tar.gz.part-*`) is **generated**. Only main builds it:
`.github/workflows/ui-bundle.yml` runs `ui/build/build-bundle.sh` after every merge that changes `ui/build/**`
(brand.py, the overlays, patches, the CloudCLI commit) and commits the result to main as one bot commit, usually
10 to 20 minutes later.

- Change the UI's **source** (`ui/build/**`) in your branch. Do not commit `ui/bundle/`.
- To try a change locally, build it (`sh ui/build/build-bundle.sh`) and run the tests, then drop the build again:
  `git checkout origin/main -- ui/bundle`.
- A pull request that changes `ui/bundle/` fails the **UI bundle** check. Fix it with
  `git checkout origin/main -- ui/bundle && git commit -m "Leave the UI bundle to main" && git push`.
- Merging main into your branch never conflicts on the bundle once you set the merge driver from `.gitattributes`
  once per clone: `git config merge.theirs.driver 'cp -f %B %A'`. Without it, take main's copy:
  `git checkout --theirs ui/bundle && git add ui/bundle`.
- The UI tabs (`ui/tabs/**`) are not in the bundle: they are installed from source, so they need no rebuild.

## Merging

1. Merge main into your branch (no rebase or force-push on a shared branch) and run `sh scripts/run_tests.sh`.
2. Run the container tests when you changed install.sh, server/, or the UI build: `sh tests/test-install.sh`,
   `sh tests/test-gate.sh`.
3. Merge the pull request (merge commit). After a `ui/build/**` change, the bundle on main is stale until the
   **UI bundle** workflow finishes; it rebuilds again after each later merge.
