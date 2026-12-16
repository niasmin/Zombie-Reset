class_name Game
extends Node3D
## Main controller: chapter menu, fixed-step rules, input from keyboard,
## mouse, gamepad and touch, third-person camera, and win/lose panels.

const STEP := 1.0 / 60
const SAVE := "user://progress.json"
const KEYS := {
	KEY_SPACE: "jump", KEY_C: "sneak", KEY_J: "attack", KEY_F: "use",
	KEY_R: "power", KEY_E: "parry", KEY_Q: "lock", KEY_SHIFT: "dodge",
}
const PAD := {
	JOY_BUTTON_A: "attack", JOY_BUTTON_B: "dodge", JOY_BUTTON_X: "use",
	JOY_BUTTON_Y: "parry", JOY_BUTTON_LEFT_SHOULDER: "lock", JOY_BUTTON_RIGHT_SHOULDER: "power",
	JOY_BUTTON_LEFT_STICK: "sneak", JOY_BUTTON_RIGHT_STICK: "lock",
}

var quests: Array
var text: Dictionary
var ch := 0
var unlocked := 1
var w: Dictionary
var p: Dictionary
var playing := false
var lock := ""
var yaw := 0.0
var pitch := 0.135
var cam_dist := 3.5
var shake := 0.0
var queue: Array = []
var acc := 0.0
var anim := 0.0
var touch_mode := false
var seen := 0
var tip_text := ""
var tip_time := 0.0
var camera: Camera3D
var stage: Stage
var actors := {}
var hud: Hud
var ui: CanvasLayer
var panel: PanelContainer
var _drag := -1


func _ready() -> void:
	quests = JSON.parse_string(FileAccess.get_file_as_string("res://data/quests.json"))
	text = JSON.parse_string(FileAccess.get_file_as_string("res://data/text.json"))
	touch_mode = touch_mode or DisplayServer.is_touchscreen_available() or OS.has_feature("mobile") or OS.has_feature("web_android") or OS.has_feature("web_ios")
	if FileAccess.file_exists(SAVE):
		var saved = JSON.parse_string(FileAccess.get_file_as_string(SAVE))
		if saved is Dictionary:
			unlocked = clampi(int(saved.get("unlocked", 1)), 1, 20)
	var theme := Theme.new()
	theme.default_font = load("res://assets/regular.ttf")
	theme.default_font_size = 18
	ui = CanvasLayer.new()
	add_child(ui)
	var root := Control.new()
	root.set_anchors_preset(Control.PRESET_FULL_RECT)
	root.theme = theme
	root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	ui.add_child(root)
	camera = Camera3D.new()
	camera.fov = 62
	camera.far = 200
	add_child(camera)
	var args := OS.get_cmdline_user_args()
	if args.size() and args[0].is_valid_int():
		start(int(args[0]) - 1)
	else:
		menu()


func _ui_root() -> Control:
	return ui.get_child(0)


# --- panels ------------------------------------------------------------------

func _panel(title: String, body: String) -> VBoxContainer:
	if panel:
		panel.queue_free()
	panel = PanelContainer.new()
	var style := StyleBoxFlat.new()
	style.bg_color = Color(0.03, 0.05, 0.07, 0.92)
	style.set_corner_radius_all(14)
	style.set_content_margin_all(26)
	style.border_color = Color(0.78, 1, 0.24, 0.35)
	style.set_border_width_all(1)
	panel.add_theme_stylebox_override("panel", style)
	panel.set_anchors_preset(Control.PRESET_CENTER)
	panel.grow_horizontal = Control.GROW_DIRECTION_BOTH
	panel.grow_vertical = Control.GROW_DIRECTION_BOTH
	panel.custom_minimum_size = Vector2(560, 0)
	_ui_root().add_child(panel)
	var box := VBoxContainer.new()
	box.add_theme_constant_override("separation", 12)
	panel.add_child(box)
	var t := Label.new()
	t.text = title
	t.add_theme_font_override("font", load("res://assets/bold.ttf"))
	t.add_theme_font_size_override("font_size", 30)
	t.add_theme_color_override("font_color", Hud.LIME)
	box.add_child(t)
	if body:
		var b := Label.new()
		b.text = body
		b.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		b.custom_minimum_size = Vector2(500, 0)
		box.add_child(b)
	return box


