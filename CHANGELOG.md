# Changelog

All notable changes to **MPM Core** (`mpm-core`) are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to the [Versioning & Compatibility Policy](docs/en/versioning.md).

## [0.2.0] - 2026-12-02

### Added
- **Standalone MIT-licensed SDK repository** (`JamesGZM/mpm-core`) extracted as the canonical one-stop runtime library and mod development kit for **Machine Party** (Godot `4.5.2`, game `v2.1.2`).
- **Shared `team_support.gd` runtime helper**: Registered at `res://mods_mpm_core/team_support.gd` and exposed via `Engine.get_meta(&"mpm_core")["create_team_support"]`, `team_support_script`, and `loader.registry("mpm_core")` for native Team Party support with graceful FFA fallback.
- **Minigame Hub v3 (`HUB_VERSION = 3`)**: Consolidates `override_game.gd`, `override_local_game.gd`, `override_picker.gd`, and `override_playlist.gd`, cleanly superseding legacy Hub v1/v2 installations.
- **Shared runtime services**: `event_bus`, `locale`, `lobby_ui` (Lobby UI Coordinator v2), `minigame_sdk` (dynamic `>= 1000` slots, admission gating, crash-safe custom playlist sidecar), `create_fx_pool()` (`MpmFxPool`), and `hook_chain`.
- **MPML Loader API v2 / Loader v7 test harness** (`harness/mock_loader.gd`, `harness/mock_game_env.gd`) with 1:1 `minLoaderApi` and `requireVersions` compatibility validation.
- **Starter templates & zero-dependency Node 22 tooling**: `templates/minigame/`, `templates/tool/`, `tools/new-mod.mjs`, `tools/lint.mjs`, and deterministic `tools/pack.mjs`.
- **Trilingual developer documentation** (`en`, `zh-CN`, `zh-TW`) and CI/Release GitHub Actions workflows.

### Release Verification (`mpm-core-0.2.0.zip`)
- **Size**: `117483` bytes
- **SHA-256**: `d55ad16bba2181e6317ec4b15a7bf1f38405efc7f0a2ae2bc0b85401647fa8e3`
- **Minimum Loader API**: `2` (`minLoaderApi: 2`)
- **Target Game Version**: Steam Windows `v2.1.2` (Godot `4.5.2`)
