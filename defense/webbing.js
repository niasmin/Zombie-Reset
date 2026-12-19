import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { V, PI, material, canvasTexture, mesh, group, rng } from './assets.js'

// Measurements relative to Spine2 in the bind pose. Keep carried weight
// high on the torso and away from the rotating humerus and elbow.
const fit = {
  ranger: { offset: -0.088, sx: 1, sy: 1 },
  medic: { offset: -0.081, sx: 0.78, sy: 0.78 },
  scout: { offset: -0.083, sx: 1.01, sy: 1.03 },
}
function geometry(vertices, uv, index) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}
function connect(index, n, j, k) {
  const i = n * j + k
  index.push(i, i + 1, i + n + 1, i + n + 1, i + n, i)
}
// Each row is [height, half width, half depth, centre depth].
function gusset(rows, x = 0, pleat = 0.005, sections = 28) {
  const v = [],
    uv = [],
    f = []
  const round = (a) => Math.sign(a) * Math.pow(Math.abs(a), 0.48)
  for (const [j, [y, w, d, z]] of rows.entries()) {
    for (let i = 0; i <= sections; i++) {
      const u = i / sections,
        a = 2 * PI * u
      const ripple =
        pleat *
        (0.52 * Math.sin(y * 48 + 15 * a) + 0.48 * Math.cos(y * 21 - 9 * a))
      v.push(
        x + round(Math.sin(a)) * (w + ripple),
        y,
        z + (d + ripple) * round(Math.cos(a)),
      )
      uv.push(1.38 * u, y * 2.1)
      if (i < sections && j < rows.length - 1) connect(f, sections + 1, j, i)
    }
  }
  return geometry(v, uv, f)
}
function tape(path, width = 0.039, across = V(1, 0, 0)) {
  const curve = new T.CatmullRomCurve3(path.map((p) => V(...p)))
  const f = [],
    v = [],
    uv = [],
    n = path.length * 2
  for (let j = 0; j <= n; j++) {
    const c = curve.getPoint(j / n)
    for (let k = 0; k < 3; k++) {
      v.push(
        ...c
          .clone()
          .addScaledVector(across, ((k - 1) * width) / 2)
          .toArray(),
      )
      uv.push(k * 0.125, j * 0.0625)
      if (k < 2 && j < n) connect(f, 3, j, k)
    }
  }
  return geometry(v, uv, f)
}
function fieldPatch(medic) {
  return canvasTexture(256, 158, (c, w, h) => {
    c.fillStyle = medic ? '#b2452e' : '#3d4438'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#b5a47f'
    c.lineWidth = 3
    c.setLineDash([6, 4])
    c.strokeRect(7, 7, w - 14, h - 14)
    c.fillStyle = '#efdba8'
    if (medic) {
      c.fillRect(106, 26, 44, 106)
      c.fillRect(74, 57, 108, 44)
    } else {
      c.font = 'bold 124px monospace'
      c.textAlign = 'center'
      c.fillText('07', 128, 122)
    }
    const r = rng(67)
    for (let i = 0; i < 1800; i++) {
      c.fillStyle = i % 2 ? '#3c35254f' : '#9b8f7861'
      c.fillRect(r() * w, r() * h, r() * 6, 1.72)
    }
  })
}
const cache = new Map()
function build(kind, index) {
  const medic = kind === 'medic'
  const long = index % 2 === 0
  const profile = fit[kind]
  const shell = material(
    'hide',
    medic ? 0x9f623a : long ? 0x5d604c : 0x666b70,
    { roughness: 0.87, side: T.DoubleSide },
  )
  const web = material('hide', long ? 0x343931 : 0x443d32, {
    roughness: 0.75,
    side: T.DoubleSide,
  })
  const trim = material('steel', 0xaba689, {
    metalness: 0.55,
    roughness: 0.48,
    side: T.DoubleSide,
  })
  const groupRoot = group(),
    stitches = [],
    cloth = [],
    hardware = []
  groupRoot.position.set(0, 0, profile.offset)
  groupRoot.scale.set(profile.sx, profile.sy, profile.sx)
  const base = long ? -0.248 : -0.176
  cloth.push(
    gusset([
      [base, 0.087, 0.027, -0.064],
      [base + 0.011, 0.134, 0.074, -0.062],
      [base + 0.024, 0.154, 0.083, -0.056],
      [base + 0.04, 0.155, 0.086, -0.058],
      [-0.079, 0.163, 0.09, -0.052],
      [-0.03, 0.153, 0.088, -0.057],
      [0.041, 0.15, 0.083, -0.055],
      [0.091, 0.154, 0.075, -0.038],
      [0.113, 0.124, 0.053, -0.046],
      [0.12, 0.068, 0.026, -0.042],
    ]),
  )
  cloth.push(
    gusset(
      [
        [0.025, 0.136, 0.04, -0.07],
        [0.029, 0.16, 0.056, -0.077],
        [0.045, 0.161, 0.066, -0.075],
        [0.084, 0.151, 0.068, -0.061],
        [0.12, 0.112, 0.051, -0.047],
        [0.134, 0.102, 0.036, -0.039],
        [0.137, 0.019, 0.005, -0.038],
      ],
      0,
      0.002,
    ),
  )
  stitches.push(
    tape(
      [
        [-0.057, 0.111, -0.037],
        [-0.043, 0.152, -0.046],
        [0, 0.163, -0.043],
        [0.048, 0.154, -0.043],
        [0.06, 0.11, -0.036],
      ],
      0.024,
      V(0, 0, 1),
    ),
  )
  for (let i of [-1, 1]) {
    const x = i * 0.106
    stitches.push(
      tape(
        [
          [x, 0.04, -0.076],
          [x, 0.173, 0.029],
          [x * 0.96, 0.203, 0.081],
          [x, 0.195, 0.15],
          [x, 0.145, 0.22],
          [x, 0.06, 0.273],
          [x, -0.055, 0.293],
          [i * 0.147, -0.12, 0.242],
          [i * 0.197, -0.163, 0.151],
          [i * 0.177, -0.16, 0.017],
          [x, -0.13, -0.057],
        ],
        0.047,
      ),
    )
    stitches.push(
      tape(
        [
          [x, 0.097, -0.133],
          [x, 0.06, -0.15],
          [x, 0.027, -0.144],
          [x, -0.036, -0.142],
          [x, -0.082, -0.14],
        ],
        0.032,
      ),
    )
    hardware.push(
      tape(
        [
          [x, 0.013, -0.151],
          [x, -0.016, -0.152],
        ],
        0.046,
      ),
    )
    const pocket = i * 0.074,
      depth = long ? -0.189 : -0.175
    cloth.push(
      gusset(
        [
          [base + 0.034, 0.032, 0.018, -0.129],
          [base + 0.039, 0.062, 0.032, -0.148],
          [base + 0.05, 0.069, 0.041, -0.145],
          [-0.067, 0.069, 0.041, -0.145],
          [-0.048, 0.061, 0.031, -0.151],
          [-0.041, 0.047, 0.018, -0.143],
        ],
        pocket,
        0.0022,
        17,
      ),
    )
    for (let q of [-1, 1])
      stitches.push(
        tape(
          [
            [pocket + 0.04 * q, -0.048, depth + 0.012],
            [pocket + 0.04 * q, -0.075, depth - 0.003],
            [pocket + 0.04 * q, base + 0.053, depth - 0.003],
            [pocket + 0.04 * q, base + 0.033, depth + 0.033],
          ],
          0.013,
        ),
      )
    for (let j = 0; j < (long ? 3 : 2); j++) {
      const y = -0.071 - j * 0.036
      stitches.push(
        tape(
          [
            [pocket - 0.062, y, -0.178],
            [pocket, y, -0.193],
            [pocket + 0.062, y, -0.18],
          ],
          0.018,
          V(0, 1, 0),
        ),
      )
    }
  }
  const patch = new T.MeshStandardMaterial({
    map: fieldPatch(medic),
    roughness: 0.83,
  })
  const badge = mesh(
    groupRoot,
    new T.PlaneGeometry(0.097, 0.06),
    patch,
    0,
    0.067,
    -0.147,
  )
  badge.rotation.set(0.204, PI, 0)
  for (const [list, m] of [
    [cloth, shell],
    [stitches, web],
    [hardware, trim],
  ]) {
    const geo = mergeGeometries(list)
    mesh(groupRoot, geo, m)
    list.forEach((g) => g.dispose())
  }
  return groupRoot
}
export function equipment(rig, index) {
  const key = rig.kind + (index % 2)
  if (!cache.has(key)) cache.set(key, build(rig.kind, index))
  rig.b.Spine2.add(cache.get(key).clone())
}
