class_name Sim
extends RefCounted
## Shared deterministic combat and traversal rules, in metres and seconds.
## A line-for-line port of action/sim.mjs so the web and Godot versions agree.
## Coordinates match Godot: x is right, y is up and the street runs toward -z.

const BOUNDS := [16.0, 31.0, 23.0]


static func dist(a: Dictionary, b: Dictionary) -> float:
	return Vector2(a.x - b.x, a.z - b.z).length()


static func angle(a: Dictionary, b: Dictionary) -> float:
	return atan2(b.x - a.x, a.z - b.z)


static func delta(a: float, b: float) -> float:
	return atan2(sin(b - a), cos(b - a))


static func pad(n: int) -> String:
	return "%02d" % n


## Which look a chapter uses: the ruined avenue, the survivors' night camp or the lab.
static func scenery(ch: int) -> String:
	if ch >= 4 and ch <= 8:
		return "camp"
	return "lab" if ch >= 10 and ch != 14 and ch != 19 else "city"


## A climbable stack: crate (1 m), truck (2.4 m) then rooftop (3.7 m), each step within reach.
static func _stack(x: float, z: float, axis: String, s: int) -> Array:
	var out = []
	for part in [[0.0, 4.0, 4.0, 1.08, "crate"], [5.0, 5.0, 6.0, 2.38, "truck"], [11.0, 6.0, 6.0, 3.68, "roof"]]:
		var d: float = part[0]
		if axis == "z":
			out.append([x, z + s * d, part[1], part[2], part[3], part[4]])
		else:
			out.append([x + s * d, z, part[2], part[1], part[3], part[4]])
	return out


static func _car(x: float, z: float, side := false) -> Array:
	return [x, z, 4.4 if side else 2.1, 2.1 if side else 4.4, 1.26, "car"]


## Hand-made street plans. Chapters rotate through them, mirrored every other cycle.
static func _plans() -> Array:
	return [
		null,
		{
			"stacks": [[-10, 15, "z", -1], [14, -2, "x", -1], [-14, -20, "x", 1], [8, -29, "z", 1]],
			"cars": [_car(4, 8), _car(-4, -10, true), _car(12, 12), _car(-7, -28)],
		},
		{
			"stacks": [[0, 4, "z", -1], [-13, 14, "z", -1], [13, -12, "z", 1], [-12, -26, "x", 1]],
			"cars": [_car(8, 14), _car(-6, -15, true), _car(9, -25), _car(5, -29.5, true)],
		},
		{
			"stacks": [[-12, 16, "z", -1], [12, 6, "z", -1], [-12, -5, "z", -1], [12, -29, "z", 1]],
			"cars": [_car(-3, 6), _car(4, -6, true), _car(-4, -19), _car(3, -27)],
		},
		{
			"stacks": [[14, 7, "x", -1], [-14, 0, "x", 1], [14, -12, "x", -1], [-14, -24, "x", 1]],
			"cars": [_car(-8, 12), _car(8, 1), _car(-7, -12), _car(8, -26)],
		},
		{
			"stacks": [[-9, 12, "z", -1], [9, -4, "z", -1], [-8, -16, "z", -1], [13, 15, "z", -1]],
			"cars": [_car(3, 4), _car(-3, -6, true), _car(3, -21), _car(-13, -6)],
		},
	]


const TUTORIAL := [
	[-8, 13, 4, 4, 1.05, "crate"],
	[-8, 8, 5, 6, 2.35, "truck"],
	[-9, 2, 6, 6, 3.6, "roof"],
	[8, 6, 4, 4, 1.15, "crate"],
	[9, 1, 5, 6, 2.4, "truck"],
	[10, -5, 6, 6, 3.7, "roof"],
	[-12, -9, 5, 4, 1.2, "crate"],
	[-11, -14, 6, 6, 2.45, "truck"],
	[-10, -20, 7, 6, 3.8, "roof"],
	[7, -17, 4, 4, 1.1, "crate"],
	[8, -22, 5, 6, 2.38, "truck"],
	[9, -27, 6, 4, 3.7, "roof"],
	[5.2, 15, 2.1, 4, 1.26, "car"],
	[-3, -8, 2.1, 4.4, 1.26, "car"],
	[2, -2, 2, 2, 1, "crate"],
	[-4, -25, 2, 4.4, 1.26, "car"],
	[13, 14, 2, 4.5, 1.26, "car"],
]


