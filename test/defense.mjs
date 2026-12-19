import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import {
  bodyScale,
  footwork,
  stride,
  stepTarget,
  uniforms,
} from '../defense/gait.mjs'
import {
  action,
  aim,
  conversation,
  guns,
  items,
  loadout,
  MAX_ACTORS,
  MAX_HP,
  newGame,
  nearby,
  PREP,
  purchase,
  skip,
  step,
} from '../defense/sim.mjs'
import {
  stations,
  DECK,
  sector,
  traversable,
  walkHeight,
} from '../defense/layout.mjs'

const advance = (s, n, input = {}) => {
  for (let i = 0; i < Math.round(n * 60); i++) step(s, input)
}
test('All four stairways lead to a connected walkway and have side rails', () => {
  for (let i = 0; i < 4; i++) {
    const s = newGame(),
      p = s.player
    Object.assign(p, { x: 0, z: 0, yaw: (Math.PI * i) / 2 })
    advance(s, 3, { z: 1, sprint: true })
    assert.equal(p.y, DECK)
    assert.ok(Math.max(Math.abs(p.x), Math.abs(p.z)) > 16.4)
    advance(s, 5, { x: 1, sprint: true })
    assert.equal(p.y, DECK)
    assert.ok(Math.min(Math.abs(p.x), Math.abs(p.z)) > 16.3)
    assert.equal(traversable(1.2, 10, walkHeight(0, 10)), false)
    assert.equal(traversable(0, 12, 0), false)
  }
})
test('10,000 shared hit points, six wandering infected and eight guards', () => {
  const s = newGame()
  assert.equal(s.camp, 10000)
  assert.equal(s.timer, 180)
  assert.equal(s.guards.length, 8)
  assert.equal(new Set(s.guards.map((g) => g.gun)).size, 3)
  assert.equal(s.foes.filter((m) => m.roaming).length, 6)
  assert.ok(!Object.hasOwn(s.player, 'hp'))
  advance(s, PREP - 1)
  assert.equal(s.phase, 'prep')
  assert.equal(s.camp, MAX_HP)
  advance(s, 1)
  assert.equal(s.phase, 'raid')
  for (let g of s.guards) assert.equal(g.u, g.home)
})
test('Skip leaves a short rally and returns every guard from patrol', () => {
  const s = newGame()
  advance(s, 6.6)
  assert.ok(s.guards.some((g) => Math.abs(g.u - g.home) > 2))
  skip(s)
  advance(s, 5)
  assert.equal(s.phase, 'raid')
  for (const g of s.guards) assert.equal(g.u, g.home)
})
test('Both trading counters enforce distance, limits and cash', () => {
  for (let [i, st] of stations.entries()) {
    const s = newGame(),
      p = s.player
    const start = s.cash
    assert.equal(purchase(s, 'auto'), 'range')
    assert.equal(s.cash, start)
    Object.assign(p, { x: st.x, z: st.z + Math.cos(st.face) * 1.8 })
    assert.equal(nearby(s), i)
    assert.equal(purchase(s, 'auto'), 'bought')
    assert.equal(p.ammo.auto.reserve, guns.auto.reserve + items.auto.box)
    assert.equal(purchase(s, 'frag'), 'bought')
    assert.equal(p.frags, 4)
    assert.equal(purchase(s, 'pistol'), 'poor')
    s.cash = 5000
    p.frags = 6
    assert.equal(purchase(s, 'frag'), 'full')
    p.z = st.z - Math.cos(st.face) * 1.7
    assert.equal(purchase(s, 'rifle'), 'range')
  }
})
test('Switching cancels a reload, then each magazine conserves ammo', () => {
  const s = newGame(),
    p = s.player
  advance(s, 0.36, { fire: true })
  assert.equal(p.ammo.auto.mag, 56)
  action(s, 'reload')
  advance(s, 0.44)
  action(s, 'pistol')
  advance(s, 1)
  assert.equal(p.ammo.auto.mag, 56)
  for (let id of loadout) {
    action(s, id)
    advance(s, 1)
    const a = p.ammo[id]
    const prev = a.mag + a.reserve
    advance(s, 0.05, { fire: true })
    assert.ok(p.kick > 0)
    action(s, 'reload')
    advance(s, guns[id].reload + 0.01)
    assert.equal(a.mag, guns[id].mag)
    assert.equal(a.mag + a.reserve, prev - 1)
  }
})
test('Ground fire hits the wall, tower fire can score headshots', () => {
  const s = newGame()
  let m = s.foes[0]
  Object.assign(m, { x: 0, z: -26, head: { x: 0, y: 1.6, z: -26 } })
  const o = { x: 0, y: 1.6, z: 0 },
    v = { x: 0, y: 0, z: -1 }
  assert.equal(aim(s, o, v).victim, null)
  const h = aim(s, { x: 0, y: 4.48, z: -16 }, { x: 0, y: -0.288, z: -1 })
  assert.equal(h.victim, m)
  assert.equal(h.critical, true)
})
test('A thrown grenade explodes once, uses inventory and spares the camp', () => {
  const events = []
  const s = newGame((type, a) => events.push(type))
  Object.assign(s.player, { x: 0, z: -16.2, y: DECK, pitch: -0.44 })
  action(s, 'frag')
  advance(s, 0.55)
  assert.equal(s.bombs.length, 1)
  assert.equal(s.player.frags, 2)
  advance(s, 3)
  assert.equal(s.bombs.length, 0)
  assert.equal(events.filter((e) => e === 'blast').length, 1)
  assert.equal(s.camp, MAX_HP)
})
test('Unassisted guards can clear multiple waves, damage persists and defeat is terminal', () => {
  const s = newGame(() => {}, 881)
  const start = s.cash
  let previous = MAX_HP,
    lastCash = start
  for (let i = 0; i < 42000 && s.phase !== 'lost'; i++) {
    if (s.phase === 'prep' && s.timer === PREP) {
      if (s.wave > 1) assert.ok(s.cash > lastCash)
      lastCash = s.cash
      skip(s)
    }
    step(s)
    assert.ok(s.camp <= previous && s.camp >= 0)
    previous = s.camp
  }
  assert.ok(s.cleared >= 2)
  assert.equal(s.phase, 'lost')
  assert.equal(s.camp, 0)
  const time = s.time
  advance(s, 5, { fire: true })
  assert.equal(s.time, time)
})

