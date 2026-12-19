import * as T from 'three'
import { V, clamp, PI, person, tex } from './assets.js'
const q = () => new T.Quaternion(),
  z = V(0, 0, 1),
  up = V(0, 1, 0)
export const rot = (x = 0, y = 0, z = 0) =>
  q().setFromEuler(new T.Euler(x, y, z, 'YXZ'))
export function basis(forward, vertical) {
  const f = forward.clone().normalize(),
    r = V().crossVectors(vertical, f).normalize()
  return q().setFromRotationMatrix(
    new T.Matrix4().makeBasis(r, V().crossVectors(f, r), f),
  )
}
const direction = (a, b) => b.clone().sub(a).normalize()
function maskedArms(o) {
  const { skinIndex, skinWeight } = o.geometry.attributes
  const visible = new Uint8Array(skinIndex.count)
  for (let i = 0; i < visible.length; i++) {
    let arm = 0
    for (let j = 0; j < 4; j++) {
      const bone = o.skeleton.bones[skinIndex.getComponent(i, j)]
      if (/Arm|Hand/.test(bone.name)) arm += skinWeight.getComponent(i, j)
    }
    visible[i] = arm > 0.77
  }
  let index = o.geometry.index.array,
    filtered = []
  for (let i = 0; i < index.length; i += 3) {
    if (visible[index[i]] && visible[index[i + 1]] && visible[index[i + 2]])
      filtered.push(index[i], index[i + 1], index[i + 2])
  }
  if (!filtered.length) {
    o.visible = false
    return
  }
  const copy = o.geometry.clone()
  copy.setIndex(filtered)
  o.geometry = copy
}
const sides = ['Left', 'Right']
export const signOf = (side) => (side === 'Left' ? 1 : -1)
const fingers = ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb']
const vectorQuaternion = (a, b) =>
  q().setFromUnitVectors(a.clone().normalize(), b.clone().normalize())
