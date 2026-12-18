import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {V,PI,material,canvasTexture,mesh,group,rng} from './assets.js'

// Measurements relative to Spine2 in the bind pose. Keep carried weight
// high on the torso and away from the rotating humerus and elbow.
const fit={
 ranger:{offset:-.088,sx:1,sy:1},
 medic:{offset:-.081,sx:.78,sy:.78},
 scout:{offset:-.083,sx:1.01,sy:1.03}
}
function geometry(vertices,uv,index){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(index)
 g.computeVertexNormals()
 return g
}
function connect(index,n,j,k){
 const i=n*j+k
 index.push(i,i+1,i+n+1,i+n+1,i+n,i)
}
// Each row is [height, half width, half depth, centre depth].
function gusset(rows,x=0,pleat=.005,sections=28){
 const v=[],uv=[],f=[]
 const round=a=>Math.sign(a)*Math.pow(Math.abs(a),.48)
 for(const [j,[y,w,d,z]] of rows.entries()){
  for(let i=0;i<=sections;i++){
   const u=i/sections,a=2*PI*u
   const ripple=pleat*(.52*Math.sin(y*48+15*a)+.48*Math.cos(y*21-9*a))
   v.push(x+round(Math.sin(a))*(w+ripple),y,z+(d+ripple)*round(Math.cos(a)))
   uv.push(1.38*u,y*2.1)
   if(i<sections&&j<rows.length-1)connect(f,sections+1,j,i)
  }
 }
 return geometry(v,uv,f)
}
function tape(path,width=.039,across=V(1,0,0)){
 const curve=new T.CatmullRomCurve3(path.map(p=>V(...p)))
 const f=[],v=[],uv=[],n=path.length*2
 for(let j=0;j<=n;j++){
  const c=curve.getPoint(j/n)
  for(let k=0;k<3;k++){
   v.push(...c.clone().addScaledVector(across,(k-1)*width/2).toArray())
   uv.push(k*.125,j*.0625)
   if(k<2&&j<n)connect(f,3,j,k)
  }
 }
 return geometry(v,uv,f)
}
function fieldPatch(medic){
 return canvasTexture(256,158,(c,w,h)=>{
  c.fillStyle=medic?'#b2452e':'#3d4438';c.fillRect(0,0,w,h)
  c.strokeStyle='#b5a47f';c.lineWidth=3;c.setLineDash([6,4]);c.strokeRect(7,7,w-14,h-14)
  c.fillStyle='#efdba8'
  if(medic){c.fillRect(106,26,44,106);c.fillRect(74,57,108,44)}
  else{
   c.font='bold 124px monospace';c.textAlign='center';c.fillText('07',128,122)
  }
  const r=rng(67)
  for(let i=0;i<1800;i++){
   c.fillStyle=i%2?'#3c35254f':'#9b8f7861'
   c.fillRect(r()*w,r()*h,r()*6,1.72)
  }
 })
}
const cache=new Map()
function build(kind,index){
 const medic=kind==='medic'
 const long=index%2===0
 const profile=fit[kind]
 const shell=material('hide',medic?0x9f623a:long?0x5d604c:0x666b70,{roughness:.87,side:T.DoubleSide})
 const web=material('hide',long?0x343931:0x443d32,{roughness:.75,side:T.DoubleSide})
 const trim=material('steel',0xaba689,{metalness:.55,roughness:.48,side:T.DoubleSide})
 const groupRoot=group(),stitches=[],cloth=[],hardware=[]
 groupRoot.position.set(0,0,profile.offset)
 groupRoot.scale.set(profile.sx,profile.sy,profile.sx)
 const base=long?-.248:-.176
 cloth.push(gusset([[base,.087,.027,-.064],[base+.011,.134,.074,-.062],[base+.024,.154,.083,-.056],[base+.04,.155,.086,-.058],[-.079,.163,.09,-.052],[-.03,.153,.088,-.057],[.041,.15,.083,-.055],[.091,.154,.075,-.038],[.113,.124,.053,-.046],[.12,.068,.026,-.042]]))
 cloth.push(gusset([[.025,.136,.04,-.07],[.029,.16,.056,-.077],[.045,.161,.066,-.075],[.084,.151,.068,-.061],[.12,.112,.051,-.047],[.134,.102,.036,-.039],[.137,.019,.005,-.038]],0,.002))
 stitches.push(tape([[-.057,.111,-.037],[-.043,.152,-.046],[0,.163,-.043],[.048,.154,-.043],[.06,.11,-.036]],.024,V(0,0,1)))
 for(let i of [-1,1]){
  const x=i*.106
  stitches.push(tape([[x,.04,-.076],[x,.173,.029],[x*.96,.203,.081],[x,.195,.15],[x,.145,.22],[x,.06,.273],[x,-.055,.293],[i*.147,-.12,.242],[i*.197,-.163,.151],[i*.177,-.16,.017],[x,-.13,-.057]],.047))
  stitches.push(tape([[x,.097,-.133],[x,.06,-.15],[x,.027,-.144],[x,-.036,-.142],[x,-.082,-.14]],.032))
  hardware.push(tape([[x,.013,-.151],[x,-.016,-.152]],.046))
  const pocket=i*.074,depth=long?-.189:-.175
  cloth.push(gusset([[base+.034,.032,.018,-.129],[base+.039,.062,.032,-.148],[base+.05,.069,.041,-.145],[-.067,.069,.041,-.145],[-.048,.061,.031,-.151],[-.041,.047,.018,-.143]],pocket,.0022,17))
  for(let q of [-1,1])stitches.push(tape([[pocket+.04*q,-.048,depth+.012],[pocket+.04*q,-.075,depth-.003],[pocket+.04*q,base+.053,depth-.003],[pocket+.04*q,base+.033,depth+.033]],.013))
  for(let j=0;j<(long?3:2);j++){
   const y=-.071-j*.036
   stitches.push(tape([[pocket-.062,y,-.178],[pocket,y,-.193],[pocket+.062,y,-.18]],.018,V(0,1,0)))
  }
 }
 const patch=new T.MeshStandardMaterial({map:fieldPatch(medic),roughness:.83})
 const badge=mesh(groupRoot,new T.PlaneGeometry(.097,.06),patch,0,.067,-.147)
 badge.rotation.set(.204,PI,0)
 for(const [list,m] of [[cloth,shell],[stitches,web],[hardware,trim]]){
  const geo=mergeGeometries(list)
  mesh(groupRoot,geo,m)
  list.forEach(g=>g.dispose())
 }
 return groupRoot
}
export function equipment(rig,index){
 const key=rig.kind+index%2
 if(!cache.has(key))cache.set(key,build(rig.kind,index))
 rig.b.Spine2.add(cache.get(key).clone())
}
