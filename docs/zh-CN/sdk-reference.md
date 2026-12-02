# SDK 参考（Loader API v2 与 MPM Core v0.2.0）

[English](../en/sdk-reference.md) · **简体中文** · [繁體中文](../zh-TW/sdk-reference.md)

本文档定义 **MPML 内置加载器 API v2（Loader v7）** 与 **`mpm-core v0.2.0`** 对外公开的稳定运行时契约。

---

## 1. 加载器生命周期与 API v2（`API_VERSION = 2`，`LOADER_VERSION = "7"`）

每个模组在 `mod.json` 中声明 `"entry": "main.gd"`。入口脚本必须 `extends Node`，并可实现以下钩子：

- `_mod_init(loader)` — 在游戏原版场景加载**之前**调用。适合执行 `register_script`、`override_script_rel`、`mount_assets` 以及注册场景/节点钩子。
- `_mod_ready(loader)` — 在 `SceneTree` 就绪且 autoload 挂载完成后延迟调用。
- `_exit_tree()` — 释放本模组拥有的 `Engine` Meta、事件监听、Hook 与节点。

调用可选能力前请始终通过 `loader.has_api("<name>")` 或 `loader.has_api(2)` 做能力检测，以确保兼容内置加载器与外部 `MachinePartyModLoader.exe`。

| 分类 | 方法 | 说明 |
| --- | --- | --- |
| **版本与能力** | `api_version() -> int` | 返回 `2`。 |
| | `loader_version() -> String` | 返回 `"7"`（内置加载器版本）。 |
| | `has_api(name_or_int) -> bool` | 检查数字 API 版本或具名能力。 |
| **脚本与资源** | `compile(abs_path) -> GDScript` | 编译磁盘 GDScript 并保留引用。 |
| | `register_script(mod_id, rel, res_path) -> bool` | 编译 `dir_of(mod_id)/rel` 并通过 `take_over_path` 绑定至 `res_path`（建议使用 `res://mods_<snake_id>/...` 前缀避免冲突）。 |
| | `override_script(res_path, abs_path) -> bool` | 覆写原版脚本路径。 |
| | `override_script_rel(mod_id, res_path, rel) -> bool` | 相对路径形式的脚本覆写。 |
| | `register_autoload(name, mod_id, rel) -> bool` | 注册 `/root/<name>` 单例节点。 |
| | `register_global_class(cls, mod_id, rel) -> bool` | 注册辅助类脚本路径。 |
| | `mount_assets(mod_id, rel_zip) -> bool` | 调用 `ProjectSettings.load_resource_pack(..., false)` 挂载资源包。 |
| **场景与树钩子** | `on_scene_script(res_path, cb)` | 指定脚本路径节点加入场景树时回调 `cb(node)`。 |
| | `on_node_added(cb)` | 监听每次 `SceneTree.node_added`（务必保持轻量化）。 |
| | `on_main_menu(cb)` | 主菜单场景脚本快捷钩子。 |
| | `on_lobby(cb)` | 主菜单与大厅场景脚本快捷钩子（`res://scenes/lobby/scripts/lobby_scene.gd`）。 |
| **状态与注册表** | `dir_of(mod_id) -> String` | 返回 `mod_id` 所在目录的绝对路径。 |
| | `has_mod(mod_id) -> bool` | 判断 `mod_id` 是否已激活。 |
| | `mod_list() -> Array` | 按加载顺序返回已激活的模组 ID 列表。 |
| | `registry(name) -> Dictionary` | 返回跨模组共享的持久 `Dictionary`。 |
| | `is_local_couch() -> bool` | 判断当前是否为本地同屏模式。 |
| | `game_mode() -> StringName` | 返回 `&"local"`、`&"networked"` 或 `&"menu"`。 |
| | `note(text)` | 写入一条日志到 `user://modloader.log`。 |

---

## 2. `mpm-core v0.2.0` 公开接口

`mpm-core` 以 `priority: -100` 优先加载，并将运行时服务同时发布到 `Engine.get_meta(&"mpm_core")` 与 `loader.registry("mpm_core")`：

```gdscript
var core: Dictionary = Engine.get_meta(&"mpm_core") as Dictionary
```

| 键名 | 类型 | 说明 |
| --- | --- | --- |
| `version` | `String` | `"0.2.0"`（强制与 `src/mod.json` 一致）。 |
| `hub_version` | `int` | `3`（Minigame Hub v3）。 |
| `node` | `Node` | `mpm-core` 自身节点实例。 |
| `event_bus` | `RefCounted` | 跨模组发布/订阅事件总线。 |
| `locale` | `RefCounted` | 简/繁/英多语言判断与文案选择工具。 |
| `lobby_ui` | `RefCounted` | Lobby UI 协调器 v2。 |
| `minigame_sdk` | `RefCounted` | 声明式小游戏注册、准入判定与歌单 sidecar 管理器。 |
| `hook_chain` | `RefCounted` | 按优先级排序的方法级 Hook 链。 |
| `register_minigame` | `Callable` | `minigame_sdk.register_minigame(spec, loader)` 快捷调用。 |
| `unregister_minigame` | `Callable` | `minigame_sdk.unregister_minigame(mod_id, loader)` 快捷调用。 |
| `evaluate_minigame_eligibility` | `Callable` | `minigame_sdk.evaluate_minigame_eligibility(spec, ctx)` 快捷调用。 |
| `format_admission_tag` | `Callable` | `minigame_sdk.format_admission_tag(result, spec)` 快捷调用。 |
| `fx_pool_script` | `GDScript` | `fx_pool.gd` 脚本（`res://mods_mpm_core/fx_pool.gd`）。 |
| `create_fx_pool` | `Callable` | 创建新的 `MpmFxPool` 实例。 |
| `team_support_script` | `GDScript` | `team_support.gd` 脚本（`res://mods_mpm_core/team_support.gd`）。 |
| `create_team_support` | `Callable` | 创建新的 `TeamSupport` 实例（`v0.2.0` 新增）。 |

