# Getting Started

**English** · [简体中文](../zh-CN/getting-started.md) · [繁體中文](../zh-TW/getting-started.md)

This guide walks you through creating, testing, linting, and packaging a **Machine Party** mod using the standalone `mpm-core` SDK.

## 1. Prerequisites

- **Node.js `>= 22`** (uses only built-in modules; no `npm install` needed).
- **Godot `4.5.2`** (matching Steam `Machine Party v2.1.2`).
  - Export `GODOT_BIN=/path/to/Godot` if `godot` is not already in your `PATH`.
- **Machine Party (Steam Windows `v2.1.2`)** for live in-game verification.

## 2. Verify your environment

Clone or enter the `mpm-core` repository and run the full check:

```bash
npm run verify
```

This runs:
1. `npm run lint` — static GDScript & `mod.json` checks on `src/` and `templates/`.
2. `npm run pack` — builds deterministic `dist/mpm-core-0.2.0.zip` and prints its size and SHA-256.
3. `npm test` — executes the Node unit tests and headless Godot 4.5.2 runtime & template smoke tests.

## 3. Scaffold a new mod

Use `new-mod` to create a ready-to-run mod from either starter template:

```bash
# Minigame mod (register_minigame + create_team_support + create_fx_pool)
npm run new-mod -- laser-tag --template minigame --out ../my-mods/laser-tag --author "Your Name"

# Lobby tool mod (lobby_ui + event_bus + locale)
npm run new-mod -- room-timer --template tool --out ../my-mods/room-timer --author "Your Name"
```

Generated layout for a minigame mod:

| File | Packed into ZIP? | Role |
| --- | --- | --- |
| `mod.json` | Yes | Manifest (`id`, `version`, `entry`, `minLoaderApi`, `requires`, `requireVersions`) |
| `main.gd` | Yes | Entry `Node` implementing `_mod_init(loader)`, `_mod_ready(loader)`, `_exit_tree()` |
| `<snake_id>_game.gd` | Yes | Minigame stage script registered under `res://mods_<snake_id>/` |
| `project.godot` | No | Local Godot project stub for headless testing |
| `README.md` | No | Developer & player documentation |

## 4. Test headlessly with `harness/`

Use `harness/mock_loader.gd` (Loader API v2 / Loader v7) and `harness/mock_game_env.gd` to test your mod without launching Steam:

```gdscript
extends SceneTree

func _init() -> void:
	call_deferred("_run")

func _run() -> void:
	var MockLoader := ResourceLoader.load("/path/to/mpm-core/harness/mock_loader.gd") as Script
	var MockGameEnv := ResourceLoader.load("/path/to/mpm-core/harness/mock_game_env.gd") as Script
	MockGameEnv.setup_viewport(self)

	var loader = MockLoader.new("/path/to/mpm-core/src")
	loader.set_mod_dir("mpm-core", "/path/to/mpm-core/src", "0.2.0")
	loader.set_mod_dir("laser-tag", "/path/to/laser-tag", "0.1.0")

	var core: Node = loader.compile("/path/to/mpm-core/src/main.gd").new()
	root.add_child(core)
	core.call("_mod_init", loader)
	core.call("_mod_ready", loader)

	var mod_node: Node = loader.compile("/path/to/laser-tag/main.gd").new()
	root.add_child(mod_node)
	mod_node.call("_mod_init", loader)
	mod_node.call("_mod_ready", loader)

	# Assert your mod behavior here, then clean up
	mod_node.free()
	core.free()
	loader.clear()
	quit(0)
```

Run it headlessly with Godot `4.5.2`:

```bash
"${GODOT_BIN:-godot}" --headless --path /path/to/mpm-core/src --script ./my_mod_test.gd
```

See [`tests/templates_smoke_test.gd`](../../tests/templates_smoke_test.gd) for a complete runnable example.

## 5. Lint and package your mod

```bash
node tools/lint.mjs ../my-mods/laser-tag
node tools/pack.mjs --dir ../my-mods/laser-tag --out ./dist
```

`tools/pack.mjs` builds a deterministic LF-normalized ZIP (excluding `.godot/`, `*.uid`, `project.godot`, `*_scene.tscn`, `*.sh`, and `*.md`) and prints the exact `filename`, `size`, `sha256`, and `files` list needed for publishing.

## Next steps

- Read the [SDK Reference](sdk-reference.md) for all Loader API v2 and `mpm-core v0.2.0` contracts.
- Review [Versioning & Compatibility](versioning.md) before publishing a release.
- Follow the [Publishing Guide](publishing.md) to test locally in Steam and submit to the catalog.
