# SDK Reference (Loader API v2 & MPM Core v0.2.0)

**English** · [简体中文](../zh-CN/sdk-reference.md) · [繁體中文](../zh-TW/sdk-reference.md)

This reference documents the public runtime contracts provided by **MPML Bootstrap Loader API v2 (Loader v7)** and **`mpm-core v0.2.0`**.

---

## 1. Loader Lifecycle & API v2 (`API_VERSION = 2`, `LOADER_VERSION = "7"`)

Every mod declares `"entry": "main.gd"` in `mod.json`. The entry script must `extends Node` and may implement:

- `_mod_init(loader)` — Called during startup discovery **before** vanilla scenes load. Register helper scripts (`register_script`), install overrides (`override_script_rel`), mount assets (`mount_assets`), and register scene/node hooks here.
- `_mod_ready(loader)` — Called deferred after the `SceneTree` is ready and autoloads have flushed.
- `_exit_tree()` — Clean up `Engine` meta keys, event listeners, hooks, and nodes owned by your mod.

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
| | `on_lobby(cb)` | Shorthand for lobby scene script (`res://scenes/lobby/scripts/lobby_scene.gd`). |
| **State & Registries** | `dir_of(mod_id) -> String` | Absolute directory path for `mod_id`. |
| | `has_mod(mod_id) -> bool` | Whether `mod_id` was activated. |
| | `mod_list() -> Array` | Active mod IDs in load order. |
| | `open_mods_folder()` | Opens the active `mods/` directory in the OS file manager. |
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

- `on(topic: String, cb: Callable) -> void` — Persistent subscription (deduplicated per callable).
- `once(topic: String, cb: Callable) -> void` — Fires once and removes itself.
- `off(topic: String, cb: Callable) -> void` — Unsubscribes `cb` from `topic`.
- `emit_event(topic: String, payload: Dictionary = {}) -> void` — Dispatches `payload`; automatically prunes freed/invalid callables.
- `clear() -> void` — Clears all listeners (called by `mpm-core` on teardown).

Built-in topics emitted by `mpm-core`:
- `"mpm_core.minigame_registered"` — `{ "mod_id": String, "slot_id": int }`
- `"mpm_core.minigame_unregistered"` — `{ "mod_id": String }`
- `"team_party.state_changed"` — Emitted by `team-party` when lobby team state changes (consumed by Hub v3 playlist UI).

### 2.2 `locale`

- `is_tw_locale(loc: String = "") -> bool` — Detects Traditional Chinese (`zh_TW`, `zh_HK`, `zh_Hant`, `zht`, `mo`).
- `is_cn_locale(loc: String = "") -> bool` — Detects Simplified Chinese (`zh_CN`, `zh`, `zhs`).
- `pick(en: String, cn: String, tw: String) -> String` — Selects text for the active `TranslationServer` locale.

### 2.3 `lobby_ui` (Lobby UI Coordinator v2)

- `is_active() -> bool` — Returns `true` when attached to a live `LobbyScene` inside the scene tree.
- `attach_lobby(lobby: Node) -> void` — Attaches the coordinator to `lobby` (automatically called by `mpm-core` on `on_lobby`; connects one-shot `tree_exiting` -> `detach_lobby`).
- `detach_lobby() -> void` — Clears tracked panels and removes `Engine` meta `&"mpm_lobby_ui_coordinator_v2"`.
- `register_panel(ctrl: Control) -> void` — Registers a lobby overlay panel so `mpm-core` stacks overlapping mod panels cleanly without touching vanilla buttons. While active with registered panels, sets `Engine` meta `&"mpm_lobby_ui_coordinator_v2" = true` so `mpm_bootstrap.gd`'s legacy layout guard yields.
- `step(delta: float) -> void` — Advances the internal 0.1s layout cadence and invokes `layout()`.
- `layout() -> void` — Immediately computes non-overlapping offsets for all visible registered panels.

### 2.4 `minigame_sdk` & Minigame Hub v3

