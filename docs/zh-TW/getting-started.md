# 快速開始

[English](../en/getting-started.md) · [简体中文](../zh-CN/getting-started.md) · **繁體中文**

本指南說明如何使用獨立開源的 `mpm-core` SDK 建立、測試、靜態檢查並打包 **Machine Party** 模組。

## 1. 環境需求

- **Node.js `>= 22`**（僅使用內建模組，無需 `npm install`）。
- **Godot `4.5.2`**（與 Steam 版 `Machine Party v2.1.2` 一致）。
  - 若 `godot` 不在 `PATH` 中，請設定環境變數 `GODOT_BIN=/path/to/Godot`。
- **Machine Party（Steam Windows `v2.1.2`）** 用於實機驗證。

## 2. 驗證本機環境

進入 `mpm-core` 儲存庫目錄並執行完整驗證：

```bash
npm run verify
```

此指令會依序執行：
1. `npm run lint` — 對 `src/` 與 `templates/` 執行 GDScript 靜態規則與 `mod.json` 檢查。
2. `npm run pack` — 產出確定性 ZIP 封裝 `dist/mpm-core-0.2.0.zip` 並輸出檔案大小與 SHA-256。
3. `npm test` — 執行 Node 單元測試以及 Godot 4.5.2 無頭執行期與範本冒煙測試。

## 3. 使用鷹架建立新模組

透過 `new-mod` 從內建範本快速產生可執行的模組骨架：

```bash
# 小遊戲模組（使用 register_minigame + create_team_support + create_fx_pool）
npm run new-mod -- laser-tag --template minigame --out ../my-mods/laser-tag --author "Your Name"

# 大廳工具模組（使用 lobby_ui + event_bus + locale）
npm run new-mod -- room-timer --template tool --out ../my-mods/room-timer --author "Your Name"
```

小遊戲模組產生的目錄結構：

| 檔案 | 是否打入 ZIP | 職責 |
| --- | --- | --- |
| `mod.json` | 是 | 模組清單（`id`、`version`、`entry`、`minLoaderApi`、`requires`、`requireVersions`） |
| `main.gd` | 是 | 繼承 `Node` 的入口腳本，實作 `_mod_init(loader)`、`_mod_ready(loader)`、`_exit_tree()` |
| `<snake_id>_game.gd` | 是 | 註冊於 `res://mods_<snake_id>/` 下的小遊戲邏輯腳本 |
| `project.godot` | 否 | 本機 Godot 無頭測試專案樁檔 |
| `README.md` | 否 | 模組說明文件 |

## 4. 使用 `harness/` 進行 Godot 無頭測試

可直接複用 `harness/mock_loader.gd`（模擬 Loader API v2 / Loader v7）與 `harness/mock_game_env.gd`，無需啟動 Steam 即可於本機驗證模組邏輯：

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

	# 在此驗證模組行為，接著清理釋放
	mod_node.free()
	core.free()
	loader.clear()
	quit(0)
```

使用 Godot `4.5.2` 無頭執行該測試腳本：

```bash
"${GODOT_BIN:-godot}" --headless --path /path/to/mpm-core/src --script ./my_mod_test.gd
```

完整可執行範例請參閱 [`tests/templates_smoke_test.gd`](../../tests/templates_smoke_test.gd)。

## 5. 靜態檢查與確定性打包

```bash
node tools/lint.mjs ../my-mods/laser-tag
node tools/pack.mjs --dir ../my-mods/laser-tag --out ./dist
```

`tools/pack.mjs` 會自動排除 `.godot/`、`*.uid`、`project.godot`、`*_scene.tscn`、`*.sh` 與 `*.md`，統一 LF 換行並輸出跨平台一致的 `filename`、`size`、`sha256` 與 `files` 清單。

## 下一步

- 閱讀 [SDK 參考](sdk-reference.md) 查閱 Loader API v2 與 `mpm-core v0.2.0` 完整介面。
- 發佈前先閱讀 [版本與相容性規範](versioning.md)。
- 依照 [測試與發佈指南](publishing.md) 於 Steam 實機測試並提交至官方目錄。
