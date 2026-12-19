import * as T from 'three'
import { tex } from './assets.js'

// The terrain and fortifications are static. Keep their expensive shadow
// map cached and draw a second depth map containing only animated casters.
const actorLayer = 2
export function castActor(root) {
  root.traverse((mesh) => {
    if (mesh.isMesh) {
      mesh.castShadow = false
      if (mesh.isSkinnedMesh || mesh.geometry.attributes.position.count > 160)
        mesh.layers.enable(actorLayer)
    }
  })
}
export function actorShadows(renderer, scene) {
  const sun = scene.children.find((o) => o.isDirectionalLight && o.castShadow)
  if (!sun) return
  const camera = new T.OrthographicCamera(-47, 47, 21, -21, 1, 160)
  camera.position.copy(sun.position)
  camera.lookAt(sun.target.position)
  camera.updateMatrixWorld()
  camera.layers.set(actorLayer)
  const matrix = new T.Matrix4().multiplyMatrices(
    camera.projectionMatrix,
    camera.matrixWorldInverse,
  )
  const w = 1536,
    h = 768
  const depth = new T.DepthTexture(w, h)
  depth.compareFunction = T.LessEqualCompare
  depth.minFilter = depth.magFilter = T.LinearFilter
  const target = new T.WebGLRenderTarget(w, h, {
    depthTexture: depth,
    format: T.RedFormat,
  })
  const pass = new T.MeshDepthMaterial({
    side: T.DoubleSide,
    colorWrite: false,
  })
  const receivers = new Set(
    ['dirt', 'timber', 'deck', 'cast', 'iron', 'hide'].map(tex),
  )
  const materials = new Set()
  for (const o of scene.children) {
    const m = o.material
    if (m?.isMeshStandardMaterial && receivers.has(m.map)) materials.add(m)
  }
  for (const m of materials) {
    const base = m.onBeforeCompile
    const key = m.customProgramCacheKey()
    m.customProgramCacheKey = () => key + '+dynamicSun'
    m.onBeforeCompile = function (shader, gl) {
      base.call(this, shader, gl)
      shader.uniforms.actorDepth = { value: depth }
      shader.uniforms.fromSun = { value: matrix }
      shader.vertexShader =
        'uniform mat4 fromSun; varying vec3 lightSpace;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
    #include <project_vertex>
    vec4 local=vec4(transformed,1.);
    #ifdef USE_INSTANCING
     local=instanceMatrix*local;
    #endif
    lightSpace=(fromSun*modelMatrix*local).xyz*.5+.5;`,
        )
      shader.fragmentShader =
        'uniform highp sampler2DShadow actorDepth; varying vec3 lightSpace;\n' +
        shader.fragmentShader.replace(
          '#include <lights_fragment_end>',
          `
    #include <lights_fragment_end>
    // Hardware bilinear comparisons follow the moving silhouette. The
    // bias is about four centimetres along the light ray.
    if(all(lessThan(abs(lightSpace.xy-.5),vec2(.499)))){
     vec3 uvz=lightSpace-vec3(0.,0.,.00025);
     vec2 d=vec2(.55/1536.,.55/768.);
     float sunlit=.25*(texture(actorDepth,uvz+vec3( d.x, d.y,0.))+
                       texture(actorDepth,uvz+vec3(-d.x, d.y,0.))+
                       texture(actorDepth,uvz+vec3(-d.x,-d.y,0.))+
                       texture(actorDepth,uvz+vec3( d.x,-d.y,0.)));
     reflectedLight.directDiffuse*=mix(.24,1.,sunlit);
     reflectedLight.directSpecular*=mix(.25,1.,sunlit);
    }`,
        )
    }
  }
  return () => {
    const background = scene.background
    const shadow = renderer.shadowMap.enabled
    const original = renderer.getRenderTarget()
    scene.overrideMaterial = pass
    scene.background = null
    renderer.shadowMap.enabled = false
    renderer.setRenderTarget(target)
    renderer.clearDepth()
    renderer.render(scene, camera)
    renderer.setRenderTarget(original)
    renderer.shadowMap.enabled = shadow
    scene.background = background
    scene.overrideMaterial = null
  }
}
