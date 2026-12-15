const quests = require('../quests.json')
const rooms = new Map()
const { world, hero, step } = require('./sim.mjs')
function reset(r, ch) {
  r.w = world(ch, quests[ch])
  for (let peer of r.members) {
    r.w.heroes.push(hero(peer.uid, peer.nick, r.w.heroes.length))
    peer.input = {}
    peer.actions = []
  }
  r.round++
}
function connect(ws, params) {
  const code = params.get('room') || ''
  if (!/^[A-Z0-9]{4,10}$/.test(code)) return ws.close(4001, 'invalid room')
  const initial = Math.max(0, Math.min(19, Number(params.get('chapter')) | 0))
  let r = rooms.get(code)
  if (!r) {
    r = { members: new Set(), round: 0 }
    rooms.set(code, r)
    reset(r, initial)
  }
  if (r.members.size >= 4) return ws.close(4002, 'full')
  ws.uid = require('node:crypto').randomBytes(5).toString('hex')
  ws.nick =
    (params.get('nick') || '')
      .replace(/[^\p{L}\p{M}0-9_-]/gu, '')
      .slice(0, 14) || 'ผู้รอดชีวิต ' + (r.members.size + 1)
  ws.actions = []
  ws.input = {}
  ws.last = Date.now()
  ws.on('error', () => ws.terminate())
  r.members.add(ws)
  r.w.heroes.push(hero(ws.uid, ws.nick, r.w.heroes.length))
  ws.on('close', () => {
    r.members.delete(ws)
    r.w.heroes = r.w.heroes.filter((a) => a.id !== ws.uid)
    if (!r.members.size) rooms.delete(code)
  })
  ws.on('message', (data) => {
    try {
      let v = JSON.parse(data)
      if (!v || typeof v !== 'object') return
      ws.last = Date.now()
      if (v.next && r.w.over && [...r.members][0] === ws && r.w.age > 0.45) {
        reset(r, r.w.over === 'win' ? (r.w.ch + 1) % 20 : r.w.ch)
        return
      }
      if (Array.isArray(v.actions))
        ws.actions.push(
          ...v.actions
            .filter((a) => typeof a === 'string')
            .slice(0, 8 - ws.actions.length),
        )
      let val = (x) => (Number.isFinite(x) ? Math.max(-10, Math.min(10, x)) : 0)
      ws.input = {
        x: val(v.x),
        z: val(v.z),
        yaw: val(v.yaw),
        lock: typeof v.lock === 'string' ? v.lock : '',
      }
    } catch {}
  })
}
let tick = 0
setInterval(() => {
  tick++
  for (let r of rooms.values()) {
    let inputs = {}
    for (let peer of r.members) {
      if (Date.now() - peer.last > 15000) {
        peer.terminate()
        continue
      }
      inputs[peer.uid] = { ...peer.input, actions: peer.actions.splice(0) }
    }
    step(r.w, inputs, 1 / 30)
    if (tick % 2 === 0) {
      const { blocks, q, ...state } = r.w
      for (let peer of r.members)
        if (peer.readyState === 1 && peer.bufferedAmount < 120000)
          peer.send(
            JSON.stringify({
              state,
              id: peer.uid,
              leader: peer === [...r.members][0],
              round: r.round,
            }),
          )
    }
  }
}, 1000 / 30)
module.exports = connect
