import * as T from 'three'
import { mesh, V, PI, tex, rng, material, group, Scenery } from './assets.js'
import { beam, bar, cloth, cable, galvanized, stencil } from './carpentry.js'
import { atmosphere, earth, wilderness } from './terrain.js'
import { DECK as H, WALK, stations } from './layout.mjs'
export function buildCamp(scene, low = false) {
  const r = rng(3854),
    world = new Scenery(scene),
    root = world.mount,
    prop = world.prop.bind(world)
  const light = atmosphere(scene, low),
    ao = earth(scene)
  const forests = wilderness(scene, world, ao, low)
  const mats = galvanized(),
    {
      wood,
      beam: oak,
      black,
      zinc,
      rust,
      sheet,
      concrete,
      red,
      amber,
      warm,
      hot,
      tarp,
      quilt,
    } = mats
  const burlap = material('hide', 0xa7ae89, { roughness: 0.98 })
  world.source('sack').traverse((o) => {
    if (o.isMesh) o.material = burlap
  })
  const live = group(scene)
  const glimmers = [],
    flags = []
  function bulb(p, x, y, z, rad = 1.8, tint = 0xffa74d, opacity = 0.54) {
    p.updateWorldMatrix(true, false)
    const pt = V(x, y, z).applyMatrix4(p.matrixWorld)
    const g = light.glow(live, pt.x, pt.y, pt.z, rad, tint, opacity)
    glimmers.push([g, opacity, r() * 25])
  }
  function point(x, y, z, power, dist, color = 0xff973b) {
    const l = new T.PointLight(color, power, dist, 1.9)
    l.position.set(x, y, z)
    scene.add(l)
    return l
  }
  function flood(p, x, y, z, a = 0) {
    prop(p, 'spot', x, y, z, a, 1.8)
    const hood = group(p, x, y, z, a)
    bar(hood, warm, 0, 0.19, 0.219, 0.216, 0.145, 0.018)
    bulb(hood, 0, 0.17, 0.27, 3.4)
  }
  function flagsAt(parent, x, y, z, angle, index) {
    const p = group(parent, x, y, z, angle)
    bar(p, black, 0, 0, 0, 0.067, 4.1, 0.067)
    const color = index % 2 ? red : amber
    const banner = cloth(p, color, 1.88, 0.83, 16, 6, (x, z, u, v) => [
      x + 0.99,
      z + 1.42 - 0.13 * (u + 1),
      0.083 * Math.sin(7 * x),
    ])
    p.updateWorldMatrix(true, true)
    banner.applyMatrix4(p.matrixWorld)
    live.add(banner)
    banner.material = banner.material.clone()
    banner.material.side = T.DoubleSide
    flags.push(banner)
  }
  function roof(p, x, y, z, width, depth, slope) {
    const top = group(p, x, y, z)
    top.rotation.x = slope
    const n = Math.ceil(width / 1.23),
      span = width / n
    for (let i = 0; i < n; i++) {
      const panel = cloth(
        top,
        i % 4 === 1 ? rust : sheet,
        span + 0.028,
        depth,
        24,
        3,
        (x, z, u, v) => [
          x,
          0.026 * Math.cos(u * PI * 11) + 0.01 * Math.cos(v * 4),
          z,
        ],
      )
      panel.position.x = (i - (n - 1) * 0.5) * span
    }
    for (let s of [-1, 1]) {
      bar(
        top,
        black,
        0,
        -0.058,
        s * (depth / 2 - 0.3),
        width - 0.16,
        0.115,
        0.126,
      )
      bar(top, zinc, 0, -0.014, (s * depth) / 2, width, 0.09, 0.049)
    }
  }
  function stairs(p) {
    for (const s of [-1, 1]) {
      beam(
        p,
        oak,
        V(s * 1.1, 0.04, -6.68),
        V(s * 1.1, H - 0.13, -13.85),
        0.17,
        0.23,
      )
      for (let i = 0; i < 4; i++) {
        let z = -6.85 - 2.24 * i,
          y = H * (i / 3)
        bar(p, black, s * 1.2, y + 0.33, z, 0.094, 1.32, 0.094)
        bar(p, amber, s * 1.2, y + 0.81, z, 0.104, 0.09, 0.104)
      }
      for (let dy of [0.54, 1.01])
        beam(p, black, V(s * 1.2, dy, -6.76), V(s * 1.2, dy + H, -13.69), 0.064)
    }
    for (let i = 0; i < 17; i++) {
      let y = (H * (i + 1)) / 17,
        z = -6.7 - (7 * (i + 0.5)) / 17
      bar(p, i % 4 ? wood : oak, 0, y - 0.055, z, 2.27, 0.11, 0.432)
      if (i % 4 === 0)
        bar(p, amber, 0, y - 0.035, z + 0.219, 2.26, 0.068, 0.021)
    }
  }
  for (let i = 0; i < 4; i++) {
    const p = group(root, 0, 0, 0, (-i * PI) / 2)
    // Retaining wall and service lane
    for (let j = 0; j < 17; j++) {
      let x = -16 + j * 2
      bar(p, concrete, x, 0.86, -16.76, 1.985, 1.72, 0.48)
      bar(p, j % 3 ? sheet : rust, x, 2.21, -16.74, 2.02, 1.68, 0.146)
      if (j % 3 !== 0)
        prop(p, 'barrier', x, 0, -17.5, 0.03 * (r() - 0.5), [1.97, 1.05, 0.48])
      for (let q of [-1, 1]) {
        const m = prop(
          p,
          'sack',
          x + 0.497 * q,
          H + 0.012,
          -16.82,
          PI * 0.5 + (r() - 0.5) * 0.16,
          [0.56, 0.244, 1.01],
        )
        m.rotation.x = 0.042 * (r() - 0.5)
      }
      if (j % 4 !== 1) {
        for (let q of [-1, 1])
          prop(
            p,
            'sack',
            x + 0.49 * q + 0.12,
            H + 0.216,
            -16.82,
            PI * 0.5 + r() * 0.08,
            [0.56, 0.236, 0.99],
          )
        if (j % 4 !== 3)
          prop(
            p,
            'sack',
            x,
            H + 0.406,
            -16.82,
            PI * 0.5 + 0.06,
            [0.52, 0.207, 1.06],
          )
      }
    }
    for (let j = 0; j <= 16; j++) {
      let x = (j - 8) * 1.7
      bar(p, black, x, 1.42, -16.5, 0.18, 2.93, 0.22)
      bar(p, oak, x, 1.31, -13.85, 0.21, 2.62, 0.21)
      bar(p, black, x, 0.23, -13.85, 0.265, 0.46, 0.265)
      bar(p, oak, x, H - 0.29, -15.2, 0.21, 0.27, 3.51)
      if (Math.abs(x) > 1.3) {
        beam(
          p,
          oak,
          V(x, 1.56, -13.85),
          V(x + Math.sign(x) * 0.91, 2.61, -13.85),
          0.126,
          0.153,
        )
        bar(p, black, x, H + 0.39, -13.82, 0.086, 1.22, 0.086)
        bar(p, zinc, x, H + 0.06, -13.82, 0.125, 0.14, 0.125)
        if (j % 2 === 0) bar(p, amber, x, H + 0.85, -13.82, 0.101, 0.14, 0.101)
      }
    }
    // Lapped deck panels. Each board has an independent end joint.
    for (let j = 0; j < 11; j++) {
      const z = -13.85 - j * 0.295
      let start = -17
      while (start < 16.999) {
        const length = Math.min(
          17 - start,
          4.25 * (j % 2 && start === -17 ? 0.5 : 1),
        )
        bar(
          p,
          j % 3 ? wood : oak,
          start + length / 2,
          H - 0.077,
          z,
          length - 0.009,
          0.154,
          0.294,
        )
        start += length
      }
    }
    for (let s of [-1, 1]) {
      for (let dy of [0.52, 1.01]) {
        bar(p, black, s * 7.44, H + dy, -13.82, 12.45, 0.061, 0.061)
      }
      bar(p, black, s * 7.45, H - 0.23, -13.74, 12.65, 0.24, 0.18)
      prop(p, 'fence', s * 12.28, 0.02, -13.94, 0, 1, 12)
      for (let k = 0; k < 2; k++)
        prop(p, 'fence', s * (12.28 + (k - 0.5) * 1.88), 0, -13.97, 0, 1, 16)
      for (let k = 0; k < 3; k++) {
        const x = s * (3.15 + k * 3.1)
        prop(p, 'barrier', x, 0.014, -14.32, 0, 1)
        if (k !== 0) {
          prop(p, 'crate', x, 0, -15.26, r() * 0.28, 1.9)
          prop(p, 'drum', x + 1.01, 0, -14.5, r(), 1.1)
        }
      }
    }
    stairs(p)
    let mark = ['N  /  01', 'E  /  02', 'S  /  03', 'W  /  04'][i]
    stencil(p, mark, -3.4, H + 0.57, -13.726, 2.03, 0.55, 0, '#ffd685')
    bar(p, black, -3.4, H + 0.57, -13.76, 2.14, 0.63, 0.048)
    // Guard towers span the corner of both catwalks.
    const turret = group(p, 15.14, H, -15.14)
    for (let s of [-1, 1])
      for (let t of [-1, 1]) {
        const x = s * 1.59,
          z = t * 1.59
        bar(turret, oak, x, 0.03, z, 0.19, 5.85, 0.21)
        bar(turret, black, x, 0.14, z, 0.231, 0.31, 0.251)
        for (let y of [2.03, 2.48])
          bar(turret, zinc, x, y, z, 0.23, 0.093, 0.25)
        beam(turret, wood, V(x, 1.98, z), V(0.67 * s, 2.67, z), 0.12)
        beam(turret, wood, V(x, 1.98, z), V(x, 2.67, 0.67 * t), 0.12)
      }
    for (let s of [-1, 1]) bar(turret, oak, s * 1.59, 2.72, 0, 0.19, 0.19, 3.96)
    roof(turret, 0, 2.97, 0, 4.32, 4.57, 0.058)
    flagsAt(turret, 1.54, 3.44, -1.52, -0.2 * i, i)
    flood(turret, -1.57, 2.11, 1.58, -0.9)
    if (i % 2 === 0) {
      bar(turret, black, 0.76, 4.45, 0.3, 0.077, 3.82, 0.077)
      for (let s = 0; s < 6; s++)
        bar(
          turret,
          zinc,
          0.76,
          5.18 + s * 0.2,
          0.3,
          0.54 + s * 0.081,
          0.025,
          0.027,
        )
      bar(turret, hot, 0.76, 6.42, 0.3, 0.093, 0.15, 0.093)
      bulb(turret, 0.76, 6.51, 0.3, 1.32, 0xff3820)
    }
    for (let j = 0; j < 2; j++)
      cable(
        p,
        black,
        V(-15.21, H + 2.72, -15.1 + j * 0.18),
        V(15.21, H + 2.72, -15.1 + j * 0.18),
        0.26 + j * 0.115,
        0.013,
      )
    for (let x of [-4.85, 11.59]) {
      bar(p, black, x, H + 1.61, -16.8, 0.124, 3.29, 0.124)
      flood(p, x, H + 3.16, -16.8, PI)
    }
    for (let j = 0; j < 9; j++) {
      const d = 1.35 + j * 1.4
      p.updateWorldMatrix(true, false)
      for (let s of [-1, 1]) {
        let v = V(s * d, 0, -15.5).applyMatrix4(p.matrixWorld)
        ao(v.x, v.z, 4.2, 4.2, 0.63)
      }
    }
  }
  // Armories face the two main access lanes.
  for (const [i, s] of stations.entries()) {
    const store = group(root, s.x, 0, s.z, s.face)
    ao(s.x, s.z, 5.7, 3.1, 0.89)
    for (const side of [-1, 1]) {
      for (let v of [-1, 1])
        bar(store, oak, side * 2.29, 1.51, v * 0.81, 0.136, 3.02, 0.136)
      bar(store, zinc, side * 2.22, 1.26, 0, 0.09, 2.5, 1.68)
      beam(
        store,
        oak,
        V(side * 2.29, 1.92, 0.82),
        V(side * 1.56, 2.7, 0.82),
        0.117,
      )
      prop(store, 'rack', side * 1.44, 0, -0.46, 0, 1.06)
      for (let k = 0; k < 3; k++)
        prop(
          store,
          k === 1 ? 'tools' : 'crate',
          side * 1.44,
          0.067 + k * 0.57,
          -0.46,
          0,
          0.78,
        )
    }
    bar(store, sheet, 0, 1.42, -0.87, 4.5, 2.76, 0.074)
    for (let k = 0; k < 3; k++)
      bar(store, wood, 0, 1.04, 0.19 + 0.27 * k, 4.39, 0.106, 0.269)
    for (let k = -2; k <= 2; k++) {
      if (k === 0) continue
      bar(store, black, k * 0.97, 0.5, 0.59, 0.12, 1, 0.12)
      prop(store, 'crate', k * 0.92, 0.06, 0.38, r() * 0.1, 1)
    }
    bar(store, oak, 0, 0.67, 0.735, 4.5, 0.41, 0.13)
    for (let k = -10; k <= 10; k++)
      bar(
        store,
        k % 2 ? black : amber,
        k * 0.21,
        0.44,
        0.807,
        0.133,
        0.18,
        0.024,
      ).rotation.z = -0.48
    for (let k = 0; k < 3; k++)
      prop(store, 'cases', 0, 0.44 * k, -0.47, 0, 0.94)
    prop(store, 'radio', -1.59, 1.092, 0.48, 0.17, 0.82)
    prop(store, 'tools', 1.72, 1.092, 0.41, -0.14)
    prop(store, 'cases', 0.25, 1.092, 0.41, 0, 0.84)
    prop(store, 'can', -2.7, 0.01, 0.15, 0.45, 1.22)
    prop(store, 'generator', -3.85, 0.05, 0.18, 0.21, 1.36)
    prop(store, 'drum', -3.53, 0.03, -0.67, -0.42)
    bar(store, black, 0, 2.34, 0.82, 3.98, 0.82, 0.14)
    stencil(
      store,
      'SUPPLY   /   0' + (i + 1),
      0,
      2.34,
      0.9,
      3.84,
      0.78,
      0,
      '#261b0b',
      '#edaa47',
      84,
    )
    bar(store, warm, 0, 1.864, 0.73, 3.35, 0.047, 0.078)
    bulb(store, 0, 1.87, 0.89, 3.51, 0xffad4e, 0.43)
    roof(store, 0, 2.99, 0, 5.38, 3.8, -0.098)
    flagsAt(store, -2.31, 2.3, 0.8, 0.06, 1)
    point(s.x, 1.72, s.z + (i ? -1 : 1), 7.7, 5.35)
  }
  // Canvas sleeping quarters with ridge lines, pegged flaps and beds.
  function pad(p, x, y, z, w, d, t, mat) {
    const geom = new T.SphereGeometry(1, 32, 15)
    let pos = geom.attributes.position
    const round = (x, q = 0.3) => Math.sign(x) * Math.abs(x) ** q
    for (let i = 0; i < pos.count; i++) {
      const a = round(pos.getX(i)),
        b = round(pos.getY(i), 0.52),
        c = round(pos.getZ(i))
      const fold =
        0.012 * Math.sin(c * 10 + 3 * Math.sin(a * 4)) +
        0.009 * Math.sin(c * 16 - a * 17)
      pos.setXYZ(i, a * w * 0.5, b * t * 0.58 + fold, c * d * 0.5)
    }
    geom.computeVertexNormals()
    mesh(p, geom, mat, x, y, z)
  }
  for (const sign of [-1, 1]) {
    const tent = group(root, 7.65 * sign, 0, -sign * 7.8, sign === 1 ? 0 : PI)
    ao(7.65 * sign, -sign * 7.8, 7.38, 6.8, 0.9)
    bar(tent, wood, 0, 0.058, 0, 5.74, 0.116, 4.3)
    for (let s of [-1, 1]) {
      bar(tent, oak, 0, 1.58, s * 2.07, 0.097, 3.16, 0.097)
      for (let k of [-1, 1]) {
        bar(tent, oak, s * 2.75, 1.02, k * 2.07, 0.105, 2.04, 0.105)
        beam(
          tent,
          wood,
          V(0, 3.14, k * 2.07),
          V(s * 2.76, 1.94, k * 2.07),
          0.073,
        )
        cable(
          tent,
          black,
          V(s * 2.83, 1.95, k * 2.07),
          V(s * 3.44, 0.08, k * 2.46),
          0.022,
          0.016,
        )
      }
      const side = cloth(tent, tarp, 4.16, 1.94, 24, 16, (x, z, u, v) => [
        s * (2.78 + 0.04 * Math.sin(18 * x + z)) + 0.073 * (1 - v * v),
        1 + z,
        x,
      ])
      side.position.y = 0.06
      cloth(tent, quilt, 0.92, 2.07, 14, 20, (x, z, u, v) => [
        s * (2.3 + x + 0.21 * (1 - v)),
        1.15 + z,
        2.11 + 0.085 * Math.sin(19 * x + z),
      ])
      const bed = group(tent, s * 1.36, 0.11, -0.28)
      prop(bed, 'bed', 0, 0, 0, 0, 1.09)
      pad(bed, 0, 0.565, 0, 0.97, 2.11, 0.16, quilt)
      pad(bed, 0, 0.721, -0.79, 0.75, 0.44, 0.19, tarp)
      if (s * sign < 0) {
        // Drape the blanket over the legs and around both edges of the cot.
        const drape = (x, z) => {
          const edge = Math.abs(x) / 0.566
          const pleat =
            0.011 * Math.sin(x * 28 + z * 3) + 0.009 * Math.sin(z * 26 + x * 6)
          const shoulders = 0.118 * Math.exp(-(((z + 0.31) * 4.8) ** 2))
          const boots = 0.089 * Math.exp(-(((z - 0.808) * 7.7) ** 2))
          const ridge =
            (0.314 + shoulders + boots) * Math.exp(-1.92 * edge ** 3.36)
          const split = 0.027 * Math.cos(x * 20) * Math.sin(z * 8 + 0.5)
          const tuck = Math.max(0, (z - 0.894) / 0.164)
          return (
            0.679 +
            ridge +
            pleat -
            split -
            0.314 * edge ** 10 -
            0.249 * tuck * tuck
          )
        }
        const blanket = cloth(bed, tarp, 1.132, 1.37, 36, 36, (x, z) => {
          const depth = z + 0.362 + 0.011 * Math.cos(12 * x)
          return [x, drape(x, depth), depth]
        })
        blanket.material = blanket.material.clone()
        blanket.material.side = T.DoubleSide
        const border = cloth(bed, quilt, 1.133, 0.111, 36, 5, (x, z, u, v) => {
          const depth = z - 0.267 + 0.011 * Math.cos(12 * x)
          return [x, drape(x, depth) + 0.012 + 0.013 * (1 - v * v), depth]
        })
        border.material = border.material.clone()
        border.material.side = T.DoubleSide
      } else pad(bed, 0, 0.64, 0.47, 1, 1.18, 0.16, tarp)
      prop(tent, 'cases', s * 1.33, 0.12, 1.43, 0.04, 0.98)
    }
    prop(tent, 'lamp', 0, 2.24, -1.9, 0, 1.3)
    bulb(tent, 0, 2.37, -1.73, 2.4)
    if (!low) point(7.65 * sign, 2.02, -sign * 9.23, 5.5, 4.57, 0xffad69)
    cloth(tent, tarp, 6.06, 4.9, 34, 26, (x, z, u, v) => [
      x,
      3.21 -
        1.31 * Math.abs(u) -
        0.115 * (1 - v * v) * Math.sin(Math.abs(u) * PI) +
        0.025 * Math.sin(12 * z + 5 * x),
      z,
    ])
    cloth(tent, tarp, 5.58, 1.99, 24, 18, (x, z, u, v) => [
      x,
      (z + 1) * (1.56 - 0.57 * Math.abs(u)),
      0.044 * Math.sin(x * 14 + z * 3) - 2.11,
    ])
    bar(tent, black, 0, 3.07, 0, 0.08, 0.085, 4.94)
    stencil(
      tent,
      'BUNK  ' + (sign === 1 ? 'A' : 'B'),
      0,
      2.63,
      2.18,
      1.42,
      0.36,
    )
  }
  prop(root, 'table', -5.3, 0, -2.8)
  ao(-5.3, -2.8, 3.7, 4.15, 0.7)
  prop(root, 'radio', -5.46, 0.749, -3.71, -0.21, 0.86)
  prop(root, 'tools', -5.19, 0.75, -2.2, 0.29, 0.77)
  prop(root, 'stove', 4.45, 0, 3.04)
  ao(4.45, 3.04, 3.24, 3.21, 0.87)
  const fire = point(4.45, 1.16, 3.04, 15, 7.5, 0xff772d)
  bulb(root, 4.45, 1.17, 3.04, 2.58, 0xff7426, 0.78)
  for (const j of [1, 2, 3, 4, 6]) {
    let a = (j * PI) / 3 + 0.28
    let x = 4.45 + Math.sin(a) * 1.59,
      z = 3.04 + Math.cos(a) * 1.59
    prop(root, 'stool', x, 0, z, a)
    ao(x, z, 0.92, 0.92, 0.78)
  }
  for (const s of [-1, 1]) {
    const p = group(root, s * 10.3, 0, s * 4.7, s > 0 ? PI : 0)
    ao(10.3 * s, 4.7 * s, 3.12, 2, 0.75)
    for (let j = -1; j < 2; j++) {
      prop(p, 'drum', 0.73 * j, 0, 0, r() * 3, 1.12)
      if (j) prop(p, 'can', 0.73 * j, 0.99, 0, r() * 0.2, 1)
    }
    prop(p, 'tyre', 1.14, 0, -0.41)
    let x = s * 8.45
    const arc = cable(
      root,
      black,
      V(x, 3.28, -8.2),
      V(x, 3.44, 8.6),
      0.64,
      0.018,
    )
    for (let j = 0; j < 12; j++) {
      let a = arc.getPoint(j / 12)
      bar(root, black, a.x, a.y - 0.054, a.z, 0.045, 0.12, 0.045)
      bar(root, warm, a.x, a.y - 0.15, a.z, 0.078, 0.102, 0.078)
      if (j % 2 === 0) bulb(root, a.x, a.y - 0.17, a.z, 1)
    }
  }
  const line = cable(
    root,
    black,
    V(-15, 5.47, -3.3),
    V(15, 5.47, -3.3),
    1.86,
    0.023,
  )
  for (let j = 0; j < 23; j++) {
    const a = line.getPoint(j / 22)
    bar(root, black, a.x, a.y - 0.071, a.z, 0.065, 0.15, 0.065)
    bar(root, warm, a.x, a.y - 0.192, a.z, 0.09, 0.13, 0.09)
    bulb(root, a.x, a.y - 0.19, a.z, 1.63, 0xffb86b, 0.46)
  }
  for (let i = 0; i < 30; i++) {
    let a = i * 2.4,
      x = Math.sin(a) * (11 + r() * 2.6),
      z = Math.cos(a) * (11 + r() * 2.6)
    if (Math.min(Math.abs(x), Math.abs(z)) < 2.6) continue
    prop(root, i % 3 ? 'waste' : 'tyre', x, -0.02, z, a, 0.55 + r() * 0.33)
    ao(x, z, 0.84, 0.84, 0.71)
  }
  world.finish()
  return (t, camera) => {
    forests(t)
    light.update(t, camera)
    fire.intensity = 15 + 2.4 * Math.sin(t * 13.5) + 1.6 * Math.sin(t * 7.1)
    for (const [o, v, seed] of glimmers)
      o.material.opacity = v * (0.96 + 0.047 * Math.sin(seed + t * 7))
    for (let [i, flag] of flags.entries()) {
      const p = flag.geometry.attributes.position
      for (let j = 0; j < p.count; j++) {
        let x = p.getX(j),
          u = x / 1.88
        p.setZ(
          j,
          u *
            (0.25 * Math.sin(t * 3.4 - 6 * x + i) +
              0.12 * Math.cos(p.getY(j) * 5 + x * 4 + t * 3)),
        )
      }
      p.needsUpdate = true
    }
  }
}