func _button(box: Container, label: String, fn: Callable, enabled := true) -> Button:
	var b := Button.new()
	b.text = label
	b.custom_minimum_size = Vector2(0, 46)
	b.disabled = not enabled
	b.pressed.connect(fn)
	box.add_child(b)
	return b


func _close_panel() -> void:
	if panel:
		panel.queue_free()
		panel = null


func menu() -> void:
	playing = false
	get_tree().paused = false
	_clear_level()
	camera.position = Vector3(0, 6, 26)
	camera.look_at(Vector3(0, 2, 0))
	var box := _panel("RESET 3D", "ภารกิจ 20 บทกลางเมืองที่ซอมบี้ยึด  เลือกบทที่จะเล่น")
	var grid := GridContainer.new()
	grid.columns = 5
	grid.add_theme_constant_override("h_separation", 8)
	grid.add_theme_constant_override("v_separation", 8)
	box.add_child(grid)
	var first: Button
	for i in 20:
		var b := _button(grid, Sim.pad(i + 1), start.bind(i), i < unlocked)
		b.custom_minimum_size = Vector2(96, 52)
		b.tooltip_text = quests[i].title
		if i == unlocked - 1:
			first = b
	var help := Label.new()
	help.text = "WASD เดิน  เมาส์หมุนกล้อง  J/คลิก ตี  Shift หลบ  E สวน  F ใช้  Space กระโดด  C ย่อง  Q ล็อก  R พลัง\nจอย: A ตี  B หลบ  Y สวน  X ใช้  RB พลัง  LB ล็อก"
	help.add_theme_font_size_override("font_size", 14)
	help.add_theme_color_override("font_color", Color(1, 1, 1, 0.65))
	box.add_child(help)
	if first:
		first.grab_focus.call_deferred()


func _clear_level() -> void:
	if stage:
		stage.queue_free()
		stage = null
	for a in actors.values():
		a.queue_free()
	actors.clear()
	if hud:
		hud.queue_free()
		hud = null


func start(i: int) -> void:
	_close_panel()
	_clear_level()
	ch = i
	w = Sim.world(ch, quests[ch])
	p = Sim.hero("a", "player")
	w.heroes.append(p)
	stage = Stage.new()
	add_child(stage)
	stage.build(w, touch_mode)
	_actor(p, "hero")
	for m in w.enemies:
		_actor(m, m.type)
	hud = Hud.new()
	hud.game = self
	_ui_root().add_child(hud)
	hud.build(touch_mode)
	hud.action_pressed.connect(action)
	hud.pause_pressed.connect(pause)
	lock = ""
	yaw = 0.0
	pitch = 0.135
	cam_dist = 3.5
	anim = 0.0
	acc = 0.0
	seen = 0
	queue.clear()
	playing = true
	get_tree().paused = false
	say(text.briefs[ch], 5)
	if not touch_mode:
		Input.mouse_mode = Input.MOUSE_MODE_CAPTURED


func _actor(a: Dictionary, type: String) -> void:
	var n := Actor.new()
	n.setup(type)
	add_child(n)
	actors[a.id] = n


func pause() -> void:
	if not playing or w.over:
		return
	playing = false
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	var box := _panel("หยุดเกม", quests[ch].title)
	var cont := _button(box, "เล่นต่อ", resume)
	_button(box, "เริ่มบทนี้ใหม่", start.bind(ch))
	_button(box, "กลับไปเลือกบท", menu)
	cont.grab_focus.call_deferred()


