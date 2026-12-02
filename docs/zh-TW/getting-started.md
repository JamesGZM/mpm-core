# 快速開始

[English](../en/getting-started.md) · [简体中文](../zh-CN/getting-started.md) · **繁體中文**

本指南示範如何使用獨立的 MIT `mpm-core` SDK 建立、無頭測試、靜態檢查並打包一個 **Machine Party** 模組。

## 1. 環境準備

- **Node.js `>= 22`**（僅使用 Node 內建模組，無需執行 `npm install`）。
- **Godot `4.5.2`**（與 Steam 版 `Machine Party v2.1.2` 一致）。
  - 若 `godot` 不在 `PATH` 中，請先設定 `export GODOT_BIN=/path/to/Godot`。
- **Machine Party（Steam Windows `v2.1.2`）**（用於最終遊戲內實機驗證）。

## 2. 複製並驗證本機環境

複製 `mpm-core` 並在儲存庫根目錄執行完整驗證：

```bash
git clone https://github.com/JamesGZM/mpm-core.git
cd mpm-core
npm run verify
```

該命令會依序執行：
1. `npm run lint` — 對 `src/` 與 `templates/` 執行 GDScript 靜態規則與 `mod.json` 校驗。
2. `npm run pack` — 產生確定性 `dist/mpm-core-0.2.0.zip` 並列印精確 `size` 與 `sha256`。
3. `npm test` — 執行 Node 單元測試、文件契約測試以及 Godot `4.5.2` 無頭運行庫與範本冒煙測試。

## 3. 建立新模組（置於 `mpm-core` 儲存庫之外）

保持目前目錄在 `mpm-core` 儲存庫根目錄，使用 `new-mod` 在儲存庫**外部**建立起步專案：

```bash
# 小遊戲模組（register_minigame + create_team_support + create_fx_pool）
npm run new-mod -- laser-tag --template minigame --out ../my-mods/laser-tag --author "Your Name"

# 大廳工具模組（lobby_ui + event_bus + locale）
npm run new-mod -- room-timer --template tool --out ../my-mods/room-timer --author "Your Name"
```

小遊戲模組產生的目錄結構如下：

| 檔案 | 是否打入 ZIP | 用途說明 |
| --- | --- | --- |
| `mod.json` | 是 | 模組清單（`id`、`version`、`entry`、`minLoaderApi`、`requires`、`requireVersions`） |
| `main.gd` | 是 | 入口 `Node`，實作 `_mod_init(loader)`、`_mod_ready(loader)` 與 `_exit_tree()` |
| `<snake_id>_game.gd` | 是 | 小遊戲舞台腳本，註冊於 `res://mods_<snake_id>/` 下 |
| `smoke_test.gd` | 否（`*_test.gd` 自動跳過） | 可直接執行的 Godot `4.5.2` 無頭冒煙測試（基於 `harness/mock_loader.gd`） |
| `project.godot` | 否 | 本機獨立預覽用 Godot 專案佔位檔案 |
| `README.md` | 否 | 開發者與玩家說明文件 |

## 4. 執行 Godot 無頭冒煙測試

兩套起步範本皆內建可直接執行的 `smoke_test.gd`，無需啟動 Steam 即可載入 `mpm-core` 與 `harness/mock_loader.gd` 進行驗證。

進入你的模組目錄，並向 `--script` 傳入**絕對路徑**（Godot 會相對於 `--path` 解析相對腳本路徑，而非相對於目前終端目錄）：

```bash
cd ../my-mods/laser-tag
"${GODOT_BIN:-godot}" --headless --path /path/to/mpm-core/src --script "$(pwd)/smoke_test.gd"
```

請將 `/path/to/mpm-core` 替換為你本機 `mpm-core` 儲存庫的絕對路徑（例如 `"$(cd ../../mpm-core && pwd)"`）。

如需撰寫自訂無頭測試，可直接複用 `harness/mock_loader.gd`（Loader API v2 / Loader v7）與 `harness/mock_game_env.gd`：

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

	# 在此斷言你的模組行為，結束後清理節點
	mod_node.free()
	core.free()
	loader.clear()
	quit(0)
```

完整可執行範例請參考 [`tests/templates_smoke_test.gd`](../../tests/templates_smoke_test.gd)。

## 5. 靜態檢查與確定性打包

切回 `mpm-core` 儲存庫根目錄執行 Linter 與打包：

```bash
cd /path/to/mpm-core
node tools/lint.mjs ../my-mods/laser-tag
node tools/pack.mjs --dir ../my-mods/laser-tag --out ../my-mods/dist
```

`tools/pack.mjs` 會產生跨平台一致的 LF 正規化確定性 ZIP（自動排除隱藏檔案、符號連結、`.godot/`、`*.uid`、`project.godot`、`*_scene.tscn`、`*_test.gd`、`self_test.gd`、`tests/`、`*.sh` 與 `*.md`），並輸出發佈所需的精確 `filename`、`size`、`sha256` 與 `files` 清單。

## 下一步

- 閱讀 [SDK 參考手冊](sdk-reference.md)，了解全部 Loader API v2 與 `mpm-core v0.2.0` 公開契約。
- 發佈前查閱[版本與相容性規範](versioning.md)。
- 依[測試與發佈指南](publishing.md)於 Steam 實機驗證並提交目錄收錄。
