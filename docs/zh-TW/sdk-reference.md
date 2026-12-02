# SDK 參考手冊（Loader API v2 & MPM Core v0.2.0）

[English](../en/sdk-reference.md) · [简体中文](../zh-CN/sdk-reference.md) · **繁體中文**

本參考手冊定義 **MPML 引導載入器 API v2（Loader v7）** 與 **`mpm-core v0.2.0`** 向模組提供的完整公開執行期契約。

---

## 1. 載入器生命週期與 API v2（`API_VERSION = 2`，`LOADER_VERSION = "7"`）

每個模組於 `mod.json` 中宣告 `"entry": "main.gd"`。入口腳本必須 `extends Node`，並可實作下列生命週期回呼：

- `_mod_init(loader)` — 啟動掃描階段立即呼叫，**早於**遊戲原版場景腳本載入。應於此完成 `register_script`、`override_script_rel`、`mount_assets` 以及場景／節點 Hook 註冊。
- `_mod_ready(loader)` — 場景樹就緒且延遲 autoload 掛載完成後觸發。
- `_exit_tree()` — 清理本模組寫入的 `Engine` Meta、事件監聽、Hook 回呼與節點。

呼叫可選介面前記得先以 `loader.has_api("<name>")` 或 `loader.has_api(2)` 做能力探測，確保在內建載入器與外部載入器下皆能平滑降級。

| 分類 | 方法 | 說明 |
| --- | --- | --- |
| **版本與能力** | `api_version() -> int` | 回傳 `2`。 |
| | `loader_version() -> String` | 回傳 `"7"`（內建載入器）。 |
| | `has_api(name_or_int) -> bool` | 檢查數值型 API 版本或具名能力是否存在。 |
| **腳本與資源** | `compile(abs_path) -> GDScript` | 從磁碟編譯 GDScript 檔案並維持參照。 |
| | `register_script(mod_id, rel, res_path) -> bool` | 編譯 `dir_of(mod_id)/rel` 並綁定至 `res_path`（`take_over_path`）。須使用模組專屬前綴 `res://mods_<snake_id>/...`。 |
| | `override_script(res_path, abs_path) -> bool` | 以指定編譯檔案覆寫原版腳本路徑。 |
| | `override_script_rel(mod_id, res_path, rel) -> bool` | `override_script` 的相對路徑簡寫。 |
| | `register_autoload(name, mod_id, rel) -> bool` | 於 `/root/<name>` 下註冊 `Node` 單例。 |
| | `register_global_class(cls, mod_id, rel) -> bool` | 註冊輔助腳本供全域類別查詢。 |
| | `mount_assets(mod_id, rel_zip) -> bool` | 透過 `ProjectSettings.load_resource_pack(..., false)` 掛載 `.zip`/`.pck`。 |
| **場景與樹 Hook** | `on_scene_script(res_path, cb)` | 當掛載了 `res_path` 腳本的節點進入場景樹時觸發 `cb(node)`。 |
| | `on_node_added(cb)` | 每次 `SceneTree.node_added` 觸發 `cb(node)`（須保持輕量高效）。 |
| | `on_main_menu(cb)` | 主選單場景腳本的便捷掛載。 |
| | `on_lobby(cb)` | 大廳場景腳本（`res://scenes/lobby/scripts/lobby_scene.gd`）的便捷掛載。 |
| **狀態與註冊表** | `dir_of(mod_id) -> String` | 回傳 `mod_id` 所在的絕對目錄路徑。 |
| | `has_mod(mod_id) -> bool` | 檢查 `mod_id` 是否已啟用載入。 |
| | `mod_list() -> Array` | 依載入順序回傳已啟用的模組 ID 陣列。 |
| | `open_mods_folder()` | 在作業系統檔案管理員中開啟目前 `mods/` 目錄。 |
| | `registry(name) -> Dictionary` | 回傳跨模組持久共享的 `Dictionary`。 |
| | `is_local_couch() -> bool` | 目前是否處於 `GameManager.local_game` 本機同螢幕模式。 |
| | `game_mode() -> StringName` | 回傳 `&"local"`、`&"networked"` 或 `&"menu"`。 |
| | `note(text)` | 附加一行日誌至 `user://modloader.log`。 |

