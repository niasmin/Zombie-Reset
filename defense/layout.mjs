// Metres. Side 0 is north. Local +z points back into the outpost.
export const EDGE = 17,
  WALK = 13.7,
  DECK = 2.85,
  SHOULDER = 1.63
export const stations = [
  { x: -7, z: -9.85, face: 0 },
  { x: 7, z: 9.85, face: Math.PI },
]
export function sector(i, x, z) {
  const dx = [x, -z, -x, z],
    dz = [z, x, -z, -x]
  return { x: dx[i], z: dz[i] }
}
export const positions = []
for (let side = 0; side < 4; side++) {
  for (let u of [-10.65, 7.1]) {
    positions.push({ ...sector(side, u, -15.78), side, u })
  }
}
export const solids = [
  ...stations.map((s) => ({ ...s, w: 4.7, d: 1.75 })),
  { x: -10.9, z: -9.6, w: 1.6, d: 3.3 },
  { x: 10.9, z: 9.6, w: 1.6, d: 3.3 },

  { x: -5.3, z: -2.8, w: 2.2, d: 3.05 },
  { x: 4.45, z: 3.04, w: 1.5, d: 1.5 },
  { x: 10.3, z: 4.7, w: 2.35, d: 1.1 },
  { x: -10.3, z: -4.7, w: 2.35, d: 1.1 },
]
// The tent walls, cots, storage trunks and canvas flaps stay solid, but
// the aisle is walkable on both sides of the ridge pole.
for (const sign of [-1, 1]) {
  const box = (x, z, w, d) =>
    solids.push({ x: (7.65 + x) * sign, z: (-7.8 + z) * sign, w, d })
  box(0, -2.07, 5.54, 0.15)
  box(0, 2.07, 0.1, 0.1)
  for (const side of [-1, 1]) {
    box(side * 2.76, 0, 0.12, 4.22)
    box(side * 1.36, -0.28, 1.03, 2.14)
    box(side * 1.33, 1.43, 0.96, 0.63)
    box(side * 2.36, 2.1, 1.09, 0.18)
  }
}
for (let j of [1, 2, 3, 4, 6]) {
  const a = (j * Math.PI) / 3 + 0.28
  solids.push({
    x: 4.45 + Math.sin(a) * 1.59,
    z: 3.04 + Math.cos(a) * 1.59,
    w: 0.48,
    d: 0.47,
  })
}
export function walkHeight(x, z) {
  const d = Math.max(Math.abs(x), Math.abs(z))
  if (d >= WALK) return DECK
  if (
    x * z < 0 &&
    Math.abs(Math.abs(x) - 7.65) < 2.87 &&
    Math.abs(Math.abs(z) - 7.8) < 2.15
  )
    return 0.116
  if (Math.min(Math.abs(x), Math.abs(z)) <= 1.26 && d > 6.7)
    return ((d - 6.7) * DECK) / 7
  return 0
}
export function traversable(x, z, y) {
  const a = Math.abs(x),
    b = Math.abs(z),
    d = Math.max(a, b)
  if (d > 16.55) return false
  if (Math.abs(walkHeight(x, z) - y) > 0.29) return false
  if (d >= WALK) {
    if (
      Math.min(a, b) < WALK + 0.19 &&
      d < WALK + 0.25 &&
      Math.min(a, b) > 1.06
    )
      return false
    // Corner posts have a small collision radius.
    if (Math.min(a, b) > 16.43) return false
    return true
  }
  if (d > 6.55 && d < WALK && Math.abs(Math.min(a, b) - 1.22) < 0.19)
    return false
  for (let s of solids)
    if (
      Math.abs(x - s.x) < s.w * 0.5 + 0.27 &&
      Math.abs(z - s.z) < s.d * 0.5 + 0.27
    )
      return false
  return true
}
