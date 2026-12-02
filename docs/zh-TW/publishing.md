# 測試與發佈模組

[English](../en/publishing.md) · [简体中文](../zh-CN/publishing.md) · **繁體中文**

本指南說明如何在 Steam 版 **Machine Party** 中手動實機測試模組，以及如何提交至 [`JamesGZM/machine-party-mod-manager`](https://github.com/JamesGZM/machine-party-mod-manager) 官方目錄。

## 1. 本機靜態檢查與無頭驗證

進入實機測試前，先對你的模組目錄執行靜態檢查與確定性打包：

```bash
node /path/to/mpm-core/tools/lint.mjs ./my-mod
node /path/to/mpm-core/tools/pack.mjs --dir ./my-mod --out ./dist
```

請確認：
- 靜態檢查 0 錯誤（`valid-mod-manifest`、`valid-version-constraints`、`no-variant-infer-assign`、`no-hot-path-property-list`、`no-mod-preload`、`minigame-local-player-meta`）。
- 你的 Godot 無頭測試能與 `harness/mock_loader.gd` 及 `mpm-core` 正常載入並以 `0` 結束。
- 連續執行兩次 `pack.mjs` 產生完全相同的 `size` 與 `sha256`。

## 2. 在 Steam `Machine Party`（`v2.1.2`）中手動測試

1. 確認目標遊戲副本已安裝內建 MPM 載入器（或外部 `MachinePartyModLoader.exe`）。
2. 開啟遊戲目錄下的 `mods/` 資料夾（與 `Machine Party.exe` / `Machine Party.pck` 同層）。
3. 若你的模組相依於 `mpm-core`，請確認 `mods/mpm-core/` 已安裝 `v0.2.0` 及以上版本。
4. 將打包出的 ZIP 解壓至 `mods/<your-mod-id>/`，確認存在 `mods/<your-mod-id>/mod.json`。
5. 透過 Steam 啟動 **Machine Party**，檢查 `%APPDATA%\Godot\app_userdata\Machine Party\modloader.log` 與 `logs\godot.log`：
   - 確認紀錄中出現 `[modloader] loaded <your-mod-id> v<version>` 且無語法或編譯錯誤。
   - 驗證大廳介面、小遊戲輪換註冊、連線同步與正常離開。

## 3. 提交至 `JamesGZM/machine-party-mod-manager` 官方目錄

若希望玩家在 **Machine Party Mod Manager** 中一鍵探索與安裝你的模組：

1. **在你的模組儲存庫發佈 GitHub Release**，附上：
   - 由 `tools/pack.mjs` 產生的確定性 ZIP 封裝（`<mod-id>-<version>.zip`）。
   - 儲存庫根目錄的 `LICENSE` 檔案（以及可選的 `1280x720` 封面圖）。
2. **Fork [`JamesGZM/machine-party-mod-manager`](https://github.com/JamesGZM/machine-party-mod-manager)**，在 `catalog/mods.json` 中新增或更新項目：
   - `id`：與 `mod.json` 一致（`^[a-z0-9-]+$`）。
   - `repo`：`"<owner>/<repo>"`。
   - `version`：`"v<mod.json.version>"`。
   - `minLoaderApi`：`2`（如需更高版本可相應提高）。
   - `minAppVersion`：可選，若相依較新管理器能力則填寫最低管理器版本。
   - `requires`：例如 `[{ "id": "mpm-core", "minVersion": "v0.2.0" }]`。
   - `package`：填寫 `tools/pack.mjs` 輸出的精確 `filename`、`size`、`sha256`、`assetId` 與 `mirrorApproved`（同意 R2 鏡像分發時設為 `true`）。
   - `adapter`：`kind: "loader-files"`、`autoLoader: true`，以及與 `pack.mjs` 輸出完全一致的 `requiredFiles`。
   - 提供 `en`、`zh-CN`、`zh-TW` 三語 `name`、`summary`、`detail`、可選 `releaseNotes` 與 `aliases`。
3. **執行儲存庫檢查**（`npm run check:architecture && npm test`），接著提交 Pull Request，並在說明中附上：
   - 模組功能簡介與驗證過的遊戲版本（`v2.1.2`）。
   - Windows Steam 實機測試紀錄與 `modloader.log` 摘要。
   - 連線模式是否需要房主與所有玩家同時安裝。
