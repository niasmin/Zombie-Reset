import * as T from 'three'
import {
  V,
  radial,
  canvasTexture,
  mesh,
  group,
  rng,
  PI,
  clamp,
} from './assets.js'
import { fragmentation } from './gear.js'

function makePlume(r) {
  return canvasTexture(192, 192, (c, w, h) => {
    for (let i = 0; i < 288; i++) {
      let a = r() * 6.28,
        d = r() ** 0.59 * 65,
        x = 96 + Math.cos(a) * d,
        y = 96 + Math.sin(a) * d
      const g = c.createRadialGradient(x, y, 0, x, y, 8 + r() * 22)
      g.addColorStop(0, 'rgba(239,238,233,' + (0.48 - d * 0.006) + ')')
      g.addColorStop(1, '#fff0')
      c.fillStyle = g
      c.fillRect(x - 31, y - 31, 62, 62)
    }
  })
}
function star(r) {
  return canvasTexture(192, 192, (c) => {
    c.translate(96, 96)
    const g = c.createRadialGradient(0, 0, 3, 0, 0, 96)
    g.addColorStop(0, '#fff')
    g.addColorStop(0.18, '#ffe6aaff')
    g.addColorStop(0.32, '#ffb63bcd')
    g.addColorStop(1, '#ff752400')
    c.fillStyle = g
    for (let i = 0; i < 23; i++) {
      c.rotate(r() * 6.28)
      c.beginPath()
      c.moveTo(-5, -3)
      c.lineTo(i % 3 === 0 ? 94 : 24 + r() * 64, 0)
      c.lineTo(-7, 6 + r() * 6)
      c.fill()
    }
    c.globalAlpha = 0.38
    c.fillRect(-96, -96, 192, 192)
  })
}
// Crushed edges and a dark bore. The silhouette stays irregular when
// viewed close up, and the card follows the actual struck triangle.
function puncture(r) {
  return canvasTexture(128, 128, (c) => {
    c.translate(64, 64)
    const rim = c.createRadialGradient(0, 0, 8, 0, 0, 64)
    rim.addColorStop(0, '#312720')
    rim.addColorStop(0.31, '#c3b7a5')
    rim.addColorStop(0.45, '#5a4a3ba8')
    rim.addColorStop(1, '#3e322100')
    c.fillStyle = rim
    c.fillRect(-64, -64, 128, 128)
    for (let i = 0; i < 45; i++) {
      c.rotate(r() * 6.28)
      const d = 14 + r() ** 2 * 36
      c.fillStyle = i % 3 ? '#f0e9d290' : '#110e0bc8'
      c.fillRect(d, 0, r() * 12, 1 + r() * 3)
    }
    c.fillStyle = '#110d0b'
    c.beginPath()
    for (let i = 0; i < 27; i++) {
      const a = (2 * PI * i) / 27,
        d = 13 + r() * 6
      c.lineTo(Math.cos(a) * d, Math.sin(a) * d)
    }
    c.closePath()
    c.fill()
  })
}
const add = T.AdditiveBlending
export function effects(scene, hands, low) {
  const r = rng(3367),
    cloud = makePlume(r),
    flash = star(r)
  const fire = radial([
    [0, '#fff'],
    [0.17, '#ffffd6'],
    [0.49, '#ff901db3'],
    [1, '#ff1c0000'],
  ])
  const ember = radial([
    [0, '#fff'],
    [0.46, '#ffae48d2'],
    [1, '#ff642d00'],
  ])
  const soft = radial([
    [0, '#fff'],
    [0.35, '#ffffff81'],
    [1, '#fff0'],
  ])
  const stain = radial([
    [0, '#361f1e'],
    [0.52, '#492624c4'],
    [1, '#4a272100'],
  ])
  const root = group(scene),
    active = [],
    spares = []
  const blastLight = new T.PointLight(0xff9337, 0, 14, 1.8)
  if (!low) scene.add(blastLight)
  const ordnance = fragmentation(root)
  ordnance.visible = false
  const bombs = new Map()
  function billboard(parent, map, blending) {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map,
        transparent: true,
        depthWrite: false,
        blending,
        toneMapped: false,
      }),
    )
    sprite.frustumCulled = true
    parent.add(sprite)
    return sprite
  }
  const muzzle = billboard(hands.scene, flash, add)
  muzzle.visible = false
  let show = -1
  const hide = (x) => {
    x.obj.visible = false
    spares.push(x.obj)
  }
  function spawn(
    map,
    origin,
    tint,
    size,
    end,
    life,
    v = V(),
    gravity = 0,
    opacity = 1,
    glow = false,
    spin = 0,
    stretch = 1,
  ) {
    if (active.length > (low ? 125 : 320)) {
      if (size < 0.32) return
      hide(active.shift())
    }
    const obj = spares.pop() || billboard(root, map, T.NormalBlending)
    obj.position.copy(origin)
    obj.visible = true
    obj.material.color.set(tint)
    obj.material.map = map
    obj.material.blending = glow ? add : T.NormalBlending
    obj.material.rotation = r() * PI * 2
    obj.material.opacity = opacity
    obj.scale.set(size, size * stretch, 1)
    active.push({
      obj,
      v,
      size,
      end,
      life,
      gravity,
      opacity,
      age: 0,
      spin,
      stretch,
    })
  }
  const casings = [],
    waiting = [],
    vapour = [],
    casingGeo = new T.LatheGeometry(
      [
        [0.001, 0],
        [0.005, 0],
        [0.005, 0.002],
        [0.004, 0.003],
        [0.005, 0.005],
        [0.005, 0.026],
        [0.003, 0.031],
        [0.003, 0.035],
      ].map((p) => new T.Vector2(...p)),
      9,
    )
  const brass = new T.MeshStandardMaterial({
    color: 0xd8a657,
    metalness: 0.76,
    roughness: 0.27,
    side: T.DoubleSide,
  })
  const decals = [],
    scorch = new T.PlaneGeometry(1, 1).rotateX(-PI / 2)
  function mark(pt, size, blood) {
    if (decals.length > 31) {
      let m = decals.shift()
      m.removeFromParent()
      m.material.dispose()
    }
    let mat = new T.MeshBasicMaterial({
      map: blood ? stain : cloud,
      color: blood ? 0x941417 : 0x1a1615,
      transparent: true,
      opacity: 0.91,
      depthWrite: false,
    })
    const m = mesh(root, scorch, mat, pt.x, 0.029, pt.z)
    m.castShadow = false
    m.rotation.y = r() * 6.28
    m.scale.set(size, 1, size * (0.6 + r() * 0.56))
    decals.push(m)
  }
  const divot = puncture(rng(923))
  const card = new T.PlaneGeometry(1, 1)
  const marks = []
  const forward = V(0, 0, 1)
  const chips = {
    timber: 0xdeaf77,
    metal: 0xb8cadd,
    canvas: 0xcbc5a4,
    stone: 0xddcfc3,
  }
  function impact(a) {
    const tint = chips[a.surface] || 0xb19a7c
    const spark = a.surface === 'metal'
    const normal = a.normal || V(0, 1, 0)
    const point = V().copy(a.point).addScaledVector(normal, 0.006)
    const puff = normal.clone().multiplyScalar(0.54)
    puff.y += 0.31
    spawn(
      cloud,
      point,
      tint,
      0.078,
      spark ? 0.48 : 0.71,
      0.47,
      puff,
      0,
      spark ? 0.43 : 0.67,
      false,
      1.2,
    )
    if (spark) shower(point, 9, 4.68)
    for (let i = 0; i < 6; i++) {
      const v = V(r() - 0.5, r() - 0.29, r() - 0.5)
        .multiplyScalar(3.1)
        .addScaledVector(normal, r() * 2)
      spawn(
        soft,
        point,
        i % 2 ? tint : 0x463928,
        0.024 + r() * 0.032,
        0.009,
        0.33,
        v,
        8,
        0.87,
        false,
        r() * 17,
        a.surface === 'timber' ? 2.86 : 1.24,
      )
    }
    if (!a.surface || !a.normal || a.dist > 36) return
    let hit
    if (marks.length < 45) {
      hit = mesh(
        root,
        card,
        new T.MeshBasicMaterial({
          map: divot,
          transparent: true,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -2,
        }),
      )
      hit.castShadow = hit.receiveShadow = false
    } else hit = marks.shift()
    hit.position.copy(point)
    hit.quaternion.setFromUnitVectors(forward, normal)
    hit.rotateZ(r() * 6.28)
    hit.scale.setScalar(
      (a.id === 'rifle' ? 0.118 : 0.077) * (0.82 + r() * 0.38),
    )
    hit.material.color.set(tint)
    marks.push(hit)
  }
  const streaks = []
  const tracer = new T.CylinderGeometry(0.008, 0.004, 1, 4, 1, true)
  const tracerMat = new T.MeshBasicMaterial({
    color: 0xffde9a,
    blending: add,
    transparent: true,
    depthWrite: false,
    opacity: 0.68,
    toneMapped: false,
  })
  const up = V(0, 1, 0)
  function line(from, to) {
    const dir = V().subVectors(to, from)
    const len = dir.length()
    const m = mesh(root, tracer, tracerMat)
    m.castShadow = m.receiveShadow = false
    m.position.copy(from).lerp(to, 0.34 + r() * 0.43)
    m.quaternion.setFromUnitVectors(up, dir.normalize())
    m.scale.y = Math.min(2.25, len * 0.21)
    streaks.push({ obj: m, t: 0.058 })
  }
  function shower(pt, count, force) {
    for (let i = 0; i < count; i++) {
      let v = V(r() - 0.5, r() * 0.81, r() - 0.5).multiplyScalar(force)
      spawn(
        ember,
        pt,
        0xffbf75,
        0.06 + force * 0.007,
        0.012,
        0.12 + r() * 0.48,
        v,
        8,
        0.94,
        true,
        0,
        2.1,
      )
    }
  }
  function event(type, a) {
    if (type === 'shot') {
      show = a.fired + 0.061
      waiting.push({
        weapon: a.id,
        at: a.fired + (a.id === 'rifle' ? 0.426 : 0.012),
        fired: a.fired,
      })
      if (!a.victim && a.dist < 71) impact(a)
    }
    if (type === 'cover') {
      const tip = a.tip
      spawn(flash, tip, 0xfff0b9, 0.45, 0.26, 0.095, V(), 0, 1, true)
      if (r() > 0.41) line(tip, a.point)
      spawn(cloud, tip, 0xcfc5ac, 0.1, 0.37, 0.41, V(0.1, 0.35, 0.03), 0, 0.32)
    }
    if (type === 'hit') {
      const p = a.point
      spawn(
        cloud,
        p,
        0x701e13,
        0.13,
        a.kill ? 0.98 : 0.61,
        0.39,
        V(0.17, 0.21, 0.12),
        1.35,
        0.85,
      )
      for (let i = 0; i < 7; i++)
        spawn(
          soft,
          p,
          0x4f0e05,
          0.078,
          0.019,
          0.33 + r() * 0.31,
          V(r() - 0.5, r() * 0.73, r() - 0.5).multiplyScalar(2.54),
          7,
          0.86,
        )
      if (a.kill) mark(a.m, 1.37, true)
    }
    if (type === 'strike') {
      const p = V(a.x, 1.25, a.z)
      if (a.side % 2) p.x = p.x - Math.sign(p.x) * 0.84
      else p.z = p.z - Math.sign(p.z) * 0.84
      shower(p, 5, 2)
      spawn(
        cloud,
        p,
        0x93806c,
        0.19,
        0.91,
        0.55,
        V(0.12, 0.18, 0.16),
        0.15,
        0.5,
      )
    }
    if (type === 'blast') {
      blastLight.position.copy(a)
      blastLight.position.y += 1.47
      blastLight.intensity = 480
      const origin = V().copy(a)
      origin.y += 0.3
      spawn(fire, origin, 0xffdc9e, 1.1, 8.21, 0.49, V(0, 2, 0), 0, 1, true)
      for (let i = 0; i < 14; i++) {
        let v = V(r() - 0.5, r() * 0.71, r() - 0.5).multiplyScalar(7)
        spawn(
          cloud,
          origin,
          i < 6 ? 0xff9b3e : 0x45392e,
          0.72,
          2.68 + r() * 2.96,
          i < 6 ? 0.54 : 1.98,
          v,
          3.1,
          0.97,
          i < 6,
          r() * 2.1 - 1,
        )
      }
      for (let i = 0; i < 9; i++) {
        const angle = i * 0.7
        spawn(
          cloud,
          origin,
          0x92795d,
          0.22,
          3.41,
          1.46,
          V(Math.sin(angle) * 3, 0.31, Math.cos(angle) * 3),
          0.18,
          0.76,
        )
      }
      shower(origin, 38, 13.9)
      if (a.y < 1.65) mark(a, 4.31, false)
    }
  }
  let lastFlame = 0
  function tick(s, gun, dt) {
    blastLight.intensity *= Math.exp(-dt * 8)
    muzzle.visible = show >= s.time
    if (muzzle.visible) {
      gun.tip.getWorldPosition(muzzle.position)
      muzzle.scale.setScalar(
        (s.player.id === 'pistol' ? 0.195 : 0.31) * (1 - s.player.ads * 0.67),
      )
      muzzle.material.rotation = r() * PI
    }
    if (s.time > lastFlame) {
      lastFlame = s.time + 0.033
      const p = V(4.45 + r() * 0.28 - 0.14, 0.87, 3.04 + r() * 0.28 - 0.14)
      spawn(
        fire,
        p,
        0xffb543,
        0.33,
        0.028,
        0.38 + r() * 0.24,
        V(r() * 0.31, 0.68 + r() * 0.48, r() * 0.12),
        0.34,
        0.75,
        true,
        0.3,
        1.67,
      )
      if (r() > 0.67)
        spawn(
          ember,
          p,
          0xffbc67,
          0.037,
          0.01,
          1.5,
          V(0.19 + r() * 0.37, 1.27 + r() * 0.75, -0.16 + r() * 0.33),
          1,
          0.95,
          true,
        )
      if (r() > 0.76)
        spawn(
          cloud,
          p,
          0x797770,
          0.32,
          1.88,
          2.46,
          V(0.36, 0.96, 0.04),
          0.12,
          0.27,
          false,
          0.38,
        )
    }
    for (let i = active.length - 1; i >= 0; i--) {
      let a = active[i],
        f = a.age / a.life
      if (f >= 1) {
        hide(a)
        active.splice(i, 1)
        continue
      }
      a.obj.position.addScaledVector(a.v, dt)
      a.v.y -= a.gravity * dt
      let size = a.size + (a.end - a.size) * f
      a.obj.scale.set(size, size * a.stretch, 1)
      a.obj.material.opacity = a.opacity * (1 - f * f)
      a.obj.material.rotation += a.spin * dt
      a.age += dt
    }
    // The view model uses a separate camera. Project both the port and
    // muzzle in that space after aiming, bob and recoil have been applied.
    for (let i = waiting.length - 1; i >= 0; i--) {
      const shot = waiting[i]
      if (shot.weapon !== gun.id || s.time - shot.at > 0.24) {
        waiting.splice(i, 1)
        continue
      }
      if (!shot.smoke && s.time - shot.fired < 0.122) {
        shot.smoke = true
        const puff = billboard(hands.scene, cloud, T.NormalBlending)
        gun.tip.getWorldPosition(puff.position)
        puff.material.color.set(0xc3bdad)
        puff.material.rotation = r() * PI
        puff.material.opacity = 0.16
        vapour.push({ obj: puff, age: 0, drift: 0.055 + r() * 0.19 })
      }
      if (s.time < shot.at) continue
      waiting.splice(i, 1)
      const pistol = gun.id === 'pistol',
        rifle = gun.id === 'rifle'
      const shell = mesh(hands.scene, casingGeo, brass)
      shell.position.set(
        -0.027,
        pistol ? 0.038 : 0.068,
        rifle ? 0.017 : pistol ? 0.01 : 0.07,
      )
      gun.root.localToWorld(shell.position)
      shell.scale.setScalar(pistol ? 0.77 : rifle ? 1.19 : 1)
      const speed = rifle ? 0.77 : 1.29
      casings.push({
        obj: shell,
        v: V(-speed - r() * 0.62, 0.73 + r() * 0.58, -0.175),
        age: 0,
      })
    }
    for (let i = vapour.length - 1; i >= 0; i--) {
      const puff = vapour[i]
      puff.age += dt
      const life = puff.age / 0.365
      if (life >= 1) {
        puff.obj.removeFromParent()
        puff.obj.material.dispose()
        vapour.splice(i, 1)
        continue
      }
      puff.obj.position.addScaledVector(V(puff.drift, 0.28, 0.43), dt)
      puff.obj.material.rotation += dt * 0.86
      puff.obj.material.opacity =
        0.16 * (1 - life) ** 2 * (1 - s.player.ads * 0.54)
      puff.obj.scale.setScalar(0.054 + life * 0.34)
    }
    for (let i = casings.length - 1; i >= 0; i--) {
      let a = casings[i]
      a.obj.position.addScaledVector(a.v, dt)
      a.obj.rotation.set(11 * a.age, 2.1, 28 * a.age)
      a.v.y -= dt * 9.8
      if ((a.age += dt) > 0.52) {
        a.obj.removeFromParent()
        casings.splice(i, 1)
      }
    }
    for (let i = streaks.length - 1; i >= 0; i--) {
      let a = streaks[i]
      if (a.t < 0) {
        a.obj.removeFromParent()
        streaks.splice(i, 1)
      } else a.t -= dt
    }
    for (let b of s.bombs) {
      if (!bombs.has(b)) {
        const o = ordnance.clone()
        o.visible = true
        root.add(o)
        bombs.set(b, o)
      }
      const o = bombs.get(b)
      o.position.copy(b)
      o.rotation.set(b.fuse * 7, 1, b.fuse * 4)
    }
    for (let [b, o] of bombs)
      if (!s.bombs.includes(b)) {
        o.removeFromParent()
        bombs.delete(b)
      }
  }
  function reset() {
    lastFlame = 0
    show = -1
    waiting.length = 0
    for (const puff of vapour) {
      puff.obj.removeFromParent()
      puff.obj.material.dispose()
    }
    vapour.length = 0
    blastLight.intensity = 0
    for (let ar of [casings, streaks, active]) {
      for (let a of ar) a.obj.removeFromParent()
      ar.length = 0
    }
    for (let o of decals) {
      o.material.dispose()
      o.removeFromParent()
    }
    decals.length = 0
    for (let o of marks) {
      o.material.dispose()
      o.removeFromParent()
    }
    marks.length = 0
  }
  return { tick, event, reset }
}