static func layout(ch: int) -> Array:
	var plans = _plans()
	var plan = plans[ch % plans.size()]
	var sign = 1
	if plan:
		sign = -1 if (ch / plans.size()) % 2 else 1
	else:
		sign = -1 if ch % 2 else 1
	var bank = []
	if plan:
		for s in plan.stacks:
			bank.append_array(_stack(s[0], s[1], s[2], s[3]))
		bank.append_array(plan.cars)
	else:
		bank = TUTORIAL.duplicate(true)
	var blocks = []
	for i in bank.size():
		var a: Array = bank[i]
		blocks.append({
			"x": float(a[0]) * sign,
			"z": float(a[1]) + ((ch % 3) * 1.25 if not plan and i >= 12 else 0.0),
			"w": float(a[2]), "d": float(a[3]), "h": float(a[4]), "k": a[5],
		})
	# The night camp adds tents along the kerb and burning barrels.
	if scenery(ch) == "camp":
		var tents = 0
		var barrels = 0
		var z = 18.0
		while z > -30 and tents < 4:
			for s in [-1, 1]:
				var x = s * 13.9
				if tents < 4 and _free(blocks, x, z, 3.4, 3.4, 2.6):
					blocks.append({"x": x, "z": z, "w": 3.4, "d": 3.4, "h": 2.2, "k": "tent"})
					tents += 1
			z -= 4.5
		for spot in [[3.5, 11], [-4, 1], [5, -10], [-5, -20], [6, -26], [-6, 9]]:
			if barrels < 3 and _free(blocks, spot[0] * sign, spot[1], 1, 1, 1.3):
				blocks.append({"x": float(spot[0] * sign), "z": float(spot[1]), "w": 1.0, "d": 1.0, "h": 1.0, "k": "barrel"})
				barrels += 1
	return blocks


static func _free(blocks: Array, x: float, z: float, w: float, d: float, gap := 0.9) -> bool:
	if absf(x) + w / 2 > 16 or z - d / 2 < -31 or z + d / 2 > 23:
		return false
	if absf(x) < 5.5 and z > 13:
		return false
	for b in blocks:
		if absf(b.x - x) <= (b.w + w) / 2 + gap and absf(b.z - z) <= (b.d + d) / 2 + gap:
			return false
	return true


## Two side alleys per chapter (none in the opening tutorial street), each with a crate at its end.
static func alleys(ch: int, blocks: Array) -> Array:
	if ch == 0:
		return []
	var found = []
	var spots = []
	for z in [-24, -14, -4, 6]:
		for side in [1, -1]:
			spots.append({"side": side, "z": float(z)})
	# Shuffle the eight openings per chapter, then keep two on opposite sides.
	for i in spots.size():
		var j = (i * 5 + ch * 3) % spots.size()
		var t = spots[i]
		spots[i] = spots[j]
		spots[j] = t
	for a in spots:
		if found.size() > 1 or found.any(func(b): return b.side == a.side):
			continue
		var blocked = false
		for b in blocks:
			if b.k != "tent" and b.k != "barrel" and b.x * a.side + b.w / 2 > 12.5 and absf(b.z - a.z) < b.d / 2 + 4.2:
				blocked = true
				break
		if not blocked:
			found.append(a)
	return found


## Ground the players may stand on: the main street plus any open alleys.
static func area(w: Dictionary, x: float, z: float, mx := 0.0, mz := 0.0) -> bool:
	if absf(x) <= BOUNDS[0] + mx and z >= -BOUNDS[1] - mz and z <= BOUNDS[2] + mz:
		return true
	for a in w.get("alleys", []):
		if x * a.side >= 15 and x * a.side <= 27 + mx and absf(z - a.z) <= 3.2 + minf(mx, 0.7):
			return true
	return false


static func _inside(a: Dictionary, b: Dictionary, r := 0.0) -> bool:
	return absf(a.x - b.x) < b.w / 2 + r and absf(a.z - b.z) < b.d / 2 + r


