import * as T from 'three'
import {
  mesh,
  V,
  PI,
  material,
  tex,
  group,
  canvasTexture,
  rng,
} from './assets.js'
const geoCache = new Map()
const up = V(0, 1, 0),
  unit = V(1, 1, 1)
// Mill each board with a bevel, a longitudinal UV seam on the back,
// separate end grain, and a repeat distance measured in world space.
function stock(w, h, d) {
  const k = [w, h, d].map((v) => v.toFixed(3)).join()
  if (geoCache.has(k)) return geoCache.get(k)
  let a = w / 2,
    b = h / 2,
    c = d / 2,
    e = Math.min(0.018, a * 0.19, b * 0.19, c * 0.19)
  let path = [
    [-a + e, -b],
    [a - e, -b],
    [a, -b + e],
    [a, b - e],
    [a - e, b],
    [-a + e, b],
    [-a, b - e],
    [-a, -b + e],
  ]
  let p = [],
    uv = [],
    idx = []
  const u = 0.23 * Math.sin(w * 45 + h * 4) + 0.45
  for (let i = 0; i < 8; i++) {
    const [x, y] = path[i],
      [m, n] = path[(i + 1) % 8]
    let j = p.length / 3
    p.push(x, y, -c, m, n, -c, m, n, c, x, y, c)
    let t = Math.hypot(x - m, y - n) / 1.4
    uv.push(u, 0, u + t, 0, u + t, d / 3, u, d / 3)
    idx.push(j, j + 1, j + 2, j + 2, j + 3, j)
  }
  for (let s of [-1, 1]) {
    const j = p.length / 3
    for (let [x, y] of path) {
      p.push(x, y, s * c)
      uv.push(x * 0.33, y * 0.33)
    }
    for (let i = 1; i < 7; i++)
      idx.push(j, s > 0 ? j + i : j + i + 1, s > 0 ? j + i + 1 : j + i)
  }
  let g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  geoCache.set(k, g)
  return g
}
const axis = V(0, 0, 1)
export function beam(p, mat, a, b, w, h = w) {
  const o = mesh(p, stock(w, h, a.distanceTo(b)), mat)
  o.position.lerpVectors(a, b, 0.5)
  o.quaternion.setFromUnitVectors(axis, b.clone().sub(a).normalize())
  return o
}
export function bar(p, m, x, y, z, w, h, d) {
  if (w >= h && w >= d) {
    let o = mesh(p, stock(d, h, w), m, x, y, z)
    o.rotation.y = PI / 2
    return o
  }
  if (h >= d) {
    let o = mesh(p, stock(w, d, h), m, x, y, z)
    o.rotation.x = -PI / 2
    return o
  }
  return mesh(p, stock(w, h, d), m, x, y, z)
}
export function cable(p, m, start, end, drop = 0.35, r = 0.013) {
  let mid = V().lerpVectors(start, end, 0.5)
  mid.y -= drop * 2
  const arc = new T.QuadraticBezierCurve3(start, mid, end)
  const wire = mesh(p, new T.TubeGeometry(arc, 13, r, 4, false), m)
  wire.castShadow = false
  return arc
}
export function cloth(p, m, width, depth, w, h, fn) {
  const sheet = new T.PlaneGeometry(width, depth, w, h)
  const pos = sheet.attributes.position
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i),
      z = pos.getY(i)
    pos.setXYZ(i, ...fn(x, z, (x * 2) / width, (z * 2) / depth))
  }
  sheet.computeVertexNormals()
  return mesh(p, sheet, m)
}
export function galvanized() {
  return {
    wood: material('timber', 0xb1a597),
    beam: material('deck', 0xaba498),
    black: material('steel', 0x454953, { metalness: 0.41, roughness: 0.62 }),
    zinc: material('steel', 0x858b92, { metalness: 0.29, roughness: 0.58 }),
    red: material('steel', 0xc24c24, { metalness: 0.21 }),
    amber: material('steel', 0xfab544, { metalness: 0.11 }),
    concrete: material('cast', 0xa49c86),
    rust: material('iron', 0x96847a, { side: T.DoubleSide, metalness: 0.19 }),
    sheet: material('iron', 0x717e80, {
      side: T.DoubleSide,
      metalness: 0.38,
      roughness: 0.57,
    }),
    tarp: material('hide', 0x658077, { side: T.DoubleSide, roughness: 0.94 }),
    quilt: material('hide', 0xa7a994, { side: T.DoubleSide, roughness: 0.95 }),
    warm: new T.MeshBasicMaterial({ color: 0xffcd74, toneMapped: false }),
    hot: new T.MeshBasicMaterial({ color: 0xff692e, toneMapped: false }),
  }
}
import { t } from './language.js'
const labels = new Map()
const paintLabels = []
function translateLabel(words) {
  if (words.startsWith('SUPPLY'))
    return words.replace('SUPPLY', t.station.toUpperCase())
  if (words.startsWith('BUNK'))
    return words.replace('BUNK', t.tent.toUpperCase())
  if (/^[NESW] +\//.test(words))
    return t.compass['NESW'.indexOf(words[0])] + words.slice(1)
  return words
}
if (typeof document !== 'undefined')
  document.addEventListener('outpost-language', () =>
    paintLabels.forEach((paint) => paint()),
  )
export function stencil(
  p,
  words,
  x,
  y,
  z,
  w,
  h,
  yaw = 0,
  ink = '#f3e8bd',
  base = '#222922',
  size = 104,
) {
  let key = [words, ink, base, size].join()
  if (!labels.has(key)) {
    const paint = (c, W, H) => {
      c.fillStyle = base
      c.fillRect(0, 0, W, H)
      c.lineWidth = 4
      c.strokeStyle = ink
      c.strokeRect(7, 7, W - 14, H - 14)
      c.fillStyle = ink
      c.font = '700 ' + size + 'px Local, sans-serif'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(translateLabel(words), 320, 82, 586)
      const random = rng(74)
      for (let j = 0; j < 4300; j++) {
        c.fillStyle = j % 2 ? '#97846855' : '#100b0769'
        c.fillRect(
          random() * W,
          random() * H,
          random() * 4.4,
          random() ** 12 * 48 + 0.52,
        )
      }
    }
    const map = canvasTexture(640, 160, paint)
    paintLabels.push(() => {
      paint(map.image.getContext('2d'), 640, 160)
      map.needsUpdate = true
    })
    labels.set(
      key,
      new T.MeshStandardMaterial({
        map,
        roughness: 0.81,
        emissiveMap: map,
        emissive: 0x5c5440,
      }),
    )
  }
  let o = mesh(p, new T.PlaneGeometry(w, h), labels.get(key), x, y, z)
  o.castShadow = false
  o.rotation.y = yaw
  return o
}
