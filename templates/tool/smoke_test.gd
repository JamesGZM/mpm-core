extends SceneTree

## Standalone headless smoke test for Sample Tool (excluded from packaged ZIPs).
## Run from the mod directory:
##   "${GODOT_BIN:-godot}" --headless --path /path/to/mpm-core/src --script "$(pwd)/smoke_test.gd"

const MOD_ID := "sample-tool"

var _failed: bool = false


func _expect(cond: bool, label: String) -> void:
	if not cond:
		push_error("FAIL: " + label)
		_failed = true


func _resolve_core_root() -> String:
	var env_root: String = OS.get_environment("MPM_CORE_ROOT").strip_edges()
	if not env_root.is_empty():
		return env_root
	return ProjectSettings.globalize_path("res://").trim_suffix("/").get_base_dir()


func _resolve_mod_dir() -> String:
	var self_path: String = (get_script() as Script).resource_path
	if self_path.begins_with("res://"):
		self_path = ProjectSettings.globalize_path(self_path)
	return self_path.get_base_dir()


func _read_json(abs_path: String) -> Dictionary:
	var parsed = JSON.parse_string(FileAccess.get_file_as_string(abs_path))
	return parsed as Dictionary if parsed is Dictionary else {}


func _init() -> void:
	call_deferred("_run")


func _run() -> void:
	var core_root: String = _resolve_core_root()
	var core_src: String = core_root.path_join("src")
	var mod_dir: String = _resolve_mod_dir()

	var mock_loader_path: String = core_root.path_join("harness/mock_loader.gd")
	var mock_env_path: String = core_root.path_join("harness/mock_game_env.gd")
	var MockLoader := ResourceLoader.load(mock_loader_path) as Script
	var MockGameEnv := ResourceLoader.load(mock_env_path) as Script
	_expect(MockLoader != null and MockGameEnv != null, "mpm-core harness scripts load cleanly")
	if MockLoader == null or MockGameEnv == null:
		quit(1)
		return

	MockGameEnv.setup_viewport(self, Vector2i(1280, 720))

	var core_manifest: Dictionary = _read_json(core_src.path_join("mod.json"))
	var mod_manifest: Dictionary = _read_json(mod_dir.path_join("mod.json"))
	var loader = MockLoader.new(core_src)
	loader.set_mod_dir("mpm-core", core_src, str(core_manifest.get("version", "0.2.0")))
	loader.set_mod_dir(MOD_ID, mod_dir, str(mod_manifest.get("version", "0.1.0")))
	_expect(bool(loader.check_manifest_compatibility(mod_manifest).get("ok", false)), "mod.json passes v7 compatibility check")

	var core_script: GDScript = loader.compile(core_src.path_join("main.gd"))
	var core: Node = core_script.new() as Node
	root.add_child(core)
	core.call("_mod_init", loader)
	core.call("_mod_ready", loader)

	var mod_script: GDScript = loader.compile(mod_dir.path_join("main.gd"))
	_expect(mod_script != null, "main.gd compiles cleanly")
	var mod_node: Node = mod_script.new() as Node
	root.add_child(mod_node)
	mod_node.call("_mod_init", loader)
	mod_node.call("_mod_ready", loader)

	var lobby: Control = MockGameEnv.make_mock_lobby([1, 2, 3, 4])
	root.add_child(lobby)
	loader.trigger_lobby(lobby)
	loader.trigger_lobby(lobby)
	await process_frame

	var panel = mod_node.call("get_panel")
	_expect(panel != null and is_instance_valid(panel), "created lobby panel")
	_expect(lobby.get_child_count() == 1, "re-entering lobby replaces previous panel without duplicating")
	_expect(bool(Engine.get_meta(&"mpm_lobby_ui_coordinator_v2", false)), "registered panel with mpm-core lobby_ui")

	mod_node.call("emit_ping")
	_expect(int(mod_node.call("get_ping_count")) == 1, "event_bus round-trip increments ping count")

	mod_node.free()
	for meta_key in ["_mpm_custom_minigames", "_mpm_custom_minigames_hub", "mpm_core", "mpm_team_party", "mpm_lobby_ui_coordinator_v2"]:
		if Engine.has_meta(meta_key):
			Engine.remove_meta(meta_key)
	lobby.free()
	core.free()
	loader.clear()

	MockGameEnv.cleanup_uids([
		mock_loader_path,
		mock_env_path,
		(get_script() as Script).resource_path,
	])

	if _failed:
		quit(1)
		return
	print("%s: SMOKE_TEST_PASSED" % MOD_ID)
	quit(0)
