# 版本与兼容性规范

[English](../en/versioning.md) · **简体中文** · [繁體中文](../zh-TW/versioning.md)

本文档定义 `mpm-core` 的语义化版本（SemVer）稳定性契约，以及模组如何在**游戏运行期加载器**与**桌面端模组管理器目录**两层声明兼容性约束。

## 1. SemVer 稳定性策略

- **`1.0` 之前（`0.x.y`）**：
  - 补丁版本（`0.2.0 -> 0.2.1`）仅包含缺陷修复与内部加固，保证既有公开 API 完全向后兼容。
  - 次版本（`0.2.0 -> 0.3.0`）可新增辅助能力（如 `0.2.0` 新增 `team_support`）或演进实验性接口；若有破坏性变更，会在发布说明中明确标注，并在依赖模组中同步提高 `minVersion`。
- **`1.0.0+`**：
  - 同一主版本号（`1.x.y`）内保证向后兼容；破坏性变更须升级主版本号（`2.0.0`），并在旧依赖方声明 `maxVersion` 上界。
- **三处版本号一致性**：
  - `src/mod.json` 的 `version`、`src/main.gd` 的 `const CORE_VERSION` 以及 `package.json` 的 `version` 由 `tools/lint.mjs`、`tools/pack.mjs` 与 `tests/docs.test.mjs` 强制校验完全一致。

## 2. 双层兼容性约束

《Machine Party》模组同时受两层版本约束保护：

### 第 1 层：运行期 `mod.json`（由 `mpm_bootstrap.gd` v7 强制执行）

在 `mod.json` 中声明运行期约束，确保手动安装或本地 `mods/` 目录版本失配时按模组安全跳过（并在 `user://modloader.log` 写明原因），而非局内崩溃：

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

- **`version`**：**严格纯数字**点分版本号，**不带**前导 `v`，也**不可带**预发布后缀（例如 `"0.2.0"`）。
- **`minLoaderApi`**：正整数，声明所需的最低 MPML 加载器 API 版本（当前为 `2`；`0`、负数与小数如 `2.5` 均会被拒绝）。若当前加载器 `API_VERSION` 过低，将跳过该模组且不影响其他健康模组。
- **`requires` + `requireVersions`**：
  - 保持 `"requires"` 为纯模组 ID 字符串数组（`["mpm-core"]`），确保外部 `MachinePartyModLoader.exe` 正常解析。
  - 在同级 `"requireVersions"` 映射中声明可选的 `minVersion` 与/或 `maxVersion`（严格纯数字点分段，可带可选前导 `v`/`V`）。
  - 内置 `mpm_bootstrap.gd` v7 同时支持 `"requireVersions"` 与对象形式 `"requires"`（`{ "id": "mpm-core", "minVersion": "0.2.0", "maxVersion": "0.9.9" }`）。
- **`gameVersions`**：信息性数组，记录已验证的《Machine Party》游戏版本（例如 `["v2.1.2"]`，与 Godot `4.5.2` 一对一绑定）。

### 第 2 层：桌面管理器目录（`catalog/mods.json`）

向 [`JamesGZM/machine-party-mod-manager`](https://github.com/JamesGZM/machine-party-mod-manager) 提交目录条目时，还可声明：

- **`minAppVersion`**（可选，例如 `"0.2.9"` 或 `"0.2.9-rc1"`）：下载/安装所需的最低桌面管理器版本。旧版管理器会保留卡片展示并提示升级管理器，而非执行必然失败的安装。
- **`minLoaderApi`**（可选正整数，例如 `2`）：在触碰磁盘前校验管理器内置加载器 API 版本。
- **`requires`**（`{ "id", "minVersion"?, "maxVersion"? }` 数组）：在依赖解析阶段传递校验；依赖链中任意节点不满足 `minAppVersion`、`minLoaderApi` 或 `[minVersion, maxVersion]` 时，在下载前即明确拦截。

## 3. 版本格式与比较规则

`mpm_bootstrap.gd`（GDScript）、Rust（`catalog.rs` / `deps.rs`）与桌面 UI（`versions.js` / `catalog.js`）采用完全一致的数值比较规则：

- 比较前去除可选前导 `v` 或 `V`（`"v0.2.0"` 等价于 `"0.2.0"`）。
- 按点分隔的非负 ASCII 整数从左到右逐段比较，并对末尾零做归一化（`"1.2"` 等价于 `"1.2.0"`）。
- **关于预发布后缀的关键区分**：
  - **`mod.json`（`version`、`requireVersions.*.minVersion`、`requireVersions.*.maxVersion` 以及对象形式 `requires[].minVersion`/`maxVersion`）**：**严格只允许纯数字点分段**；带有预发布后缀（如 `"0.2.0-rc1"` 或 `"1.0.0-beta"`）会被 `mpm_bootstrap.gd` v7 与 `tools/lint.mjs` **直接拒绝**。
  - **`catalog/mods.json` 的 `minAppVersion` 与运行中的桌面管理器 `appVersion`**：**允许**携带预发布或构建后缀（如 `"0.2.9-rc1"`、`"0.2.9-1+build"`），比较前会剥离后缀提取纯数字核心（`"0.2.9"`），以保证预览版管理器行为确定。