### 2.1 `event_bus`
- `on(topic, cb)`、`once(topic, cb)`、`off(topic, cb)`、`emit_event(topic, payload = {})`、`clear()`。自动清理失效回调。

### 2.2 `locale`
- `is_tw_locale(loc = "") -> bool`、`is_cn_locale(loc = "") -> bool`、`pick(en, cn, tw) -> String`。

### 2.3 `lobby_ui`（Lobby UI 协调器 v2）
- `register_panel(ctrl: Control)` — 注册大厅悬浮面板，在不改动原版按钮的前提下自动防重叠堆叠；有面板注册时设置 `Engine` Meta `&"mpm_lobby_ui_coordinator_v2" = true` 通知 `mpm_bootstrap.gd` 让步。

### 2.4 `minigame_sdk` 与 Minigame Hub v3
- `register_minigame(spec: Dictionary, loader = null) -> Dictionary`：省略 `slot_id` 时按 `mod_id` 确定性分配 `>= 1000` 高位槽位；支持 `admission` 准入配置（`mode_support`: `"both"` / `"team_only"` / `"ffa_only"`，`auto_temp_teams`，`min_teams`，`max_teams`，`min_total_players`，`min_players_per_team`，`allow_local_couch`，`custom_check`）。
- `unregister_minigame(mod_id, loader = null)`、`evaluate_minigame_eligibility(spec, context = {})`、`format_admission_tag(result, spec = {})`。

### 2.5 `create_fx_pool()`（`MpmFxPool`）
- `register_pool(kind, parent, factory, capacity)`、`warmup(kind = "")`、`acquire(kind, duration = 0.0, on_release = Callable())`、`release(kind, node)`、`tick(delta)`、`available_count(kind)`、`active_count(kind)`、`clear()`。

### 2.6 `hook_chain`
- `add_hook(target, callback, priority = 0) -> String`（数字越小越先执行；`callback(ctx, args)` 可调用 `ctx.next(override_args)` 或直接短路返回）、`remove_hook(target, hook_id)`、`hook_count(target)`、`invoke(target, base_fn, args = [])`。

### 2.7 `create_team_support()`（`team_support.gd`，`v0.2.0` 新增）
推荐获取方式（支持独立 `--self-test` 优雅降级为混战 FFA）：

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

核心方法：`resolve_roster_teams`、`begin_match`、`is_active`、`player_team`、`are_teammates`、`team_color`、`team_tag`、`team_win_banner`、`strip_prefix`、`annotate_roster`、`attach_foot_ring`、`apply_nameplate`、`group_radial_spawns`、`group_lane_spawns`、`count_alive_teams_dict`、`count_alive_teams_array`、`sync_scores`、`notify_round_win`、`mark_scores_applied`。

---

## 3. 共享 `Engine` Meta 键名

| 键名 | 归属 | 用途 |
| --- | --- | --- |
| `&"mpm_core"` | `mpm-core` | 核心运行时服务字典。 |
| `&"mpm_lobby_ui_coordinator_v2"` | `mpm-core` | 大厅 UI 协调器 v2 激活标记。 |
| `&"mpm_team_party"` | `team-party` | 房间组队状态 `{ enabled, team_count, teams, node }`。 |
| `&"mpm_local_player"` | 小游戏角色 | 标记本地真人 3D 角色，供 `player-spotlight` 自动挂载。 |
| `&"mpm_native_team_stage"` | 小游戏舞台 | 由 `team_support.begin_match(...)` 设置。 |
| `&"mpm_custom_team_game"` | 小游戏父节点 | 原生组队小游戏激活标记。 |
| `&"mpm_team_scores_applied"` | 小游戏父节点 | 由 `team_support.mark_scores_applied(...)` 设置，防止重复计分。 |
| `_mpm_custom_minigames` | Hub / `mpm-core` | 槽位 ID -> 小游戏描述表。 |
| `_mpm_custom_minigames_hub` | Hub / `mpm-core` | Hub 版本、覆写缓存与动态槽位映射。 |

---

## 4. Godot 4.5.2 稳定性与 Linter 红线

由 `tools/lint.mjs` 自动检查：

1. **禁止对 Variant 返回值使用 `:=` 推断（`no-variant-infer-assign`）**：对 `.call()`、`.callv()`、`.get()`、`.get_meta()` 必须显式标注类型或使用 `as Type`。
2. **禁止在非覆写脚本中使用 `preload("res://...gd")`（`no-mod-preload`）**：请使用 `loader.register_script` + `ResourceLoader.load`。
3. **禁止在高频路径调用 `get_property_list()`（`no-hot-path-property-list`）**：禁止出现在 `_process`、`_physics_process`、`_node_added` 中。
4. **本地角色必须打标（`minigame-local-player-meta`）**：调用 `register_minigame` 的小游戏模组必须为本地角色设置 `mpm_local_player`。
5. **版本一致性（`core-version-parity`）**：`main.gd` 的 `CORE_VERSION` 必须与 `mod.json` 的 `version` 完全一致。
