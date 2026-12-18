import * as T from 'three'
import {mesh,V,PI,group,material,canvasTexture,rng} from './assets.js'
import {t} from './language.js'
import {basis} from './pose.js'
function turned(parent,m,profile,sides=36){
 const points=profile.map(([r,y])=>new T.Vector2(r,y))
 return mesh(parent,new T.LatheGeometry(points,sides),m)
}
const steel=()=>material('steel',0x58616b,{side:T.DoubleSide,metalness:.68,roughness:.38})
export function magazine(gun){
 const shell=steel(),trim=material('steel',0x313a43,{metalness:.46,roughness:.57})
 const root=group(gun,0,-.115,-.108)
 root.rotation.x=PI/2
 turned(root,trim,[[0,-.045],[.038,-.046],[.051,-.044],[.057,-.038],[.061,-.035],[.061,.025],[.06,.032],[.056,.034],[.054,.038],[0,.038]],36)
 for(let s of [-1,1]){
  const lip=group(root)
  if(s<0)lip.rotation.x=PI
  turned(lip,shell,[[.061,.023],[.0625,.026],[.0625,.033],[.06,.037],[.053,.038],[.052,.036],[.051,.032],[.038,.032],[.036,.041],[.025,.042],[.024,.039],[.008,.039],[.007,.046],[0,.046]],36)
 }
 const g=new T.TorusGeometry(.061,.0018,4,32)
 for(let j=0;j<5;j++)mesh(root,g,shell,0,-.021+.009*j,0).rotation.x=PI/2
 return root
}
function watchFace(){
 const paint=(c,w,h)=>{
  c.save()
  c.fillStyle='#0e181a';c.fillRect(0,0,w,h)
  c.translate(192,192)
  for(let i=0;i<60;i++){
   c.save();c.rotate(i*PI/30)
   c.fillStyle=i%5?'#76897f':'#eed38e'
   c.fillRect(-3,-178,6,i%5?8:21)
   c.restore()
  }
  c.textAlign='center'
  c.fillStyle='#abb4a6';c.font='bold 22px Local,sans-serif'
  c.fillText(t.fortification.toUpperCase(),0,-81)
  c.fillStyle='#ffc071';c.font='bold 80px monospace'
  c.fillText('07',0,102)
  c.save();c.rotate(.78);c.fillStyle='#eef9d3';c.fillRect(-6,-127,12,145);c.restore()
  c.rotate(-1.41);c.fillRect(-7,-80,14,92)
  c.rotate(3.42);c.fillStyle='#ff6022';c.fillRect(-2,-151,4,175)
  c.beginPath();c.arc(0,0,12,0,2*PI);c.fill()
  c.restore()
 }
 const map=canvasTexture(384,384,paint)
 document.addEventListener('outpost-language',()=>{
  paint(map.image.getContext('2d'),384,384)
  map.needsUpdate=true
 })
 return map
}
// Cuffs follow the actual forearm basis, including wrist roll during reload.
export function wristGear(parent){
 const strap=material('hide',0x5f6152,{side:T.DoubleSide})
 const bezel=steel()
 const dial=new T.MeshStandardMaterial({map:watchFace(),roughness:.27,emissive:0x171a18})
 const straps=[]
 for(let side of ['Left','Right']){
  let root=group(parent),s=side==='Left'?1:-1
  const cuff=turned(root,strap,[[.027,-.035],[.052,-.039],[.057,-.032],[.055,-.025],[.053,-.024],[.052,-.01],[.051,.004],[.047,.012],[.046,.023],[.042,.026],[.038,.023],[.031,.016]],24)
  cuff.scale.z=.84
  for(let i of [-1,1]){
   const trim=turned(root,bezel,[[.052,-.001],[.054,0],[.053,.0015]],24)
   trim.scale.z=.84;trim.position.y=-.014+i*.01
  }
  const face=group(root,0,-.011,-.044)
  face.rotation.x=-PI/2
  if(s>0){
   turned(face,bezel,[[0,-.006],[.024,-.006],[.027,-.003],[.028,.003],[.028,.006],[.025,.009],[.022,.009],[.021,.006],[.02,.004]],40)
   let glass=mesh(face,new T.CircleGeometry(.022,40),dial,0,.006,0)
   glass.rotation.x=-PI*.5;glass.rotation.z=.78
  }
  straps.push({root,side,s})
 }
 return rig=>{
  for(let {root,side,s} of straps){
   const wrist=rig.pos[side+'Hand'],elbow=rig.pos[side+'ForeArm']
   root.position.copy(wrist).lerp(elbow,.103)
   const v=wrist.clone().sub(elbow).normalize()
   const right=V().crossVectors(v,V(-s*.77,.85,-.55)).normalize()
   const normal=V().crossVectors(right,v).normalize()
   root.quaternion.copy(basis(normal.negate(),v))
  }
 }
}

// Turned steel canister with a rolled seam, stamped lever and a pull ring.
export function fragmentation(parent){
 const g=group(parent)
 const enamel=material('steel',0x788144,{roughness:.6,metalness:.31})
 const edge=steel(),band=material('cast',0xf6b936)
 turned(g,enamel,[[0,-.042],[.018,-.042],[.026,-.037],[.035,-.028],[.039,-.013],[.039,.008],[.035,.024],[.026,.033],[.014,.037],[0,.037]])
 turned(g,band,[[.038,.014],[.037,.018]])
 turned(g,edge,[[.041,-.002],[.041,.001],[.039,.003]])
 turned(g,edge,[[.013,.035],[.015,.039],[.015,.043],[.011,.044],[.011,.057],[0,.058]])
 const p=new T.Shape()
 p.moveTo(-.022,.061)
 for(const [x,y] of [[.024,.061],[.044,.026],[.047,-.028],[.043,-.029],[.04,.024],[.022,.057],[-.022,.057]])p.lineTo(x,y)
 p.closePath()
 mesh(g,new T.ExtrudeGeometry(p,{depth:.014,bevelEnabled:true,bevelThickness:.0006,bevelSize:.0006,bevelSegments:2}),edge,0,0,-.007)
 const ring=mesh(g,new T.TorusGeometry(.018,.0014,6,40),steel(),-.026,.039,-.013)
 ring.rotation.y=.69
 return g
}