#### Registration & Slot Management
- `allocate_slot(mod_id: String, preferred_slot: int = -1, loader = null) -> int` — Returns `preferred_slot` when `> 0`, otherwise allocates and caches a deterministic FNV-1a dynamic high-ID slot (`>= 1000`) unique across `_mpm_custom_minigames`.
- `register_minigame(spec: Dictionary, loader = null) -> Dictionary` — Registers or updates a minigame entry, emits `"mpm_core.minigame_registered"`, and returns `{ "ok": true, "slot_id": int, "entry": Dictionary }` (or `{ "ok": false, "error": "missing_mod_id" }`).
  - Supported `spec` fields: `mod_id`, `slot_id` (omit for dynamic slot `>= 1000`), `packed_scene`, `scene_path`, `icon_texture`, `default_rounds` (`1`), `display_name` (`String` or `Callable`), `brief_content` (`String` or `Callable`), `controls_data` (`Array` or `Callable`), and `admission` (`Dictionary`).
  - **`controls_data` entry schema** (each element may be an `IntermissionControlInputLabelData` or a `Dictionary`):
    - `control_text: String` — Keyboard/mouse action label.
    - `controller_text: String` — Controller action label.
    - `keyboard_icons: Array` — Array of `InputIconMapping.InputAction` enum names (`String`) or enum integers (`int`).
    - `controller_icons: Array` — Array of `InputIconMapping.InputAction` enum names (`String`) or enum integers (`int`).
- `unregister_minigame(mod_id: String, loader = null) -> bool` — Removes the mod's registered slot(s) and emits `"mpm_core.minigame_unregistered"`.
- `list_minigames(loader = null) -> Array` — Returns all registered minigame entries sorted by ascending `slot_id`.

#### Admission Gating & Eligibility
- `normalize_admission(spec: Dictionary) -> Dictionary` — Normalizes `spec.get("admission", {})` with safe defaults:
  - `mode_support: String` — `"both"` (default), `"team_only"`, or `"ffa_only"`.
  - `auto_temp_teams: bool` (`false`) — Allows automatic temporary team split when team mode is active but players collapsed into fewer active teams than `min_teams` or below `min_players_per_team`.
  - `auto_ffa_fallback: bool` (`false`) — On `"both"` minigames with explicit `min_teams`/`max_teams`/`min_players_per_team`, allows falling back to FFA instead of blocking when team bounds are unmet.
  - `min_teams: int` (`2`), `max_teams: int` (`4`), `min_total_players: int` (`0`), `min_players_per_team: int` (`1`), `allow_local_couch: bool` (`true`).
  - `custom_check: Callable` — Optional predicate `custom_check(spec, ctx)` returning `bool` or `{ "eligible": bool, "hard_blocked"?: bool, "soft_warning"?: bool, "reason_key"?: String }`.
- `build_admission_context(overrides: Dictionary = {}) -> Dictionary` — Reads live `GameManager`, `PlayerManager`, `NetworkManager`, `lobby-bots`, and `&"mpm_team_party"` state (with optional `overrides`), returning `{ "is_local": bool, "team_enabled": bool, "team_count": int, "teams": Dictionary, "total_players": int }`.
- `evaluate_minigame_eligibility(spec: Dictionary, context: Dictionary = {}) -> Dictionary` — Returns:
  ```gdscript
  {
    "eligible": bool,
    "hard_blocked": bool,
    "soft_warning": bool,
    "reason_key": String,
    "auto_temp_teams_active": bool,
    "admission": Dictionary,
  }
  ```
  Possible `reason_key` values: `""` (eligible), `"local_unsupported"`, `"needs_team_mode"`, `"ffa_only"`, `"team_count_out_of_range"`, `"needs_more_players"`, `"needs_more_teams"`, `"needs_more_per_team"`, `"custom_blocked"`.
- `format_admission_tag(result: Dictionary, spec: Dictionary = {}) -> String` — Formats a localized lobby tag for the eligibility result (e.g. `[Team Mode]`, `[Solo Only]`, `[2 Teams Only]`, `[2-4 Teams]`, `[Need N+ Players]`, `[Need N+ Teams]`, `[Need N+/Team]`, `[Online Only]`, `[Locked]`, or `[Auto Teams]`).

#### Custom Playlist Sidecar Persistence
Hub v3 persists dynamic high-ID slots (`>= 1000`) by `mod_id` in a crash-safe sidecar (`mpm_custom_playlist.json`) beside the vanilla playlist file:
- `commit_custom_playlist_save(new_playlist: Array, custom_map: Dictionary, vanilla_save_path: String) -> bool` — Journaled atomic save updating both the vanilla playlist and sidecar together (rolls back cleanly if interrupted).
- `save_custom_playlist_sidecar(session_playlist: Array, custom_map: Dictionary, vanilla_save_path: String) -> bool` — Atomically writes `mpm_custom_playlist.json` (or removes it when no dynamic slots are present).
- `recover_interrupted_playlist_commit(vanilla_save_path: String) -> Dictionary` — Recovers an interrupted commit journal; returns `{ "found": bool, "recovered": bool }`.
- `restore_custom_playlist_sidecar_state(custom_map: Dictionary, vanilla_save_path: String, vanilla_valid_ids: Array = []) -> Dictionary` — Re-maps persisted `mod_id` entries back to current slot IDs; returns `{ "matched": bool, "entries": Array }` where each entry is `{ "gid": int, "r": int }`.
- `restore_custom_playlist_sidecar(custom_map: Dictionary, vanilla_save_path: String, vanilla_valid_ids: Array = []) -> Array` — Convenience wrapper returning the `entries` array.