export function skeleton(kind, index = 0, first = false) {
  const root = person(kind)
  root.updateMatrixWorld(true)
  const b = {},
    pos = {},
    att = {},
    rest = {},
    dir = {},
    par = {},
    order = [],
    meshes = []
  root.traverse((o) => {
    if (o.isSkinnedMesh) {
      o.frustumCulled = false
      o.material = o.material.clone()
      const m = o.material
      if (first) maskedArms(o)
      if (m.name === 'skin') {
        m.color.set(0xdfbba2)
        m.roughness = 0.66
        if (first) {
          m.color.set(0x586777)
          m.map = tex('hide').clone()
          m.map.repeat.set(6, 6)
          m.map.needsUpdate = true
          m.normalMap = tex('hide-n').clone()
          m.normalMap.repeat.set(6, 6)
          m.normalMap.needsUpdate = true
          m.normalScale.set(0.56, 0.56)
          m.roughness = 0.63
        }
      } else if (m.name.includes('suit')) {
        const uniform = [
          0xc9b39b, 0x93a5a1, 0xc68457, 0x9e926c, 0x8193a1, 0xb9a782,
        ][index % 6]
        m.color.set(first ? 0x948d76 : uniform)
      }
      meshes.push(o)
    }
    if (o.isBone) {
      const n = o.name
      b[n] = o
      rest[n] = o.getWorldPosition(V())
      dir[n] = o.position.clone()
      pos[n] = V()
      att[n] = q()
      par[n] = o.parent.isBone ? o.parent.name : ''
      order.push(n)
    }
  })
  const handFrame = {}
  for (let s of sides) {
    const n = s + 'Hand'
    const forward = rest[n + 'Middle1'].clone().sub(rest[n])
    const vertical = rest[n + 'Index1'].clone().sub(rest[n + 'Pinky1'])
    handFrame[s] = basis(forward, vertical).invert()
  }
  function joint(n, Q) {
    const parent = par[n]
    if (parent) {
      pos[n].copy(b[n].position).applyQuaternion(att[parent]).add(pos[parent])
      if (Q) {
        att[n].copy(Q)
        b[n].quaternion.copy(att[parent]).invert().multiply(Q)
      } else {
        att[n].copy(att[parent]).multiply(b[n].quaternion)
      }
    } else {
      pos[n].copy(b[n].position)
      att[n].copy(Q || b[n].quaternion)
      b[n].quaternion.copy(att[n])
    }
  }
  function limb(n, mid, last, target, pole, orientation) {
    const upper = dir[mid].length(),
      lower = dir[last].length()
    joint(n)
    const a = pos[n],
      f = direction(a, target),
      d = clamp(
        a.distanceTo(target),
        Math.abs(upper - lower) + 0.002,
        upper + lower - 0.001,
      )
    const bend = pole.clone().addScaledVector(f, -pole.dot(f)).normalize()
    const t = (upper * upper - lower * lower + d * d) / (2 * d)
    const elbow = f
      .clone()
      .multiplyScalar(t)
      .addScaledVector(bend, Math.sqrt(Math.max(0, upper * upper - t * t)))
    joint(n, vectorQuaternion(dir[mid], elbow))
    joint(mid, vectorQuaternion(dir[last], f.multiplyScalar(d).sub(elbow)))
    joint(last, orientation)
  }
  function leg(s, target, foot = rot(), pole = z) {
    limb(s + 'UpLeg', s + 'Leg', s + 'Foot', target, pole, foot)
    joint(s + 'ToeBase', foot)
  }
  function arm(s, target, orient, pole = V(signOf(s) * 0.5, -1, -0.45)) {
    limb(
      s + 'Arm',
      s + 'ForeArm',
      s + 'Hand',
      target,
      pole,
      orient.clone().multiply(handFrame[s]),
    )
  }
  function fingersAt(s, Q, curl = 0.27, trigger = false) {
    const n = s + 'Hand',
      sign = signOf(s)
    for (let [j, name] of fingers.entries()) {
      const base = n + name
      if (name === 'Thumb') {
        joint(
          base + '1',
          vectorQuaternion(
            dir[base + '2'],
            V(-sign * 0.78, 0.29, 0.55).applyQuaternion(Q),
          ),
        )
        joint(
          base + '2',
          vectorQuaternion(
            dir[base + '3'],
            V(-sign * 0.02, 0.12, 0.99).applyQuaternion(Q),
          ),
        )
        joint(base + '3', att[base + '2'])
      } else {
        const k = j === 0 && trigger ? 0.34 : curl
        let a =
            -sign *
            ((trigger && j === 0 ? 0.08 : 0.24) + k * (0.61 + 0.043 * j)),
          c = -sign * (0.53 + k * 1.96)
        joint(
          base + '1',
          vectorQuaternion(
            dir[base + '2'],
            V(Math.sin(a), -0.09, Math.cos(a)).applyQuaternion(Q),
          ),
        )
        joint(
          base + '2',
          vectorQuaternion(
            dir[base + '3'],
            V(Math.sin(c), -0.09, Math.cos(c)).applyQuaternion(Q),
          ),
        )
        joint(
          base + '3',
          rot(0, -sign * (trigger && j === 0 ? 1.67 : k * 0.53), 0).multiply(
            att[base + '2'],
          ),
        )
      }
    }
  }
  function body(
    hips,
    bend = 0,
    twist = 0,
    tilt = 0,
    headYaw = 0,
    nod = 0,
    lower = rot(),
  ) {
    b.Hips.position.copy(hips)
    joint('Hips', lower)
    for (let [i, n] of ['Spine', 'Spine1', 'Spine2'].entries()) {
      const k = (i + 1) / 3
      joint(n, rot(bend * k, twist * k, tilt * k))
    }
    for (const s of sides) joint(s + 'Shoulder', att.Spine2)
    joint('Neck', rot(bend * 0.5, twist * 0.43 + headYaw * 0.57, tilt * 0.46))
    joint('Head', rot(nod, headYaw, -tilt * 0.3))
  }
  return {
    kind,
    root,
    b,
    pos,
    att,
    rest,
    arm,
    leg,
    fingersAt,
    body,
    meshes,
    order,
    joint,
    frame: handFrame,
  }
}