func resume() -> void:
	_close_panel()
	playing = true
	if not touch_mode:
		Input.mouse_mode = Input.MOUSE_MODE_CAPTURED


func _finish() -> void:
	playing = false
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	var win: bool = w.over == "win"
	if win:
		unlocked = maxi(unlocked, mini(20, ch + 2))
		var f := FileAccess.open(SAVE, FileAccess.WRITE)
		if f:
			f.store_string(JSON.stringify({"unlocked": unlocked}))
	var box := _panel("ภารกิจสำเร็จ" if win else "ภารกิจล้มเหลว",
		("บท %s ผ่านแล้ว" % Sim.pad(ch + 1)) if win else "ลองอีกครั้ง ใช้การหลบและสวนกลับตอนเห็นประกายเตือน")
	var next := _button(box, ("ไปบทต่อไป" if ch < 19 else "เล่นบทสุดท้ายอีกครั้ง") if win else "ลองอีกครั้ง",
		start.bind(mini(19, ch + 1) if win else ch))
	_button(box, "กลับไปเลือกบท", menu)
	next.grab_focus.call_deferred()


func say(t: String, secs := 2.4) -> void:
	tip_text = t
	tip_time = secs


# --- input -------------------------------------------------------------------

func action(a: String) -> void:
	if not playing or w.over:
		return
	if a == "lock":
		var target = Sim.nearby(p, w.enemies, 25, func(m): return m.hp > 0)
		lock = "" if lock or not target else target.id
		return
	queue.append(a)


func _unhandled_input(e: InputEvent) -> void:
	if hud and hud.touch_event(e):
		return
	if e is InputEventKey and e.pressed and not e.echo:
		if e.keycode == KEY_ESCAPE:
			pause() if playing else (resume() if hud and not w.over else null)
			return
		if KEYS.has(e.keycode):
			action(KEYS[e.keycode])
	elif e is InputEventJoypadButton and e.pressed:
		if e.button_index == JOY_BUTTON_START:
			pause() if playing else (resume() if hud and not w.over else null)
		elif PAD.has(e.button_index):
			action(PAD[e.button_index])
	elif e is InputEventJoypadMotion and e.axis == JOY_AXIS_TRIGGER_RIGHT and e.axis_value > 0.6:
		action("attack")
	elif e is InputEventMouseButton and e.pressed and playing:
		if Input.mouse_mode != Input.MOUSE_MODE_CAPTURED and not touch_mode:
			Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
		elif e.button_index == MOUSE_BUTTON_LEFT:
			action("attack")
		elif e.button_index == MOUSE_BUTTON_RIGHT:
			action("parry")
	elif e is InputEventMouseMotion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
		_turn(e.relative)
	elif e is InputEventScreenTouch:
		_drag = e.index if e.pressed else (-1 if e.index == _drag else _drag)
	elif e is InputEventScreenDrag and e.index == _drag:
		_turn(e.relative * 1.4)


func _turn(d: Vector2) -> void:
	lock = ""
	yaw += d.x * 0.006
	pitch = clampf(pitch + d.y * 0.004, -0.12, 0.86)


func _controls(dt: float) -> Dictionary:
	var v := Vector2(
		Input.get_joy_axis(0, JOY_AXIS_LEFT_X), Input.get_joy_axis(0, JOY_AXIS_LEFT_Y))
	if v.length() < 0.18:
		v = Vector2.ZERO
	var look := Vector2(Input.get_joy_axis(0, JOY_AXIS_RIGHT_X), Input.get_joy_axis(0, JOY_AXIS_RIGHT_Y))
	if look.length() > 0.18:
		lock = ""
		yaw += look.x * 2.6 * dt
		pitch = clampf(pitch + look.y * 1.5 * dt, -0.12, 0.86)
	v.x += float(Input.is_key_pressed(KEY_D)) - float(Input.is_key_pressed(KEY_A))
	v.y += float(Input.is_key_pressed(KEY_S)) - float(Input.is_key_pressed(KEY_W))
	if hud:
		v += hud.stick
	v = v.limit_length(1.0)
	var out := {
		"x": v.x * cos(yaw) - v.y * sin(yaw),
		"z": v.x * sin(yaw) + v.y * cos(yaw),
		"yaw": Sim.delta(0, yaw),
		"lock": lock,
		"actions": queue.duplicate(),
	}
	queue.clear()
	return out


