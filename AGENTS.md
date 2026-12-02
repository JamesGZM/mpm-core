# Project development rules

Read [`README.md`](README.md) and [`docs/en/sdk-reference.md`](docs/en/sdk-reference.md) before making structural or public API changes. Explicit user instructions take precedence.

## Repository responsibilities

- `src/`: Runtime mod payload packaged into `dist/mpm-core-<version>.zip` (`priority: -100`, `minLoaderApi: 2`). Exposes `event_bus`, `locale`, `lobby_ui`, `minigame_sdk`, `hook_chain`, `create_fx_pool`, `create_team_support`, and Minigame Hub v3 overrides (`override_*.gd`) via `Engine` meta `&"mpm_core"` and `loader.registry("mpm_core")`. `src/project.godot` is for headless testing only and is excluded from release ZIPs.
- `harness/`: Reusable headless Godot test harness (`mock_loader.gd` matching MPML Loader API v2 / Loader v7 semantics, plus `mock_game_env.gd`). Keep `check_manifest_compatibility()` and `_parse_numeric_version()` in 1:1 parity with `mpm_bootstrap.gd` v7.
- `templates/`: Working starter templates (`templates/minigame/`, `templates/tool/`) consumed by `tools/new-mod.mjs`. Every template includes a runnable `smoke_test.gd` and must pass `tools/lint.mjs`, `tools/pack.mjs`, and headless Godot tests.
- `tools/`: Zero-dependency Node.js (`>= 22`) CLI tools:
  - `tools/pack.mjs`: Deterministic LF-normalized `ZIP_STORED` packager + `CORE_VERSION` parity check.
  - `tools/lint.mjs`: Static GDScript + `mod.json` schema/constraint + `CORE_VERSION` linter.
  - `tools/new-mod.mjs`: Third-party mod scaffolding CLI.
- `tests/`: Self-contained Node + Godot 4.5.2 headless test suite (`mpm-core`, `templates`, `lint`, `pack`, `docs`).
- `docs/`: Trilingual developer documentation (`docs/en`, `docs/zh-CN`, `docs/zh-TW`, `docs/readme/README.{zh-CN,zh-TW}.md`, `docs/README.md`).

## Runtime & Godot 4.5.2 red lines

All GDScript files in `src/`, `harness/`, and `templates/` must stay strictly compatible with **Godot `4.5.2`** (Steam Windows `Machine Party v2.1.2`):

- **No untyped `:=` on Variant returns**: Never write `var x := obj.call(...)`, `.callv(...)`, `.get(...)`, or `.get_meta(...)` without an explicit type or `as Type`.
- **No `preload("res://...gd")` in non-override scripts**: Register helper scripts via `loader.register_script(...)` under a mod-unique prefix (`res://mods_<snake_id>/...`) and load via `ResourceLoader.load(...)`.
- **No `get_property_list()` in hot paths**: Never call `get_property_list()` inside `_process`, `_physics_process`, or `_node_added`.
- **Clean `_exit_tree()` teardown**: Release node references, disconnect signals, unsubscribe `event_bus` / `hook_chain`, and remove mod-owned `Engine` meta keys on exit.
- **No telemetry or unexpected network calls**: Runtime scripts never phone home or touch player files outside explicit game/save APIs.

## Packaging, versioning & dependency discipline

- **Zero npm dependencies**: `tools/` and `tests/` use Node.js `>= 22` built-in modules only. Never add bundlers, frameworks, or `node_modules`.
- **Deterministic ZIP builds**: `tools/pack.mjs` must produce bit-for-bit identical ZIPs across macOS, Linux, and Windows (LF normalization, sorted UTF-8 entries, `ZIP_STORED`, fixed `1980-01-01 00:00:00` DOS timestamps). Test files (`*_test.gd`, `self_test.gd`, `tests/`), `*.uid`, `project.godot`, `*_scene.tscn`, `*.sh`, `*.md`, and dotfiles are excluded.
- **3-way version parity**: `src/mod.json` `version`, `src/main.gd` `const CORE_VERSION`, and `package.json` `version` must always match exactly, and every release must be documented in `CHANGELOG.md` (enforced by `tests/docs.test.mjs`, `tools/lint.mjs`, `tools/pack.mjs`, and `.github/workflows/release.yml`).
- **`src/` tag-freeze discipline**: Once a version tag `vX.Y.Z` is published and locked in downstream consumers (such as `machine-party-mod-manager`'s `catalog/mpm-core-lock.json`), **never** modify any file in `src/` without bumping to a new version (e.g. `vX.Y.(Z+1)`). Documentation, governance, template, and tool improvements must leave `dist/mpm-core-<ver>.zip` byte-for-byte unchanged.

## Trilingual documentation & verification

- Keep identical guide paths across `docs/en/`, `docs/zh-CN/`, and `docs/zh-TW/`, plus `README.md` and `docs/readme/README.{zh-CN,zh-TW}.md`. Update all three languages together with equivalent technical depth.
- Before handing off or committing, run:
  ```bash
  GODOT_BIN=/path/to/Godot npm run verify
  ```
  Confirm `npm run lint`, `npm run pack`, and all tests in `npm test` (including `tests/docs.test.mjs`, Godot headless runtime tests, and scaffolded template smoke tests) pass with zero `SCRIPT ERROR` / `Parse Error` output and zero leftover `.uid` / `.godot` artifacts.
- Never commit credentials, local personal paths, or generated `dist/` / `.godot/` / `*.uid` files.