### 2.5 `create_fx_pool()` (`MpmFxPool`)

- `register_pool(kind: String, parent: Node, factory: Callable, capacity: int) -> int` — Pre-allocates `capacity` hidden nodes under `parent` and returns the count created.
- `warmup(kind: String = "") -> int` — Toggles visibility on pooled nodes (`kind` or all kinds) to warm pipelines/shaders; returns warmed count.
- `acquire(kind: String, duration: float = 0.0, on_release: Callable = Callable()) -> Node` — Pops an available node, shows it, and schedules auto-release when `duration > 0.0`.
- `release(kind: String, node: Node) -> void` — Hides `node`, invokes `on_release(node)` if valid, and returns it to the pool.
- `tick(delta: float) -> void` — Call from `_process(delta)` to decrement timers and auto-release expired timed nodes.
- `available_count(kind: String) -> int`, `active_count(kind: String) -> int`, `clear() -> void`.

### 2.6 `hook_chain`

- `add_hook(target: String, callback: Callable, priority: int = 0) -> String` — Registers a hook and returns its `hook_id`. Lower `priority` runs first; `callback(ctx, args)` calls `ctx.next(override_args)` or short-circuits by returning directly.
- `remove_hook(target: String, hook_id: String) -> bool` — Removes a hook by ID.
- `hook_count(target: String) -> int` — Prunes invalid callables and returns active hook count for `target`.
- `invoke(target: String, base_fn: Callable, args: Array = [])` — Runs the priority-ordered chain ending with `base_fn.callv(args)`.
- `clear_target(target: String) -> void` — Removes all hooks registered for `target`.
- `clear() -> void` — Removes all hooks across all targets.

### 2.7 `create_team_support()` (`team_support.gd`, new in `v0.2.0`)

Acquire via `mpm-core` (with graceful `null` fallback for standalone `--self-test` runs):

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

#### Public Properties & Expected Data Shapes
- `active: bool` — `true` when `resolve_roster_teams()` / `begin_match()` finds `>= 2` distinct teams; `false` in FFA.
- `roster_teams: Dictionary` — Map of `network_id: int -> team_id: int` (`1..4`, or `0` when unassigned).
- **`roster: Array` shape**: Array of Dictionaries `{ "network_id": int, "team_id"?: int, "_auto_temp_team"?: bool, ... }`.
- **`players_dict: Dictionary` shape** (for `group_radial_spawns` / `count_alive_teams_dict`): `network_id: int -> { "pos": Vector3, "render_pos"?: Vector3, "node"?: Node3D, "alive"?: bool, ... }`.
- **`players_arr: Array` shape** (for `group_lane_spawns` / `count_alive_teams_array`): Array of Dictionaries `{ "id": int, "network_id": int, "z": float, "node"?: Node3D, "alive"?: bool, ... }`.

#### Methods
- `tp_node()` — Returns the active `team-party` `Node` from `Engine.get_meta(&"mpm_team_party")`, or `null` if disabled/absent.
- `tp_font() -> Font` — Returns the CJK badge `Font` from `team-party`, or `null`.
- `is_tw_locale() -> bool`, `is_cn_locale() -> bool` — Locale checks for team tags and win banners.
- `resolve_roster_teams(roster: Array) -> void` — Populates `roster_teams` and sets `active` (`distinct_teams >= 2`).
- `begin_match(stage: Node, roster: Array) -> void` — Calls `resolve_roster_teams(roster)`, sets stage & parent node metas (`mpm_native_team_stage`, `mpm_roster_teams`, `mpm_temp_teams_active`, `mpm_custom_team_game`, `mpm_team_scores_applied`), and notifies `team-party.register_native_team_stage(stage)`.
- `annotate_roster(roster: Array) -> Array` — Returns shallow copies of roster entries annotated with resolved `"team_id"`.
- `is_active() -> bool`, `player_team(net_id: int) -> int`, `are_teammates(id_a: int, id_b: int) -> bool`.
- `team_color(tid: int) -> Color`, `team_tag(tid: int) -> String`, `team_win_banner(tid: int) -> String`, `strip_prefix(text: String) -> String`.
- `attach_foot_ring(pnode: Node3D, tid: int, inner_r: float = 0.48, outer_r: float = 0.58) -> void` — Attaches/updates a team-colored `MpmTeamRing` torus under `pnode`.
- `apply_nameplate(label_node: Label3D, base_nick: String, tid: int, truncate_len: int = 0) -> String` — Applies localized team tag, team color, and CJK font to `label_node`; returns full formatted nickname.
- `group_radial_spawns(players_dict: Dictionary, roster: Array, pos_history: Dictionary = {}) -> void` — Reassigns radial spawn positions so teammates spawn adjacent around the arena.
- `group_lane_spawns(players_arr: Array) -> void` — Sorts `players_arr` and reassigns Z-axis lane positions by team.
- `count_alive_teams_dict(players_dict: Dictionary) -> Dictionary` — Returns `{ "alive_ids": Array, "alive_teams": Dictionary }`.
- `count_alive_teams_array(players_arr: Array) -> Dictionary` — Returns `{ "alive_count": int, "alive_ids": Array, "alive_teams": Dictionary }`.
- `sync_scores(raw_scores: Dictionary, alive_ids: Array) -> Dictionary` — Computes Fall Guys Squads-style synchronized team scores (highest teammate score + `+1` full-team survival bonus).
- `notify_round_win(scores: Dictionary, stage_node: Node) -> void` — Forwards round victory to `team-party.record_team_win(...)` (skipped for temporary teams).
- `mark_scores_applied(stage_node: Node) -> void` — Sets `&"mpm_team_scores_applied" = true` on `stage_node.get_parent()`.

