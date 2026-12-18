import * as T from 'three'
import {V,radial,canvasTexture,mesh,group,rng,PI,clamp} from './assets.js'
import {fragmentation} from './gear.js'

function makePlume(r){
 return canvasTexture(192,192,(c,w,h)=>{
  for(let i=0;i<288;i++){
   let a=r()*6.28,d=r()**.59*65,x=96+Math.cos(a)*d,y=96+Math.sin(a)*d
   const g=c.createRadialGradient(x,y,0,x,y,8+r()*22)
   g.addColorStop(0,'rgba(239,238,233,'+(.48-d*.006)+')')
   g.addColorStop(1,'#fff0')
   c.fillStyle=g;c.fillRect(x-31,y-31,62,62)
  }
 })
}
function star(r){
 return canvasTexture(192,192,(c)=>{
  c.translate(96,96)
  const g=c.createRadialGradient(0,0,3,0,0,96)
  g.addColorStop(0,'#fff');g.addColorStop(.18,'#ffe6aaff')
  g.addColorStop(.32,'#ffb63bcd');g.addColorStop(1,'#ff752400')
  c.fillStyle=g
  for(let i=0;i<23;i++){
   c.rotate(r()*6.28)
   c.beginPath();c.moveTo(-5,-3);c.lineTo(i%3===0?94:24+r()*64,0);c.lineTo(-7,6+r()*6);c.fill()
  }
  c.globalAlpha=.38;c.fillRect(-96,-96,192,192)
 })
}
const add=T.AdditiveBlending
export function effects(scene,hands,low){
 const r=rng(3367),cloud=makePlume(r),flash=star(r)
 const fire=radial([[0,'#fff'],[.17,'#ffffd6'],[.49,'#ff901db3'],[1,'#ff1c0000']])
 const ember=radial([[0,'#fff'],[.46,'#ffae48d2'],[1,'#ff642d00']])
 const soft=radial([[0,'#fff'],[.35,'#ffffff81'],[1,'#fff0']])
 const stain=radial([[0,'#361f1e'],[.52,'#492624c4'],[1,'#4a272100']])
 const root=group(scene),active=[],spares=[]
 const blastLight=new T.PointLight(0xff9337,0,14,1.8)
 if(!low)scene.add(blastLight)
 const ordnance=fragmentation(root);ordnance.visible=false
 const bombs=new Map()
 function billboard(parent,map,blending){
  const sprite=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,blending,toneMapped:false}))
  sprite.frustumCulled=true
  parent.add(sprite)
  return sprite
 }
 const muzzle=billboard(hands.scene,flash,add)
 muzzle.visible=false
 let show=-1
 const hide=(x)=>{x.obj.visible=false;spares.push(x.obj)}
 function spawn(map,origin,tint,size,end,life,v=V(),gravity=0,opacity=1,glow=false,spin=0,stretch=1){
  if(active.length>(low?125:320)){
   if(size<.32)return
   hide(active.shift())
  }
  const obj=spares.pop()||billboard(root,map,T.NormalBlending)
  obj.position.copy(origin);obj.visible=true
  obj.material.color.set(tint)
  obj.material.map=map;obj.material.blending=glow?add:T.NormalBlending
  obj.material.rotation=r()*PI*2;obj.material.opacity=opacity
  obj.scale.set(size,size*stretch,1)
  active.push({obj,v,size,end,life,gravity,opacity,age:0,spin,stretch})
 }
 const casings=[],casingGeo=new T.LatheGeometry([[.001,0],[.005,0],[.005,.002],[.004,.003],[.005,.005],[.005,.026],[.003,.031],[.003,.035]].map(p=>new T.Vector2(...p)),9)
 const brass=new T.MeshStandardMaterial({color:0xd8a657,metalness:.76,roughness:.27,side:T.DoubleSide})
 const decals=[],scorch=new T.PlaneGeometry(1,1).rotateX(-PI/2)
 function mark(pt,size,blood){
  if(decals.length>31){
   let m=decals.shift();m.removeFromParent();m.material.dispose()
  }
  let mat=new T.MeshBasicMaterial({map:blood?stain:cloud,color:blood?0x941417:0x1a1615,transparent:true,opacity:.91,depthWrite:false})
  const m=mesh(root,scorch,mat,pt.x,.029,pt.z)
  m.castShadow=false;m.rotation.y=r()*6.28;m.scale.set(size,1,size*(.6+r()*.56))
  decals.push(m)
 }
 const streaks=[]
 const tracer=new T.CylinderGeometry(.008,.004,1,4,1,true)
 const tracerMat=new T.MeshBasicMaterial({color:0xffde9a,blending:add,transparent:true,depthWrite:false,opacity:.68,toneMapped:false})
 const up=V(0,1,0)
 function line(from,to){
  const dir=V().subVectors(to,from)
  const len=dir.length()
  const m=mesh(root,tracer,tracerMat)
  m.castShadow=m.receiveShadow=false
  m.position.copy(from).lerp(to,.34+r()*.43)
  m.quaternion.setFromUnitVectors(up,dir.normalize())
  m.scale.y=Math.min(2.25,len*.21)
  streaks.push({obj:m,t:.058})
 }
 function shower(pt,count,force){
  for(let i=0;i<count;i++){
   let v=V(r()-.5,r()*.81,r()-.5).multiplyScalar(force)
   spawn(ember,pt,0xffbf75,.06+force*.007,.012,.12+r()*.48,v,8,.94,true,0,2.1)
  }
 }
 function event(type,a){
  if(type==='shot'){
   show=a.fired+.061
   let m=mesh(hands.scene,casingGeo,brass,-.19,1.51,.25)
   casings.push({obj:m,v:V(-1.25-r()*.92,.62+r()*.59,-.29),age:0})
   if(!a.victim&&a.dist<71){
    spawn(cloud,a.point,0xb19a7c,.084,.82,.52,V(.1,.57,-.08),0,.65,false,1.2)
    shower(a.point,4,2.84)
   }
  }
  if(type==='cover'){
   const tip=a.tip
   spawn(flash,tip,0xfff0b9,.45,.26,.095,V(),0,1,true)
   if(r()>.41)line(tip,a.point)
   spawn(cloud,tip,0xcfc5ac,.1,.37,.41,V(.1,.35,.03),0,.32)
  }
  if(type==='hit'){
   const p=a.point
   spawn(cloud,p,0x701e13,.13,a.kill?.98:.61,.39,V(.17,.21,.12),1.35,.85)
   for(let i=0;i<7;i++)spawn(soft,p,0x4f0e05,.078,.019,.33+r()*.31,V(r()-.5,r()*.73,r()-.5).multiplyScalar(2.54),7,.86)
   if(a.kill)mark(a.m,1.37,true)
  }
  if(type==='strike'){
   const p=V(a.x,1.25,a.z)
   if(a.side%2)p.x=p.x-Math.sign(p.x)*.84
   else p.z=p.z-Math.sign(p.z)*.84
   shower(p,5,2)
   spawn(cloud,p,0x93806c,.19,.91,.55,V(.12,.18,.16),.15,.5)
  }
  if(type==='blast'){
   blastLight.position.copy(a);blastLight.position.y+=1.47;blastLight.intensity=480
   const origin=V().copy(a);origin.y+=.3
   spawn(fire,origin,0xffdc9e,1.1,8.21,.49,V(0,2,0),0,1,true)
   for(let i=0;i<14;i++){
    let v=V(r()-.5,r()*.71,r()-.5).multiplyScalar(7)
    spawn(cloud,origin,i<6?0xff9b3e:0x45392e,.72,2.68+r()*2.96,i<6?.54:1.98,v,3.1,.97,i<6,r()*2.1-1)
   }
   for(let i=0;i<9;i++){
    const angle=i*.7
    spawn(cloud,origin,0x92795d,.22,3.41,1.46,V(Math.sin(angle)*3,.31,Math.cos(angle)*3),.18,.76)
   }
   shower(origin,38,13.9)
   if(a.y<1.65)mark(a,4.31,false)
  }
 }
 let lastFlame=0
 function tick(s,gun,dt){
  blastLight.intensity*=Math.exp(-dt*8)
  muzzle.visible=show>=s.time
  if(muzzle.visible){

   gun.tip.getWorldPosition(muzzle.position)
   muzzle.scale.setScalar((s.player.id==='pistol'?.195:.31)*(1-s.player.ads*.67))
   muzzle.material.rotation=r()*PI
  }
  if(s.time>lastFlame){
   lastFlame=s.time+.033
   const p=V(4.45+r()*.28-.14,.87,3.04+r()*.28-.14)
   spawn(fire,p,0xffb543,.33,.028,.38+r()*.24,V(r()*.31,.68+r()*.48,r()*.12),.34,.75,true,.3,1.67)
   if(r()>.67)spawn(ember,p,0xffbc67,.037,.01,1.5,V(.19+r()*.37,1.27+r()*.75,-.16+r()*.33),1,.95,true)
   if(r()>.76)spawn(cloud,p,0x797770,.32,1.88,2.46,V(.36,.96,.04),.12,.27,false,.38)
  }
  for(let i=active.length-1;i>=0;i--){
   let a=active[i],f=a.age/a.life
   if(f>=1){hide(a);active.splice(i,1);continue}
   a.obj.position.addScaledVector(a.v,dt);a.v.y-=a.gravity*dt
   let size=a.size+(a.end-a.size)*f
   a.obj.scale.set(size,size*a.stretch,1)
   a.obj.material.opacity=a.opacity*(1-f*f)
   a.obj.material.rotation+=a.spin*dt
   a.age+=dt
  }
  for(let i=casings.length-1;i>=0;i--){
   let a=casings[i]
   a.obj.position.addScaledVector(a.v,dt)
   a.obj.rotation.set(11*a.age,2.1,28*a.age)
   a.v.y-=dt*9.8
   if((a.age+=dt)>.52){a.obj.removeFromParent();casings.splice(i,1)}
  }
  for(let i=streaks.length-1;i>=0;i--){
   let a=streaks[i]
   if(a.t<0){a.obj.removeFromParent();streaks.splice(i,1)}else a.t-=dt
  }
  for(let b of s.bombs){
   if(!bombs.has(b)){
    const o=ordnance.clone();o.visible=true;root.add(o);bombs.set(b,o)
   }
   const o=bombs.get(b)
   o.position.copy(b);o.rotation.set(b.fuse*7,1,b.fuse*4)
  }
  for(let [b,o] of bombs)if(!s.bombs.includes(b)){o.removeFromParent();bombs.delete(b)}
 }
 function reset(){
  lastFlame=0;show=-1
  for(let ar of [casings,streaks,active]){
   for(let a of ar)a.obj.removeFromParent()
   ar.length=0
  }
  for(let o of decals){o.material.dispose();o.removeFromParent()}
  decals.length=0
 }
 return {tick,event,reset}
}