# --- loop --------------------------------------------------------------------

func _process(dt: float) -> void:
	if not hud:
		return
	if playing:
		dt = minf(dt, 0.1)
		anim += dt
		acc += dt
		var input := _controls(dt)
		while acc >= STEP:
			Sim.step(w, {"a": input}, STEP)
			input.actions = []
			acc -= STEP
		_events()
		if w.over:
			_finish()
		tip_time -= dt
		if tip_time <= 0:
			tip_text = _hint()
	for a in [p] + w.enemies:
		var n: Actor = actors[a.id]
		n.position = Vector3(a.x, a.y, a.z)
		n.rotation.y = -a.yaw
		n.pose(a, dt if playing else 0.0)
	for i in w.items.size():
		stage.item_nodes[i].visible = not w.items[i].done
	_camera(dt)
	hud.refresh(text.names, tip_text)


func _events() -> void:
	for e in w.events:
		if e.id <= seen:
			continue
		seen = e.id
		match e.k:
			"hit", "blast", "silent", "air", "quake", "pulse":
				shake = maxf(shake, 0.12 if e.k == "hit" else 0.3)
			"hurt":
				if e.who == p.id:
					shake = 0.35
			"counter":
				say("สวนกลับ!", 1.0)
				shake = 0.25
			"take":
				say("เก็บแล้ว", 1.2)


func _hint() -> String:
	if p.hp <= 0:
		return ""
	var near_warn = w.enemies.any(func(m): return m.hp > 0 and m.wind > 0 and m.wind < 0.48 and Sim.dist(p, m) < 4.2)
	if near_warn:
		return "แตะ “สวน!”" if touch_mode else "กด E / Y เพื่อสวนกลับ"
	var opt = Sim.special(w, p)
	if opt:
		var label: String = {"silent": "ลอบจู่โจม", "air": "จู่โจมจากบน", "take": "เก็บ"}[opt.kind]
		return label if touch_mode else "F / X  " + label
	return ""


func _camera(dt: float) -> void:
	var target = null
	for m in w.enemies:
		if m.id == lock and m.hp > 0:
			target = m
	if target == null:
		lock = ""
	else:
		yaw += Sim.delta(yaw, Sim.angle(p, target)) * minf(1, dt * 9)
		pitch += (0.27 - pitch) * dt * 5
	var size := get_viewport().get_visible_rect().size
	var tall := size.x < size.y
	var shoulder := 0.43 if tall else 0.85
	var pivot = Vector3(p.x + shoulder * cos(yaw), p.y + (1.04 if p.sneak else 1.31), p.z + shoulder * sin(yaw))
	var dir := Vector3(-sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch))
	var length := 4.7 if target else (4.45 if tall else 3.54)
	var a := 0.45
	while a < length:
		var at = pivot + dir * a
		if not Sim.area(w, at.x, at.z, 1.1, 2) or Sim.floor_at(w.blocks, {"x": at.x, "z": at.z}, 0.16) > at.y - 0.14:
			length = maxf(0.45, a - 0.14)
			break
		a += 0.18
	cam_dist = minf(length, cam_dist + dt * 6)
	camera.position = pivot + dir * cam_dist
	if shake > 0:
		camera.position += Vector3(randf() - 0.5, randf() - 0.5, 0) * shake
		shake = maxf(0, shake - dt * 0.96)
	camera.look_at(pivot)
