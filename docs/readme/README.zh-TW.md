<div align="center">

# MPM Core

### 面向《Machine Party》的 MIT 開源共享運行庫與一站式模組開發 SDK。

零 npm 相依，專為 [Machine Party](https://store.steampowered.com/app/4108000/Machine_Party/)（Godot `4.5.2`）提供小遊戲與大廳模組的開發、無頭測試、靜態檢查與確定性打包工具鏈。

<p align="center">
  <a href="https://github.com/JamesGZM/mpm-core/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/JamesGZM/mpm-core/ci.yml?branch=main&amp;style=flat-square&amp;label=CI" height="24" alt="CI 狀態"></a>
  <a href="https://github.com/JamesGZM/mpm-core/releases/latest"><img src="https://img.shields.io/github/v/release/JamesGZM/mpm-core?style=flat-square&amp;label=release&amp;color=C99A49" height="24" alt="最新版本"></a>
  <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-3B82F6?style=flat-square" height="24" alt="授權條款：MIT"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Godot-4.5.2-478CBF?style=flat-square" height="24" alt="Godot: 4.5.2">
  <img src="https://img.shields.io/badge/Steam-Machine%20Party%20v2.1.2-7A2431?style=flat-square" height="24" alt="Steam: Machine Party v2.1.2">
</p>

**[玩家安裝](#玩家安裝)** · **[模組開發者](#模組開發者)** · [文件索引](../README.md) · [更新紀錄](../../CHANGELOG.md)

[English](../../README.md) · [简体中文](README.zh-CN.md) · **繁體中文**

</div>

---

## 玩家安裝

`mpm-core` 是現代《Machine Party》小遊戲與大廳工具模組所相依的公共運行庫，本身不單獨新增獨立玩法。

- **推薦方式（自動安裝）**：使用 [Machine Party 模組管理器](https://github.com/JamesGZM/machine-party-mod-manager) 安裝任何相依於 `mpm-core` 的模組時，管理器會自動下載、校驗並持續更新 `mpm-core`。
- **手動安裝**：前往 [GitHub Releases](https://github.com/JamesGZM/mpm-core/releases/latest) 下載 `mpm-core-0.2.0.zip`（可對照 `SHA256SUMS.txt` 校驗雜湊），解壓至遊戲目錄下的 `<遊戲目錄>/mods/mpm-core/`（確保 `<遊戲目錄>/mods/mpm-core/mod.json` 位於 `Machine Party.exe` / `Machine Party.pck` 同層的 `mods/` 內）。

## 模組開發者

需要 **Node.js `>= 22`**（零第三方 npm 相依）與 **Godot `4.5.2`**（供無頭 GDScript 測試使用）。若 `godot` 不在 `PATH` 中，請先設定 `GODOT_BIN=/path/to/Godot`。

```bash
# 1. 複製 SDK 儲存庫並驗證本機環境
git clone https://github.com/JamesGZM/mpm-core.git && cd mpm-core
npm run verify

# 2. 在本儲存庫外部建立小遊戲或大廳工具起步模組
npm run new-mod -- laser-tag --template minigame --out ../my-mods/laser-tag --author "Your Name"
npm run new-mod -- room-timer --template tool --out ../my-mods/room-timer --author "Your Name"

# 3. 執行腳手架產生的無頭 Godot 冒煙測試（使用絕對 --script 路徑）
(cd ../my-mods/laser-tag && "${GODOT_BIN:-godot}" --headless --path "$OLDPWD/src" --script "$(pwd)/smoke_test.gd")

# 4. 靜態檢查並打包為確定性 ZIP
node tools/lint.mjs ../my-mods/laser-tag
node tools/pack.mjs --dir ../my-mods/laser-tag --out ../my-mods/dist
```

詳細步驟見[快速開始](../zh-TW/getting-started.md)與完整 [SDK 參考手冊](../zh-TW/sdk-reference.md)。

## 架構層次

```mermaid
flowchart LR
  manager["桌面端管理器\n(machine-party-mod-manager)"] --> loader["內建引導載入器 v7\n(API v2)"]
  loader --> core["mpm-core v0.2.0\n(priority -100, MIT)"]
  core --> mods["玩法與工具模組\n(小遊戲 / 大廳工具)"]
```

## 儲存庫目錄結構

| 目錄 | 職責說明 |
| --- | --- |
| `src/` | 執行期模組載荷（`mpm-core v0.2.0`，`priority: -100`）：Minigame Hub v3、Lobby UI Coordinator v2、`event_bus`、`locale`、`minigame_sdk`、`fx_pool`、`hook_chain` 與 `team_support`。 |
| `harness/` | 可複用 Godot 無頭測試沙盒（支援 Loader API v2 / Loader v7 的 `mock_loader.gd` 與 `mock_game_env.gd`）。 |
| `templates/` | 開箱即用的 `minigame` 與 `tool` 起步範本（含可直接執行的 `smoke_test.gd`）。 |
| `tools/` | 零相依 Node 22 命令列工具：`lint.mjs`、`pack.mjs` 與 `new-mod.mjs`。 |
| `tests/` | 自包含 Node + Godot `4.5.2` 無頭測試套件（涵蓋運行庫、範本、Linter、打包器與文件契約）。 |
| `docs/` | 三語開發者文件（`en`、`zh-CN`、`zh-TW`）與多語言首頁。 |

## 核心執行期能力（`v0.2.0`）

`mpm-core` 於啟動階段以 `priority: -100` 優先載入，將公開 API 字典發佈至 `Engine.get_meta(&"mpm_core")` 與 `loader.registry("mpm_core")`，並在 `res://mods_mpm_core/` 下註冊輔助腳本：

| 模組 / 工廠 | 用途 |
| --- | --- |
| `minigame_sdk` / `register_minigame(spec, loader)` | Hub v3 動態高位槽位分配（`>= 1000`）、玩法與隊伍准入門檻判定、CRT 轉盤／簡報接入及防損毀自訂播放清單持久化。 |
| `create_team_support()` / `team_support_script` | 原生對接 [Team Party](https://github.com/JamesGZM/machine-party-mod-manager/tree/main/mods/team-party)（`res://mods_mpm_core/team_support.gd`），未開啟組隊時自動無痕降級為 FFA。 |
| `create_fx_pool()` / `fx_pool_script` | 可複用常駐節點物件池（`MpmFxPool`），支援預熱與定時自動回收。 |
| `lobby_ui`（Coordinator v2） | 在不修改原版大廳按鈕的前提下自動錯開重疊的模組懸浮面板。 |
| `event_bus` | 輕量跨模組發佈／訂閱事件匯流排，自動清理失效回呼。 |
| `locale` | 三語區域偵測（`is_tw_locale`、`is_cn_locale`）與文案選擇器（`pick`）。 |
| `hook_chain` | 依優先權排序的方法級 Hook 鏈（`add_hook`、`invoke`、`ctx.next`）。 |

## 文件與專案連結

- **文件總索引**：[docs/README.md](../README.md)
- **繁體中文指南**：[快速開始](../zh-TW/getting-started.md) · [SDK 參考手冊](../zh-TW/sdk-reference.md) · [版本與相容性規範](../zh-TW/versioning.md) · [測試與發佈指南](../zh-TW/publishing.md)
- **專案治理**：[AGENTS.md](../../AGENTS.md) · [CHANGELOG.md](../../CHANGELOG.md) · [CONTRIBUTING.md](../../CONTRIBUTING.md) · [SECURITY.md](../../SECURITY.md) · [LICENSE](../../LICENSE)
- **配套管理器**：[JamesGZM/machine-party-mod-manager](https://github.com/JamesGZM/machine-party-mod-manager)

## 授權與聲明

本專案基於 [MIT 授權條款](../../LICENSE) 開源發佈。

*MPM Core 為獨立社群開源專案，與《Machine Party》的開發者或發行商無任何官方隸屬、背書或贊助關係。*
