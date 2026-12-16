class_name Actor
extends Node3D
## A jointed figure animated from the rules' state each frame: walking, combos,
## dodging, sneaking, climbing, winding up an attack, getting hit and falling.
## A first, simpler stand-in for the detailed characters in action/actor.js.

var kind := "hero"
var hips: Node3D
var torso: Node3D
var head: Node3D
var arms: Array[Node3D] = []
var forearms: Array[Node3D] = []
var legs: Array[Node3D] = []
var shins: Array[Node3D] = []
var glow: StandardMaterial3D
var phase := 0.0


static func palette(kind: String) -> Dictionary:
	match kind:
		"hero":
			return {"coat": Color("1b2029"), "pants": Color("23262e"), "skin": Color("e7b896"), "hair": Color("14161c"), "accent": Color("c8ff3d"), "scale": 1.0}
		"elite":
			return {"coat": Color("824135"), "pants": Color("3b2a26"), "skin": Color("8da68a"), "hair": Color("35443e"), "accent": Color("ff8c4a"), "scale": 1.22}
		"boss":
			return {"coat": Color("642986"), "pants": Color("2d1838"), "skin": Color("a57aca"), "hair": Color("32174c"), "accent": Color("e966ff"), "scale": 1.9}
	return {"coat": Color("4b554d"), "pants": Color("2f3330"), "skin": Color("8da68a"), "hair": Color("35443e"), "accent": Color("a8eb69"), "scale": 1.0}


func setup(type: String) -> void:
	kind = type
	var c := palette(type)
	scale = Vector3.ONE * c.scale
	glow = StandardMaterial3D.new()
	glow.albedo_color = c.accent
	glow.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	hips = _joint(self, Vector3(0, 0.95, 0))
	torso = _joint(hips, Vector3(0, 0.05, 0))
	_part(torso, c.coat, Vector3(0, 0.3, 0), Vector3(0.5, 0.6, 0.28))
	_part(torso, glow, Vector3(0.12, 0.38, -0.145), Vector3(0.05, 0.22, 0.02))
	head = _joint(torso, Vector3(0, 0.66, 0))
	_part(head, c.skin, Vector3(0, 0.13, 0), Vector3(0.26, 0.28, 0.26))
	_part(head, c.hair, Vector3(0, 0.27, 0.03), Vector3(0.29, 0.1, 0.3))
	var eye := StandardMaterial3D.new()
	eye.albedo_color = Color("fc4634") if type != "hero" else Color("f0f4ff")
	eye.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	for s in [-1, 1]:
		_part(head, eye, Vector3(s * 0.06, 0.15, -0.131), Vector3(0.05, 0.03, 0.01))
		var arm := _joint(torso, Vector3(s * 0.31, 0.55, 0))
		_part(arm, c.coat, Vector3(0, -0.15, 0), Vector3(0.14, 0.32, 0.14))
		var fore := _joint(arm, Vector3(0, -0.3, 0))
		_part(fore, c.coat, Vector3(0, -0.13, 0), Vector3(0.12, 0.28, 0.12))
		_part(fore, c.skin, Vector3(0, -0.3, 0), Vector3(0.1, 0.1, 0.1))
		arms.append(arm)
		forearms.append(fore)
		var leg := _joint(hips, Vector3(s * 0.13, 0, 0))
		_part(leg, c.pants, Vector3(0, -0.22, 0), Vector3(0.18, 0.46, 0.18))
		var shin := _joint(leg, Vector3(0, -0.45, 0))
		_part(shin, c.pants, Vector3(0, -0.2, 0), Vector3(0.16, 0.42, 0.16))
		_part(shin, Color("101216"), Vector3(0, -0.44, -0.05), Vector3(0.17, 0.1, 0.28))
		legs.append(leg)
		shins.append(shin)
	if type == "boss" or type == "elite":
		for s in [-1, 1]:
			_part(torso, glow, Vector3(s * 0.3, 0.72, 0), Vector3(0.08, 0.3, 0.08)).rotation.z = -s * 0.4
	var shadow := MeshInstance3D.new()
	var disc := CylinderMesh.new()
	disc.top_radius = 0.42
	disc.bottom_radius = 0.42
	disc.height = 0.01
	shadow.mesh = disc
	var sm := StandardMaterial3D.new()
	sm.albedo_color = Color(0, 0, 0, 0.35)
	sm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	sm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	shadow.material_override = sm
	shadow.position.y = 0.02
	shadow.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(shadow)


