# SDK 参考手册（Loader API v2 & MPM Core v0.2.0）

[English](../en/sdk-reference.md) · **简体中文** · [繁體中文](../zh-TW/sdk-reference.md)

本参考手册定义 **MPML 引导加载器 API v2（Loader v7）** 与 **`mpm-core v0.2.0`** 向模组提供的完整公开运行时契约。

---

## 1. 加载器生命周期与 API v2（`API_VERSION = 2`，`LOADER_VERSION = "7"`）

每个模组在 `mod.json` 中声明 `"entry": "main.gd"`。入口脚本必须 `extends Node`，并可实现以下生命周期回调：

- `_mod_init(loader)` — 启动扫描阶段立即调用，**早于**游戏原版场景脚本加载。应在此完成 `register_script`、`override_script_rel`、`mount_assets` 以及场景/节点 Hook 注册。
- `_mod_ready(loader)` — 场景树就绪且延迟 autoload 挂载完成后触发。
- `_exit_tree()` — 清理本模组写入的 `Engine` Meta、事件监听、Hook 回调与节点。

调用可选接口前请始终通过 `loader.has_api("<name>")` 或 `loader.has_api(2)` 做能力探测，确保在内置加载器与外部加载器下均可平滑降级。

| 分类 | 方法 | 说明 |
| --- | --- | --- |
| **版本与能力** | `api_version() -> int` | 返回 `2`。 |
| | `loader_version() -> String` | 返回 `"7"`（内置加载器）。 |
| | `has_api(name_or_int) -> bool` | 检查数值型 API 版本或具名能力是否存在。 |
| **脚本与资源** | `compile(abs_path) -> GDScript` | 从磁盘编译 GDScript 文件并保持引用。 |
| | `register_script(mod_id, rel, res_path) -> bool` | 编译 `dir_of(mod_id)/rel` 并绑定到 `res_path`（`take_over_path`）。须使用模组专属前缀 `res://mods_<snake_id>/...`。 |
| | `override_script(res_path, abs_path) -> bool` | 用指定编译文件覆写原版脚本路径。 |
| | `override_script_rel(mod_id, res_path, rel) -> bool` | `override_script` 的相对路径简写。 |
| | `register_autoload(name, mod_id, rel) -> bool` | 在 `/root/<name>` 下注册 `Node` 单例。 |
| | `register_global_class(cls, mod_id, rel) -> bool` | 注册辅助脚本供全局类查询。 |
| | `mount_assets(mod_id, rel_zip) -> bool` | 通过 `ProjectSettings.load_resource_pack(..., false)` 挂载 `.zip`/`.pck`。 |
| **场景与树 Hook** | `on_scene_script(res_path, cb)` | 当挂载了 `res_path` 脚本的节点进入场景树时触发 `cb(node)`。 |
| | `on_node_added(cb)` | 每次 `SceneTree.node_added` 触发 `cb(node)`（须保持轻量高效）。 |
| | `on_main_menu(cb)` | 主菜单场景脚本的便捷挂载。 |
| | `on_lobby(cb)` | 大厅场景脚本（`res://scenes/lobby/scripts/lobby_scene.gd`）的便捷挂载。 |
| **状态与注册表** | `dir_of(mod_id) -> String` | 返回 `mod_id` 所在的绝对目录路径。 |
| | `has_mod(mod_id) -> bool` | 检查 `mod_id` 是否已激活加载。 |
| | `mod_list() -> Array` | 按加载顺序返回已激活的模组 ID 数组。 |
| | `open_mods_folder()` | 在操作系统文件管理器中打开当前 `mods/` 目录。 |
| | `registry(name) -> Dictionary` | 返回跨模组持久共享的 `Dictionary`。 |
| | `is_local_couch() -> bool` | 当前是否处于 `GameManager.local_game` 本地同屏模式。 |
| | `game_mode() -> StringName` | 返回 `&"local"`、`&"networked"` 或 `&"menu"`。 |
| | `note(text)` | 追加一行日志到 `user://modloader.log`。 |

---

## 2. `mpm-core v0.2.0` 公开 API

