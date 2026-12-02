# 测试与发布模组

[English](../en/publishing.md) · **简体中文** · [繁體中文](../zh-TW/publishing.md)

本指南说明如何在 Steam 版 **Machine Party** 中手动实机测试模组，以及如何提交至 [`JamesGZM/machine-party-mod-manager`](https://github.com/JamesGZM/machine-party-mod-manager) 官方目录。

## 1. 本地静态检查与无头验证

进入实机测试前，先在你的模组目录上运行静态检查与确定性打包：

```bash
node /path/to/mpm-core/tools/lint.mjs ./my-mod
node /path/to/mpm-core/tools/pack.mjs --dir ./my-mod --out ./dist
```

请确认：
- 静态检查 0 报错（`valid-mod-manifest`、`valid-version-constraints`、`no-variant-infer-assign`、`no-hot-path-property-list`、`no-mod-preload`、`minigame-local-player-meta`）。
- 你的 Godot 无头测试能与 `harness/mock_loader.gd` 和 `mpm-core` 正常加载并退出 `0`。
- 连续运行两次 `pack.mjs` 得到完全相同的 `size` 与 `sha256`。

## 2. 在 Steam `Machine Party`（`v2.1.2`）中手动测试

1. 确保目标游戏副本已安装内置 MPM 加载器（或外部 `MachinePartyModLoader.exe`）。
2. 打开游戏目录下的 `mods/` 文件夹（与 `Machine Party.exe` / `Machine Party.pck` 同级）。
3. 若你的模组依赖 `mpm-core`，请确保 `mods/mpm-core/` 已安装 `v0.2.0` 及以上版本。
4. 将打包出的 ZIP 解压至 `mods/<your-mod-id>/`，确认存在 `mods/<your-mod-id>/mod.json`。
5. 通过 Steam 启动 **Machine Party**，检查 `%APPDATA%\Godot\app_userdata\Machine Party\modloader.log` 与 `logs\godot.log`：
   - 确认日志中出现 `[modloader] loaded <your-mod-id> v<version>` 且无语法或编译错误。
   - 验证大厅界面、小游戏轮换注册、联机同步以及正常退出。

## 3. 提交至 `JamesGZM/machine-party-mod-manager` 官方目录

若希望玩家在 **Machine Party Mod Manager** 中一键发现与安装你的模组：

1. **在你的模组仓库发布 GitHub Release**，附带：
   - 由 `tools/pack.mjs` 生成的确定性 ZIP 包（`<mod-id>-<version>.zip`）。
   - 仓库根目录的 `LICENSE` 文件（以及可选的 `1280x720` 封面图）。
2. **Fork [`JamesGZM/machine-party-mod-manager`](https://github.com/JamesGZM/machine-party-mod-manager)**，在 `catalog/mods.json` 中新增或更新条目：
   - `id`：与 `mod.json` 一致（`^[a-z0-9-]+$`）。
   - `repo`：`"<owner>/<repo>"`。
   - `version`：`"v<mod.json.version>"`。
   - `minLoaderApi`：`2`（如需更高版本可相应提高）。
   - `minAppVersion`：可选，若依赖较新管理器能力则填写最低管理器版本。
   - `requires`：例如 `[{ "id": "mpm-core", "minVersion": "v0.2.0" }]`。
   - `package`：填写 `tools/pack.mjs` 输出的精确 `filename`、`size`、`sha256`、`assetId` 与 `mirrorApproved`（同意 R2 镜像分发时设为 `true`）。
   - `adapter`：`kind: "loader-files"`、`autoLoader: true`，以及与 `pack.mjs` 输出完全一致的 `requiredFiles`。
   - 提供 `en`、`zh-CN`、`zh-TW` 三语 `name`、`summary`、`detail`、可选 `releaseNotes` 与 `aliases`。
3. **运行仓库校验**（`npm run check:architecture && npm test`），然后提交 Pull Request，并在说明中附上：
   - 模组功能简介与验证过的游戏版本（`v2.1.2`）。
   - Windows Steam 实机测试记录与 `modloader.log` 摘要。
   - 联机模式是否要求房主与全部玩家同时安装。
