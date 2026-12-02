extends SceneTree

## Headless smoke test loading both templates/minigame and templates/tool alongside mpm-core v0.2.0.

var _failed: bool = false


func expect(cond: bool, label: String) -> void:
	if not cond:
		push_error("FAIL: " + label)
		_failed = true


func _init() -> void:
	call_deferred("_run")


func _read_json(abs_path: String) -> Dictionary:
	var parsed = JSON.parse_string(FileAccess.get_file_as_string(abs_path))
	return parsed as Dictionary if parsed is Dictionary else {}


func _run() -> void:
	var src_dir: String = ProjectSettings.globalize_path("res://")
	var repo_root: String = src_dir.trim_suffix("/").get_base_dir()
	var mg_dir: String = repo_root.path_join("templates/minigame")
	var tool_dir: String = repo_root.path_join("templates/tool")

	var mock_loader_path: String = repo_root.path_join("harness/mock_loader.gd")
	var mock_env_path: String = repo_root.path_join("harness/mock_game_env.gd")
	var MockLoader := ResourceLoader.load(mock_loader_path) as Script
	var MockGameEnv := ResourceLoader.load(mock_env_path) as Script
	MockGameEnv.setup_viewport(self, Vector2i(1280, 720))

	var loader = MockLoader.new(src_dir)
	loader.set_mod_dir("mpm-core", src_dir, "0.2.0")
	loader.set_mod_dir("sample-minigame", mg_dir, "0.1.0")
	loader.set_mod_dir("sample-tool", tool_dir, "0.1.0")

	# 1. Verify template manifests pass v7 compatibility checks
	var mg_manifest: Dictionary = _read_json(mg_dir.path_join("mod.json"))
	var tool_manifest: Dictionary = _read_json(tool_dir.path_join("mod.json"))
	expect(bool(loader.check_manifest_compatibility(mg_manifest).get("ok", false)), "templates/minigame mod.json passes compatibility check")
	expect(bool(loader.check_manifest_compatibility(tool_manifest).get("ok", false)), "templates/tool mod.json passes compatibility check")

	# 2. Boot mpm-core
	var core_script := load("res://main.gd") as GDScript
	var core := core_script.new() as Node
	root.add_child(core)
	core.call("_mod_init", loader)
	core.call("_mod_ready", loader)
	expect(Engine.has_meta(&"mpm_core"), "mpm-core published Engine meta")

	# 3. Boot templates/minigame
	var mg_script: GDScript = loader.compile(mg_dir.path_join("main.gd"))
	expect(mg_script != null, "templates/minigame/main.gd compiles cleanly")
	var mg_mod: Node = mg_script.new() as Node
	root.add_child(mg_mod)
	mg_mod.call("_mod_init", loader)
	mg_mod.call("_mod_ready", loader)

	var slot_id: int = int(mg_mod.call("get_slot_id"))
	expect(slot_id >= 1000, "sample-minigame registered dynamic slot >= 1000")
	var custom_map: Dictionary = loader.registry("custom_minigames")
	expect(custom_map.has(slot_id), "sample-minigame present in custom_minigames registry")

	var packed: PackedScene = mg_mod.call("get_packed_scene") as PackedScene
	expect(packed != null, "sample-minigame built PackedScene")
	var stage: Node3D = packed.instantiate() as Node3D
	var stage_parent := Node.new()
	stage_parent.add_child(stage)
	root.add_child(stage_parent)
	stage.call("setup_match", [
		{"network_id": 1, "team_id": 1},
		{"network_id": 2, "team_id": 1},
		{"network_id": 3, "team_id": 2},
	])
	var ts = stage.get("team_support")
	expect(ts != null and bool(ts.is_active()), "sample-minigame acquired active team_support from mpm-core")
	var fx_node = stage.call("spawn_hit_fx", Vector3(1.0, 0.5, 0.0))
	expect(fx_node != null, "sample-minigame spawned pooled FX from mpm-core fx_pool")
	var local_actor = stage.get("local_actor")
	expect(local_actor != null and local_actor.is_in_group(&"mpm_local_player") and bool(local_actor.get_meta(&"mpm_local_player", false)), "sample-minigame marks mpm_local_player")
	var synced: Dictionary = stage.call("compute_scores", {1: 3, 2: 1, 3: 2}, [1, 2]) as Dictionary
	expect(int(synced[1]) == 4 and int(synced[2]) == 4, "sample-minigame team score sync works")
	stage_parent.free()

	mg_mod.free()
	expect(not custom_map.has(slot_id), "sample-minigame unregisters slot on _exit_tree")

	# 4. Boot templates/tool
	var tool_script: GDScript = loader.compile(tool_dir.path_join("main.gd"))
	expect(tool_script != null, "templates/tool/main.gd compiles cleanly")
	var tool_mod: Node = tool_script.new() as Node
	root.add_child(tool_mod)
	tool_mod.call("_mod_init", loader)
	tool_mod.call("_mod_ready", loader)

	var lobby: Control = MockGameEnv.make_mock_lobby([1, 2, 3, 4])
	root.add_child(lobby)
	loader.trigger_lobby(lobby)
	await process_frame

	var panel = tool_mod.call("get_panel")
	expect(panel != null and is_instance_valid(panel), "sample-tool created lobby panel")
	expect(bool(Engine.get_meta(&"mpm_lobby_ui_coordinator_v2", false)), "sample-tool registered panel with mpm-core lobby_ui coordinator")

	tool_mod.call("emit_ping")
	expect(int(tool_mod.call("get_ping_count")) == 1, "sample-tool received its event_bus ping")

	tool_mod.free()
	var meta: Dictionary = Engine.get_meta(&"mpm_core") as Dictionary
	meta["event_bus"].emit_event("sample_tool.ping", {"source": "after_free"})

	# Cleanup
	for meta_key in ["_mpm_custom_minigames", "_mpm_custom_minigames_hub", "mpm_core", "mpm_team_party", "mpm_lobby_ui_coordinator_v2"]:
		if Engine.has_meta(meta_key):
			Engine.remove_meta(meta_key)
	lobby.free()
	core.free()
	loader.clear()

	MockGameEnv.cleanup_uids([
		"res://main.gd",
		"res://event_bus.gd",
		"res://locale_utils.gd",
		"res://lobby_ui_coordinator.gd",
		"res://minigame_sdk.gd",
		"res://fx_pool.gd",
		"res://hook_chain.gd",
		"res://team_support.gd",
		mock_loader_path,
		mock_env_path,
		(get_script() as Script).resource_path,
	])

	if _failed:
		quit(1)
		return
	print("Template smoke checks passed")
	quit(0)