---

## 3. Metadata Contracts

### 3.1 Shared `Engine` Meta Keys (`Engine.get_meta(...)`)

| Key | Owner | Meaning |
| --- | --- | --- |
| `&"mpm_core"` | `mpm-core` | Core runtime services dictionary (also mirrored in `loader.registry("mpm_core")`). |
| `&"mpm_lobby_ui_coordinator_v2"` | `mpm-core` | `true` while Lobby UI Coordinator v2 manages registered lobby panels; causes `mpm_bootstrap.gd` legacy layout to yield. |
| `&"mpm_team_party"` | `team-party` | Active team registry (`{ enabled, team_count, team_format, teams, node }`). |
| `"_mpm_custom_minigames"` | Hub / `mpm-core` | `slot_id -> minigame descriptor` map. |
| `"_mpm_custom_minigames_hub"` | Hub / `mpm-core` | `{ version, installed_paths, cached_overrides, node_hook_installed, dynamic_slots }`. |

### 3.2 Node Meta Keys (`node.get_meta(...)` / `node.set_meta(...)`)

| Key | Target Node | Owner / Setter | Meaning |
| --- | --- | --- | --- |
| `&"mpm_local_player"` | Local human 3D actor | Minigame stage | Node meta (`true`) & group `"mpm_local_player"` so `player-spotlight` attaches automatically. |
| `&"mpm_native_team_stage"` | Minigame stage | `team_support.begin_match(...)` | `true`; signals `team-party` to render Squad HUD without wrapping stage scripts. |
| `&"mpm_roster_teams"` | Minigame stage | `team_support.begin_match(...)` | `Dictionary` snapshot of `network_id -> team_id` for the active round. |
| `&"mpm_temp_teams_active"` | Minigame stage | `team_support.begin_match(...)` | `bool`; `true` when the round uses temporary auto-formed teams. |
| `&"mpm_custom_team_game"` | Minigame stage parent | `team_support.begin_match(...)` | `bool` (`active`); suppresses vanilla early-win polling in `team-party` while native team mode runs. |
| `&"mpm_team_scores_applied"` | Minigame stage parent | `team_support.begin_match` / `mark_scores_applied` | `true` once synchronized team scores have been applied, preventing duplicate score sync. |

---

## 4. Godot 4.5.2 Stability & Linter Red Lines

Enforced automatically by `tools/lint.mjs`:

1. **No `:=` with Variant calls (`no-variant-infer-assign`)**: Never write `var x := obj.call(...)` or `var y := dict.get(...)`; always annotate (`var x: int = int(obj.call(...))` or `var d := Engine.get_meta(&"mpm_core") as Dictionary`).
2. **No `preload("res://...gd")` in non-override scripts (`no-mod-preload`)**: Register helper scripts via `loader.register_script(...)` and load with `ResourceLoader.load(...)`.
3. **No `get_property_list()` in hot paths (`no-hot-path-property-list`)**: Never call `get_property_list()` inside `_process`, `_physics_process`, or `_node_added`.
4. **Tag the local actor (`minigame-local-player-meta`)**: Any minigame calling `register_minigame(...)` must mark the local player actor with `mpm_local_player` group/meta.
5. **Version parity (`core-version-parity`)**: `const CORE_VERSION` in `main.gd` must exactly match `version` in `mod.json`.
