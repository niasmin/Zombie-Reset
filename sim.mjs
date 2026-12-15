// Shared deterministic combat and traversal rules, in metres and seconds.
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const angle = (a, b) => Math.atan2(b.x - a.x, a.z - b.z)
export const delta = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a))
export const pad = (n) => String(n).padStart(2, '0')
const bounds = [16, 31, 23]
export function layout(ch) {
  const sign = ch % 2 ? -1 : 1
  const bank = [
    [-8, 13, 4, 4, 1.05, 'crate'],
    [-8, 8, 5, 6, 2.35, 'truck'],
    [-9, 2, 6, 6, 3.6, 'roof'],
    [8, 6, 4, 4, 1.15, 'crate'],
    [9, 1, 5, 6, 2.4, 'truck'],
    [10, -5, 6, 6, 3.7, 'roof'],
    [-12, -9, 5, 4, 1.2, 'crate'],
    [-11, -14, 6, 6, 2.45, 'truck'],
    [-10, -20, 7, 6, 3.8, 'roof'],
    [7, -17, 4, 4, 1.1, 'crate'],
    [8, -22, 5, 6, 2.38, 'truck'],
    [9, -27, 6, 4, 3.7, 'roof'],
    [5.2, 15, 2.1, 4, 1.26, 'car'],
    [-3, -8, 2.1, 4.4, 1.26, 'car'],
    [2, -2, 2, 2, 1, 'crate'],
    [-4, -25, 2, 4.4, 1.26, 'car'],
    [13, 14, 2, 4.5, 1.26, 'car'],
  ]
  return bank.map(([x, z, w, d, h, k], i) => ({
    x: x * sign,
    z: z + (i < 12 ? 0 : (ch % 3) * 1.25),
    w,
    d,
    h,
    k,
  }))
}
const inside = (a, b, r = 0) =>
  Math.abs(a.x - b.x) < b.w / 2 + r && Math.abs(a.z - b.z) < b.d / 2 + r
