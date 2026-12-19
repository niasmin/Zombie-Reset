import * as T from 'three'
import { V, clamp } from './assets.js'

// Keep the scene linear until the final composite. A low-resolution light
// buffer supplies the glare and samples the silhouette of the tree line.
export function film(renderer) {
  if (!renderer.extensions.has('EXT_color_buffer_float')) return null
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const target = (depthBuffer = false) =>
    new T.WebGLRenderTarget(1, 1, { depthBuffer, type: T.HalfFloatType })
  const main = target(true),
    reduced = target(),
    horizontal = target(),
    bloom = target()
  main.samples = 2
  const full = new T.Mesh(new T.PlaneGeometry(2, 2))
  full.frustumCulled = false
  scene.add(full)
  const size = new T.Vector2(),
    delta = new T.Vector2()
  const sun = new T.Vector2(),
    direction = V(Math.sin(0.48), 0.17, -Math.cos(0.48)).normalize()
  const vertexShader =
    'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.0,1.0);}'
  const pass = (fragmentShader, uniforms, toneMapped = false) =>
    new T.ShaderMaterial({
      toneMapped,
      depthTest: false,
      depthWrite: false,
      uniforms,
      vertexShader,
      fragmentShader: 'varying vec2 v;\n' + fragmentShader,
    })
  const source = { value: main.texture },
    pixel = { value: size }
  const filter = pass(
    `
 uniform sampler2D source;
 uniform vec2 pixel;
 void main(){
  vec3 a=texture2D(source,v+pixel).rgb+texture2D(source,v-pixel).rgb;
  vec3 b=texture2D(source,v+vec2(pixel.x,-pixel.y)).rgb+texture2D(source,v+vec2(-pixel.x,pixel.y)).rgb;
  vec3 c=(a+b)*.25;
  float l=dot(c,vec3(.27,.65,.08));
  gl_FragColor=vec4(min(c,vec3(6.))*smoothstep(.45,1.35,l),smoothstep(.26,.9,l));
 }`,
    { source, pixel },
  )
  const blur = pass(
    `
 uniform sampler2D source;
 uniform vec2 d;
 void main(){
  vec4 c=texture2D(source,v)*.227027;
  c+=(texture2D(source,v+1.384615*d)+texture2D(source,v-1.384615*d))*.316216;
  c+=(texture2D(source,v+3.230769*d)+texture2D(source,v-3.230769*d))*.07027;
  gl_FragColor=c;
 }`,
    { source: { value: null }, d: { value: delta } },
  )
  const final = pass(
    `
 uniform sampler2D source,soft,peaks;
 uniform vec2 sun,pixel;
 uniform float glare,clock;
 float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
 void main(){
  vec3 c=texture2D(source,v).rgb;
  vec3 b=texture2D(soft,v).rgb;
  c+=b*.153;
  vec2 dist=sun-v;
  float grain=hash(gl_FragCoord.xy+clock);
  if(glare>.001){
   float shafts=0.;
   vec2 stepToSun=dist*.041;
   vec2 p=v+grain*stepToSun;
   for(int i=0;i<14;i++){
    float l=texture2D(peaks,p).a;
    shafts+=l;
    p+=stepToSun;
   }
   c+=glare*(.0049*shafts+exp(-6.*length(dist))*.126)*vec3(1.,.63,.32);
  }
  float y=dot(c,vec3(.2126,.7152,.0722));
  c=mix(vec3(y),c,.95);
  c*=mix(vec3(.91,.999,1.093),vec3(1.061,1.,.926),smoothstep(.04,.66,y));
  c+=vec3(.002,.005,.007);
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb+=(grain-.5)*.012;
 }`,
    {
      source,
      soft: { value: bloom.texture },
      peaks: { value: reduced.texture },
      pixel,
      sun: { value: sun },
      glare: { value: 0 },
      clock: { value: 0 },
    },
    true,
  )
  const ray = V(),
    forward = V()
  function resize() {
    const w = renderer.domElement.width,
      h = renderer.domElement.height
    main.setSize(w, h)
    size.set(1 / w, 1 / h)
    for (const rt of [reduced, horizontal, bloom])
      rt.setSize(Math.ceil(w / 4), Math.ceil(h / 4))
  }
  function apply(program, rt) {
    full.material = program
    renderer.setRenderTarget(rt)
    renderer.render(scene, camera)
  }
  function draw(world, cam, t) {
    renderer.setRenderTarget(main)
    renderer.clear()
    renderer.render(world, cam)
    apply(filter, reduced)
    delta.set(1.56 / reduced.width, 0)
    blur.uniforms.source.value = reduced.texture
    apply(blur, horizontal)
    delta.set(0, 1.56 / reduced.height)
    blur.uniforms.source.value = horizontal.texture
    apply(blur, bloom)
    ray.copy(cam.position).addScaledVector(direction, 93).project(cam)
    sun.set(ray.x * 0.5 + 0.5, ray.y * 0.5 + 0.5)
    cam.getWorldDirection(forward)
    final.uniforms.glare.value =
      forward.dot(direction) > 0.47
        ? clamp(
            (1.32 - Math.max(Math.abs(ray.x), Math.abs(ray.y))) * 2.75,
            0,
            1,
          )
        : 0
    final.uniforms.clock.value = t % 60
    apply(final, null)
  }
  return { resize, draw }
}