---

## 2. `mpm-core v0.2.0` 公開 API

`mpm-core` 以 `priority: -100` 最先載入，並將服務字典同時發佈至 `Engine.get_meta(&"mpm_core")` 與 `loader.registry("mpm_core")`：

```gdscript
var core: Dictionary = Engine.get_meta(&"mpm_core") as Dictionary
```

| 鍵名 | 型別 | 說明 |
| --- | --- | --- |
| `version` | `String` | `"0.2.0"`（始終與 `src/mod.json` 的 `version` 一致）。 |
| `hub_version` | `int` | `3`（Minigame Hub v3）。 |
| `node` | `Node` | 正在運作的 `mpm-core` `Node`。 |
| `event_bus` | `RefCounted` | 跨模組發佈／訂閱事件匯流排。 |
| `locale` | `RefCounted` | 三語區域偵測與文案選擇器。 |
| `lobby_ui` | `RefCounted` | 大廳 UI 協調器 v2。 |
| `minigame_sdk` | `RefCounted` | 小遊戲註冊、准入門檻與播放清單側車持久化服務。 |
| `hook_chain` | `RefCounted` | 依優先權排序的方法級 Hook 鏈。 |
| `register_minigame` | `Callable` | `minigame_sdk.register_minigame(spec, loader)` 快捷回呼。 |
| `unregister_minigame` | `Callable` | `minigame_sdk.unregister_minigame(mod_id, loader)` 快捷回呼。 |
| `evaluate_minigame_eligibility` | `Callable` | `minigame_sdk.evaluate_minigame_eligibility(spec, ctx)` 快捷回呼。 |
| `format_admission_tag` | `Callable` | `minigame_sdk.format_admission_tag(result, spec)` 快捷回呼。 |
| `fx_pool_script` | `GDScript` | 已編譯的 `fx_pool.gd` 腳本（`res://mods_mpm_core/fx_pool.gd`）。 |
| `create_fx_pool` | `Callable` | 回傳新 `MpmFxPool` 實例的工廠方法。 |
| `team_support_script` | `GDScript` | 已編譯的 `team_support.gd` 腳本（`res://mods_mpm_core/team_support.gd`）。 |
| `create_team_support` | `Callable` | 回傳新 `TeamSupport` 實例的工廠方法（`v0.2.0` 新增）。 |

### 2.1 `event_bus`

- `on(topic: String, cb: Callable) -> void` — 持久訂閱（依 callable 去重）。
- `once(topic: String, cb: Callable) -> void` — 僅觸發一次並自動退訂。
- `off(topic: String, cb: Callable) -> void` — 取消訂閱指定回呼。
- `emit_event(topic: String, payload: Dictionary = {}) -> void` — 派發 `payload`；自動剔除已釋放／失效回呼。
- `clear() -> void` — 清空全部監聽器（`mpm-core` 卸載時呼叫）。

`mpm-core` 內建事件主題：
- `"mpm_core.minigame_registered"` — `{ "mod_id": String, "slot_id": int }`
- `"mpm_core.minigame_unregistered"` — `{ "mod_id": String }`
- `"team_party.state_changed"` — 由 `team-party` 於大廳隊伍狀態變更時廣播（Hub v3 播放清單即時訂閱）。

### 2.2 `locale`

- `is_tw_locale(loc: String = "") -> bool` — 偵測繁體中文環境（`zh_TW`、`zh_HK`、`zh_Hant`、`zht`、`mo`）。
- `is_cn_locale(loc: String = "") -> bool` — 偵測簡體中文環境（`zh_CN`、`zh`、`zhs`）。
- `pick(en: String, cn: String, tw: String) -> String` — 依目前 `TranslationServer` 區域選擇對應文案。

### 2.3 `lobby_ui`（Lobby UI Coordinator v2）