`mpm-core` 以 `priority: -100` 最先加载，并将服务字典同时发布到 `Engine.get_meta(&"mpm_core")` 与 `loader.registry("mpm_core")`：

```gdscript
var core: Dictionary = Engine.get_meta(&"mpm_core") as Dictionary
```

| 键名 | 类型 | 说明 |
| --- | --- | --- |
| `version` | `String` | `"0.2.0"`（始终与 `src/mod.json` 的 `version` 一致）。 |
| `hub_version` | `int` | `3`（Minigame Hub v3）。 |
| `node` | `Node` | 正在运行的 `mpm-core` `Node`。 |
| `event_bus` | `RefCounted` | 跨模组发布/订阅事件总线。 |
| `locale` | `RefCounted` | 三语区域检测与文案选择器。 |
| `lobby_ui` | `RefCounted` | 大厅 UI 协调器 v2。 |
| `minigame_sdk` | `RefCounted` | 小游戏注册、准入门槛与播放列表侧车持久化服务。 |
| `hook_chain` | `RefCounted` | 按优先级排序的方法级 Hook 链。 |
| `register_minigame` | `Callable` | `minigame_sdk.register_minigame(spec, loader)` 快捷回调。 |
| `unregister_minigame` | `Callable` | `minigame_sdk.unregister_minigame(mod_id, loader)` 快捷回调。 |
| `evaluate_minigame_eligibility` | `Callable` | `minigame_sdk.evaluate_minigame_eligibility(spec, ctx)` 快捷回调。 |
| `format_admission_tag` | `Callable` | `minigame_sdk.format_admission_tag(result, spec)` 快捷回调。 |
| `fx_pool_script` | `GDScript` | 已编译的 `fx_pool.gd` 脚本（`res://mods_mpm_core/fx_pool.gd`）。 |
| `create_fx_pool` | `Callable` | 返回新 `MpmFxPool` 实例的工厂方法。 |
| `team_support_script` | `GDScript` | 已编译的 `team_support.gd` 脚本（`res://mods_mpm_core/team_support.gd`）。 |
| `create_team_support` | `Callable` | 返回新 `TeamSupport` 实例的工厂方法（`v0.2.0` 新增）。 |

### 2.1 `event_bus`

- `on(topic: String, cb: Callable) -> void` — 持久订阅（按 callable 去重）。
- `once(topic: String, cb: Callable) -> void` — 仅触发一次并自动退订。
- `off(topic: String, cb: Callable) -> void` — 取消订阅指定回调。
- `emit_event(topic: String, payload: Dictionary = {}) -> void` — 派发 `payload`；自动剔除已释放/失效回调。
- `clear() -> void` — 清空全部监听器（`mpm-core` 卸载时调用）。

`mpm-core` 内置事件主题：
- `"mpm_core.minigame_registered"` — `{ "mod_id": String, "slot_id": int }`
- `"mpm_core.minigame_unregistered"` — `{ "mod_id": String }`
- `"team_party.state_changed"` — 由 `team-party` 在大厅队伍状态变更时广播（Hub v3 播放列表实时订阅）。

### 2.2 `locale`

- `is_tw_locale(loc: String = "") -> bool` — 检测繁体中文环境（`zh_TW`、`zh_HK`、`zh_Hant`、`zht`、`mo`）。
- `is_cn_locale(loc: String = "") -> bool` — 检测简体中文环境（`zh_CN`、`zh`、`zhs`）。
- `pick(en: String, cn: String, tw: String) -> String` — 按当前 `TranslationServer` 区域选择对应文案。

### 2.3 `lobby_ui`（Lobby UI Coordinator v2）

