import * as T from 'three'
import { mesh, V, PI, group, material, canvasTexture, rng } from './assets.js'
import { t } from './language.js'
import { basis } from './pose.js'
function turned(parent, m, profile, sides = 36) {
  const points = profile.map(([r, y]) => new T.Vector2(r, y))
  return mesh(parent, new T.LatheGeometry(points, sides), m)
}
const steel = () =>
  material('steel', 0x58616b, {
    side: T.DoubleSide,
    metalness: 0.68,
    roughness: 0.38,
  })
export function magazine(gun) {
  const shell = steel(),
    trim = material('steel', 0x313a43, { metalness: 0.46, roughness: 0.57 })
  const root = group(gun, 0, -0.115, -0.108)
  root.rotation.x = PI / 2
  turned(
    root,
    trim,
    [
      [0, -0.045],
      [0.038, -0.046],
      [0.051, -0.044],
      [0.057, -0.038],
      [0.061, -0.035],
      [0.061, 0.025],
      [0.06, 0.032],
      [0.056, 0.034],
      [0.054, 0.038],
      [0, 0.038],
    ],
    36,
  )
  for (let s of [-1, 1]) {
    const lip = group(root)
    if (s < 0) lip.rotation.x = PI
    turned(
      lip,
      shell,
      [
        [0.061, 0.023],
        [0.0625, 0.026],
        [0.0625, 0.033],
        [0.06, 0.037],
        [0.053, 0.038],
        [0.052, 0.036],
        [0.051, 0.032],
        [0.038, 0.032],
        [0.036, 0.041],
        [0.025, 0.042],
        [0.024, 0.039],
        [0.008, 0.039],
        [0.007, 0.046],
        [0, 0.046],
      ],
      36,
    )
  }
  const g = new T.TorusGeometry(0.061, 0.0018, 4, 32)
  for (let j = 0; j < 5; j++)
    mesh(root, g, shell, 0, -0.021 + 0.009 * j, 0).rotation.x = PI / 2
  return root
}
function watchFace() {
  const paint = (c, w, h) => {
    c.save()
    c.fillStyle = '#0e181a'
    c.fillRect(0, 0, w, h)
    c.translate(192, 192)
    for (let i = 0; i < 60; i++) {
      c.save()
      c.rotate((i * PI) / 30)
      c.fillStyle = i % 5 ? '#76897f' : '#eed38e'
      c.fillRect(-3, -178, 6, i % 5 ? 8 : 21)
      c.restore()
    }
    c.textAlign = 'center'
    c.fillStyle = '#abb4a6'
    c.font = 'bold 22px Local,sans-serif'
    c.fillText(t.fortification.toUpperCase(), 0, -81)
    c.fillStyle = '#ffc071'
    c.font = 'bold 80px monospace'
    c.fillText('07', 0, 102)
    c.save()
    c.rotate(0.78)
    c.fillStyle = '#eef9d3'
    c.fillRect(-6, -127, 12, 145)
    c.restore()
    c.rotate(-1.41)
    c.fillRect(-7, -80, 14, 92)
    c.rotate(3.42)
    c.fillStyle = '#ff6022'
    c.fillRect(-2, -151, 4, 175)
    c.beginPath()
    c.arc(0, 0, 12, 0, 2 * PI)
    c.fill()
    c.restore()
  }
  const map = canvasTexture(384, 384, paint)
  document.addEventListener('outpost-language', () => {
    paint(map.image.getContext('2d'), 384, 384)
    map.needsUpdate = true
  })
  return map
}
// Cuffs follow the actual forearm basis, including wrist roll during reload.
export function wristGear(parent) {
  const strap = material('hide', 0x5f6152, { side: T.DoubleSide })
  const bezel = steel()
  const dial = new T.MeshStandardMaterial({
    map: watchFace(),
    roughness: 0.27,
    emissive: 0x171a18,
  })
  const straps = []
  for (let side of ['Left', 'Right']) {
    let root = group(parent),
      s = side === 'Left' ? 1 : -1
    const cuff = turned(
      root,
      strap,
      [
        [0.027, -0.035],
        [0.052, -0.039],
        [0.057, -0.032],
        [0.055, -0.025],
        [0.053, -0.024],
        [0.052, -0.01],
        [0.051, 0.004],
        [0.047, 0.012],
        [0.046, 0.023],
        [0.042, 0.026],
        [0.038, 0.023],
        [0.031, 0.016],
      ],
      24,
    )
    cuff.scale.z = 0.84
    for (let i of [-1, 1]) {
      const trim = turned(
        root,
        bezel,
        [
          [0.052, -0.001],
          [0.054, 0],
          [0.053, 0.0015],
        ],
        24,
      )
      trim.scale.z = 0.84
      trim.position.y = -0.014 + i * 0.01
    }
    const face = group(root, 0, -0.011, -0.044)
    face.rotation.x = -PI / 2
    if (s > 0) {
      turned(
        face,
        bezel,
        [
          [0, -0.006],
          [0.024, -0.006],
          [0.027, -0.003],
          [0.028, 0.003],
          [0.028, 0.006],
          [0.025, 0.009],
          [0.022, 0.009],
          [0.021, 0.006],
          [0.02, 0.004],
        ],
        40,
      )
      let glass = mesh(face, new T.CircleGeometry(0.022, 40), dial, 0, 0.006, 0)
      glass.rotation.x = -PI * 0.5
      glass.rotation.z = 0.78
    }
    straps.push({ root, side, s })
  }
  return (rig) => {
    for (let { root, side, s } of straps) {
      const wrist = rig.pos[side + 'Hand'],
        elbow = rig.pos[side + 'ForeArm']
      root.position.copy(wrist).lerp(elbow, 0.103)
      const v = wrist.clone().sub(elbow).normalize()
      const right = V()
        .crossVectors(v, V(-s * 0.77, 0.85, -0.55))
        .normalize()
      const normal = V().crossVectors(right, v).normalize()
      root.quaternion.copy(basis(normal.negate(), v))
    }
  }
}

