extends Node

## Starter Minigame Mod using MPM Core v0.2.0 (`register_minigame`, `create_team_support`, `create_fx_pool`).
##
## Note: `sample_minigame_game.gd` (`extends Node3D`) is a headless stage stub demonstrating
## MPM Core integration. For a full playable Machine Party minigame, wrap or subclass the
## game's Minigame lifecycle contract (`host_loaded`, `minigame_loaded`, `minigame_ready`,
## `minigame_finished`, `player_scored`, `player_scores_finalized`).

const MOD_ID := "sample-minigame"
const REG_RES_DIR := "res://mods_sample_minigame/"
const GAME_SCRIPT_REL := "sample_minigame_game.gd"

var _loader = null
var _slot_id: int = -1
var _game_script: GDScript = null
var _packed_scene: PackedScene = null


func _pick_locale(en: String, cn: String, tw: String) -> String:
	if Engine.has_meta(&"mpm_core"):
		var core: Dictionary = Engine.get_meta(&"mpm_core") as Dictionary
		var loc = core.get("locale", null)
		if loc != null and loc.has_method("pick"):
			return str(loc.call("pick", en, cn, tw))
	return en


func _display_name() -> String:
	return _pick_locale("SAMPLE MINIGAME", "示例小游戏", "範例小遊戲")


func _brief_content() -> String:
	return _pick_locale(
		"Minimal starter minigame built on MPM Core.",
		"基于 MPM Core 构建的最小示例小游戏。",
		"基於 MPM Core 建構的最小範例小遊戲。"
	)


func _controls_data() -> Array:
	return [
		{
			"control_text": _pick_locale("MOVE [WASD / ARROWS]", "移动 [WASD / 方向键]", "移動 [WASD / 方向鍵]"),
			"controller_text": "MOVE",
			"keyboard_icons": ["KeyboardWASD", "KeyboardArrows"],
			"controller_icons": ["ControllerAnalog"],
		},
		{
			"control_text": _pick_locale("ACTION [SPACE]", "动作 [空格]", "動作 [空白鍵]"),
			"controller_text": "ACTION",
			"keyboard_icons": [],
			"controller_icons": ["ControllerFaceSouth"],
		},
	]


func _register_helper_script(loader) -> void:
	if loader == null:
		return
	var res_path: String = REG_RES_DIR + GAME_SCRIPT_REL
	if loader.has_method("has_api") and bool(loader.call("has_api", "register_script")) and loader.has_method("register_script"):
		if bool(loader.register_script(MOD_ID, GAME_SCRIPT_REL, res_path)):
			var loaded = ResourceLoader.load(res_path)
			if loaded is GDScript:
				_game_script = loaded as GDScript
				return
	if loader.has_method("compile") and loader.has_method("dir_of"):
		var mod_dir: String = str(loader.dir_of(MOD_ID))
		var compiled = loader.compile(mod_dir.path_join(GAME_SCRIPT_REL))
		if compiled is GDScript:
			(compiled as GDScript).take_over_path(res_path)
			_game_script = compiled as GDScript


func _build_packed_scene() -> void:
	if _game_script == null:
		return
	var stage: Node3D = _game_script.new() as Node3D
	if stage == null:
		return
	stage.name = "SampleMinigameStage"
	var packed := PackedScene.new()
	if packed.pack(stage) == OK:
		_packed_scene = packed
	stage.free()


func _register_into_hub(loader) -> void:
	if not Engine.has_meta(&"mpm_core"):
		return
	var core: Dictionary = Engine.get_meta(&"mpm_core") as Dictionary
	var reg_fn = core.get("register_minigame", Callable())
	if not (reg_fn is Callable) or not (reg_fn as Callable).is_valid():
		return
	var spec := {
		"mod_id": MOD_ID,
		"packed_scene": _packed_scene,
		"default_rounds": 1,
		"display_name": Callable(self, "_display_name"),
		"brief_content": Callable(self, "_brief_content"),
		"controls_data": Callable(self, "_controls_data"),
		"admission": {
			"mode_support": "both",
			"min_total_players": 1,
			"allow_local_couch": true,
		},
	}
	var result = (reg_fn as Callable).call(spec, loader)
	if result is Dictionary and bool((result as Dictionary).get("ok", false)):
		_slot_id = int((result as Dictionary).get("slot_id", -1))


func get_slot_id() -> int:
	return _slot_id


func get_packed_scene() -> PackedScene:
	return _packed_scene


func _mod_init(loader) -> void:
	_loader = loader
	if loader != null and loader.has_method("has_api") and not bool(loader.call("has_api", 2)):
		push_warning("[%s] requires MPM Loader API v2+" % MOD_ID)
		return
	_register_helper_script(loader)
	_build_packed_scene()
	_register_into_hub(loader)
	if loader != null and loader.has_method("note"):
		loader.note("%s: registered (slot=%d)" % [MOD_ID, _slot_id])


func _mod_ready(loader) -> void:
	_loader = loader
	if _slot_id < 0:
		_register_into_hub(loader)


func _exit_tree() -> void:
	if Engine.has_meta(&"mpm_core"):
		var core: Dictionary = Engine.get_meta(&"mpm_core") as Dictionary
		var unreg_fn = core.get("unregister_minigame", Callable())
		if unreg_fn is Callable and (unreg_fn as Callable).is_valid():
			(unreg_fn as Callable).call(MOD_ID, _loader)
	_packed_scene = null
	_game_script = null
	_loader = null
	_slot_id = -1
