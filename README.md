# MPM Core — Machine Party Mod SDK & Runtime Library

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**MPM Core** (`mpm-core`) is the standalone, MIT-licensed shared runtime library and one-stop mod development SDK for **Machine Party** (Godot `4.5.2`, game `v2.1.2`).

- **English**: [Getting Started](docs/en/getting-started.md) · [SDK Reference](docs/en/sdk-reference.md) · [Versioning](docs/en/versioning.md) · [Publishing](docs/en/publishing.md)
- **简体中文**: [快速开始](docs/zh-CN/getting-started.md) · [SDK 参考](docs/zh-CN/sdk-reference.md) · [版本规范](docs/zh-CN/versioning.md) · [发布指南](docs/zh-CN/publishing.md)
- **繁體中文**: [快速開始](docs/zh-TW/getting-started.md) · [SDK 參考](docs/zh-TW/sdk-reference.md) · [版本規範](docs/zh-TW/versioning.md) · [發佈指南](docs/zh-TW/publishing.md)

## What is included

| Directory | Purpose |
| --- | --- |
| `src/` | Runtime mod payload (`mpm-core v0.2.0`, `priority: -100`): Minigame Hub v3, Lobby UI Coordinator v2, `event_bus`, `locale`, `minigame_sdk`, `fx_pool`, `hook_chain`, and `team_support`. |
| `harness/` | Reusable headless Godot test harness (`mock_loader.gd` for Loader API v2 / Loader v7 + `mock_game_env.gd`). |
| `templates/` | Working starter templates for `minigame` and `tool` mods. |
| `tools/` | Zero-dependency Node 22 CLI tools: `lint.mjs`, `pack.mjs`, and `new-mod.mjs`. |
| `tests/` | Self-contained Node + Godot 4.5.2 headless test suite. |
| `docs/` | Trilingual developer documentation (`en`, `zh-CN`, `zh-TW`). |

## Quickstart

Requires **Node.js `>= 22`** and **Godot `4.5.2`** (for headless GDScript tests). Zero npm dependencies.

```bash
# 1. Verify runtime, templates, linter, and deterministic ZIP build
npm run verify

# 2. Scaffold a new minigame or lobby tool mod
npm run new-mod -- laser-tag --template minigame --out ./my-mods/laser-tag
npm run new-mod -- room-timer --template tool --out ./my-mods/room-timer

# 3. Lint and pack your mod into a deterministic ZIP
node tools/lint.mjs ./my-mods/laser-tag
node tools/pack.mjs --dir ./my-mods/laser-tag --out ./dist
```

Set `GODOT_BIN=/path/to/Godot` if `godot` is not on your `PATH`.

## Runtime highlight (`v0.2.0`)

At startup (`priority: -100`), `mpm-core` publishes its public API dictionary on `Engine.get_meta(&"mpm_core")` and `loader.registry("mpm_core")`, and registers helper scripts under `res://mods_mpm_core/`:

- `register_minigame(spec, loader)` / `unregister_minigame(mod_id, loader)` — dynamic high-ID Hub v3 slots (`>= 1000`) with mode/team admission rules.
- `create_team_support()` & `res://mods_mpm_core/team_support.gd` — native Team Party integration with automatic FFA fallback.
- `create_fx_pool()` — reusable persistent node pool (`MpmFxPool`) with warmup and timed auto-release.
- `lobby_ui.register_panel(ctrl)` — overlap-free lobby overlay stacking (Coordinator v2).
- `event_bus`, `locale`, `hook_chain` — cross-mod messaging, trilingual locale helpers, and priority-ordered method hooks.

## License

MIT License — see [LICENSE](LICENSE).
