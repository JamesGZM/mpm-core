<div align="center">

# MPM Core

### 面向《Machine Party》的 MIT 开源共享运行库与一站式模组开发 SDK。

零 npm 依赖，专为 [Machine Party](https://store.steampowered.com/app/4108000/Machine_Party/)（Godot `4.5.2`）提供小游戏与大厅模组的开发、无头测试、静态检查与确定性打包工具链。

<p align="center">
  <a href="https://github.com/JamesGZM/mpm-core/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/JamesGZM/mpm-core/ci.yml?branch=main&amp;style=flat-square&amp;label=CI" height="24" alt="CI 状态"></a>
  <a href="https://github.com/JamesGZM/mpm-core/releases/latest"><img src="https://img.shields.io/github/v/release/JamesGZM/mpm-core?style=flat-square&amp;label=release&amp;color=C99A49" height="24" alt="最新版本"></a>
  <a href="../../LICENSE"><img src="https://img.shields.io/badge/License-MIT-3B82F6?style=flat-square" height="24" alt="许可证：MIT"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Godot-4.5.2-478CBF?style=flat-square" height="24" alt="Godot: 4.5.2">
  <img src="https://img.shields.io/badge/Steam-Machine%20Party%20v2.1.2-7A2431?style=flat-square" height="24" alt="Steam: Machine Party v2.1.2">
</p>

**[玩家安装](#玩家安装)** · **[模组开发者](#模组开发者)** · [文档索引](../README.md) · [更新日志](../../CHANGELOG.md)

[English](../../README.md) · **简体中文** · [繁體中文](README.zh-TW.md)

</div>

---

## 玩家安装

`mpm-core` 是现代《Machine Party》小游戏与大厅工具模组所依赖的公共运行库，本身不单独增加独立玩法。

- **推荐方式（自动安装）**：使用 [Machine Party 模组管理器](https://github.com/JamesGZM/machine-party-mod-manager) 安装任何依赖 `mpm-core` 的模组时，管理器会自动下载、校验并持续更新 `mpm-core`。
- **手动安装**：前往 [GitHub Releases](https://github.com/JamesGZM/mpm-core/releases/latest) 下载 `mpm-core-0.2.0.zip`（可对照 `SHA256SUMS.txt` 校验哈希），解压到游戏目录下的 `<游戏目录>/mods/mpm-core/`（确保 `<游戏目录>/mods/mpm-core/mod.json` 位于 `Machine Party.exe` / `Machine Party.pck` 同级的 `mods/` 下）。

## 模组开发者

需要 **Node.js `>= 22`**（零第三方 npm 依赖）与 **Godot `4.5.2`**（用于无头 GDScript 测试）。若 `godot` 不在 `PATH` 中，请先设置 `GODOT_BIN=/path/to/Godot`。

```bash
# 1. 克隆 SDK 仓库并验证本地环境
git clone https://github.com/JamesGZM/mpm-core.git && cd mpm-core
npm run verify

# 2. 在本仓库外部生成小游戏或大厅工具起步模组
npm run new-mod -- laser-tag --template minigame --out ../my-mods/laser-tag --author "Your Name"
npm run new-mod -- room-timer --template tool --out ../my-mods/room-timer --author "Your Name"

# 3. 运行脚手架生成的无头 Godot 冒烟测试（使用绝对 --script 路径）
(cd ../my-mods/laser-tag && "${GODOT_BIN:-godot}" --headless --path "$OLDPWD/src" --script "$(pwd)/smoke_test.gd")

# 4. 静态检查并打包为确定性 ZIP
node tools/lint.mjs ../my-mods/laser-tag
node tools/pack.mjs --dir ../my-mods/laser-tag --out ../my-mods/dist
```

详细步骤见[快速开始](../zh-CN/getting-started.md)与完整 [SDK 参考手册](../zh-CN/sdk-reference.md)。

## 架构层次

```mermaid
flowchart LR
  manager["桌面端管理器\n(machine-party-mod-manager)"] --> loader["内置引导加载器 v7\n(API v2)"]
  loader --> core["mpm-core v0.2.0\n(priority -100, MIT)"]
  core --> mods["玩法与工具模组\n(小游戏 / 大厅工具)"]
```

## 仓库目录结构

| 目录 | 职责说明 |
| --- | --- |
| `src/` | 运行期模组载荷（`mpm-core v0.2.0`，`priority: -100`）：Minigame Hub v3、Lobby UI Coordinator v2、`event_bus`、`locale`、`minigame_sdk`、`fx_pool`、`hook_chain` 与 `team_support`。 |
| `harness/` | 可复用 Godot 无头测试沙盒（支持 Loader API v2 / Loader v7 的 `mock_loader.gd` 与 `mock_game_env.gd`）。 |
| `templates/` | 开箱即用的 `minigame` 与 `tool` 起步模板（含可直接运行的 `smoke_test.gd`）。 |
| `tools/` | 零依赖 Node 22 命令行工具：`lint.mjs`、`pack.mjs` 与 `new-mod.mjs`。 |
| `tests/` | 自包含 Node + Godot `4.5.2` 无头测试套件（覆盖运行库、模板、Linter、打包器与文档契约）。 |
| `docs/` | 三语开发者文档（`en`、`zh-CN`、`zh-TW`）与多语言首页。 |

## 核心运行时能力（`v0.2.0`）

`mpm-core` 在启动阶段以 `priority: -100` 优先加载，将公开 API 字典发布至 `Engine.get_meta(&"mpm_core")` 与 `loader.registry("mpm_core")`，并在 `res://mods_mpm_core/` 下注册辅助脚本：

| 模块 / 工厂 | 用途 |
| --- | --- |
| `minigame_sdk` / `register_minigame(spec, loader)` | Hub v3 动态高位槽位分配（`>= 1000`）、玩法与队伍准入门槛判定、CRT 转盘/简报接入及防损坏自定义播放列表持久化。 |
| `create_team_support()` / `team_support_script` | 原生对接 [Team Party](https://github.com/JamesGZM/machine-party-mod-manager/tree/main/mods/team-party)（`res://mods_mpm_core/team_support.gd`），未开启组队时自动无痕降级为 FFA。 |
| `create_fx_pool()` / `fx_pool_script` | 可复用常驻节点对象池（`MpmFxPool`），支持预热与定时自动回收。 |
| `lobby_ui`（Coordinator v2） | 在不修改原版大厅按钮的前提下自动错开重叠的模组悬浮面板。 |
| `event_bus` | 轻量跨模组发布/订阅事件总线，自动清理失效回调。 |
| `locale` | 三语区域检测（`is_tw_locale`、`is_cn_locale`）与文案选择器（`pick`）。 |
| `hook_chain` | 按优先级排序的方法级 Hook 链（`add_hook`、`invoke`、`ctx.next`）。 |

## 文档与项目链接

- **文档总索引**：[docs/README.md](../README.md)
- **简体中文指南**：[快速开始](../zh-CN/getting-started.md) · [SDK 参考手册](../zh-CN/sdk-reference.md) · [版本与兼容性规范](../zh-CN/versioning.md) · [测试与发布指南](../zh-CN/publishing.md)
- **项目治理**：[AGENTS.md](../../AGENTS.md) · [CHANGELOG.md](../../CHANGELOG.md) · [CONTRIBUTING.md](../../CONTRIBUTING.md) · [SECURITY.md](../../SECURITY.md) · [LICENSE](../../LICENSE)
- **配套管理器**：[JamesGZM/machine-party-mod-manager](https://github.com/JamesGZM/machine-party-mod-manager)

## 许可证与声明

本项目基于 [MIT 许可证](../../LICENSE) 开源发布。

*MPM Core 为独立社区开源项目，与《Machine Party》的开发者或发行商无任何官方隶属、背书或赞助关系。*
