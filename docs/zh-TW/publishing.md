# 測試與發佈指南

[English](../en/publishing.md) · [简体中文](../zh-CN/publishing.md) · **繁體中文**

本指南介紹如何在 Steam 版 **Machine Party** 中本機實機測試你的模組，並將其提交收錄至 [`JamesGZM/machine-party-mod-manager`](https://github.com/JamesGZM/machine-party-mod-manager) 的官方目錄。

## 1. 本機靜態檢查與無頭驗證

進入遊戲實測前，先對模組目錄執行無頭冒煙測試、SDK 靜態檢查與確定性打包：

```bash
# 在你的模組目錄執行無頭冒煙測試（--script 傳絕對路徑）
cd /path/to/my-mod
"${GODOT_BIN:-godot}" --headless --path /path/to/mpm-core/src --script "$(pwd)/smoke_test.gd"

# 在 mpm-core 根目錄執行靜態檢查與確定性打包
cd /path/to/mpm-core
node tools/lint.mjs /path/to/my-mod
node tools/pack.mjs --dir /path/to/my-mod --out /path/to/my-mod-dist
```

請確認：
- Linter 零報錯（`valid-mod-manifest`、`valid-version-constraints`、`no-variant-infer-assign`、`no-hot-path-property-list`、`no-mod-preload`、`minigame-local-player-meta`）。
- 無頭 Godot 冒煙測試搭配 `harness/mock_loader.gd` 與 `mpm-core` 正常通過，無 `SCRIPT ERROR` 或 `Parse Error`。
- 連續執行兩次 `pack.mjs` 得到的 `size` 與 `sha256` 完全一致（測試腳本 `*_test.gd`、`self_test.gd` 與 `tests/` 目錄會自動排除）。

## 2. 在 Steam《Machine Party》（`v2.1.2`）中手動測試

1. 確認你的 **Machine Party** 副本已安裝內建 MPM 載入器（或外部 `MachinePartyModLoader.exe`）。
2. 開啟遊戲目錄下的 `mods/` 資料夾（位於 `Machine Party.exe` / `Machine Party.pck` 同層）。
3. 若你的模組宣告了 `"requires": ["mpm-core"]`，確認 `mods/mpm-core/`（`v0.2.0` 及以上）已就位。
4. 將打包出的 ZIP 解壓至 `mods/<your-mod-id>/`，確保 `mods/<your-mod-id>/mod.json` 存在。
5. 透過 Steam 啟動 **Machine Party**，檢查 `%APPDATA%\Godot\app_userdata\Machine Party\modloader.log` 與 `logs\godot.log`，確認：
   - 出現 `[modloader] loaded <your-mod-id> v<version>` 且無任何解析／編譯錯誤。
   - 大廳面板、小遊戲播放清單註冊、多人連線同步與退出清理均表現正常。

## 3. 提交收錄至 `JamesGZM/machine-party-mod-manager`

若希望玩家在 **Machine Party 模組管理器** 中一鍵探索並安裝你的模組：

1. **在自己的模組儲存庫發佈 GitHub Release**，包含：
   - 由 `tools/pack.mjs` 產生的確定性 ZIP（`<mod-id>-<version>.zip`）。
   - 儲存庫根目錄的 `LICENSE` 檔案（作者可自由選擇授權條款）以及可選的 `1280×720` 封面圖。
2. **Fork [`JamesGZM/machine-party-mod-manager`](https://github.com/JamesGZM/machine-party-mod-manager)** 並在 `catalog/mods.json` 中補充條目（或在 PR 中說明）：
   - `id`：與 `mod.json` 的 `id` 一致（`^[a-z0-9-]+$`）。
   - `repo`：`"<owner>/<repo>"`。
   - `version`：`"v<mod.json.version>"`。
   - `minLoaderApi`：`2`（或所需更高版本）。
   - `minAppVersion`：可選，若條目依賴新版管理器能力則填寫最低管理器版本（如 `"0.2.9"`）。
   - `requires`：例如 `[{ "id": "mpm-core", "minVersion": "v0.2.0" }]`。
   - `package`：`tools/pack.mjs` 輸出的精確 `filename`、`size`、`sha256`，以及 `mirrorApproved`（若同意 Cloudflare R2 鏡像加速則填 `true`）。
     - **關於 `assetId`**：第三方 GitHub Release 可填寫該 ZIP 對應的 GitHub Release 資產數字 ID；外部貢獻者亦可在提交 PR 時**省略 `assetId` 或於 PR 說明中留待目錄維護者填寫**，由維護者在入庫 R2 時統一分配並校驗。
   - `adapter`：`kind: "loader-files"`、`autoLoader: true`，且 `requiredFiles` 與 `tools/pack.mjs` 輸出的 `files` 清單完全一致。
   - 補全 `en`、`zh-CN`、`zh-TW` 三語 `name`、`summary`、`detail`、可選 `releaseNotes` 與搜尋 `aliases`。
3. **在 Fork 中執行檢查**（`npm run check:architecture && npm test`）並提交 Pull Request，說明：
   - 模組功能與實測遊戲版本（`v2.1.2`）。
   - Steam Windows 實機驗證紀錄與 `modloader.log` 關鍵日誌。
   - 連線遊玩時是否要求房間內所有玩家共同安裝該模組。
