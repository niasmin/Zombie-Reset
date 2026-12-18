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
    focus: 0,
    heavyCD: 0,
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
    let e = infected(i, x, z, type, max)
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
function infected(i, x, z, type, max) {
  return {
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
}
// The same district plan drives physics, the street map and the rendered city.
export const districts = [
  { name: 'โรงพยาบาล', x: -40, z: 34, color: '#ff7770' },
  { name: 'ตลาดเก่า', x: 40, z: 34, color: '#ffc262' },
  { name: 'ศูนย์วิจัย', x: 40, z: -36, color: '#6be6ff' },
  { name: 'สถานีไฟฟ้า', x: -40, z: -36, color: '#d399ff' },
]
export const orders = ['ตามมา', 'บุก', 'เฝ้าจุด']
export const cityLimit = 60
export const capacity = (w) => 2 + w.rank
export const price = (w) => 2 * w.rank + 1
const sectorBlocks = () => {
  const blocks = layout(0)
  const add = (x, z, w, d, h, k) => blocks.push({ x, z, w, d, h, k })
  for (const s of [-1, 1]) {
    for (const z of [-45, -35, -16, -6, 14, 24, 44])
      add(s * 23, z, 10, 10, z === -16 || z === 24 ? 24 : 12, 'tower')
    for (const z of [-18, 5, 18]) add(s * 48, z, 10, 10, 12, 'tower')
    for (const z of [-52, 51]) {
      add(s * 37, z, 6, 5, 2.3, 'truck')
      add(s * 43, z, 4, 4, 1.1, 'crate')
    }
    add(s * 37, 1, 4, 4, 1.1, 'crate')
    add(s * 37, -4, 5, 6, 2.3, 'truck')
    add(s * 37, -10, 6, 6, 3.6, 'roof')
    for (const z of [-44, -23, 14, 41]) add(s * 32, z, 2, 4, 1.26, 'car')
    add(s * 10, -46, 2, 4, 1.26, 'car')
    add(s * 8, 38, 5, 5, 1.2, 'crate')
  }
  return blocks
}
function enlist(w, type, x, z) {
  let max = (type === 'elite' ? 135 : 85) + (w.rank - 1) * 25
  w.squad.push({
    id: 'a' + w.squad.length,
    type,
    ally: true,
    x,
    y: 0,
    z,
    yaw: 0,
    hp: max,
    max,
    run: 0,
    stun: 0,
    cd: 0,
    inv: 0,
    dead: 0,
    swing: 0,
    wind: 0,
  })
}
export function checkpoint(w) {
  return {
    version: 1,
    round: w.round,
    sites: w.items.filter((a) => a.done).map((a) => a.id),
    defeated: w.enemies.filter((a) => !a.hp).map((a) => a.id),
    rank: w.rank,
    cores: w.cores,
    units: w.squad.map((a) => a.type),
    time: w.time,
  }
}
export function city(save) {
  const w = world(0, { kind: 'city', count: 5 })
  if (
    save?.version !== 1 ||
    !Array.isArray(save.sites) ||
    !Array.isArray(save.defeated) ||
    !Array.isArray(save.units)
  )
    save = null
  Object.assign(w, {
    free: true,
    blocks: sectorBlocks(),
    round: clamp(save?.round | 0, 1, 10),
    time: Math.max(0, Number(save?.time) || 0),
    rank: clamp(save?.rank | 0, 1, 3),
    cores: clamp(save?.cores | 0, 0, 999),
    order: 0,
    squad: [],
    revision: 0,
  })
  w.items = districts.map((d, i) => ({
    ...d,
    id: 'site' + i,
    y: 0,
    done: !!save?.sites.includes('site' + i),
  }))
  w.n = w.items.filter((a) => a.done).length
  function spawn(x, z, type, site) {
    const max =
      (type === 'boss' ? 850 : type === 'elite' ? 165 : 81) +
      (w.round - 1) * (type === 'boss' ? 120 : 17)
    w.enemies.push({ ...infected(w.enemies.length, x, z, type, max), site })
  }
  for (const d of w.items) {
    for (const [x, z] of [
      [-6, -3],
      [6, 2],
      [0, 6],
      [1, -4],
    ])
      spawn(d.x + x, d.z + z, z === -4 ? 'elite' : 'walker', d.id)
  }
  for (const s of [-1, 1]) {
    spawn(34 * s, 7, 'walker')
    spawn(13 * s, 33, 'walker')
    spawn(10 * s, -39, 'elite')
    spawn(51 * s, -4, 'walker')
  }
  if (w.n === 4) awaken(w)
  for (const m of w.enemies) {
    if (m.type !== 'boss' && save?.defeated.includes(m.id)) m.hp = 0
    else if (Number(m.id.slice(1)) < 5) m.hp = m.max += (w.round - 1) * 17
  }
  let units = save?.units.length ? save.units : ['walker']
  for (const [i, t] of units.slice(0, capacity(w)).entries())
    enlist(
      w,
      t === 'elite' ? 'elite' : 'walker',
      (i % 2 ? -1 : 1) * (1.7 + Math.floor(i / 2)),
      17 + Math.floor(i / 2) * 1.25,
    )
  return w
}
export function guards(w, d) {
  return w.enemies.filter((m) => m.site === d.id && m.hp)
}
export function recruitable(w, p) {
  return nearby(
    p,
    w.enemies,
    4,
    (m) =>
      !m.hp &&
      m.dead > 0 &&
      m.type !== 'boss' &&
      !m.taken &&
      clear(w.blocks, p, m),
  )
}
function command(w, p, actions) {
  if (actions.includes('order')) {
    w.order = (w.order + 1) % orders.length
    w.post = { x: p.x, z: p.z, y: 0 }
    emit(w, p, 'order', orders[w.order])
  }
  if (actions.includes('upgrade')) {
    if (w.rank === 3 || w.cores < price(w))
      emit(w, p, 'note', w.rank === 3 ? 'ระดับสูงสุด' : 'ใช้ ' + price(w) + ' ผลึก')
    else {
      w.cores -= price(w)
      w.rank++
      for (const a of w.squad) a.hp = a.max += 25
      emit(w, p, 'order', 'กองทัพ Lv. ' + w.rank)
      w.revision++
    }
  }
  if (actions.includes('recruit')) {
    const m = recruitable(w, p)
    if (!m || w.squad.length >= capacity(w))
      emit(w, p, 'note', !m ? 'เข้าใกล้ซอมบี้ที่ล้ม' : 'ทีมเต็ม')
    else {
      m.taken = true
      m.dead = 0
      enlist(w, m.type, m.x, m.z)
      emit(w, m, 'order', m.type === 'elite' ? 'รับผู้กลายพันธุ์' : 'เข้าร่วมทีม')
      w.revision++
    }
  }
}
function activate(w, p, d) {
  if (guards(w, d).length) return emit(w, p, 'note', 'กำจัดผู้เฝ้าเขตก่อน')
  d.done = true
  w.n++
  w.cores += 2
  for (const a of [p, ...w.squad]) a.hp = a.max
  w.revision++
  emit(w, d, 'order', 'ยึดเขตสำเร็จ +2')
  if (w.n === 4) awaken(w)
}
function awaken(w) {
  w.enemies.push(
    infected(w.enemies.length, 0, -50, 'boss', 850 + (w.round - 1) * 120),
  )
}
// Recall stragglers only onto walkable ground.
function updateSquad(w, p, dt) {
  let anchor = w.order === 2 ? w.post : p
  for (const [i, a] of w.squad.entries()) {
    a.run = 0
    for (const k of ['inv', 'cd', 'swing', 'stun', 'dead'])
      a[k] = Math.max(0, a[k] - dt)
    if (!a.hp) {
      if (a.dead > 0) continue
      a.hp = a.max
      a.inv = 2
      a.recall = true
    }
    if (a.stun || a.swing || !p.hp) continue
    let offset = (i % 2 ? -1 : 1) * (1.55 + Math.floor(i / 2) * 0.9)
    const slot = {
      x: anchor.x + Math.cos(p.yaw) * offset - Math.sin(p.yaw) * 1.45,
      z: anchor.z + Math.sin(p.yaw) * offset + Math.cos(p.yaw) * 1.45,
      y: 0,
    }
    if (
      floor(w.blocks, slot, 0.3) ||
      Math.abs(slot.x) > cityLimit ||
      Math.abs(slot.z) > cityLimit
    )
      Object.assign(slot, anchor)
    if ((a.recall || dist(a, anchor) > 14) && !floor(w.blocks, slot, 0.3)) {
      a.x = slot.x
      a.z = slot.z
      a.recall = false
    }
    a.sneak = w.order === 0 && p.sneak
    let target =
      !a.sneak &&
      nearby(
        a,
        w.enemies,
        w.order === 1 ? 13 : 7,
        (m) =>
          m.hp &&
          (w.order === 1 || m.alert || w.order === 2) &&
          dist(m, anchor) < (w.order === 1 ? 15 : 8) &&
          clear(w.blocks, a, m),
      )
    let goal = target || slot
    const d = dist(a, goal)
    if (d > 0.16) a.yaw = angle(a, goal)
    if (target && d < 1.9) {
      if (!a.cd) {
        a.swing = 0.36
        a.cd = 1.32
        hit(
          w,
          p,
          target,
          (a.type === 'elite' ? 24 : 14) + 5 * (w.rank - 1),
          'ally',
        )
      }
    } else if (d > 0.55) {
      let v = dt * Math.min(6.8, d * 3.2)
      let prev = { x: a.x, z: a.z }
      move(w, a, v * Math.sin(a.yaw), -v * Math.cos(a.yaw))
      if (dist(prev, a) < v * 0.23)
        move(w, a, v * Math.cos(a.yaw), v * Math.sin(a.yaw))
      a.run = 0.8
    }
    for (const b of w.squad)
      if (a !== b && b.hp && dist(a, b) < 1.06)
        move(w, a, (a.x - b.x) * dt * 4, (a.z - b.z) * dt * 4)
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
  const limits = w.free ? [cityLimit, cityLimit, cityLimit] : bounds
  let u = a.x,
    v = a.z
  a.x = clamp(a.x + x, -limits[0], limits[0])
  if (floor(w.blocks, a, 0.26) > a.y + 0.08) a.x = u
  a.z = clamp(a.z + z, -limits[1], limits[2])
  if (floor(w.blocks, a, 0.26) > a.y + 0.08) a.z = v
}
function hit(w, p, m, dmg, kind = 'hit') {
  if (m.hp <= 0) return
  m.hp = Math.max(0, m.hp - dmg)
  m.alert = true
  if (
    kind !== 'ally' &&
    (m.type !== 'boss' || !['hit', 'heavy'].includes(kind))
  ) {
    m.stun = kind === 'counter' ? 1.16 : 0.43
    m.wind = 0
  }
  p.energy = Math.min(100, p.energy + (kind === 'ally' ? 2 : 10))
  emit(w, m, kind, dmg)
  if (!m.hp) {
    m.dead = w.free ? 10 : 1.4
    if (w.free) {
      w.cores += m.type === 'elite' ? 2 : 1
      if (m.type === 'boss') w.n++
      w.revision++
    }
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
    'focus',
    'heavyCD',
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
    if (w.free) command(w, p, actions)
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
      if (
        nearby(
          p,
          w.enemies,
          4,
          (m) =>
            m.hp &&
            m.wind > 0 &&
            m.wind <= 0.22 &&
            dist(p, m) < (m.type === 'boss' ? 3.9 : 2.45) &&
            clear(w.blocks, p, m),
        )
      ) {
        p.focus = 2.3
        p.heavyCD = 0
        emit(w, p, 'perfect')
      }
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
          if (w.free) activate(w, p, sp.item)
          else {
            sp.item.done = true
            w.n++
            emit(w, sp.item, 'take')
          }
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
      } else if (actions.includes('heavy') && !p.heavyCD) {
        const focused = p.focus > 0
        const target = nearby(
          p,
          w.enemies,
          focused ? 7 : 4.6,
          (m) => m.hp && Math.abs(m.y - p.y) < 1.4 && clear(w.blocks, p, m),
        )
        p.yaw = target ? angle(p, target) : dir
        if (target) {
          let l = Math.max(0, dist(p, target) - 1.45)
          move(w, p, l * Math.sin(p.yaw), -l * Math.cos(p.yaw))
        }
        Object.assign(p, {
          combo: 3,
          chain: 0,
          swing: 0.52,
          sneak: false,
          focus: 0,
          inv: focused ? 0.52 : 0.17,
          heavyCD: 3.5,
        })
        emit(w, p, 'surge', focused ? 'สวนกลับสมบูรณ์' : 'พุ่งกระแทก')
        for (const m of w.enemies)
          if (
            m.hp &&
            dist(p, m) < 3.1 &&
            Math.abs(m.y - p.y) < 1.6 &&
            clear(w.blocks, p, m)
          )
            hit(w, p, m, focused ? 122 : 57, 'heavy')
      } else if (actions.includes('attack')) {
        p.combo = p.chain ? (p.combo % 3) + 1 : 1
        p.chain = 1.04
        p.swing = p.combo === 3 ? 0.52 : 0.34
        p.sneak = false
        let targets = w.enemies.filter(
          (m) =>
            m.hp &&
            dist(p, m) < 4.1 &&
            Math.abs(m.y - p.y) < 1.65 &&
            clear(w.blocks, p, m),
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
  const team = w.free ? [...w.heroes, ...w.squad] : w.heroes
  let boss = m.type === 'boss',
    p = nearby(m, team, 27, (a) => a.hp > 0)
  m.run = 0
  if (m.stun || !p) return
  if (boss && !m.frenzy && m.hp < m.max * 0.5) {
    m.frenzy = true
    emit(w, m, 'rage', 'คลุ้มคลั่ง')
  }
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
      m.cd = boss ? (m.frenzy ? 0.85 : 1.35) : 1.18
      m.swing = 0.36
      if (boss) emit(w, m, 'quake')
      for (let a of team) {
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
          a.heavyCD = 0
          a.focus = 2.3
          a.swing = 0.33
          a.combo = 2
          hit(w, a, m, 72, 'counter')
          continue
        }
        let damage = boss ? 34 : m.type === 'elite' ? 21 : 14
        a.hp = Math.max(0, a.hp - damage)
        a.inv = 0.7
        a.stun = 0.26
        a.dead = a.ally ? 14 : 5
        emit(w, a, 'hurt', damage)
      }
    }
    return
  }
  if (!m.alert || m.swing) return
  m.yaw += delta(m.yaw, angle(m, p)) * Math.min(1, dt * 7)
  if (d < (boss ? 3.25 : 1.85) && p.y < 1.4 && !m.cd && clear(w.blocks, p, m)) {
    m.wind = m.duration = boss
      ? m.frenzy
        ? 0.82
        : 1.22
      : m.type === 'elite'
        ? 0.69
        : 0.91
  } else if (d > (boss ? 2.4 : 1.25)) {
    let v =
        (boss ? (m.frenzy ? 3.8 : 2.42) : m.type === 'elite' ? 3.45 : 2.65) *
        dt,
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
  if (w.free) updateSquad(w, w.heroes[0], dt)
  for (let m of w.enemies) updateEnemy(w, m, dt)
  if (w.n >= w.q.count) w.over = 'win'
  else if (w.heroes.length && !w.heroes.some((a) => a.hp)) w.over = 'loss'
}
