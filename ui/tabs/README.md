# UI tabs

Each tab is `<name>/index.js` (`mount(container, api)`, `unmount`). The host loads it through a Blob URL, so a tab
cannot import sibling files.

## Shared module

`shared.js` is the one place for the common stylesheet and helpers. `sync-shared.py` pastes it at the top of every
`*/index.js`, between the `// >>> paas shared` and `// <<< paas shared` lines. Never edit that block in a tab.

- Edit `shared.js`, then run `python3 ui/tabs/sync-shared.py`.
- `python3 ui/tabs/sync-shared.py --check` exits 1 when a tab is out of date.
- Give the tab's root element class `paas` and add `<style>${PAAS_CSS}</style>`.
- Helpers: `esc`, `el`, `icon`, `header(title, sub, actionsHtml)`, `skeleton(kind)`, `loading`, `refreshing`, `enterRows`, `kbd`, `moreButton`, `rowMenu`, `checklist`, `tags(list, max)`, `errorBlock`, `emptyBlock`, `statusLine`, `confirmInline`, `busy`, `modal`, `toast`, `searchBox`, `switchEl`, `callout`,
  `fmtSize`, `fmtTime`. A tab must not define these names itself (sync drops a duplicate one-line `esc`, `fmtSize`, `fmtTime`).
- No `alert`/`confirm`/`prompt`: use `confirmInline` and `statusLine`.
- The tokens and components, and when to use which: `DESIGN.md`.
- Backends: `shared-server.js` (`explainFailure(err, stdout, stderr, tool, gitServer)`: a failed command as one plain sentence,
  full output to the log) is pasted into every `*/server.js` that has the `// >>> paas server shared` and `// <<< paas server shared` lines.
