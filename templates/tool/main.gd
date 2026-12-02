extends Node

## Starter Lobby Tool Mod using MPM Core v0.2.0 (`lobby_ui`, `event_bus`, `locale`).

const MOD_ID := "sample-tool"
const LOBBY_SCRIPT := "res://scenes/lobby/scripts/lobby_scene.gd"
const EVENT_PING := "sample_tool.ping"

var _loader = null
var _panel: PanelContainer = null
var _status_label: Label = null
var _ping_count: int = 0
var _bus_cb: Callable = Callable()


func _get_core() -> Dictionary:
	if Engine.has_meta(&"mpm_core"):
		var raw = Engine.get_meta(&"mpm_core")
		if raw is Dictionary:
			return raw as Dictionary
	return {}


func _t(en: String, cn: String, tw: String) -> String:
	var core: Dictionary = _get_core()
	var loc = core.get("locale", null)
	if loc != null and loc.has_method("pick"):
		return str(loc.call("pick", en, cn, tw))
	return en


func _on_ping_event(payload: Dictionary) -> void:
	_ping_count += 1
	if _status_label != null and is_instance_valid(_status_label):
		var sender: String = str(payload.get("source", MOD_ID))
		_status_label.text = "%s (%d)" % [sender, _ping_count]


func emit_ping() -> void:
	var core: Dictionary = _get_core()
	var bus = core.get("event_bus", null)
	if bus != null and bus.has_method("emit_event"):
		bus.call("emit_event", EVENT_PING, {"source": MOD_ID})


func _on_lobby_entered(lobby: Node) -> void:
	if lobby == null or not is_instance_valid(lobby):
		return
	if _panel != null and is_instance_valid(_panel):
		_panel.free()
		_panel = null
		_status_label = null

	var panel := PanelContainer.new()
	panel.name = "SampleToolPanel"
	panel.custom_minimum_size = Vector2(220.0, 72.0)
	panel.offset_left = 24.0
	panel.offset_top = 24.0
	panel.offset_right = 244.0
	panel.offset_bottom = 96.0

	var box := VBoxContainer.new()
	panel.add_child(box)

	var title := Label.new()
	title.text = _t("Sample Tool", "示例工具", "範例工具")
	box.add_child(title)

	_status_label = Label.new()
	_status_label.text = _t("Ready", "就绪", "就緒")
	box.add_child(_status_label)

	lobby.add_child(panel)
	_panel = panel

	var core: Dictionary = _get_core()
	var lobby_ui = core.get("lobby_ui", null)
	if lobby_ui != null and lobby_ui.has_method("register_panel"):
		lobby_ui.call("register_panel", panel)


func get_panel() -> PanelContainer:
	return _panel


func get_ping_count() -> int:
	return _ping_count


func _mod_init(loader) -> void:
	_loader = loader
	if loader != null and loader.has_method("has_api") and not bool(loader.call("has_api", 2)):
		push_warning("[%s] requires MPM Loader API v2+" % MOD_ID)
		return
	var core: Dictionary = _get_core()
	var bus = core.get("event_bus", null)
	if bus != null and bus.has_method("on"):
		_bus_cb = Callable(self, "_on_ping_event")
		bus.call("on", EVENT_PING, _bus_cb)
	if loader != null and loader.has_method("on_scene_script"):
		loader.on_scene_script(LOBBY_SCRIPT, Callable(self, "_on_lobby_entered"))
	if loader != null and loader.has_method("note"):
		loader.note("%s: initialized" % MOD_ID)


func _mod_ready(loader) -> void:
	_loader = loader


func _exit_tree() -> void:
	var core: Dictionary = _get_core()
	var bus = core.get("event_bus", null)
	if bus != null and bus.has_method("off") and _bus_cb.is_valid():
		bus.call("off", EVENT_PING, _bus_cb)
	_bus_cb = Callable()
	if _panel != null and is_instance_valid(_panel):
		_panel.queue_free()
	_panel = null
	_status_label = null
	_loader = null
