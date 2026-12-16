class_name Stage
extends Node3D
## Builds the 3D street for one chapter from the rules' world: lighting, sky,
## buildings, side alleys, obstacles, props and pickups. Port of action/world.js.

var w: Dictionary
var look: String
var rng := RandomNumberGenerator.new()
var item_nodes: Array[Node3D] = []
var fires: Array[Node3D] = []
var rain: CPUParticles3D
var t := 0.0
var _mats := {}
var _models := {}


func build(world_state: Dictionary, mobile: bool) -> void:
	w = world_state
	look = Sim.scenery(w.ch)
	rng.seed = w.ch + 101
	_environment(mobile)
	_ground()
	_buildings()
	_gates()
	_blocks()
	_props()
	_items()
	if look == "city":
		_rain(500 if mobile else 1400)


func _process(dt: float) -> void:
	t += dt
	for i in item_nodes.size():
		var o := item_nodes[i]
		o.visible = not w.items[i].done
		o.rotation.y = t * 0.89
		o.position.y = w.items[i].y + 0.68 + sin(t * 2 + i) * 0.093
	for i in fires.size():
		var k := 0.85 + sin(t * 11 + i * 2) * 0.1 + sin(t * 23 + i) * 0.06
		fires[i].scale = Vector3(1, k * 1.1, 1)
		fires[i].rotation.y = t * 1.7 + i
		var light: OmniLight3D = fires[i].get_meta("light", null)
		if light:
			light.light_energy = 2.4 * k


# ---------- helpers ----------

func mat(color: Color, tex := "", scale := 0.25, glow := false) -> StandardMaterial3D:
	var key := "%s|%s|%s|%s" % [color.to_html(), tex, scale, glow]
	if _mats.has(key):
		return _mats[key]
	var m := StandardMaterial3D.new()
	m.albedo_color = color
	m.roughness = 0.85
	if tex:
		m.albedo_texture = load("res://assets/" + tex)
		m.uv1_triplanar = true
		m.uv1_world_triplanar = true
		m.uv1_scale = Vector3.ONE * scale
	if glow:
		m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	_mats[key] = m
	return m


func box(parent: Node3D, m: Material, pos: Vector3, size: Vector3, shadow := true) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var mesh := BoxMesh.new()
	mesh.size = size
	mi.mesh = mesh
	mi.material_override = m
	mi.position = pos
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if shadow else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(mi)
	return mi


func cylinder(parent: Node3D, m: Material, pos: Vector3, top: float, bottom: float, height: float, sides := 12) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var mesh := CylinderMesh.new()
	mesh.top_radius = top
	mesh.bottom_radius = bottom
	mesh.height = height
	mesh.radial_segments = sides
	mesh.rings = 1
	mi.mesh = mesh
	mi.material_override = m
	mi.position = pos
	parent.add_child(mi)
	return mi


## Places a model scaled to fill the given box, resting on the ground.
func model(name: String, pos: Vector3, size: Vector3, yaw := 0.0) -> Node3D:
	if not _models.has(name):
		_models[name] = load("res://assets/%s.glb" % name)
	var scene: PackedScene = _models[name]
	if not scene:
		return null
	var o: Node3D = scene.instantiate()
	var holder := Node3D.new()
	holder.add_child(o)
	add_child(holder)
	var bounds := _bounds(o)
	if bounds.size.x <= 0:
		return holder
	o.scale = size / bounds.size
	o.position = -Vector3(bounds.get_center().x * o.scale.x, bounds.position.y * o.scale.y, bounds.get_center().z * o.scale.z)
	holder.position = pos
	holder.rotation.y = yaw
	return holder


func _bounds(node: Node) -> AABB:
	var out := AABB()
	var first := true
	for mi in node.find_children("*", "MeshInstance3D", true, false):
		var b: AABB = (mi as MeshInstance3D).get_aabb()
		var xf: Transform3D = (mi as Node3D).transform
		var p := mi.get_parent()
		while p and p != node:
			if p is Node3D:
				xf = (p as Node3D).transform * xf
			p = p.get_parent()
		b = xf * b
		out = b if first else out.merge(b)
		first = false
	return out