static func floor_at(blocks: Array, a: Dictionary, r := 0.08) -> float:
	var h = 0.0
	for b in blocks:
		if _inside(a, b, r):
			h = maxf(h, b.h)
	return h


static func clear(blocks: Array, a: Dictionary, b: Dictionary) -> bool:
	var n = ceili(dist(a, b) / 0.45)
	for j in range(1, n):
		var t = float(j) / n
		var at = {"x": a.x + (b.x - a.x) * t, "z": a.z + (b.z - a.z) * t}
		if floor_at(blocks, at, 0) > a.y + (b.y - a.y) * t + 0.96:
			return false
	return true


static func objective(q: Dictionary, m: Dictionary) -> bool:
	return q.kind == "kill" or m.type == q.kind


static func nearby(p: Dictionary, ary: Array, max_d: float, filter := Callable()):
	var best = null
	for m in ary:
		var d = dist(m, p)
		if d < max_d and (not filter.is_valid() or filter.call(m)):
			best = m
			max_d = d
	return best


static func special(w: Dictionary, p: Dictionary):
	var e = nearby(p, w.enemies, 3.35, func(m):
		return m.hp > 0 and (
			(p.y - m.y > 1.3 and p.vy <= 1)
			or (p.sneak and not m.alert
				and absf(delta(m.yaw, angle(m, p))) > 1.5
				and absf(p.y - m.y) < 1
				and clear(w.blocks, p, m))))
	if e:
		return {"kind": "air" if p.y - e.y > 1.3 else "silent", "e": e}
	var item = nearby(p, w.items, 2.25, func(a): return absf(p.y - a.y) < 1.3 and not a.done)
	return {"kind": "take", "item": item} if item else null


static func hero(id: String, name: String, index := 0) -> Dictionary:
	return {
		"id": id, "name": name,
		"x": [0.0, -2.0, 2.0, -4.0][index % 4], "z": 18.0, "y": 0.0,
		"yaw": 0.0, "vy": 0.0, "hp": 120, "max": 120, "energy": 40,
		"guard": 0.0, "dash": 0.0, "swing": 0.0, "stun": 0.0,
		"dodgeCD": 0.0, "parryCD": 0.0, "combo": 0, "chain": 0.0, "inv": 0.0,
		"sneak": false, "run": 0.0, "dead": 0.0, "climb": 0.0,
	}


