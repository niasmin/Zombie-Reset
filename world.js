import { nearby } from './sim.mjs'
import * as T from 'three'
import {
  V,
  group,
  mesh,
  box,
  stone,
  tube,
  texture,
  shadow,
  batch,
  seeded,
} from './art.js'
const PI = Math.PI
import { ruin, pavement, surface, avenue, shower, yard } from './location.js'
function sign(parent, s, x, y, z, w, h, yaw, col) {
  let map = texture(512, 128, (c, w, h) => {
    c.fillStyle = '#17252a'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = col
    c.lineWidth = 4
    c.strokeRect(6, 6, w - 12, h - 12)
    c.fillStyle = col
    c.textAlign = 'center'
    c.font = 'bold 65px sans-serif'
    c.fillText(s, 256, 87, 480)
    let pat = seeded(24)
    for (let j = 0; j < 2400; j++) {
      c.fillStyle = j % 3 ? '#251e1a56' : '#af856126'
      c.fillRect(pat() * w, pat() * h, pat() * 5, pat() ** 10 * 42 + 0.55)
    }
  })
  let o = mesh(
    parent,
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, side: T.DoubleSide }),
    x,
    y,
    z,
  )
  o.rotation.y = yaw
}
function cityscape(scene, m, w, r) {
  const front = new T.MeshStandardMaterial({
    map: surface('facade.png'),
    roughness: 0.95,
    color: 0xbdb5aa,
  })
  const pane = new T.PlaneGeometry(10, 12)
  for (const tower of w.blocks.filter((b) => b.k === 'tower')) {
    const { x, z, h } = tower
    let b = group(m, x, 0, z)
    box(b, '#6d625c', 0, h / 2, 0, 9.98, h, 9.98)
    for (let i = 0; i < 4; i++) {
      const side = group(b)
      side.rotation.y = (i * PI) / 2
      if (i % 2 && Math.abs(x) === 23 && Math.sign(x) === (i === 1 ? -1 : 1)) {
        const facade = group(side, 0, 0, 5)
        ruin(facade, h, r)
      } else {
        for (let y = 0; y < h; y += 12) {
          let section = mesh(side, pane, front, 0, y + 6, 5.01)
          section.receiveShadow = true
          if (r() < 0.5) section.scale.x = -1
          box(side, '#5a5855', 0, y + 11.92, 5, 10.3, 0.24, 0.48)
        }
      }
    }
    box(b, '#403937', 1, h + 0.65, -2, 3, 1.3, 2)
    tube(b, '#2c2524', V(2, h, 1), V(2, h + 3.9, 1), 0.072)
  }
  // Evacuation fence and distant skyline beyond the playable streets.
  for (let i = 0; i < 4; i++) {
    const side = group(m)
    side.rotation.y = (i * PI) / 2
    for (let j = -6; j <= 6; j++) {
      let h = 12 * (1 + Math.floor(r() * 3)),
        x = j * 10
      let b = group(side, x, 0, -72 - r() * 7)
      box(b, '#4e5057', 0, h / 2, -5, 10, h, 10)
      for (let y = 6; y < h; y += 12) mesh(b, pane, front, 0, y, 0.02)
      box(side, '#67615b', x, 1.15, -62, 9.9, 2.3, 0.8)
      box(side, '#3c4044', x, 2, -62, 0.17, 5, 0.2)
      for (const y of [2.65, 3.25, 3.85, 4.45])
        box(side, '#342f2b', x, y, -62, 10, 0.033, 0.033)
      box(side, '!#e99f45', x, 4.54, -62, 0.24, 0.2, 0.24)
    }
  }
  for (const [i, d] of w.items.entries()) {
    const b = group(m, d.x, 0, d.z)
    b.rotation.y = d.z > 0 ? PI : 0
    const col = '!' + d.color
    for (let s of [-1, 1]) {
      box(b, '#423934', s * 4, 3.7, 0, 0.32, 7.4, 0.4)
      box(b, col, s * 4, 4.4, 0.23, 0.1, 4, 0.05)
    }
    box(b, '#333c41', 0, 6.7, 0, 8.6, 1.8, 0.41)
    sign(b, d.name, 0, 6.7, 0.23, 7.6, 1.65, 0, d.color)
    sign(b, d.name, 0, 6.7, -0.23, 7.6, 1.65, PI, d.color)
    if (i === 0) {
      box(b, col, 0, 9, 0, 3, 0.8, 0.44)
      box(b, col, 0, 9, 0, 0.8, 3, 0.44)
    } else if (i === 1) {
      for (let k = -7; k <= 7; k++) {
        box(
          b,
          k % 2 ? '#993918' : '#bb9a63',
          k * 0.56,
          5.57,
          0,
          0.56,
          0.135,
          5.6,
        ).rotation.x = 0.14
        box(
          b,
          k % 2 ? '#993918' : '#bb9a63',
          k * 0.56,
          4.95,
          2.72,
          0.55,
          0.54,
          0.06,
        )
      }
    } else if (i === 2) {
      for (let j = 0; j < 3; j++) {
        let hoop = mesh(
          b,
          new T.TorusGeometry(1.65, 0.052, 5, 32),
          col,
          0,
          9.5,
          0,
        )
        hoop.rotation.set(PI * 0.4, (j * PI) / 3, 0, 'YXZ')
      }
      mesh(b, new T.OctahedronGeometry(0.85), col, 0, 9.5, 0)
    } else {
      for (let s of [-1, 1]) {
        tube(b, '#4d4549', V(3 * s, 7.4, 0), V(3 * s, 13, 0), 0.38, 0.15)
        for (let j = 0; j < 5; j++)
          box(b, col, s * 3, 9 + j * 0.72, 0, 0.98, 0.11, 0.96)
      }
    }
  }
  // A pulsing light on the nearest active relay also catches on wet asphalt.
  const lamp = new T.PointLight(0xaaffdf, 120, 14, 1.8)
  scene.add(lamp)
  return (t) => {
    const p = w.heroes[0]
    let near = nearby(p, w.items, 20, (d) => !d.done)
    lamp.position.set(near?.x ?? 0, 3.2, near?.z ?? -50)
    lamp.color.set(near?.color ?? '#f881ee')
    lamp.intensity = near || w.n >= 4 ? 148 + 28 * Math.sin(t * 3) : 0
  }
}