func _joint(parent: Node3D, pos: Vector3) -> Node3D:
	var j := Node3D.new()
	j.position = pos
	parent.add_child(j)
	return j


func _part(parent: Node3D, look, pos: Vector3, size: Vector3) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var mesh := BoxMesh.new()
	mesh.size = size
	mi.mesh = mesh
	if look is Material:
		mi.material_override = look
	else:
		var m := StandardMaterial3D.new()
		m.albedo_color = look
		m.roughness = 0.8
		mi.material_override = m
	mi.position = pos
	parent.add_child(mi)
	return mi


## Pose the figure from one hero or enemy record of the rules.
func pose(a: Dictionary, dt: float) -> void:
	position = Vector3(a.x, a.y, a.z)
	# The rules measure yaw clockwise from -z; Godot turns counter-clockwise.
	rotation.y = -a.yaw
	var run: float = a.get("run", 0.0)
	phase += dt * (4 + run * 9)
	var swing := sin(phase) * run
	hips.position.y = 0.95 + absf(cos(phase)) * 0.05 * run
	hips.rotation = Vector3.ZERO
	torso.rotation = Vector3(-0.12 * run, 0, 0)
	for i in 2:
		var s := 1 if i == 0 else -1
		legs[i].rotation = Vector3(swing * 0.8 * s, 0, 0)
		shins[i].rotation = Vector3(-maxf(0, -swing * s) * 1.1, 0, 0)
		arms[i].rotation = Vector3(-swing * 0.7 * s, 0, s * 0.08)
		forearms[i].rotation = Vector3(0.35, 0, 0)
	var dead: bool = a.hp <= 0
	if a.get("sneak", false):
		hips.position.y = 0.72
		torso.rotation.x = -0.5
		for i in 2:
			legs[i].rotation.x += 0.7
			shins[i].rotation.x -= 1.1
	if a.get("swing", 0.0) > 0:
		# Wind back, then cut across; the third hit is a two-handed overhead blow.
		var u: float = 1.0 - a.swing / (0.52 if a.get("combo", 1) == 3 else 0.34)
		var cut := sin(clampf(u, 0, 1) * PI)
		if a.get("combo", 1) == 3:
			for i in 2:
				arms[i].rotation = Vector3(2.9 - clampf(u, 0, 1) * 1.9, 0, 0)
		else:
			var r = 0 if a.get("combo", 1) == 1 else 1
			arms[r].rotation = Vector3(1.4 + cut * 0.3, (cut - 0.5) * 2.4 * (1 if r == 0 else -1), 0)
		torso.rotation.y = (cut - 0.5) * 0.7
	if a.get("dash", 0.0) > 0:
		torso.rotation.x = -0.75
		hips.position.y = 0.7
	if a.get("guard", 0.0) > 0:
		for i in 2:
			arms[i].rotation = Vector3(1.5, 0, (0.9 if i == 0 else -0.9))
	if a.get("climb", 0.0) > 0:
		for i in 2:
			arms[i].rotation.x = 2.8
	if a.get("wind", 0.0) > 0:
		# Raised arms and a bright glint mark an attack that can be countered.
		var ready: bool = a.wind < 0.48
		for i in 2:
			arms[i].rotation = Vector3(2.7, 0, (0.4 if i == 0 else -0.4))
		torso.rotation.x = 0.25
		glow.albedo_color = Color("ffe255") if ready else Color("ff8958")
	elif kind != "hero":
		glow.albedo_color = palette(kind).accent
	if a.get("stun", 0.0) > 0:
		torso.rotation.x = 0.4
	if dead:
		var k = clampf(1.0 - a.get("dead", 0.0) / 1.4, 0, 1) if kind != "hero" else 1.0
		rotation.x = -PI / 2 * minf(1, k * 3)
		position.y = a.y + 0.25 - maxf(0, k - 0.6) * 0.8
		visible = kind == "hero" or a.get("dead", 0.0) > 0
	else:
		rotation.x = 0
		visible = true
	# Flicker while invulnerable after a hit.
	if kind == "hero" and a.get("inv", 0.0) > 0 and a.get("stun", 0.0) > 0:
		visible = int(a.inv * 30) % 2 == 0
