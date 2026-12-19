import { bodyScale, stride, uniforms } from './gait.mjs'
// Distance is in metres. Keep all simulation, inventory and collision state
// independent of the renderer. The browser drives this in fixed steps.
import {
  DECK,
  WALK,
  EDGE,
  SHOULDER,
  stations,
  positions,
  sector,
  traversable,
  walkHeight,
} from './layout.mjs'
export const PREP = 180,
  MAX_HP = 10000,
  MAX_ACTORS = 34
export const guns = {
  pistol: {
    mag: 15,
    reserve: 45,
    limit: 120,
    delay: 0.21,
    reload: 1.46,
    damage: 51,
    recoil: 0.018,
    cone: 0.009,
    zoom: 50,
    price: 35,
    box: 30,
  },
  rifle: {
    mag: 5,
    reserve: 20,
    limit: 60,
    delay: 1.14,
    reload: 2.29,
    damage: 171,
    recoil: 0.043,
    cone: 0.018,
    zoom: 20,
    price: 55,
    box: 10,
  },
  auto: {
    mag: 60,
    reserve: 120,
    limit: 360,
    delay: 0.104,
    reload: 2.94,
    damage: 36,
    recoil: 0.013,
    cone: 0.014,
    zoom: 47,
    price: 90,
    box: 60,
  },
}
export const items = { ...guns, frag: { limit: 6, price: 75, box: 1 } }
export const clamp = (x, a, b) => Math.max(a, Math.min(x, b))
export const ease = (a, b, k) => a + (b - a) * k
const { sin, cos, PI, hypot, atan2 } = Math
export const wrap = (x) => atan2(sin(x), cos(x))
const turn = (a, b, v) => a + clamp(wrap(b - a), -v, v)
const towards = (a, b, v) => a + clamp(b - a, -v, v)
const vector = (yaw, pitch) => ({
  x: sin(yaw) * cos(pitch),
  y: sin(pitch),
  z: -cos(yaw) * cos(pitch),
})
const weaponOrder = ['auto', 'rifle', 'pistol']
export const loadout = ['pistol', 'rifle', 'auto']
function createPlayer() {
  return {
    x: 0,
    y: 0,
    z: 3.55,
    yaw: 0,
    pitch: 0.025,
    dx: 0,
    dz: 0,
    travel: 0,
    step: 0,
    run: 0,
    sprint: 0,
    id: 'auto',
    next: null,
    ads: 0,
    reload: 0,
    swap: 0,
    throwing: 0,
    cool: 0,
    kick: 0,
    bump: 0,
    frags: 3,
    ammo: Object.fromEntries(
      loadout.map((id) => [
        id,
        { mag: guns[id].mag, reserve: guns[id].reserve },
      ]),
    ),
  }
}
function defender(p, i) {
  return {
    ...p,
    home: p.u,
    index: i,
    y: DECK,
    yaw: PI - (p.side * PI) / 2,
    ready: 0,
    move: 0,
    distance: 0,
    pitch: 0,
    check: 0,
    kick: 0,
    gun: weaponOrder[[0, 1, 2, 0, 1, 2, 1, 0][i]],
    target: null,
    cd: 1,
    burst: 0,
    service: 0,
    reload: 0,
    cycle: 0,
    bolting: 0,
  }
}
export function nearby(s) {
  const p = s.player
  return stations.findIndex(
    (o) =>
      p.y < 0.1 &&
      Math.abs(o.x - p.x) < 2.52 &&
      Math.abs(o.z - p.z) < 3 &&
      (o.z - p.z) * Math.cos(o.face) < 0,
  )
}
export function purchase(s, id) {
  const p = s.player,
    spec = items[id]
  if (!Object.hasOwn(items, id) || s.phase === 'lost' || nearby(s) < 0)
    return 'range'
  const amount = id === 'frag' ? p.frags : p.ammo[id].reserve
  if (amount >= spec.limit) return 'full'
  if (s.cash < spec.price) return 'poor'
  const newAmount = Math.min(amount + spec.box, spec.limit)
  if (id === 'frag') p.frags = newAmount
  else p.ammo[id].reserve = newAmount
  s.cash -= spec.price
  s.emit('buy', { id })
  return 'bought'
}
function cell(i) {
  return { side: i, alive: 0, damage: 0, flash: 0 }
}
function random(s) {
  s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0
  return s.seed / 4294967296
}
export function newGame(emit = () => {}, seed = 55856) {
  const s = {
    player: createPlayer(),
    camp: MAX_HP,
    time: 0,
    phase: 'prep',
    wave: 1,
    cleared: 0,
    timer: PREP,
    seed,
    cash: 175,
    kills: 0,
    headshots: 0,
    total: 0,
    remaining: 0,
    nextSpawn: 0,
    guards: positions.map(defender),
    foes: [],
    alerts: [0, 1, 2, 3].map(cell),
    bombs: [],
    emit,
    serial: 0,
    serialBomb: 0,
    shake: 0,
  }
  strays(s)
  return s
}
function strays(s) {
  for (let i = 0; i < 6; i++) spawn(s, i % 4, true)
}
export function skip(s) {
  if (s.phase !== 'prep') return
  s.timer = Math.min(5, s.timer)
}
function start(s) {
  s.timer = 0
  s.phase = 'raid'
  for (let m of s.foes) m.roaming = false
  s.total = s.remaining =
    14 + 4 * s.wave + s.foes.filter((o) => o.hp > 0).length
  s.nextSpawn = 0.04
  s.queue = 14 + 4 * s.wave
  s.axis = (s.wave - 1) % 4
  s.emit('raid', { wave: s.wave })
}
function finish(s) {
  const reward = 135 + 45 * s.wave
  s.cash += reward
  s.cleared = s.wave++
  s.phase = 'prep'
  s.timer = PREP
  s.emit('bonus', { reward, wave: s.cleared })
  strays(s)
}
export function action(s, cmd) {
  const p = s.player
  if (s.phase === 'lost') return
  if (cmd === 'skip') return skip(s)
  if (p.throwing || p.swap) return
  if (cmd === 'reload') {
    const ammo = p.ammo[p.id]
    if (p.reload || !ammo.reserve || ammo.mag >= guns[p.id].mag) return false
    p.reload = 0.0001
    s.emit('reload', { id: p.id })
    return true
  }
  if (loadout.includes(cmd) && cmd !== p.id) {
    if (p.reload) s.emit('cancel', {})
    p.reload = 0
    p.swap = 0.0001
    p.next = cmd
    s.emit('swap', { id: cmd })
  }
  if (cmd === 'frag' && p.frags) {
    if (p.reload) s.emit('cancel', {})
    p.reload = 0
    p.throwing = 0.0001
    s.emit('pin', {})
  }
}
function spawn(s, side, roaming = false) {
  const runner = !roaming && random(s) < Math.min(0.52, 0.06 + s.wave * 0.041)
  const speed = runner
    ? 3.24 + random(s) * 0.56
    : 1.04 + random(s) * 0.44 + Math.min(0.43, s.wave * 0.023)
  const id = s.serial++
  const u = (random(s) - 0.5) * 28
  const d = (roaming ? 30 : 35) + random(s) * (roaming ? 5 : 8)
  const hp = 102 + Math.min(130, (s.wave - 1) * 6)
  const m = {
    id,
    side,
    runner,
    hitting: false,
    roaming,
    speed,
    hp,
    max: hp,
    dead: 0,
    impact: 0,
    voice: random(s) * 4,
    u,
    d,
    origin: d,
    entry: u,
    slot: u * 0.84 + random(s) * 4 - 2,
    yaw: (-side * PI) / 2,
    nextHit: 0.749,
    attackTime: 0,
    walked: 0,
    pace: speed,
    ...sector(side, u, -d),
  }
  s.foes.push(m)
  return m
}
// Return the nearest intersection of a ray with the ellipsoid. Using the
// oriented animation samples is optional, so serverless tests also work.
function ellipsoid(o, v, x, y, z, w, h) {
  const a = (o.x - x) / w,
    b = (o.y - y) / h,
    c = (o.z - z) / w
  const i = v.x / w,
    j = v.y / h,
    k = v.z / w
  const u = i * i + j * j + k * k,
    l = a * i + b * j + c * k
  const disc = l * l - u * (a * a + b * b + c * c - 1)
  return disc >= 0 ? (-l - Math.sqrt(disc)) / u : Infinity
}
function at(o, v, t) {
  return { x: o.x + v.x * t, y: o.y + v.y * t, z: o.z + v.z * t }
}
export function aim(s, o, v) {
  let dist = v.y < 0 ? -o.y / v.y : 96
  dist = Math.min(dist, 96)
  // The standalone simulation uses a slab approximation. During play
  // the rendered wall, sandbags, timber, doors and vehicle meshes decide.
  if (!s.intersect)
    for (const ax of ['x', 'z']) {
      if (!v[ax]) continue
      let t = (Math.sign(v[ax]) * 16.73 - o[ax]) / v[ax]
      const h = o.y + v.y * t
      if (
        t > 0 &&
        t < dist &&
        h < DECK + 0.44 &&
        Math.abs(o[ax === 'x' ? 'z' : 'x'] + v[ax === 'x' ? 'z' : 'x'] * t) < 17
      )
        dist = t
    }
  let victim = null,
    critical = false
  for (const m of s.foes) {
    if (m.hp <= 0) continue
    const y = m.runner ? 1.43 : 1.53
    const head = m.head || { x: m.x, y, z: m.z }
    const th = ellipsoid(o, v, head.x, head.y, head.z, 0.179, 0.206)
    const tb = ellipsoid(o, v, m.x, 0.93, m.z, 0.329, 0.587)
    const tl = ellipsoid(o, v, m.x, 0.385, m.z, 0.268, 0.52)
    const t = Math.min(tb, tl, th)
    if (t > 0 && t < dist) {
      victim = m
      critical = th <= Math.min(tb, tl)
      dist = t
    }
  }
  const cover = s.intersect?.(o, v, dist)
  if (cover && cover.dist < dist)
    return {
      ...cover,
      victim: null,
      critical: false,
      point: at(o, v, cover.dist),
    }
  return { victim, critical, point: at(o, v, dist), dist }
}
function damage(s, m, amount, player, critical, point) {
  if (m.hp <= 0) return
  m.hp = Math.max(0, m.hp - amount)
  m.impact = 1
  if (!m.hp) {
    if (!m.roaming) s.remaining--
    if (player) {
      s.kills++
      if (critical) s.headshots++
    }
  }
  s.emit('hit', { m, player, critical, point, kill: m.hp === 0 })
}
function fire(s) {
  const p = s.player,
    ammo = p.ammo[p.id],
    def = guns[p.id]
  if (ammo.mag === 0) {
    p.cool = 0.36
    if (!action(s, 'reload')) s.emit('empty', {})
    return
  }
  ammo.mag--
  p.cool += def.delay
  p.kick = 1
  const sigma = def.cone * (1 - p.ads * 0.975) * (1 + p.run * 0.72)
  const arc = 2 * PI * random(s),
    spread = Math.sqrt(random(s)) * sigma
  const o = { x: p.x, y: p.y + SHOULDER, z: p.z }
  const v = vector(
    p.yaw + cos(arc) * spread,
    p.pitch + sin(arc) * spread + p.bump,
  )
  const hit = aim(s, o, v)
  s.emit('shot', { id: p.id, o, v, fired: s.time, ...hit })
  if (hit.victim)
    damage(
      s,
      hit.victim,
      def.damage * (hit.critical ? 3.6 : 1),
      true,
      hit.critical,
      hit.point,
    )
  p.bump += def.recoil * (1 - 0.47 * p.ads)
  p.yaw += (random(s) - 0.5) * def.recoil * 0.47
  p.pitch = clamp(p.pitch + def.recoil * (1 - p.ads * 0.6) * 0.12, -1.32, 1.36)
}
function grenade(s) {
  const p = s.player
  p.frags--
  const v = vector(p.yaw, p.pitch + 0.24)
  // The hand is about 65 cm forward and 12 cm below the sight line at
  // release. Rotate both offsets with the camera, including on the deck.
  const forward = vector(p.yaw, p.pitch)
  const up = vector(p.yaw, p.pitch + PI / 2)
  const g = {
    id: s.serialBomb++,
    x: p.x + forward.x * 0.65 - up.x * 0.12,
    y: p.y + SHOULDER + forward.y * 0.65 - up.y * 0.12,
    z: p.z + forward.z * 0.65 - up.z * 0.12,
    dx: v.x * 18 + p.dx * 0.48,
    dy: v.y * 18,
    dz: v.z * 18 + p.dz * 0.48,
    fuse: 2.18,
  }
  s.bombs.push(g)
  s.emit('toss', g)
}
function explode(s, b) {
  for (const m of s.foes) {
    const d = hypot(m.x - b.x, m.z - b.z, b.y - 0.84)
    if (m.hp > 0 && d < 8.5)
      damage(s, m, Math.min(320, (8.5 - d) * 55), true, false, {
        x: m.x,
        y: 1,
        z: m.z,
      })
  }
  s.shake = Math.max(
    s.shake,
    0.88 * clamp(1 - hypot(b.x - s.player.x, b.z - s.player.z) / 41, 0.1, 1),
  )
  s.emit('blast', b)
}
function ordnance(s, dt) {
  for (let i = s.bombs.length - 1; i >= 0; i--) {
    let b = s.bombs[i],
      old = Math.max(Math.abs(b.x), Math.abs(b.z))
    b.dy -= dt * 9.81
    b.x += b.dx * dt
    b.z += b.dz * dt
    b.y += b.dy * dt
    let d = Math.max(Math.abs(b.x), Math.abs(b.z))
    if (old <= 16.72 && d > 16.72 && b.y < DECK + 0.44) {
      let ax = Math.abs(b.x) > Math.abs(b.z) ? 'x' : 'z'
      b[ax] = Math.sign(b[ax]) * 16.7
      b['d' + ax] *= -0.34
      d = 16.7
    }
    let ground = 0.07 + (d < EDGE && d >= WALK && b.y > DECK - 0.55 ? DECK : 0)
    if (b.y < ground && b.dy < 0) {
      if (b.dy < -2.5) s.emit('bounce', b)
      b.y = ground
      b.dy *= -0.31
      b.dx *= 0.59
      b.dz *= 0.59
    }
    b.fuse -= dt
    if (b.fuse <= 0) {
      explode(s, b)
      s.bombs.splice(i, 1)
    }
  }
}
function move(s, input, dt) {
  const p = s.player
  const x = input.x || 0,
    z = input.z || 0
  const norm = Math.max(1, hypot(x, z))
  const shoulderBolt = p.id === 'rifle' && p.cool > 0.16 && p.cool < 0.99
  const aiming =
    input.aim && !p.reload && !p.swap && !p.throwing && !shoulderBolt
  const sprint =
    input.sprint && !input.fire && !aiming && z > 0 && !p.reload && !p.throwing
  p.ads = towards(p.ads, aiming ? 1 : 0, dt * 5.8)
  p.sprint = towards(p.sprint, sprint ? 1 : 0, dt * 5.2)
  const speed = (aiming ? 2.06 : sprint ? 6.23 : 3.69) / norm
  const dx = (cos(p.yaw) * x + sin(p.yaw) * z) * speed
  const dz = (sin(p.yaw) * x - cos(p.yaw) * z) * speed
  p.dx = ease(p.dx, dx, dt * 16)
  p.dz = ease(p.dz, dz, dt * 16)
  let ox = p.x,
    oz = p.z
  if (traversable(p.x + p.dx * dt, p.z, p.y)) p.x += p.dx * dt
  if (traversable(p.x, p.z + p.dz * dt, p.y)) p.z += p.dz * dt
  p.y = walkHeight(p.x, p.z)
  const delta = hypot(p.x - ox, p.z - oz)
  // Step phase is shared by the camera, shoulders and footfalls.
  const oldStep = Math.floor(p.step)
  const length = aiming ? 0.86 : 1.22 + p.sprint * 0.48
  p.travel += delta
  p.step += delta / length
  p.run = ease(p.run, Math.min(1, delta / (dt * 3.4)), dt * 11)
  if (Math.floor(p.step) !== oldStep) {
    s.emit('step', { wood: p.y > 0.01, left: !(oldStep % 2) })
  }
}
function pilot(s, input, dt) {
  const p = s.player
  move(s, input, dt)
  p.kick = Math.max(0, p.kick - dt * 7.86)
  p.bump *= Math.exp(-dt * 12)
  p.cool = Math.max(input.fire ? -dt : 0, p.cool - dt)
  if (p.swap) {
    p.swap += dt / 0.47
    if (p.swap >= 0.5 && p.next) {
      p.id = p.next
      p.cool = 0
      p.next = null
    }
    if (p.swap >= 1) p.swap = 0
  } else if (p.reload) {
    p.reload += dt / guns[p.id].reload
    if (p.reload >= 1) {
      const ammo = p.ammo[p.id],
        amount = Math.min(guns[p.id].mag - ammo.mag, ammo.reserve)
      ammo.mag += amount
      ammo.reserve -= amount
      p.reload = 0
      s.emit('loaded', { id: p.id })
    }
  } else if (p.throwing) {
    const old = p.throwing
    p.throwing += dt / 0.83
    if (old < 0.54 && p.throwing >= 0.54) grenade(s)
    if (p.throwing >= 1) p.throwing = 0
  } else if (input.fire && p.cool <= 0 && p.sprint < 0.31) fire(s)
}
function atPost(s, g, dt) {
  const live = s.phase === 'raid'
  const deploy = live || s.timer < 5.1
  const outward = PI - (g.side * PI) / 2
  const tempo = (s.time + g.index * 3.26) % 27
  const rove = tempo < 11 ? 1 : 0
  const goal = deploy ? g.home : g.home - Math.sign(g.home) * rove * 4.35
  const step = goal - g.u
  const direction = outward - (Math.sign(step) * PI) / 2
  const walking = Math.abs(step) > 0.013
  if (!walking) g.u = goal
  const velocity = walking
    ? (deploy ? 1.51 : 1.13) *
      clamp(1 - Math.abs(wrap(g.yaw - direction)), 0, 1)
    : 0
  const old = g.u
  g.u = towards(g.u, goal, velocity * dt)
  Object.assign(g, sector(g.side, g.u, -15.78))
  const footLength = stride * 0.5 * bodyScale(uniforms[g.index], g.index)
  const oldFoot = Math.floor(g.distance / footLength)
  g.distance += Math.abs(g.u - old)
  if (oldFoot !== Math.floor(g.distance / footLength))
    s.emit('patrol', { x: g.x, z: g.z, left: !!((g.index + oldFoot) % 2) })
  g.move = towards(g.move, velocity > 0.05 ? 1 : 0, dt * 5.4)
  g.kick = towards(g.kick, 0, dt * 6.4)
  g.cd = Math.max(0, g.cd - dt)
  g.service = Math.max(0, g.service - dt)
  g.reload = g.service ? 1 - g.service / guns[g.gun].reload : 0
  g.bolting = Math.max(0, g.bolting - dt)
  g.cycle =
    g.bolting > 0 && !g.service
      ? Math.sin(PI * clamp((1 - g.bolting - 0.16) / 0.6, 0, 1))
      : 0
  let target = null,
    dist = 99
  if (live && !walking) {
    for (let m of s.foes) {
      if (m.hp <= 0 || m.side !== g.side || m.roaming) continue
      const d = hypot(m.x - g.x, m.z - g.z)
      if (d < dist) {
        target = m
        dist = d
      }
    }
  }
  g.target = target
  const facing = walking
    ? direction
    : target
      ? atan2(target.x - g.x, target.z - g.z)
      : outward + 0.31 * sin(s.time * 0.52 + g.index * 6.58)
  g.yaw = turn(g.yaw, facing, dt * (deploy ? 4.5 : 3.1))
  g.ready = towards(
    g.ready,
    deploy && !walking ? 1 - 0.77 * Math.sin(g.reload * PI) : 0,
    dt * 2.58,
  )
  const inspect =
    !deploy &&
    !walking &&
    ((tempo > 6 && tempo < 8) || (tempo > 18 && tempo < 20))
  const lastCheck = g.check
  g.check = towards(
    g.check,
    inspect ? 1 : Math.sin(g.reload * PI) * 0.68,
    dt * 2.28,
  )
  if (inspect && g.check > 0.56 && lastCheck <= 0.56 && g.index % 2 === 0)
    s.emit('inspect', g)
  g.pitch = towards(g.pitch, target ? atan2(3, dist) : 0.056, dt * 2.6)
  if (
    !target ||
    g.ready < 0.92 ||
    g.cd > 0 ||
    Math.abs(wrap(facing - g.yaw)) > 0.105
  )
    return
  const def = guns[g.gun]
  g.kick = 1
  if (g.gun === 'auto') {
    g.cd = ++g.burst % 4 === 0 ? 1.68 : 0.131
  } else g.cd = (g.gun === 'rifle' ? 2.87 : 1.24) + random(s) * 0.52
  if (g.burst >= def.mag || (g.gun !== 'auto' && ++g.burst >= def.mag)) {
    g.cd += def.reload
    g.burst = 0
    g.service = def.reload
    s.emit('inspect', g)
  }
  if (g.gun === 'rifle') g.bolting = 1
  const hit = random(s) < clamp(0.67 - dist * 0.019, 0.18, 0.58)
  const point = {
    x: target.x + (hit ? 0 : (random(s) - 0.5) * 2.37),
    y: hit ? 1.15 : 0.05,
    z: target.z,
  }
  s.emit('cover', { g, point, fired: s.time })
  if (hit)
    damage(
      s,
      target,
      def.damage * (g.gun === 'rifle' ? 0.69 : 0.72),
      false,
      false,
      point,
    )
}
// After rounding the vehicles, claim the nearest open striking position.
// There are two approaches per 2 m bay, enough for the entire actor cap
// on one wall. The small variations leave at least 84 cm between roots.
function reservePosition(s, m) {
  const taken = new Set()
  for (const other of s.foes) {
    if (other.side === m.side && other.hp > 0 && other.post !== undefined)
      taken.add(other.post)
  }
  let best = Infinity
  for (let post = 0; post < MAX_ACTORS; post++) {
    if (taken.has(post)) continue
    const u = post - 16.5
    const cost = Math.abs(u - m.u) + 0.24 * Math.abs(u - m.slot)
    if (cost < best) {
      best = cost
      m.post = post
    }
  }
  m.slot = m.post - 16.5 + 0.078 * sin(m.id * 1.85)
}
function approach(s, m, dt) {
  if (m.hp <= 0) {
    m.dead += dt
    return
  }
  m.voice -= dt
  if (m.voice <= 0) {
    if (random(s) < 0.66) s.emit('growl', m)
    m.voice = 2.7 + random(s) * 5
  }
  m.impact = Math.max(0, m.impact - dt * 4.9)
  const prevX = m.x,
    prevZ = m.z
  if (m.roaming) {
    const a = s.time * 0.235 + m.id
    m.u = m.entry + 2.45 * (sin(a) - sin(m.id))
    m.d = m.origin - 2.45 * (cos(a) - cos(m.id))
  } else {
    const front = s.alerts[m.side]
    front.alive++
    // The impact frame puts a wrist 84 cm in front of the root.
    // Some bays have a retaining barrier set 74 cm ahead of the wall.
    if (m.d <= 23.65 && m.post === undefined) reservePosition(s, m)
    const bay = Math.floor((m.post ?? 0) / 2)
    const offset = (bay % 3 === 0 ? 17.84 : 18.56) + 0.036 * sin(m.id * 38)
    let pace = m.pace * (1 - m.impact * 0.56)
    if (m.post === undefined) {
      let want = m.slot
      // Skirt the covered cars on the outer road. Their approach lanes
      // also serve as predictable gaps to line up shots and throws.
      const lane = [-8, -5, -10, -12][m.side]
      if (m.d > 24 && Math.abs(want - lane) < 3)
        want = lane + 3 * Math.sign(want - lane || 1)
      for (let other of s.foes) {
        if (other === m || other.side !== m.side || other.hp <= 0) continue
        const diff = m.u - other.u
        if (Math.abs(diff) < 0.79 && Math.abs(m.d - other.d) < 0.86) {
          want = m.u + Math.sign(diff || m.id - other.id)
          if (other.d < m.d) pace *= 0.57
        }
      }
      m.u = towards(m.u, want, dt * pace * 0.68)
      m.d -= pace * dt
    } else if (m.d > offset || m.u !== m.slot) {
      const remaining = hypot(m.slot - m.u, m.d - offset)
      const k = Math.min(1, (pace * dt) / remaining)
      m.u = k === 1 ? m.slot : ease(m.u, m.slot, k)
      m.d = k === 1 ? offset : ease(m.d, offset, k)
    } else {
      m.hitting = true
      m.attackTime += dt
      m.nextHit -= dt
      if (m.nextHit <= 0) {
        m.nextHit += 1.85
        const amount = 8 + s.wave
        s.camp = Math.max(0, s.camp - amount)
        front.damage += amount
        front.flash = 1
        s.emit('strike', m)
      }
    }
  }
  Object.assign(m, sector(m.side, m.u, -m.d))
  m.speed = hypot(m.x - prevX, m.z - prevZ) / dt
  m.walked += m.speed * dt
  const dir =
    m.speed > 0.001 ? atan2(m.x - prevX, m.z - prevZ) : (-m.side * PI) / 2
  m.yaw = turn(m.yaw, dir, dt * 4.5)
}
export function step(s, input = {}, dt = 1 / 60) {
  if (s.phase === 'lost') return
  s.time += dt
  s.shake = Math.max(0, s.shake - dt * 1.73)
  if (s.phase === 'prep') {
    s.timer = Math.max(0, s.timer - dt)
    if (s.timer < 0.00001) start(s)
  }
  for (let alert of s.alerts) {
    alert.flash = Math.max(0, alert.flash - dt * 0.56)
    alert.alive = 0
  }
  if (s.phase === 'raid' && s.queue > 0) {
    s.nextSpawn -= dt
    if (s.nextSpawn <= 0 && s.foes.length < MAX_ACTORS) {
      const side = random(s) < 0.52 ? s.axis : Math.floor(random(s) * 4)
      spawn(s, side)
      s.queue--
      s.nextSpawn +=
        Math.max(0.25, 0.87 - s.wave * 0.065) * (0.58 + random(s) * 0.79)
    }
  }
  pilot(s, input, dt)
  ordnance(s, dt)
  for (const g of s.guards) atPost(s, g, dt)
  for (let i = s.foes.length - 1; i >= 0; i--) {
    let m = s.foes[i]
    approach(s, m, dt)
    if (m.dead > 3.26) s.foes.splice(i, 1)
  }
  if (!s.camp) {
    s.phase = 'lost'
    s.emit('lost', {})
  } else if (s.phase === 'raid' && s.remaining === 0) finish(s)
}

// Two small groups alternate lines. Dialogue, hand gestures and attentive
// head turns share this clock, even if the listener changes languages.
export function conversation(s, group) {
  if (s.phase !== 'prep' || s.timer <= 7) return null
  const clock = s.time + group * 7
  const elapsed = clock % 22
  const turn = Math.floor(elapsed / 4.05)
  if (turn > 2) return null
  const index = (Math.floor(clock / 22) % 2) * 3 + turn
  const local = elapsed - 4.05 * turn
  const duration = 3.81
  if (local >= duration) return null
  const edge = clamp(
    Math.min(local, duration - local, s.timer - 7) / 0.47,
    0,
    1,
  )
  return { index, speaker: index % 2, emphasis: edge * edge * (3 - 2 * edge) }
}
