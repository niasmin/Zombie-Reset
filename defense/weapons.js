import {magazine,wristGear,fragmentation} from './gear.js'
import * as T from 'three'
import {V,group,model,clamp,mix,PI,radial} from './assets.js'
import {skeleton,rot} from './pose.js'
const specs={
 pistol:{tip:[0,.03,.125],sight:.06,offset:[-.116,1.465,.49],right:[-.034,-.026,-.144],left:[.035,-.031,-.139],ads:.54},
 rifle:{tip:[0,.06,.884],sight:.113,offset:[-.164,1.406,.399],right:[-.038,-.017,-.153],left:[.016,-.009,.213],ads:.419},
 auto:{tip:[0,.066,.56],sight:.135,offset:[-.178,1.403,.392],right:[-.039,-.034,-.156],left:[.012,.001,.181],ads:.395}
}
const smooth=x=>x*x*(3-2*x), ramp=(v,a,b)=>smooth(clamp((v-a)/(b-a),0,1))
// Give the hand a little time to reach the action, lift the bolt before
// retracting it, and close it before returning to the trigger.
function mechanism(id,reload,cycle){
 if(id==='rifle'){
  const motion=reload?ramp(reload,.694,.823)-ramp(reload,.846,.986):cycle
  return {reach:ramp(motion,0,.37),lift:ramp(motion,.34,.62),pull:ramp(motion,.54,.96)}
 }
 return {
  reach:ramp(reload,.73,.815)-ramp(reload,.896,.985),
  lift:0,
  pull:ramp(reload,.81,.87)-ramp(reload,.874,.911)
 }
}
export function createWeapon(id){
 const root=group(),src=model(id).scene.clone()
 root.add(src)
 const def={...specs[id],left:[...specs[id].left]}
 if(id==='pistol'){
  src.rotation.y=-PI/2
  src.position.set(0,-.027,-.049)
  const magazine=src.getObjectByName('service_pistol_magazine_loaded')
  magazine.position.x+=.109
 }else if(id==='rifle'){
  src.rotation.y=-PI/2
  src.position.set(0,.019,.289)
  src.getObjectByName('bolt_action_rifle_7_62_bullet_54mm').visible=false
 }else{
  src.updateMatrixWorld(true)
  for(let k of ['Magazine','Charging_Handle','Trigger'])src.attach(src.getObjectByName(k))
  src.rotation.y=PI
  src.position.set(0,.043,.024)
 }
 const drum=id==='auto'?magazine(src):null
 const tip=group(root,...def.tip)
 const parts=[]
 src.traverse(o=>{
  if(!o.isMesh)return
  o.frustumCulled=true
  if(/magazine|bolt_[ab]$|slide|Charging_Handle|Trigger/i.test(o.name))parts.push({o,rest:o.position.clone(),q:o.quaternion.clone()})
 })
 function animate(kick,reload,cycle){
  const travel=ramp(reload,.26,.44)-ramp(reload,.55,.73)
  const {pull:lever,lift}=mechanism(id,reload,cycle)
  if(drum){
   drum.position.set(0,-.115-.263*travel,-.108+.024*travel)
  }
  for(let {o,rest,q} of parts){
   o.position.copy(rest);o.quaternion.copy(q)
   if(/magazine/i.test(o.name)){
    o.position.y-=travel*.263
    if(id==='pistol')o.position.x-=travel*.041
    else o.position.z+=travel*.024
   }
   if(o.name.includes('slide'))o.position.x-=.039*kick+.034*lever
   if(o.name.includes('Charging'))o.position.z+=.082*lever
   if(o.name.match(/bolt_[ab]$/)){
    o.position.x-=.092*lever
    if(o.name.endsWith('bolt_a'))o.rotateX(-.97*lift)
   }
   if(o.name.includes('Trigger'))o.rotation.x+=kick*.19
  }
 }
 return {id,root,def,tip,animate}
}
const handRot=(id,side)=>{
 if(side==='Right')return rot(.004,.061,-.01)
 return id==='pistol'?rot(.05,-.15,.05):rot(-.13,-.16,-1.26)
}
export function aimHands(rig,gun,cycle=0,reload=0,first=false,throwing=0){
 const Q=gun.root.quaternion
 const {def,id}=gun
 const action=mechanism(id,reload,cycle)
 const reachOut=ramp(throwing,.36,.58)
 const gesture=ramp(throwing,.1,.34)-ramp(throwing,.64,.94)
 for(let side of ['Right','Left']){
  let left=side==='Left'
  let goal=V(...(left?def.left:def.right))
  let grip=handRot(id,side)
  if(left && reload){
   const reach=ramp(reload,.069,.256)-ramp(reload,.733,.905)
   const pull=ramp(reload,.26,.44)-ramp(reload,.55,.73)
   const mag=id==='pistol'?V(.038,-.088,-.155):V(.079,-.119,.013)
   if(id==='rifle')mag.set(.039,-.031,-.025)
   goal.lerp(mag,reach)
   goal.y-=pull*.263
   goal.x+=pull*.012;goal.z-=pull*(id==='pistol'?.041:.024)
   grip.slerp(rot(-.035,-.094,-.05),reach)
   if(id==='auto'){
    goal.lerp(V(.066,.073,-.182-.082*action.pull),action.reach)
    grip.slerp(rot(-.13,-.24,.14),action.reach)
   }else if(id==='pistol'){
    goal.lerp(V(.041,.034,-.117-.034*action.pull),action.reach)
    grip.slerp(rot(.05,-.08,.22),action.reach)
   }
  }
  const bolting=!left&&id==='rifle'&&action.reach>0
  if(bolting){
   // The handle centre is measured in the moving bolt's local frame.
   const knob=V(.0126,-.0264,.0364).applyAxisAngle(V(1,0,0),-.97*action.lift)
   const handle=V(-knob.z,.0697+knob.y,.0519+knob.x-.092*action.pull)
   goal.lerp(handle.add(V(-.035,-.006,-.106)),action.reach)
   grip.slerp(rot(.002,.027,-.045-action.lift*.11),action.reach)
  }
  goal.applyQuaternion(Q).add(gun.root.position)
  grip.premultiply(Q)
  if(left&&gesture>0){
   const arc=Math.sin(reachOut*PI)
   const hand=V(.153-.122*reachOut,1.435+.057*reachOut+.039*arc,.26+.37*reachOut)
   hand.y-=.31*ramp(throwing,.58,.822)
   goal.lerp(hand,gesture)
   grip.slerp(rot(-.11+.37*reachOut,-.063-.26*reachOut,-.15-.64*reachOut),gesture)
  }
  if(first){
   const n=side+'Hand',m=side+'ForeArm',a=side+'Arm'
   // The view camera is mounted slightly ahead of the torso. Anchor
   // forearms offscreen while preserving both wrist contacts on the prop.
   const elbow=goal.clone().add(V(left?.159:-.14,-.19,-.22).normalize().multiplyScalar(rig.b[n].position.length()))
   rig.b[m].position.copy(elbow).sub(rig.pos[a])
   rig.joint(m,new T.Quaternion().setFromUnitVectors(rig.b[n].position.clone().normalize(),goal.clone().sub(elbow).normalize()))
   rig.joint(n,grip.clone().multiply(rig.frame[side]))
  }else{
   rig.arm(side,goal,grip,V(left?.31:-.55,-1,-.15))
  }
  const release=ramp(throwing,.495,.585)-ramp(throwing,.71,.924)
  let curl=left?.97-.29*gesture-.63*release:.97
  if(bolting)curl-=.2*action.reach
  rig.fingersAt(side,grip,curl,!left&&!bolting)
 }
}
export function viewHands(){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(49,1,.025,4)
 cam.position.set(0,1.578,0);cam.rotation.y=PI
 cam.updateMatrixWorld()
 const rig=skeleton('ranger',0,true)
 scene.add(rig.root)
 const updateCuffs=wristGear(scene),frag=fragmentation(scene)
 rig.body(rig.rest.Hips,0,0)
 for(let side of ['Right','Left'])rig.joint(side+'Arm',rot())
 const guns=Object.fromEntries(Object.keys(specs).map(id=>{
  const gun=createWeapon(id);scene.add(gun.root);return [id,gun]
 }))
 const sun=new T.DirectionalLight(0xffdab0,3.48)
 const rim=new T.DirectionalLight(0xc1deff,1.21)
 sun.position.set(-1.35,.6,1.25);rim.position.set(1.5,1,-.45)
 const heat=new T.PointLight(0xff9d42,0,1.7,1.66)
 scene.add(new T.HemisphereLight(0xfff5e5,0xa19895,1.28),sun,rim,heat)
 function pose(id,state){
  const {time=0,ads=0,kick=0,reload=0,cycle=0,swap=0,run=0,bob=0,swayX=0,swayY=0,throwing=0,sprint=0}=state
  const grenade=Math.sin(throwing*PI)
  for(let g of Object.values(guns))g.root.visible=g.id===id
  const gun=guns[id],{def}=gun
  let free=1-ads
  const down=Math.sin(PI*reload)**.64
  const shift=swap+grenade*.85+sprint*.34
  let x=def.offset[0]-(id==='pistol'?0:.006)
  let target=V(x,def.offset[1],def.offset[2])
  target.lerp(V(0,cam.position.y-def.sight,def.ads),ads)
  target.x+=(Math.sin(time*1.3)*.003+Math.sin(bob)*.019*run+swayX)*free+down*.102+cycle*.042
  target.y+=((Math.sin(time*1.83)*.004+Math.cos(bob*2)*.013*run)+swayY)*free+kick*.013-.32*shift+.073*down
  target.z-=kick*.052+run*.015-down*.045-cycle*.037
  gun.root.position.copy(target)
  gun.root.quaternion.copy(rot(.03*free-kick*.089-.123*down+.66*shift,-x*.36*free+.4*down+.62*sprint,-.082*free+down*1.098-.34*shift))
  gun.animate(kick,reload,cycle)
  aimHands(rig,gun,cycle,reload,true,throwing)
  frag.visible=throwing>.147&&throwing<.54
  if(frag.visible){
   frag.position.copy(rig.pos.LeftHand).add(V(-.035,.014,.088))
   frag.rotation.z=.36*grenade
  }
  updateCuffs(rig)
  heat.position.copy(gun.tip.getWorldPosition(V()));heat.intensity=kick*1.21
  return gun
 }
 return {scene,cam,rig,guns,pose,sun,heat}
}
