// Records what the web rules (action/sim.mjs) produce, so the Godot port can be checked against it.
// Run from the repository root: node godot/tests/make_fixture.mjs
import { writeFileSync } from 'node:fs'
import { readFileSync } from 'node:fs'
import { world, hero, step } from '../../action/sim.mjs'
const quests = JSON.parse(readFileSync(new URL('../../quests.json', import.meta.url)))
const round = (v) => Math.round(v * 1000) / 1000
const pick = (o, keys) => Object.fromEntries(keys.map((k) => [k, typeof o[k] === 'number' ? round(o[k]) : o[k]]))
let out = []
for (let ch = 0; ch < 20; ch++) {
  let w = world(ch, quests[ch])
  let start = {
    blocks: w.blocks.map((b) => pick(b, ['x', 'z', 'w', 'd', 'h', 'k'])),
    alleys: w.alleys,
    enemies: w.enemies.map((e) => pick(e, ['id', 'x', 'z', 'type', 'hp'])),
    items: w.items.map((i) => pick(i, ['x', 'z', 'y'])),
  }
  // A scripted run: walk forward, swing, dodge and climb on a fixed rhythm for 20 seconds.
  let p = hero('a', 'one')
  w.heroes.push(p)
  let trace = []
  for (let f = 0; f < 1200; f++) {
    let t = f % 240,
      acts = []
    if (f % 20 === 0) acts.push('attack')
    if (f % 97 === 0) acts.push('dodge')
    if (f % 131 === 0) acts.push('jump')
    if (f % 173 === 0) acts.push('parry')
    if (f === 300) acts.push('sneak')
    if (f % 61 === 0) acts.push('use')
    let x = t < 120 ? Math.sin(f / 50) * 0.6 : -0.4,
      z = t < 160 ? -1 : 0.5
    step(w, { a: { x, z, yaw: 0, actions: acts } }, 1 / 60)
    if (f % 60 === 59)
      trace.push({
        p: pick(p, ['x', 'y', 'z', 'hp', 'energy']),
        n: w.n,
        over: w.over,
        enemies: w.enemies.map((e) => [round(e.x), round(e.z), e.hp]),
      })
  }
  out.push({ start, trace })
}
writeFileSync(new URL('./fixture.json', import.meta.url), JSON.stringify(out))
console.log('wrote fixture for', out.length, 'chapters')
