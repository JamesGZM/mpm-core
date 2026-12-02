# SDK Reference (Loader API v2 & MPM Core v0.2.0)

**English** · [简体中文](../zh-CN/sdk-reference.md) · [繁體中文](../zh-TW/sdk-reference.md)

This reference documents the public runtime contracts provided by **MPML Bootstrap Loader API v2 (Loader v7)** and **`mpm-core v0.2.0`**.

---

## 1. Loader Lifecycle & API v2 (`API_VERSION = 2`, `LOADER_VERSION = "7"`)

Every mod declares `"entry": "main.gd"` in `mod.json`. The entry script must `extends Node` and may implement:

- `_mod_init(loader)` — Called during startup discovery **before** vanilla scenes load. Register helper scripts (`register_script`), install overrides (`override_script_rel`), mount assets (`mount_assets`), and register scene/node hooks here.
- `_mod_ready(loader)` — Called deferred after the `SceneTree` is ready and autoloads have flushed.
- `_exit_tree()` — Clean up Engine meta keys, event listeners, hooks, and nodes owned by your mod.

Always guard optional capabilities with `loader.has_api("<name>")` or `loader.has_api(2)` so mods degrade gracefully across built-in and external loaders.

| Category | Method | Description |
| --- | --- | --- |
| **Version & Caps** | `api_version() -> int` | Returns `2`. |
| | `loader_version() -> String` | Returns `"7"` (built-in loader). |
| | `has_api(name_or_int) -> bool` | Checks numeric API version or named capability. |
| **Scripts & Assets** | `compile(abs_path) -> GDScript` | Compiles a GDScript file from disk and retains a reference. |
| | `register_script(mod_id, rel, res_path) -> bool` | Compiles `dir_of(mod_id)/rel` and binds it to `res_path` (`take_over_path`). Use a mod-unique prefix like `res://mods_<snake_id>/...`. |
| | `override_script(res_path, abs_path) -> bool` | Replaces a vanilla script path with a compiled file. |
| | `override_script_rel(mod_id, res_path, rel) -> bool` | Relative shorthand for `override_script`. |
| | `register_autoload(name, mod_id, rel) -> bool` | Registers a `Node` singleton under `/root/<name>`. |
| | `register_global_class(cls, mod_id, rel) -> bool` | Registers a helper script for global class lookup. |
| | `mount_assets(mod_id, rel_zip) -> bool` | Mounts a `.zip`/`.pck` via `ProjectSettings.load_resource_pack(..., false)`. |
| **Scene & Tree Hooks** | `on_scene_script(res_path, cb)` | Invokes `cb(node)` when a node with script `res_path` enters the tree. |
| | `on_node_added(cb)` | Invokes `cb(node)` on every `SceneTree.node_added` (keep fast!). |
| | `on_main_menu(cb)` | Shorthand for main menu scene scripts. |
| | `on_lobby(cb)` | Shorthand for main menu and lobby scene scripts (`res://scenes/lobby/scripts/lobby_scene.gd`). |
| **State & Registries** | `dir_of(mod_id) -> String` | Absolute directory path for `mod_id`. |
| | `has_mod(mod_id) -> bool` | Whether `mod_id` was activated. |
| | `mod_list() -> Array` | Active mod IDs in load order. |
| | `registry(name) -> Dictionary` | Returns a persistent shared `Dictionary` across all mods. |
| | `is_local_couch() -> bool` | Whether `GameManager.local_game` is active. |
| | `game_mode() -> StringName` | `&"local"`, `&"networked"`, or `&"menu"`. |
| | `note(text)` | Appends a line to `user://modloader.log`. |

---

## 2. `mpm-core v0.2.0` Public API

`mpm-core` loads at `priority: -100` and publishes its payload to both `Engine.get_meta(&"mpm_core")` and `loader.registry("mpm_core")`:

```gdscript
var core: Dictionary = Engine.get_meta(&"mpm_core") as Dictionary
```

