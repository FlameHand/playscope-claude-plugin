# PlayScope for Claude Code

Official [Claude Code](https://claude.com/claude-code) plugin for
[PlayScope](https://playscope.dev) — session recording and crash analysis for
Unity games.

This repository is also the plugin marketplace: adding it gives Claude Code the
`playscope` plugin, which bundles three skills, three commands, and the
read-only [`@playscope/mcp`](https://www.npmjs.com/package/@playscope/mcp)
server.

## Install

```bash
claude plugin marketplace add FlameHand/playscope-claude-plugin
```

Then, inside a Claude Code session:

```
/plugin install playscope@playscope
/playscope:login
```

`login` runs the RFC 8628 device flow — the browser opens, you approve, and the
token is stored at `~/.config/playscope/credentials.json` (mode `0600`). No key
is ever pasted into a config file.

### For a whole team

Commit this to `.claude/settings.json` in your game repository and everyone on
the team gets the plugin automatically:

```json
{
  "extraKnownMarketplaces": {
    "playscope": {
      "source": { "source": "github", "repo": "FlameHand/playscope-claude-plugin" }
    }
  },
  "enabledPlugins": { "playscope@playscope": true }
}
```

Each developer still runs `/playscope:login` once — credentials are personal.

Optionally add `.playscope/project.json` next to it so the skills stop asking
which project to query:

```json
{ "project_id": "00000000-0000-0000-0000-000000000000" }
```

The project UUID is the one in your dashboard URL,
`https://playscope.dev/projects/<project_id>/…`.

## What you get

| Skill | Triggers on | What it does |
| --- | --- | --- |
| `playscope-investigate` | a session id, a pasted stack trace, "why did this crash" | Timeline, reconstructed state at the failure, open operations, cross-session blast radius — correlated with your local code. Reports facts, hypothesis, and gaps separately. |
| `playscope-report` | "top errors", "did 1.4.2 regress", release health | Error frequency across versions, platforms and time, as a comparison table with an explicit verdict. |
| `playscope-setup` | "add PlayScope to my project", "the dashboard is empty" | Installs the Unity UPM package, wires the settings asset and `Initialize`, then confirms through the API that a real session landed. |

| Command | Purpose |
| --- | --- |
| `/playscope:login` | Device-flow authentication + credential check |
| `/playscope:session <id\|url>` | Jump straight into an investigation |
| `/playscope:report [version] [window]` | Jump straight into an aggregate report |

## Requirements

- Node 22+ (the MCP server runs via `npx`)
- A PlayScope account — the free plan is enough for the tools above
- For `playscope-setup`: a Unity 2021.3+ project

Plan limits are enforced server-side. A tool returning `403` means your plan or
token scope does not cover it; the skills report which plan is required rather
than retrying.

## Not using Claude Code?

The skills are the packaging, not the substance — everything they do goes
through the MCP server, which is client-agnostic. Point any MCP-capable agent
at `@playscope/mcp` (stdio) or at `mcp.playscope.dev` (SSE); see the
[MCP guide](https://playscope.dev/docs/mcp-guide).

## Layout

```
.claude-plugin/marketplace.json      marketplace listing
plugins/playscope/
  .claude-plugin/plugin.json         plugin manifest
  .mcp.json                          MCP server wiring (npx @playscope/mcp)
  commands/                          slash commands
  skills/                            skills
```

## License

MIT
