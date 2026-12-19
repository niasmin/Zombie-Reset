import { resource } from './urls.js'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export const clamp = T.MathUtils.clamp,
  mix = T.MathUtils.lerp,
  PI = Math.PI
export function rng(seed) {
  return () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
export function group(parent, x = 0, y = 0, z = 0, angle = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  g.rotation.y = angle
  parent?.add(g)
  return g
}
export function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geometry, material)
  m.position.set(x, y, z)
  m.castShadow = m.receiveShadow = true
  parent.add(m)
  return m
}
const file = (name) => resource('assets/' + name)
const library = new Map(),
  surfaces = new Map()
const files = {
  headgear: 'headgear',
  ranger: 'ranger',
  scout: 'scout',
  medic: 'medic',
  infected: 'infected',
  rifle: 'bolt_action_rifle_7_62',
  pistol: 'service_pistol',
  auto: 'M4A1',
  cases: 'wooden_military_crate',
  table: 'wooden_picnic_table',
  rack: 'worn_metal_rack',
  sack: 'cement_bag',
  drum: 'Barrel_01',
  generator: 'portable_generator',
  can: 'metal_jerrycan_green',
  tools: 'metal_toolbox',
  stove: 'barrel_stove',
  lamp: 'industrial_wall_lamp',
  bed: 'old_bed_frame',
  radio: 'vintage_radio_transceiver',
  spot: 'portable_searchlight',
  stool: 'folding_wooden_stool',
  log: 'dead_tree_trunk_02',
  fence: 'modular_chainlink_fence',
  grass: 'grass_medium_01',
  brush: 'wild_rooibos_bush',
  weed: 'grass_bermuda_01',
  towerA: 'building-01',
  towerB: 'building-05',
  towerC: 'building-07',
  ruin: 'wreckage-3-types',
  car: 'covered_car',
  barrier: 'concrete_road_barrier_02',
  crate: 'wooden_crate_01',
  tyre: 'old_tyre',
  waste: 'trashbag',
}
const materials = [
  'dirt',
  'leaf',
  'moss',
  'track',
  'iron',
  'timber',
  'deck',
  'steel',
  'cast',
  'hide',
]
// Alternate triangle lists preserve the original UVs, weights and normals.
// They are only fetched for the Performance preset.
export async function load(report, lite = false) {
  let simplified = null
  if (lite) {
    const r = await fetch(file('detail.bin'))
    if (r.ok) {
      const bytes = await r.arrayBuffer()
      const length = new DataView(bytes).getUint32(0, true)
      const index = JSON.parse(
        new TextDecoder().decode(new Uint8Array(bytes, 4, length)),
      )
      simplified = (name, obj, model) => {
        const id = model.parser.associations.get(obj)
        const match = index[name + '.glb:' + id?.meshes + ':' + id?.primitives]
        if (!match) return
        const view = new Uint16Array(
          bytes,
          4 + length + (length % 2) + 2 * match[0],
          match[1],
        )
        obj.geometry.setIndex(new T.BufferAttribute(view, 1))
      }
    }
  }
  const loader = new GLTFLoader(),
    tex = new T.TextureLoader()
  const queue = []
  for (const [id, name] of Object.entries(files))
    queue.push(async () => {
      let model = await loader.loadAsync(file(name + '.glb'))
      model.scene.traverse((o) => {
        if (!o.isMesh) return
        simplified?.(name, o, model)
        o.frustumCulled = !o.isSkinnedMesh
        o.castShadow = o.receiveShadow = true
        const m = o.material
        if (m.map) m.map.anisotropy = lite ? 1 : 4
        if (m.transparent && ['grass', 'brush', 'fence', 'weed'].includes(id)) {
          m.transparent = false
          m.depthWrite = true
          m.alphaTest = 0.38
          m.side = T.DoubleSide
        }
      })
      library.set(id, model)
    })
  for (let id of [
    ...materials,
    ...materials.map((k) => k + '-n'),
    'sky',
    'fir0',
    'fir1',
    'fir2',
    'bark',
    'sprig',
  ]) {
    queue.push(async () => {
      let a = await tex.loadAsync(file(id + (id === 'sky' ? '.jpg' : '.webp')))
      if (!id.endsWith('-n')) a.colorSpace = T.SRGBColorSpace
      a.anisotropy = lite ? 1 : 4
      a.wrapS = a.wrapT = T.RepeatWrapping
      surfaces.set(id, a)
    })
  }
  let next = 0,
    done = 0
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      while (next < queue.length) {
        let job = queue[next++]
        await job()
        report?.(++done / queue.length)
      }
    }),
  )
}
export const tex = (k) => surfaces.get(k)
export const model = (k) => library.get(k)
export const person = (k) => clone(model(k).scene)
export function material(type, color = 0xffffff, extra = {}) {
  return new T.MeshStandardMaterial({
    map: tex(type),
    normalMap: tex(type + '-n') || null,
    color,
    roughness: 0.83,
    ...extra,
  })
}
export function canvasTexture(w, h, fn) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  fn(c.getContext('2d'), w, h)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
export function radial(stops) {
  return canvasTexture(128, 128, (c) => {
    let grad = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    stops.forEach(([s, v]) => grad.addColorStop(s, v))
    c.fillStyle = grad
    c.fillRect(0, 0, 128, 128)
  })
}
// Collect identical fixed props even across different parent transforms.
// A sector stays small enough to cull when the camera looks the other way.
export class Scenery {
  constructor(scene) {
    this.scene = scene
    this.mount = group(scene)
    this.variants = new Map()
  }
  source(key, part = '') {
    let id = key + ':' + part
    if (this.variants.has(id)) return this.variants.get(id)
    let src = model(key).scene
    if (typeof part === 'number') {
      let a = []
      src.traverse((o) => {
        if (o.isMesh) a.push(o)
      })
      src = a[part % a.length]
    } else if (part) src = src.getObjectByName(part) || src
    const original = src.clone()
    const pivot = group(null)
    pivot.add(original)
    let b = new T.Box3().setFromObject(pivot, true)
    const size = b.getSize(V())
    original.position.sub(b.getCenter(V())).y += size.y * 0.5
    pivot.userData.size = size.toArray()
    this.variants.set(id, pivot)
    return pivot
  }
  prop(parent, key, x, y, z, angle = 0, scale = 1, part = '') {
    let pivot = this.source(key, part).clone()
    pivot.position.set(x, y, z)
    pivot.rotation.y = angle
    if (Array.isArray(scale)) {
      let dim = pivot.userData.size
      pivot.scale.set(...scale.map((v, i) => v / Math.max(0.001, dim[i])))
    } else pivot.scale.setScalar(scale)
    parent.add(pivot)
    return pivot
  }
  finish() {
    this.mount.updateMatrixWorld(true)
    const pools = new Map(),
      unique = new Map()
    this.mount.traverse((o) => {
      if (!o.isMesh) return
      const p = o.matrixWorld.elements
      const sector =
        Math.floor((p[12] + 8) / 16) + ',' + Math.floor((p[14] + 8) / 16)
      const k = o.material.uuid + sector + (o.castShadow ? 's' : '')
      let key = k + o.geometry.uuid
      if (!pools.has(key)) pools.set(key, { k, objects: [] })
      pools.get(key).objects.push(o)
    })
    for (const { k, objects } of pools.values()) {
      const first = objects[0]
      if (objects.length > 1) {
        const m = new T.InstancedMesh(
          first.geometry,
          first.material,
          objects.length,
        )
        objects.forEach((o, i) => m.setMatrixAt(i, o.matrixWorld))
        m.castShadow = first.castShadow
        m.receiveShadow = first.receiveShadow
        this.scene.add(m)
      } else {
        const layout =
          k +
          Object.keys(first.geometry.attributes).join() +
          !!first.geometry.index
        if (!unique.has(layout)) unique.set(layout, [])
        unique.get(layout).push(first)
      }
    }
    for (const objs of unique.values()) {
      let m = objs[0]
      const g =
        objs.length === 1
          ? m.geometry
          : mergeGeometries(
              objs.map((o) => o.geometry.clone().applyMatrix4(o.matrixWorld)),
            )
      if (!g) throw Error('Incompatible scenery geometry')
      const obj = new T.Mesh(g, m.material)
      if (objs.length === 1) {
        obj.matrixAutoUpdate = false
        obj.matrix.copy(m.matrixWorld)
      }
      obj.castShadow = m.castShadow
      obj.receiveShadow = m.receiveShadow
      this.scene.add(obj)
    }
    this.scene.remove(this.mount)
    this.mount.clear()
    this.variants.clear()
  }
}
