---
description: Authenticate the PlayScope MCP server (RFC 8628 device flow) and verify stored credentials
allowed-tools: Bash, Read
---

Authenticate this machine against PlayScope.

The MCP server is not shipped by this plugin — it is added to the client
separately (`claude mcp add playscope -- npx -y @playscope/mcp`). This command
only handles credentials, and works whether or not the server is wired up yet.

1. Check the current state first:

   ```bash
   npx -y @playscope/mcp whoami
   ```

2. If credentials are missing or expired, start the device flow. It opens the
   dashboard in a browser and waits for the user to approve:

   ```bash
   npx -y @playscope/mcp login
   ```

   Use `login --force` only when valid credentials already exist and the user
   explicitly wants to re-authenticate as a different account.

3. Re-run `whoami` and report the account and expiry.

4. Tell the user to restart the Claude Code session if the `playscope` MCP
   tools were already loaded without credentials — the server picks up the
   stored token at startup.

Notes:

- Requires Node 22+.
- Credentials are stored at `~/.config/playscope/credentials.json` with mode
  `0600`. Never print the token itself.
- The access token refreshes silently for 30 days; `logout` removes it.