- `is_active() -> bool` — 当前是否已附着到场景树中的活跃 `LobbyScene`。
- `attach_lobby(lobby: Node) -> void` — 绑定大厅节点（`mpm-core` 在 `on_lobby` 时自动调用，并连接一次性 `tree_exiting` -> `detach_lobby`）。
- `detach_lobby() -> void` — 清空追踪面板列表并移除 `Engine` Meta `&"mpm_lobby_ui_coordinator_v2"`。
- `register_panel(ctrl: Control) -> void` — 注册大厅悬浮面板，由 `mpm-core` 在不改动原版按钮的前提下自动错开重叠面板；存在已注册面板且活跃时自动写入 `Engine` Meta `&"mpm_lobby_ui_coordinator_v2" = true`，使 `mpm_bootstrap.gd` 旧版排布逻辑主动让步。
- `step(delta: float) -> void` — 驱动内部 0.1 秒排布节拍并触发 `layout()`。
- `layout() -> void` — 立即重新计算所有可见注册面板的防重叠偏移量。

### 2.4 `minigame_sdk` 与 Minigame Hub v3

#### 注册与槽位分配
- `allocate_slot(mod_id: String, preferred_slot: int = -1, loader = null) -> int` — 当 `preferred_slot > 0` 时直接返回；否则基于 `mod_id` 以确定性 FNV-1a 哈希分配并缓存高位动态槽位（`>= 1000`），避免跨模组槽位冲突。
- `register_minigame(spec: Dictionary, loader = null) -> Dictionary` — 注册或更新小游戏条目，广播 `"mpm_core.minigame_registered"`，返回 `{ "ok": true, "slot_id": int, "entry": Dictionary }`（缺少 `mod_id` 时返回 `{ "ok": false, "error": "missing_mod_id" }`）。
  - 支持的 `spec` 字段：`mod_id`、`slot_id`（省略则分配动态高位槽位 `>= 1000`）、`packed_scene`、`scene_path`、`icon_texture`、`default_rounds`（默认 `1`）、`display_name`（`String` 或 `Callable`）、`brief_content`（`String` 或 `Callable`）、`controls_data`（`Array` 或 `Callable`）以及 `admission`（`Dictionary`）。
  - **`controls_data` 条目结构**（每项可为 `IntermissionControlInputLabelData` 或 `Dictionary`）：
    - `control_text: String` — 键鼠操作说明文本。
    - `controller_text: String` — 手柄操作说明文本。
    - `keyboard_icons: Array` — `InputIconMapping.InputAction` 枚举名（`String`）或枚举整数值（`int`）数组。
    - `controller_icons: Array` — `InputIconMapping.InputAction` 枚举名（`String`）或枚举整数值（`int`）数组。
- `unregister_minigame(mod_id: String, loader = null) -> bool` — 注销该模组占用的槽位并广播 `"mpm_core.minigame_unregistered"`。
- `list_minigames(loader = null) -> Array` — 按 `slot_id` 升序返回全部已注册小游戏条目数组。

#### 准入门槛与资格判定
- `normalize_admission(spec: Dictionary) -> Dictionary` — 归一化 `spec.get("admission", {})` 并填充默认值：
  - `mode_support: String` — `"both"`（默认）、`"team_only"` 或 `"ffa_only"`。
  - `auto_temp_teams: bool`（默认 `false`）— 开启组队模式但有效队伍数不足 `min_teams` 或单队人数不足 `min_players_per_team` 时，允许自动临时分队。
  - `auto_ffa_fallback: bool`（默认 `false`）— 在声明了显式队数/每队人数下限的 `"both"` 模式小游戏上，允许在队伍条件不满足时回退到 FFA 而不阻断准入。
  - `min_teams: int`（`2`）、`max_teams: int`（`4`）、`min_total_players: int`（`0`）、`min_players_per_team: int`（`1`）、`allow_local_couch: bool`（`true`）。
  - `custom_check: Callable` — 可选自定义判定函数 `custom_check(spec, ctx)`，返回 `bool` 或 `{ "eligible": bool, "hard_blocked"?: bool, "soft_warning"?: bool, "reason_key"?: String }`。
