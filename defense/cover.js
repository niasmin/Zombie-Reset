import * as T from 'three'
import { model, tex, V } from './assets.js'

// Only collision-bearing batches are indexed. Cards, grasses, smoke and
// small trim never block shots. Broad-phase rejection runs once per batch
// and surviving rays are checked against the original, transformed faces.
export function coverIndex(scene) {
  const surfaces = new Map()
  for (const [kind, keys] of Object.entries({
    timber: ['timber', 'deck', 'bark'],
    metal: ['steel', 'iron'],
    stone: ['cast'],
    canvas: ['hide'],
  }))
    for (const name of keys) surfaces.set(tex(name), kind)
  for (const [kind, keys] of Object.entries({
    stone: ['barrier', 'ruin'],
    metal: ['drum', 'generator', 'stove', 'rack'],
    timber: ['crate', 'cases', 'table', 'log'],
    canvas: ['car'],
  }))
    for (const name of keys) {
      model(name).scene.traverse((o) => {
        if (o.material) surfaces.set(o.material, kind)
      })
    }
  const batches = []
  const query = new T.Raycaster()
  const proxy = new T.Mesh(
    undefined,
    new T.MeshBasicMaterial({ side: T.DoubleSide }),
  )
  const testPoint = V()
  const nmat = new T.Matrix3()
  const hits = []
  for (const o of scene.children) {
    if (!o.isMesh || o.isSkinnedMesh) continue
    const kind = surfaces.get(o.material) || surfaces.get(o.material?.map)
    if (!kind) continue
    o.updateWorldMatrix(true, false)
    const geometry = o.geometry
    if (!geometry.boundingBox) geometry.computeBoundingBox()
    const batch = { kind, geometry, box: new T.Box3(), pieces: [] }
    for (let i = 0; i < (o.isInstancedMesh ? o.count : 1); i++) {
      const matrix = new T.Matrix4()
      if (o.isInstancedMesh) o.getMatrixAt(i, matrix)
      matrix.premultiply(o.matrixWorld)
      const box = geometry.boundingBox.clone().applyMatrix4(matrix)
      batch.box.union(box)
      batch.pieces.push({ matrix, box })
    }
    batches.push(batch)
  }
  function misses(box) {
    return (
      !query.ray.intersectBox(box, testPoint) ||
      (query.ray.origin.distanceToSquared(testPoint) > query.far ** 2 &&
        !box.containsPoint(query.ray.origin))
    )
  }
  return (origin, direction, range) => {
    query.ray.origin.copy(origin)
    query.ray.direction.copy(direction).normalize()
    query.near = 0.018
    query.far = range
    let contact = null
    for (const batch of batches) {
      if (misses(batch.box)) continue
      proxy.geometry = batch.geometry
      for (const piece of batch.pieces) {
        if (misses(piece.box)) continue
        proxy.matrixWorld.copy(piece.matrix)
        hits.length = 0
        proxy.raycast(query, hits)
        for (const hit of hits) {
          if (hit.distance >= query.far) continue
          const normal = hit.face.normal
            .clone()
            .applyNormalMatrix(nmat.getNormalMatrix(piece.matrix))
          if (normal.dot(query.ray.direction) > 0) normal.negate()
          query.far = hit.distance
          contact = { dist: hit.distance, normal, surface: batch.kind }
        }
      }
    }
    return contact
  }
}
