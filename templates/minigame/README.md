# Sample Minigame

Starter minigame template for **MPM Core v0.2.0**.

## Features demonstrated
- Declarative minigame registration via `mpm-core`'s `register_minigame(spec, loader)` (dynamic slot `>= 1000`).
- Optional team mode support via `create_team_support()` with clean FFA fallback.
- Pooled FX via `create_fx_pool()`.
- Local player tagging (`mpm_local_player`) for `player-spotlight` compatibility.
- Loader API v2 + `requireVersions` manifest constraints.

## Packaging & Linting
```bash
node /path/to/mpm-core/tools/lint.mjs .
node /path/to/mpm-core/tools/pack.mjs --dir . --out ./dist
```
