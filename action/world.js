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
import { scenery } from './sim.mjs'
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
export function stage(scene, w) {
  let look = scenery(w.ch),
    lab = look === 'lab',
    camp = look === 'camp',
    r = seeded(w.ch + 101),
    amber = lab ? '!#8fcdff' : camp ? '!#ffb35c' : '!#ffbf65',
    ways = w.alleys || [],
    alley = (side, z, pad = 0) =>
      ways.some((a) => a.side === side && Math.abs(a.z - z) < 4 + pad)
  scene.background = new T.Color(lab ? 0x1d2a43 : camp ? 0x161c2c : 0xf8b779)
  scene.fog = new T.FogExp2(
    lab ? 0x283455 : camp ? 0x1c2233 : 0xb8ae9e,
    lab ? 0.035 : camp ? 0.03 : 0.024,
  )
  let sky
  if (!lab) {
    let map = surface('storm.png')
    map.colorSpace = T.SRGBColorSpace
    map.wrapS = T.MirroredRepeatWrapping
    map.repeat.x = 2
    sky = mesh(
      scene,
      new T.CylinderGeometry(130, 130, 144, 72, 1, true),
      new T.MeshBasicMaterial({
        map,
        side: T.BackSide,
        fog: false,
        color: camp ? 0x3d4866 : 0xffffff,
      }),
      0,
      17,
      0,
    )
    sky.rotation.y = 1.922
  }
  scene.add(
    new T.HemisphereLight(
      lab ? 0xb7eaff : camp ? 0x8ea4d6 : 0xb5c8df,
      lab ? 0x7562ca : camp ? 0x3a2e2a : 0x908377,
      lab ? 2.04 : camp ? 1.05 : 1.36,
    ),
  )
  // The camp is lit by a cold moon and warm fires.
  let sun = new T.DirectionalLight(
    lab ? 0x78baff : camp ? 0x9db4ff : 0xffe2b3,
    lab ? 2.84 : camp ? 1.7 : 4.15,
  )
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
  sun.shadow.mapSize.set(1536, 1536)
  sun.shadow.normalBias = 0.035
  sun.shadow.bias = -0.00035
  scene.add(sun, sun.target)
  let rim = new T.DirectionalLight(lab ? 0xf883ff : 0xb1c6ce, 0.7)
  rim.position.set(-11, 8, 3)
  scene.add(rim)
  let staticWorld = group(scene),
    road = pavement(lab),
    rain = camp ? () => {} : shower(scene, lab, w)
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
      // Leave alley entrances clear of rubble.
      if (alley(side, mat.position.z, 1.2)) mat.position.y = -9
      mat.rotation.set(rr() * 0.4, rr() * 5, 0.26 * side)
      mat.scale.set(0.3 + rr() * 0.8, 0.14 + rr() * 0.56, 0.4 + rr() * 0.89)
      mat.updateMatrix()
      piles.setMatrixAt(i, mat.matrix)
    }
    piles.castShadow = true
    piles.receiveShadow = true
    scene.add(piles)
  }
  let ground = mesh(scene, new T.PlaneGeometry(64, 84), road, 0, 0, -4)
  ground.rotation.x = -PI / 2
  ground.receiveShadow = true
  let m = staticWorld
  avenue(scene, w, lab)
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
    for (let i = 0; i < 9; i++) {
      let h = lab ? 13 : 12 + Math.floor(r() * 2.7) * 12,
        z = i * 10 - 44
      if (alley(side, z)) {
        // A narrow alley between two buildings, closed by a wall at the far end.
        let wall = lab ? '#2a3648' : camp ? '#4b4540' : '#5d5550'
        for (let s of [-1, 1])
          box(m, wall, side * 24, h / 2, z + s * 4.6, 13, h, 1.2)
        box(m, wall, side * 30.6, h / 2, z, 1.2, h, 10.4)
        box(m, '#2b2a2e', side * 24, 3.4, z - 3.95, 12, 0.12, 0.1)
        box(m, amber, side * 23, 3.3, z - 3.92, 8, 0.07, 0.06)
        box(m, amber, side * 29.9, 3.6, z, 0.06, 0.07, 3)
        for (let j = 0; j < 9; j++)
          box(
            m,
            ['#4a453f', '#38363a'][j % 2],
            side * (18 + r() * 11),
            0.08,
            z + (r() - 0.5) * 6,
            0.4 + r() * 0.6,
            0.16,
            0.3 + r() * 0.5,
          ).rotation.y = r() * 3
        continue
      }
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
      if (alley(side, z, 0.8)) continue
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
        if (alley(side, z, 1.2)) continue
        let l = 0.26 + r() * 1.6
        box(m, '#61594d', x, r() * 0.39, z, l, l * 0.39, l * 0.75).rotation.set(
          r() * 0.64,
          r() * 3,
          r() * 0.6,
        )
      }
  }
  if (lab) {
    box(m, '#171c29', 0, 14, 0, 64, 1, 85)
    for (let z = -36; z < 34; z += 7) {
      box(m, '#2d3546', 0, 12.6, z, 62, 0.92, 1.24)
      for (let x of [-8, 8]) box(m, '!#9bdbff', x, 12.09, z, 10, 0.11, 0.52)
    }
  }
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
      lab ? 'N E X U S' : camp ? 'CAMP  HOPE' : 'QUARANTINE',
      0,
      5.1,
      z,
      11.8,
      2.03,
      z > 0 ? PI : 0,
      lab ? '#95faff' : '#ffc370',
    )
  }
  if (!lab) {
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
    for (let z of camp ? [-18, -6, 3, 13] : [-18, 3]) {
      function a(t) {
        return V(t * 1.75, 6.6 + t * t * 0.027, z + 0.5 * Math.sin(t / 5))
      }
      for (let j = -10; j < 10; j++) {
        tube(m, '#26212a', a(j), a(j + 1), 0.024, 0.024, 4)
        if (camp && j % 2 === 0) {
          let v = a(j)
          box(
            m,
            ['!#ffd27a', '!#ffb35c', '!#ffe9b0'][(j + 10) % 3],
            v.x,
            v.y - 0.12,
            v.z,
            0.12,
            0.16,
            0.12,
          )
        }
        if (j === -4 || j === 5) {
          let v = a(j)
          tube(m, '#312b22', v, v.clone().add(V(0.037, -1.6, 0.25)), 0.013)
        }
      }
    }
  let fires = [],
    flame = ['#ff5a14', '#ff9a2e', '#ffe08a'].map(
      (color) =>
        new T.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.8,
          blending: T.AdditiveBlending,
          depthWrite: false,
        }),
    )
  for (let b of w.blocks) {
    let o = group(m, b.x, 0, b.z),
      { w: x, d: z, h, k } = b
    if (k === 'tent') {
      let t = mesh(
        o,
        new T.ConeGeometry(0.71, 1, 4),
        ['#5d6b4c', '#6f5a43', '#4d5e6b'][Math.abs(Math.round(b.z)) % 3],
        0,
        h / 2,
        0,
        x,
        h,
        z,
      )
      t.rotation.y = PI / 4
      box(o, '#1d1a18', 0, h * 0.28, z * 0.36, x * 0.24, h * 0.5, 0.05)
      for (let s of [-1, 1])
        tube(o, '#5b5148', V(s * x * 0.5, 0, s * z * 0.5), V(0, h, 0), 0.03)
      continue
    }
    if (k === 'barrel') {
      tube(o, '#5a3b2c', V(0, 0, 0), V(0, h, 0), 0.45, 0.45, 12)
      for (let y of [0.2, 0.8])
        tube(
          o,
          '#3d2a22',
          V(0, y * h, 0),
          V(0, y * h + 0.06, 0),
          0.47,
          0.47,
          12,
        )
      // Flickering tongues of flame, drawn additively so they glow.
      let fire = group(scene, b.x, h, b.z)
      for (let j = 0; j < 7; j++) {
        let a = j * 2.4,
          rr = j ? 0.18 + (j % 3) * 0.05 : 0
        mesh(
          fire,
          new T.ConeGeometry(0.13 + (j % 2) * 0.05, 0.42 + (j % 3) * 0.2, 5),
          flame[j % 3],
          Math.cos(a) * rr,
          0.2 + (j % 3) * 0.06,
          Math.sin(a) * rr,
        )
      }
      if (fires.length < 3) {
        let light = new T.PointLight(0xff8a3d, 60, 13, 1.7)
        light.position.set(b.x, h + 1.1, b.z)
        scene.add(light)
        fire.userData.light = light
      }
      fires.push(fire)
      continue
    }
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
        if (alley(s, z, 1.6)) continue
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
      color: lab ? 0x89dfff : camp ? 0xff9a4a : 0xffdb82,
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
        '!#e5aaff',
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
  return (t, camera) => {
    road.userData.clock.value = t
    rain(t)
    if (sky) sky.position.copy(camera.position).y += 9
    motes.position.y = Math.sin(t * 0.36) * 1.15
    fires.forEach((f, i) => {
      let k =
        0.85 + Math.sin(t * 11 + i * 2) * 0.1 + Math.sin(t * 23 + i) * 0.06
      f.scale.set(1, k * 1.1, 1)
      f.rotation.y = t * 1.7 + i
      if (f.userData.light) f.userData.light.intensity = 52 * k
    })
    motes.position.x = Math.cos(t * 0.28) * 2
    objects.forEach((o, i) => {
      o.visible = !w.items[i].done
      o.rotation.y = t * 0.89
      o.position.y = w.items[i].y + 0.68 + Math.sin(t * 2 + i) * 0.093
    })
  }
}
