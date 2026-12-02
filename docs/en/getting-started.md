# Getting Started

**English** · [简体中文](../zh-CN/getting-started.md) · [繁體中文](../zh-TW/getting-started.md)

This guide walks you through creating, testing, linting, and packaging a **Machine Party** mod using the standalone MIT `mpm-core` SDK.

## 1. Prerequisites

- **Node.js `>= 22`** (uses only Node built-in modules; no `npm install` needed).
- **Godot `4.5.2`** (matching Steam `Machine Party v2.1.2`).
  - Export `GODOT_BIN=/path/to/Godot` if `godot` is not already on your `PATH`.
- **Machine Party (Steam Windows `v2.1.2`)** for live in-game verification.

## 2. Clone and verify your environment

Clone `mpm-core` and run the built-in verification suite from the repository root:

```bash
git clone https://github.com/JamesGZM/mpm-core.git
cd mpm-core
npm run verify
```

This runs:
1. `npm run lint` — static GDScript & `mod.json` checks on `src/` and `templates/`.
2. `npm run pack` — builds deterministic `dist/mpm-core-0.2.0.zip` and prints its exact size and SHA-256.
3. `npm test` — executes the Node unit tests, documentation contract tests, and headless Godot `4.5.2` runtime & template smoke tests.

## 3. Scaffold a new mod (outside `mpm-core`)

Still in the `mpm-core` repository root, use `new-mod` to scaffold a starter project **outside** the SDK clone:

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
| `main.gd` | Yes | Entry `Node` implementing `_mod_init(loader)`, `_mod_ready(loader)`, and `_exit_tree()` |
| `<snake_id>_game.gd` | Yes | Minigame stage script registered under `res://mods_<snake_id>/` |
| `smoke_test.gd` | No (`*_test.gd` skipped) | Runnable headless Godot `4.5.2` smoke test using `harness/mock_loader.gd` |
| `project.godot` | No | Local Godot project stub for standalone preview |
| `README.md` | No | Developer & player documentation |

## 4. Run your headless Godot smoke test

Both starter templates generate a runnable `smoke_test.gd` that loads `mpm-core` and `harness/mock_loader.gd` without needing Steam.

Change into your mod directory and pass an **absolute** `--script` path (Godot resolves relative `--script` paths against `--path`, not your shell's working directory):

```bash
cd ../my-mods/laser-tag
"${GODOT_BIN:-godot}" --headless --path /path/to/mpm-core/src --script "$(pwd)/smoke_test.gd"
```

Replace `/path/to/mpm-core` with the absolute path to your `mpm-core` clone (for example `"$(cd ../../mpm-core && pwd)"`).

To write custom headless tests, use `harness/mock_loader.gd` (Loader API v2 / Loader v7) and `harness/mock_game_env.gd`:

```gdscript
extends SceneTree

func _init() -> void:
	call_deferred("_run")

func _run() -> void:
	var core_src: String = ProjectSettings.globalize_path("res://").trim_suffix("/")
	var sdk_root: String = core_src.get_base_dir()
	var mod_dir: String = get_script().resource_path.get_base_dir()

	var MockLoader := ResourceLoader.load(sdk_root.path_join("harness/mock_loader.gd")) as Script
	var MockGameEnv := ResourceLoader.load(sdk_root.path_join("harness/mock_game_env.gd")) as Script
	MockGameEnv.setup_viewport(self)

	var loader = MockLoader.new(core_src)
	loader.set_mod_dir("mpm-core", core_src, "0.2.0")
	loader.set_mod_dir("laser-tag", mod_dir, "0.1.0")

	var core: Node = loader.compile(core_src.path_join("main.gd")).new()
	root.add_child(core)
	core.call("_mod_init", loader)
	core.call("_mod_ready", loader)

	var mod_node: Node = loader.compile(mod_dir.path_join("main.gd")).new()
	root.add_child(mod_node)
	mod_node.call("_mod_init", loader)
	mod_node.call("_mod_ready", loader)

	# Assert your mod behavior here, then clean up
	mod_node.free()
	core.free()
	loader.clear()
	quit(0)
```

See [`tests/templates_smoke_test.gd`](../../tests/templates_smoke_test.gd) for a complete runnable example.

## 5. Lint and package your mod

Return to the `mpm-core` repository root to lint and build a deterministic ZIP:

```bash
cd /path/to/mpm-core
node tools/lint.mjs ../my-mods/laser-tag
node tools/pack.mjs --dir ../my-mods/laser-tag --out ../my-mods/dist
```

`tools/pack.mjs` builds a deterministic LF-normalized ZIP (automatically excluding dotfiles, symlinks, `.godot/`, `*.uid`, `project.godot`, `*_scene.tscn`, `*_test.gd`, `self_test.gd`, `tests/`, `*.sh`, and `*.md`) and prints the exact `filename`, `size`, `sha256`, and `files` list needed for publishing.

## Next steps

- Read the [SDK Reference](sdk-reference.md) for all Loader API v2 and `mpm-core v0.2.0` contracts.
- Review [Versioning & Compatibility](versioning.md) before publishing a release.
- Follow the [Publishing Guide](publishing.md) to test locally in Steam and submit to the catalog.
