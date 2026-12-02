# Sample Minigame

Starter minigame template for **MPM Core v0.2.0**.

## Features demonstrated
- Declarative minigame registration via `mpm-core`'s `register_minigame(spec, loader)` (dynamic slot `>= 1000`, localized text, and `controls_data`).
- Optional team mode support via `create_team_support()` with clean FFA fallback.
- Pooled FX via `create_fx_pool()`.
- Local player tagging (`mpm_local_player`) for `player-spotlight` compatibility.
- Loader API v2 + `requireVersions` manifest constraints.
- Runnable headless Godot smoke test (`smoke_test.gd`, automatically excluded from release ZIPs).

> **Note**: `sample_minigame_game.gd` is a headless stage stub demonstrating `mpm-core` APIs. You may choose any license you prefer in `mod.json` (defaults to `"MIT"`).

## Headless test, linting & packaging

Run from inside this mod directory:

```bash
# Run starter headless smoke test (requires Godot 4.5.2)
"${GODOT_BIN:-godot}" --headless --path /path/to/mpm-core/src --script "$(pwd)/smoke_test.gd"

# Static lint and deterministic ZIP build (smoke_test.gd is excluded automatically)
node /path/to/mpm-core/tools/lint.mjs .
node /path/to/mpm-core/tools/pack.mjs --dir . --out ./dist
```
