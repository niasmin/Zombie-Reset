import { uniforms } from './gait.mjs'
import { coverIndex } from './cover.js'
import { actorShadows, castActor } from './shadows.js'
import * as T from 'three'
import { V, PI, load, clamp, mix, group } from './assets.js'
import { buildCamp } from './camp.js'
import { human, infected } from './cast.js'
import { viewHands } from './weapons.js'
import { film } from './film.js'
import { effects } from './effects.js'
import { guns, wrap, conversation } from './sim.mjs'
import { SHOULDER } from './layout.mjs'

const smooth = (t) => t * t * (3 - 2 * t)

const TWO = PI * 2
function patrol(stops, start, pace) {
  const segments = []
  let length = 0,
    total = 0
  stops.forEach(([x, z, wait = 1], i) => {
    const [a, b] = stops[(i + 1) % stops.length]
    const [c, d] = stops.at(i - 1)
    const dist = Math.hypot(a - x, b - z)
    const duration = dist / pace
    segments.push({
      x,
      z,
      a,
      b,
      wait,
      dist,
      duration,
      t: total,
      walk: length,
      init: Math.atan2(x - c, z - d),
      yaw: Math.atan2(a - x, b - z),
    })
    total += duration + wait
    length += dist
  })
  return (t) => {
    const clock = t + start,
      cycle = clock % total
    const seg = segments.findLast((s) => cycle >= s.t)
    const { x, z, a, b, wait, init, yaw, dist, duration, walk } = seg
    const u = cycle - seg.t - wait,
      k = clamp(u / duration, 0, 1)
    let facing =
      init + wrap(yaw - init) * smooth(clamp((u + 0.66) / 0.66, 0, 1))
    const move = clamp(Math.min(u + 0.093, duration - u + 0.08) * 5.6, 0, 1)
    return {
      x: mix(x, a, k),
      z: mix(z, b, k),
      yaw: facing,
      distance: Math.floor(clock / total) * length + walk + k * dist,
      move,
    }
  }
}
function refugees(scene) {
  const circle = (n) => {
    let a = (n * PI) / 3 + 0.28
    return {
      x: 4.45 + Math.sin(a) * 1.59,
      z: 3.04 + Math.cos(a) * 1.59,
      yaw: a + PI,
      seat: 1,
    }
  }
  const plans = [
    ['medic', (t) => ({ x: -4.42, z: -2.87, yaw: -PI / 2, seat: 1 })],
    ['ranger', (t) => ({ x: -6.18, z: -2.69, yaw: PI / 2, seat: 1 })],
    ['ranger', () => circle(1)],
    ['scout', () => circle(3)],
    ['medic', () => ({ x: 6.29, z: -8.29, sleep: true })],
    ['ranger', () => ({ x: -9.01, z: 8.226, yaw: PI, sleep: true })],
    [
      'scout',
      patrol(
        [
          [-7, -7.67, 4],
          [-3.33, -5.36, 0.76],
          [3.52, -3.29, 1.4],
          [2.64, -0.26, 2],
          [0.7, -1.44, 0.7],
          [-2.8, -2.36, 1.25],
        ],
        4.3,
        1.08,
      ),
    ],
    [
      'medic',
      patrol(
        [
          [7.21, 7.88, 2.7],
          [3.76, 5.74, 0.75],
          [-3.55, 4.15, 1.5],
          [-2.07, 2.42, 0.76],
          [1.57, 2.94, 2],
          [3.11, 5.42, 1],
        ],
        6.23,
        0.95,
      ),
    ],
  ]
  return plans.map(([kind, pose], i) => ({
    actor: human(scene, kind, 9 + i),
    pose,
    index: i,
  }))
}
function faster(scene) {
  const cache = new Map()
  scene.environment = null
  scene.traverse((o) => {
    if (
      !o.isMesh ||
      !o.material?.isMeshStandardMaterial ||
      o.material.customProgramCacheKey().includes('OutpostTerrain')
    )
      return
    const m = o.material
    if (!cache.has(m))
      cache.set(
        m,
        new T.MeshLambertMaterial({
          map: m.map,
          color: m.color,
          emissive: m.emissive,
          emissiveMap: m.emissiveMap,
          alphaTest: m.alphaTest,
          side: m.side,
          transparent: m.transparent,
          vertexColors: m.vertexColors,
        }),
      )
    o.material = cache.get(m)
  })
}
export async function world(canvas, s, preset, report) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: false,
    antialias: false,
    powerPreference: 'high-performance',
  })
  const gl = renderer.getContext(),
    info = gl.getExtension('WEBGL_debug_renderer_info')
  const soft =
    info &&
    /SwiftShader|llvmpipe|software/i.test(
      gl.getParameter(info.UNMASKED_RENDERER_WEBGL),
    )
  const lite =
    preset === 'low' ||
    (preset === 'auto' && (soft || (devicePixelRatio > 2 && innerWidth < 1024)))
  const cinematic = preset === 'ultra' || (preset === 'auto' && !lite)
  renderer.autoClear = false
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.07
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = lite ? T.BasicShadowMap : T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  renderer.info.autoReset = false
  const post = cinematic ? film(renderer) : null
  const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))
  await load((f) => report(0.72 * f), lite)
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(66, 1, 0.045, 230)
  const environment = buildCamp(scene, !cinematic)
  report(0.77)
  await frame()
  const intersect = coverIndex(scene)
  s.intersect = intersect
  const hands = viewHands()
  hands.scene.environment = scene.environment
  hands.scene.environmentIntensity = 0.44
  const movingShade = cinematic ? actorShadows(renderer, scene) : null
  const actors = s.guards.map((g, i) => human(scene, uniforms[i], i, g.gun))
  const people = refugees(scene)
  const fx = effects(scene, hands, lite)
  const foes = new Map(),
    pool = []
  let serial = 0
  function recruit() {
    const o = infected(scene, serial++)
    o.visible(false)
    if (lite) faster(o.mount)
    if (movingShade) castActor(o.mount)
    return o
  }
  for (let i = 0; i < 9; i++) pool.push(recruit())
  if (lite) {
    faster(scene)
    scene.traverse((o) => {
      if (
        o.isMesh &&
        o.material?.map?.image?.src?.includes('dirt.webp') === false
      )
        o.receiveShadow = false
    })
    if (soft) {
      hands.scene.environment = null
      hands.sun.intensity = 4.8
      hands.scene.add(new T.HemisphereLight(0xfff2dc, 0xaaa7ab, 1.28))
    }
  }
  const outdoor = []
  for (const o of scene.children) {
    if (!o.isMesh || o.isSkinnedMesh) continue
    const src = o.material.map?.image?.src || ''
    if (o.isInstancedMesh) o.computeBoundingBox()
    else if (!o.geometry.boundingBox) o.geometry.computeBoundingBox()
    const box = o.isInstancedMesh
      ? o.boundingBox
      : o.geometry.boundingBox.clone().applyMatrix4(o.matrix)
    if (
      box.max.y < 2.3 &&
      (box.min.x > 17.15 ||
        box.max.x < -17.15 ||
        box.min.z > 17.15 ||
        box.max.z < -17.15)
    )
      outdoor.push(o)
  }
  // Don't bake silhouettes from animated meshes into the static shadow map.
  for (let o of [...people.map((c) => c.actor), ...actors]) castActor(o.mount)
  const frustum = new T.Frustum(),
    pm = new T.Matrix4(),
    tmp = new T.Sphere(V(), 1.34)
  function visible(p) {
    tmp.center.set(p.x, (p.y || 0) + 0.93, p.z)
    return (
      frustum.intersectsSphere(tmp) &&
      (Math.abs(camera.position.y - tmp.center.y) > 1.5 ||
        Math.hypot(p.x - camera.position.x, p.z - camera.position.z) > 0.49)
    )
  }
  const worldPoint = V()
  function size() {
    let width = innerWidth,
      height = innerHeight
    let area = width * height
    const cap = lite ? (soft ? 244000 : 820000) : cinematic ? 2640000 : 1470000
    const scale = Math.min(devicePixelRatio, Math.sqrt(cap / area))
    renderer.setSize(
      Math.round(width * scale),
      Math.round(height * scale),
      false,
    )
    post?.resize()
    hands.cam.aspect = camera.aspect = width / height
    camera.updateProjectionMatrix()
    hands.cam.updateProjectionMatrix()
  }
  size()
  report(0.85)
  const trace = []
  function event(type, data) {
    if (type === 'cover') {
      trace.push(data)
      return
    }
    fx.event(type, data)
  }
  function updateActors(s, dt) {
    const t = s.time
    for (let [i, g] of s.guards.entries()) {
      const o = actors[i],
        show = visible(g)
      o.visible(show)
      if (show || trace.some((a) => a.g === g)) o.pose(t, g)
    }
    for (let { actor, pose, index } of people) {
      const state = pose(t),
        show = visible(state)
      actor.visible(show)
      if (!show) continue
      if (index < 4) {
        const line = conversation(s, index >> 1)
        const active = line?.speaker === index % 2
        state.talk = active ? line.emphasis : 0
        state.listen = active ? 0 : line?.emphasis || 0
        // The stools face the stove. Turn inward to face the other speaker.
        state.glance = index < 2 ? 0 : index === 2 ? -0.48 : 0.48
      }
      actor.pose(t, state)
    }
    for (let [m, c] of foes)
      if (!s.foes.includes(m)) {
        c.visible(false)
        pool.push(c)
        foes.delete(m)
      }
    for (let m of s.foes) {
      if (!foes.has(m)) {
        const o = pool.pop() || recruit()
        o.restart?.()
        foes.set(m, o)
      }
      const c = foes.get(m)
      const show = visible(m) && (camera.position.y > 3.62 || m.d > 36)
      c.visible(show)
      if (show) {
        c.pose(m, t, dt)
        if (c.head) {
          c.head.getWorldPosition(worldPoint)
          m.head ??= V()
          m.head.copy(worldPoint)
          m.head.y += 0.093
        }
      } else m.head = null
    }
    for (let a of trace) {
      if (t - a.fired > 0.092) continue
      a.tip = actors[a.g.index].gun.tip.getWorldPosition(V())
      fx.event('cover', a)
    }
    trace.length = 0
  }
  // Avoid filling the graphics command queue on software rasterizers.
  // Input and simulation continue while a previous frame is being drawn.
  let fence = null
  function available() {
    if (!fence) return true
    const status = gl.clientWaitSync(fence, 0, 0)
    if (status === gl.TIMEOUT_EXPIRED) return false
    gl.deleteSync(fence)
    fence = null
    return true
  }
  let lastYaw = 0,
    lastPitch = 0,
    sx = 0,
    sy = 0
  function render(s, dt, view = null) {
    const p = s.player,
      t = s.time,
      bob = (p.step + 0.5) * PI
    const def = guns[p.id],
      ads = smooth(p.ads),
      rifle = p.id === 'rifle'
    const shake = s.shake
    const free = 1 - ads
    const pitch =
      p.pitch +
      p.bump +
      Math.sin(bob * 2) * 0.0024 * p.run * free +
      0.017 * Math.sin(t * 105) * shake
    const yaw = p.yaw + 0.013 * Math.cos(t * 89) * shake
    const fov = mix(66 + 4 * p.sprint, def.zoom, ads)
    if (view) {
      camera.position.set(...view.slice(0, 3))
      camera.lookAt(...view.slice(3, 6))
      camera.fov = view[6] || 57
    } else {
      camera.fov = fov
      const y =
        p.y +
        SHOULDER +
        (0.035 * Math.cos(bob * 2) * p.run + 0.005 * Math.sin(t * 2)) * free
      camera.position.set(p.x, y, p.z)
      camera.rotation.set(
        pitch,
        -yaw,
        0.007 * Math.sin(bob) * p.run * free +
          0.009 * Math.sin(t * 104) * shake,
        'YXZ',
      )
    }
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(
      pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    for (let o of outdoor) o.visible = camera.position.y > 2.8 || !!view
    environment(t, camera)
    updateActors(s, dt)
    sx = mix(sx, clamp(wrap(yaw - lastYaw) * 0.22, -0.037, 0.037), 0.24)
    sy = mix(sy, clamp((pitch - lastPitch) * 0.28, -0.034, 0.034), 0.22)
    lastYaw = yaw
    lastPitch = pitch
    const cycle =
      rifle && !p.reload && !p.swap && !p.throwing
        ? Math.sin(PI * clamp((1 - p.cool / def.delay - 0.14) / 0.72, 0, 1))
        : 0
    const gun = hands.pose(p.id, {
      time: t,
      bob,
      ads,
      kick: p.kick,
      cycle,
      run: p.run,
      sprint: p.sprint,
      swayX: sx,
      swayY: sy,
      reload: p.reload,
      swap: Math.sin(PI * p.swap),
      throwing: p.throwing,
    })
    fx.tick(s, gun, dt)
    renderer.info.reset()
    movingShade?.()
    renderer.clear()
    if (post) post.draw(scene, camera, t)
    else renderer.render(scene, camera)
    if (!view && !(rifle && ads > 0.93)) {
      renderer.clearDepth()
      renderer.render(hands.scene, hands.cam)
    }
  }
  report(0.9)
  await frame()
  render(s, 0.016)
  await frame()
  report(1)
  function draw(s, dt) {
    render(s, dt)
    if (lite && soft) {
      fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
      gl.flush()
    }
  }
  return {
    render,
    draw,
    available,
    event,
    intersect,
    reset: fx.reset,
    camera,
    scene,
    size,
    renderer,
    actors,
    foes,
    lite,
  }
}
