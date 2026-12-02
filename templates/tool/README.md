# Sample Tool

Starter lobby tool template for **MPM Core v0.2.0**.

## Features demonstrated
- Overlap-free lobby overlay panel registered with `mpm-core`'s `lobby_ui.register_panel(panel)` (guarded against duplicate lobby triggers).
- Cross-mod messaging via `event_bus` (`on`, `off`, `emit_event`).
- Trilingual UI labels via `locale.pick(en, cn, tw)`.
- Loader API v2 + `requireVersions` manifest constraints.
- Runnable headless Godot smoke test (`smoke_test.gd`, automatically excluded from release ZIPs).

> **Note**: You may choose any license you prefer in `mod.json` (defaults to `"MIT"`).

## Headless test, linting & packaging

Run from inside this mod directory:

```bash
# Run starter headless smoke test (requires Godot 4.5.2)
"${GODOT_BIN:-godot}" --headless --path /path/to/mpm-core/src --script "$(pwd)/smoke_test.gd"

# Static lint and deterministic ZIP build (smoke_test.gd is excluded automatically)
node /path/to/mpm-core/tools/lint.mjs .
node /path/to/mpm-core/tools/pack.mjs --dir . --out ./dist
```
