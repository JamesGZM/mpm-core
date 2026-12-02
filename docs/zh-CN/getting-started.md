# 快速开始

[English](../en/getting-started.md) · **简体中文** · [繁體中文](../zh-TW/getting-started.md)

本指南演示如何使用独立的 MIT `mpm-core` SDK 创建、无头测试、静态检查并打包一个 **Machine Party** 模组。

## 1. 环境准备

- **Node.js `>= 22`**（仅使用 Node 内置模块，无需执行 `npm install`）。
- **Godot `4.5.2`**（与 Steam 版 `Machine Party v2.1.2` 一致）。
  - 若 `godot` 不在 `PATH` 中，请先设置 `export GODOT_BIN=/path/to/Godot`。
- **Machine Party（Steam Windows `v2.1.2`）**（用于最终游戏内实机验证）。

## 2. 克隆并验证本地环境

克隆 `mpm-core` 并在仓库根目录运行完整验证：

```bash
git clone https://github.com/JamesGZM/mpm-core.git
cd mpm-core
npm run verify
```

该命令会依次执行：
1. `npm run lint` — 对 `src/` 与 `templates/` 执行 GDScript 静态规则与 `mod.json` 校验。
2. `npm run pack` — 生成确定性 `dist/mpm-core-0.2.0.zip` 并打印精确 `size` 与 `sha256`。
3. `npm test` — 运行 Node 单元测试、文档契约测试以及 Godot `4.5.2` 无头运行库与模板冒烟测试。

## 3. 生成新模组（置于 `mpm-core` 仓库之外）

保持当前目录在 `mpm-core` 仓库根目录，使用 `new-mod` 在仓库**外部**生成起步工程：

```bash
# 小游戏模组（register_minigame + create_team_support + create_fx_pool）
npm run new-mod -- laser-tag --template minigame --out ../my-mods/laser-tag --author "Your Name"

# 大厅工具模组（lobby_ui + event_bus + locale）
npm run new-mod -- room-timer --template tool --out ../my-mods/room-timer --author "Your Name"
```

小游戏模组生成的目录结构如下：

| 文件 | 是否打入 ZIP | 用途说明 |
| --- | --- | --- |
| `mod.json` | 是 | 模组清单（`id`、`version`、`entry`、`minLoaderApi`、`requires`、`requireVersions`） |
| `main.gd` | 是 | 入口 `Node`，实现 `_mod_init(loader)`、`_mod_ready(loader)` 与 `_exit_tree()` |
| `<snake_id>_game.gd` | 是 | 小游戏舞台脚本，注册在 `res://mods_<snake_id>/` 下 |
| `smoke_test.gd` | 否（`*_test.gd` 自动跳过） | 可直接运行的 Godot `4.5.2` 无头冒烟测试（基于 `harness/mock_loader.gd`） |
| `project.godot` | 否 | 本地独立预览用 Godot 工程占位文件 |
| `README.md` | 否 | 开发者与玩家说明文档 |

## 4. 运行 Godot 无头冒烟测试

两套起步模板均自带可直接运行的 `smoke_test.gd`，无需启动 Steam 即可加载 `mpm-core` 与 `harness/mock_loader.gd` 进行验证。

进入你的模组目录，并向 `--script` 传入**绝对路径**（Godot 会相对 `--path` 解析相对脚本路径，而不是相对当前终端目录）：

```bash
cd ../my-mods/laser-tag
"${GODOT_BIN:-godot}" --headless --path /path/to/mpm-core/src --script "$(pwd)/smoke_test.gd"
```

请将 `/path/to/mpm-core` 替换为你本地 `mpm-core` 仓库的绝对路径（例如 `"$(cd ../../mpm-core && pwd)"`）。

如需编写自定义无头测试，可直接复用 `harness/mock_loader.gd`（Loader API v2 / Loader v7）与 `harness/mock_game_env.gd`：

```gdscript
extends SceneTree

func _init() -> void:
	call_deferred("_run")

func _run() -> void:
	var core_src: String = ProjectSettings.globalize_path("res://").trim_suffix("/")
	var sdk_root: String = core_src.get_base_dir()
	var mod_dir: String = get_script().resource_path.get_base_dir()

	var MockLoader := ResourceLoader.load(sdk_root.path_join("harness/mock_loader.gd")) as Script
	var MockGameEnv := ResourceLoader.load(sdk_root.path_join("harness/mock_game_env.gd")) as Script
	MockGameEnv.setup_viewport(self)

	var loader = MockLoader.new(core_src)
	loader.set_mod_dir("mpm-core", core_src, "0.2.0")
	loader.set_mod_dir("laser-tag", mod_dir, "0.1.0")

	var core: Node = loader.compile(core_src.path_join("main.gd")).new()
	root.add_child(core)
	core.call("_mod_init", loader)
	core.call("_mod_ready", loader)

	var mod_node: Node = loader.compile(mod_dir.path_join("main.gd")).new()
	root.add_child(mod_node)
	mod_node.call("_mod_init", loader)
	mod_node.call("_mod_ready", loader)

	# 在此断言你的模组行为，结束后清理节点
	mod_node.free()
	core.free()
	loader.clear()
	quit(0)
```

完整可运行示例请参考 [`tests/templates_smoke_test.gd`](../../tests/templates_smoke_test.gd)。

## 5. 静态检查与确定性打包

切回 `mpm-core` 仓库根目录执行 Linter 与打包：

```bash
cd /path/to/mpm-core
node tools/lint.mjs ../my-mods/laser-tag
node tools/pack.mjs --dir ../my-mods/laser-tag --out ../my-mods/dist
```

`tools/pack.mjs` 会生成跨平台一致的 LF 归一化确定性 ZIP（自动排除隐藏文件、符号链接、`.godot/`、`*.uid`、`project.godot`、`*_scene.tscn`、`*_test.gd`、`self_test.gd`、`tests/`、`*.sh` 与 `*.md`），并输出发布所需的精确 `filename`、`size`、`sha256` 与 `files` 列表。

## 下一步

- 阅读 [SDK 参考手册](sdk-reference.md)，了解全部 Loader API v2 与 `mpm-core v0.2.0` 公开契约。
- 发布前查阅[版本与兼容性规范](versioning.md)。
- 按[测试与发布指南](publishing.md)在 Steam 实机验证并提交目录收录。
