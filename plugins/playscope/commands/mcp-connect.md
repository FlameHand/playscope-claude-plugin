---
description: Connect PlayScope end to end — install the MCP server if missing, authenticate, and verify the tools work
argument-hint: [--force] [--scope user|project|local]
allowed-tools: Bash, Read, Write, BashOutput
---

Get this machine fully connected to PlayScope. Run every step yourself and stop
at the first one that fails — do not hand the user a list of commands to run.

Arguments: $ARGUMENTS (`--force` re-authenticates even when credentials exist;
`--scope` sets where the server registration is written, default `user`).

## 1. Runtime

```bash
node --version
```

The server needs Node 22+. On an older or missing Node, stop and say so — the
rest of this flow cannot work.

## 2. Pick a launcher that actually works

Everything below — the CLI calls *and* the registration — must use the same
invocation, so settle it once:

```bash
npx -y @playscope/mcp whoami
```

- It prints account lines, or "Not logged in" → `npx -y @playscope/mcp` is your
  launcher. Continue.
- It fails with `'playscope-mcp' is not recognized` (or any shell "command not
  found" for the bin) → **npx bin resolution is broken here; this is the normal
  case on Windows.** Do not retry npx in another shell, it fails the same way.
  Install globally instead:

  ```bash
  npm i -g @playscope/mcp
  ```

  and use `playscope-mcp` as the launcher from here on. Registering the server
  as `npx -y @playscope/mcp` on such a machine produces a server that never
  starts, which surfaces later as silently missing tools.

Call the chosen one **LAUNCHER** below.

## 3. Is the server already registered?

```bash
claude mcp get playscope
```

- Exit 0 → registered. Check that its configured command matches LAUNCHER; if
  it doesn't (typically an `npx` registration on a machine where npx can't
  resolve the bin), re-register: `claude mcp remove playscope` then step 4.
- Exit 1 / "No MCP server named" → step 4.

## 4. Register it

```bash
claude mcp add playscope --scope user -- <LAUNCHER>
```

so either `-- npx -y @playscope/mcp` or `-- playscope-mcp`.

Use `--scope project` only when the user explicitly asks for it — that scope
writes `.mcp.json` into the repository and commits the choice for everyone.
`local` keeps it to this project for this user only.

Confirm with `claude mcp get playscope` before continuing.

## 5. Credentials

```bash
<LAUNCHER> whoami
```

- Exit 1 / "Not logged in" → authenticate, step 6.
- Exit 0 → it prints `Refresh expires`. Compare that date against today
  yourself; `whoami` does not validate it. Expired, or `--force` was passed →
  step 6. Otherwise report the account state and go to step 7.

## 6. Authenticate (device flow)

`login` prints a URL and a code, then blocks polling until the user approves in
the browser, so run it in the background and relay the code immediately —
never let the user sit in front of a silent terminal:

```bash
<LAUNCHER> login
```

Run this with `run_in_background: true`, then read its output with BashOutput
until the verification URL and user code appear, and post both in the chat.
Add `--force` when credentials already exist, otherwise the CLI exits 1 with
"Already logged in".

Keep checking the background output until it prints `Logged in.` or fails.
On `access_denied` the user rejected it in the dashboard; on `expired_token`
the code timed out — start step 6 over.

## 7. Verify

```bash
<LAUNCHER> whoami
```

Then check whether the `playscope` MCP tools are loaded in this session. If
they are not, that is expected on a fresh registration — the client connects to
MCP servers at startup. Tell the user to restart the Claude Code session, and
that the tools will be there afterwards.

## 8. Remember the project (optional)

Every PlayScope tool takes a `project_id` and there is no tool that lists
projects, so the skills otherwise ask for it on every fresh session.

Offer to store it once: the UUID from the dashboard URL
`https://playscope.dev/projects/<project_id>/…`, written to
`.playscope/project.json` as `{"project_id": "<uuid>"}`. Ask before creating
the file, and check whether it already exists first.

## Report back

One short block: Node version, which launcher was used and why, server
registration (already present / added / re-registered, at which scope),
credential state and expiry, whether a session restart is needed, and whether a
project id is stored. End with the single next action, if any.

Never print a token, and never write one into a config file — credentials live
at `~/.config/playscope/credentials.json` (mode `0600`), or under
`%LOCALAPPDATA%\playscope\` on Windows.
