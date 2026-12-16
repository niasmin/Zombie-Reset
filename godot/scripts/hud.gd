class_name Hud
extends Control
## In-game overlay: mission, health and energy, tips, enemy health bars and
## warnings, the minimap, and touch controls on phones and tablets.

signal action_pressed(name: String)
signal pause_pressed

var game  # the Game node; untyped to avoid a cyclic class reference
var mission: Label
var goal: Label
var hp_label: Label
var stance: Label
var health: ColorRect
var energy: ColorRect
var tip: Label
var touch: Control
var stick_base: Control
var stick_knob: Control
var smart: Button
var sneak_button: Button
var stick := Vector2.ZERO
var _stick_finger := -1
const LIME := Color("c8ff3d")
const SHADES := {
	"crate": Color("7a6545"), "truck": Color("7d838c"), "roof": Color("a9aeb5"),
	"car": Color("4b5966"), "tent": Color("6f7d55"), "barrel": Color("e0803b"),
}


func _init() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE


func build(touch_mode: bool) -> void:
	var panel := VBoxContainer.new()
	panel.position = Vector2(48, 36)
	panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(panel)
	mission = _label(panel, "", 14, LIME)
	var title := _label(panel, "", 26, Color.WHITE, true)
	title.name = "Title"
	goal = _label(panel, "", 17, Color("e8edf2"))
	var status := VBoxContainer.new()
	status.anchor_top = 1
	status.anchor_bottom = 1
	status.position = Vector2(48, -92)
	status.custom_minimum_size = Vector2(330, 0)
	status.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(status)
	var row := HBoxContainer.new()
	status.add_child(row)
	hp_label = _label(row, "", 18, Color.WHITE, true)
	hp_label.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	stance = _label(row, "", 15, LIME)
	health = _bar(status, Color("c8ff3d"), 9)
	energy = _bar(status, Color("63d9f5"), 5)
	tip = _label(self, "", 18, Color.WHITE)
	tip.anchor_left = 0.5
	tip.anchor_right = 0.5
	tip.anchor_top = 0.76
	tip.anchor_bottom = 0.76
	tip.grow_horizontal = Control.GROW_DIRECTION_BOTH
	tip.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	var pause := Button.new()
	pause.text = "II"
	pause.focus_mode = Control.FOCUS_NONE
	pause.custom_minimum_size = Vector2(52, 52)
	pause.anchor_left = 1
	pause.anchor_right = 1
	pause.position = Vector2(-96, 30)
	pause.pressed.connect(func(): pause_pressed.emit())
	add_child(pause)
	if touch_mode:
		_build_touch()


func _label(parent: Control, text: String, size: int, color: Color, bold := false) -> Label:
	var l := Label.new()
	l.text = text
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", color)
	l.add_theme_color_override("font_shadow_color", Color(0, 0, 0, 0.8))
	l.add_theme_constant_override("shadow_offset_y", 2)
	if bold:
		l.add_theme_font_override("font", load("res://assets/bold.ttf"))
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	parent.add_child(l)
	return l


func _bar(parent: Control, color: Color, height: int) -> ColorRect:
	var back := ColorRect.new()
	back.color = Color(0.04, 0.06, 0.09, 0.8)
	back.custom_minimum_size = Vector2(330, height)
	back.mouse_filter = Control.MOUSE_FILTER_IGNORE
	parent.add_child(back)
	var fill := ColorRect.new()
	fill.color = color
	fill.size = Vector2(330, height)
	fill.mouse_filter = Control.MOUSE_FILTER_IGNORE
	back.add_child(fill)
	return fill


## Simple phone layout: big attack, dodge, jump, sneak and one smart button
## that appears only when it helps (counter, takedown or pickup, full power).
func _build_touch() -> void:
	touch = Control.new()
	touch.set_anchors_preset(Control.PRESET_FULL_RECT)
	touch.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(touch)
	stick_base = Panel.new()
	stick_base.size = Vector2(150, 150)
	stick_base.anchor_top = 1
	stick_base.anchor_bottom = 1
	stick_base.position = Vector2(60, -280)
	stick_base.mouse_filter = Control.MOUSE_FILTER_IGNORE
	stick_base.add_theme_stylebox_override("panel", _round(Color(0.08, 0.13, 0.16, 0.45), 75, Color(1, 1, 1, 0.5)))
	touch.add_child(stick_base)
	stick_knob = Panel.new()
	stick_knob.size = Vector2(64, 64)
	stick_knob.position = Vector2(43, 43)
	stick_knob.mouse_filter = Control.MOUSE_FILTER_IGNORE
	stick_knob.add_theme_stylebox_override("panel", _round(Color(1, 1, 1, 0.75), 32))
	stick_base.add_child(stick_knob)
	_touch_button("ตี", "attack", Vector2(-150, -160), 120, LIME, Color("142306"))
	_touch_button("หลบ", "dodge", Vector2(-250, -120), 84)
	_touch_button("กระโดด", "jump", Vector2(-140, -270), 84)
	sneak_button = _touch_button("ย่อง", "sneak", Vector2(-330, -100), 64)
	smart = _touch_button("", "", Vector2(-260, -240), 92, Color.WHITE, Color("142306"))
	smart.visible = false