- `is_active() -> bool` — 目前是否已附著至場景樹中的活躍 `LobbyScene`。
- `attach_lobby(lobby: Node) -> void` — 綁定大廳節點（`mpm-core` 於 `on_lobby` 時自動呼叫，並連接一次性 `tree_exiting` -> `detach_lobby`）。
- `detach_lobby() -> void` — 清空追蹤面板列表並移除 `Engine` Meta `&"mpm_lobby_ui_coordinator_v2"`。
- `register_panel(ctrl: Control) -> void` — 註冊大廳懸浮面板，由 `mpm-core` 在不改動原版按鈕的前提下自動錯開重疊面板；存在已註冊面板且活躍時自動寫入 `Engine` Meta `&"mpm_lobby_ui_coordinator_v2" = true`，使 `mpm_bootstrap.gd` 舊版排布邏輯主動讓步。
- `step(delta: float) -> void` — 驅動內部 0.1 秒排布節拍並觸發 `layout()`。
- `layout() -> void` — 立即重新計算所有可見註冊面板的防重疊偏移量。

### 2.4 `minigame_sdk` 與 Minigame Hub v3

#### 註冊與槽位分配
- `allocate_slot(mod_id: String, preferred_slot: int = -1, loader = null) -> int` — 當 `preferred_slot > 0` 時直接回傳；否則基於 `mod_id` 以確定性 FNV-1a 雜湊分配並快取高位動態槽位（`>= 1000`），避免跨模組槽位衝突。
- `register_minigame(spec: Dictionary, loader = null) -> Dictionary` — 註冊或更新小遊戲條目，廣播 `"mpm_core.minigame_registered"`，回傳 `{ "ok": true, "slot_id": int, "entry": Dictionary }`（缺少 `mod_id` 時回傳 `{ "ok": false, "error": "missing_mod_id" }`）。
  - 支援的 `spec` 欄位：`mod_id`、`slot_id`（省略則分配動態高位槽位 `>= 1000`）、`packed_scene`、`scene_path`、`icon_texture`、`default_rounds`（預設 `1`）、`display_name`（`String` 或 `Callable`）、`brief_content`（`String` 或 `Callable`）、`controls_data`（`Array` 或 `Callable`）以及 `admission`（`Dictionary`）。
  - **`controls_data` 條目結構**（每項可為 `IntermissionControlInputLabelData` 或 `Dictionary`）：
    - `control_text: String` — 鍵鼠操作說明文字。
    - `controller_text: String` — 控制器操作說明文字。
    - `keyboard_icons: Array` — `InputIconMapping.InputAction` 列舉名（`String`）或列舉整數值（`int`）陣列。
    - `controller_icons: Array` — `InputIconMapping.InputAction` 列舉名（`String`）或列舉整數值（`int`）陣列。
- `unregister_minigame(mod_id: String, loader = null) -> bool` — 註銷該模組佔用的槽位並廣播 `"mpm_core.minigame_unregistered"`。
- `list_minigames(loader = null) -> Array` — 依 `slot_id` 升冪回傳全部已註冊小遊戲條目陣列。

#### 准入門檻與資格判定
- `normalize_admission(spec: Dictionary) -> Dictionary` — 正規化 `spec.get("admission", {})` 並填入預設值：
  - `mode_support: String` — `"both"`（預設）、`"team_only"` 或 `"ffa_only"`。
  - `auto_temp_teams: bool`（預設 `false`）— 開啟組隊模式但有效隊伍數不足 `min_teams` 或單隊人數不足 `min_players_per_team` 時，允許自動臨時分隊。
  - `auto_ffa_fallback: bool`（預設 `false`）— 在宣告了顯式隊數／每隊人數下限的 `"both"` 模式小遊戲上，允許在隊伍條件不滿足時回退至 FFA 而不阻斷准入。
  - `min_teams: int`（`2`）、`max_teams: int`（`4`）、`min_total_players: int`（`0`）、`min_players_per_team: int`（`1`）、`allow_local_couch: bool`（`true`）。
  - `custom_check: Callable` — 可選自訂判定函式 `custom_check(spec, ctx)`，回傳 `bool` 或 `{ "eligible": bool, "hard_blocked"?: bool, "soft_warning"?: bool, "reason_key"?: String }`。