func in_alley(side: int, z: float, pad := 0.0) -> bool:
	for a in w.alleys:
		if a.side == side and absf(a.z - z) < 4 + pad:
			return true
	return false


# ---------- pieces ----------

func _environment(mobile: bool) -> void:
	var env := Environment.new()
	var lab := look == "lab"
	var camp := look == "camp"
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color("1d2a43") if lab else (Color("161c2c") if camp else Color("e8a970"))
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color("8fb4e0") if lab else (Color("55648c") if camp else Color("b8ad9c"))
	env.ambient_light_energy = 0.9 if lab else (0.55 if camp else 0.75)
	env.fog_enabled = true
	env.fog_light_color = Color("283455") if lab else (Color("1c2233") if camp else Color("b8ae9e"))
	env.fog_density = 0.024 if lab else (0.022 if camp else 0.014)
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	env.glow_enabled = not mobile
	var we := WorldEnvironment.new()
	we.environment = env
	add_child(we)
	var sun := DirectionalLight3D.new()
	sun.light_color = Color("78baff") if lab else (Color("9db4ff") if camp else Color("ffe2b3"))
	sun.light_energy = 1.2 if lab else (0.55 if camp else 1.6)
	sun.shadow_enabled = true
	sun.directional_shadow_max_distance = 45.0
	add_child(sun)
	sun.look_at_from_position(Vector3(9, 19, -38) if not lab else Vector3(-8, 36, -19), Vector3.ZERO)
	if not lab:
		# A painted storm sky wrapped around the street, dimmed at night.
		var sky := MeshInstance3D.new()
		var mesh := CylinderMesh.new()
		mesh.top_radius = 130
		mesh.bottom_radius = 130
		mesh.height = 144
		mesh.cap_top = false
		mesh.cap_bottom = false
		mesh.radial_segments = 48
		sky.mesh = mesh
		var m := StandardMaterial3D.new()
		m.albedo_texture = load("res://assets/storm.png")
		m.albedo_color = Color("3d4866") if camp else Color.WHITE
		m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		m.cull_mode = BaseMaterial3D.CULL_FRONT
		m.disable_fog = true
		m.uv1_scale = Vector3(2, 1, 1)
		sky.material_override = m
		sky.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		sky.position.y = 17
		sky.rotation.y = 1.922
		add_child(sky)
	if lab:
		for spec in [[Vector3(2, 5, 10), Color("6ccfff")], [Vector3(-4, 5, -13), Color("f08059")], [Vector3(0, 5, -26), Color("cd86ff")]]:
			var l := OmniLight3D.new()
			l.position = spec[0]
			l.light_color = spec[1]
			l.light_energy = 3.0
			l.omni_range = 20
			add_child(l)


func _ground() -> void:
	var lab := look == "lab"
	var g := MeshInstance3D.new()
	var plane := PlaneMesh.new()
	plane.size = Vector2(64, 84)
	g.mesh = plane
	g.position.z = -4
	g.material_override = mat(Color("8a93a6") if lab else Color("9a948c"),
		"metal_plate_02_Diffuse.jpg" if lab else "asphalt_02_Diffuse.jpg", 0.22)
	add_child(g)
	# Lane markings down the middle of the road.
	if not lab:
		var lane := mat(Color("c9a13d"))
		for s in [-0.18, 0.18]:
			box(self, lane, Vector3(s, 0.01, -4), Vector3(0.12, 0.01, 60), false)