- `build_admission_context(overrides: Dictionary = {}) -> Dictionary` — 读取实时 `GameManager`、`PlayerManager`、`NetworkManager`、`lobby-bots` 与 `&"mpm_team_party"` 状态（支持传入 `overrides` 覆盖），返回 `{ "is_local": bool, "team_enabled": bool, "team_count": int, "teams": Dictionary, "total_players": int }`。
- `evaluate_minigame_eligibility(spec: Dictionary, context: Dictionary = {}) -> Dictionary` — 返回结构化判定结果：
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
  `reason_key` 枚举值：`""`（通过）、`"local_unsupported"`、`"needs_team_mode"`、`"ffa_only"`、`"team_count_out_of_range"`、`"needs_more_players"`、`"needs_more_teams"`、`"needs_more_per_team"`、`"custom_blocked"`。
- `format_admission_tag(result: Dictionary, spec: Dictionary = {}) -> String` — 生成本地化大厅状态标签（如 `[需组队]`、`[仅混战]`、`[限 2 队]`、`[2-4 队]`、`[需 N+ 人]`、`[需 N+ 队]`、`[每队需≥N人]`、`[仅联机]`、`[未满足条件]` 或 `[自动分队]`）。

#### 自定义播放列表侧车持久化
Hub v3 通过原版存档旁的防损坏侧车文件（`mpm_custom_playlist.json`）按 `mod_id` 持久化动态高位槽位（`>= 1000`），重启后可准确映射回当前槽位：
- `commit_custom_playlist_save(new_playlist: Array, custom_map: Dictionary, vanilla_save_path: String) -> bool` — 带提交日志的原子化双写，同步保存原版列表与侧车文件，中断时可完整回滚。
- `save_custom_playlist_sidecar(session_playlist: Array, custom_map: Dictionary, vanilla_save_path: String) -> bool` — 原子写入 `mpm_custom_playlist.json`（若列表中不含动态槽位则自动清理侧车）。
- `recover_interrupted_playlist_commit(vanilla_save_path: String) -> Dictionary` — 恢复未完成的提交日志，返回 `{ "found": bool, "recovered": bool }`。
- `restore_custom_playlist_sidecar_state(custom_map: Dictionary, vanilla_save_path: String, vanilla_valid_ids: Array = []) -> Dictionary` — 将持久化的 `mod_id` 映射回当前动态槽位 ID，返回 `{ "matched": bool, "entries": Array }`（每项为 `{ "gid": int, "r": int }`）。
- `restore_custom_playlist_sidecar(custom_map: Dictionary, vanilla_save_path: String, vanilla_valid_ids: Array = []) -> Array` — 便捷包装，直接返回 `entries` 数组。

### 2.5 `create_fx_pool()`（`MpmFxPool`）

- `register_pool(kind: String, parent: Node, factory: Callable, capacity: int) -> int` — 在 `parent` 下预创建 `capacity` 个隐藏节点并返回实际创建数量。
- `warmup(kind: String = "") -> int` — 对指定分类（或全部分类）池节点做一次显隐切换预热着色器/粒子管线，返回预热数量。
- `acquire(kind: String, duration: float = 0.0, on_release: Callable = Callable()) -> Node` — 取出可用节点并显示；`duration > 0.0` 时启用定时自动回收。
- `release(kind: String, node: Node) -> void` — 隐藏 `node`，若 `on_release` 有效则调用 `on_release(node)`，并归还至对象池。
- `tick(delta: float) -> void` — 在 `_process(delta)` 中调用，推进计时并自动回收已到期的定时特效节点。
- `available_count(kind: String) -> int`、`active_count(kind: String) -> int`、`clear() -> void`。

### 2.6 `hook_chain`

- `add_hook(target: String, callback: Callable, priority: int = 0) -> String` — 注册 Hook 并返回 `hook_id`；`priority` 越小越先执行；`callback(ctx, args)` 可调用 `ctx.next(override_args)` 继续链路，或直接返回值短路。
- `remove_hook(target: String, hook_id: String) -> bool` — 按 `hook_id` 移除 Hook。
- `hook_count(target: String) -> int` — 清理失效回调并返回 `target` 当前活跃 Hook 数量。
- `invoke(target: String, base_fn: Callable, args: Array = [])` — 按优先级依次执行 Hook 链，最终回落至 `base_fn.callv(args)`。
- `clear_target(target: String) -> void` — 清空指定 `target` 下的全部 Hook。
- `clear() -> void` — 清空所有目标下的全部 Hook。