- `build_admission_context(overrides: Dictionary = {}) -> Dictionary` — 讀取即時 `GameManager`、`PlayerManager`、`NetworkManager`、`lobby-bots` 與 `&"mpm_team_party"` 狀態（支援傳入 `overrides` 覆蓋），回傳 `{ "is_local": bool, "team_enabled": bool, "team_count": int, "teams": Dictionary, "total_players": int }`。
- `evaluate_minigame_eligibility(spec: Dictionary, context: Dictionary = {}) -> Dictionary` — 回傳結構化判定結果：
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
  `reason_key` 列舉值：`""`（通過）、`"local_unsupported"`、`"needs_team_mode"`、`"ffa_only"`、`"team_count_out_of_range"`、`"needs_more_players"`、`"needs_more_teams"`、`"needs_more_per_team"`、`"custom_blocked"`。
- `format_admission_tag(result: Dictionary, spec: Dictionary = {}) -> String` — 產生本地化大廳狀態標籤（如 `[需組隊]`、`[僅混戰]`、`[限 2 隊]`、`[2-4 隊]`、`[需 N+ 人]`、`[需 N+ 隊]`、`[每隊需≥N人]`、`[僅連線]`、`[未滿足條件]` 或 `[自動分隊]`）。

#### 自訂播放清單側車持久化
Hub v3 透過原版存檔旁的防損毀側車檔案（`mpm_custom_playlist.json`）依 `mod_id` 持久化動態高位槽位（`>= 1000`），重啟後可準確映射回目前槽位：
- `commit_custom_playlist_save(new_playlist: Array, custom_map: Dictionary, vanilla_save_path: String) -> bool` — 帶提交日誌的原子化雙寫，同步保存原版清單與側車檔案，中斷時可完整回復。
- `save_custom_playlist_sidecar(session_playlist: Array, custom_map: Dictionary, vanilla_save_path: String) -> bool` — 原子寫入 `mpm_custom_playlist.json`（若清單中不含動態槽位則自動清理側車）。
- `recover_interrupted_playlist_commit(vanilla_save_path: String) -> Dictionary` — 恢復未完成的提交日誌，回傳 `{ "found": bool, "recovered": bool }`。
- `restore_custom_playlist_sidecar_state(custom_map: Dictionary, vanilla_save_path: String, vanilla_valid_ids: Array = []) -> Dictionary` — 將持久化的 `mod_id` 映射回目前動態槽位 ID，回傳 `{ "matched": bool, "entries": Array }`（每項為 `{ "gid": int, "r": int }`）。
- `restore_custom_playlist_sidecar(custom_map: Dictionary, vanilla_save_path: String, vanilla_valid_ids: Array = []) -> Array` — 便捷包裝，直接回傳 `entries` 陣列。

### 2.5 `create_fx_pool()`（`MpmFxPool`）

- `register_pool(kind: String, parent: Node, factory: Callable, capacity: int) -> int` — 於 `parent` 下預建 `capacity` 個隱藏節點並回傳實際建立數量。
- `warmup(kind: String = "") -> int` — 對指定分類（或全部分類）池節點做一次顯隱切換預熱著色器／粒子管線，回傳預熱數量。
- `acquire(kind: String, duration: float = 0.0, on_release: Callable = Callable()) -> Node` — 取出可用節點並顯示；`duration > 0.0` 時啟用定時自動回收。
- `release(kind: String, node: Node) -> void` — 隱藏 `node`，若 `on_release` 有效則呼叫 `on_release(node)`，並歸還至物件池。
- `tick(delta: float) -> void` — 於 `_process(delta)` 中呼叫，推進計時並自動回收已到期的定時特效節點。
- `available_count(kind: String) -> int`、`active_count(kind: String) -> int`、`clear() -> void`。

### 2.6 `hook_chain`

- `add_hook(target: String, callback: Callable, priority: int = 0) -> String` — 註冊 Hook 並回傳 `hook_id`；`priority` 越小越先執行；`callback(ctx, args)` 可呼叫 `ctx.next(override_args)` 繼續鏈路，或直接回傳值短路。
- `remove_hook(target: String, hook_id: String) -> bool` — 依 `hook_id` 移除 Hook。
- `hook_count(target: String) -> int` — 清理失效回呼並回傳 `target` 目前活躍 Hook 數量。
- `invoke(target: String, base_fn: Callable, args: Array = [])` — 依優先權依序執行 Hook 鏈，最終回落至 `base_fn.callv(args)`。
- `clear_target(target: String) -> void` — 清空指定 `target` 下的全部 Hook。
- `clear() -> void` — 清空所有目標下的全部 Hook。