| Key | Type | Description |
| --- | --- | --- |
| `version` | `String` | `"0.2.0"` (always matches `src/mod.json` `version`). |
| `hub_version` | `int` | `3` (Minigame Hub v3). |
| `node` | `Node` | The active `mpm-core` `Node`. |
| `event_bus` | `RefCounted` | Cross-mod pub/sub event bus. |
| `locale` | `RefCounted` | Trilingual locale detection and text picker. |
| `lobby_ui` | `RefCounted` | Lobby UI Coordinator v2. |
| `minigame_sdk` | `RefCounted` | Minigame registration, admission gating, and playlist sidecar helper. |
| `hook_chain` | `RefCounted` | Priority-ordered method hook chain. |
| `register_minigame` | `Callable` | Shortcut for `minigame_sdk.register_minigame(spec, loader)`. |
| `unregister_minigame` | `Callable` | Shortcut for `minigame_sdk.unregister_minigame(mod_id, loader)`. |
| `evaluate_minigame_eligibility` | `Callable` | Shortcut for `minigame_sdk.evaluate_minigame_eligibility(spec, ctx)`. |
| `format_admission_tag` | `Callable` | Shortcut for `minigame_sdk.format_admission_tag(result, spec)`. |
| `fx_pool_script` | `GDScript` | Compiled `fx_pool.gd` script (`res://mods_mpm_core/fx_pool.gd`). |
| `create_fx_pool` | `Callable` | Factory returning a new `MpmFxPool` instance. |
| `team_support_script` | `GDScript` | Compiled `team_support.gd` script (`res://mods_mpm_core/team_support.gd`). |
| `create_team_support` | `Callable` | Factory returning a new `TeamSupport` instance (new in `v0.2.0`). |

### 2.1 `event_bus`
- `on(topic: String, cb: Callable)` — Persistent subscription (deduplicated per callable).
- `once(topic: String, cb: Callable)` — Fires once and removes itself.
- `off(topic: String, cb: Callable)` — Unsubscribes `cb` from `topic`.
- `emit_event(topic: String, payload: Dictionary = {})` — Dispatches `payload`; automatically prunes freed/invalid callables.
- `clear()` — Clears all listeners (called by `mpm-core` on teardown).

### 2.2 `locale`
- `is_tw_locale(loc: String = "") -> bool` — Detects Traditional Chinese (`zh_TW`, `zh_HK`, `zh_Hant`, `zht`, `mo`).
- `is_cn_locale(loc: String = "") -> bool` — Detects Simplified Chinese (`zh_CN`, `zh`, `zhs`).
- `pick(en: String, cn: String, tw: String) -> String` — Selects text for the active `TranslationServer` locale.

### 2.3 `lobby_ui` (Lobby UI Coordinator v2)
- `register_panel(ctrl: Control)` — Registers a lobby overlay panel so `mpm-core` stacks overlapping mod panels cleanly without touching vanilla buttons. While active with registered panels, sets `Engine` meta `&"mpm_lobby_ui_coordinator_v2" = true` so `mpm_bootstrap.gd`'s legacy layout guard yields.

### 2.4 `minigame_sdk` & Minigame Hub v3
- `register_minigame(spec: Dictionary, loader = null) -> Dictionary`
  - Returns `{ "ok": true, "slot_id": int, "entry": Dictionary }`.
  - Omit `slot_id` to receive a deterministic dynamic high-ID slot (`>= 1000`) hashed from `mod_id`.
  - Supported `spec` fields: `mod_id`, `packed_scene`, `scene_path`, `icon_texture`, `default_rounds`, `display_name` (String or Callable), `brief_content` (String or Callable), `controls_data` (Array or Callable), and `admission`:
    - `mode_support`: `"both"` (default), `"team_only"`, or `"ffa_only"`.
    - `auto_temp_teams`: `bool` (allows temporary team split when Team Party is ON but players collapsed into 1 team).
    - `min_teams` (`2`), `max_teams` (`4`), `min_total_players` (`0`), `min_players_per_team` (`1`), `allow_local_couch` (`true`), `custom_check` (`Callable`).
- `unregister_minigame(mod_id: String, loader = null) -> bool`
- `evaluate_minigame_eligibility(spec: Dictionary, context: Dictionary = {}) -> Dictionary`
- `format_admission_tag(result: Dictionary, spec: Dictionary = {}) -> String`

### 2.5 `create_fx_pool()` (`MpmFxPool`)
- `register_pool(kind: String, parent: Node, factory: Callable, capacity: int) -> int`
- `warmup(kind: String = "") -> int`
- `acquire(kind: String, duration: float = 0.0, on_release: Callable = Callable()) -> Node`
- `release(kind: String, node: Node)`
- `tick(delta: float)` — Call from `_process(delta)` to auto-release expired timed FX nodes.
- `available_count(kind) -> int`, `active_count(kind) -> int`, `clear()`.

### 2.6 `hook_chain`
- `add_hook(target: String, callback: Callable, priority: int = 0) -> String` — Lower `priority` executes first; `callback(ctx, args)` calls `ctx.next(override_args)` or short-circuits by returning directly.
- `remove_hook(target: String, hook_id: String) -> bool`
- `hook_count(target: String) -> int`
- `invoke(target: String, base_fn: Callable, args: Array = [])`

