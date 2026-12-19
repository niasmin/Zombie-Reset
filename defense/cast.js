import { footwork, bodyScale, stepTarget, stride } from './gait.mjs'
import { equipment } from './webbing.js'
import * as T from 'three'
import {
  model,
  person,
  V,
  group,
  mesh,
  PI,
  radial,
  clamp,
  mix,
  material,
} from './assets.js'
import { skeleton, rot, signOf } from './pose.js'
import { createWeapon, aimHands } from './weapons.js'
const ease = (x) => x * x * (3 - 2 * x)
let footprint
function shadow(scene, w, d) {
  footprint ??= radial([
    [0, '#010407cd'],
    [0.45, '#02050973'],
    [1, '#00000000'],
  ])
  const o = mesh(
    scene,
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({
      map: footprint,
      transparent: true,
      depthWrite: false,
      opacity: 0.84,
    }),
  )
  o.rotation.order = 'YXZ'
  o.rotation.x = -PI / 2
  o.castShadow = o.receiveShadow = false
  return o
}
const left = 'Left',
  right = 'Right'
export function human(scene, kind, index, weapon = '') {
  const rig = skeleton(kind, index)
  const mount = group(scene),
    shadowBlob = shadow(scene, 0.89, 1.14)
  mount.add(rig.root)
  const gun = weapon ? createWeapon(weapon) : null
  if (gun) {
    mount.add(gun.root)
    // Shorter reach calls for a support grip closer to the receiver.
    if (kind === 'medic' && weapon === 'rifle') gun.def.left[2] = 0.074
    if (weapon === 'auto') gun.def.left[2] = 0.159
    if (kind === 'scout' && weapon === 'rifle') gun.def.left[2] = 0.203
    equipment(rig, index)
    const hat = model('headgear')
      .scene.getObjectByName(
        ['helmet_kz45', 'patrol_cap', 'knitted_hat_01', 'patrol_cap'][
          index % 4
        ],
      )
      .clone()
    rig.b.Head.add(hat)
    hat.scale.setScalar(
      (index % 4 === 0 ? 1.015 : 1.09) * (kind === 'medic' ? 0.932 : 1),
    )
    hat.material = hat.material.clone()
    hat.material.color.set([0xc3bbab, 0x929277, 0xc99366, 0x849495][index % 4])
    for (const m of rig.meshes)
      if (/short04|afro/.test(m.material.name)) m.visible = false
  }
  const base = rig.rest.Hips.clone()
  const scale = bodyScale(kind, index),
    plant = footwork()
  mount.scale.setScalar(scale)
  const radius = rig.rest.LeftFoot.y
  function pose(t, actor) {
    const {
      x = 0,
      y = 0,
      z = 0,
      yaw = 0,
      move = 0,
      distance = 0,
      ready = 0,
      pitch = 0,
      kick = 0,
      check = 0,
      reload = 0,
      cycle = 0,
      seat = 0,
      talk = 0,
      listen = 0,
      glance = 0,
      sleep = false,
    } = actor
    mount.position.set(x, y, z)
    mount.rotation.y = yaw
    shadowBlob.position.set(x, y + 0.018, z)
    shadowBlob.rotation.y = yaw
    const beat = t * 2.1 + index * 1.34,
      breath = Math.sin(beat)
    const feet = plant(t, yaw, move > 0 || seat || sleep)
    const hipsTurn = (feet[0].turn + feet[1].turn) * 0.36
    const phase = distance / (stride * scale) + 0.5 * (index % 2)
    const wave = Math.sin(phase * PI * 2),
      strideCos = Math.cos(phase * PI * 2)
    const sway = wave * 0.032 * move + 0.005 * Math.sin(beat * 0.46)
    const hips = base.clone()
    hips.y +=
      0.0027 * breath - move * (0.059 + 0.019 * Math.cos(4 * PI * phase))
    hips.x += sway + 0.29 * (feet[1].lift - feet[0].lift)
    hips.y -= 0.027 * Math.min(1, Math.abs(hipsTurn) * 2.2)
    hips.y = mix(hips.y, 0.545 / scale, seat)
    let lean =
      0.045 +
      0.105 * move +
      (0.105 + 0.159 * pitch) * ready +
      seat * 0.178 +
      0.009 * breath
    let twist = weapon
      ? -0.39 - 0.09 * ready
      : 0.156 * strideCos * move + 0.046 * Math.sin(beat * 0.55)
    let look =
      (1 - ready) *
      (0.24 * Math.sin(beat * 0.47) + 0.14 * Math.cos(beat * 0.77))
    let nod =
      (1 - ready) * (0.06 + 0.056 * breath + 0.41 * check) +
      pitch * 0.67 * ready +
      0.11 * seat
    if (seat) {
      const attention = talk + listen
      const accent = Math.sin(beat * 1.91 + 0.61 * Math.sin(beat * 2.2))
      look = mix(look, glance + 0.043 * Math.sin(beat), attention * 0.89)
      nod += talk * 0.043 * accent + listen * 0.065 * Math.sin(beat * 2.11)
      twist += glance * attention * 0.37 + talk * 0.058 * breath
      lean += listen * 0.061 + talk * 0.037 * accent
    }
    if (sleep) {
      hips.set(0, 0.88 / scale + 0.004 * breath, 0)
      lean = -1.712
      twist = 0
      nod = -1.55
      look = 0.15
    }
    rig.body(
      hips,
      lean,
      twist,
      -sway * 0.88,
      look,
      nod,
      rot(sleep ? -PI / 2 : 0, hipsTurn - 0.084 * strideCos * move, 0),
    )
    for (let s of [left, right]) {
      const k = signOf(s)
      let [step, lift, toe] = stepTarget((phase + (k > 0 ? 0 : 0.5)) % 1)
      let forward = mix(k * (weapon ? 0.123 : 0.055), step, move)
      let ankle = V(k * (weapon ? 0.177 : 0.116), radius + lift * move, forward)
      const support = feet[k > 0 ? 0 : 1]
      ankle.applyAxisAngle(V(0, 1, 0), support.turn)
      ankle.y += support.lift
      let foot = rot(toe * move, k * 0.108 * (1 - move) + support.turn, 0)
      if (seat) ankle.lerp(V(0.146 * k, radius, 0.475 + k * 0.036), seat)
      if (sleep) {
        ankle.set(k * 0.12, 0.898 / scale, base.y - radius - 0.015)
        foot = rot(-1.49, k * 0.15, k * 0.19)
      }
      rig.leg(s, ankle, foot, sleep ? V(0, 1, 0) : V(k * 0.19, 0, 1))
    }
    if (gun) {
      rig.joint('RightArm')
      const pistol = weapon === 'pistol'
      const down = (1 - ready) * (0.54 + 0.096 * move) + 0.022 * breath
      const angle = down + pitch * ready - kick * 0.083
      const Q = rot(
        angle,
        0.08 * (1 - ready) - 0.27 * check,
        -0.068 - 0.44 * check,
      )
      // Rotate around the shoulder pocket, so the butt stays with the torso.
      const rear = V(
        (kind === 'medic' ? -0.096 : -0.123) + ready * 0.041,
        rig.pos.RightArm.y + 0.014,
        0.072,
      )
      const reach = V(
        0,
        -0.068,
        pistol ? 0.443 : 0.316 - 0.023 * (1 - ready),
      ).applyQuaternion(Q)
      gun.root.position.copy(rear).add(reach)
      gun.root.position.y += (pistol ? 0.197 : 0.167) * ready + 0.059 * check
      gun.root.position.z -= kick * 0.033 + check * 0.049
      gun.root.quaternion.copy(Q)
      gun.animate(kick, reload, cycle)
      aimHands(rig, gun, cycle, reload)
    } else {
      for (let s of [left, right]) {
        const k = signOf(s)
        rig.joint(s + 'Arm')
        const shoulder = rig.pos[s + 'Arm']
        const arm =
          rig.b[s + 'ForeArm'].position.length() +
          rig.b[s + 'Hand'].position.length()
        const swing = -k * Math.sin((phase + 0.12) * 2 * PI) * move
        const target = V(
          k * 0.074,
          -arm + 0.035 + Math.abs(swing) * 0.065,
          0.08 + swing * 0.22,
        ).add(shoulder)
        let wrist = rot(1.21 - swing * 0.56, -k * 0.17, 0)
        const gesture =
          talk *
          (0.645 + k * 0.195 * Math.sin(beat * 0.28 + index)) *
          (0.56 + 0.34 * Math.sin(beat * 1.13 + k) + 0.1 * Math.cos(beat * 2.6))
        if (seat) {
          target.lerp(V(k * 0.195, 0.709 / scale, 0.382), seat)
          wrist.slerp(rot(0.25, -k * 0.43, -k * 0.35), seat)
        }
        if (gesture) {
          target.lerp(V(k * 0.223, hips.y + 0.28, 0.41), gesture)
          wrist.slerp(rot(-0.18, -k * 0.68, -k * 1.54), gesture)
        }
        if (sleep) {
          target.copy(hips).add(V(0.27 * k, 0.073, 0.039))
          wrist = rot(0, 0.06, k * 0.91)
        }
        rig.arm(
          s,
          target,
          wrist,
          sleep ? V(k, -0.52, 0.1) : V(0.43 * k, -0.8, -0.88),
        )
        rig.fingersAt(s, wrist, 0.26 - 0.17 * gesture)
      }
    }
  }
  function visible(value) {
    mount.visible = value
    shadowBlob.visible = value
  }
  return { pose, visible, rig, mount, gun, shadowBlob }
}
export function infected(scene, variant) {
  const root = person('infected')
  root.traverse((o) => (o.castShadow = false))
  const mount = group(scene)
  mount.add(root)
  const contact = shadow(scene, 0.88, 1.13)
  mount.scale.setScalar([1, 0.949, 1.045, 1.013][variant % 4])
  let head
  const tint = ['#91a4a1', '#dfc69d', '#96beda', '#d7a294'][variant % 4]
  root.traverse((o) => {
    if (o.name === 'Head') head = o
    if (o.isSkinnedMesh) {
      o.material = o.material.clone()
      const m = o.material
      m.color.set(m.name === 'Outfit' ? tint : 0xb8ded1)
      m.normalScale.set(0.52, 0.52)
      m.roughness = 0.76
      m.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <map_fragment>',
          `
     #include <map_fragment>
     float gray=dot(diffuseColor.rgb,vec3(.38,.51,.11));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(gray),.49)*1.82;
    `,
        )
      }
      m.customProgramCacheKey = () => 'weathered'
    }
  })
  const spine = root.getObjectByName('Spine2')
  const baseSpine = spine.quaternion.clone()
  const mixer = new T.AnimationMixer(root)
  const clips = Object.fromEntries(
    model('infected').animations.map((clip) => [
      clip.name,
      mixer.clipAction(clip),
    ]),
  )
  let active = null
  function play(key, blend = 0.16) {
    let next = clips[key]
    if (!next || next === active) return
    next.reset()
    if (key === 'fall') {
      next.setLoop(T.LoopOnce, 1)
      next.clampWhenFinished = true
    }
    next.play()
    if (active) next.crossFadeFrom(active, blend, false)
    active = next
  }
  function pose(m, t, dt) {
    mount.position.set(m.x, 0, m.z)
    mount.rotation.y = m.yaw
    contact.material.opacity = 0.84
    const dead = m.hp <= 0
    const key = dead
      ? 'fall'
      : m.hitting
        ? 'strike'
        : m.runner
          ? 'charge'
          : variant % 3
            ? 'shamble'
            : 'lurch'
    play(key, dead ? 0.09 : 0.18)
    // Sample by distance and simulation time. Going off camera never
    // pauses a lunge or restarts a fall when the player turns around.
    const duration = active.getClip().duration
    active.timeScale = 0
    if (key === 'fall') {
      active.time = Math.min(duration - 0.0001, 1.85 * m.dead)
      const sink = clamp((m.dead - 1.85) * 0.88, 0, 1.2)
      mount.position.y -= sink
      contact.material.opacity = 0.76 * Math.max(0, 1 - sink)
    } else if (key === 'strike') {
      active.time = duration * ((m.attackTime / 1.85) % 1)
    } else {
      const stride = key === 'lurch' ? 1.105 : key === 'charge' ? 2.093 : 0.847
      active.time =
        duration * ((m.walked / (stride * mount.scale.x) + variant * 0.35) % 1)
    }
    // A stationary clip may not write new values every frame. Always
    // remove the last additive hit reaction before sampling the next pose.
    spine.quaternion.copy(baseSpine)
    mixer.update(dt)
    baseSpine.copy(spine.quaternion)
    if (!dead && m.impact > 0) {
      spine.rotation.x -= Math.sin(m.impact * PI) * 0.32
    }
    contact.position.set(m.x, 0.034, m.z)
    contact.rotation.y = m.yaw
  }
  function visible(value) {
    mount.visible = value
    contact.visible = value
  }
  return {
    pose,
    visible,
    mount,
    head,
    clips,
    restart() {
      mixer.stopAllAction()
      baseSpine.copy(spine.quaternion)
      active = null
    },
  }
}
