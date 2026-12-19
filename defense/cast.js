import {footwork,bodyScale,stepTarget,stride} from './gait.mjs'
import {equipment} from './webbing.js'
import * as T from 'three'
import {model,person,V,group,mesh,PI,radial,clamp,mix,material} from './assets.js'
import {skeleton,rot,signOf} from './pose.js'
import {createWeapon,aimHands} from './weapons.js'
const ease=x=>x*x*(3-2*x)
let footprint
function shadow(scene,w,d){
 footprint??=radial([[0,'#010407cd'],[.45,'#02050973'],[1,'#00000000']])
 const o=mesh(scene,new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:footprint,transparent:true,depthWrite:false,opacity:.84}))
 o.rotation.order='YXZ';o.rotation.x=-PI/2
 o.castShadow=o.receiveShadow=false
 return o
}
const left='Left',right='Right'
export function human(scene,kind,index,weapon=''){
 const rig=skeleton(kind,index)
 const mount=group(scene),shadowBlob=shadow(scene,.89,1.14)
 mount.add(rig.root)
 const gun=weapon?createWeapon(weapon):null
 if(gun){
  mount.add(gun.root)
  // Shorter reach calls for a support grip closer to the receiver.
  if(kind==='medic'&&weapon==='rifle')gun.def.left[2]=.074
  if(weapon==='auto')gun.def.left[2]=.159
  if(kind==='scout'&&weapon==='rifle')gun.def.left[2]=.203
  equipment(rig,index)
  const hat=model('headgear').scene.getObjectByName(['helmet_kz45','patrol_cap','knitted_hat_01','patrol_cap'][index%4]).clone()
  rig.b.Head.add(hat)
  hat.scale.setScalar((index%4===0?1.015:1.09)*(kind==="medic"?.932:1))
  hat.material=hat.material.clone()
  hat.material.color.set([0xc3bbab,0x929277,0xc99366,0x849495][index%4])
  for(const m of rig.meshes)if(/short04|afro/.test(m.material.name))m.visible=false
 }
 const base=rig.rest.Hips.clone()
 const scale=bodyScale(kind,index),plant=footwork()
 mount.scale.setScalar(scale)
 const radius=rig.rest.LeftFoot.y
 function pose(t,actor){
  const {x=0,y=0,z=0,yaw=0,move=0,distance=0,ready=0,pitch=0,kick=0,check=0,reload=0,cycle=0,seat=0,talk=0,listen=0,glance=0,sleep=false}=actor
  mount.position.set(x,y,z);mount.rotation.y=yaw
  shadowBlob.position.set(x,y+.018,z);shadowBlob.rotation.y=yaw
  const beat=t*2.1+index*1.34,breath=Math.sin(beat)
  const feet=plant(t,yaw,move>0||seat||sleep)
  const hipsTurn=(feet[0].turn+feet[1].turn)*.36
  const phase=distance/(stride*scale)+.5*(index%2)
  const wave=Math.sin(phase*PI*2),strideCos=Math.cos(phase*PI*2)
  const sway=wave*.032*move+.005*Math.sin(beat*.46)
  const hips=base.clone()
  hips.y+=.0027*breath-move*(.059+.019*Math.cos(4*PI*phase))
  hips.x+=sway+.29*(feet[1].lift-feet[0].lift)
  hips.y-=.027*Math.min(1,Math.abs(hipsTurn)*2.2)
  hips.y=mix(hips.y,.545/scale,seat)
  let lean=.045+.105*move+(.105+.159*pitch)*ready+seat*.178+.009*breath
  let twist=weapon?-.39-.09*ready:.156*strideCos*move+.046*Math.sin(beat*.55)
  let look=(1-ready)*(.24*Math.sin(beat*.47)+.14*Math.cos(beat*.77))
  let nod=(1-ready)*(.06+.056*breath+.41*check)+pitch*.67*ready+.11*seat
  if(seat){
   const attention=talk+listen
   const accent=Math.sin(beat*1.91+.61*Math.sin(beat*2.2))
   look=mix(look,glance+.043*Math.sin(beat),attention*.89)
   nod+=talk*.043*accent+listen*.065*Math.sin(beat*2.11)
   twist+=glance*attention*.37+talk*.058*breath
   lean+=listen*.061+talk*.037*accent
  }
  if(sleep){
   hips.set(0,.88/scale+.004*breath,0)
   lean=-1.712;twist=0;nod=-1.55;look=.15
  }
  rig.body(hips,lean,twist,-sway*.88,look,nod,rot(sleep?-PI/2:0,hipsTurn-.084*strideCos*move,0))
  for(let s of [left,right]){
   const k=signOf(s)
   let [step,lift,toe]=stepTarget((phase+(k>0?0:.5))%1)
   let forward=mix(k*(weapon?.123:.055),step,move)
   let ankle=V(k*(weapon?.177:.116),radius+lift*move,forward)
   const support=feet[k>0?0:1]
   ankle.applyAxisAngle(V(0,1,0),support.turn)
   ankle.y+=support.lift
   let foot=rot(toe*move,k*.108*(1-move)+support.turn,0)
   if(seat)ankle.lerp(V(.146*k,radius,.475+k*.036),seat)
   if(sleep){
    ankle.set(k*.12,.898/scale,base.y-radius-.015)
    foot=rot(-1.49,k*.15,k*.19)
   }
   rig.leg(s,ankle,foot,sleep?V(0,1,0):V(k*.19,0,1))
  }
  if(gun){
   rig.joint('RightArm')
   const pistol=weapon==='pistol'
   const down=(1-ready)*(.54+.096*move)+.022*breath
   const angle=down+pitch*ready-kick*.083
   const Q=rot(angle,.08*(1-ready)-.27*check,-.068-.44*check)
   // Rotate around the shoulder pocket, so the butt stays with the torso.
   const rear=V((kind==='medic'?-.096:-.123)+ready*.041,rig.pos.RightArm.y+.014,.072)
   const reach=V(0,-.068,pistol?.443:.316-.023*(1-ready)).applyQuaternion(Q)
   gun.root.position.copy(rear).add(reach)
   gun.root.position.y+=(pistol?.197:.167)*ready+.059*check
   gun.root.position.z-=kick*.033+check*.049
   gun.root.quaternion.copy(Q)
   gun.animate(kick,reload,cycle)
   aimHands(rig,gun,cycle,reload)
  }else{
   for(let s of [left,right]){
    const k=signOf(s)
    rig.joint(s+'Arm')
    const shoulder=rig.pos[s+'Arm']
    const arm=rig.b[s+'ForeArm'].position.length()+rig.b[s+'Hand'].position.length()
    const swing=-k*Math.sin((phase+.12)*2*PI)*move
    const target=V(k*.074,-arm+.035+Math.abs(swing)*.065,.08+swing*.22).add(shoulder)
    let wrist=rot(1.21-swing*.56,-k*.17,0)
    const gesture=talk*(.645+k*.195*Math.sin(beat*.28+index))*(.56+.34*Math.sin(beat*1.13+k)+.1*Math.cos(beat*2.6))
    if(seat){
     target.lerp(V(k*.195,.709/scale,.382),seat)
     wrist.slerp(rot(.25,-k*.43,-k*.35),seat)
    }
    if(gesture){
     target.lerp(V(k*.223,hips.y+.28,.41),gesture)
     wrist.slerp(rot(-.18,-k*.68,-k*1.54),gesture)
    }
    if(sleep){
     target.copy(hips).add(V(.27*k,.073,.039));wrist=rot(0,.06,k*.91)
    }
    rig.arm(s,target,wrist,sleep?V(k,-.52,.1):V(.43*k,-.8,-.88))
    rig.fingersAt(s,wrist,.26-.17*gesture)
   }
  }
 }
 function visible(value){mount.visible=value;shadowBlob.visible=value}
 return {pose,visible,rig,mount,gun,shadowBlob}
}
export function infected(scene,variant){
 const root=person('infected')
 root.traverse(o=>o.castShadow=false)
 const mount=group(scene)
 mount.add(root)
 const contact=shadow(scene,.88,1.13)
 mount.scale.setScalar([1,.949,1.045,1.013][variant%4])
 let head
 const tint=['#91a4a1','#dfc69d','#96beda','#d7a294'][variant%4]
 root.traverse(o=>{
  if(o.name==='Head')head=o
  if(o.isSkinnedMesh){
   o.material=o.material.clone()
   const m=o.material
   m.color.set(m.name==='Outfit'?tint:0xb8ded1)
   m.normalScale.set(.52,.52)
   m.roughness=.76
   m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     float gray=dot(diffuseColor.rgb,vec3(.38,.51,.11));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(gray),.49)*1.82;
    `)
   }
   m.customProgramCacheKey=()=> 'weathered'
  }
 })
 const spine=root.getObjectByName('Spine2')
 const baseSpine=spine.quaternion.clone()
 const mixer=new T.AnimationMixer(root)
 const clips=Object.fromEntries(model('infected').animations.map(clip=>[clip.name,mixer.clipAction(clip)]))
 let active=null
 function play(key,blend=.16){
  let next=clips[key]
  if(!next || next===active)return
  next.reset()
  if(key==='fall'){
   next.setLoop(T.LoopOnce,1)
   next.clampWhenFinished=true
  }
  next.play()
  if(active)next.crossFadeFrom(active,blend,false)
  active=next
 }
 function pose(m,t,dt){
  mount.position.set(m.x,0,m.z)
  mount.rotation.y=m.yaw
  contact.material.opacity=.84
  const dead=m.hp<=0
  const key=dead?'fall':m.hitting?'strike':m.runner?'charge':variant%3?'shamble':'lurch'
  play(key,dead?.09:.18)
  // Sample by distance and simulation time. Going off camera never
  // pauses a lunge or restarts a fall when the player turns around.
  const duration=active.getClip().duration
  active.timeScale=0
  if(key==='fall'){
   active.time=Math.min(duration-.0001,1.85*m.dead)
   const sink=clamp((m.dead-1.85)*.88,0,1.2)
   mount.position.y-=sink
   contact.material.opacity=.76*Math.max(0,1-sink)
  }else if(key==='strike'){
   active.time=duration*((m.attackTime/1.85)%1)
  }else{
   const stride=key==='lurch'?1.105:key==='charge'?2.093:.847
   active.time=duration*((m.walked/(stride*mount.scale.x)+variant*.35)%1)
  }
  // A stationary clip may not write new values every frame. Always
  // remove the last additive hit reaction before sampling the next pose.
  spine.quaternion.copy(baseSpine)
  mixer.update(dt)
  baseSpine.copy(spine.quaternion)
  if(!dead&&m.impact>0){
   spine.rotation.x-=Math.sin(m.impact*PI)*.32
  }
  contact.position.set(m.x,.034,m.z);contact.rotation.y=m.yaw
 }
 function visible(value){mount.visible=value;contact.visible=value}
 return {pose,visible,mount,head,clips,restart(){mixer.stopAllAction();baseSpine.copy(spine.quaternion);active=null}}
}