test('English and Thai cover identical menus, equipment and ambient dialogue', async () => {
  const { en, th } = await import('../defense/language.js')
  assert.deepEqual(Object.keys(en).sort(), Object.keys(th).sort())
  for (let id of loadout) assert.ok(en[id] && th[id] && en[id] !== th[id])
  for (let language of [en, th]) {
    assert.equal(language.compass.length, 4)
    assert.ok(
      language.ambient.every(
        (list) => list.length === 6 && list.every((pair) => pair.length === 2),
      ),
    )
  }
})

test('Bunk aisles are open and the cots, walls and ridge poles block movement', () => {
  for (let sign of [-1, 1]) {
    const px = 7.65 * sign
    assert.equal(walkHeight(px, -7.8 * sign), 0.116)
    assert.ok(traversable(px, -7.8 * sign, 0.116))
    assert.ok(!traversable(px, -5.73 * sign, 0))
    assert.ok(!traversable(px + 1.36, -8.08 * sign, 0.116))
    assert.ok(!traversable(px, -9.87 * sign, 0.116))
    const s = newGame(),
      p = s.player
    Object.assign(p, {
      x: px + 0.48 * sign,
      z: -4.95 * sign,
      yaw: sign === 1 ? 0 : Math.PI,
    })
    advance(s, 0.85, { z: 1 })
    assert.equal(p.y, 0.116)
    assert.ok(Math.abs(p.z) > 7.7)
  }
})

test('Terrain contact precedes a farther infected, preserving the material and normal', () => {
  const s = newGame()
  const o = { x: 0, y: 1.5, z: -19 },
    v = { x: 0, y: 0, z: -1 }
  const m = s.foes[0]
  Object.assign(m, { x: 0, z: -26, head: { x: 0, y: 1.5, z: -26 } })
  s.foes = [m]
  const normal = { x: 0, y: 0, z: 1 }
  s.intersect = () => ({ dist: 3, normal, surface: 'metal' })
  const h = aim(s, o, v)
  assert.equal(h.victim, null)
  assert.equal(h.critical, false)
  assert.equal(h.surface, 'metal')
  assert.deepEqual(h.normal, normal)
  assert.deepEqual(h.point, { x: 0, y: 1.5, z: -22 })
  s.intersect = () => ({ dist: 9, surface: 'timber' })
  assert.equal(aim(s, o, v).victim, m)
})

test('Both conversation groups take turns, leave pauses and stop when called to the wall', () => {
  const s = newGame()
  for (let group = 0; group < 2; group++) {
    const lines = new Set()
    let quiet = 0
    for (let i = 0; i < 44 * 60; i++) {
      s.time = i / 60
      const line = conversation(s, group)
      if (!line) {
        quiet++
        continue
      }
      lines.add(line.index)
      assert.equal(line.speaker, line.index % 2)
      assert.ok(line.emphasis >= 0 && line.emphasis <= 1)
    }
    assert.equal(lines.size, 6)
    assert.ok(quiet > 16 * 60)
    s.timer = 5
    assert.equal(conversation(s, group), null)
    s.timer = PREP
  }
  s.phase = 'raid'
  s.time = 0
  assert.equal(conversation(s, 0), null)
})

