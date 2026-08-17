---
name: playscope-setup
description: Use when wiring the PlayScope SDK into a Unity game or fixing an integration that is not reporting — "add PlayScope to my project", "set up the SDK", "where do I put the SDK key", "PlayScope shows no sessions", "the dashboard is empty", "sessions stopped arriving", "my events don't appear", or a question about which PlayScope calls a game must make itself. Installs the UPM package, wires the settings asset and Initialize call, and closes the loop by confirming through the PlayScope MCP tools that a real session landed.
---

# Wire the PlayScope SDK into a Unity project

## Preconditions

- [ ] Confirm this is a Unity project — `Packages/manifest.json` and an `Assets/` directory must exist.
- [ ] Check whether the SDK is already installed before changing anything: `com.playscope.sdk` in `Packages/manifest.json`, and any existing `PlayScope.Initialize` call.
- [ ] Never write an SDK key into source, a scene, or a commit. The key lives in `Resources/PlayScopeSettings.asset`, and that asset is what the user configures through the Editor menu.
- [ ] Read the package's own docs before improvising steps — once installed they are under `Packages/com.playscope.sdk/Documentation/`: `integration-guide.md`, `configuration.md`, `api-reference.md`, `dashboard-navigator.md`. They are the source of truth; this skill only sequences them.

## Install

- [ ] Add the package to `Packages/manifest.json`, pinned to a tag, never to a branch — CI bumps the version on every push:

  ```json
  "com.playscope.sdk": "https://github.com/FlameHand/com.playscope.sdk.git#v0.6.40"
  ```

- [ ] Ask the user to confirm the tag they want if they have a version policy; otherwise use the latest published tag and say which one you used.
- [ ] The package depends on UniTask and pulls it as a git dependency. If the project already vendors UniTask by a different path, flag the conflict instead of editing their manifest twice.
- [ ] Tell the user to let Unity resolve the package and report any compile error back before continuing.

## Configure

- [ ] Have the user create the settings asset through the Editor menu **PlayScope ▸ Settings** and paste the `ps_live_…` key from the dashboard (**Settings → Projects**). The key is shown once at project creation and again only after a rotation.
- [ ] Do not create or hand-edit `PlayScopeSettings.asset` yourself — it is a Unity asset with a GUID-bearing `.meta`, and a hand-written one loads as broken.
- [ ] Confirm `PlayScope.Initialize()` is called as early as possible — `Awake()` on a `DontDestroyOnLoad` bootstrapper, or the first entry in the DI container. Anything recorded before initialization is lost.
- [ ] Use the parameterless `Initialize()` when one key covers the project. Use `Initialize(new PlayScopeContext { … })` only when the key is environment-dependent or extra `session_start` metadata is needed.
- [ ] Rotation invalidates the old key immediately with no overlap window — never propose a rotation for a build that is already in players' hands.

## Wire the minimum useful surface

The SDK handles sessions, lifecycle, crashes, performance metrics and log capture on its own. The game must supply the parts only the game knows:

- [ ] `SetUserData` once the player identity is known.
- [ ] `SetInitialState` once the save file is loaded, before the first scene transition.
- [ ] `UpdateState` on every meaningful profile change afterwards.
- [ ] `SetScreen` on every screen change — screens scope the actions under them on the timeline.
- [ ] `TrackAction` for player intent worth reading back during an investigation.
- [ ] Operation pairs where they apply: `StartAd`/`EndAd`, `StartPurchase`/`EndPurchase`, `StartHTTP`/`EndHTTP`. An unmatched pair is what later shows up as an open operation during a crash investigation, which is the point.
- [ ] Keep telemetry out of gameplay classes. The shipped `Samples~/Merge2048` sample subscribes to plain C# events from one `Integration/` folder — follow that shape rather than sprinkling `PlayScope.*` through game logic.

## Close the loop — this step is the skill

An integration is not done because the code compiles. It is done when the data is visible.

- [ ] Have the user run the game once, then quit it properly so the session finalizes.
- [ ] If the `playscope` MCP server is connected, call `search_sessions` for the last hour with the project's `project_id` and confirm the session is there. Resolve `project_id` from `.playscope/project.json`, from `CLAUDE.md`, or by asking for the dashboard URL.
- [ ] Confirm the session carries the expected platform, app version, screens and user id — an arriving session with empty state means `SetInitialState` never ran.
- [ ] If the MCP server is not connected, fall back to checking the dashboard by hand — the server is optional for this skill. Mention it can be added with `claude mcp add playscope -- npx -y @playscope/mcp` plus `/playscope:login`.

## When nothing arrives

Work down this list in order, stopping at the first hit:

- [ ] No key or a placeholder key in the settings asset.
- [ ] `Initialize` never called, or called after the code that produces the events.
- [ ] `401` on ingest — the key was rotated and the build carries the old one.
- [ ] The app was killed by the debugger or the Editor stop button, so the session never finalized. Quit through the app itself.
- [ ] No network on the device, or an offline queue still holding the batch — the SDK stores and retries, so wait for a connected run before declaring failure.
- [ ] Looking at the wrong project in the dashboard, or a time filter excluding the run.

## Report back

- [ ] State exactly what changed: the manifest line, the pinned tag, the call sites added.
- [ ] State what the user still has to do by hand in the Unity Editor, as a numbered list.
- [ ] End with the verification result: the session id that proved the pipeline works, or the specific step that is blocking it.