static func world(ch: int, q: Dictionary) -> Dictionary:
	var blocks = layout(ch)
	var ways = alleys(ch, blocks)
	var enemies = []
	var items = []
	var flip = -1 if ch % 2 else 1
	var spots = [[0, 10], [-4.7, 3], [5, -4], [-1, -14], [3.5, -22], [-7, -10], [13, 2], [-13, 7], [4, 10], [0, -26], [11, -13], [-4, 14]]
	# Keep alley mouths open in the camp.
	blocks = blocks.filter(func(b):
		return b.k != "tent" or not ways.any(func(a): return b.x * a.side > 0 and absf(b.z - a.z) < 6.5))
	# One walker waits in each alley; spots are mirrored below, so store them unmirrored.
	for i in ways.size():
		var a: Dictionary = ways[i]
		blocks.append({"x": a.side * 24.6, "z": a.z, "w": 3.0, "d": 3.0, "h": 1.05, "k": "crate"})
		spots[[2, 5][i]] = [a.side * 20 * flip, a.z]
	var num = 5 if q.kind == "boss" else mini(11, maxi(5 + ch / 4, int(q.count) + 1))
	for i in num:
		var type = "walker"
		if q.kind == "boss" and i == 3:
			type = "boss"
		elif (q.kind == "elite" and i % 2 == 1) or (ch > 5 and i == 4):
			type = "elite"
		var x: float = float(spots[i][0]) * flip
		var z: float = float(spots[i][1])
		var hp: int = 320 + ch * 8 if type == "boss" else (133 + ch * 2 if type == "elite" else 68 + ch * 2)
		var e = {
			"id": "z%d" % i, "x": x, "z": z, "hx": x, "hz": z, "y": 0.0,
			"yaw": 0.0 if i == 0 else i * 0.92, "type": type, "hp": hp, "max": hp,
			"alert": false, "awareness": 0.0, "wind": 0.0, "duration": 0.0, "cd": 0.0,
			"stun": 0.0, "run": 0.0, "dead": 0.0, "swing": 0.0,
		}
		# Step out of any obstacle, trying sideways first, then along the street.
		var n = 1
		while floor_at(blocks, e, 0.55) and n < 60:
			var r = ceili(n / 4.0)
			var s = signf(x) if x else 1.0
			var d: Array = [[-s, 0], [s, 0], [0, -1], [0, 1]][n % 4]
			e.x = clampf(x + d[0] * r, -15.5, 15.5)
			e.z = clampf(z + d[1] * r, -30, 22)
			n += 1
		e.hz = e.z
		e.hx = e.x
		enemies.append(e)
	if q.kind in ["box", "radio", "crystal"]:
		# Alley crates first so exploring pays off, then rooftops, then truck beds.
		var rank = {"roof": 1, "truck": 2}
		var tops = []
		for i in blocks.size():
			if i >= blocks.size() - ways.size() or rank.has(blocks[i].k):
				tops.append({"b": blocks[i], "i": i})
		tops.sort_custom(func(a, b):
			var ra: int = rank.get(a.b.k, 0)
			var rb: int = rank.get(b.b.k, 0)
			if ra != rb:
				return ra < rb
			var ma: int = (a.i + ch) % 5
			var mb: int = (b.i + ch) % 5
			return ma < mb if ma != mb else a.i < b.i)
		for i in int(q.count):
			var a: Dictionary = tops[i].b
			items.append({"x": a.x, "z": a.z, "y": a.h, "id": "i%d" % i, "done": false})
	return {
		"ch": ch, "q": q, "blocks": blocks, "alleys": ways, "heroes": [],
		"enemies": enemies, "items": items, "n": 0, "time": 0.0,
		"events": [], "seq": 0, "over": "", "age": 0.0,
	}


static func _emit(w: Dictionary, a: Dictionary, k: String, v = null) -> void:
	w.seq += 1
	w.events.append({"id": w.seq, "x": a.x, "y": a.y, "z": a.z, "k": k, "v": v, "who": a.id, "t": w.time})


static func _move(w: Dictionary, a: Dictionary, x: float, z: float) -> void:
	var u: float = a.x
	var v: float = a.z
	a.x += x
	if not area(w, a.x, a.z) or floor_at(w.blocks, a, 0.26) > a.y + 0.08:
		a.x = u
	a.z = clampf(a.z + z, -BOUNDS[1], BOUNDS[2])
	if not area(w, a.x, a.z) or floor_at(w.blocks, a, 0.26) > a.y + 0.08:
		a.z = v


static func _hit(w: Dictionary, p: Dictionary, m: Dictionary, dmg: int, kind := "hit") -> void:
	if m.hp <= 0:
		return
	m.hp = maxi(0, m.hp - dmg)
	m.alert = true
	if m.type != "boss" or kind != "hit":
		m.stun = 1.16 if kind == "counter" else 0.43
		m.wind = 0.0
	p.energy = mini(100, p.energy + 10)
	_emit(w, m, kind, dmg)
	if m.hp == 0:
		m.dead = 1.4
		if objective(w.q, m):
			w.n += 1
		p.hp = mini(p.max, p.hp + 9)