test('Aiming, climbing and sprinting keep alternating footfalls in sync', () => {
  const steps = [],
    guards = []
  const s = newGame((kind, a) => {
    if (kind === 'step') steps.push(a)
    if (kind === 'patrol') guards.push(a)
  })
  advance(s, 1, { z: 1, aim: true })
  advance(s, 3.1, { z: 1, sprint: true })
  assert.ok(guards.length > 2)
  assert.ok(steps.some((o) => o.wood) && steps.some((o) => !o.wood))
  assert.equal(steps.length, Math.floor(s.player.step))
  for (let i = 1; i < steps.length; i++)
    assert.notEqual(steps[i].left, steps[i - 1].left)
  const total = steps.length
  advance(s, 1, { z: 1 })
  assert.equal(steps.length, total)
})

test('A rifle drops out of the scope for the bolt stroke and returns on a held aim', () => {
  const s = newGame()
  action(s, 'rifle')
  advance(s, 0.85, { aim: true })
  assert.equal(s.player.ads, 1)
  step(s, { aim: true, fire: true })
  advance(s, 0.49, { aim: true })
  assert.equal(s.player.ads, 0)
  advance(s, 0.76, { aim: true })
  assert.equal(s.player.ads, 1)
  assert.equal(s.player.ammo.rifle.mag, guns.rifle.mag - 1)
})

test('Contact feet stay planted along a stride and alternate when turning at rest', () => {
  for (let [i, kind] of uniforms.entries()) {
    const scale = bodyScale(kind, i)
    for (let j = 0; j < 60; j++) {
      const u = j / 100
      const [z, y] = stepTarget(u)
      assert.ok(
        Math.abs((z + stride * u) * scale - 0.3 * stride * scale) < 1e-8,
      )
      assert.equal(y, 0)
    }
  }
  for (const sign of [-1, 1]) {
    const plant = footwork()
    const moved = new Set()
    let last = null
    for (let j = 0; j <= 160; j++) {
      const yaw = sign * Math.min(j * 0.069, Math.PI)
      const feet = plant(j / 60, yaw, false)
      assert.ok(feet.some((f) => !f.lift))
      feet.forEach((f, k) => {
        if (f.lift > 0.014) moved.add(k)
        if (last && !f.lift && !last[k].lift)
          assert.ok(Math.abs(f.heading - last[k].heading) < 1e-8)
      })
      last = feet.map((f) => ({ ...f }))
    }
    assert.equal(moved.size, 2)
    assert.ok(last.every((f) => Math.abs(f.turn) <= 0.421 && !f.lift))
  }
})

test('Even a full group arriving together takes separate positions at a wall', () => {
  const s = newGame()
  s.phase = 'raid'
  s.guards = []
  s.queue = 0
  s.total = s.remaining = MAX_ACTORS
  const first = s.foes[0]
  s.foes = Array.from({ length: MAX_ACTORS }, (_, id) => ({
    ...first,
    id,
    pace: 1.4,
    side: 0,
    u: 0,
    d: 23.6,
    slot: 0,
    x: 0,
    z: -23.6,
    roaming: false,
  }))
  advance(s, 15)
  assert.equal(new Set(s.foes.map((m) => m.post)).size, MAX_ACTORS)
  assert.ok(s.foes.every((m) => m.hitting))
  for (let [i, m] of s.foes.entries()) {
    for (const other of s.foes.slice(i + 1))
      assert.ok(Math.abs(m.x - other.x) > 0.84)
  }
})

test('Grenades leave the extended hand at any camera angle', () => {
  for (const pitch of [-1.32, -0.84, 0, 0.81, 1.35]) {
    for (const yaw of [0, Math.PI / 2, Math.PI, -2.3]) {
      let release
      const state = newGame((type, item) => {
        if (type === 'toss') release = { ...item }
      })
      const p = state.player
      Object.assign(p, { x: 0, y: DECK, z: -16.4, pitch, yaw })
      action(state, 'frag')
      advance(state, 0.5)
      assert.ok(release)
      const dx = release.x - p.x
      const dy = release.y - p.y - 1.63
      const dz = release.z - p.z
      const horizontal = dx * Math.sin(yaw) - dz * Math.cos(yaw)
      const depth = horizontal * Math.cos(pitch) + dy * Math.sin(pitch)
      const height = dy * Math.cos(pitch) - horizontal * Math.sin(pitch)
      assert.ok(Math.abs(depth - 0.65) < 1e-6)
      assert.ok(Math.abs(height + 0.12) < 1e-6)
    }
  }
})