### 2.7 `create_team_support()`（`team_support.gd`，`v0.2.0` 新增）

透過 `mpm-core` 取得實例（於無 `mpm-core` 的獨立 `--self-test` 下優雅回傳 `null` 並降級為 FFA）：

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

#### 公開屬性與輸入資料結構
- `active: bool` — 當 `resolve_roster_teams()` / `begin_match()` 解析出 `>= 2` 支有效隊伍時為 `true`，個人混戰（FFA）時為 `false`。
- `roster_teams: Dictionary` — `network_id: int -> team_id: int` 映射（隊伍編號 `1..4`，未分隊為 `0`）。
- **`roster: Array` 結構**：字典陣列 `{ "network_id": int, "team_id"?: int, "_auto_temp_team"?: bool, ... }`。
- **`players_dict: Dictionary` 結構**（供 `group_radial_spawns` / `count_alive_teams_dict` 使用）：`network_id: int -> { "pos": Vector3, "render_pos"?: Vector3, "node"?: Node3D, "alive"?: bool, ... }`。
- **`players_arr: Array` 結構**（供 `group_lane_spawns` / `count_alive_teams_array` 使用）：字典陣列 `{ "id": int, "network_id": int, "z": float, "node"?: Node3D, "alive"?: bool, ... }`。

#### 公開方法
- `tp_node()` — 從 `Engine.get_meta(&"mpm_team_party")` 取得啟用中的 `team-party` `Node`，未啟用／未安裝時回傳 `null`。
- `tp_font() -> Font` — 取得 `team-party` 提供的 CJK 徽章字體，缺失時回傳 `null`。
- `is_tw_locale() -> bool`、`is_cn_locale() -> bool` — 用於隊伍前綴標籤與勝出橫幅的區域判斷。
- `resolve_roster_teams(roster: Array) -> void` — 解析所有玩家的隊伍歸屬並更新 `roster_teams` 與 `active`。
- `begin_match(stage: Node, roster: Array) -> void` — 呼叫 `resolve_roster_teams(roster)`，寫入舞台與父節點的組隊 Meta（`mpm_native_team_stage`、`mpm_roster_teams`、`mpm_temp_teams_active`、`mpm_custom_team_game`、`mpm_team_scores_applied`），並通知 `team-party.register_native_team_stage(stage)`。
- `annotate_roster(roster: Array) -> Array` — 回傳淺複製陣列，為每個條目回填解析後的 `"team_id"`。
- `is_active() -> bool`、`player_team(net_id: int) -> int`、`are_teammates(id_a: int, id_b: int) -> bool`。
- `team_color(tid: int) -> Color`、`team_tag(tid: int) -> String`、`team_win_banner(tid: int) -> String`、`strip_prefix(text: String) -> String`。
- `attach_foot_ring(pnode: Node3D, tid: int, inner_r: float = 0.48, outer_r: float = 0.58) -> void` — 在角色腳下掛載／更新隊色圓環 `MpmTeamRing`。
- `apply_nameplate(label_node: Label3D, base_nick: String, tid: int, truncate_len: int = 0) -> String` — 為名牌附加本地化隊伍前綴、隊色與 CJK 字體，回傳完整格式化暱稱。
- `group_radial_spawns(players_dict: Dictionary, roster: Array, pos_history: Dictionary = {}) -> void` — 依隊伍將環形出生點相鄰分組並同步更新節點位置與位置歷史。
- `group_lane_spawns(players_arr: Array) -> void` — 依隊伍排序 `players_arr` 並重分配 Z 軸跑道座標。
- `count_alive_teams_dict(players_dict: Dictionary) -> Dictionary` — 回傳 `{ "alive_ids": Array, "alive_teams": Dictionary }`。
- `count_alive_teams_array(players_arr: Array) -> Dictionary` — 回傳 `{ "alive_count": int, "alive_ids": Array, "alive_teams": Dictionary }`。
- `sync_scores(raw_scores: Dictionary, alive_ids: Array) -> Dictionary` — 計算 Fall Guys Squads 式小隊同步得分（同隊最高分 + 全員存活 `+1` 獎勵）。
- `notify_round_win(scores: Dictionary, stage_node: Node) -> void` — 將本輪勝出結果通知 `team-party.record_team_win(...)`（臨時分隊回合略過）。
- `mark_scores_applied(stage_node: Node) -> void` — 將 `stage_node.get_parent()` 的 `&"mpm_team_scores_applied"` 設為 `true`。

