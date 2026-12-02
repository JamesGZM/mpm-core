extends Node3D

## Minimal minigame stage demonstrating MPM Core `create_team_support()` and `create_fx_pool()`,
## with graceful FFA fallback when running standalone without MPM Core.

const MOD_ID := "sample-minigame"

var team_support = null
var fx_pool = null
var local_actor: Node3D = null


func _acquire_team_support():
	if Engine.has_meta(&"mpm_core"):
		var core: Dictionary = Engine.get_meta(&"mpm_core") as Dictionary
		var factory = core.get("create_team_support", Callable())
		if factory is Callable and (factory as Callable).is_valid():
			return (factory as Callable).call()
	if ResourceLoader.exists("res://mods_mpm_core/team_support.gd"):
		var ts_res = ResourceLoader.load("res://mods_mpm_core/team_support.gd")
		if ts_res is GDScript:
			return (ts_res as GDScript).new()
	return null


func _acquire_fx_pool():
	if Engine.has_meta(&"mpm_core"):
		var core: Dictionary = Engine.get_meta(&"mpm_core") as Dictionary
		var factory = core.get("create_fx_pool", Callable())
		if factory is Callable and (factory as Callable).is_valid():
			return (factory as Callable).call()
	return null


func setup_match(roster: Array) -> void:
	team_support = _acquire_team_support()
	if team_support != null and team_support.has_method("begin_match"):
		team_support.call("begin_match", self, roster)

	fx_pool = _acquire_fx_pool()
	if fx_pool != null and fx_pool.has_method("register_pool"):
		fx_pool.call("register_pool", "hit_spark", self, func() -> Node:
			return Node3D.new()
		, 4)
		fx_pool.call("warmup", "hit_spark")

	local_actor = Node3D.new()
	local_actor.name = "LocalActor"
	add_child(local_actor)
	mark_local_player(local_actor)


func spawn_hit_fx(pos: Vector3) -> Node:
	if fx_pool == null or not fx_pool.has_method("acquire"):
		return null
	var fx = fx_pool.call("acquire", "hit_spark", 0.35)
	if fx is Node3D:
		(fx as Node3D).position = pos
		return fx as Node
	return null


func compute_scores(raw_scores: Dictionary, alive_ids: Array) -> Dictionary:
	if team_support != null and team_support.has_method("sync_scores"):
		return team_support.call("sync_scores", raw_scores, alive_ids) as Dictionary
	return raw_scores.duplicate()


static func mark_local_player(actor: Node) -> void:
	if actor == null:
		return
	actor.add_to_group(&"mpm_local_player")
	actor.set_meta(&"mpm_local_player", true)


func _process(delta: float) -> void:
	if fx_pool != null and fx_pool.has_method("tick"):
		fx_pool.call("tick", delta)


func _exit_tree() -> void:
	if fx_pool != null and fx_pool.has_method("clear"):
		fx_pool.call("clear")
	fx_pool = null
	team_support = null
	local_actor = null