func _round(color: Color, radius: int, border := Color(0, 0, 0, 0)) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = color
	s.set_corner_radius_all(radius)
	if border.a > 0:
		s.border_color = border
		s.set_border_width_all(2)
	return s


func _touch_button(text: String, action: String, pos: Vector2, size: int, bg := Color(0.05, 0.07, 0.1, 0.7), fg := Color.WHITE) -> Button:
	var b := Button.new()
	b.text = text
	b.focus_mode = Control.FOCUS_NONE
	b.anchor_left = 1
	b.anchor_right = 1
	b.anchor_top = 1
	b.anchor_bottom = 1
	b.position = pos
	b.size = Vector2(size, size)
	b.add_theme_font_size_override("font_size", int(size * 0.24))
	b.add_theme_color_override("font_color", fg)
	b.add_theme_color_override("font_pressed_color", fg)
	for state in ["normal", "hover", "pressed", "focus"]:
		b.add_theme_stylebox_override(state, _round(bg, size / 2, Color(1, 1, 1, 0.25)))
	b.set_meta("action", action)
	b.button_down.connect(func():
		var a: String = b.get_meta("action")
		if a:
			action_pressed.emit(a))
	touch.add_child(b)
	return b


## Left side of the screen drives the virtual stick.
func touch_event(e: InputEvent) -> bool:
	if not touch:
		return false
	if e is InputEventScreenTouch:
		if e.pressed and e.position.x < size.x * 0.4 and e.position.y > size.y * 0.35 and _stick_finger < 0:
			_stick_finger = e.index
			stick_base.global_position = e.position - stick_base.size / 2
			_move_stick(e.position)
			return true
		if not e.pressed and e.index == _stick_finger:
			_stick_finger = -1
			stick = Vector2.ZERO
			stick_knob.position = Vector2(43, 43)
			return true
	if e is InputEventScreenDrag and e.index == _stick_finger:
		_move_stick(e.position)
		return true
	return false


func _move_stick(at: Vector2) -> void:
	var c := stick_base.global_position + stick_base.size / 2
	var v := (at - c) / 60.0
	stick = v.limit_length(1.0)
	stick_knob.position = Vector2(43, 43) + stick * 50


func refresh(names: Dictionary, tip_text: String) -> void:
	var w: Dictionary = game.w
	var p: Dictionary = game.p
	mission.text = "CHAPTER  %s  /  20" % Sim.pad(w.ch + 1)
	(get_child(0).get_node("Title") as Label).text = w.q.title
	goal.text = "%s   %d / %d" % [names[w.q.kind], mini(w.n, w.q.count), w.q.count]
	hp_label.text = "%d / %d" % [p.hp, p.max]
	health.size.x = 330.0 * p.hp / p.max
	energy.size.x = 330.0 * p.energy / 100
	stance.text = "พลังแกนพร้อม" if p.energy >= 100 else ("ย่อง" if p.sneak else ("ตั้งรับ" if p.guard > 0 else ("ล็อกเป้า" if game.lock else "")))
	tip.text = tip_text
	if touch:
		_refresh_smart(w, p)
		sneak_button.modulate = LIME if p.sneak else Color.WHITE
	queue_redraw()


func _refresh_smart(w: Dictionary, p: Dictionary) -> void:
	var pick := []
	if p.hp > 0:
		var counter = w.enemies.any(func(m): return m.hp > 0 and m.wind > 0 and m.wind < 0.48 and Sim.dist(p, m) < 4.2)
		var opt = Sim.special(w, p)
		if counter:
			pick = ["parry", "สวน!", Color("ffd84a")]
		elif opt:
			pick = ["use", {"silent": "ลอบจู่โจม", "air": "จู่โจมจากบน", "take": "เก็บ"}[opt.kind], Color("f4fff0")]
		elif p.energy >= 100:
			pick = ["power", "พลัง", Color("63d9f5")]
	smart.visible = not pick.is_empty()
	if pick:
		smart.set_meta("action", pick[0])
		smart.text = pick[1]
		for state in ["normal", "hover", "pressed", "focus"]:
			smart.add_theme_stylebox_override(state, _round(pick[2], 46, Color.WHITE))
		smart.scale = Vector2.ONE * (1.0 + 0.06 * sin(Time.get_ticks_msec() / 110.0))


