# Sample Tool

Starter lobby tool template for **MPM Core v0.2.0**.

## Features demonstrated
- Overlap-free lobby overlay panel registered with `mpm-core`'s `lobby_ui.register_panel(panel)`.
- Cross-mod messaging via `event_bus` (`on`, `off`, `emit_event`).
- Trilingual UI labels via `locale.pick(en, cn, tw)`.
- Loader API v2 + `requireVersions` manifest constraints.

## Packaging & Linting
```bash
node /path/to/mpm-core/tools/lint.mjs .
node /path/to/mpm-core/tools/pack.mjs --dir . --out ./dist
```
