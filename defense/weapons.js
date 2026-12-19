import { magazine, wristGear, fragmentation } from './gear.js'
import * as T from 'three'
import { V, group, model, clamp, mix, PI, radial } from './assets.js'
import { skeleton, rot } from './pose.js'
const specs = {
  pistol: {
    tip: [0, 0.03, 0.125],
    sight: 0.06,
    offset: [-0.116, 1.465, 0.49],
    right: [-0.034, -0.026, -0.144],
    left: [0.035, -0.031, -0.139],
    ads: 0.54,
  },
  rifle: {
    tip: [0, 0.06, 0.884],
    sight: 0.113,
    offset: [-0.164, 1.406, 0.399],
    right: [-0.038, -0.017, -0.153],
    left: [0.016, -0.009, 0.213],
    ads: 0.419,
  },
  auto: {
    tip: [0, 0.066, 0.56],
    sight: 0.135,
    offset: [-0.178, 1.403, 0.392],
    right: [-0.039, -0.034, -0.156],
    left: [0.012, 0.001, 0.181],
    ads: 0.395,
  },
}
const smooth = (x) => x * x * (3 - 2 * x),
  ramp = (v, a, b) => smooth(clamp((v - a) / (b - a), 0, 1))
// Give the hand a little time to reach the action, lift the bolt before
// retracting it, and close it before returning to the trigger.
function mechanism(id, reload, cycle) {
  if (id === 'rifle') {
    const motion = reload
      ? ramp(reload, 0.694, 0.823) - ramp(reload, 0.846, 0.986)
      : cycle
    return {
      reach: ramp(motion, 0, 0.37),
      lift: ramp(motion, 0.34, 0.62),
      pull: ramp(motion, 0.54, 0.96),
    }
  }
  return {
    reach: ramp(reload, 0.73, 0.815) - ramp(reload, 0.896, 0.985),
    lift: 0,
    pull: ramp(reload, 0.81, 0.87) - ramp(reload, 0.874, 0.911),
  }
}
export function createWeapon(id) {
  const root = group(),
    src = model(id).scene.clone()
  root.add(src)
  const def = { ...specs[id], left: [...specs[id].left] }
  if (id === 'pistol') {
    src.rotation.y = -PI / 2
    src.position.set(0, -0.027, -0.049)
    const magazine = src.getObjectByName('service_pistol_magazine_loaded')
    magazine.position.x += 0.109
  } else if (id === 'rifle') {
    src.rotation.y = -PI / 2
    src.position.set(0, 0.019, 0.289)
    src.getObjectByName('bolt_action_rifle_7_62_bullet_54mm').visible = false
  } else {
    src.updateMatrixWorld(true)
    for (let k of ['Magazine', 'Charging_Handle', 'Trigger'])
      src.attach(src.getObjectByName(k))
    src.rotation.y = PI
    src.position.set(0, 0.043, 0.024)
  }
  const drum = id === 'auto' ? magazine(src) : null
  const tip = group(root, ...def.tip)
  const parts = []
  src.traverse((o) => {
    if (!o.isMesh) return
    o.frustumCulled = true
    if (/magazine|bolt_[ab]$|slide|Charging_Handle|Trigger/i.test(o.name))
      parts.push({ o, rest: o.position.clone(), q: o.quaternion.clone() })
  })
  function animate(kick, reload, cycle) {
    const travel = ramp(reload, 0.26, 0.44) - ramp(reload, 0.55, 0.73)
    const { pull: lever, lift } = mechanism(id, reload, cycle)
    if (drum) {
      drum.position.set(0, -0.115 - 0.263 * travel, -0.108 + 0.024 * travel)
    }
    for (let { o, rest, q } of parts) {
      o.position.copy(rest)
      o.quaternion.copy(q)
      if (/magazine/i.test(o.name)) {
        o.position.y -= travel * 0.263
        if (id === 'pistol') o.position.x -= travel * 0.041
        else o.position.z += travel * 0.024
      }
      if (o.name.includes('slide')) o.position.x -= 0.039 * kick + 0.034 * lever
      if (o.name.includes('Charging')) o.position.z += 0.082 * lever
      if (o.name.match(/bolt_[ab]$/)) {
        o.position.x -= 0.092 * lever
        if (o.name.endsWith('bolt_a')) o.rotateX(-0.97 * lift)
      }
      if (o.name.includes('Trigger')) o.rotation.x += kick * 0.19
    }
  }
  return { id, root, def, tip, animate }
}
const handRot = (id, side) => {
  if (side === 'Right') return rot(0.004, 0.061, -0.01)
  return id === 'pistol' ? rot(0.05, -0.15, 0.05) : rot(-0.13, -0.16, -1.26)
}
export function aimHands(
  rig,
  gun,
  cycle = 0,
  reload = 0,
  first = false,
  throwing = 0,
) {
  const Q = gun.root.quaternion
  const { def, id } = gun
  const action = mechanism(id, reload, cycle)
  const reachOut = ramp(throwing, 0.36, 0.58)
  const gesture = ramp(throwing, 0.1, 0.34) - ramp(throwing, 0.64, 0.94)
  for (let side of ['Right', 'Left']) {
    let left = side === 'Left'
    let goal = V(...(left ? def.left : def.right))
    let grip = handRot(id, side)
    if (left && reload) {
      const reach = ramp(reload, 0.069, 0.256) - ramp(reload, 0.733, 0.905)
      const pull = ramp(reload, 0.26, 0.44) - ramp(reload, 0.55, 0.73)
      const mag =
        id === 'pistol' ? V(0.038, -0.088, -0.155) : V(0.079, -0.119, 0.013)
      if (id === 'rifle') mag.set(0.039, -0.031, -0.025)
      goal.lerp(mag, reach)
      goal.y -= pull * 0.263
      goal.x += pull * 0.012
      goal.z -= pull * (id === 'pistol' ? 0.041 : 0.024)
      grip.slerp(rot(-0.035, -0.094, -0.05), reach)
      if (id === 'auto') {
        goal.lerp(V(0.066, 0.073, -0.182 - 0.082 * action.pull), action.reach)
        grip.slerp(rot(-0.13, -0.24, 0.14), action.reach)
      } else if (id === 'pistol') {
        goal.lerp(V(0.041, 0.034, -0.117 - 0.034 * action.pull), action.reach)
        grip.slerp(rot(0.05, -0.08, 0.22), action.reach)
      }
    }
    const bolting = !left && id === 'rifle' && action.reach > 0
    if (bolting) {
      // The handle centre is measured in the moving bolt's local frame.
      const knob = V(0.0126, -0.0264, 0.0364).applyAxisAngle(
        V(1, 0, 0),
        -0.97 * action.lift,
      )
      const handle = V(
        -knob.z,
        0.0697 + knob.y,
        0.0519 + knob.x - 0.092 * action.pull,
      )
      goal.lerp(handle.add(V(-0.035, -0.006, -0.106)), action.reach)
      grip.slerp(rot(0.002, 0.027, -0.045 - action.lift * 0.11), action.reach)
    }
    goal.applyQuaternion(Q).add(gun.root.position)
    grip.premultiply(Q)
    if (left && gesture > 0) {
      const arc = Math.sin(reachOut * PI)
      const hand = V(
        0.153 - 0.122 * reachOut,
        1.435 + 0.057 * reachOut + 0.039 * arc,
        0.26 + 0.37 * reachOut,
      )
      hand.y -= 0.31 * ramp(throwing, 0.58, 0.822)
      goal.lerp(hand, gesture)
      grip.slerp(
        rot(
          -0.11 + 0.37 * reachOut,
          -0.063 - 0.26 * reachOut,
          -0.15 - 0.64 * reachOut,
        ),
        gesture,
      )
    }
    if (first) {
      const n = side + 'Hand',
        m = side + 'ForeArm',
        a = side + 'Arm'
      // The view camera is mounted slightly ahead of the torso. Anchor
      // forearms offscreen while preserving both wrist contacts on the prop.
      const elbow = goal.clone().add(
        V(left ? 0.159 : -0.14, -0.19, -0.22)
          .normalize()
          .multiplyScalar(rig.b[n].position.length()),
      )
      rig.b[m].position.copy(elbow).sub(rig.pos[a])
      rig.joint(
        m,
        new T.Quaternion().setFromUnitVectors(
          rig.b[n].position.clone().normalize(),
          goal.clone().sub(elbow).normalize(),
        ),
      )
      rig.joint(n, grip.clone().multiply(rig.frame[side]))
    } else {
      rig.arm(side, goal, grip, V(left ? 0.31 : -0.55, -1, -0.15))
    }
    const release = ramp(throwing, 0.495, 0.585) - ramp(throwing, 0.71, 0.924)
    let curl = left ? 0.97 - 0.29 * gesture - 0.63 * release : 0.97
    if (bolting) curl -= 0.2 * action.reach
    rig.fingersAt(side, grip, curl, !left && !bolting)
  }
}
export function viewHands() {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(49, 1, 0.025, 4)
  cam.position.set(0, 1.578, 0)
  cam.rotation.y = PI
  cam.updateMatrixWorld()
  const rig = skeleton('ranger', 0, true)
  scene.add(rig.root)
  const updateCuffs = wristGear(scene),
    frag = fragmentation(scene)
  rig.body(rig.rest.Hips, 0, 0)
  for (let side of ['Right', 'Left']) rig.joint(side + 'Arm', rot())
  const guns = Object.fromEntries(
    Object.keys(specs).map((id) => {
      const gun = createWeapon(id)
      scene.add(gun.root)
      return [id, gun]
    }),
  )
  const sun = new T.DirectionalLight(0xffdab0, 3.48)
  const rim = new T.DirectionalLight(0xc1deff, 1.21)
  sun.position.set(-1.35, 0.6, 1.25)
  rim.position.set(1.5, 1, -0.45)
  const heat = new T.PointLight(0xff9d42, 0, 1.7, 1.66)
  scene.add(new T.HemisphereLight(0xfff5e5, 0xa19895, 1.28), sun, rim, heat)
  function pose(id, state) {
    const {
      time = 0,
      ads = 0,
      kick = 0,
      reload = 0,
      cycle = 0,
      swap = 0,
      run = 0,
      bob = 0,
      swayX = 0,
      swayY = 0,
      throwing = 0,
      sprint = 0,
    } = state
    const grenade = Math.sin(throwing * PI)
    for (let g of Object.values(guns)) g.root.visible = g.id === id
    const gun = guns[id],
      { def } = gun
    let free = 1 - ads
    const down = Math.sin(PI * reload) ** 0.64
    const shift = swap + grenade * 0.85 + sprint * 0.34
    let x = def.offset[0] - (id === 'pistol' ? 0 : 0.006)
    let target = V(x, def.offset[1], def.offset[2])
    target.lerp(V(0, cam.position.y - def.sight, def.ads), ads)
    target.x +=
      (Math.sin(time * 1.3) * 0.003 + Math.sin(bob) * 0.019 * run + swayX) *
        free +
      down * 0.102 +
      cycle * 0.042
    target.y +=
      (Math.sin(time * 1.83) * 0.004 +
        Math.cos(bob * 2) * 0.013 * run +
        swayY) *
        free +
      kick * 0.013 -
      0.32 * shift +
      0.073 * down
    target.z -= kick * 0.052 + run * 0.015 - down * 0.045 - cycle * 0.037
    gun.root.position.copy(target)
    gun.root.quaternion.copy(
      rot(
        0.03 * free - kick * 0.089 - 0.123 * down + 0.66 * shift,
        -x * 0.36 * free + 0.4 * down + 0.62 * sprint,
        -0.082 * free + down * 1.098 - 0.34 * shift,
      ),
    )
    gun.animate(kick, reload, cycle)
    aimHands(rig, gun, cycle, reload, true, throwing)
    frag.visible = throwing > 0.147 && throwing < 0.54
    if (frag.visible) {
      frag.position.copy(rig.pos.LeftHand).add(V(-0.035, 0.014, 0.088))
      frag.rotation.z = 0.36 * grenade
    }
    updateCuffs(rig)
    heat.position.copy(gun.tip.getWorldPosition(V()))
    heat.intensity = kick * 1.21
    return gun
  }
  return { scene, cam, rig, guns, pose, sun, heat }
}
