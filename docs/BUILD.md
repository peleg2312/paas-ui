# Building the UI bundle

`ui/bundle` holds the web UI ready for an offline VM: Node.js, the built app and its Linux x86_64 `node_modules`,
split into 45 MB parts (GitHub refuses files over 100 MB). Rebuild it after changing `ui/build/brand/*`,
`ui/branding.json`, or the upstream version.

```sh
sh ui/build/build-bundle.sh        # needs git, node/npm, curl and docker (colima on a Mac); about 5-25 minutes
```

1. Clones [CloudCLI](https://github.com/siteboon/claudecodeui) at the commit pinned in `build-bundle.sh` (`COMMIT`).
2. `ui/build/brand/brand.py` brands it: the words from `ui/branding.json`, the logo, colours, and the additions in
   `brand/overlay` (system sign-in, download and preview routes, the Tools on / Plain chat chip, the context meter, git sign-in).
   Every edit checks that the upstream text is still there, so an upstream change fails loudly.
3. Builds the client and server on this machine.
4. Installs the runtime `node_modules` in a `node:22-bullseye` container (Linux x86_64; its glibc is older than RHEL 9's,
   so the native modules `better-sqlite3`, `node-pty` and `bcrypt` run there). Cached by lock file and Node version.
5. Packs `ui/bundle/paas-ui-<version>.tar.gz.part-*`, `SHA256SUMS` and `VERSION`.

`install.sh` (through `ui/install-ui.sh`) unpacks a bundle only when its checksum changed.

## Branding

Change `ui/branding.json` and rebuild:

| Key | Where it shows |
|---|---|
| `name`, `short_name` | page title, sidebar, sign-in page, installed-app name |
| `tagline` | under the name in the sidebar |
| `examples` | example prompts on the empty chat page |
| `notice` | the line under the examples |
| `plain_chat` | the instructions of a "Plain chat" message (Tools on chip off: no tools) |

The logo is `ui/build/brand/logo.svg`; the PNG icons are in `ui/build/brand/overlay/public`.

## Behind a proxy

With `HTTPS_PROXY` set, the build container shares the host's network and gets the proxy settings, and the CA file
named by `NODE_EXTRA_CA_CERTS` (or `SSL_CERT_FILE`) is mounted into it. Packages a lock file names on another registry
are fetched from `registry.npmjs.org`, and ripgrep's binary from github.com directly (its installer would ask
`api.github.com`).

## Tabs

The tabs in `ui/tabs` are plain ES modules loaded by the UI, not part of the bundle: edit them and run `install.sh`.
Shared styles and helpers are in `ui/tabs/shared.js`; after changing it run `python3 ui/tabs/sync-shared.py`
([ui/tabs/README.md](../ui/tabs/README.md)).
