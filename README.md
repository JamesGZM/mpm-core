<div align="center">

# MPM Core

### MIT-licensed shared runtime library & one-stop mod development SDK for *Machine Party*.

Build, test, lint, and package Godot `4.5.2` gameplay and lobby mods for [Machine Party](https://store.steampowered.com/app/4108000/Machine_Party/) with zero npm dependencies.

<p align="center">
  <a href="https://github.com/JamesGZM/mpm-core/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/JamesGZM/mpm-core/ci.yml?branch=main&amp;style=flat-square&amp;label=CI" height="24" alt="CI status"></a>
  <a href="https://github.com/JamesGZM/mpm-core/releases/latest"><img src="https://img.shields.io/github/v/release/JamesGZM/mpm-core?style=flat-square&amp;label=release&amp;color=C99A49" height="24" alt="Latest release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-3B82F6?style=flat-square" height="24" alt="License: MIT"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Godot-4.5.2-478CBF?style=flat-square" height="24" alt="Godot: 4.5.2">
  <img src="https://img.shields.io/badge/Steam-Machine%20Party%20v2.1.2-7A2431?style=flat-square" height="24" alt="Steam: Machine Party v2.1.2">
</p>

**[For Players](#for-players)** · **[For Mod Developers](#for-mod-developers)** · [Documentation](docs/README.md) · [Changelog](CHANGELOG.md)

**English** · [简体中文](docs/readme/README.zh-CN.md) · [繁體中文](docs/readme/README.zh-TW.md)

</div>

---

## For Players

`mpm-core` is a shared library mod required by modern *Machine Party* minigames and lobby tools. It adds no standalone gameplay on its own.

- **Recommended (Automatic)**: Install any mod that requires `mpm-core` using [Machine Party Mod Manager](https://github.com/JamesGZM/machine-party-mod-manager) — the manager downloads, verifies, and keeps `mpm-core` up to date automatically.
- **Manual Install**: Download `mpm-core-0.2.0.zip` from [GitHub Releases](https://github.com/JamesGZM/mpm-core/releases/latest) (verify its SHA-256 against `SHA256SUMS.txt`), then extract it into `<game>/mods/mpm-core/` so that `<game>/mods/mpm-core/mod.json` exists next to `Machine Party.exe` / `Machine Party.pck`.

## For Mod Developers

Requires **Node.js `>= 22`** (zero npm dependencies) and **Godot `4.5.2`** (for headless GDScript tests). Set `GODOT_BIN=/path/to/Godot` if `godot` is not on your `PATH`.

```bash
# 1. Clone the SDK and verify your local environment
git clone https://github.com/JamesGZM/mpm-core.git && cd mpm-core
npm run verify

# 2. Scaffold a new minigame or lobby tool OUTSIDE this repo
npm run new-mod -- laser-tag --template minigame --out ../my-mods/laser-tag --author "Your Name"
npm run new-mod -- room-timer --template tool --out ../my-mods/room-timer --author "Your Name"

# 3. Run the scaffolded headless Godot smoke test (absolute --script path)
(cd ../my-mods/laser-tag && "${GODOT_BIN:-godot}" --headless --path "$OLDPWD/src" --script "$(pwd)/smoke_test.gd")

# 4. Lint and package your mod into a deterministic ZIP
node tools/lint.mjs ../my-mods/laser-tag
node tools/pack.mjs --dir ../my-mods/laser-tag --out ../my-mods/dist
```

See the step-by-step [Getting Started Guide](docs/en/getting-started.md) and full [SDK Reference](docs/en/sdk-reference.md).

## Architecture

```mermaid
flowchart LR
  manager["Desktop Manager\n(machine-party-mod-manager)"] --> loader["Built-in Loader v7\n(API v2)"]
  loader --> core["mpm-core v0.2.0\n(priority -100, MIT)"]
  core --> mods["Gameplay & Tool Mods\n(Minigames / Lobby Tools)"]
```

## Repository layout

| Directory | Purpose |
| --- | --- |
| `src/` | Runtime mod payload (`mpm-core v0.2.0`, `priority: -100`): Minigame Hub v3, Lobby UI Coordinator v2, `event_bus`, `locale`, `minigame_sdk`, `fx_pool`, `hook_chain`, and `team_support`. |
| `harness/` | Reusable headless Godot test harness (`mock_loader.gd` for Loader API v2 / Loader v7 + `mock_game_env.gd`). |
| `templates/` | Working starter templates for `minigame` and `tool` mods (including runnable `smoke_test.gd`). |
| `tools/` | Zero-dependency Node 22 CLI tools: `lint.mjs`, `pack.mjs`, and `new-mod.mjs`. |
| `tests/` | Self-contained Node + Godot `4.5.2` headless test suite (runtime, templates, linter, packager, docs). |
| `docs/` | Trilingual developer documentation (`en`, `zh-CN`, `zh-TW`) and homepage translations. |

## Runtime API highlights (`v0.2.0`)

At startup (`priority: -100`), `mpm-core` publishes its API dictionary on `Engine.get_meta(&"mpm_core")` and `loader.registry("mpm_core")`, and registers helper scripts under `res://mods_mpm_core/`:

| Service / Helper | Purpose |
| --- | --- |
| `minigame_sdk` / `register_minigame(spec, loader)` | Dynamic high-ID Hub v3 slot allocation (`>= 1000`), mode/team admission gating, CRT picker/briefing integration, and crash-safe custom playlist sidecar persistence. |
| `create_team_support()` / `team_support_script` | Native [Team Party](https://github.com/JamesGZM/machine-party-mod-manager/tree/main/mods/team-party) integration (`res://mods_mpm_core/team_support.gd`) with automatic FFA fallback. |
| `create_fx_pool()` / `fx_pool_script` | Reusable persistent node pool (`MpmFxPool`) with warmup and timed auto-release. |
| `lobby_ui` (Coordinator v2) | Overlap-free lobby overlay panel stacking without touching vanilla lobby buttons. |
| `event_bus` | Lightweight cross-mod pub/sub messaging with automatic dead-callable pruning. |
| `locale` | Trilingual locale detection (`is_tw_locale`, `is_cn_locale`) and text selector (`pick`). |
| `hook_chain` | Priority-ordered method-level hook chain (`add_hook`, `invoke`, `ctx.next`). |

## Documentation & project links

- **Documentation Index**: [docs/README.md](docs/README.md)
- **English Guides**: [Getting Started](docs/en/getting-started.md) · [SDK Reference](docs/en/sdk-reference.md) · [Versioning](docs/en/versioning.md) · [Publishing](docs/en/publishing.md)
- **Project Governance**: [AGENTS.md](AGENTS.md) · [CHANGELOG.md](CHANGELOG.md) · [CONTRIBUTING.md](CONTRIBUTING.md) · [SECURITY.md](SECURITY.md) · [LICENSE](LICENSE)
- **Companion Manager**: [JamesGZM/machine-party-mod-manager](https://github.com/JamesGZM/machine-party-mod-manager)

## License & notice

Released under the [MIT License](LICENSE).

*MPM Core is an independent community project and is not affiliated with, endorsed by, or sponsored by the developers or publishers of **Machine Party**.*
