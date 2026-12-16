extends SceneTree
## Headless checks for the GDScript rules. Run from godot/:
##   godot --headless -s tests/sim_test.gd
## Covers the same cases as test/action.cjs, then compares every chapter
## with fixture.json recorded from the web rules (tests/make_fixture.mjs).

var failures := 0
var quests: Array


func check(ok: bool, what: String) -> void:
	if not ok:
		failures += 1
		printerr("FAIL: ", what)


func near(a: float, b: float, tol := 0.02) -> bool:
	return absf(a - b) <= tol


func init(i := 0) -> Array:
	var w := Sim.world(i, quests[i])
	var p := Sim.hero("a", "one")
	w.heroes.append(p)
	return [w, p]


func play(w: Dictionary, n: int, x := 0.0, z := 0.0, actions := [], yaw := 0.0) -> void:
	for i in n:
		Sim.step(w, {"a": {"x": x, "z": z, "actions": [] if i else actions, "yaw": yaw}}, 1.0 / 60)


func _init() -> void:
	quests = JSON.parse_string(FileAccess.get_file_as_string("res://data/quests.json"))
	# Sneak up behind the first walker and take it down silently.
	var r := init()
	var w: Dictionary = r[0]
	var p: Dictionary = r[1]
	play(w, 135, 0, -1, ["sneak"])
	var sp = Sim.special(w, p)
	check(sp != null and sp.kind == "silent", "silent takedown offered")
	play(w, 1, 0, 0, ["use"])
	check(w.n == 1 and p.hp == 120, "silent takedown lands")
	# A parry at the warning glint counters without damage.
	r = init()
	w = r[0]
	p = r[1]
	play(w, 66, 0, -1)
	for i in 120:
		if w.enemies[0].wind > 0 and w.enemies[0].wind < 0.32:
			break
		play(w, 1)
	check(w.enemies[0].wind > 0, "walker winds up")
	play(w, 25, 0, 0, ["parry"])
	check(p.hp == 120 and w.n == 1, "parry counters")
	# Dodging also avoids the hit.
	r = init()
	w = r[0]
	p = r[1]
	play(w, 66, 0, -1)
	for i in 120:
		if w.enemies[0].wind > 0 and w.enemies[0].wind < 0.32:
			break
		play(w, 1)
	play(w, 25, 0, 0, ["dodge"])
	check(p.hp == 120, "dodge avoids damage")
	# Climbing crate, truck and roof in three steps.
	r = init()
	w = r[0]
	p = r[1]
	p.x = -8.0
	p.z = 15.54
	for h in [1.05, 2.35, 3.6]:
		play(w, 35, 0, -1, ["jump"])
		check(near(p.y, h, 0.01), "climb to %s (at %s)" % [h, p.y])
		if h < 3:
			play(w, 62, 0, -1)
	var m: Dictionary = w.enemies[0]
	m.x = p.x + 2
	m.z = p.z
	p.vy = 0.0
	sp = Sim.special(w, p)
	check(sp != null and sp.kind == "air", "air strike offered from the roof")
	# Every chapter can be won.
	for i in 20:
		r = init(i)
		w = r[0]
		p = r[1]
		for e in w.enemies:
			check(not Sim.floor_at(w.blocks, e, 0.27), "chapter %d enemy clear of blocks" % (i + 1))
		if w.items.size():
			for item in w.items:
				p.x = item.x
				p.z = item.z
				p.y = item.y
				play(w, 1, 0, 0, ["use"])
		else:
			for e in w.enemies.filter(func(e): return Sim.objective(w.q, e)):
				if w.over:
					break
				p.x = e.x
				p.z = e.z + 1.16
				p.y = 0.0
				p.energy = 100
				for k in 720:
					if e.hp <= 0 or w.over:
						break
					var acts := ["attack"]
					if e.wind > 0 and e.wind < 0.35:
						acts = ["parry"]
					elif p.energy >= 100:
						acts = ["power"]
					Sim.step(w, {"a": {"x": 0.0, "z": 0.0, "actions": acts, "lock": e.id}}, 1.0 / 60)
		check(w.over == "win", "chapter %d can be won (%s)" % [i + 1, w.over])
	compare_fixture()
	if failures:
		printerr(failures, " check(s) failed")
		quit(1)
	else:
		print("all Godot rule checks passed")
		quit(0)


## The same scripted run as make_fixture.mjs must land in the same places.
func compare_fixture() -> void:
	var fixture: Array = JSON.parse_string(FileAccess.get_file_as_string("res://tests/fixture.json"))
	for ch in 20:
		var want: Dictionary = fixture[ch]
		var w := Sim.world(ch, quests[ch])
		var tag := "chapter %d " % (ch + 1)
		check(w.blocks.size() == want.start.blocks.size(), tag + "block count")
		for i in mini(w.blocks.size(), want.start.blocks.size()):
			var a: Dictionary = w.blocks[i]
			var b: Dictionary = want.start.blocks[i]
			check(near(a.x, b.x, 0.001) and near(a.z, b.z, 0.001) and near(a.h, b.h, 0.001) and a.k == b.k, tag + "block %d" % i)
		check(w.alleys.size() == want.start.alleys.size(), tag + "alley count")
		check(w.enemies.size() == want.start.enemies.size(), tag + "enemy count")
		for i in mini(w.enemies.size(), want.start.enemies.size()):
			var a: Dictionary = w.enemies[i]
			var b: Dictionary = want.start.enemies[i]
			check(near(a.x, b.x, 0.001) and near(a.z, b.z, 0.001) and a.type == b.type and a.hp == int(b.hp), tag + "enemy %d" % i)
		check(w.items.size() == want.start.items.size(), tag + "item count")
		for i in mini(w.items.size(), want.start.items.size()):
			check(near(w.items[i].x, want.start.items[i].x, 0.001) and near(w.items[i].z, want.start.items[i].z, 0.001), tag + "item %d" % i)
		var p := Sim.hero("a", "one")
		w.heroes.append(p)
		var second := 0
		for f in 1200:
			var t := f % 240
			var acts := []
			if f % 20 == 0: acts.append("attack")
			if f % 97 == 0: acts.append("dodge")
			if f % 131 == 0: acts.append("jump")
			if f % 173 == 0: acts.append("parry")
			if f == 300: acts.append("sneak")
			if f % 61 == 0: acts.append("use")
			var x := sin(f / 50.0) * 0.6 if t < 120 else -0.4
			var z := -1.0 if t < 160 else 0.5
			Sim.step(w, {"a": {"x": x, "z": z, "yaw": 0.0, "actions": acts}}, 1.0 / 60)
			if f % 60 == 59:
				var snap: Dictionary = want.trace[second]
				second += 1
				var ok: bool = near(p.x, snap.p.x) and near(p.z, snap.p.z) and near(p.y, snap.p.y) and p.hp == int(snap.p.hp) and w.n == int(snap.n) and w.over == snap.over
				for i in w.enemies.size():
					var e: Dictionary = w.enemies[i]
					ok = ok and near(e.x, snap.enemies[i][0]) and near(e.z, snap.enemies[i][1]) and e.hp == int(snap.enemies[i][2])
				if not ok:
					check(false, tag + "run diverges at %ds: godot p=(%.2f,%.2f,%.2f hp %d) n=%d, web p=(%s,%s,%s hp %s) n=%s" % [second, p.x, p.y, p.z, p.hp, w.n, snap.p.x, snap.p.y, snap.p.z, snap.p.hp, snap.n])
					break