static func _update_hero(w: Dictionary, p: Dictionary, input: Dictionary, dt: float) -> void:
	var x: float = input.get("x", 0.0)
	var z: float = input.get("z", 0.0)
	var yaw: float = input.get("yaw", 0.0)
	var actions: Array = input.get("actions", [])
	for k in ["guard", "dash", "stun", "swing", "dodgeCD", "parryCD", "chain", "inv"]:
		p[k] = maxf(0, p[k] - dt)
	if p.hp <= 0:
		if w.heroes.any(func(a): return a.hp > 0):
			p.dead -= dt
			if p.dead <= 0:
				p.merge(hero(p.id, p.name), true)
				p.inv = 2.0
		return
	if p.climb > 0:
		p.climb = maxf(0, p.climb - dt)
		var u: float = 1 - p.climb / 0.51
		p.y = p.sy + (p.ty - p.sy) * sin(u * PI / 2) + 0.14 * sin(PI * u)
		p.x = p.sx + (p.tx - p.sx) * u * u
		p.z = p.sz + (p.tz - p.sz) * u * u
		return
	var ground = floor_at(w.blocks, p, 0.26)
	var land: bool = p.y <= ground + 0.02 and p.vy <= 0
	var speed = minf(1, Vector2(x, z).length())
	var dir = atan2(x, -z) if speed > 0.1 else yaw
	if not p.stun:
		if "sneak" in actions:
			p.sneak = not p.sneak
		if "jump" in actions and land and not p.dash:
			var tx: float = p.x + sin(dir) * 1.24
			var tz: float = p.z - cos(dir) * 1.24
			var ty = floor_at(w.blocks, {"x": tx, "z": tz}, -0.06)
			if ty > p.y + 0.4 and ty <= p.y + 1.65:
				p.merge({"climb": 0.51, "tx": tx, "tz": tz, "ty": ty, "sx": p.x, "sz": p.z, "sy": p.y,
					"yaw": dir, "vy": 0.0, "sneak": false}, true)
				return
			p.vy = 7.48
			p.sneak = false
		if "dodge" in actions and not p.dodgeCD:
			p.merge({"dash": 0.39, "inv": 0.43, "dodgeCD": 0.89,
				"yaw": dir if speed > 0.1 else yaw + PI, "sneak": false, "swing": 0.0}, true)
			_emit(w, p, "dash")
		if "parry" in actions and not p.parryCD and not p.dash:
			p.guard = 0.47
			p.parryCD = 0.84
			p.sneak = false
		if not p.dash and not p.swing:
			var sp = special(w, p)
			if "use" in actions and sp:
				if sp.has("item"):
					sp.item.done = true
					w.n += 1
					_emit(w, sp.item, "take")
				else:
					var e: Dictionary = sp.e
					p.yaw = angle(p, e)
					p.inv = 0.65
					p.swing = 0.48
					p.combo = 3
					p.sneak = false
					if sp.kind == "air":
						p.x = e.x - sin(p.yaw) * 0.8
						p.z = e.z + cos(p.yaw) * 0.8
						p.y = e.y
						p.vy = 0.0
					_hit(w, p, e, 125 if e.type == "boss" else e.hp, sp.kind)
			elif "power" in actions and p.energy >= 100:
				p.energy = 0
				p.inv = 0.68
				p.swing = 0.53
				p.combo = 3
				_emit(w, p, "pulse")
				for m in w.enemies:
					if m.hp > 0 and dist(p, m) < 6.4:
						_hit(w, p, m, 85, "blast")
			elif "attack" in actions:
				p.combo = (p.combo % 3) + 1 if p.chain else 1
				p.chain = 1.04
				p.swing = 0.52 if p.combo == 3 else 0.34
				p.sneak = false
				var targets: Array = w.enemies.filter(func(m):
					return m.hp > 0 and absf(m.y - p.y) < 1.65 and clear(w.blocks, p, m))
				var e = null
				for m in targets:
					if m.id == input.get("lock", "") and dist(m, p) < 4:
						e = m
						break
				if not e:
					e = nearby(p, targets, 3.65)
				p.yaw = angle(p, e) if e else dir
				if e and dist(e, p) > 1.35:
					var l = minf(1.15, dist(e, p) - 1.3)
					_move(w, p, l * sin(p.yaw), -l * cos(p.yaw))
				_emit(w, p, "swipe", p.combo)
				for m in targets:
					if dist(m, p) < 2.65 and absf(delta(p.yaw, angle(p, m))) < 1.45:
						_hit(w, p, m, [0, 26, 32, 51][p.combo])
	if p.dash:
		_move(w, p, sin(p.yaw) * dt * 9, -cos(p.yaw) * dt * 9)
		p.run = 0.0
	elif not p.stun and speed > 0.1:
		if not p.swing:
			p.yaw += delta(p.yaw, dir) * minf(1, dt * 17)
		p.run = speed * (0.42 if p.sneak else (0.38 if p.swing else 1.0))
		_move(w, p, sin(dir) * dt * 6 * p.run, -cos(dir) * dt * 6 * p.run)
	else:
		p.run = 0.0
	p.vy -= 18 * dt
	p.y += p.vy * dt
	ground = floor_at(w.blocks, p, 0.26)
	if p.y <= ground:
		p.y = ground
		p.vy = 0.0