### 2.7 `create_team_support()` (`team_support.gd`, new in `v0.2.0`)
Acquire via `mpm-core` (with fallback for standalone `--self-test` runs):

```gdscript
var ts = null
if Engine.has_meta(&"mpm_core"):
	var core: Dictionary = Engine.get_meta(&"mpm_core") as Dictionary
	var factory = core.get("create_team_support", Callable())
	if factory is Callable and (factory as Callable).is_valid():
		ts = (factory as Callable).call()
if ts == null and ResourceLoader.exists("res://mods_mpm_core/team_support.gd"):
	var res = ResourceLoader.load("res://mods_mpm_core/team_support.gd")
	if res is GDScript:
		ts = (res as GDScript).new()
```

Key methods on a `TeamSupport` instance:
- `resolve_roster_teams(roster: Array)` / `begin_match(stage: Node, roster: Array)` — Resolves teams from roster entries or `Engine.get_meta(&"mpm_team_party")`, sets `mpm_native_team_stage`, `mpm_roster_teams`, and parent `mpm_custom_team_game` / `mpm_team_scores_applied`. Degrades cleanly to FFA (`is_active() == false`) if fewer than 2 teams exist.
- `is_active() -> bool`, `player_team(net_id: int) -> int`, `are_teammates(id_a: int, id_b: int) -> bool`.
- `team_color(tid: int) -> Color`, `team_tag(tid: int) -> String`, `team_win_banner(tid: int) -> String`, `strip_prefix(text: String) -> String`.
- `annotate_roster(roster: Array) -> Array`, `attach_foot_ring(pnode: Node3D, tid: int, inner_r = 0.48, outer_r = 0.58)`, `apply_nameplate(label: Label3D, base_nick: String, tid: int, truncate_len = 0) -> String`.
- `group_radial_spawns(players_dict, roster, pos_history = {})`, `group_lane_spawns(players_arr)`.
- `count_alive_teams_dict(players_dict) -> Dictionary`, `count_alive_teams_array(players_arr) -> Dictionary`.
- `sync_scores(raw_scores: Dictionary, alive_ids: Array) -> Dictionary`, `notify_round_win(scores, stage_node)`, `mark_scores_applied(stage_node)`.

---

## 3. Shared `Engine` Meta Keys

| Key | Owner | Meaning |
| --- | --- | --- |
| `&"mpm_core"` | `mpm-core` | Core runtime services dictionary. |
| `&"mpm_lobby_ui_coordinator_v2"` | `mpm-core` | `true` when Lobby UI Coordinator v2 manages registered panels. |
| `&"mpm_team_party"` | `team-party` | Active team registry (`{ enabled, team_count, teams, node }`). |
| `&"mpm_local_player"` | Minigame actor | Group & meta set on the local human 3D actor for `player-spotlight`. |
| `&"mpm_native_team_stage"` | Minigame stage | Set by `team_support.begin_match(...)`. |
| `&"mpm_custom_team_game"` | Minigame parent | `true` while a native team minigame is active. |
| `&"mpm_team_scores_applied"` | Minigame parent | `true` after `team_support.mark_scores_applied(...)`. |
| `_mpm_custom_minigames` | Hub / `mpm-core` | Slot ID -> minigame descriptor map. |
| `_mpm_custom_minigames_hub` | Hub / `mpm-core` | `{ version, installed_paths, cached_overrides, node_hook_installed, dynamic_slots }`. |

---

## 4. Godot 4.5.2 Stability & Linter Red Lines

Enforced automatically by `tools/lint.mjs`:

1. **No `:=` with Variant calls (`no-variant-infer-assign`)**: Never write `var x := obj.call(...)` or `var y := dict.get(...)`; always annotate (`var x: int = int(obj.call(...))` or `var d := Engine.get_meta(&"mpm_core") as Dictionary`).
2. **No `preload("res://...gd")` in non-override scripts (`no-mod-preload`)**: Register helper scripts via `loader.register_script(...)` and load with `ResourceLoader.load(...)`.
3. **No `get_property_list()` in hot paths (`no-hot-path-property-list`)**: Never call `get_property_list()` inside `_process`, `_physics_process`, or `_node_added`.
4. **Tag the local actor (`minigame-local-player-meta`)**: Any minigame calling `register_minigame(...)` must mark the local player actor with `mpm_local_player` group/meta.
5. **Version parity (`core-version-parity`)**: `const CORE_VERSION` in `main.gd` must exactly match `version` in `mod.json`.