export function floor(blocks, a, r = 0.08) {
  let h = 0
  for (let b of blocks) if (inside(a, b, r)) h = Math.max(h, b.h)
  return h
}
export function clear(blocks, a, b) {
  const length = dist(a, b),
    n = Math.ceil(length / 0.45)
  for (let j = 1; j < n; j++) {
    let t = j / n
    if (
      floor(blocks, { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }, 0) >
      a.y + (b.y - a.y) * t + 0.96
    )
      return false
  }
  return true
}
export function objective(q, m) {
  return q.kind === 'kill' || m.type === q.kind
}
export function nearby(p, ary, max, filter = () => true) {
  let best = null
  for (let m of ary) {
    let d = dist(m, p)
    if (d < max && filter(m)) {
      best = m
      max = d
    }
  }
  return best
}
export function special(w, p) {
  let e = nearby(
    p,
    w.enemies,
    3.35,
    (m) =>
      m.hp > 0 &&
      ((p.y - m.y > 1.3 && p.vy <= 1) ||
        (p.sneak &&
          !m.alert &&
          Math.abs(delta(m.yaw, angle(m, p))) > 1.5 &&
          Math.abs(p.y - m.y) < 1 &&
          clear(w.blocks, p, m))),
  )
  if (e) return { kind: p.y - e.y > 1.3 ? 'air' : 'silent', e }
  let item = nearby(
    p,
    w.items,
    2.25,
    (a) => Math.abs(p.y - a.y) < 1.3 && !a.done,
  )
  return item ? { kind: 'take', item } : null
}
export function hero(id, name, index = 0) {
  return {
    id,
    name,
    x: [0, -2, 2, -4][index % 4],
    z: 18,
    y: 0,
    yaw: 0,
    vy: 0,
    hp: 120,
    max: 120,
    energy: 40,
    guard: 0,
    dash: 0,
    swing: 0,
    stun: 0,
    dodgeCD: 0,
    parryCD: 0,
    combo: 0,
    chain: 0,
    inv: 0,
    sneak: false,
    run: 0,
    dead: 0,
    climb: 0,
  }
}
export function world(ch, q) {
  let blocks = layout(ch),
    enemies = [],
    items = [],
    flip = ch % 2 ? -1 : 1
  let spots = [
    [0, 10],
    [-4.7, 3],
    [5, -4],
    [-1, -14],
    [3.5, -22],
    [-7, -10],
    [13, 2],
    [-13, 7],
    [4, 10],
    [0, -26],
    [11, -13],
    [-4, 14],
  ]
  let num =
    q.kind === 'boss'
      ? 5
      : Math.min(11, Math.max(5 + Math.floor(ch / 4), q.count + 1))
  for (let i = 0; i < num; i++) {
    let type =
      q.kind === 'boss' && i === 3
        ? 'boss'
        : (q.kind === 'elite' && i % 2 === 1) || (ch > 5 && i === 4)
          ? 'elite'
          : 'walker'
    let [x, z] = spots[i]
    x *= flip
    let max =
      type === 'boss'
        ? 320 + ch * 8
        : type === 'elite'
          ? 133 + ch * 2
          : 68 + ch * 2
    let e = {
      id: 'z' + i,
      x,
      z,
      hx: x,
      hz: z,
      y: 0,
      yaw: i === 0 ? 0 : i * 0.92,
      type,
      hp: max,
      max,
      alert: false,
      awareness: 0,
      wind: 0,
      cd: 0,
      stun: 0,
      run: 0,
      dead: 0,
      swing: 0,
    }
    while (floor(blocks, e, 0.55)) e.x += e.x < 0 ? 1 : -1
    e.hx = e.x
    enemies.push(e)
  }
  if (['box', 'radio', 'crystal'].includes(q.kind)) {
    let slots = [
      [0, 5, 8, 11],
      [3, 2, 9, 8],
      [1, 6, 11, 5],
    ][ch % 3]
    for (let i = 0; i < q.count; i++) {
      let a = blocks[slots[i]]
      items.push({ x: a.x, z: a.z, y: a.h, id: 'i' + i, done: false })
    }
  }
  return {
    ch,
    q,
    blocks,
    heroes: [],
    enemies,
    items,
    n: 0,
    time: 0,
    events: [],
    seq: 0,
    over: '',
    age: 0,
  }
}
function emit(w, a, k, v) {
  w.events.push({
    id: ++w.seq,
    x: a.x,
    y: a.y,
    z: a.z,
    k,
    v,
    who: a.id,
    t: w.time,
  })
}
function move(w, a, x, z) {
  let u = a.x,
    v = a.z
  a.x = clamp(a.x + x, -bounds[0], bounds[0])
  if (floor(w.blocks, a, 0.26) > a.y + 0.08) a.x = u
  a.z = clamp(a.z + z, -bounds[1], bounds[2])
  if (floor(w.blocks, a, 0.26) > a.y + 0.08) a.z = v
}
function hit(w, p, m, dmg, kind = 'hit') {
  if (m.hp <= 0) return
  m.hp = Math.max(0, m.hp - dmg)
  m.alert = true
  if (m.type !== 'boss' || kind !== 'hit') {
    m.stun = kind === 'counter' ? 1.16 : 0.43
    m.wind = 0
  }
  p.energy = Math.min(100, p.energy + 10)
  emit(w, m, kind, dmg)
  if (!m.hp) {
    m.dead = 1.4
    if (objective(w.q, m)) w.n++
    p.hp = Math.min(p.max, p.hp + 9)
  }
}
function updateHero(w, p, input, dt) {
  let { x = 0, z = 0, yaw = 0, actions = [] } = input
  for (let k of [
    'guard',
    'dash',
    'stun',
    'swing',
    'dodgeCD',
    'parryCD',
    'chain',
    'inv',
  ])
    p[k] = Math.max(0, p[k] - dt)
  if (!p.hp) {
    if (w.heroes.some((a) => a.hp > 0) && (p.dead -= dt) <= 0) {
      Object.assign(p, hero(p.id, p.name))
      p.inv = 2
    }
    return
  }
  if (p.climb > 0) {
    p.climb = Math.max(0, p.climb - dt)
    let u = 1 - p.climb / 0.51
    p.y =
      p.sy +
      (p.ty - p.sy) * Math.sin((u * Math.PI) / 2) +
      0.14 * Math.sin(Math.PI * u)
    p.x = p.sx + (p.tx - p.sx) * u * u
    p.z = p.sz + (p.tz - p.sz) * u * u
    return
  }
  let ground = floor(w.blocks, p, 0.26),
    land = p.y <= ground + 0.02 && p.vy <= 0
  let speed = Math.min(1, Math.hypot(x, z)),
    dir = speed > 0.1 ? Math.atan2(x, -z) : yaw
  if (!p.stun) {
    if (actions.includes('sneak')) p.sneak = !p.sneak
    if (actions.includes('jump') && land && !p.dash) {
      let tx = p.x + Math.sin(dir) * 1.24,
        tz = p.z - Math.cos(dir) * 1.24,
        ty = floor(w.blocks, { x: tx, z: tz }, -0.06)
      if (ty > p.y + 0.4 && ty <= p.y + 1.65) {
        Object.assign(p, {
          climb: 0.51,
          tx,
          tz,
          ty,
          sx: p.x,
          sz: p.z,
          sy: p.y,
          yaw: dir,
          vy: 0,
          sneak: false,
        })
        return
      }
      p.vy = 7.48
      p.sneak = false
    }
    if (actions.includes('dodge') && !p.dodgeCD) {
      Object.assign(p, {
        dash: 0.39,
        inv: 0.43,
        dodgeCD: 0.89,
        yaw: speed > 0.1 ? dir : yaw + Math.PI,
        sneak: false,
        swing: 0,
      })
      emit(w, p, 'dash')
    }
    if (actions.includes('parry') && !p.parryCD && !p.dash) {
      p.guard = 0.47
      p.parryCD = 0.84
      p.sneak = false
    }
    if (!p.dash && !p.swing) {
      let sp = special(w, p)
      if (actions.includes('use') && sp) {
        if (sp.item) {
          sp.item.done = true
          w.n++
          emit(w, sp.item, 'take')
        } else {
          let e = sp.e
          p.yaw = angle(p, e)
          p.inv = 0.65
          p.swing = 0.48
          p.combo = 3
          p.sneak = false
          if (sp.kind === 'air') {
            p.x = e.x - Math.sin(p.yaw) * 0.8
            p.z = e.z + Math.cos(p.yaw) * 0.8
            p.y = e.y
            p.vy = 0
          }
          hit(w, p, e, e.type === 'boss' ? 125 : e.hp, sp.kind)
        }
      } else if (actions.includes('power') && p.energy >= 100) {
        p.energy = 0
        p.inv = 0.68
        p.swing = 0.53
        p.combo = 3
        emit(w, p, 'pulse')
        for (let m of w.enemies)
          if (m.hp && dist(p, m) < 6.4) hit(w, p, m, 85, 'blast')
      } else if (actions.includes('attack')) {
        p.combo = p.chain ? (p.combo % 3) + 1 : 1
        p.chain = 1.04
        p.swing = p.combo === 3 ? 0.52 : 0.34
        p.sneak = false
        let targets = w.enemies.filter(
          (m) => m.hp && Math.abs(m.y - p.y) < 1.65 && clear(w.blocks, p, m),
        )
        let e =
          targets.find((m) => m.id === input.lock && dist(m, p) < 4) ||
          nearby(p, targets, 3.65)
        p.yaw = e ? angle(p, e) : dir
        if (e && dist(e, p) > 1.35) {
          let l = Math.min(1.15, dist(e, p) - 1.3)
          move(w, p, l * Math.sin(p.yaw), -l * Math.cos(p.yaw))
        }
        emit(w, p, 'swipe', p.combo)
        for (let m of targets)
          if (dist(m, p) < 2.65 && Math.abs(delta(p.yaw, angle(p, m))) < 1.45)
            hit(w, p, m, [0, 26, 32, 51][p.combo])
      }
    }
  }
  if (p.dash) {
    move(w, p, Math.sin(p.yaw) * dt * 9, -Math.cos(p.yaw) * dt * 9)
    p.run = 0
  } else if (!p.stun && speed > 0.1) {
    if (!p.swing) p.yaw += delta(p.yaw, dir) * Math.min(1, dt * 17)
    p.run = speed * (p.sneak ? 0.42 : p.swing ? 0.38 : 1)
    move(w, p, Math.sin(dir) * dt * 6 * p.run, -Math.cos(dir) * dt * 6 * p.run)
  } else p.run = 0
  p.vy -= 18 * dt
  p.y += p.vy * dt
  ground = floor(w.blocks, p, 0.26)
  if (p.y <= ground) {
    p.y = ground
    p.vy = 0
  }
}
function updateEnemy(w, m, dt) {
  if (!m.hp) {
    m.dead = Math.max(0, m.dead - dt)
    return
  }
  for (let k of ['cd', 'swing', 'stun']) m[k] = Math.max(0, m[k] - dt)
  let boss = m.type === 'boss',
    p = nearby(m, w.heroes, 120, (a) => a.hp > 0)
  m.run = 0
  if (m.stun || !p) return
  let d = dist(m, p),
    facing = Math.abs(delta(m.yaw, angle(m, p))) < 1.15
  let sense = p.sneak ? (facing ? 6.2 : 1.15) : facing ? 10 : 5.8
  if (boss) sense += 4
  if (d < sense && clear(w.blocks, p, m))
    m.awareness = Math.min(1, m.awareness + dt * (p.sneak ? 1.25 : 3.4))
  else m.awareness = Math.max(0, m.awareness - dt * 0.6)
  if (m.awareness >= 1 || d < 0.86) m.alert = true
  if (d > 18 && !m.wind) m.alert = false
  if (m.wind > 0) {
    m.wind = Math.max(0, m.wind - dt)
    if (!m.wind) {
      m.cd = boss ? 1.35 : 1.18
      m.swing = 0.36
      if (boss) emit(w, m, 'quake')
      for (let a of w.heroes) {
        if (
          !a.hp ||
          a.inv ||
          a.y > 1.45 ||
          dist(m, a) > (boss ? 3.9 : 2.45) ||
          (!boss && Math.abs(delta(m.yaw, angle(m, a))) > 1.36) ||
          !clear(w.blocks, m, a)
        )
          continue
        if (a.guard) {
          a.yaw = angle(a, m)
          a.inv = 0.42
          a.parryCD = 0
          a.swing = 0.33
          a.combo = 2
          hit(w, a, m, 72, 'counter')
          continue
        }
        let damage = boss ? 34 : m.type === 'elite' ? 21 : 14
        a.hp = Math.max(0, a.hp - damage)
        a.inv = 0.7
        a.stun = 0.26
        a.dead = 5
        emit(w, a, 'hurt', damage)
      }
    }
    return
  }
  if (!m.alert || m.swing) return
  m.yaw += delta(m.yaw, angle(m, p)) * Math.min(1, dt * 7)
  if (d < (boss ? 3.25 : 1.85) && p.y < 1.4 && !m.cd && clear(w.blocks, p, m)) {
    m.wind = m.duration = boss ? 1.22 : m.type === 'elite' ? 0.69 : 0.91
  } else if (d > (boss ? 2.4 : 1.25)) {
    let v = (boss ? 2.42 : m.type === 'elite' ? 3.45 : 2.65) * dt,
      a = angle(m, p)
    let x = m.x,
      z = m.z
    move(w, m, Math.sin(a) * v, -Math.cos(a) * v)
    if (dist(m, { x, z }) < v * 0.23)
      move(w, m, Math.cos(a) * v, Math.sin(a) * v)
    m.run = 0.55
  }
  for (let b of w.enemies)
    if (b !== m && b.hp && dist(m, b) < 1.02)
      move(w, m, (m.x - b.x) * dt * 3, (m.z - b.z) * dt * 3)
}
export function step(w, inputs, dt) {
  if (w.over) {
    w.age += dt
    return
  }
  w.time += dt
  w.events = w.events.filter((e) => w.time - e.t < 0.65)
  for (let p of w.heroes) updateHero(w, p, inputs[p.id] || {}, dt)
  for (let m of w.enemies) updateEnemy(w, m, dt)
  if (w.n >= w.q.count) w.over = 'win'
  else if (w.heroes.length && !w.heroes.some((a) => a.hp)) w.over = 'loss'
}
