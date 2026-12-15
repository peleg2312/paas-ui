# The Marketplace in git

The Marketplace can live in one git repository (an internal GitLab project is fine) laid out as a standard
Claude Code plugin marketplace. People on the VM keep using the Marketplace tab as before. People outside the VM, on a
laptop or another server, add the same repository like any other marketplace, with Claude Code or with omp.

## Set it up (once, as root)

Create an empty project on GitLab, then give paas-ui a token that may push to it, and the URL:

    # either at install time, with the GitLab token you already use for brains (it needs write_repository):
    sh install.sh --git-host gitlab.example --git-token-file /root/gl-token --market-git https://gitlab.example/ai/marketplace.git

    # or later, with a token for this repository only (kept root-only in /etc/paas/market/git/):
    paas market git setup https://gitlab.example/ai/marketplace.git < /root/marketplace-token

The Marketplace tab can do the same thing: as root, open **Publish → Set up**.

Options: `--branch <b>` (default `main`), `--name <n>` (the marketplace name people type after `@`, default `paas`),
`--ca <file>` (a CA for the GitLab certificate when the system trust store doesn't have it).

`paas market git status` shows where it is and when it last synced. `paas market git sync` syncs now, and `paas market git off` stops it.

## What happens

- Each skill, agent or MCP server someone publishes becomes `plugins/<name>/` (a plugin of its own) and an entry in
  `.claude-plugin/marketplace.json`. It is committed **as that person** and pushed. Unpublishing removes it.
  The platform's own skills and agents go in too.
- **No token is ever committed.** An MCP server's token becomes `${NAME_TOKEN}` in its `.mcp.json`. On the VM each person
  gives their own token, and outside the VM they set that environment variable.
- Plugins that others add to the repository, from GitLab, a laptop or another VM, show up in the Marketplace tab and can
  be added like any other item. A name that is already taken in git is not overwritten. Publish shows that the name is taken.
- Root keeps one clone in `/opt/paas/market-git`, readable by everyone, so people on the VM need no GitLab account. A
  timer syncs it every 10 minutes (`paas-market-git.timer`), and it also syncs right after each Publish
  (`paas-market-git.path`, which watches `/opt/paas/marketplace/git-queue`). Ratings and usage counts stay on the VM.

## Use it outside the VM

Claude Code:

    /plugin marketplace add https://gitlab.example/ai/marketplace.git
    /plugin install vm-check@paas

omp (Oh My Pi reads the same `.claude-plugin/marketplace.json`):

    omp plugin marketplace add https://gitlab.example/ai/marketplace.git
    omp plugin install vm-check@paas

To give a whole team the marketplace, add it to their managed settings:
`"extraKnownMarketplaces": {"paas": {"source": {"source": "git", "url": "https://gitlab.example/ai/marketplace.git"}}}`.

## Notes

- If GitLab protects the branch, either let the token's user push to it, or use `--branch` with an unprotected branch
  and merge from there.
- If GitLab has a push rule that only lets committers with a verified email push, commits fail because their author is
  `<person>@<vm>`. Pass `--email-domain example.com` to use `<person>@example.com` instead.
- Several VMs can share one repository: run the same `paas market git setup <url>` on each. Each VM commits what its own
  people publish, and removes only what it wrote. That replaces the read-only Marketplace server on port 3443 for sharing
  between VMs.
