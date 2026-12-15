import * as T from 'three'
import { mergeGeometries } from './merge.js'
export const V = (x, y, z) => new T.Vector3(x, y, z)
export function group(parent, x = 0, y = 0, z = 0) {
  let g = new T.Group()
  g.position.set(x, y, z)
  parent?.add(g)
  return g
}
const geom = new Map(),
  mats = new Map()
const solid = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.83,
  flatShading: true,
  side: T.DoubleSide,
})
const glow = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
function tint(color) {
  if (color.isMaterial) return color
  if (!mats.has(color))
    mats.set(
      color,
      color.startsWith('!')
        ? new T.MeshBasicMaterial({ color: color.slice(1) })
        : new T.MeshStandardMaterial({ color, flatShading: true }),
    )
  return mats.get(color)
}
export function mesh(
  parent,
  shape,
  color,
  x = 0,
  y = 0,
  z = 0,
  w = 1,
  h = 1,
  d = 1,
) {
  let m = new T.Mesh(shape, tint(color))
  m.position.set(x, y, z)
  m.scale.set(w, h, d)
  parent.add(m)
  return m
}
function shape(k, f) {
  if (!geom.has(k)) geom.set(k, f())
  return geom.get(k)
}
export const box = (p, c, x, y, z, w, h, d) =>
  mesh(
    p,
    shape('b', () => new T.BoxGeometry()),
    c,
    x,
    y,
    z,
    w,
    h,
    d,
  )
export const stone = (p, c, x, y, z, w, h, d) =>
  mesh(
    p,
    shape('s', () => new T.IcosahedronGeometry(0.5, 1)),
    c,
    x,
    y,
    z,
    w,
    h,
    d,
  )
export function tube(p, c, a, b, r, r2 = r, n = 7) {
  let v = b.clone().sub(a),
    u = a.clone().lerp(b, 0.5)
  let m = mesh(
    p,
    shape([r, r2, n].join(','), () => new T.CylinderGeometry(r2, r, 1, n)),
    c,
    u.x,
    u.y,
    u.z,
    1,
    v.length(),
    1,
  )
  m.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize())
  return m
}
export function loft(p, c, rows, n = 10) {
  let points = [],
    idx = []
  for (let [y, rx, rz, offset = 0] of rows)
    for (let i = 0; i < n; i++) {
      let u = ((i + 0.5) * Math.PI * 2) / n
      points.push(rx * Math.sin(u), y, offset + rz * Math.cos(u))
    }
  for (let j = 0; j < rows.length - 1; j++)
    for (let i = 0; i < n; i++) {
      let a = j * n + i,
        b = j * n + ((i + 1) % n)
      idx.push(a, b, b + n, a, b + n, a + n)
    }
  for (let j = 1; j < n - 1; j++) {
    let a = (rows.length - 1) * n
    idx.push(0, j + 1, j, a, a + j, a + j + 1)
  }
  let g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return mesh(p, g, c)
}
// Collapse static parts to a single draw per surface type.
export function batch(g, cast = true, map = null) {
  const shaded = map
    ? new T.MeshStandardMaterial({
        map,
        vertexColors: true,
        roughness: 0.88,
        side: T.DoubleSide,
      })
    : solid
  g.updateWorldMatrix(true, true)
  let inverse = g.matrixWorld.clone().invert(),
    groups = new Map(),
    todo = []
  g.traverse((o) => {
    if (!o.isMesh || o.material.map || o.userData.keep) return
    let geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    geo.deleteAttribute('uv')
    geo.applyMatrix4(inverse.clone().multiply(o.matrixWorld))
    let count = geo.attributes.position.count,
      arr = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) o.material.color.toArray(arr, 3 * i)
    geo.setAttribute('color', new T.BufferAttribute(arr, 3))
    let mat = o.material.isMeshBasicMaterial ? glow : shaded
    if (map && mat === shaded) {
      let pa = geo.attributes.position,
        na = geo.attributes.normal,
        uv = new Float32Array(count * 2)
      for (let i = 0; i < count; i++) {
        let x = pa.getX(i),
          y = pa.getY(i),
          z = pa.getZ(i)
        uv[i * 2] = (Math.abs(na.getX(i)) > 0.64 ? z : x) * 0.32
        uv[i * 2 + 1] = (Math.abs(na.getY(i)) > 0.64 ? z : y) * 0.32
        for (let k = 0; k < 3; k++) arr[i * 3 + k] *= 2.25
      }
      geo.setAttribute('uv', new T.BufferAttribute(uv, 2))
    }
    if (!groups.has(mat)) groups.set(mat, [])
    groups.get(mat).push(geo)
    todo.push(o)
  })
  for (let o of todo) o.removeFromParent()
  for (let [mat, list] of groups) {
    let m = mesh(g, mergeGeometries(list), mat)
    m.castShadow = cast && mat === shaded
    m.receiveShadow = mat === shaded
    for (let geo of list) geo.dispose()
  }
}
export function texture(w, h, paint) {
  let canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  paint(canvas.getContext('2d'), w, h)
  let t = new T.CanvasTexture(canvas)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
let blobTexture
export function shadow(p, r = 0.68) {
  blobTexture ??= texture(128, 128, (c) => {
    let g = c.createRadialGradient(64, 64, 1, 64, 64, 64)
    g.addColorStop(0, '#000c')
    g.addColorStop(0.58, '#0006')
    g.addColorStop(1, '#0000')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
  let m = mesh(
    p,
    shape('pl', () => new T.PlaneGeometry()),
    new T.MeshBasicMaterial({
      map: blobTexture,
      transparent: true,
      depthWrite: false,
    }),
    0,
    0.02,
    0,
    r * 2,
    r * 2,
    1,
  )
  m.rotation.x = -Math.PI / 2
  return m
}
export function seeded(n) {
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
}