// Turned steel canister with a rolled seam, stamped lever and a pull ring.
export function fragmentation(parent) {
  const g = group(parent)
  const enamel = material('steel', 0x788144, {
    roughness: 0.6,
    metalness: 0.31,
  })
  const edge = steel(),
    band = material('cast', 0xf6b936)
  turned(g, enamel, [
    [0, -0.042],
    [0.018, -0.042],
    [0.026, -0.037],
    [0.035, -0.028],
    [0.039, -0.013],
    [0.039, 0.008],
    [0.035, 0.024],
    [0.026, 0.033],
    [0.014, 0.037],
    [0, 0.037],
  ])
  turned(g, band, [
    [0.038, 0.014],
    [0.037, 0.018],
  ])
  turned(g, edge, [
    [0.041, -0.002],
    [0.041, 0.001],
    [0.039, 0.003],
  ])
  turned(g, edge, [
    [0.013, 0.035],
    [0.015, 0.039],
    [0.015, 0.043],
    [0.011, 0.044],
    [0.011, 0.057],
    [0, 0.058],
  ])
  const p = new T.Shape()
  p.moveTo(-0.022, 0.061)
  for (const [x, y] of [
    [0.024, 0.061],
    [0.044, 0.026],
    [0.047, -0.028],
    [0.043, -0.029],
    [0.04, 0.024],
    [0.022, 0.057],
    [-0.022, 0.057],
  ])
    p.lineTo(x, y)
  p.closePath()
  mesh(
    g,
    new T.ExtrudeGeometry(p, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.0006,
      bevelSize: 0.0006,
      bevelSegments: 2,
    }),
    edge,
    0,
    0,
    -0.007,
  )
  const ring = mesh(
    g,
    new T.TorusGeometry(0.018, 0.0014, 6, 40),
    steel(),
    -0.026,
    0.039,
    -0.013,
  )
  ring.rotation.y = 0.69
  return g
}
