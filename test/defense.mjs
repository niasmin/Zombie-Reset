import {strict as assert} from 'node:assert'
import {test} from 'node:test'
import {action,aim,guns,items,loadout,MAX_HP,newGame,nearby,PREP,purchase,skip,step} from '../defense/sim.mjs'
import {stations,DECK,sector,traversable,walkHeight} from '../defense/layout.mjs'

const advance=(s,n,input={})=>{for(let i=0;i<Math.round(n*60);i++)step(s,input)}
test('All four stairways lead to a connected walkway and have side rails',()=>{
 for(let i=0;i<4;i++){
  const s=newGame(),p=s.player
  Object.assign(p,{x:0,z:0,yaw:Math.PI*i/2})
  advance(s,3,{z:1,sprint:true})
  assert.equal(p.y,DECK)
  assert.ok(Math.max(Math.abs(p.x),Math.abs(p.z))>16.4)
  advance(s,5,{x:1,sprint:true})
  assert.equal(p.y,DECK)
  assert.ok(Math.min(Math.abs(p.x),Math.abs(p.z))>16.4)
  assert.equal(traversable(1.2,10,walkHeight(0,10)),false)
  assert.equal(traversable(0,12,0),false)
 }
})
test('10,000 shared hit points, six wandering infected and eight guards',()=>{
 const s=newGame()
 assert.equal(s.camp,10000);assert.equal(s.timer,180)
 assert.equal(s.guards.length,8)
 assert.equal(new Set(s.guards.map(g=>g.gun)).size,3)
 assert.equal(s.foes.filter(m=>m.roaming).length,6)
 assert.ok(!Object.hasOwn(s.player,'hp'))
 advance(s,PREP-1)
 assert.equal(s.phase,'prep');assert.equal(s.camp,MAX_HP)
 advance(s,1)
 assert.equal(s.phase,'raid')
 for(let g of s.guards)assert.equal(g.u,g.home)
})
test('Skip leaves a short rally and returns every guard from patrol',()=>{
 const s=newGame()
 advance(s,6.6)
 assert.ok(s.guards.some(g=>Math.abs(g.u-g.home)>2))
 skip(s);advance(s,5)
 assert.equal(s.phase,'raid')
 for(const g of s.guards)assert.equal(g.u,g.home)
})
test('Both trading counters enforce distance, limits and cash',()=>{
 for(let [i,st] of stations.entries()){
  const s=newGame(),p=s.player
  const start=s.cash
  assert.equal(purchase(s,'auto'),'range')
  assert.equal(s.cash,start)
  Object.assign(p,{x:st.x,z:st.z+Math.cos(st.face)*1.8})
  assert.equal(nearby(s),i)
  assert.equal(purchase(s,'auto'),'bought')
  assert.equal(p.ammo.auto.reserve,guns.auto.reserve+items.auto.box)
  assert.equal(purchase(s,'frag'),'bought')
  assert.equal(p.frags,4)
  assert.equal(purchase(s,'pistol'),'poor')
  s.cash=5000
  p.frags=6;assert.equal(purchase(s,'frag'),'full')
  p.z=st.z-Math.cos(st.face)*1.7
  assert.equal(purchase(s,'rifle'),'range')
 }
})
test('Switching cancels a reload, then each magazine conserves ammo',()=>{
 const s=newGame(),p=s.player
 advance(s,.36,{fire:true})
 assert.equal(p.ammo.auto.mag,56)
 action(s,'reload')
 advance(s,.44)
 action(s,'pistol')
 advance(s,1)
 assert.equal(p.ammo.auto.mag,56)
 for(let id of loadout){
  action(s,id);advance(s,1)
  const a=p.ammo[id]
  const prev=a.mag+a.reserve
  advance(s,.05,{fire:true})
  assert.ok(p.kick>0)
  action(s,'reload')
  advance(s,guns[id].reload+.01)
  assert.equal(a.mag,guns[id].mag)
  assert.equal(a.mag+a.reserve,prev-1)
 }
})
test('Ground fire hits the wall, tower fire can score headshots',()=>{
 const s=newGame()
 let m=s.foes[0]
 Object.assign(m,{x:0,z:-26,head:{x:0,y:1.6,z:-26}})
 const o={x:0,y:1.6,z:0},v={x:0,y:0,z:-1}
 assert.equal(aim(s,o,v).victim,null)
 const h=aim(s,{x:0,y:4.48,z:-16},{x:0,y:-.288,z:-1})
 assert.equal(h.victim,m);assert.equal(h.critical,true)
})
test('A thrown grenade explodes once, uses inventory and spares the camp',()=>{
 const events=[]
 const s=newGame((type,a)=>events.push(type))
 Object.assign(s.player,{x:0,z:-16.2,y:DECK,pitch:-.44})
 action(s,'frag')
 advance(s,.55)
 assert.equal(s.bombs.length,1)
 assert.equal(s.player.frags,2)
 advance(s,3)
 assert.equal(s.bombs.length,0)
 assert.equal(events.filter(e=>e==='blast').length,1)
 assert.equal(s.camp,MAX_HP)
})
test('Unassisted guards can clear multiple waves, damage persists and defeat is terminal',()=>{
 const s=newGame(()=>{},881)
 const start=s.cash
 let previous=MAX_HP,lastCash=start
 for(let i=0;i<42000&&s.phase!=='lost';i++){
  if(s.phase==='prep'&&s.timer===PREP){
   if(s.wave>1)assert.ok(s.cash>lastCash)
   lastCash=s.cash
   skip(s)
  }
  step(s)
  assert.ok(s.camp<=previous&&s.camp>=0)
  previous=s.camp
 }
 assert.ok(s.cleared>=2)
 assert.equal(s.phase,'lost');assert.equal(s.camp,0)
 const time=s.time
 advance(s,5,{fire:true})
 assert.equal(s.time,time)
})

test('English and Thai cover identical menus, equipment and ambient dialogue', async()=>{
 const {en,th}=await import('../defense/language.js')
 assert.deepEqual(Object.keys(en).sort(),Object.keys(th).sort())
 for(let id of loadout) assert.ok(en[id]&&th[id]&&en[id]!==th[id])
 for(let language of [en,th]){
  assert.equal(language.compass.length,4)
  assert.ok(language.ambient.every(list=>list.length===6&&list.every(pair=>pair.length===2)))
 }
})