static func _update_enemy(w: Dictionary, m: Dictionary, dt: float) -> void:
	if m.hp <= 0:
		m.dead = maxf(0, m.dead - dt)
		return
	for k in ["cd", "swing", "stun"]:
		m[k] = maxf(0, m[k] - dt)
	var boss: bool = m.type == "boss"
	var p = nearby(m, w.heroes, 120, func(a): return a.hp > 0)
	m.run = 0.0
	if m.stun or not p:
		return
	var d = dist(m, p)
	var facing = absf(delta(m.yaw, angle(m, p))) < 1.15
	var sense = (6.2 if facing else 1.15) if p.sneak else (10.0 if facing else 5.8)
	if boss:
		sense += 4
	if d < sense and clear(w.blocks, p, m):
		m.awareness = minf(1, m.awareness + dt * (1.25 if p.sneak else 3.4))
	else:
		m.awareness = maxf(0, m.awareness - dt * 0.6)
	if m.awareness >= 1 or d < 0.86:
		m.alert = true
	if d > 18 and not m.wind:
		m.alert = false
	if m.wind > 0:
		m.wind = maxf(0, m.wind - dt)
		if not m.wind:
			m.cd = 1.35 if boss else 1.18
			m.swing = 0.36
			if boss:
				_emit(w, m, "quake")
			for a in w.heroes:
				if a.hp <= 0 or a.inv or a.y > 1.45 or dist(m, a) > (3.9 if boss else 2.45):
					continue
				if not boss and absf(delta(m.yaw, angle(m, a))) > 1.36:
					continue
				if not clear(w.blocks, m, a):
					continue
				if a.guard:
					a.yaw = angle(a, m)
					a.inv = 0.42
					a.parryCD = 0.0
					a.swing = 0.33
					a.combo = 2
					_hit(w, a, m, 72, "counter")
					continue
				var damage = 34 if boss else (21 if m.type == "elite" else 14)
				a.hp = maxi(0, a.hp - damage)
				a.inv = 0.7
				a.stun = 0.26
				a.dead = 5.0
				_emit(w, a, "hurt", damage)
		return
	if not m.alert or m.swing:
		return
	m.yaw += delta(m.yaw, angle(m, p)) * minf(1, dt * 7)
	if d < (3.25 if boss else 1.85) and p.y < 1.4 and not m.cd and clear(w.blocks, p, m):
		m.wind = 1.22 if boss else (0.69 if m.type == "elite" else 0.91)
		m.duration = m.wind
	elif d > (2.4 if boss else 1.25):
		var v = (2.42 if boss else (3.45 if m.type == "elite" else 2.65)) * dt
		var a = angle(m, p)
		var before = {"x": m.x, "z": m.z}
		_move(w, m, sin(a) * v, -cos(a) * v)
		if dist(m, before) < v * 0.23:
			_move(w, m, cos(a) * v, sin(a) * v)
		m.run = 0.55
	for b in w.enemies:
		if b.id != m.id and b.hp > 0 and dist(m, b) < 1.02:
			_move(w, m, (m.x - b.x) * dt * 3, (m.z - b.z) * dt * 3)


static func step(w: Dictionary, inputs: Dictionary, dt: float) -> void:
	if w.over:
		w.age += dt
		return
	w.time += dt
	w.events = w.events.filter(func(e): return w.time - e.t < 0.65)
	for p in w.heroes:
		_update_hero(w, p, inputs.get(p.id, {}), dt)
	for m in w.enemies:
		_update_enemy(w, m, dt)
	if w.n >= w.q.count:
		w.over = "win"
	elif w.heroes.size() and not w.heroes.any(func(a): return a.hp > 0):
		w.over = "loss"
