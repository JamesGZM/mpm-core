# 版本與相容性規範

[English](../en/versioning.md) · [简体中文](../zh-CN/versioning.md) · **繁體中文**

本文件定義 `mpm-core` 的語意化版本策略（SemVer），以及模組如何在**執行期載入器**與**管理器目錄**兩層宣告版本相容約束。

## 1. 語意化版本穩定性策略

- **`1.0` 之前（`0.x.y`）**：
  - 修訂版（`0.2.0 -> 0.2.1`）：僅包含錯誤修正與內部加固，維持現有公開介面向後相容。
  - 次版本（`0.2.0 -> 0.3.0`）：可新增能力（例如 `0.2.0` 內建 `team_support`）或演進實驗性介面。若存在不相容變更，將於發佈說明中明確標註，並提高相依模組的 `minVersion`。
- **`1.0.0` 及以上**：
  - 同一主版本內（`1.x.y`）保證向後相容；破壞性變更必須升級主版本號（`2.0.0`），舊模組可透過 `maxVersion` 鎖定上限。
- **`CORE_VERSION` 一致性**：
  - `tools/lint.mjs` 與 `tools/pack.mjs` 強制檢查 `src/main.gd` 中的 `const CORE_VERSION` 與 `src/mod.json` 的 `version` 完全一致。

## 2. 雙層相容性約束體系

### 第一層：執行期 `mod.json`（由 `mpm_bootstrap.gd` v7 強制執行）

在 `mod.json` 中宣告執行期約束後，即使玩家手動複製檔案或版本不符，載入器也會以單一模組為單位安全跳過並紀錄於 `user://modloader.log`，不會造成遊戲啟動崩潰：

```json
{
  "id": "my-minigame",
  "name": "My Minigame",
  "version": "0.1.0",
  "entry": "main.gd",
  "priority": 0,
  "minLoaderApi": 2,
  "gameVersions": ["v2.1.2"],
  "requires": ["mpm-core"],
  "requireVersions": {
    "mpm-core": {
      "minVersion": "0.2.0"
    }
  }
}
```

- **`version`**：不帶前導 `v` 的數字語意版本號（例如 `"0.2.0"`）。
- **`minLoaderApi`**：所需最低 MPML Loader API 整數版本（目前為 `2`）。若執行環境低於該值，將跳過該模組且不影響其他正常模組。
- **`requires` 與 `requireVersions`**：
  - 維持 `"requires"` 為純字串 ID 陣列（`["mpm-core"]`），以相容外部 `MachinePartyModLoader.exe`。
  - 在同層 `"requireVersions"` 映射中宣告可選的 `minVersion` 與 `maxVersion` 範圍。
  - 內建 `mpm_bootstrap.gd` v7 同時支援 `"requireVersions"` 以及 `"requires"` 中的物件寫法（`{ "id": "mpm-core", "minVersion": "0.2.0", "maxVersion": "0.9.9" }`）。
- **`gameVersions`**：已驗證的目標遊戲版本清單（例如 `["v2.1.2"]`，與 Godot `4.5.2` 一一對應）。

### 第二層：桌面管理器目錄（`catalog/mods.json`）

在 [`JamesGZM/machine-party-mod-manager`](https://github.com/JamesGZM/machine-party-mod-manager) 目錄中還可宣告以下可選欄位：

- **`minAppVersion`**（例如 `"0.2.9"`）：所需最低桌面管理器版本。舊版管理器仍會顯示該模組卡片，但停用安裝並引導使用者先更新管理器。
- **`minLoaderApi`**（例如 `2`）：下載或寫入磁碟前檢查管理器內建載入器 API 版本。
- **`requires`**（`{ "id", "minVersion"?, "maxVersion"? }` 陣列）：在相依解析鏈上傳遞檢查，若任一前置相依不符合版本或管理器要求，則於下載前安全阻擋。

## 3. 版本比較規則

`mpm_bootstrap.gd`（GDScript）、Rust（`catalog.rs` / `deps.rs`）與前端介面（`versions.js`）採用一致的數值比較規則：
- 自動移除可選前導 `v` / `V`（`"v0.2.0"` 等同於 `"0.2.0"`）。
- 依點號拆分為整數段由左至右比較，並將尾部零正規化（`"1.2"` 等同於 `"1.2.0"`）。
- 應用程式版本比較會正確處理預發佈後綴（例如 `0.2.9-rc1`）。
