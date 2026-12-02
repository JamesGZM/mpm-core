# 版本与兼容性规范

[English](../en/versioning.md) · **简体中文** · [繁體中文](../zh-TW/versioning.md)

本文档定义 `mpm-core` 的语义化版本策略（SemVer），以及模组如何在**运行时加载器**与**管理器目录**两层声明版本兼容约束。

## 1. 语义化版本稳定性策略

- **`1.0` 之前（`0.x.y`）**：
  - 修订版（`0.2.0 -> 0.2.1`）：仅包含缺陷修复与内部加固，保持现有公开接口向后兼容。
  - 次版本（`0.2.0 -> 0.3.0`）：可新增能力（例如 `0.2.0` 内置 `team_support`）或演进实验性接口。如存在不兼容变更，将在发布说明中明确标注，并提高依赖模组的 `minVersion`。
- **`1.0.0` 及以上**：
  - 同一主版本内（`1.x.y`）保证向后兼容；破坏性变更必须升级主版本号（`2.0.0`），旧模组可通过 `maxVersion` 锁定上限。
- **`CORE_VERSION` 一致性**：
  - `tools/lint.mjs` 与 `tools/pack.mjs` 强制校验 `src/main.gd` 中的 `const CORE_VERSION` 与 `src/mod.json` 的 `version` 完全一致。

## 2. 双层兼容性约束体系

### 第一层：运行时 `mod.json`（由 `mpm_bootstrap.gd` v7 强制执行）

在 `mod.json` 中声明运行时约束后，即使玩家手动拷贝文件或版本不匹配，加载器也会按单个模组安全跳过并写入 `user://modloader.log`，不会导致游戏启动崩溃：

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

- **`version`**：不带前导 `v` 的数字语义版本号（如 `"0.2.0"`）。
- **`minLoaderApi`**：所需最低 MPML Loader API 整数版本（当前为 `2`）。若运行环境低于该值，将跳过该模组且不影响其他正常模组。
- **`requires` 与 `requireVersions`**：
  - 保持 `"requires"` 为纯字符串 ID 数组（`["mpm-core"]`），以兼容外部 `MachinePartyModLoader.exe`。
  - 在同级 `"requireVersions"` 映射中声明可选的 `minVersion` 与 `maxVersion` 范围。
  - 内置 `mpm_bootstrap.gd` v7 同时支持 `"requireVersions"` 以及 `"requires"` 中的对象写法（`{ "id": "mpm-core", "minVersion": "0.2.0", "maxVersion": "0.9.9" }`）。
- **`gameVersions`**：已验证的目标游戏版本列表（如 `["v2.1.2"]`，与 Godot `4.5.2` 一一对应）。

### 第二层：桌面管理器目录（`catalog/mods.json`）

在 [`JamesGZM/machine-party-mod-manager`](https://github.com/JamesGZM/machine-party-mod-manager) 目录中还可声明以下可选字段：

- **`minAppVersion`**（如 `"0.2.9"`）：所需最低桌面管理器版本。旧版管理器会继续展示该模组卡片，但禁用安装并引导用户先更新管理器。
- **`minLoaderApi`**（如 `2`）：下载或修改磁盘前校验管理器内置加载器 API 版本。
- **`requires`**（`{ "id", "minVersion"?, "maxVersion"? }` 数组）：在依赖解析链上传递校验，若任意前置依赖不满足版本或管理器要求，则在下载前安全阻断。

## 3. 版本比较规则

`mpm_bootstrap.gd`（GDScript）、Rust（`catalog.rs` / `deps.rs`）与前端 UI（`versions.js`）采用一致的数值比较规则：
- 自动去除可选前导 `v` / `V`（`"v0.2.0"` 等价于 `"0.2.0"`）。
- 按点号拆分为整数段从左到右比较，并对尾部零归一化（`"1.2"` 等价于 `"1.2.0"`）。
- 应用版本比较会正确处理预发布后缀（如 `0.2.9-rc1`）。