export function stage(scene, w) {
  let lab = w.ch >= 10 && w.ch !== 19 && w.ch !== 14,
    r = seeded(w.ch + 101),
    amber = lab ? '!#8fcdff' : '!#ffbf65'
  scene.background = new T.Color(lab ? 0x1d2a43 : 0xf8b779)
  scene.fog = new T.FogExp2(lab ? 0x283455 : 0xb8ae9e, lab ? 0.035 : 0.024)
  let sky
  if (!lab) {
    let map = surface('storm.png')
    map.colorSpace = T.SRGBColorSpace
    map.wrapS = T.MirroredRepeatWrapping
    map.repeat.x = 2
    sky = mesh(
      scene,
      new T.CylinderGeometry(130, 130, 144, 72, 1, true),
      new T.MeshBasicMaterial({ map, side: T.BackSide, fog: false }),
      0,
      17,
      0,
    )
    sky.rotation.y = 1.922
  }
  scene.add(
    new T.HemisphereLight(
      lab ? 0xb7eaff : 0xb5c8df,
      lab ? 0x7562ca : 0x908377,
      lab ? 2.04 : 1.36,
    ),
  )
  let sun = new T.DirectionalLight(lab ? 0x78baff : 0xffe2b3, lab ? 2.84 : 4.15)
  if (lab) {
    sun.position.set(-8, 36, -19)
    const cold = new T.PointLight(0x6ccfff, 174, 19, 1.8)
    cold.position.set(2, 5, 10)
    const warm = new T.PointLight(0xf08059, 153, 21, 1.8)
    warm.position.set(-4, 5, -13)
    scene.add(cold, warm)
  } else sun.position.set(9, 19, -38)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, {
    left: -31,
    right: 31,
    top: 38,
    bottom: -38,
    near: 0.2,
    far: 105,
  })
  if (w.free) {
    sun.position.multiplyScalar(2.45)
    Object.assign(sun.shadow.camera, {
      left: -82,
      right: 82,
      top: 82,
      bottom: -82,
      far: 220,
    })
  }
  sun.shadow.mapSize.set(1536, 1536)
  sun.shadow.normalBias = 0.035
  sun.shadow.bias = -0.00035
  scene.add(sun, sun.target)
  let rim = new T.DirectionalLight(lab ? 0xf883ff : 0xb1c6ce, 0.7)
  rim.position.set(-11, 8, 3)
  scene.add(rim)
  let staticWorld = group(scene),
    road = pavement(lab),
    rain = shower(scene, lab, w)
  if (!lab) {
    const gravel = new T.MeshStandardMaterial({
      map: surface('rubble_Diffuse.jpg'),
      color: 0x81796e,
    })
    const rock = new T.IcosahedronGeometry(1, 0)
    const piles = new T.InstancedMesh(rock, gravel, 390)
    const mat = new T.Object3D(),
      rr = seeded(11)
    for (let i = 0; i < 390; i++) {
      const side = i % 2 ? -1 : 1
      mat.position.set(side * (14 + rr() * 3), -0.084, rr() * 54 - 31)
      mat.rotation.set(rr() * 0.4, rr() * 5, 0.26 * side)
      mat.scale.set(0.3 + rr() * 0.8, 0.14 + rr() * 0.56, 0.4 + rr() * 0.89)
      mat.updateMatrix()
      piles.setMatrixAt(i, mat.matrix)
    }
    piles.castShadow = true
    piles.receiveShadow = true
    scene.add(piles)
  }
  let ground = mesh(
    scene,
    w.free ? new T.PlaneGeometry(146, 146) : new T.PlaneGeometry(48, 84),
    road,
    0,
    0,
    -4,
  )
  ground.rotation.x = -PI / 2
  ground.receiveShadow = true
  let m = staticWorld
  avenue(scene, w, lab)
  const lights = w.free ? cityscape(scene, m, w, r) : null
  for (let i = 0; i < 475; i++) {
    let x = (r() - 0.5) * 33,
      z = r() * 57 - 32,
      l = r() ** 3 * 0.27 + 0.023
    if (i % 7 === 0)
      box(m, '#b9ad94', x, 0.02, z, 0.26, 0.01, 0.16).rotation.y = r() * 6
    else
      box(
        m,
        ['#38373a', '#83796e', '#5b5250'][i % 3],
        x,
        l * 0.14,
        z,
        l,
        l * 0.45,
        l * 0.85,
      ).rotation.set(r() * 0.35, r() * 5, r() * 0.4)
  }
  // Building fronts, shattered panes, raised balconies and utility lines.
  for (let side of [-1, 1]) {
    for (let i = 0; !w.free && i < 9; i++) {
      let h = lab ? 13 : 12 + Math.floor(r() * 2.7) * 12,
        z = i * 10 - 44
      let b = group(m, side * (18 + r()), 0, z)
      b.rotation.y = (-side * PI) / 2
      box(
        b,
        lab ? '#293647' : ['#625951', '#665f60', '#77675b', '#53545a'][i % 4],
        0,
        h / 2,
        -4.5,
        9.94,
        h,
        9,
      )
      if (!lab) {
        ruin(b, h, r)
        continue
      }
      for (let y = 2; y < h - 0.8; y += 3.36) {
        box(b, '#414049', 0, y + 1.41, 0.14, 10, 0.16, 0.49)
        for (let j = -1; j <= 1; j++) {
          let col = r() < 0.09 ? amber : r() < 0.5 ? '#27313a' : '#363942'
          box(b, col, j * 3, y, 0.055, 2.31, 1.98, 0.15)
          box(b, '#514e4d', j * 3, y, 0.158, 0.088, 2.06, 0.11)
          box(b, '#4b4748', j * 3, y + 0.3, 0.158, 2.36, 0.076, 0.11)
          if (r() < 0.29)
            box(
              b,
              '#241f25',
              j * 3 + 0.35,
              y + 0.18,
              0.169,
              0.71,
              1.06,
              0.045,
            ).rotation.z = 0.18
        }
        if (i % 2 === 0 && y > 3) {
          box(b, '#66605a', 0, y - 1.08, 0.52, 9.3, 0.18, 1.2)
          box(b, '#302e31', 0, y - 0.26, 1.09, 9.4, 0.08, 0.09)
          for (let j = -9; j <= 9; j++)
            box(b, '#272835', j * 0.51, y - 0.65, 1.09, 0.045, 0.87, 0.045)
        }
      }
      box(b, '#282733', 0, 1.66, 0.23, 3.5, 3.32, 0.35)
      for (let j = 0; j < 10; j++)
        box(b, '#42404a', 0, 0.25 + j * 0.29, 0.45, 3.31, 0.16, 0.12)
      box(b, lab ? '#475975' : '#5a3734', 0, 3.62, 0.71, 9.91, 0.46, 1.72)
      box(b, amber, 0, 3.51, 1.59, 6.7, 0.052, 0.07)
      sign(
        b,
        lab
          ? 'SECTOR   0' + i
          : ['HORIZON', 'SECTOR 07', 'MARKET', 'NOVA', 'ORBIT'][i % 5],
        0,
        4.61,
        0.45,
        4.7,
        1.24,
        0,
        lab ? '#86dcff' : '#f3ce85',
      )
      {
        for (let x of [-4, 4]) {
          tube(b, '#365476', V(x, 0, 1), V(x, h, 1), 0.48, 0.48, 10)
          box(b, '!#8cdafa', x, h / 2, 1.48, 0.2, h, 0.1)
        }
      }
    }
    for (let z of [-29, -11, 9, 23]) {
      let x = side * 16.5
      tube(m, '#262930', V(x, 0, z), V(x + 0.32, 8.25, z), 0.14, 0.092)
      tube(m, '#30313b', V(x, 6.82, z), V(x - side * 2.61, 7.51, z), 0.061)
      box(m, '#35343e', x - side * 2.78, 7.49, z, 1.31, 0.16, 0.44)
      box(m, amber, x - side * 2.79, 7.39, z, 0.98, 0.071, 0.39)
      if (!lab)
        for (let i = 0; i < 2; i++) {
          let point = (j) =>
            V(
              x + 0.29 + i * 0.24,
              8 - i * 0.45 - Math.sin((j / 10) * PI) * 1.43,
              z + j * 1.98,
            )
          for (let j = 0; j < 10; j++)
            tube(m, '#302b28', point(j), point(j + 1), 0.022, 0.022, 4)
        }
    }
    if (!lab)
      for (let i = 0; i < 78; i++) {
        let z = r() * 56 - 33,
          x = side * (16.8 - r() * 1.73)
        let l = 0.26 + r() * 1.6
        box(m, '#61594d', x, r() * 0.39, z, l, l * 0.39, l * 0.75).rotation.set(
          r() * 0.64,
          r() * 3,
          r() * 0.6,
        )
      }
  }
  if (lab) {
    box(m, '#171c29', 0, 14, 0, 39, 1, 85)
    for (let z = -36; z < 34; z += 7) {
      box(m, '#2d3546', 0, 12.6, z, 38, 0.92, 1.24)
      for (let x of [-8, 8]) box(m, '!#9bdbff', x, 12.09, z, 10, 0.11, 0.52)
    }
  }
  if (!w.free)
    for (let z of [-34, 26]) {
      for (let x = -16; x < 17; x += 4) {
        box(m, '#44434a', x, 1.76, z, 3.96, 0.61, 0.29)
        for (let j = 0; j < 6; j++)
          box(
            m,
            '#ce8b45',
            x - 1.6 + j * 0.6,
            1.76,
            z,
            0.27,
            0.7,
            0.31,
          ).rotation.z = 0.35
      }
      for (let x of [-6, 6]) box(m, '#39363a', x, 3, z, 0.45, 6, 0.46)
      sign(
        m,
        lab ? 'N E X U S' : 'QUARANTINE',
        0,
        5.1,
        z,
        11.8,
        2.03,
        z > 0 ? PI : 0,
        lab ? '#95faff' : '#ffc370',
      )
    }
  if (!lab && !w.free) {
    // Derelict towers beyond the evacuation line.
    for (let s of [-1, 1])
      for (let i = 0; i < 6; i++) {
        if (i === 2 || i === 3) continue
        let h = 12 * (1 + Math.floor(r() * 2))
        let b = group(m, (i - 2.5) * 10.6, 0, s * (44 + r() * 9))
        b.rotation.y = s === 1 ? PI : 0
        b.rotation.z = (r() - 0.5) * 0.24
        box(b, '#544f4b', 0, h / 2, -5, 9.9, h, 10)
        for (let level = 0; level < h; level += 12) {
          mesh(
            b,
            new T.PlaneGeometry(10, 12),
            new T.MeshStandardMaterial({
              map: surface('facade.png'),
              color: 0x9e9485,
            }),
            0,
            level + 6,
            0.08,
          )
        }
      }
  }
  if (!lab)
    for (let z of [-18, 3]) {
      function a(t) {
        return V(t * 1.75, 6.6 + t * t * 0.027, z + 0.5 * Math.sin(t / 5))
      }
      for (let j = -10; j < 10; j++) {
        tube(m, '#26212a', a(j), a(j + 1), 0.024, 0.024, 4)
        if (j === -4 || j === 5) {
          let v = a(j)
          tube(m, '#312b22', v, v.clone().add(V(0.037, -1.6, 0.25)), 0.013)
        }
      }
    }
  for (let b of w.blocks) {
    if (b.k === 'tower') continue
    let o = group(m, b.x, 0, b.z),
      { w: x, d: z, h, k } = b
    let base = shadow(scene, 1)
    base.scale.set(x * 1.28, z * 1.16, 1)
    base.position.set(b.x, 0.025, b.z)
    if (k === 'car' && lab) {
      box(o, '#33465e', 0, 0.59, 0, x, 1.18, z)
      box(o, '#96acb5', 0, 1.22, 0, x + 0.1, 0.12, z + 0.1)
      for (let s of [-1, 1]) {
        box(o, '!#67e2ff', 0, 0.78, s * (z / 2 + 0.02), x * 0.8, 0.08, 0.05)
        for (let i = -1; i <= 1; i++)
          box(
            o,
            '#132233',
            s * (x / 2 + 0.01),
            0.61,
            i * 1.29,
            0.04,
            0.88,
            1.15,
          )
      }
    } else if (!lab && (k === 'car' || k === 'crate')) {
      if (k === 'crate')
        box(o, amber, 0, h + 0.004, z * 0.38, x * 0.49, 0.012, 0.062)
    } else {
      yard(scene, b, lab, r)
      for (let s of [-1, 1]) {
        for (let i = 0; i < 11; i++)
          box(
            o,
            '#252f37',
            -x * 0.46 + i * 0.092 * x,
            h * 0.5,
            s * z * 0.5,
            0.083,
            h * 0.85,
            0.076,
          )
        for (let i = 0; i < 9; i++)
          box(
            o,
            '#252f37',
            x * 0.5 * s,
            h * 0.5,
            -z * 0.44 + i * z * 0.11,
            0.076,
            h * 0.85,
            0.083,
          )
        for (let y of [0.11, h - 0.105]) {
          box(o, '#343439', 0, y, s * z * 0.5, x + 0.09, 0.16, 0.128)
          box(o, '#343439', s * x * 0.5, y, 0, 0.128, 0.16, z + 0.09)
        }
        box(
          o,
          amber,
          0,
          h - 0.069,
          s * (z * 0.5 + 0.073),
          x * 0.51,
          0.073,
          0.04,
        )
        box(
          o,
          amber,
          s * (x * 0.5 + 0.073),
          h - 0.069,
          0,
          0.04,
          0.073,
          z * 0.51,
        )
        if (k === 'roof')
          sign(
            o,
            lab ? 'Z • 03' : 'SHELTER',
            0,
            h * 0.54,
            s * (z * 0.5 + 0.09),
            3,
            0.82,
            s < 0 ? PI : 0,
            '#ffca79',
          )
      }
      for (let i = -1; i <= 1; i++)
        box(
          o,
          '#d4a159',
          i * 0.33,
          h + 0.008,
          z * 0.27,
          0.12,
          0.014,
          0.48,
        ).rotation.y = 0.32
    }
  }
  if (lab) {
    for (let s of [-1, 1])
      for (let z of [-25, -10, 7, 18]) {
        let x = s * 17.3
        for (let h of [0.36, 6.1])
          tube(
            m,
            '#1c263f',
            V(x, h - 0.34, z),
            V(x, h + 0.34, z),
            1.53,
            1.53,
            12,
          )
        tube(m, '#217a83', V(x, 0.7, z), V(x, 5.8, z), 1.28, 1.28, 12)
        for (let y of [0.83, 5.72])
          tube(m, '!#64ffea', V(x, y, z), V(x, y + 0.1, z), 1.37, 1.37, 12)
        for (let j = -1; j <= 1; j++)
          tube(
            m,
            '#182635',
            V(x - s * 1.15, 0.48, z + j * 0.98),
            V(x - s * 1.15, 6.1, z + j * 0.98),
            0.07,
          )
      }
    for (let i = 0; i < 11; i++) {
      let x = r() * 10 - 5
      tube(
        m,
        i % 3 ? '#704180' : '!#cd86ff',
        V(x, 0, -32),
        V(x + r() * 3 - 1.5, 2 + r() * 7, -32 + r()),
        1.05,
        0.005,
        5,
      )
    }
  }
  batch(
    m,
    true,
    surface(
      lab ? 'metal_plate_02_Diffuse.jpg' : 'cracked_concrete_wall_Diffuse.jpg',
    ),
  )
  let dust = new T.BufferGeometry(),
    points = []
  for (let j = 0; j < 430; j++)
    points.push((r() - 0.5) * 38, r() * 15, r() * 70 - 37)
  dust.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  let motes = new T.Points(
    dust,
    new T.PointsMaterial({
      color: lab ? 0x89dfff : 0xffdb82,
      size: 0.02,
      transparent: true,
      opacity: 0.8,
    }),
  )
  scene.add(motes)
  let objects = w.items.map((a) => {
    let o = group(scene, a.x, a.y + 0.56, a.z)
    if (w.q.kind === 'box') {
      box(o, '#635138', 0, 0, 0, 1, 0.68, 0.64)
      for (let x of [-0.33, 0.33]) box(o, '#ccb481', x, 0, 0, 0.1, 0.72, 0.69)
      box(o, '!#dbff56', 0, 0, 0, 0.28, 0.21, 0.7)
    } else if (w.q.kind === 'radio') {
      box(o, '#232a3b', 0, 0, 0, 0.7, 1, 0.48)
      box(o, '!#5eefff', 0, 0.18, 0, 0.62, 0.29, 0.5)
      tube(o, '#454951', V(0.26, 0.5, 0), V(0.26, 1.31, 0), 0.032)
    } else
      mesh(
        o,
        new T.OctahedronGeometry(0.54),
        w.free ? '!' + a.color : '!#e5aaff',
        0,
        0,
        0,
        0.71,
        1.41,
        0.71,
      )
    batch(o)
    return o
  })
  const warm = new T.Color(0xffdeb0),
    cool = new T.Color(0x96bfff)
  const dusk = new T.Color(0xb8ae9e),
    night = new T.Color(0x324566)
  const twilight = new T.Color(0x788bba)
  return (t, camera) => {
    if (lights) {
      lights(t)
      const evening = 0.5 - 0.5 * Math.cos((w.time * PI) / 105)
      scene.fog.color.copy(dusk).lerp(night, evening)
      scene.fog.density = 0.021 + evening * 0.004
      sun.color.copy(warm).lerp(cool, evening)
      sun.intensity = 4.15 - evening * 2.67
      sky.material.color.set(0xffffff).lerp(twilight, evening)
      sky.rotation.y = 1.922 + 0.0017 * w.time
      rim.intensity = 0.7 + evening * 0.35
      motes.position.z = camera.position.z
    }
    road.userData.clock.value = t
    rain(t, camera)
    if (sky) sky.position.copy(camera.position).y += 9
    motes.position.y = Math.sin(t * 0.36) * 1.15
    motes.position.x = Math.cos(t * 0.28) * 2 + (w.free ? camera.position.x : 0)
    objects.forEach((o, i) => {
      o.visible = !w.items[i].done
      o.rotation.y = t * 0.89
      o.position.y = w.items[i].y + 0.68 + Math.sin(t * 2 + i) * 0.093
    })
  }
}