func _buildings() -> void:
	var lab := look == "lab"
	var camp := look == "camp"
	var glow := mat(Color("8fcdff") if lab else Color("ffb35c"), "", 1, true)
	for side in [-1, 1]:
		for i in 9:
			var h := 13.0 if lab else 12.0 + floorf(rng.randf() * 2.7) * 12
			var z := i * 10.0 - 44
			var wall_col := Color("2a3648") if lab else (Color("4b4540") if camp else Color("5d5550"))
			if in_alley(side, z):
				# A narrow alley between two buildings, closed by a wall at the far end.
				var wm := mat(wall_col, "cracked_concrete_wall_Diffuse.jpg", 0.2)
				for s in [-1, 1]:
					box(self, wm, Vector3(side * 24, h / 2, z + s * 4.6), Vector3(13, h, 1.2))
				box(self, wm, Vector3(side * 30.6, h / 2, z), Vector3(1.2, h, 10.4))
				box(self, glow, Vector3(side * 23, 3.3, z - 3.92), Vector3(8, 0.07, 0.06), false)
				box(self, glow, Vector3(side * 29.9, 3.6, z), Vector3(0.06, 0.07, 3), false)
				continue
			var x = side * (22.5 + rng.randf())
			var front: Material
			if lab:
				front = mat(Color("293647"), "metal_plate_02_Diffuse.jpg", 0.3)
			else:
				front = mat([Color("8a7f75"), Color("858080"), Color("948476"), Color("7a7a80")][i % 4], "facade.png", 0.1)
			box(self, front, Vector3(x, h / 2, z), Vector3(9, h, 9.94))
			if lab:
				for y in range(2, int(h) - 1, 3):
					box(self, glow, Vector3(x - side * 4.52, y + 1.4, z), Vector3(0.05, 0.08, 9.4), false)
	if lab:
		var ceiling := mat(Color("171c29"))
		box(self, ceiling, Vector3(0, 14, 0), Vector3(64, 1, 85), false)
		var strip := mat(Color("9bdbff"), "", 1, true)
		for z in range(-36, 34, 7):
			for x in [-8, 8]:
				box(self, strip, Vector3(x, 13.4, z), Vector3(10, 0.11, 0.52), false)
	# Street lamps along both kerbs.
	var pole := mat(Color("262930"))
	for side in [-1, 1]:
		for z in [-29, -11, 9, 23]:
			if in_alley(side, z, 0.8):
				continue
			box(self, pole, Vector3(side * 16.5, 4.1, z), Vector3(0.18, 8.2, 0.18))
			box(self, pole, Vector3(side * 15.2, 7.4, z), Vector3(2.6, 0.12, 0.2))
			box(self, glow, Vector3(side * 14.4, 7.3, z), Vector3(1, 0.07, 0.38), false)
	if camp:
		# String lights over the camp street.
		var bulbs := [mat(Color("ffd27a"), "", 1, true), mat(Color("ffb35c"), "", 1, true), mat(Color("ffe9b0"), "", 1, true)]
		var wire := mat(Color("26212a"))
		for z in [-18, -6, 3, 13]:
			for j in range(-10, 10):
				var a := Vector3(j * 1.75, 6.6 + j * j * 0.027, z)
				if j % 2 == 0:
					box(self, bulbs[(j + 10) % 3], a + Vector3(0, -0.12, 0), Vector3(0.12, 0.16, 0.12), false)
			box(self, wire, Vector3(0, 6.75, z), Vector3(35, 0.03, 0.03), false)


func _gates() -> void:
	var lab := look == "lab"
	var text := "N E X U S" if lab else ("CAMP  HOPE" if look == "camp" else "QUARANTINE")
	for z in [-34, 26]:
		for x in range(-16, 17, 4):
			if not model("concrete_road_barrier_02", Vector3(x, 0, z), Vector3(3.97, 1.45, 1)):
				box(self, mat(Color("8a8784")), Vector3(x, 0.72, z), Vector3(3.9, 1.45, 1))
		for x in [-6, 6]:
			box(self, mat(Color("39363a")), Vector3(x, 3, z), Vector3(0.45, 6, 0.46))
		var board := box(self, mat(Color("17252a")), Vector3(0, 5.1, z), Vector3(11.8, 2.03, 0.12))
		var label := Label3D.new()
		label.text = text
		label.font = load("res://assets/bold.ttf")
		label.font_size = 160
		label.pixel_size = 0.006
		label.modulate = Color("95faff") if lab else Color("ffc370")
		label.position = Vector3(0, 0, 0.08 if z < 0 else -0.08)
		label.rotation.y = 0.0 if z < 0 else PI
		board.add_child(label)


