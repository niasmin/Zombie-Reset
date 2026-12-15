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
  area,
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

// Every chapter must let a player walk from the start to each enemy and climb to each item.
for (let i = 0; i < 20; i++) {
  let [w] = init(i),
    seen = new Set(['0,36']),
    todo = [[0, 36]],
    cell = (x, z) => [Math.round(x * 2), Math.round(z * 2)]
  while (todo.length) {
    let [x, z] = todo.pop()
    for (let [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      let u = x + dx,
        v = z + dz,
        key = u + ',' + v
      if (seen.has(key)) continue
      let at = { x: u / 2, z: v / 2 }
      if (!area(w, at.x, at.z) || floor(w.blocks, at, 0.27)) continue
      seen.add(key)
      todo.push([u, v])
    }
  }
  let ground = (x, z) => seen.has(cell(x, z).join(','))
  for (let e of w.enemies)
    assert(
      ground(e.x, e.z),
      'chapter ' + (i + 1) + ' enemy ' + e.id + ' unreachable',
    )
  // Blocks reachable from the street, then climbs of 0.4–1.65 m between touching blocks.
  let near = (a, b, gap) =>
    Math.abs(a.x - b.x) <= (a.w + b.w) / 2 + gap &&
    Math.abs(a.z - b.z) <= (a.d + b.d) / 2 + gap
  let up = new Set(
    w.blocks.filter((b) => {
      if (b.h > 1.65) return false
      for (let t = 0; t < 40; t++) {
        let r = (t / 40) * Math.PI * 2
        if (
          ground(
            b.x + Math.cos(r) * (b.w / 2 + 0.6),
            b.z + Math.sin(r) * (b.d / 2 + 0.6),
          )
        )
          return true
      }
      return false
    }),
  )
  for (let grew = true; grew; ) {
    grew = false
    for (let b of w.blocks)
      if (!up.has(b))
        for (let a of up)
          if (near(a, b, 0.5) && b.h - a.h <= 1.65) {
            up.add(b)
            grew = true
            break
          }
  }
  for (let item of w.items) {
    let b = w.blocks.find((b) => b.x === item.x && b.z === item.z)
    assert(up.has(b), 'chapter ' + (i + 1) + ' item on ' + b.k + ' unreachable')
  }
}
console.log('all 20 maps reachable')
