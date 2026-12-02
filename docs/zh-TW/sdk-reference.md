# SDK 參考（Loader API v2 與 MPM Core v0.2.0）

[English](../en/sdk-reference.md) · [简体中文](../zh-CN/sdk-reference.md) · **繁體中文**

本文件定義 **MPML 內建載入器 API v2（Loader v7）** 與 **`mpm-core v0.2.0`** 對外公開的穩定執行期契約。

---

## 1. 載入器生命週期與 API v2（`API_VERSION = 2`，`LOADER_VERSION = "7"`）

每個模組在 `mod.json` 中宣告 `"entry": "main.gd"`。入口腳本必須 `extends Node`，並可實作以下鉤子：

- `_mod_init(loader)` — 於遊戲原版場景載入**之前**呼叫。適合執行 `register_script`、`override_script_rel`、`mount_assets` 以及註冊場景／節點鉤子。
- `_mod_ready(loader)` — 於 `SceneTree` 就緒且 autoload 掛載完成後延遲呼叫。
- `_exit_tree()` — 釋放本模組擁有的 `Engine` Meta、事件監聽、Hook 與節點。

呼叫可選能力前請務必透過 `loader.has_api("<name>")` 或 `loader.has_api(2)` 檢查能力，以確保相容於內建載入器與外部 `MachinePartyModLoader.exe`。

| 分類 | 方法 | 說明 |
| --- | --- | --- |
| **版本與能力** | `api_version() -> int` | 回傳 `2`。 |
| | `loader_version() -> String` | 回傳 `"7"`（內建載入器版本）。 |
| | `has_api(name_or_int) -> bool` | 檢查數字 API 版本或具名能力。 |
| **腳本與資源** | `compile(abs_path) -> GDScript` | 編譯磁碟 GDScript 並保留參考。 |
| | `register_script(mod_id, rel, res_path) -> bool` | 編譯 `dir_of(mod_id)/rel` 並透過 `take_over_path` 綁定至 `res_path`（建議使用 `res://mods_<snake_id>/...` 前綴避免衝突）。 |
| | `override_script(res_path, abs_path) -> bool` | 覆寫原版腳本路徑。 |
| | `override_script_rel(mod_id, res_path, rel) -> bool` | 相對路徑形式的腳本覆寫。 |
| | `register_autoload(name, mod_id, rel) -> bool` | 註冊 `/root/<name>` 單例節點。 |
| | `register_global_class(cls, mod_id, rel) -> bool` | 註冊輔助類別腳本路徑。 |
| | `mount_assets(mod_id, rel_zip) -> bool` | 呼叫 `ProjectSettings.load_resource_pack(..., false)` 掛載資源包。 |
| **場景與樹鉤子** | `on_scene_script(res_path, cb)` | 指定腳本路徑節點加入場景樹時回呼 `cb(node)`。 |
| | `on_node_added(cb)` | 監聽每次 `SceneTree.node_added`（務必保持輕量）。 |
| | `on_main_menu(cb)` | 主選單場景腳本快捷鉤子。 |
| | `on_lobby(cb)` | 主選單與大廳場景腳本快捷鉤子（`res://scenes/lobby/scripts/lobby_scene.gd`）。 |
| **狀態與註冊表** | `dir_of(mod_id) -> String` | 回傳 `mod_id` 所在目錄的絕對路徑。 |
| | `has_mod(mod_id) -> bool` | 判斷 `mod_id` 是否已啟用。 |
| | `mod_list() -> Array` | 依載入順序回傳已啟用的模組 ID 清單。 |
| | `registry(name) -> Dictionary` | 回傳跨模組共用的持久 `Dictionary`。 |
| | `is_local_couch() -> bool` | 判斷目前是否為本機同屏模式。 |
| | `game_mode() -> StringName` | 回傳 `&"local"`、`&"networked"` 或 `&"menu"`。 |
| | `note(text)` | 寫入一行紀錄至 `user://modloader.log`。 |

---

## 2. `mpm-core v0.2.0` 公開介面

`mpm-core` 以 `priority: -100` 優先載入，並將執行期服務同時發佈至 `Engine.get_meta(&"mpm_core")` 與 `loader.registry("mpm_core")`：

```gdscript
var core: Dictionary = Engine.get_meta(&"mpm_core") as Dictionary
```

| 鍵名 | 型別 | 說明 |
| --- | --- | --- |
| `version` | `String` | `"0.2.0"`（強制與 `src/mod.json` 一致）。 |
| `hub_version` | `int` | `3`（Minigame Hub v3）。 |
| `node` | `Node` | `mpm-core` 本身節點實例。 |
| `event_bus` | `RefCounted` | 跨模組發佈／訂閱事件匯流排。 |
| `locale` | `RefCounted` | 繁／簡／英多語系判斷與文案選擇工具。 |
| `lobby_ui` | `RefCounted` | Lobby UI 協調器 v2。 |
| `minigame_sdk` | `RefCounted` | 宣告式小遊戲註冊、准入判定與歌單 sidecar 管理器。 |
| `hook_chain` | `RefCounted` | 依優先權排序的方法級 Hook 鏈。 |
| `register_minigame` | `Callable` | `minigame_sdk.register_minigame(spec, loader)` 快捷呼叫。 |
| `unregister_minigame` | `Callable` | `minigame_sdk.unregister_minigame(mod_id, loader)` 快捷呼叫。 |
| `evaluate_minigame_eligibility` | `Callable` | `minigame_sdk.evaluate_minigame_eligibility(spec, ctx)` 快捷呼叫。 |
| `format_admission_tag` | `Callable` | `minigame_sdk.format_admission_tag(result, spec)` 快捷呼叫。 |
| `fx_pool_script` | `GDScript` | `fx_pool.gd` 腳本（`res://mods_mpm_core/fx_pool.gd`）。 |
| `create_fx_pool` | `Callable` | 建立新的 `MpmFxPool` 實例。 |
| `team_support_script` | `GDScript` | `team_support.gd` 腳本（`res://mods_mpm_core/team_support.gd`）。 |
| `create_team_support` | `Callable` | 建立新的 `TeamSupport` 實例（`v0.2.0` 新增）。 |