func _blocks() -> void:
	var lab := look == "lab"
	var amber := mat(Color("8fcdff") if lab else Color("ffbf65"), "", 1, true)
	var metal := mat(Color("94b3dd") if lab else Color("bcc3c7"), "metal_plate_02_Diffuse.jpg" if lab else "rusty_metal_03_Diffuse.jpg", 0.35)
	var flame := [Color("ff5a14"), Color("ff9a2e"), Color("ffe08a")].map(func(c):
		var m := StandardMaterial3D.new()
		m.albedo_color = c
		m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		return m)
	var lights := 0
	for b in w.blocks:
		var pos = Vector3(b.x, 0, b.z)
		match b.k:
			"tent":
				var cone = cylinder(self, mat([Color("5d6b4c"), Color("6f5a43"), Color("4d5e6b")][absi(roundi(b.z)) % 3]),
					pos + Vector3(0, b.h / 2, 0), 0.0, b.w * 0.71, b.h, 4)
				cone.rotation.y = PI / 4
				box(self, mat(Color("1d1a18")), pos + Vector3(0, b.h * 0.28, b.d * 0.36), Vector3(b.w * 0.24, b.h * 0.5, 0.05), false)
			"barrel":
				cylinder(self, mat(Color("5a3b2c"), "rusty_metal_03_Diffuse.jpg", 1.0), pos + Vector3(0, b.h / 2, 0), 0.45, 0.45, b.h)
				var fire := Node3D.new()
				fire.position = pos + Vector3(0, b.h, 0)
				add_child(fire)
				for j in 7:
					var a := j * 2.4
					var r := 0.0 if j == 0 else 0.18 + (j % 3) * 0.05
					var tongue := cylinder(fire, flame[j % 3], Vector3(cos(a) * r, 0.2 + (j % 3) * 0.06, sin(a) * r), 0.0, 0.13 + (j % 2) * 0.05, 0.42 + (j % 3) * 0.2, 5)
					tongue.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
				if lights < 3:
					var l := OmniLight3D.new()
					l.light_color = Color("ff8a3d")
					l.light_energy = 2.4
					l.omni_range = 13
					l.position = pos + Vector3(0, b.h + 1.1, 0)
					add_child(l)
					fire.set_meta("light", l)
					lights += 1
				fires.append(fire)
			"car":
				var side: bool = b.w > b.d
				if lab or not model("covered_car", pos, Vector3(b.d if side else b.w, 1.32, b.w if side else b.d), (rng.randf() - 0.5) * 0.24 + (PI / 2 if side else 0.0)):
					box(self, mat(Color("33465e")), pos + Vector3(0, 0.59, 0), Vector3(b.w, 1.18, b.d))
					box(self, mat(Color("67e2ff"), "", 1, true), pos + Vector3(0, 0.8, 0), Vector3(b.w * 0.85, 0.08, b.d + 0.02), false)
			"crate":
				if lab or not model("wooden_crate_01", pos, Vector3(b.w, b.h, b.d)):
					box(self, metal, pos + Vector3(0, b.h / 2, 0), Vector3(b.w, b.h, b.d))
				box(self, amber, pos + Vector3(0, b.h + 0.004, b.d * 0.38), Vector3(b.w * 0.49, 0.012, 0.062), false)
			_:
				# Shipping containers and rooftops: corrugated steel with lit edges.
				box(self, metal, pos + Vector3(0, b.h / 2, 0), Vector3(b.w, b.h - 0.02, b.d))
				for s in [-1, 1]:
					box(self, amber, pos + Vector3(0, b.h - 0.07, s * (b.d / 2 + 0.03)), Vector3(b.w * 0.51, 0.07, 0.04), false)
					box(self, amber, pos + Vector3(s * (b.w / 2 + 0.03), b.h - 0.07, 0), Vector3(0.04, 0.07, b.d * 0.51), false)
				if b.k == "roof":
					var sign := Label3D.new()
					sign.text = "Z • 03" if lab else "SHELTER"
					sign.font = load("res://assets/bold.ttf")
					sign.font_size = 96
					sign.pixel_size = 0.006
					sign.modulate = Color("ffca79")
					sign.position = pos + Vector3(0, b.h * 0.54, b.d / 2 + 0.05)
					add_child(sign)


