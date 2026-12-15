# Example brain

The smallest useful brain for the PaaS web UI. Copy this folder into its own git repository and change it.

| Path | What it is |
|---|---|
| `paas-brain.json` | Optional: the title and description shown in the Brain tab |
| `CLAUDE.md` | Optional: rules Claude reads in every chat while the brain is on |
| `skills/<name>/SKILL.md` | Skills: routines the person calls with `/<name>`, or Claude picks by their description |
| `agents/<name>.md` | Agents: helpers Claude hands a task to |
| `commands/`, `hooks/hooks.json`, `.mcp.json` | Optional: slash commands, hooks, MCP servers (standard Claude Code plugin layout) |
| `paas/tabs/<tab>/` | Optional: UI tabs this brain adds (same format as `ui/tabs/` of the platform) |

Add it to a VM (as root):

```sh
paas brain add example /path/to/paas-ui/brains/example        # a folder: copied
paas brain add example https://git.example.com/team/example.git   # a git repository: cloned, `paas brain update` pulls it
```

See [docs/BRAINS.md](../../docs/BRAINS.md) for every shape a brain can have.
