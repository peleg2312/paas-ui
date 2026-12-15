# Brains

A brain is a git repository (or a folder) of Claude Code content. The platform knows nothing about what a brain is
for: a storage team, a support desk and a coding guild each keep their own brain, and a person can have all of them on.

## Shapes that work as they are

`paas brain add` looks at the repository and, when needed, writes a small description of its shape *into the VM's copy
only* (untracked, listed in that clone's `.git/info/exclude`). Nothing is committed to the brain's repository.

| The repository has | It becomes |
|---|---|
| `.claude-plugin/marketplace.json` (a plugin marketplace) | every plugin listed there |
| `.claude-plugin/plugin.json` at the top (one plugin) | that plugin |
| `skills/`, `agents/`, `commands/`, `hooks/` or `.mcp.json` at the top | one plugin named `brain-<name>` |
| a `.claude/` folder with those (a project-style setup) | one plugin made from `.claude/` |
| only a `CLAUDE.md` (or `rules/main.md`) | its rules, nothing else |

Also picked up when present:

- `CLAUDE.md` (or `.claude/CLAUDE.md`, or `rules/main.md` as in the team brains storage-mcp-servers' `publish.py`
  writes): imported into each person's `~/.claude/CLAUDE.md` while the brain is on, inside a marked block
  (`# >>> brain <name>` ... `# <<< brain <name>`). Removed again when the brain is switched off. A team brain's
  `main.md` imports its neighbours as `@~/.claude/brain/<file>`; for a person who has no such file, the brain's own
  `rules/<file>` is imported in the same block.
- Reference docs the rules import from a `docs/` (or `reference/`, `knowledge/`, `kb/`) folder, e.g. `@docs/ports.md`:
  in omp they are not inlined but found on demand (paas-smart-picker, docs/OMP.md "Extensions"; one line in the
  prompt names the set). Rules, `rules/` files and anything with `smart-picker: always` (or `always: true`) in its
  front matter stay in full from the start; `smart-picker: search` sends any other imported file behind search.
  Claude Code inlines every import as before.
- `paas/tabs/<tab>/manifest.json`: UI tabs the brain adds (same format as [`ui/tabs`](../ui/tabs/README.md)). They
  appear for people who have the brain on, after a page reload.
- `paas-brain.json`: optional description of the brain for the Brain tab, and paths for unusual layouts:

```json
{"title": "Team X", "description": "Runbooks and checks of team X", "rules": "docs/RULES.md", "tabs": "ui/tabs", "plugin": "claude"}
```

Root can set the same keys without changing the repository: `/etc/paas/brains/<name>.json`.

## What happens when a person switches a brain on

`paas brain on <name>` (the Brain tab calls it) runs as that person:

1. `claude plugin marketplace add /opt/paas/brains/<name>` and `claude plugin install <plugin>@<marketplace>` for each
   plugin. The plugins are read from the VM's copy, so an update reaches everyone.
2. The brain's rules are imported into `~/.claude/CLAUDE.md`.
3. The settings root gave the brain (`paas brain env`) go into `~/.claude/settings.json` `"env"`.
4. The brain's tabs are copied into `~/.claude-code-ui/plugins/brain-<name>-<tab>`.

What was done is kept in `~/.claude/paas-brains.json`, so `off` undoes exactly that and nothing of the person's own
(and deletes Claude Code's copy of the plugins, `~/.claude/plugins/cache/<marketplace>`).

`paas brain remove <name>` (root) switches the brain off for every person who has it on, as that person, before it
deletes the VM's copy.

The VM's copies are owned by root and readable (never writable) by group `paas-users`.

## Default and required brains

- **Default**: switched on for a person at their first sign-in. They can switch it off.
- **Required**: on for everyone, always. Its plugins are also written into
  `/etc/claude-code/managed-settings.json`, which people cannot override. Use it for guards (a hook that blocks
  dangerous commands) or house rules.

## Team brains (by Linux / AD group)

A brain can belong to teams: `paas brain add <name> <url> --groups storage-team,storage-ops` (or later
`paas brain set <name> --groups g1,g2`, `--no-groups` to open it to everyone; installer: `--brain-groups name=g1,g2`).
Group names are the ones `id -nG <person>` prints (local groups, or AD groups as sssd shows them) and are compared
case-insensitively, like `/etc/paas/allowed-groups` at sign-in.

Each person works with **one team brain at a time**. A required brain without groups (a VM-wide guard, the house
rules) stays on beside it; every other brain is a team brain, and switching to one replaces the last.

- Only members see a brain with groups (`paas brain list`, the Brain tab) and only members can switch to it. Root sees
  every brain; `list --json` and `show --json` carry `groups` and `for_me` (whether the person running it is a member).
- At sign-in (`paas brain sync`), a person with no team brain on gets one: their team's **default** brain (once:
  switching to another brain sticks), else, at their first sign-in, the VM's default brain without groups.
- **Required** with groups: it is the team brain of every member, at every sync, in place of any other, and
  `paas brain off` refuses it for them. It is not written into the managed settings (those apply to everyone on the VM).
- Someone who leaves all of a brain's groups has it switched off at their next sync.
- Personal extras (Marketplace items, their own MCP servers) stay theirs on top of the team brain.

## Updates

`paas brain update` pulls every brain (a folder brain is copied again). People get the change at their next sign-in,
or at once with `paas user provision --all` (root's Brain tab: "Apply now"). A plugin's skills and agents are read from
the VM's copy, so most changes show up in the next new chat even before that.

## Private repositories

`paas user git-token <host>` stores one token for every https repository on that host (a group token), or
`paas user git-token <host>/<group>/<project>.git` for one repository. `paas-brain` and everyone's git use it.

## Start a brain

Copy [`brains/example`](../brains/example) into a new repository, change it, and add it:
`paas brain add <name> <its git url>`.