func _props() -> void:
	if look == "lab":
		return
	for i in 11:
		var x := (-1 if i % 2 else 1) * (14.9 + rng.randf())
		var z := rng.randf() * 52 - 31
		var near := false
		for a in w.alleys:
			if a.side * x > 0 and absf(a.z - z) < 5.2:
				near = true
		if not near:
			model("trashbag", Vector3(x, 0, z), Vector3(0.89, 0.84, 0.81), rng.randf() * 6)
	for b in w.blocks:
		if b.k in ["crate", "truck", "roof"] and rng.randf() < 0.6:
			var x: float = b.x + (1 if b.x < 0 else -1) * (b.w / 2 + 0.4)
			var z: float = b.z + (rng.randf() - 0.5) * b.d
			model("old_tyre", Vector3(x, 0, z), Vector3(0.74, 0.26, 0.74), rng.randf() * 3)


func _items() -> void:
	var kind: String = w.q.kind
	for a in w.items:
		var o := Node3D.new()
		o.position = Vector3(a.x, a.y + 0.56, a.z)
		add_child(o)
		if kind == "box":
			box(o, mat(Color("635138")), Vector3.ZERO, Vector3(1, 0.68, 0.64))
			box(o, mat(Color("dbff56"), "", 1, true), Vector3.ZERO, Vector3(0.28, 0.21, 0.7), false)
		elif kind == "radio":
			box(o, mat(Color("232a3b")), Vector3.ZERO, Vector3(0.7, 1, 0.48))
			box(o, mat(Color("5eefff"), "", 1, true), Vector3(0, 0.18, 0), Vector3(0.62, 0.29, 0.5), false)
			box(o, mat(Color("454951")), Vector3(0.26, 0.9, 0), Vector3(0.05, 0.8, 0.05))
		else:
			var gem := MeshInstance3D.new()
			var shape := SphereMesh.new()
			shape.radial_segments = 4
			shape.rings = 2
			shape.radius = 0.5
			shape.height = 1.4
			gem.mesh = shape
			gem.material_override = mat(Color("e5aaff"), "", 1, true)
			o.add_child(gem)
		item_nodes.append(o)


func _rain(count: int) -> void:
	rain = CPUParticles3D.new()
	rain.amount = count
	rain.lifetime = 1.4
	rain.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX
	rain.emission_box_extents = Vector3(18, 0.5, 31)
	rain.position = Vector3(0, 16, -4)
	rain.direction = Vector3(0.05, -1, 0)
	rain.spread = 2
	rain.initial_velocity_min = 11
	rain.initial_velocity_max = 15
	rain.gravity = Vector3(0, -9, 0)
	var drop := QuadMesh.new()
	drop.size = Vector2(0.012, 0.38)
	var m := StandardMaterial3D.new()
	m.albedo_color = Color(0.9, 0.96, 1, 0.3)
	m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	m.billboard_mode = BaseMaterial3D.BILLBOARD_FIXED_Y
	drop.material = m
	rain.mesh = drop
	add_child(rain)
