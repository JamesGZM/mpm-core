# 快速开始

[English](../en/getting-started.md) · **简体中文** · [繁體中文](../zh-TW/getting-started.md)

本指南介绍如何使用独立开源的 `mpm-core` SDK 创建、测试、静态检查并打包 **Machine Party** 模组。

## 1. 环境要求

- **Node.js `>= 22`**（仅使用内置模块，无需 `npm install`）。
- **Godot `4.5.2`**（与 Steam 版 `Machine Party v2.1.2` 一致）。
  - 若 `godot` 不在 `PATH` 中，请设置环境变量 `GODOT_BIN=/path/to/Godot`。
- **Machine Party（Steam Windows `v2.1.2`）** 用于实机验证。

## 2. 验证本地环境

进入 `mpm-core` 仓库目录并运行完整校验：

```bash
npm run verify
```

该命令会依次执行：
1. `npm run lint` — 对 `src/` 与 `templates/` 进行 GDScript 静态规则与 `mod.json` 校验。
2. `npm run pack` — 生成确定性 ZIP 包 `dist/mpm-core-0.2.0.zip` 并输出字节数与 SHA-256。
3. `npm test` — 运行 Node 单元测试以及 Godot 4.5.2 无头运行时与模板冒烟测试。

## 3. 使用脚手架创建新模组

通过 `new-mod` 从内置模板快速生成可运行的模组骨架：

```bash
# 小游戏模组（使用 register_minigame + create_team_support + create_fx_pool）
npm run new-mod -- laser-tag --template minigame --out ../my-mods/laser-tag --author "Your Name"

# 大厅工具模组（使用 lobby_ui + event_bus + locale）
npm run new-mod -- room-timer --template tool --out ../my-mods/room-timer --author "Your Name"
```

小游戏模组生成的目录结构：

| 文件 | 是否打入 ZIP | 职责 |
| --- | --- | --- |
| `mod.json` | 是 | 模组清单（`id`、`version`、`entry`、`minLoaderApi`、`requires`、`requireVersions`） |
| `main.gd` | 是 | 继承 `Node` 的入口脚本，实现 `_mod_init(loader)`、`_mod_ready(loader)`、`_exit_tree()` |
| `<snake_id>_game.gd` | 是 | 注册到 `res://mods_<snake_id>/` 下的小游戏逻辑脚本 |
| `project.godot` | 否 | 本地 Godot 无头测试工程桩文件 |
| `README.md` | 否 | 模组说明文档 |

## 4. 使用 `harness/` 进行 Godot 无头测试

你可以直接复用 `harness/mock_loader.gd`（模拟 Loader API v2 / Loader v7）与 `harness/mock_game_env.gd`，无需启动 Steam 即可在本地测试模组逻辑：

```gdscript
extends SceneTree

func _init() -> void:
	call_deferred("_run")

func _run() -> void:
	var MockLoader := ResourceLoader.load("/path/to/mpm-core/harness/mock_loader.gd") as Script
	var MockGameEnv := ResourceLoader.load("/path/to/mpm-core/harness/mock_game_env.gd") as Script
	MockGameEnv.setup_viewport(self)

	var loader = MockLoader.new("/path/to/mpm-core/src")
	loader.set_mod_dir("mpm-core", "/path/to/mpm-core/src", "0.2.0")
	loader.set_mod_dir("laser-tag", "/path/to/laser-tag", "0.1.0")

	var core: Node = loader.compile("/path/to/mpm-core/src/main.gd").new()
	root.add_child(core)
	core.call("_mod_init", loader)
	core.call("_mod_ready", loader)

	var mod_node: Node = loader.compile("/path/to/laser-tag/main.gd").new()
	root.add_child(mod_node)
	mod_node.call("_mod_init", loader)
	mod_node.call("_mod_ready", loader)

	# 在此断言模组行为，然后清理释放
	mod_node.free()
	core.free()
	loader.clear()
	quit(0)
```

使用 Godot `4.5.2` 无头运行该测试脚本：

```bash
"${GODOT_BIN:-godot}" --headless --path /path/to/mpm-core/src --script ./my_mod_test.gd
```

完整可运行示例见 [`tests/templates_smoke_test.gd`](../../tests/templates_smoke_test.gd)。

## 5. 静态检查与确定性打包

```bash
node tools/lint.mjs ../my-mods/laser-tag
node tools/pack.mjs --dir ../my-mods/laser-tag --out ./dist
```

`tools/pack.mjs` 会自动排除 `.godot/`、`*.uid`、`project.godot`、`*_scene.tscn`、`*.sh` 与 `*.md`，统一 LF 换行并输出跨平台一致的 `filename`、`size`、`sha256` 与 `files` 列表。

## 下一步

- 阅读 [SDK 参考](sdk-reference.md) 了解 Loader API v2 与 `mpm-core v0.2.0` 全部接口。
- 发布前查看 [版本与兼容性规范](versioning.md)。
- 按照 [测试与发布指南](publishing.md) 在 Steam 实机测试并提交至官方目录。
