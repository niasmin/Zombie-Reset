import { roadsideFires } from './smoke.js'
import * as T from 'three'
import {
  V,
  PI,
  group,
  mesh,
  clamp,
  rng,
  tex,
  radial,
  material,
  canvasTexture,
} from './assets.js'
const heading = 0.48,
  sunDir = V(Math.sin(heading), 0.39, -Math.cos(heading)).normalize()
export function atmosphere(scene, low) {
  const skyMap = tex('sky')
  scene.background = new T.Color(0x8e9aaa)
  scene.fog = new T.FogExp2(0xa69d91, 0.0195)
  const sky = mesh(
    scene,
    new T.SphereGeometry(165, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { map: { value: skyMap }, sun: { value: sunDir } },
      vertexShader: `varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 ray;uniform sampler2D map;uniform vec3 sun;
   void main(){
    vec3 p=normalize(ray);
    vec2 uv=vec2(.601+(atan(p.x,-p.z)-.48)/6.2831853,clamp(.47+asin(p.y)/3.14159,.08,.98));
    vec3 col=texture2D(map,uv).rgb;
    float halo=dot(p,normalize(vec3(sun.x,.13,sun.z)));
    float haze=exp(-max(0.,p.y)*5.4);
    col*=vec3(.88,.93,1.03);
    col=mix(col,vec3(.74,.52,.35),haze*.46);
    col+=vec3(1.,.53,.19)*(pow(max(halo,0.),9.)*.36+pow(max(halo,0.),240.)*2.4);
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }`,
    }),
  )
  sky.renderOrder = -50
  sky.castShadow = sky.receiveShadow = false
  const hemi = new T.HemisphereLight(0xfff4e4, 0xa8a1a0, 1.42)
  const sun = new T.DirectionalLight(0xffddab, 4.5)
  sun.castShadow = true
  sun.position.copy(sunDir).multiplyScalar(87)
  Object.assign(sun.shadow.camera, {
    left: -32,
    right: 32,
    bottom: -26,
    top: 26,
    near: 1,
    far: 160,
  })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.setScalar(low ? 1024 : 2048)
  sun.shadow.normalBias = 0.023
  sun.shadow.bias = -0.00018
  sun.shadow.radius = 1.25
  const fill = new T.DirectionalLight(0xaaccff, 0.68)
  fill.position.set(-5, 9, 6)
  scene.add(hemi, sun, sun.target, fill)
  const env = skyMap.clone()
  env.mapping = T.EquirectangularReflectionMapping
  env.needsUpdate = true
  scene.environment = env
  scene.environmentIntensity = 0.38
  const haloTex = radial([
    [0, '#fff'],
    [0.12, '#ffeeb279'],
    [0.46, '#ffdda72b'],
    [1, '#ffb06000'],
  ])
  const glow = (parent, x, y, z, size, color, opacity = 0.5) => {
    const o = new T.Sprite(
      new T.SpriteMaterial({
        map: haloTex,
        color,
        opacity,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    )
    o.scale.setScalar(size)
    o.position.set(x, y, z)
    parent.add(o)
    return o
  }
  const dustR = rng(43),
    dust = new T.BufferGeometry(),
    dustPos = []
  for (let i = 0; i < 930; i++)
    dustPos.push(dustR() * 44 - 22, 0.1 + dustR() ** 2 * 9, dustR() * 44 - 22)
  dust.setAttribute('position', new T.Float32BufferAttribute(dustPos, 3))
  const flecks = new T.Points(
    dust,
    new T.PointsMaterial({
      size: 0.034,
      map: haloTex,
      transparent: true,
      color: 0xffe8ab,
      opacity: 0.83,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  scene.add(flecks)
  const fogTex = canvasTexture(256, 128, (c, w, h) => {
    for (let i = 0; i < 135; i++) {
      const x = 128 + (dustR() - 0.5) * 181,
        y = 64 + (dustR() - 0.5) * 52
      const grad = c.createRadialGradient(x, y, 0, x, y, dustR() * 19 + 18)
      grad.addColorStop(0, '#fef9ef38')
      grad.addColorStop(1, '#fff0')
      c.fillStyle = grad
      c.fillRect(0, 0, w, h)
    }
  })
  const layers = []
  for (let i = 0; i < 30; i++) {
    let a = (PI * i) / 15,
      d = 30 + dustR() * 24
    const o = new T.Sprite(
      new T.SpriteMaterial({
        map: fogTex,
        opacity: 0.13 + dustR() * 0.14,
        transparent: true,
        depthWrite: false,
        color: 0xffdec2,
        fog: false,
      }),
    )
    o.position.set(Math.cos(a) * d, dustR() * 4 + 0.5, Math.sin(a) * d)
    o.scale.set(30, 7, 1)
    scene.add(o)
    layers.push([o, o.position.x])
  }
  return {
    glow,
    sun,
    update(t, camera) {
      sky.position.copy(camera.position)
      flecks.position.set(
        Math.sin(t * 0.27) * 2,
        0.38 * Math.sin(t * 0.51),
        -0.85 * Math.cos(t * 0.34),
      )
      layers.forEach(
        ([o, x], i) => (o.position.x = x + Math.sin(0.073 * t + i) * 6),
      )
    },
  }
}
export function earth(scene) {
  // Broad baked contact patches anchor each static prop. The same 96 m
  // coordinate system is used in the footpath and puddle shader below.
  let paint
  const ao = canvasTexture(1024, 1024, (c, w, h) => {
    c.fillStyle = '#fff'
    c.fillRect(0, 0, w, h)
    c.translate(512, 512)
    c.scale(1024 / 96, 1024 / 96)
    paint = (x, z, w, d, strength = 0.68, yaw = 0) => {
      c.save()
      c.translate(x, z)
      c.rotate(-yaw)
      c.scale(w, d)
      const g = c.createRadialGradient(0, 0, 0.08, 0, 0, 0.78)
      g.addColorStop(0, 'rgba(0,0,0,' + strength + ')')
      g.addColorStop(0.54, 'rgba(0,0,0,' + strength * 0.56 + ')')
      g.addColorStop(1, 'rgba(0,0,0,0)')
      c.fillStyle = g
      c.fillRect(-1, -1, 2, 2)
      c.restore()
    }
  })
  ao.colorSpace = T.NoColorSpace
  ao.flipY = false
  const ground = material('dirt', 0xffffff)
  ground.customProgramCacheKey = () => 'OutpostTerrain'
  ground.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      aoField: { value: ao },
      track: { value: tex('track') },
      trackN: { value: tex('track-n') },
      moss: { value: tex('moss') },
      leaf: { value: tex('leaf') },
      skyMap: { value: tex('sky') },
    })
    shader.vertexShader =
      'varying vec3 groundPoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ngroundPoint=(modelMatrix*vec4(position,1.)).xyz;',
      )
    shader.fragmentShader =
      'varying vec3 groundPoint; uniform sampler2D aoField,track,trackN,moss,leaf,skyMap;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
    vec2 p=groundPoint.xz;
    float edge=max(abs(p.x),abs(p.y));
    vec2 uv=p*.233;
    float noiseField=texture2D(track,p*.029).r;
    float variation=texture2D(map,p*.058).g;
    vec3 rubble=texture2D(track,uv*1.26).rgb;
    vec3 base=texture2D(map,uv).rgb;
    float trail=1.-smoothstep(.7,3.7,min(abs(p.x),abs(p.y))+noiseField*1.2-variation*3.);
    trail=max(trail,1.-smoothstep(.5,2.4,abs(edge-11.)+noiseField*.9-variation*2.));
    float meadow=smoothstep(16.,23.,edge+noiseField*2.-variation*4.);
    float f=clamp(trail*(.38+rubble.g)*.97,0.,.9);
    vec3 dirt=mix(base*.84,rubble*vec3(.43,.38,.34),f);
    vec3 leaves=texture2D(leaf,uv*.67).rgb;
    vec3 grass=texture2D(moss,uv*.6).rgb;
    dirt=mix(dirt,mix(grass*.86,leaves*1.7,smoothstep(.095,.39,noiseField)),meadow*(1.-.58*trail));
    // Worn ring road under the abandoned vehicles.
    float road=abs(edge-27.);
    float asphalt=1.-smoothstep(2.,3.65,road+noiseField*3.-variation*4.);
    vec3 grit=mix(rubble*.35,base*.47,.34)*vec3(.75,.89,1.);
    float paint=1.-smoothstep(.047,.084,abs(road-.13)+base.r*.107);
    grit=mix(grit,vec3(.65,.39,.09),paint*smoothstep(.16,.36,noiseField)*.61);
    dirt=mix(dirt,grit,asphalt);
    float leafPatch=smoothstep(.28,.64,noiseField-variation*.72);
    dirt=mix(dirt,leaves*1.12,leafPatch*(1.-asphalt)*(.83-.54*trail));
    float water=smoothstep(.505,.659,noiseField*.62+variation*1.84+base.r*.13)*(1.-meadow+.44*asphalt);
    float contact=texture2D(aoField,clamp(p/96.+.5,.003,.997)).r;
    water*=contact;
    diffuseColor.rgb=dirt*(.73+noiseField*.68)*mix(1.,.39,water)*mix(.21,1.,contact);
   `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          'float roughnessFactor=mix(.89,.23,water);',
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
    vec2 slope=mix(texture2D(normalMap,uv).xy,texture2D(trackN,uv*1.26).xy,f)-.5;
    slope*=mix(1.6,.08,water);
    vec3 n=normalize(vec3(slope.x,1.,-slope.y));
    normal=normalize(mat3(viewMatrix)*n);
   `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
    vec3 rv=reflect(normalize(groundPoint-cameraPosition),n);
    vec2 suv=vec2(.525+atan(rv.x,-rv.z)/6.2831853,.48+asin(rv.y)*.318);
    outgoingLight+=texture2D(skyMap,suv).rgb*water*contact*.28*pow(1.-abs(rv.y),2.);
    #include <opaque_fragment>
   `,
        )
  }
  const geo = new T.PlaneGeometry(235, 235, 66, 66).rotateX(-PI / 2)
  const pts = geo.attributes.position
  for (let i = 0; i < pts.count; i++) {
    let x = pts.getX(i),
      z = pts.getZ(i)
    let h = clamp((Math.max(Math.abs(x), Math.abs(z)) - 46) / 44, 0, 1)
    pts.setY(
      i,
      h *
        (5 +
          3 * Math.sin(x * 0.13) +
          5 * Math.sin(z * 0.081) +
          2 * Math.sin(x * 0.39 + z * 0.08)),
    )
  }
  geo.computeVertexNormals()
  mesh(scene, geo, ground).castShadow = false
  return paint
}
export function wilderness(scene, scenery, contact, low) {
  const r = rng(9943),
    root = scenery.mount
  const prop = scenery.prop.bind(scenery, root)
  const clock = { value: 0 }
  roadsideFires(scene, clock, low)
  const bend = (m, strength) => {
    m.customProgramCacheKey = () => 'wind' + strength
    m.onBeforeCompile = (s) => {
      s.uniforms.elapsed = clock
      s.vertexShader =
        'uniform float elapsed;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `
     #include <begin_vertex>
     #ifdef USE_INSTANCING
     vec3 seed=instanceMatrix[3].xyz;
     transformed.x+=sin(elapsed*1.53+seed.x*.32+seed.z*.26)*position.y*${strength.toFixed(4)};
     #endif
    `,
        )
    }
  }
  // The far canopy uses orthographic bakes of three different multi-million
  // triangle firs. Nearby pines have tapered trunks and layered branch whorls.
  const trees = [0, 1, 2].map((i) => {
    let m = new T.MeshBasicMaterial({
      map: tex('fir' + i),
      alphaTest: 0.395,
      side: T.DoubleSide,
      color: 0xacaea0,
    })
    bend(m, 0.005)
    return m
  })
  const crown = new T.PlaneGeometry(0.417, 1).translate(0, 0.5, 0)
  for (let i = 0; i < 290; i++) {
    const a = r() * PI * 2,
      d = 38 + r() * 52
    let x = d * Math.sin(a),
      z = d * Math.cos(a),
      h = 8 + r() ** 1.4 * 20
    let o = mesh(root, crown, trees[i % 3], x, -0.21, z)
    o.scale.set(h * (0.8 + r() * 0.55), h, 1)
    o.rotation.y = a + 0.68 * (r() - 0.5)
    o.castShadow = false
  }
  const bark = material('bark', 0xb4a89a),
    spruce = new T.MeshStandardMaterial({
      map: tex('sprig'),
      side: T.DoubleSide,
      alphaTest: 0.27,
      color: 0x959e76,
    })
  bend(spruce, 0.016)
  const stalk = new T.CylinderGeometry(0.019, 0.3, 1, 9, 7, true).translate(
    0,
    0.5,
    0,
  )
  const trunkPos = stalk.attributes.position
  for (let i = 0; i < trunkPos.count; i++) {
    const y = trunkPos.getY(i)
    trunkPos.setX(i, trunkPos.getX(i) + Math.sin(y * 9) * 0.09)
    trunkPos.setZ(i, trunkPos.getZ(i) + y * y * 0.6)
  }
  const branch = new T.PlaneGeometry(1, 1, 4, 5)
  const pos = branch.attributes.position,
    uv = branch.attributes.uv
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i) + 0.5
    pos.setXYZ(i, x, y, 0.35 * x * x - 0.16 * Math.sin(y * PI))
    uv.setXY(i, 0.3 + x * 0.35, 0.203 + y * 0.385)
  }
  branch.computeVertexNormals()
  for (let i = 0; i < 46; i++) {
    const a = i * 2.4,
      d = 27 + r() * 23,
      x = Math.sin(a) * d,
      z = Math.cos(a) * d
    if (Math.max(Math.abs(x), Math.abs(z)) < 24) continue
    let h = 8 + r() * 10
    let trunk = group(root, x, -0.16, z, a)
    mesh(trunk, stalk, bark).scale.y = h
    contact(x, z, 3.4, 3.4)
    for (let j = 0; j < 32; j++) {
      let t = j / 32,
        Y = h * (0.32 + t * 0.66),
        L = (0.9 + 1.2 * (1 - t)) * (0.88 + r() * 0.68)
      let b = mesh(trunk, branch, spruce, 0, Y, 0.6 * (Y / h) ** 2)
      b.rotation.order = 'YXZ'
      b.rotation.set(1.94 - 0.91 * t + r() * 0.52, j * 2.39, 0.22 * (r() - 0.5))
      b.scale.set(L * 0.95, L, L)
      b.castShadow = !low
    }
  }
  for (let [i, x, z, s, a] of [
    ['A', -31, -46, 0.4, 0.21],
    ['B', -9, -59, 0.38, -0.23],
    ['C', 36, -51, 0.25, -0.39],
    ['B', 53, -21, 0.33, 0.23],
    ['C', 55, 26, 0.39, -0.12],
    ['A', 22, 52, 0.44, 0.19],
    ['B', -28, 56, 0.33, 0.23],
    ['A', -55, 19, 0.34, -0.33],
    ['C', -58, -26, 0.29, 0.4],
  ]) {
    const o = prop('tower' + i, x, -0.42, z, a, s)
    o.traverse((t) => {
      if (t.isMesh) t.castShadow = false
    })
  }
  for (let i = 0; i < 27; i++) {
    let a = i * 2.41,
      d = 37 + r() * 20
    const x = Math.sin(a) * d,
      z = Math.cos(a) * d
    prop('ruin', x, -0.35, z, a, 0.38 + r() * 0.28, i % 3)
  }
  for (let [x, z, a] of [
    [-8, -27, 1.1],
    [28, -5, 2.35],
    [-26, 12, -1.8],
    [10, 31, 0.86],
    [-20, -33, 0.46],
    [33, 22, 2.14],
  ]) {
    prop('car', x, 0, z, a)
    contact(x, z, 2.6, 5, 0.89, a)
    prop('tyre', x + 1.71, 0.015, z + 0.7, a)
  }
  for (let i = 0; i < 18; i++) {
    const a = i * 2.34,
      d = 26 + r() * 15,
      x = d * Math.sin(a),
      z = d * Math.cos(a)
    if (Math.max(Math.abs(x), Math.abs(z)) < 21) continue
    prop('log', x, -0.16, z, a, r() * 0.4 + 0.42)
  }
  // Grass blades are full geometry up close. Small clumps share an instanced draw.
  let detail = scenery.source('grass', 0).getObjectByProperty('isMesh', true)
  bend(detail.material, 0.14)
  for (let i = 0; i < (low ? 736 : 2050); i++) {
    let x = 0,
      z = 0
    if (i % 5) {
      const a = r() * 2 * PI,
        d = 19 + r() * 22
      x = Math.cos(a) * d
      z = Math.sin(a) * d
      if (Math.max(Math.abs(x), Math.abs(z)) < 17.3) continue
    } else {
      x = (r() - 0.5) * 27
      z = (r() - 0.5) * 27
      if (
        Math.min(Math.abs(x), Math.abs(z)) < 2 ||
        Math.max(Math.abs(x), Math.abs(z)) < 8
      )
        continue
    }
    const outside = Math.max(Math.abs(x), Math.abs(z)) > 17
    let s = (outside ? 1.35 : 0.63) * (0.75 + r() * 1.9)
    let o = prop('grass', x, -0.01, z, r() * PI * 2, s * 3.8, 0)
    o.traverse((m) => (m.castShadow = false))
    if (i % 6 === 0)
      prop('weed', x + 0.23, 0, z - 0.15, r() * PI * 2, s * 1.71, 6)
    if (outside && i % 26 === 0) {
      let bush = prop('brush', x, -0.05, z, r() * PI * 2, 0.78 + r() * 1.56)
      if (low) bush.traverse((o) => (o.castShadow = false))
      contact(x, z, 1.2, 1.2, 0.47)
    }
  }
  const sedge = new T.MeshLambertMaterial({
    side: T.DoubleSide,
    vertexColors: true,
  })
  bend(sedge, 0.117)
  // Asymmetric blades with a crease, arched tip, self-shadowing at the root.
  const blades = new T.BufferGeometry(),
    xyz = [],
    colour = [],
    faces = []
  for (let j = 0; j < (low ? 18 : 29); j++) {
    let a = r() * 6.28,
      d = 0.39 * r(),
      x = d * Math.cos(a),
      z = d * Math.sin(a)
    let h = 0.16 + r() * 0.37 - d * 0.21,
      width = 0.012 + r() * 0.015,
      b = r() * 6.28
    const color = new T.Color().setHSL(
      0.115 + r() * 0.081,
      0.25 + r() * 0.37,
      0.28 + r() * 0.28,
      T.SRGBColorSpace,
    )
    const start = xyz.length / 3
    for (let k = 0; k < 5; k++) {
      const m = [0, 0, 0.62, 0.62, 1][k],
        l = (k === 4 ? 0 : k % 2 ? 1 : -1) * width * (1 - m * 0.48)
      xyz.push(
        x + Math.cos(b) * l + Math.cos(a) * m * m * d * 0.82,
        h * m,
        z + Math.sin(b) * l + Math.sin(a) * m * m * d * 0.82,
      )
      let f = 0.18 + m * 1.14
      colour.push(color.r * f, color.g * f, color.b * f)
    }
    for (let i of [0, 1, 2, 2, 1, 3, 2, 3, 4]) faces.push(start + i)
  }
  blades.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  blades.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  blades.setIndex(faces)
  blades.computeVertexNormals()
  for (let i = 0; i < (low ? 610 : 1990); i++) {
    let x = (r() - 0.5) * 82,
      z = (r() - 0.5) * 82
    if (i % 6 === 0) {
      x = (r() - 0.5) * 27
      z = (r() - 0.5) * 27
    }
    const d = Math.max(Math.abs(x), Math.abs(z))
    let size = 0.48 + r() ** 1.4 * 1.18
    if (d < 17) {
      if (d < 5.5 || Math.min(Math.abs(x), Math.abs(z)) < 2.5) continue
      size *= d > 12 ? 0.62 : 0.38
    } else if (Math.abs(d - 27) < 2.6 || d < 17.7) continue
    else size *= 1.06 + 0.28 * Math.cos(x * 0.82 + z * 0.35)
    for (let j = 0; j < (low ? 2 : 3); j++) {
      const q = mesh(
        root,
        blades,
        sedge,
        x + (r() - 0.5) * 1.38,
        -0.016,
        z + (r() - 0.5) * 1.38,
      )
      q.rotation.y = r() * PI * 2
      q.scale.setScalar(size * (0.6 + r() * 0.6))
      q.castShadow = false
    }
    contact(x, z, size * 1.86, size * 1.64, 0.43)
  }
  return (t) => (clock.value = t)
}
