# 测试与发布指南

[English](../en/publishing.md) · **简体中文** · [繁體中文](../zh-TW/publishing.md)

本指南介绍如何在 Steam 版 **Machine Party** 中本地实机测试你的模组，并将其提交收录到 [`JamesGZM/machine-party-mod-manager`](https://github.com/JamesGZM/machine-party-mod-manager) 的官方目录。

## 1. 本地静态检查与无头验证

进入游戏实测前，先对模组目录运行无头冒烟测试、SDK 静态检查与确定性打包：

```bash
# 在你的模组目录运行无头冒烟测试（--script 传绝对路径）
cd /path/to/my-mod
"${GODOT_BIN:-godot}" --headless --path /path/to/mpm-core/src --script "$(pwd)/smoke_test.gd"

# 在 mpm-core 根目录执行静态检查与确定性打包
cd /path/to/mpm-core
node tools/lint.mjs /path/to/my-mod
node tools/pack.mjs --dir /path/to/my-mod --out /path/to/my-mod-dist
```

请确认：
- Linter 零报错（`valid-mod-manifest`、`valid-version-constraints`、`no-variant-infer-assign`、`no-hot-path-property-list`、`no-mod-preload`、`minigame-local-player-meta`）。
- 无头 Godot 冒烟测试配合 `harness/mock_loader.gd` 与 `mpm-core` 正常通过，无 `SCRIPT ERROR` 或 `Parse Error`。
- 连续运行两次 `pack.mjs` 得到的 `size` 与 `sha256` 完全一致（测试脚本 `*_test.gd`、`self_test.gd` 与 `tests/` 目录会自动排除）。

## 2. 在 Steam《Machine Party》（`v2.1.2`）中手动测试

1. 确认你的 **Machine Party** 副本已安装内置 MPM 加载器（或外部 `MachinePartyModLoader.exe`）。
2. 打开游戏目录下的 `mods/` 文件夹（位于 `Machine Party.exe` / `Machine Party.pck` 同级）。
3. 若你的模组声明了 `"requires": ["mpm-core"]`，确认 `mods/mpm-core/`（`v0.2.0` 及以上）已就位。
4. 将打包出的 ZIP 解压至 `mods/<your-mod-id>/`，确保 `mods/<your-mod-id>/mod.json` 存在。
5. 通过 Steam 启动 **Machine Party**，检查 `%APPDATA%\Godot\app_userdata\Machine Party\modloader.log` 与 `logs\godot.log`，确认：
   - 出现 `[modloader] loaded <your-mod-id> v<version>` 且无任何解析/编译错误。
   - 大厅面板、小游戏播放列表注册、多人联机同步与退出清理均表现正常。

## 3. 提交收录到 `JamesGZM/machine-party-mod-manager`

若希望玩家在 **Machine Party 模组管理器** 中一键发现并安装你的模组：

1. **在自己的模组仓库发布 GitHub Release**，包含：
   - 由 `tools/pack.mjs` 生成的确定性 ZIP（`<mod-id>-<version>.zip`）。
   - 仓库根目录的 `LICENSE` 文件（作者可自由选择许可证）以及可选的 `1280×720` 封面图。
2. **Fork [`JamesGZM/machine-party-mod-manager`](https://github.com/JamesGZM/machine-party-mod-manager)** 并在 `catalog/mods.json` 中补充条目（或在 PR 中说明）：
   - `id`：与 `mod.json` 的 `id` 一致（`^[a-z0-9-]+$`）。
   - `repo`：`"<owner>/<repo>"`。
   - `version`：`"v<mod.json.version>"`。
   - `minLoaderApi`：`2`（或所需更高版本）。
   - `minAppVersion`：可选，若条目依赖新版管理器能力则填写最低管理器版本（如 `"0.2.9"`）。
   - `requires`：例如 `[{ "id": "mpm-core", "minVersion": "v0.2.0" }]`。
   - `package`：`tools/pack.mjs` 输出的精确 `filename`、`size`、`sha256`，以及 `mirrorApproved`（若同意 Cloudflare R2 镜像加速则填 `true`）。
     - **关于 `assetId`**：第三方 GitHub Release 可填写该 ZIP 对应的 GitHub Release 资产数字 ID；外部贡献者也可以在提交 PR 时**省略 `assetId` 或在 PR 说明中留待目录维护者填写**，由维护者在入库 R2 时统一分配并校验。
   - `adapter`：`kind: "loader-files"`、`autoLoader: true`，且 `requiredFiles` 与 `tools/pack.mjs` 输出的 `files` 列表完全一致。
   - 补全 `en`、`zh-CN`、`zh-TW` 三语 `name`、`summary`、`detail`、可选 `releaseNotes` 与搜索 `aliases`。
3. **在 Fork 中运行检查**（`npm run check:architecture && npm test`）并提交 Pull Request，说明：
   - 模组功能与实测游戏版本（`v2.1.2`）。
   - Steam Windows 实机验证记录与 `modloader.log` 关键日志。
   - 联机游玩时是否要求房间内所有玩家共同安装该模组。