func _draw() -> void:
	if not game or not game.playing:
		return
	var cam: Camera3D = game.camera
	var w: Dictionary = game.w
	var p: Dictionary = game.p
	var font: Font = load("res://assets/bold.ttf")
	for a in w.enemies:
		if a.hp <= 0:
			continue
		var top = Vector3(a.x, a.y + (4.0 if a.type == "boss" else (2.76 if a.type == "elite" else 2.13)), a.z)
		if cam.is_position_behind(top) or Sim.dist(p, a) > 21:
			continue
		var s := cam.unproject_position(top)
		var l = 114.0 if a.type == "boss" else clampf(540 / (Sim.dist(p, a) + 3), 32, 75)
		if a.alert or a.hp < a.max or a.id == game.lock or a.type == "boss":
			draw_rect(Rect2(s.x - l / 2, s.y, l, 5), Color(0.04, 0.06, 0.09, 0.87))
			draw_rect(Rect2(s.x - l / 2, s.y, l * a.hp / a.max, 4), Color("ffbf52") if a.wind > 0 else Color("ee6555"))
		var mark := ""
		var col := Color.WHITE
		if a.wind > 0:
			mark = "สวนกลับ!" if a.wind < 0.48 else "!"
			col = Color("ffe255") if a.wind < 0.48 else Color("ff8958")
		elif a.id == game.lock:
			mark = "◎"
		elif a.alert:
			mark = "!"
			col = Color("ff9351")
		if mark:
			draw_string_outline(font, s + Vector2(-40, -8), mark, HORIZONTAL_ALIGNMENT_CENTER, 80, 18, 4, Color(0.04, 0.06, 0.09, 0.8))
			draw_string(font, s + Vector2(-40, -8), mark, HORIZONTAL_ALIGNMENT_CENTER, 80, 18, col)
	for a in w.items:
		if a.done:
			continue
		var at = Vector3(a.x, a.y + 1.68, a.z)
		if cam.is_position_behind(at):
			continue
		var s := cam.unproject_position(at)
		var t := "◆ %d ม." % roundi(Sim.dist(p, a))
		draw_string_outline(font, s + Vector2(-50, 0), t, HORIZONTAL_ALIGNMENT_CENTER, 100, 16, 4, Color(0.04, 0.06, 0.09, 0.8))
		draw_string(font, s + Vector2(-50, 0), t, HORIZONTAL_ALIGNMENT_CENTER, 100, 16, Color("dbff6b"))
	_minimap(w, p)


## North-up map of the street: forward (toward the far gate) is up.
func _minimap(w: Dictionary, p: Dictionary) -> void:
	var map_size := 120.0 if touch else 160.0
	var left = 31.5 if w.alleys.any(func(a): return a.side < 0) else 17.0
	var right = 31.5 if w.alleys.any(func(a): return a.side > 0) else 17.0
	var k := map_size / maxf(left + right, 56)
	var mw = (left + right) * k
	var mh := 56 * k
	var o := Vector2(size.x - 44 - mw, 100)
	var at := func(x: float, z: float) -> Vector2: return o + Vector2((x + left) * k, (z + 32) * k)
	draw_rect(Rect2(o - Vector2(6, 6), Vector2(mw + 12, mh + 12)), Color(0.03, 0.06, 0.09, 0.8))
	draw_rect(Rect2(at.call(-16, -31), Vector2(32, 54) * k), Color("2b3642"))
	for a in w.alleys:
		draw_rect(Rect2(at.call(15.0 if a.side > 0 else -27.0, a.z - 3.2), Vector2(12, 6.4) * k), Color("2b3642"))
	for b in w.blocks:
		draw_rect(Rect2(at.call(b.x - b.w / 2, b.z - b.d / 2), Vector2(b.w, b.d) * k), SHADES.get(b.k, Color.GRAY))
	for a in w.items:
		if not a.done:
			var c: Vector2 = at.call(a.x, a.z)
			draw_colored_polygon(PackedVector2Array([c + Vector2(0, -4), c + Vector2(4, 0), c + Vector2(0, 4), c + Vector2(-4, 0)]), Color("dbff6b"))
	for a in w.enemies:
		if a.hp <= 0:
			continue
		var r = 4.6 if a.type == "boss" else (3.2 if a.type == "elite" else 2.3)
		var c: Vector2 = at.call(a.x, a.z)
		draw_circle(c, r, Color("ff5a3d") if a.alert else Color("c9877c"))
		if Sim.objective(w.q, a):
			draw_arc(c, r + 0.8, 0, TAU, 12, Color("dbff6b"), 1.3)
	var me: Vector2 = at.call(p.x, p.z)
	var yaw: float = game.yaw
	draw_colored_polygon(PackedVector2Array([me, me + Vector2.from_angle(yaw - PI / 2 - 0.55) * 18, me + Vector2.from_angle(yaw - PI / 2 + 0.55) * 18]), Color(1, 1, 1, 0.12))
	var f = Vector2.from_angle(p.yaw - PI / 2)
	var side := Vector2(-f.y, f.x)
	draw_colored_polygon(PackedVector2Array([me + f * 7, me - f * 4.5 + side * 4.5, me - f * 2.4, me - f * 4.5 - side * 4.5]), LIME)
