import * as T from 'three'
import { GLTFLoader } from './loaders/GLTFLoader.js'
import { box, group, mesh, shadow, tube, V, seeded } from './art.js'
const source = new URL('./assets/', import.meta.url).href,
  textures = new Map(),
  props = new Map()
export function surface(file, color = true) {
  if (!textures.has(file)) {
    let map = new T.TextureLoader().load(source + file)
    if (color) map.colorSpace = T.SRGBColorSpace
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.anisotropy = 4
    textures.set(file, map)
  }
  return textures.get(file)
}
const models = [
  'covered_car',
  'old_tyre',
  'wooden_crate_01',
  'concrete_road_barrier_02',
  'trashbag',
]
let ready
export function loadProps() {
  for (let name of [
    'storm.png',
    'facade.png',
    'asphalt_02_Diffuse.jpg',
    'road_damaged_Diffuse.jpg',
    'cracked_concrete_wall_Diffuse.jpg',
    'rusty_metal_03_Diffuse.jpg',
  ])
    surface(name)
  for (let name of [
    'asphalt_02_nor_gl.jpg',
    'road_damaged_nor_gl.jpg',
    'fabric_leather_02_nor_gl.jpg',
  ])
    surface(name, false)
  return (ready ??= Promise.allSettled(
    models.map(async (name) => {
      let model = (await new GLTFLoader().loadAsync(source + name + '.glb'))
        .scene
      let bounds = new T.Box3().setFromObject(model),
        size = bounds.getSize(V())
      let pivot = group(null)
      pivot.add(model)
      model.position.sub(bounds.getCenter(V())).y += size.y * 0.5
      if (
        (name === 'covered_car' && size.x > size.z) ||
        (name === 'concrete_road_barrier_02' && size.x < size.z)
      )
        pivot.rotation.y = Math.PI / 2
      pivot.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true
          o.receiveShadow = true
        }
      })
      let g = group(null)
      g.add(pivot)
      props.set(name, { g, size: new T.Box3().setFromObject(g).getSize(V()) })
    }),
  ))
}
export function place(scene, name, x, y, z, w, h, d, yaw = 0) {
  let asset = props.get(name)
  if (!asset) return false
  let { g, size } = asset,
    o = g.clone()
  o.scale.set(w / size.x, h / size.y, d / size.z)
  o.rotation.y = yaw
  o.position.set(x, y, z)
  scene.add(o)
  return true
}
export function avenue(scene, w, lab) {
  let random = seeded(492 + w.ch)
  const shadowAt = (x, z, w, d) => {
    let mark = shadow(scene, 1)
    mark.scale.set(w, d, 1)
    mark.position.set(x, 0.015, z)
  }
  if (!w.free)
    for (let z of [-34, 26]) {
      for (let x = -16; x <= 16; x += 4) {
        place(
          scene,
          'concrete_road_barrier_02',
          x,
          0,
          z,
          3.97,
          1.45,
          1,
          (random() - 0.5) * 0.16,
        )
        shadowAt(x, z, 5, 2.15)
      }
    }
  for (let b of w.blocks) {
    if (b.k === 'car' && !lab)
      place(
        scene,
        'covered_car',
        b.x,
        0,
        b.z,
        b.w,
        1.32,
        b.d,
        (random() - 0.5) * 0.24,
      )
    if (b.k === 'crate' && !lab) {
      let cols = b.w > 3 ? 2 : 1
      for (let i = 0; i < cols; i++)
        for (let j = 0; j < cols; j++) {
          place(
            scene,
            'wooden_crate_01',
            b.x + ((i - (cols - 1) / 2) * b.w) / cols,
            0,
            b.z + ((j - (cols - 1) / 2) * b.d) / cols,
            b.w / cols - 0.02,
            b.h,
            b.d / cols - 0.02,
          )
        }
    }
    if (!lab && b.k !== 'car') {
      let x = b.x + (b.x < 0 ? 1 : -1) * (b.w / 2 + 0.4),
        z = b.z + (random() - 0.5) * b.d
      if (random() < 0.66) {
        place(scene, 'old_tyre', x, 0, z, 0.74, 0.26, 0.74, random() * 3)
        shadowAt(x, z, 1.35, 1.35)
      }
    }
  }
  if (!lab)
    for (let i = 0; i < 11; i++) {
      let x = (i % 2 ? -1 : 1) * (14.9 + random()),
        z = random() * 52 - 31
      place(scene, 'trashbag', x, 0, z, 0.89, 0.84, 0.81, random() * 6)
      shadowAt(x, z, 1.63, 1.63)
    }
}
// A wet road has islands of smooth water between patches of rough aggregate.
// Sample the same skyline in reflection space, perturbed by the surface normal.
export function pavement(lab) {
  const material = new T.MeshStandardMaterial({
    map: surface(lab ? 'metal_plate_02_Diffuse.jpg' : 'asphalt_02_Diffuse.jpg'),
    normalMap: surface(
      lab ? 'metal_plate_02_nor_gl.jpg' : 'asphalt_02_nor_gl.jpg',
      false,
    ),
    roughness: lab ? 0.42 : 0.76,
    metalness: lab ? 0.36 : 0.04,
  })
  let clock = { value: 0 }
  material.userData.clock = clock
  material.customProgramCacheKey = () => (lab ? 'steel_12' : 'rain_12')
  material.onBeforeCompile = (shader) => {
    let u = shader.uniforms
    u.time = clock
    u.skyline = { value: surface('storm.png') }
    u.dirt = { value: surface('road_damaged_Diffuse.jpg') }
    u.cracks = { value: surface('road_damaged_nor_gl.jpg', false) }
    shader.vertexShader =
      'varying vec3 surfacePoint;\n' +
      shader.vertexShader.replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nsurfacePoint=(modelMatrix*vec4(transformed,1.)).xyz;',
      )
    shader.fragmentShader =
      'varying vec3 surfacePoint;uniform sampler2D skyline, dirt, cracks;uniform float time;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
 vec2 p=surfacePoint.xz;
 vec2 co=p*.127;
 vec3 baseColor=texture2D(map,co).rgb;
 vec3 chips=texture2D(dirt,p*.089).rgb;
 float spot=texture2D(dirt,p*.046+0.55).r;
 float film=smoothstep(.048,.095,spot*.66+chips.r*.34);
 float rough=clamp(chips.r*12.,.12,1.);
 float yellow=(1.-smoothstep(.054,.076,abs(abs(p.x)-.185)));
 float white=(1.-smoothstep(.06,.1,abs(abs(p.x)-5.)))*step(1.95,mod(p.y,4.));
 float crossing=(1.-smoothstep(1.08,1.18,min(abs(p.y-4.),abs(p.y+15.))))*(1.-smoothstep(.25,.3,abs(fract(p.x)-.5)))*step(abs(p.x),6.5);
 vec3 paint=mix(vec3(.62,.6,.53),vec3(.81,.46,.115),yellow);
 float mask=${lab ? '(1.-smoothstep(.04,.09,abs(abs(p.x)-4.9)))*.7' : 'max(yellow,max(white,crossing))*smoothstep(.022,.116,chips.r)'};
 diffuseColor.rgb=mix(baseColor*${lab ? '1.35' : '0.68'}*(.37+rough),paint*.78,mask)*mix(1.,.53,film);
 `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          'float roughnessFactor=mix(roughness,.29,film);',
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
 vec3 tex=texture2D(normalMap,co).xyz*2.-1.;
 vec3 wear=texture2D(cracks,p*.089).xyz*2.-1.;
 vec2 n=(tex.xy*.45+wear.xy*.51)*(1.-.94*film);
 n+=.002*vec2(sin(p.x*64.+time*4.),cos(p.y*80.+time*4.));
 ${
   lab
     ? ''
     : `
 // Circular wave fronts spread from independent raindrops on puddles.
 vec2 cells=p*2.25;
 vec2 local=fract(cells)-.5;
 float phase=fract(time*1.4+fract(sin(dot(floor(cells),vec2(123.4,93.1)))*3481.3));
 float wave=length(local)-phase*.45;
 float amplitude=(1.-phase)*(1.-smoothstep(.015,.07,abs(wave)));
 n+=film*local*amplitude*sin(wave*79.)*.21;
 `
 }
 vec3 facing=normalize(vec3(n.x,1.,-n.y));
 normal=normalize(mat3(viewMatrix)*facing);
 `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
 vec3 eye=normalize(cameraPosition-surfacePoint);
 vec3 rv=reflect(-eye,facing);
 float spec=pow(1.-clamp(dot(eye,facing),0.,1.),3.);
 vec2 uv=vec2(atan(rv.x,-rv.z)/3.14159+.364,clamp(.37+rv.y*.87,.04,.98));
 vec3 reflected=texture2D(skyline,uv).rgb;
 reflected*=smoothstep(-.1,.4,rv.y)*smoothstep(.53,.96,abs(rv.z));
 ${lab ? 'reflected=vec3(.29,.55,.85)*(.36+.86*step(.76,fract((p.y+rv.z*8.)/7.)));' : ''}
 outgoingLight+=reflected*(.1+.9*spec)*(.048+.285*film);
 #include <opaque_fragment>
 `,
        )
  }
  return material
}
export function ruin(b, height, r) {
  let facade = new T.MeshStandardMaterial({
    map: surface('facade.png'),
    roughness: 0.96,
    color: 0xc9c6c3,
    side: T.DoubleSide,
  })
  for (let y = 0; y < height; y += 12) {
    let section = mesh(
      b,
      new T.PlaneGeometry(10.04, 12),
      facade,
      0,
      y + 6,
      0.02,
    )
    section.receiveShadow = true
    if (r() < 0.5) section.scale.x = -1
    for (let k = 0; k < 4; k++) {
      let z = y + 3 * k + 0.08
      box(b, '#776f64', 0, z, 0.115, 10.05, 0.17, 0.29)
      if (r() < 0.52) {
        let x = (r() - 0.5) * 5
        box(b, '#5e5c59', x, z + 0.02, 0.48, 3.6, 0.16, 0.93)
        for (let j = -5; j <= 5; j++)
          box(b, '#3b342e', x + j * 0.33, z + 0.5, 0.93, 0.027, 0.94, 0.027)
        box(b, '#332d29', x, z + 0.96, 0.93, 3.4, 0.035, 0.04)
      }
    }
  }
  for (let j = 0; j < 15; j++) {
    let x = r() * 9.6 - 4.8
    tube(
      b,
      '#362e28',
      V(x, height - 0.3, 0),
      V(x + r() - 0.5, height + 1.7 * r(), 0.4 * r()),
      0.025,
      0.018,
      4,
    )
  }
  for (let n = 0; n < 5; n++) {
    let x = r() * 9 - 4.5,
      y = 3 * Math.floor((r() * height) / 3)
    for (let i = 0; i < 3; i++)
      box(
        b,
        '#554b45',
        x + i * 0.19,
        y + 1.8,
        0.16,
        0.035,
        2.1,
        0.027,
      ).rotation.z = (r() - 0.5) * 1.4
  }
}
export function yard(scene, b, lab, random) {
  let { x, z, w, h, d } = b
  const map = surface(
    lab ? 'metal_plate_02_Diffuse.jpg' : 'rusty_metal_03_Diffuse.jpg',
  )
  let mat = new T.MeshStandardMaterial({
    map,
    color: lab ? 0x94b3dd : 0xbcc3c7,
    metalness: 0.31,
    roughness: 0.81,
  })
  let obj = mesh(scene, new T.BoxGeometry(w, h - 0.13, d), mat, x, h * 0.5, z)
  obj.castShadow = true
  obj.receiveShadow = true
}
export function shower(scene, lab, w) {
  const r = seeded(515 + w.ch),
    count = lab ? 230 : 1350
  let a = new Float32Array(count * 6),
    speed = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    let j = i * 6
    a[j] = r() * 36 - 18
    a[j + 1] = r() * 17
    a[j + 2] = r() * 62 - 35
    speed[i] = lab ? 0.12 + r() * 0.51 : 9 + r() * 8
  }
  let geo = new T.BufferGeometry(),
    pos = new T.BufferAttribute(a, 3)
  geo.setAttribute('position', pos)
  let mat = new T.LineBasicMaterial({
    transparent: true,
    opacity: lab ? 0.32 : 0.182,
    color: lab ? 0xb6dbff : 0xe6f6ff,
    depthWrite: false,
  })
  let lines = new T.LineSegments(geo, mat)
  lines.frustumCulled = false
  scene.add(lines)
  let last = 0
  return (t, camera) => {
    if (w.free) lines.position.set(camera.position.x, 0, camera.position.z)
    let dt = Math.min(0.09, t - last)
    last = t
    for (let i = 0; i < count; i++) {
      let j = i * 6
      a[j + 1] -= dt * speed[i]
      if (a[j + 1] < 0) {
        a[j + 1] += 17
        a[j] = r() * 36 - 18
      }
      a[j] += dt * 0.46
      a[j + 3] = a[j] - 0.009
      a[j + 4] = a[j + 1] + speed[i] * 0.019
      a[j + 5] = a[j + 2] + 0.006
    }
    pos.needsUpdate = true
  }
}
