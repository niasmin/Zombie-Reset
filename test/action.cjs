const assert = require('node:assert/strict')
const {
  world,
  hero,
  step,
  dist,
  angle,
  delta,
  special,
  layout,
  floor,
  objective,
} = require('../action/sim.mjs')
const qs = require('../quests.json')
function init(i = 0) {
  let w = world(i, qs[i])
  let p = hero('a', 'one')
  w.heroes.push(p)
  return [w, p]
}
function play(w, n, x = 0, z = 0, actions = [], yaw = 0) {
  for (let i = 0; i < n; i++)
    step(w, { a: { x, z, actions: i ? [] : actions, yaw } }, 1 / 60)
}
{
  let [w, p] = init()
  play(w, 135, 0, -1, ['sneak'])
  assert.equal(special(w, p).kind, 'silent')
  play(w, 1, 0, 0, ['use'])
  assert.equal(w.n, 1)
  assert.equal(p.hp, 120)
}
{
  let [w, p] = init()
  play(w, 66, 0, -1)
  for (
    let i = 0;
    i < 120 && !(w.enemies[0].wind > 0 && w.enemies[0].wind < 0.32);
    i++
  )
    play(w, 1)
  assert(w.enemies[0].wind > 0)
  play(w, 25, 0, 0, ['parry'])
  assert.equal(p.hp, 120)
  assert.equal(w.n, 1)
}
{
  let [w, p] = init()
  play(w, 66, 0, -1)
  for (
    let i = 0;
    i < 120 && !(w.enemies[0].wind > 0 && w.enemies[0].wind < 0.32);
    i++
  )
    play(w, 1)
  play(w, 25, 0, 0, ['dodge'])
  assert.equal(p.hp, 120)
}
{
  let [w, p] = init()
  p.x = -8
  p.z = 15.54
  for (let h of [1.05, 2.35, 3.6]) {
    play(w, 35, 0, -1, ['jump'])
    assert(Math.abs(p.y - h) < 0.01, 'height ' + p.y)
    if (h < 3) play(w, 62, 0, -1)
  }
  let m = w.enemies[0]
  m.x = p.x + 2
  m.z = p.z
  p.vy = 0
  assert.equal(special(w, p).kind, 'air')
}
for (let i = 0; i < 20; i++) {
  let [w, p] = init(i)
  for (let e of w.enemies) assert(!floor(w.blocks, e, 0.27))
  if (w.items.length) {
    for (let item of w.items) {
      p.x = item.x
      p.z = item.z
      p.y = item.y
      play(w, 1, 0, 0, ['use'])
    }
  } else {
    for (let m of w.enemies.filter((m) => objective(w.q, m))) {
      if (w.over) break
      p.x = m.x
      p.z = m.z + 1.16
      p.y = 0
      p.energy = 100
      for (let k = 0; k < 720 && m.hp && !w.over; k++) {
        let acts =
          m.wind > 0 && m.wind < 0.35
            ? ['parry']
            : p.energy >= 100
              ? ['power']
              : ['attack']
        step(w, { a: { x: 0, z: 0, actions: acts, lock: m.id } }, 1 / 60)
      }
    }
  }
  console.log(i + 1, w.n, w.over, p.hp)
  assert.equal(w.over, 'win')
}
{
  const { city, guards, checkpoint, capacity } = require('../action/sim.mjs')
  const w = city(),
    p = hero('a', 'one')
  w.heroes.push(p)
  for (const a of [...w.items, ...w.squad, ...w.enemies])
    assert.equal(floor(w.blocks, a, 0.27), 0)
  play(w, 1, 0, 0, ['order'])
  assert.equal(w.order, 1)
  const m = w.enemies[0]
  p.z = m.z + 1.6
  play(w, 1, 0, 0, ['heavy'])
  assert.equal(m.hp, 11)
  play(w, 33)
  play(w, 1, 0, 0, ['attack'])
  play(w, 1, 0, 0, ['recruit'])
  assert.equal(w.squad.length, 2)
  play(w, 1, 0, 0, ['recruit'])
  assert.equal(w.squad.length, 2)
  for (const d of w.items) {
    for (const a of guards(w, d)) a.hp = 0
    Object.assign(p, { x: d.x, z: d.z, swing: 0 })
    play(w, 1, 0, 0, ['use'])
    assert(d.done)
  }
  play(w, 1, 0, 0, ['upgrade'])
  assert.equal(capacity(w), 4)
  const restored = city(checkpoint(w))
  assert.equal(restored.n, 4)
  assert.equal(restored.squad.length, 2)
  assert.equal(restored.rank, 2)
  let boss = w.enemies.find((a) => a.type === 'boss')
  assert(boss)
  p.x = boss.x
  p.z = boss.z + 1.6
  for (let i = 0; i < 2000 && !w.over; i++) {
    play(w, 1, 0, 0, [
      boss.wind > 0 && boss.wind < 0.35
        ? 'parry'
        : p.focus
          ? 'heavy'
          : 'attack',
    ])
  }
  assert.equal(w.over, 'win')
  console.log('City capture, recruitment, upgrades, save and final boss passed')
}
