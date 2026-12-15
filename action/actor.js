import * as T from 'three'
import {
  V,
  group,
  box,
  tube,
  loft,
  stone,
  batch,
  shadow,
  seeded,
} from './art.js'
import { delta, floor } from './sim.mjs'
const PI = Math.PI
export function buildActor(scene, a, index) {
  let enemy = !!a.type,
    boss = a.type === 'boss',
    elite = a.type === 'elite',
    r = seeded(index * 203 + 9)
  let root = group(scene),
    body = group(root, 0, 0.96, 0),
    chest = group(body),
    head = group(chest, 0, 0.61, 0)
  let size = boss ? 1.82 : elite ? 1.23 : enemy ? 0.94 : 1
  root.scale.setScalar(size)
  let dark = '#131721',
    edge = '#354052',
    cloth = enemy ? ['#543f3d', '#36413e', '#484653'][index % 3] : '#212732',
    skin = enemy ? '#849177' : '#e9b898',
    light = enemy
      ? boss
        ? '!#ff73dd'
        : '!#ff5c29'
      : index
        ? '!#52ebff'
        : '!#c2ff40',
    hair = enemy ? '#292825' : '#18191f'
  let arms = [],
    legs = [],
    tails = [],
    shade = shadow(scene, size * 0.71)
  // Tapered shoulders, waist, belt, collar and hood.
  loft(chest, cloth, [
    [-0.09, 0.18, 0.14],
    [0.09, 0.167, 0.118],
    [0.34, 0.237, 0.146],
    [0.47, 0.24, 0.132],
    [0.525, 0.117, 0.105],
  ])
  loft(chest, dark, [
    [0, 0.196, 0.153],
    [0.064, 0.18, 0.141],
  ])
  box(chest, edge, 0, 0.034, -0.145, 0.114, 0.051, 0.029)
  tube(chest, skin, V(0, 0.46, 0), V(0, 0.65, -0.03), 0.082)
  if (!enemy) {
    loft(chest, dark, [
      [0.32, 0.12, 0.07, 0.098],
      [0.46, 0.215, 0.146, 0.059],
      [0.574, 0.182, 0.145, 0.026],
      [0.59, 0.15, 0.111],
    ])
    loft(chest, edge, [
      [0.55, 0.187, 0.158, 0.021],
      [0.562, 0.187, 0.158, 0.02],
    ])
    for (let sign of [-1, 1]) {
      tube(
        chest,
        edge,
        V(sign * 0.16, 0.053, 0.041),
        V(sign * 0.222, 0.405, 0.069),
        0.028,
      )
      tube(
        chest,
        dark,
        V(sign * 0.13, 0.06, -0.07),
        V(sign * 0.15, 0.43, -0.095),
        0.025,
      )
      tube(
        chest,
        light,
        V(sign * 0.022, 0.204, 0.151),
        V(sign * 0.081, 0.304, 0.171),
        0.009,
      )
      tube(chest, light, V(0, 0.28, 0.17), V(sign * 0.046, 0.33, 0.169), 0.009)
      box(chest, dark, sign * 0.169, 0.006, 0.088, 0.095, 0.107, 0.089)
    }
    for (let i = -1; i <= 1; i++) {
      let tail = group(body, 0.108 * i, 0.02, 0.095),
        h = i === 0 ? 0.71 : 0.54
      loft(
        tail,
        i === 1 ? edge : cloth,
        [
          [-h, 0.026, 0.015, 0.24],
          [-h + 0.155, 0.102, 0.031, 0.185],
          [-0.136, 0.088, 0.049, 0.083],
          [0, 0.07, 0.045, 0],
        ],
        6,
      )
      tube(
        tail,
        i === 1 ? light : edge,
        V(0.054, -0.01, 0.025),
        V(0.083, -h + 0.153, 0.21),
        0.007,
      )
      tails.push(tail)
    }
  } else {
    for (let j = 0; j < 7; j++) {
      let x = (r() - 0.5) * 0.32,
        y = 0.15 + r() * 0.28
      tube(
        chest,
        j % 3 ? '#571e24' : '#918075',
        V(x, y, -0.128),
        V(x - 0.07, y - 0.069, -0.133),
        0.014,
        0.003,
      )
    }
    if (boss || elite)
      for (let i = 0; i < 12; i++) {
        let x = (r() - 0.5) * 0.52
        tube(
          chest,
          i % 3 ? '#77334c' : light,
          V(x, 0.34, 0.078),
          V(x * 1.7, 0.52 + r() * 0.37, 0.15 + r() * 0.24),
          0.091,
          0.001,
          5,
        )
      }
  }
  // Angular face, ears and layered hair.
  loft(
    head,
    skin,
    [
      [-0.072, 0.054, 0.078, -0.066],
      [-0.008, 0.107, 0.102, -0.043],
      [0.113, 0.128, 0.125, -0.029],
      [0.202, 0.099, 0.102, -0.012],
      [0.226, 0.048, 0.061],
    ],
    12,
  )
  for (let sign of [-1, 1]) {
    stone(head, skin, sign * 0.112, 0.039, -0.011, 0.044, 0.082, 0.043)
    box(
      head,
      enemy ? light : '#30212b',
      sign * 0.054,
      0.055,
      -0.144,
      0.041,
      0.013,
      0.013,
    ).rotation.z = sign * 0.14
    box(
      head,
      hair,
      sign * 0.055,
      0.076,
      -0.143,
      0.061,
      0.011,
      0.009,
    ).rotation.z = sign * 0.2
  }
  tube(head, skin, V(0, 0.069, -0.141), V(0, 0.001, -0.166), 0.014, 0.019)
  box(head, '#5f3033', 0, -0.028, -0.148, 0.061, 0.009, 0.007)
  stone(head, hair, 0, 0.152, 0.006, 0.282, 0.247, 0.307)
  for (let i = 0; i < (enemy ? 12 : 39); i++) {
    let a = i * 2.399,
      b = Math.sin(a),
      d = Math.cos(a),
      len = 0.074 + r() * 0.09
    tube(
      head,
      i % 5 ? hair : '#2a2c35',
      V(b * 0.078, 0.186 + r() * 0.035, d * 0.08),
      V(
        b * (0.124 + len * 0.23) + 0.018,
        0.128 - len * 0.52 + d * 0.056 + r() * 0.06,
        d * 0.152 - 0.025,
      ),
      0.058,
      0.001,
      5,
    )
  }
  if (!enemy)
    for (let i = 0; i < 12; i++)
      tube(
        head,
        hair,
        V(0, 0.154, 0),
        V((r() - 0.47) * 0.29, 0.236 + r() * 0.09, (r() - 0.45) * 0.26),
        0.066,
        0.001,
        5,
      )
  batch(head)
  head.removeFromParent()
  for (let s of [-1, 1]) {
    let shoulder = group(chest, s * 0.237, 0.411, 0),
      elbow = group(shoulder, 0, -0.295, 0),
      hand = group(elbow, 0, -0.267, 0)
    tube(shoulder, cloth, V(0, 0.036, 0), V(0, -0.3, 0), 0.09, 0.062)
    stone(shoulder, enemy ? cloth : edge, 0, 0, 0, 0.192, 0.191, 0.201)
    if (!enemy)
      for (let j = 0; j < 2; j++)
        tube(
          shoulder,
          j ? edge : light,
          V(0, -0.091 - j * 0.03, 0),
          V(0, -0.107 - j * 0.03, 0),
          0.086,
          0.085,
        )
    tube(
      elbow,
      enemy ? skin : dark,
      V(0, 0.013, 0),
      V(0, -0.27, 0),
      0.073,
      0.043,
    )
    tube(
      elbow,
      enemy ? '#702831' : edge,
      V(0, -0.092, 0),
      V(0, -0.216, 0),
      0.068,
      0.054,
    )
    stone(hand, enemy ? skin : dark, 0, -0.047, -0.013, 0.111, 0.151, 0.123)
    if (!enemy) {
      tube(elbow, light, V(0, -0.209, 0), V(0, -0.227, 0), 0.057, 0.057)
      stone(hand, light, s * 0.045, -0.034, -0.014, 0.023, 0.069, 0.065)
    }
    batch(elbow)
    elbow.removeFromParent()
    batch(shoulder)
    shoulder.add(elbow)
    shoulder.removeFromParent()
    arms.push({ shoulder, elbow, s })
    let hip = group(body, s * 0.107, -0.02, 0),
      knee = group(hip, 0, -0.451, 0)
    tube(hip, dark, V(0, 0.044, 0), V(0, -0.447, 0), 0.114, 0.087)
    tube(hip, cloth, V(0, -0.16, 0), V(0, -0.223, 0), 0.117, 0.112)
    box(hip, edge, s * 0.078, -0.194, 0.006, 0.074, 0.115, 0.147)
    tube(knee, dark, V(0, 0.02, 0), V(0, -0.417, 0.02), 0.088, 0.061)
    tube(
      knee,
      enemy ? cloth : edge,
      V(0, -0.143, 0),
      V(0, -0.335, 0.017),
      0.09,
      0.072,
    )
    stone(knee, cloth, 0, -0.028, -0.042, 0.161, 0.191, 0.129)
    box(knee, dark, 0, -0.429, -0.045, 0.157, 0.134, 0.254)
    box(knee, '#333237', 0, -0.48, -0.044, 0.164, 0.045, 0.26)
    batch(knee)
    knee.removeFromParent()
    batch(hip)
    hip.add(knee)
    legs.push({ hip, knee, s })
  }
  batch(chest)
  chest.add(head)
  for (let a of arms) chest.add(a.shoulder)
  for (let g of tails) batch(g)
  let trail = new T.Mesh(
    new T.RingGeometry(0.74, 1.92, 38, 1, 0, 2.25),
    new T.MeshBasicMaterial({
      side: T.DoubleSide,
      color: enemy ? 0xff6940 : 0xcbff58,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    }),
  )
  root.add(trail)
  let warning = new T.Mesh(
    new T.RingGeometry(0.935, 1, 48),
    new T.MeshBasicMaterial({
      color: 0xff5230,
      transparent: true,
      depthWrite: false,
    }),
  )
  warning.rotation.x = -PI / 2
  scene.add(warning)
  let phase = 0,
    turn = a.yaw
  function pose(a, t, dt, blocks) {
    let run = a.run || 0,
      k = a.sneak ? 1 : 0,
      hurt = a.stun > 0,
      fall = !a.hp,
      wind = a.wind ? 1 - a.wind / a.duration : 0
    phase += dt * (run * 7 + 6)
    turn += delta(turn, a.yaw) * Math.min(1, dt * 18)
    root.position.set(a.x, a.y, a.z)
    root.rotation.y = -turn
    shade.position.set(a.x, floor(blocks, a, 0.26) + 0.022, a.z)
    let roll = a.dash ? 1 - a.dash / 0.39 : 0,
      air = a.vy !== 0 && a.y > floor(blocks, a, 0.26) + 0.09,
      climb = a.climb > 0
    let swing = a.swing
        ? 1 - a.swing / (enemy ? 0.36 : a.combo === 3 ? 0.52 : 0.34)
        : 0,
      punch = Math.sin(Math.PI * swing),
      side = a.combo === 2 ? -1 : 1
    body.position.y =
      0.97 -
      0.062 * run -
      0.28 * k +
      Math.sin(phase * 2) * run * 0.052 +
      0.011 * Math.sin(t * 3 + index) -
      0.26 * Math.sin(roll * PI) -
      0.11 * punch
    body.rotation.x = -roll * PI * 2
    chest.rotation.x =
      -(enemy ? 0.32 : 0.035) -
      run * 0.26 -
      k * 0.49 -
      wind * 0.29 +
      (hurt ? 0.41 : 0) -
      0.22 * punch
    chest.rotation.y = 0.17 * Math.sin(phase) * run + side * punch * 1.15
    head.rotation.x = -chest.rotation.x * 0.54
    head.rotation.y = -chest.rotation.y * 0.63
    if (fall) {
      let f = enemy ? Math.min(1, (1.4 - a.dead) * 2.4) : 1
      body.rotation.x = f * 1.56
      body.position.y -= 0.78 * f
    }
    for (let { hip, knee, s } of legs) {
      let step = Math.sin(phase) * s
      hip.rotation.x =
        0.12 + step * run * 0.79 + run * 0.35 + k * 0.9 + 0.33 * punch * s
      knee.rotation.x =
        -0.2 - run * (0.32 + Math.max(0, Math.cos(phase) * s) * 1.28) - k * 1.4
      if (air || roll || climb) {
        hip.rotation.x = roll ? 1.74 : 0.75 + s * 0.66
        knee.rotation.x = roll ? -2.24 : -1.01 - s * 0.51
      }
    }
    for (let { shoulder, elbow, s } of arms) {
      shoulder.rotation.set(
        enemy
          ? 0.75 + 0.36 * s * Math.sin(t * 3)
          : -0.25 - s * Math.sin(phase) * run * 0.95,
        0,
        s * (0.14 + run * 0.15),
      )
      elbow.rotation.x = enemy ? 0.27 : 0.47 + 0.85 * run
      if (air) {
        shoulder.rotation.z = s * 1.21
        elbow.rotation.x = 0.3
      }
      if (wind) shoulder.rotation.x = 1.2 + wind * 1.8
      if (swing) {
        shoulder.rotation.x = 0.4 + (side === s ? 1.34 : 0.56) * punch
        shoulder.rotation.z = s * (0.28 + 0.44 * punch)
        elbow.rotation.x = 1.31 - (side === s ? 1.17 * punch : 0)
      }
      if (a.guard) {
        shoulder.rotation.x = 1.12
        elbow.rotation.x = 1.4
        shoulder.rotation.z = -s * 0.33
      }
      if (roll || climb) {
        shoulder.rotation.x = 2.47
        elbow.rotation.x = 0.55
      }
    }
    tails.forEach((tail, i) => {
      tail.rotation.x = -run * 0.84 - 0.14 * Math.sin(t * 5 + i)
      tail.rotation.z = (i - 1) * 0.14 + 0.1 * Math.cos(t * 4)
    })
    trail.visible = swing > 0
    trail.position.y = 1.1
    trail.rotation.order = 'YXZ'
    trail.rotation.set(
      PI / 2 + 0.3 * side,
      side * (swing - 0.5) * 3.4 + 0.43,
      0,
    )
    trail.material.opacity = 0.55 * punch
    warning.visible = !!a.wind
    warning.position.set(a.x, 0.047, a.z)
    warning.scale.setScalar(boss ? 3.9 : 2.45)
    warning.material.opacity = 0.3 + wind * 0.68
    root.visible = shade.visible = !enemy || !!a.hp || a.dead > 0
  }
  return {
    pose,
    root,
    remove() {
      scene.remove(root, shade, trail, warning)
    },
  }
}