### 2.7 `create_team_support()`（`team_support.gd`，`v0.2.0` 新增）

通过 `mpm-core` 获取实例（在无 `mpm-core` 的独立 `--self-test` 下优雅返回 `null` 并降级为 FFA）：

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

#### 公开属性与输入数据结构
- `active: bool` — 当 `resolve_roster_teams()` / `begin_match()` 解析出 `>= 2` 支有效队伍时为 `true`，个人混战（FFA）时为 `false`。
- `roster_teams: Dictionary` — `network_id: int -> team_id: int` 映射（队伍编号 `1..4`，未分队为 `0`）。
- **`roster: Array` 结构**：字典数组 `{ "network_id": int, "team_id"?: int, "_auto_temp_team"?: bool, ... }`。
- **`players_dict: Dictionary` 结构**（供 `group_radial_spawns` / `count_alive_teams_dict` 使用）：`network_id: int -> { "pos": Vector3, "render_pos"?: Vector3, "node"?: Node3D, "alive"?: bool, ... }`。
- **`players_arr: Array` 结构**（供 `group_lane_spawns` / `count_alive_teams_array` 使用）：字典数组 `{ "id": int, "network_id": int, "z": float, "node"?: Node3D, "alive"?: bool, ... }`。

#### 公开方法
- `tp_node()` — 从 `Engine.get_meta(&"mpm_team_party")` 获取启用中的 `team-party` `Node`，未启用/未安装时返回 `null`。
- `tp_font() -> Font` — 获取 `team-party` 提供的 CJK 徽章字体，缺失时返回 `null`。
- `is_tw_locale() -> bool`、`is_cn_locale() -> bool` — 用于队伍前缀标签与胜出横幅的区域判断。
- `resolve_roster_teams(roster: Array) -> void` — 解析所有玩家的队伍归属并更新 `roster_teams` 与 `active`。
- `begin_match(stage: Node, roster: Array) -> void` — 调用 `resolve_roster_teams(roster)`，写入舞台与父节点的组队 Meta（`mpm_native_team_stage`、`mpm_roster_teams`、`mpm_temp_teams_active`、`mpm_custom_team_game`、`mpm_team_scores_applied`），并通知 `team-party.register_native_team_stage(stage)`。
- `annotate_roster(roster: Array) -> Array` — 返回浅拷贝数组，为每个条目回填解析后的 `"team_id"`。
- `is_active() -> bool`、`player_team(net_id: int) -> int`、`are_teammates(id_a: int, id_b: int) -> bool`。
- `team_color(tid: int) -> Color`、`team_tag(tid: int) -> String`、`team_win_banner(tid: int) -> String`、`strip_prefix(text: String) -> String`。
- `attach_foot_ring(pnode: Node3D, tid: int, inner_r: float = 0.48, outer_r: float = 0.58) -> void` — 在角色脚下挂载/更新队色圆环 `MpmTeamRing`。
- `apply_nameplate(label_node: Label3D, base_nick: String, tid: int, truncate_len: int = 0) -> String` — 为名牌附加本地化队伍前缀、队色与 CJK 字体，返回完整格式化昵称。
- `group_radial_spawns(players_dict: Dictionary, roster: Array, pos_history: Dictionary = {}) -> void` — 按队伍将环形出生点相邻分组并同步更新节点位置与位置历史。
- `group_lane_spawns(players_arr: Array) -> void` — 按队伍排序 `players_arr` 并重分配 Z 轴跑道坐标。
- `count_alive_teams_dict(players_dict: Dictionary) -> Dictionary` — 返回 `{ "alive_ids": Array, "alive_teams": Dictionary }`。
- `count_alive_teams_array(players_arr: Array) -> Dictionary` — 返回 `{ "alive_count": int, "alive_ids": Array, "alive_teams": Dictionary }`。
- `sync_scores(raw_scores: Dictionary, alive_ids: Array) -> Dictionary` — 计算 Fall Guys Squads 式小队同步得分（同队最高分 + 全员存活 `+1` 奖励）。
- `notify_round_win(scores: Dictionary, stage_node: Node) -> void` — 将本轮胜出结果通知 `team-party.record_team_win(...)`（临时分队回合跳过）。
- `mark_scores_applied(stage_node: Node) -> void` — 将 `stage_node.get_parent()` 的 `&"mpm_team_scores_applied"` 置为 `true`。

