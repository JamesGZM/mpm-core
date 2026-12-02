# 版本與相容性規範

[English](../en/versioning.md) · [简体中文](../zh-CN/versioning.md) · **繁體中文**

本文件定義 `mpm-core` 的語意化版本（SemVer）穩定性契約，以及模組如何在**遊戲執行期載入器**與**桌面端模組管理器目錄**兩層宣告相容性約束。

## 1. SemVer 穩定性策略

- **`1.0` 之前（`0.x.y`）**：
  - 補丁版本（`0.2.0 -> 0.2.1`）僅包含缺陷修復與內部加固，確保既有公開 API 完全向後相容。
  - 次版本（`0.2.0 -> 0.3.0`）可新增輔助能力（如 `0.2.0` 新增 `team_support`）或演進實驗性介面；若有破壞性變更，會在發佈說明中明確標註，並在相依模組中同步提高 `minVersion`。
- **`1.0.0+`**：
  - 同一主版本號（`1.x.y`）內保證向後相容；破壞性變更須升級主版本號（`2.0.0`），並在舊相依方宣告 `maxVersion` 上界。
- **三處版本號一致性**：
  - `src/mod.json` 的 `version`、`src/main.gd` 的 `const CORE_VERSION` 以及 `package.json` 的 `version` 由 `tools/lint.mjs`、`tools/pack.mjs` 與 `tests/docs.test.mjs` 強制校驗完全一致。

## 2. 雙層相容性約束

《Machine Party》模組同時受兩層版本約束保護：

### 第 1 層：執行期 `mod.json`（由 `mpm_bootstrap.gd` v7 強制執行）

在 `mod.json` 中宣告執行期約束，確保手動安裝或本機 `mods/` 目錄版本失配時依模組安全略過（並於 `user://modloader.log` 寫明原因），而非局內崩潰：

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

- **`version`**：**嚴格純數字**點分版本號，**不帶**前導 `v`，亦**不可帶**預發行後綴（例如 `"0.2.0"`）。
- **`minLoaderApi`**：正整數，宣告所需的最低 MPML 載入器 API 版本（目前為 `2`；`0`、負數與小數如 `2.5` 皆會被拒絕）。若目前載入器 `API_VERSION` 過低，將略過該模組且不影響其他健康模組。
- **`requires` + `requireVersions`**：
  - 維持 `"requires"` 為純模組 ID 字串陣列（`["mpm-core"]`），確保外部 `MachinePartyModLoader.exe` 正常解析。
  - 在同級 `"requireVersions"` 映射中宣告可選的 `minVersion` 與／或 `maxVersion`（嚴格純數字點分段，可帶可選前導 `v`/`V`）。
  - 內建 `mpm_bootstrap.gd` v7 同時支援 `"requireVersions"` 與物件形式 `"requires"`（`{ "id": "mpm-core", "minVersion": "0.2.0", "maxVersion": "0.9.9" }`）。
- **`gameVersions`**：資訊性陣列，記錄已驗證的《Machine Party》遊戲版本（例如 `["v2.1.2"]`，與 Godot `4.5.2` 一對一綁定）。

### 第 2 層：桌面管理器目錄（`catalog/mods.json`）

向 [`JamesGZM/machine-party-mod-manager`](https://github.com/JamesGZM/machine-party-mod-manager) 提交目錄條目時，還可宣告：

- **`minAppVersion`**（可選，例如 `"0.2.9"` 或 `"0.2.9-rc1"`）：下載／安裝所需的最低桌面管理器版本。舊版管理器會保留卡片展示並提示升級管理器，而非執行必然失敗的安裝。
- **`minLoaderApi`**（可選正整數，例如 `2`）：於觸碰磁碟前校驗管理器內建載入器 API 版本。
- **`requires`**（`{ "id", "minVersion"?, "maxVersion"? }` 陣列）：於相依解析階段傳遞校驗；相依鏈中任一節點不滿足 `minAppVersion`、`minLoaderApi` 或 `[minVersion, maxVersion]` 時，在下載前即明確攔截。

## 3. 版本格式與比較規則

`mpm_bootstrap.gd`（GDScript）、Rust（`catalog.rs` / `deps.rs`）與桌面 UI（`versions.js` / `catalog.js`）採用完全一致的數值比較規則：

- 比較前移除可選前導 `v` 或 `V`（`"v0.2.0"` 等價於 `"0.2.0"`）。
- 依點分隔的非負 ASCII 整數由左至右逐段比較，並對末尾零做正規化（`"1.2"` 等價於 `"1.2.0"`）。
- **關於預發行後綴的關鍵區分**：
  - **`mod.json`（`version`、`requireVersions.*.minVersion`、`requireVersions.*.maxVersion` 以及物件形式 `requires[].minVersion`/`maxVersion`）**：**嚴格僅允許純數字點分段**；帶有預發行後綴（如 `"0.2.0-rc1"` 或 `"1.0.0-beta"`）會被 `mpm_bootstrap.gd` v7 與 `tools/lint.mjs` **直接拒絕**。
  - **`catalog/mods.json` 的 `minAppVersion` 與執行中的桌面管理器 `appVersion`**：**允許**攜帶預發行或建置後綴（如 `"0.2.9-rc1"`、`"0.2.9-1+build"`），比較前會剝離後綴擷取純數字核心（`"0.2.9"`），以確保預覽版管理器行為確定。