---

## 3. 中繼資料（Meta）契約

### 3.1 全域共享 `Engine` Meta 鍵（`Engine.get_meta(...)`）

| 鍵名 | 維護方 | 含義 |
| --- | --- | --- |
| `&"mpm_core"` | `mpm-core` | 核心執行期服務字典（同步鏡像至 `loader.registry("mpm_core")`）。 |
| `&"mpm_lobby_ui_coordinator_v2"` | `mpm-core` | 大廳 UI 協調器 v2 管理已註冊面板期間為 `true`，通知 `mpm_bootstrap.gd` 略過舊版防重疊排布。 |
| `&"mpm_team_party"` | `team-party` | 全域隊伍註冊表（`{ enabled, team_count, team_format, teams, node }`）。 |
| `"_mpm_custom_minigames"` | Hub / `mpm-core` | `slot_id -> 小遊戲描述字典` 映射表。 |
| `"_mpm_custom_minigames_hub"` | Hub / `mpm-core` | `{ version, installed_paths, cached_overrides, node_hook_installed, dynamic_slots }`。 |

### 3.2 節點（Node）Meta 鍵（`node.get_meta(...)` / `node.set_meta(...)`）

| 鍵名 | 掛載目標節點 | 寫入方 | 含義 |
| --- | --- | --- | --- |
| `&"mpm_local_player"` | 本機真人 3D 角色節點 | 小遊戲舞台 | 節點 Meta（`true`）及同名節點群組 `"mpm_local_player"`，供 `player-spotlight` 自動接管。 |
| `&"mpm_native_team_stage"` | 小遊戲舞台節點 | `team_support.begin_match(...)` | `true`，告知 `team-party` 渲染 Squad HUD 且不注入舊版原始碼包裝。 |
| `&"mpm_roster_teams"` | 小遊戲舞台節點 | `team_support.begin_match(...)` | 目前回合的 `network_id -> team_id` 字典快照。 |
| `&"mpm_temp_teams_active"` | 小遊戲舞台節點 | `team_support.begin_match(...)` | `bool`，目前回合是否啟用臨時自動分隊。 |
| `&"mpm_custom_team_game"` | 小遊戲舞台父節點 | `team_support.begin_match(...)` | `bool`（`active`），原生組隊啟用期間抑制 `team-party` 對原版關卡的提前勝出輪詢。 |
| `&"mpm_team_scores_applied"` | 小遊戲舞台父節點 | `team_support.begin_match` / `mark_scores_applied` | 同步小隊計分完成後設為 `true`，防止重複同步。 |

---

## 4. Godot 4.5.2 穩定性與靜態檢查紅線

由 `tools/lint.mjs` 自動強制檢查：

1. **禁止對 Variant 回傳值使用 `:=`（`no-variant-infer-assign`）**：禁止寫 `var x := obj.call(...)` 或 `var y := dict.get(...)`；須明確標註型別（如 `var x: int = int(obj.call(...))` 或 `var d := Engine.get_meta(&"mpm_core") as Dictionary`）。
2. **非覆寫腳本禁止 `preload("res://...gd")`（`no-mod-preload`）**：子腳本須先透過 `loader.register_script(...)` 註冊，再以 `ResourceLoader.load(...)` 載入。
3. **熱路徑禁止 `get_property_list()`（`no-hot-path-property-list`）**：禁止在 `_process`、`_physics_process` 或 `_node_added` 中呼叫 `get_property_list()`。
4. **標記本機角色（`minigame-local-player-meta`）**：凡呼叫 `register_minigame(...)` 的小遊戲，必須為本機真人角色掛載 `mpm_local_player` 群組／Meta。
5. **版本號一致（`core-version-parity`）**：`main.gd` 中的 `const CORE_VERSION` 必須與 `mod.json` 的 `version` 完全一致。
