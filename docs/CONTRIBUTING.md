# Working on paas-ui: branches, merges and the built UI

Many changes land in parallel, so these rules keep merges quick.

## The built web UI (ui/bundle) is never in a pull request, and is not rebuilt after every merge

`ui/bundle/` (about 195 MB of `paas-ui-*.tar.gz.part-*`) is **generated** by `ui/build/build-bundle.sh` from
`ui/build/**` (brand.py, the overlays, patches, the CloudCLI commit). Only the **UI bundle** workflow
(`.github/workflows/ui-bundle.yml`) commits it, and only when someone runs it:

- **For a release:** Actions → UI bundle → Run workflow, with a tag such as `v1.4.0`. It builds from main, commits the
  bundle to main, then tags that commit. A VM installed or upgraded from a release tag always has a bundle built from
  that release's own `ui/build`.
- **To refresh main without a release:** run the same workflow with the tag left empty. When `ui/build` has not changed
  since the last build it does nothing.

So **main's bundle can be stale** after merges that changed `ui/build/**`. `make ui-status` (or
`sh scripts/ui-status.sh`) says whether it is current: `ui/bundle/SOURCE` holds the `ui/build` tree it was built from.

- Change the UI's **source** (`ui/build/**`) in your branch. Do not commit `ui/bundle/`.
- To try a change locally: `make ui-bundle` (needs internet, node 22, docker), run the tests, then drop the build
  again before you commit: `git checkout origin/main -- ui/bundle`.
- A pull request that changes `ui/bundle/` fails the **UI bundle** check. Fix it with
  `git checkout origin/main -- ui/bundle && git commit -m "Leave the UI bundle to main" && git push`.
- Merging main into your branch never conflicts on the bundle once you set the merge driver from `.gitattributes`
  once per clone: `git config merge.theirs.driver 'cp -f %B %A'`. Without it, take main's copy:
  `git checkout --theirs ui/bundle && git add ui/bundle`.
- The UI tabs (`ui/tabs/**`) are not in the bundle: they are installed from source and never need a rebuild.

## Merging

Quick checks gate the merge; the full suites run on main.

1. Merge main into your branch (no rebase or force-push on a shared branch) and run `make test` (a few minutes).
2. Open the pull request. Only the `quick` CI check runs on it. Merge (merge commit) as soon as it is green:
   small pull requests, merged right away, so nothing piles up.
3. The Rocky 9 container suites (`install`, `upgrade`; locally `sh tests/test-install.sh`, `sh tests/test-gate.sh`)
   run in CI on main after the merge, or by hand from Actions > test > Run workflow. They take 20 to 40 minutes:
   never wait on them before merging, and run them locally only in the background. When one goes red on main,
   fix it in a small follow-up pull request.
4. No UI rebuild is needed after a merge; the next release builds the bundle.
5. A test that needs root or a tool the runner lacks exits 77 (counted as skipped), never 1.