---

## 3. 元数据（Meta）契约

### 3.1 全局共享 `Engine` Meta 键（`Engine.get_meta(...)`）

| 键名 | 维护方 | 含义 |
| --- | --- | --- |
| `&"mpm_core"` | `mpm-core` | 核心运行时服务字典（同步镜像至 `loader.registry("mpm_core")`）。 |
| `&"mpm_lobby_ui_coordinator_v2"` | `mpm-core` | 大厅 UI 协调器 v2 管理已注册面板期间为 `true`，通知 `mpm_bootstrap.gd` 跳过旧版防重叠排布。 |
| `&"mpm_team_party"` | `team-party` | 全局队伍注册表（`{ enabled, team_count, team_format, teams, node }`）。 |
| `"_mpm_custom_minigames"` | Hub / `mpm-core` | `slot_id -> 小游戏描述字典` 映射表。 |
| `"_mpm_custom_minigames_hub"` | Hub / `mpm-core` | `{ version, installed_paths, cached_overrides, node_hook_installed, dynamic_slots }`。 |

### 3.2 节点（Node）Meta 键（`node.get_meta(...)` / `node.set_meta(...)`）

| 键名 | 挂载目标节点 | 写入方 | 含义 |
| --- | --- | --- | --- |
| `&"mpm_local_player"` | 本地真人 3D 角色节点 | 小游戏舞台 | 节点 Meta（`true`）及同名节点组 `"mpm_local_player"`，供 `player-spotlight` 自动接管。 |
| `&"mpm_native_team_stage"` | 小游戏舞台节点 | `team_support.begin_match(...)` | `true`，告知 `team-party` 渲染 Squad HUD 且不注入旧版源码包装。 |
| `&"mpm_roster_teams"` | 小游戏舞台节点 | `team_support.begin_match(...)` | 当前回合的 `network_id -> team_id` 字典快照。 |
| `&"mpm_temp_teams_active"` | 小游戏舞台节点 | `team_support.begin_match(...)` | `bool`，当前回合是否启用临时自动分队。 |
| `&"mpm_custom_team_game"` | 小游戏舞台父节点 | `team_support.begin_match(...)` | `bool`（`active`），原生组队激活期间抑制 `team-party` 对原版关卡的提前胜出轮询。 |
| `&"mpm_team_scores_applied"` | 小游戏舞台父节点 | `team_support.begin_match` / `mark_scores_applied` | 同步小队计分完成后置为 `true`，防止重复同步。 |

---

## 4. Godot 4.5.2 稳定性与静态检查红线

由 `tools/lint.mjs` 自动强制检查：

1. **禁止对 Variant 返回值使用 `:=`（`no-variant-infer-assign`）**：禁止写 `var x := obj.call(...)` 或 `var y := dict.get(...)`；须显式标注类型（如 `var x: int = int(obj.call(...))` 或 `var d := Engine.get_meta(&"mpm_core") as Dictionary`）。
2. **非覆写脚本禁止 `preload("res://...gd")`（`no-mod-preload`）**：子脚本须先通过 `loader.register_script(...)` 注册，再用 `ResourceLoader.load(...)` 加载。
3. **热路径禁止 `get_property_list()`（`no-hot-path-property-list`）**：禁止在 `_process`、`_physics_process` 或 `_node_added` 中调用 `get_property_list()`。
4. **标记本地角色（`minigame-local-player-meta`）**：凡调用 `register_minigame(...)` 的小游戏，必须为本地真人角色挂载 `mpm_local_player` 组/Meta。
5. **版本号一致（`core-version-parity`）**：`main.gd` 中的 `const CORE_VERSION` 必须与 `mod.json` 的 `version` 完全一致。