### 2.1 `event_bus`
- `on(topic, cb)`、`once(topic, cb)`、`off(topic, cb)`、`emit_event(topic, payload = {})`、`clear()`。自動清除失效回呼。

### 2.2 `locale`
- `is_tw_locale(loc = "") -> bool`、`is_cn_locale(loc = "") -> bool`、`pick(en, cn, tw) -> String`。

### 2.3 `lobby_ui`（Lobby UI 協調器 v2）
- `register_panel(ctrl: Control)` — 註冊大廳浮動面板，在不改動原版按鈕的前提下自動防重疊排布；有面板註冊時設定 `Engine` Meta `&"mpm_lobby_ui_coordinator_v2" = true` 通知 `mpm_bootstrap.gd` 退讓。

### 2.4 `minigame_sdk` 與 Minigame Hub v3
- `register_minigame(spec: Dictionary, loader = null) -> Dictionary`：省略 `slot_id` 時依 `mod_id` 確定性分配 `>= 1000` 高位槽位；支援 `admission` 准入設定（`mode_support`: `"both"` / `"team_only"` / `"ffa_only"`，`auto_temp_teams`，`min_teams`，`max_teams`，`min_total_players`，`min_players_per_team`，`allow_local_couch`，`custom_check`）。
- `unregister_minigame(mod_id, loader = null)`、`evaluate_minigame_eligibility(spec, context = {})`、`format_admission_tag(result, spec = {})`。

### 2.5 `create_fx_pool()`（`MpmFxPool`）
- `register_pool(kind, parent, factory, capacity)`、`warmup(kind = "")`、`acquire(kind, duration = 0.0, on_release = Callable())`、`release(kind, node)`、`tick(delta)`、`available_count(kind)`、`active_count(kind)`、`clear()`。

### 2.6 `hook_chain`
- `add_hook(target, callback, priority = 0) -> String`（數字越小越早執行；`callback(ctx, args)` 可呼叫 `ctx.next(override_args)` 或直接短路回傳）、`remove_hook(target, hook_id)`、`hook_count(target)`、`invoke(target, base_fn, args = [])`。

### 2.7 `create_team_support()`（`team_support.gd`，`v0.2.0` 新增）
建議取得方式（支援獨立 `--self-test` 平滑降級為混戰 FFA）：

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

## 3. 共用 `Engine` Meta 鍵名

| 鍵名 | 歸屬 | 用途 |
| --- | --- | --- |
| `&"mpm_core"` | `mpm-core` | 核心執行期服務字典。 |
| `&"mpm_lobby_ui_coordinator_v2"` | `mpm-core` | 大廳 UI 協調器 v2 啟用標記。 |
| `&"mpm_team_party"` | `team-party` | 房間組隊狀態 `{ enabled, team_count, teams, node }`。 |
| `&"mpm_local_player"` | 小遊戲角色 | 標記本機真人 3D 角色，供 `player-spotlight` 自動掛載。 |
| `&"mpm_native_team_stage"` | 小遊戲舞台 | 由 `team_support.begin_match(...)` 設定。 |
| `&"mpm_custom_team_game"` | 小遊戲父節點 | 原生組隊小遊戲啟用標記。 |
| `&"mpm_team_scores_applied"` | 小遊戲父節點 | 由 `team_support.mark_scores_applied(...)` 設定，避免重複計分。 |
| `_mpm_custom_minigames` | Hub / `mpm-core` | 槽位 ID -> 小遊戲描述表。 |
| `_mpm_custom_minigames_hub` | Hub / `mpm-core` | Hub 版本、覆寫快取與動態槽位映射。 |

---

## 4. Godot 4.5.2 穩定性與 Linter 紅線

由 `tools/lint.mjs` 自動檢查：

1. **禁止對 Variant 回傳值使用 `:=` 推斷（`no-variant-infer-assign`）**：對 `.call()`、`.callv()`、`.get()`、`.get_meta()` 必須明確標註型別或使用 `as Type`。
2. **禁止在非覆寫腳本中使用 `preload("res://...gd")`（`no-mod-preload`）**：請使用 `loader.register_script` + `ResourceLoader.load`。
3. **禁止在高頻路徑呼叫 `get_property_list()`（`no-hot-path-property-list`）**：禁止出現在 `_process`、`_physics_process`、`_node_added` 中。
4. **本機角色必須標記（`minigame-local-player-meta`）**：呼叫 `register_minigame` 的小遊戲模組必須為本機角色設定 `mpm_local_player`。
5. **版本一致性（`core-version-parity`）**：`main.gd` 的 `CORE_VERSION` 必須與 `mod.json` 的 `version` 完全一致。
