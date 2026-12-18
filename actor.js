import { surface } from './location.js'
import * as T from 'three'
import {
  V,
  mesh,
  group,
  box,
  tube,
  loft,
  stone,
  batch,
  shadow,
  seeded,
} from './art.js'
import { delta, floor } from './sim.mjs'
const PI = Math.PI
export function buildActor(scene, a, index) {
  let enemy = !!a.type,
    boss = a.type === 'boss',
    elite = a.type === 'elite',
    r = seeded(index * 203 + 9)
  let root = group(scene),
    body = group(root, 0, 0.96, 0),
    chest = group(body),
    head = group(chest, 0, 0.61, 0)
  let size = boss ? 1.82 : elite ? 1.23 : enemy ? 0.94 : 1
  root.scale.setScalar(size)
  let dark = '#131721',
    edge = '#354052',
    cloth = enemy ? ['#543f3d', '#36413e', '#484653'][index % 3] : '#212732',
    skin = enemy ? '#849177' : '#e9b898',
    light = enemy
      ? boss
        ? '!#ff73dd'
        : '!#ff5c29'
      : index
        ? '!#52ebff'
        : '!#c2ff40',
    hair = enemy ? '#292825' : '#18191f'
  let arms = [],
    legs = [],
    shade = shadow(scene, size * 0.71)
  // Variable, elliptical cross sections give sleeves and trousers their folds.
  const high = !enemy || elite || boss
  const graphite = '#202329',
    steel = '#454c50',
    seam = '#575953'
  dark = '#131617'
  cloth = enemy
    ? ['#55423d', '#4a4940', '#48434b', '#6a6256'][index % 4]
    : '#292e32'
  skin = enemy ? '#86766b' : '#cca187'
  if (a.ally) {
    light = '!#59ffef'
    cloth = '#226167'
    skin = '#7a9189'
  }
  const surfaceBody = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.69,
    side: T.DoubleSide,
  })
  const fabric = surface('fabric_leather_02_nor_gl.jpg', false)
  surfaceBody.normalMap = fabric
  surfaceBody.normalScale.set(0.4, 0.4)
  function sew(g) {
    batch(g)
    for (let m of g.children)
      if (m.isMesh && !m.material.isMeshBasicMaterial) {
        m.material = surfaceBody
        let geom = m.geometry,
          pa = geom.attributes.position,
          uv = new Float32Array(pa.count * 2)
        for (let i = 0; i < pa.count; i++) {
          uv[i * 2] = pa.getX(i) * 1.2 + pa.getZ(i) * 0.7
          uv[i * 2 + 1] = pa.getY(i) * 1.1
        }
        geom.setAttribute('uv', new T.BufferAttribute(uv, 2))
      }
  }
  function fit(parent, col, rows, fold = 0.004, n = high ? 22 : 12) {
    let o = loft(parent, col, rows, n),
      geo = o.geometry,
      pa = geo.attributes.position
    for (let i = 0; i < pa.count; i++) {
      let j = Math.floor(i / n),
        a = (((i % n) + 0.5) * 2 * PI) / n,
        x = pa.getX(i),
        y = pa.getY(i),
        z = pa.getZ(i)
      let warp =
        Math.sin(a * 3 + 1.7 * j) * fold +
        Math.cos(j * 0.85 + a * 6) * fold * 0.54
      pa.setXYZ(
        i,
        x + warp * Math.sin(a),
        y + fold * 0.78 * Math.sin(2 * a + j * 0.7),
        z + warp * Math.cos(a),
      )
    }
    geo.computeVertexNormals()
    return o
  }
  function trace(parent, color, coords, radius) {
    const path = new T.CatmullRomCurve3(coords.map((p) => V(...p)))
    return mesh(
      parent,
      new T.TubeGeometry(
        path,
        Math.max(5, coords.length * 2),
        radius,
        5,
        false,
      ),
      color,
    )
  }
  fit(
    chest,
    cloth,
    [
      [-0.117, 0.187, 0.133],
      [-0.1, 0.202, 0.144],
      [-0.056, 0.208, 0.149],
      [0.016, 0.186, 0.135],
      [0.08, 0.175, 0.136],
      [0.094, 0.191, 0.147],
      [0.119, 0.181, 0.136],
      [0.17, 0.175, 0.142],
      [0.19, 0.188, 0.148],
      [0.252, 0.197, 0.143],
      [0.34, 0.226, 0.151],
      [0.4, 0.242, 0.147],
      [0.462, 0.237, 0.13],
      [0.503, 0.17, 0.105],
      [0.55, 0.101, 0.087],
    ],
    0.008,
  )
  fit(
    chest,
    dark,
    [
      [0.002, 0.204, 0.147],
      [0.05, 0.201, 0.146],
    ],
    0.001,
  )
  box(chest, steel, 0, 0.025, -0.15, 0.093, 0.044, 0.02)
  tube(chest, skin, V(0, 0.49, -0.008), V(0, 0.662, -0.029), 0.09, 0.066, 14)
  head.position.set(0, 0.627, -0.033)
  if (!enemy) {
    // Folded storm hood, raised collar, stitched yoke and webbing.
    fit(
      chest,
      graphite,
      [
        [0.265, 0.047, 0.032, 0.143],
        [0.29, 0.107, 0.053, 0.148],
        [0.337, 0.156, 0.07, 0.14],
        [0.371, 0.181, 0.064, 0.126],
        [0.396, 0.193, 0.089, 0.112],
        [0.437, 0.211, 0.087, 0.099],
        [0.448, 0.2, 0.079, 0.092],
        [0.47, 0.227, 0.099, 0.068],
        [0.503, 0.202, 0.134, 0.037],
        [0.534, 0.188, 0.138, 0.018],
        [0.571, 0.152, 0.12, 0.008],
        [0.59, 0.122, 0.096, 0.002],
      ],
      0.008,
    )
    fit(
      chest,
      dark,
      [
        [0.465, 0.158, 0.131],
        [0.53, 0.159, 0.132],
        [0.566, 0.14, 0.116],
        [0.606, 0.114, 0.094],
      ],
      0.004,
    )
    trace(
      chest,
      dark,
      [
        [0, 0.081, -0.141],
        [0, 0.3, -0.154],
        [0, 0.45, -0.143],
        [0, 0.54, -0.135],
      ],
      0.01,
    )
    trace(
      chest,
      steel,
      [
        [0.012, 0.078, -0.148],
        [0.012, 0.31, -0.155],
        [0.014, 0.51, -0.14],
      ],
      0.003,
    )
    for (let s of [-1, 1]) {
      trace(
        chest,
        seam,
        [
          [s * 0.011, 0.276, 0.183],
          [s * 0.086, 0.308, 0.209],
          [s * 0.169, 0.375, 0.169],
          [s * 0.193, 0.466, 0.114],
        ],
        0.0023,
      )
      trace(
        chest,
        dark,
        [
          [s * 0.161, 0.016, 0.098],
          [s * 0.143, 0.22, 0.108],
          [s * 0.18, 0.39, 0.113],
          [s * 0.172, 0.487, 0.059],
          [s * 0.177, 0.485, -0.074],
          [s * 0.156, 0.32, -0.119],
          [s * 0.134, 0.122, -0.1],
        ],
        0.026,
      )
      trace(
        chest,
        steel,
        [
          [s * 0.183, 0.48, -0.073],
          [s * 0.173, 0.396, -0.119],
          [s * 0.151, 0.29, -0.135],
        ],
        0.0033,
      )
      box(
        chest,
        steel,
        s * 0.15,
        0.29,
        -0.128,
        0.068,
        0.056,
        0.021,
      ).rotation.z = -s * 0.14
      box(chest, dark, s * 0.15, 0.296, -0.143, 0.045, 0.022, 0.006)
      box(chest, '#181919', s * 0.172, 0.03, 0.083, 0.087, 0.094, 0.074)
      box(chest, graphite, s * 0.173, 0.052, 0.123, 0.084, 0.044, 0.016)
      for (let y of [0.01, 0.066])
        box(chest, steel, s * 0.174, y, 0.13, 0.019, 0.017, 0.009)
    }
    // A small woven shoulder bag rests on the jacket; cinch straps follow its contour.
    trace(
      chest,
      dark,
      [
        [-0.159, 0.011, 0.119],
        [-0.043, 0.178, 0.179],
        [0.082, 0.293, 0.207],
        [0.16, 0.397, 0.197],
        [0.197, 0.491, 0.107],
      ],
      0.023,
    )
    trace(
      chest,
      steel,
      [
        [-0.163, 0.013, 0.141],
        [-0.049, 0.178, 0.202],
        [0.076, 0.293, 0.23],
        [0.153, 0.397, 0.216],
        [0.19, 0.491, 0.127],
      ],
      0.0035,
    )
    let satchel = group(chest, -0.013, 0.183, 0.164)
    satchel.rotation.z = -0.41
    fit(
      satchel,
      '#16191a',
      [
        [-0.136, 0.057, 0.033],
        [-0.119, 0.088, 0.052],
        [-0.062, 0.1, 0.065],
        [0.085, 0.096, 0.066],
        [0.13, 0.082, 0.049],
        [0.14, 0.048, 0.031],
      ],
      0.002,
    )
    box(satchel, graphite, 0, -0.021, 0.062, 0.143, 0.158, 0.031)
    for (let y of [-0.065, -0.012, 0.042])
      box(satchel, dark, 0, y, 0.081, 0.14, 0.029, 0.011)
    for (let x of [-0.065, 0.065])
      box(satchel, steel, x, 0.002, 0.09, 0.008, 0.129, 0.006)
    box(satchel, light, 0.008, 0.041, 0.091, 0.051, 0.009, 0.006)
    trace(
      satchel,
      seam,
      [
        [-0.094, 0.096, 0.03],
        [-0.042, 0.103, 0.059],
        [0.039, 0.105, 0.056],
        [0.085, 0.099, 0.036],
      ],
      0.004,
    )
  } else {
    for (let j = 0; j < 18; j++) {
      let x = (r() - 0.5) * 0.32,
        y = 0.14 + r() * 0.27,
        s = j % 2 ? 1 : -1
      tube(
        chest,
        j % 3 ? '#422120' : '#847060',
        V(x, y, s * 0.138),
        V(x - 0.032, y - 0.12 * r(), s * 0.136),
        0.013,
        0.001,
      )
    }
    for (let i = 0; i < 8; i++)
      tube(
        chest,
        cloth,
        V((i - 3.5) * 0.04, -0.073, 0.098),
        V((i - 3.5) * 0.048, -0.12 - r() * 0.109, 0.135),
        0.037,
        0.002,
        5,
      )
    if (boss || elite)
      for (let i = 0; i < 14; i++) {
        let x = (r() - 0.5) * 0.52
        tube(
          chest,
          i % 4 ? '#603243' : light,
          V(x, 0.34, 0.078),
          V(x * 1.7, 0.52 + r() * 0.37, 0.15 + r() * 0.24),
          0.087,
          0.001,
          6,
        )
      }
  }
  fit(
    head,
    skin,
    [
      [-0.067, 0.033, 0.044, -0.057],
      [-0.056, 0.062, 0.062, -0.042],
      [-0.016, 0.081, 0.079, -0.019],
      [0.031, 0.092, 0.103, -0.012],
      [0.079, 0.091, 0.106, -0.004],
      [0.118, 0.088, 0.101, 0.004],
      [0.159, 0.073, 0.088, 0.01],
      [0.183, 0.034, 0.049, 0.013],
    ],
    0.0006,
    high ? 24 : 14,
  )
  for (let s of [-1, 1]) {
    stone(head, skin, s * 0.089, 0.032, 0.001, 0.027, 0.061, 0.035)
    stone(
      head,
      enemy ? '#2e211f' : '#9c7365',
      s * 0.039,
      0.052,
      -0.099,
      0.052,
      0.021,
      0.009,
    )
    stone(
      head,
      enemy ? light : '#e8d9c4',
      s * 0.039,
      0.051,
      -0.105,
      0.033,
      0.01,
      0.006,
    )
    if (!enemy)
      stone(head, '#1d1a14', s * 0.04, 0.051, -0.11, 0.012, 0.012, 0.005)
    tube(
      head,
      hair,
      V(s * 0.016, 0.064, -0.11),
      V(s * 0.067, 0.076, -0.082),
      0.005,
      0.003,
    )
  }
  tube(head, skin, V(0, 0.066, -0.109), V(0, 0.007, -0.131), 0.009, 0.013, 9)
  stone(
    head,
    enemy ? '#331b1b' : '#8b5849',
    0,
    -0.022,
    -0.103,
    0.065,
    enemy ? 0.032 : 0.009,
    0.014,
  )
  if (!enemy) {
    fit(
      head,
      dark,
      [
        [-0.091, 0.059, 0.056, -0.035],
        [-0.068, 0.077, 0.082, -0.038],
        [-0.039, 0.083, 0.11, -0.032],
        [-0.004, 0.089, 0.122, -0.026],
        [0.011, 0.089, 0.116, -0.022],
        [0.024, 0.08, 0.102, -0.029],
      ],
      0.002,
    )
    for (let s of [-1, 1]) {
      trace(
        head,
        steel,
        [
          [0, -0.064, -0.119],
          [s * 0.033, -0.023, -0.136],
          [s * 0.067, 0.012, -0.104],
        ],
        0.002,
      )
      tube(
        head,
        dark,
        V(s * 0.068, 0.006, -0.086),
        V(s * 0.091, 0.062, 0),
        0.005,
        0.005,
      )
    }
  }
  // Overlapping locks follow the crown, fringe, temples and nape.
  if (!enemy || index % 3) {
    stone(head, hair, 0, 0.124, 0.013, 0.221, 0.169, 0.253)
    stone(head, hair, 0, 0.073, 0.071, 0.201, 0.203, 0.162)
    let strands = enemy ? 10 : 72
    for (let i = 0; i < strands; i++) {
      let t = i * 2.399,
        f = Math.cos(t),
        u = Math.sin(t),
        layer = i % 3
      let length = 0.095 + layer * 0.04 + r() * 0.064 + f * 0.054
      let c = ['#16171b', '#212123', '#29292a', '#101114', '#272528'][i % 5]
      let a0 = V(-0.029, 0.192, 0.013),
        v = V(u * 0.119, 0.157 + f * 0.019, 0.016 + f * 0.119),
        tip = V(
          u * (0.1 + r() * 0.025) + 0.004 + f * 0.021,
          0.201 - length,
          0.01 + f * (0.112 + r() * 0.024),
        )
      if (enemy) tip.y += 0.042
      const g = new T.TubeGeometry(
        new T.QuadraticBezierCurve3(
          a0,
          v.multiplyScalar(1.32).setY(0.146 + r() * 0.045),
          tip,
        ),
        6,
        0.023,
        5,
        false,
      )
      const attr = g.attributes.position
      for (let j = 0; j < attr.count; j++) {
        let progress = Math.floor(j / 6) / 6
        let center = g.parameters.path.getPointAt(progress)
        let vtx = V()
          .fromBufferAttribute(attr, j)
          .sub(center)
          .multiplyScalar(1.01 - progress ** 2.2)
          .add(center)
        attr.setXYZ(j, vtx.x, vtx.y, vtx.z)
      }
      mesh(head, g, c)
    }
  }
  sew(head)
  head.removeFromParent()
  for (let s of [-1, 1]) {
    let shoulder = group(chest, s * 0.213, 0.423, 0),
      elbow = group(shoulder, 0, -0.318, 0),
      hand = group(elbow, 0, -0.266, 0)
    fit(
      shoulder,
      cloth,
      [
        [-0.356, 0.052, 0.056],
        [-0.326, 0.072, 0.068],
        [-0.303, 0.08, 0.075],
        [-0.286, 0.071, 0.073],
        [-0.255, 0.079, 0.086],
        [-0.213, 0.084, 0.082],
        [-0.196, 0.08, 0.076],
        [-0.128, 0.09, 0.092],
        [-0.052, 0.095, 0.096],
        [0.014, 0.092, 0.087],
        [0.05, 0.07, 0.071],
        [0.074, 0.031, 0.038],
      ],
      0.005,
    )
    fit(
      elbow,
      enemy ? skin : cloth,
      [
        [-0.268, 0.041, 0.038],
        [-0.241, 0.053, 0.052],
        [-0.207, 0.059, 0.054],
        [-0.191, 0.063, 0.068],
        [-0.161, 0.059, 0.06],
        [-0.137, 0.067, 0.071],
        [-0.083, 0.076, 0.074],
        [-0.05, 0.073, 0.072],
        [-0.031, 0.068, 0.065],
        [0.022, 0.065, 0.065],
      ],
      0.004,
    )
    if (!enemy) {
      box(shoulder, dark, s * 0.083, -0.132, 0.006, 0.028, 0.118, 0.132)
      box(shoulder, '#434742', s * 0.102, -0.11, 0.006, 0.012, 0.056, 0.103)
      box(shoulder, light, s * 0.109, -0.102, 0.008, 0.004, 0.009, 0.077)
      tube(elbow, dark, V(0, -0.234, 0), V(0, -0.27, 0), 0.061, 0.053, 12)
      if (s < 0) box(elbow, steel, -0.055, -0.229, 0, 0.029, 0.061, 0.062)
    }
    stone(hand, enemy ? skin : dark, 0, -0.038, -0.004, 0.081, 0.119, 0.102)
    for (let i = 0; i < 4; i++) {
      let z = (i - 1.55) * 0.022,
        dy = 0.112 + 0.016 * Math.sin(i)
      tube(
        hand,
        enemy ? skin : graphite,
        V(0, -0.064, z),
        V(-s * 0.013, -dy, z - 0.009),
        0.014,
        0.011,
      )
      tube(
        hand,
        enemy ? skin : dark,
        V(-s * 0.012, -dy, z - 0.009),
        V(-s * 0.032, -dy - 0.017, z - 0.013),
        0.011,
        0.009,
      )
    }
    tube(
      hand,
      enemy ? skin : dark,
      V(-s * 0.02, -0.029, -0.033),
      V(-s * 0.042, -0.082, -0.055),
      0.023,
      0.014,
    )
    sew(elbow)
    elbow.removeFromParent()
    sew(shoulder)
    shoulder.add(elbow)
    shoulder.removeFromParent()
    arms.push({ shoulder, elbow, s })
    let hip = group(body, s * 0.098, -0.019, 0),
      knee = group(hip, 0, -0.451, 0)
    fit(
      hip,
      '#27282a',
      [
        [-0.461, 0.068, 0.071],
        [-0.428, 0.077, 0.086],
        [-0.381, 0.086, 0.087],
        [-0.35, 0.081, 0.092],
        [-0.311, 0.094, 0.099],
        [-0.287, 0.089, 0.093],
        [-0.209, 0.096, 0.103],
        [-0.085, 0.105, 0.108],
        [0.023, 0.098, 0.102],
      ],
      0.006,
    )
    if (!enemy) {
      box(hip, dark, s * 0.087, -0.227, 0.02, 0.052, 0.166, 0.142)
      box(hip, steel, s * 0.11, -0.175, 0.017, 0.023, 0.058, 0.15)
      tube(hip, dark, V(0, -0.309, 0), V(0, -0.282, 0), 0.101, 0.105, 14)
    }
    fit(
      knee,
      '#292b2c',
      [
        [-0.341, 0.061, 0.064],
        [-0.248, 0.066, 0.063, 0.012],
        [-0.187, 0.071, 0.082, 0.022],
        [-0.121, 0.084, 0.092, 0.016],
        [-0.103, 0.082, 0.087],
        [-0.068, 0.079, 0.081],
        [-0.038, 0.086, 0.081],
        [0.001, 0.075, 0.084],
        [0.032, 0.067, 0.067],
      ],
      0.004,
    )
    let boot = group(knee, 0, -0.405, 0)
    fit(
      boot,
      dark,
      [
        [-0.084, 0.072, 0.139, -0.051],
        [-0.066, 0.073, 0.14, -0.051],
        [-0.039, 0.071, 0.129, -0.047],
        [-0.018, 0.067, 0.122, -0.043],
        [0.024, 0.065, 0.091, -0.018],
        [0.098, 0.068, 0.074, 0.003],
        [0.15, 0.073, 0.077],
      ],
      0.003,
    )
    fit(
      boot,
      '#373637',
      [
        [-0.092, 0.072, 0.141, -0.051],
        [-0.067, 0.077, 0.144, -0.051],
      ],
      0.001,
    )
    for (let i = 0; i < 3; i++)
      tube(
        boot,
        steel,
        V(-0.045, 0.034 * i, -0.104 + i * 0.017),
        V(0.045, 0.034 * i, -0.104 + i * 0.017),
        0.005,
      )
    sew(boot)
    boot.removeFromParent()
    sew(knee)
    knee.add(boot)
    knee.removeFromParent()
    sew(hip)
    hip.add(knee)
    legs.push({ hip, knee, boot, s })
  }
  sew(chest)
  chest.add(head)
  for (let a of arms) chest.add(a.shoulder)
  if (!enemy) {
    surfaceBody.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
     float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.5);
     outgoingLight+=vec3(.092,.088,.08)*edge*smoothstep(-.32,.5,normal.y);
     #include <opaque_fragment>`,
      )
    }
  }
  let trail = new T.Mesh(
    new T.RingGeometry(0.74, 1.92, 38, 1, 0, 2.25),
    new T.MeshBasicMaterial({
      side: T.DoubleSide,
      color: enemy ? 0xff6940 : 0xcbff58,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    }),
  )
  root.add(trail)
  let warning = new T.Mesh(
    new T.RingGeometry(0.975, 1, 64),
    new T.MeshBasicMaterial({
      color: 0xff5230,
      transparent: true,
      depthWrite: false,
    }),
  )
  warning.rotation.x = -PI / 2
  scene.add(warning)

  const cast = shadow(scene, 1)
  cast.scale.set(0.98 * size, 3.8 * size, 1)
  cast.rotation.order = 'YXZ'
  cast.rotation.y = -0.23
  cast.material.opacity = 0.58
  let phase = index * 0.38,
    turn = a.yaw,
    motion = 0,
    crouch = 0
  let lastX = a.x,
    lastZ = a.z,
    deathTime = 0,
    hitLean = 0
  const smooth = (u) => u * u * (3 - 2 * u)
  const damp = (v, to, rate, dt) => v + (to - v) * (1 - Math.exp(-rate * dt))
  function pose(a, t, dt, blocks) {
    let distance = Math.min(0.6, Math.hypot(a.x - lastX, a.z - lastZ))
    lastX = a.x
    lastZ = a.z
    motion = damp(motion, a.run || 0, 14, dt)
    crouch = damp(crouch, a.sneak ? 1 : 0, 12, dt)
    let k = crouch,
      run = motion,
      fall = !a.hp,
      wind = a.wind ? 1 - a.wind / a.duration : 0
    phase += distance / (enemy ? 1.78 : k > 0.5 ? 1.48 : 2.92)
    turn += delta(turn, a.yaw) * (1 - Math.exp(-18 * dt))
    root.position.set(a.x, a.y, a.z)
    root.rotation.y = -turn
    const ground = floor(blocks, a, 0.26)
    shade.position.set(a.x, ground + 0.023, a.z)
    shade.material.opacity = Math.max(0.23, 1 - (a.y - ground) * 0.62)
    cast.position.set(a.x - 0.278 * size, ground + 0.021, a.z + 1.19 * size)
    cast.material.opacity = 0.56 * shade.material.opacity * (1 - 0.43 * k)
    cast.visible = ground < 0.1 && (!enemy || a.hp > 0)
    let roll = a.dash ? 1 - a.dash / 0.39 : 0,
      air = a.vy !== 0 && a.y > ground + 0.09,
      climb = a.climb > 0
    let swing = a.swing
        ? Math.max(
            0,
            1 - a.swing / (enemy ? 0.36 : a.combo === 3 ? 0.53 : 0.34),
          )
        : 0,
      punch = Math.sin(PI * Math.pow(swing, 0.69)),
      side = a.combo === 2 ? -1 : 1
    hitLean = damp(hitLean, a.stun ? 0.32 : 0, 15, dt)
    let breath = Math.sin(t * 2.63 + index),
      stride = phase * 2 * PI,
      weight = Math.sin(stride)
    body.position.y =
      0.95 -
      0.061 * run -
      0.232 * k -
      Math.cos(stride * 2 - 1.8) * run * 0.039 +
      0.004 * breath -
      0.37 * Math.sin(roll * PI) -
      0.062 * punch
    body.position.x = 0.027 * weight * run + 0.011 * Math.sin(t * 1.58)
    body.rotation.x = -roll * PI * 2
    body.rotation.z = enemy
      ? 0.093 * Math.cos(2.74 * t + index)
      : 0.018 * weight
    chest.rotation.x =
      -(enemy ? 0.36 : 0.047) -
      run * 0.28 -
      k * 0.56 -
      wind * 0.27 +
      hitLean -
      0.19 * punch +
      0.022 * breath
    chest.rotation.y =
      0.21 * Math.cos(stride - 0.9) * run +
      side * punch * 1.04 +
      0.042 * Math.sin(1.33 * t)
    head.rotation.x = -chest.rotation.x * 0.76 + 0.045 * Math.sin(t * 1.62)
    head.rotation.z = enemy ? 0.16 + 0.08 * breath : 0
    head.rotation.y =
      -chest.rotation.y * 0.44 + Math.sin(t * 0.93 + index) * 0.106
    deathTime = fall ? deathTime + dt : 0
    if (fall) {
      let f = enemy ? Math.min(1, deathTime * 2.4) : 1
      body.rotation.x = f * 1.56
      body.position.y -= 0.78 * f
    }
    // Keep the supporting foot on the ground. Solve hip and knee from the ankle path.
    for (let { hip, knee, boot, s } of legs) {
      let u = (phase + (s === 1 ? 0.5 : 0)) % 1,
        contact = enemy ? 0.44 : k > 0.5 ? 0.51 : 0.27
      let v = Math.max(0, (u - contact) / (1 - contact)),
        span = enemy ? 0.36 : 0.39
      let z =
        u < contact
          ? span * (1 - (2 * u) / contact)
          : span * (2 * smooth(v) - 1)
      let strideAmount = Math.min(1, run * (enemy ? 1.74 : k > 0.5 ? 2.14 : 1))
      let reach =
        z * strideAmount +
        s * (0.104 + 0.127 * punch) * (1 - 0.83 * strideAmount)
      let lift = Math.sin(v * PI) * (0.172 + (1 - v) * 0.236) * run
      let drop = Math.max(0.34, body.position.y - 0.11 - lift)
      let length = Math.min(0.855, Math.hypot(drop, reach))
      let bent = Math.acos(
        Math.max(
          -1,
          Math.min(
            1,
            (length * length - 0.451 ** 2 - 0.405 ** 2) / (0.902 * 0.405),
          ),
        ),
      )
      hip.rotation.x =
        Math.atan2(reach, drop) + Math.asin((0.405 * Math.sin(bent)) / length)
      hip.rotation.z = s * (0.088 + 0.065 * punch)
      knee.rotation.x = -bent
      boot.rotation.x = -hip.rotation.x + bent - run * 0.91 * Math.sin(v * PI)
      if (air || roll || climb) {
        hip.rotation.x = roll ? 1.74 : 0.75 + s * 0.66
        knee.rotation.x = roll ? -2.24 : -1.01 - s * 0.51
        boot.rotation.x = 0.13
      }
    }
    for (let { shoulder, elbow, s } of arms) {
      shoulder.rotation.set(
        enemy
          ? 0.77 + 0.35 * s * Math.sin(t * 3)
          : -0.19 -
              s * Math.cos(stride - 0.76) * run * 0.89 -
              0.24 * k +
              0.032 * s * breath,
        0,
        s * (0.105 + run * 0.126),
      )
      elbow.rotation.x = enemy
        ? 0.24
        : 0.43 + 0.98 * run + 0.32 * k + 0.038 * breath
      if (air) {
        shoulder.rotation.z = s * 1.21
        elbow.rotation.x = 0.3
      }
      if (wind) shoulder.rotation.x = 1.2 + wind * 1.8
      if (swing) {
        shoulder.rotation.x = 0.36 + (side === s ? 1.34 : 0.56) * punch
        shoulder.rotation.z = s * (0.26 + 0.31 * punch)
        elbow.rotation.x = 1.31 - (side === s ? 1.17 * punch : 0)
      }
      if (a.guard) {
        shoulder.rotation.x = 1.06
        elbow.rotation.x = 1.41
        shoulder.rotation.z = -s * 0.37
      }
      if (roll || climb) {
        shoulder.rotation.x = 2.57
        elbow.rotation.x = 0.65
      }
    }
    trail.visible = swing > 0
    trail.position.y = 1.1
    trail.rotation.order = 'YXZ'
    trail.rotation.set(
      PI / 2 + 0.3 * side,
      side * (swing - 0.5) * 3.4 + 0.43,
      0,
    )
    const surge = !enemy && a.heavyCD > 2.95
    trail.material.opacity = (surge ? 0.4 : 0.07) * punch
    trail.scale.setScalar(surge ? 1.4 : 1)
    if (!enemy) trail.material.color.set(surge ? 0x66e9ff : 0xcbff58)
    warning.visible = !!a.wind || !!(a.ally && a.hp)
    warning.material.color.set(
      a.ally ? 0x51ffea : a.wind < 0.48 ? 0xffdb45 : 0xff5230,
    )
    warning.position.set(a.x, 0.047, a.z)
    warning.scale.setScalar(a.ally ? 0.62 : boss ? 3.9 : 2.45)
    warning.material.opacity = a.ally ? 0.84 : 0.3 + wind * 0.68
    root.visible = shade.visible = !enemy || !!a.hp || a.dead > 0
  }
  return {
    pose,
    root,
    hide() {
      root.visible = shade.visible = cast.visible = warning.visible = false
    },
    remove() {
      scene.remove(root, shade, trail, warning, cast)
    },
  }
}
