import * as T from 'three'
import { canvasTexture, rng } from './assets.js'

// Smoke rises quickly at the heat source. The prevailing breeze takes
// over as it cools and disperses between the buildings. Each column is
// one draw call, animated in the vertex shader using simulation time.
export function roadsideFires(scene, time, low) {
  const rand = rng(9902)
  const density = canvasTexture(192, 192, (c) => {
    for (let i = 0; i < 189; i++) {
      const a = rand() * Math.PI * 2,
        r = rand() ** 0.51 * 65
      const x = 96 + Math.cos(a) * r,
        y = 96 + Math.sin(a) * r
      const size = 5 + rand() * 22
      const g = c.createRadialGradient(x, y, 0, x, y, size)
      g.addColorStop(0, 'rgba(255,255,255,' + (0.55 - 0.0068 * r) + ')')
      g.addColorStop(1, '#fff0')
      c.fillStyle = g
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
  })
  const count = low ? 13 : 21
  const geo = new T.BufferGeometry()
  const vertices = [],
    seeds = [],
    index = []
  for (let i = 0; i < count + 6; i++) {
    const k = vertices.length / 3
    const flame = i >= count
    const phase = flame ? (i - count) / 6 : i / count
    const seed = rand() * 6.283
    for (const [x, y] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      vertices.push(x, y, 0)
      seeds.push(phase, seed, flame ? 1 : 0)
    }
    index.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('packet', new T.Float32BufferAttribute(seeds, 3))
  geo.setIndex(index)
  geo.boundingSphere = new T.Sphere(new T.Vector3(4, 9, 0), 18)
  const material = new T.ShaderMaterial({
    uniforms: { density: { value: density }, seconds: time },
    transparent: true,
    depthWrite: false,
    vertexShader: `
   uniform float seconds;
   attribute vec3 packet;
   varying vec2 texCoord;
   varying vec4 shade;
   void main(){
    float seed=packet.y;
    bool flame=packet.z>.5;
    float t=fract(packet.x+seconds*(flame?1.24:.064)+modelMatrix[3].x*.021);
    float a=seed+t*(flame?.65:1.63);
    mat2 turn=mat2(cos(a),-sin(a),sin(a),cos(a));
    vec2 local=turn*position.xy;
    vec3 p;
    float size;
    if(flame){
     p=vec3(.29*cos(seed)+.13*t,1.53*t+.36,.33*sin(seed));
     size=(.82-.53*t)*(.94+.24*sin(seed+seconds*14.));
     local.y*=1.6;
     shade=vec4(mix(vec3(3.2,.68,.062),vec3(1.18,.065,.012),t),.73*sin(t*3.14159));
    }else{
     p=vec3(8.2*t*t+sin(seed+3.1*t)*(.24+1.38*t),1.15+19.*t,1.13*t*cos(a));
     size=1.32+6.9*t;
     shade=vec4(mix(vec3(.023,.017,.014),vec3(.219,.214,.21),t),.54*(1.-smoothstep(.04,1.,t)));
    }
    vec4 v=modelViewMatrix*vec4(p,1.);
    shade.a*=1.-.82*smoothstep(28.,74.,length(v.xyz));
    v.xy+=local*size;
    gl_Position=projectionMatrix*v;
    texCoord=.5+.5*position.xy;
   }`,
    fragmentShader: `
   uniform sampler2D density;
   varying vec2 texCoord;
   varying vec4 shade;
   void main(){
    gl_FragColor=vec4(shade.rgb,shade.a*texture2D(density,texCoord).a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,
  })
  for (const [x, z] of [
    [-19.18, -31.68],
    [34.22, 21.25],
  ]) {
    const column = new T.Mesh(geo, material)
    column.position.set(x, 0, z)
    scene.add(column)
  }
}
