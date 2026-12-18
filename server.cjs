// RESET Online — authoritative simulation, one shared world per process.
const http=require('node:http'),fs=require('node:fs'),crypto=require('node:crypto')
const {DatabaseSync}=require('node:sqlite'),{WebSocketServer}=require('ws')
process.chdir(__dirname)
const quests=require('./quests.json'),db=new DatabaseSync(process.env.SAVE_DB||'survivors.sqlite')
db.exec('CREATE TABLE IF NOT EXISTS heroes(token TEXT PRIMARY KEY, body TEXT)')
const read=db.prepare('SELECT body FROM heroes WHERE token=?'),write=db.prepare('INSERT OR REPLACE INTO heroes VALUES(?,?)')
const players=new Map(),mobs=[],nodes=[],chat=[],effects=[]
let now=Date.now(),serial=0
const hash=s=>crypto.createHash('sha256').update(s).digest('hex'), uid=()=>crypto.randomBytes(6).toString('hex')
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const same=(a,b)=>a.z===b.z, max=p=>[165,115,130][p.c]+(p.lv-1)*12+p.armor*16
const power=p=>[25,28,21][p.c]+p.lv*2+p.gear*6,need=p=>60+p.lv*25
const bounds=p=>{p.x=clamp(p.x,72,1450);p.y=clamp(p.y,222,867)}
const camp={x:215,y:300},safe=p=>dist(p,camp)<122||p.watch||p.grace>now
function save(p){let {id,name,c,x,y,z,hp,lv,xp,gold,gear,armor,med,q,n,kills}=p;write.run(p.key,JSON.stringify({id,name,c,x,y,z,hp,lv,xp,gold,gear,armor,med,q,n,kills}))}
function login(o){
 if(!/^[a-f0-9]{48}$/.test(o.key))throw Error('key')
 let key=hash(o.key),p=players.get(key)
 if(!p){
 let row=read.get(key)
 p=row?JSON.parse(row.body):{id:uid(),name:String(o.name||'').replace(/[^\p{L}\p{M}0-9_ -]/gu,'').trim().slice(0,16)||'ผู้รอดชีวิต',c:[0,1,2].includes(o.c)?o.c:0,...camp,z:0,hp:0,lv:1,xp:0,gold:15,gear:0,armor:0,med:3,q:0,n:0,kills:0}
 if(!row){
 let slots=[0,-72,72,0,-72,72],idx=players.size%6
 p.x+=slots[idx];p.y+=idx>=3?53:0
 }
 if(p.hp<=0){if(row)Object.assign(p,camp);p.hp=max(p)}
 Object.assign(p,{key,grace:now+4500,party:'',dx:0,dy:0,cd:[0,0,0,0],notices:[],collected:{},lastSeq:serial,seq:0})
 players.set(key,p);save(p)
 }
 p.last=now;p.watch=false;p.dx=p.dy=0;p.target=null;p.session=uid()
 return p
}
function note(p,t){p.notices.push(t);if(p.notices.length>6)p.notices.shift()}
function fx(a,type,value,color,x=a.x,y=a.y){effects.push({s:++serial,z:a.z,x,y,type,value,color,at:now})}
for(let z=0;z<2;z++){
 for(let [kind,points] of Object.entries({box:[[420,340],[840,260],[270,660],[1100,735],[1360,440]],radio:[[515,760],[1000,430],[1310,255]],crystal:[[340,520],[710,660],[1150,320],[1380,790]]}))
 for(let [x,y] of points)nodes.push({id:uid(),x,y,z,kind})
 for(let [i,[x,y]] of [[464,456],[580,284],[215,555],[495,605],[772,535],[725,340],[921,751],[1185,460],[655,807],[1215,811],[140,805],[1040,265],[930,590],[1260,624],[813,800],[1370,555]].entries()){
 let type=i===15?2:i>=12?1:0,mh=[62,160,720][type]*(1+z)
 mobs.push({id:uid(),type,x,y,z,hx:x,hy:y,mh,hp:mh,hit:new Set(),cd:0,spell:0})
 }}
function xp(p,n){p.xp+=n;while(p.xp>=need(p)){p.xp-=need(p);p.lv++;p.hp=max(p);note(p,'เลเวล '+p.lv+' • ฟื้นพลังเต็มแล้ว');fx(p,'text','LEVEL UP','#eaff57')}}
function advance(p,kind){
 let q=quests[p.q];if(!q||q.zone!==p.z||q.kind!==kind||p.n>=q.count)return
 if(++p.n===q.count)note(p,'ภารกิจสำเร็จ • กดรับรางวัล')
}
function move(a,t,s){let d=dist(a,t);if(d<1)return;a.x+=(t.x-a.x)*Math.min(1,s/d);a.y+=(t.y-a.y)*Math.min(1,s/d);bounds(a)}
function damage(p,m,v){
 m.hp=Math.max(0,m.hp-v);m.hit.add(p.id);fx(m,'text',v,'#ffe7af')
 if(m.hp)return
 m.revive=now+[8000,13000,28000][m.type];m.wind=0
 let groups=new Set([...players.values()].filter(a=>m.hit.has(a.id)&&a.party).map(a=>a.party))
 for(let a of players.values())if(same(a,m)&&!a.watch&&a.hp>0&&(m.hit.has(a.id)||(groups.has(a.party)&&dist(a,m)<500))){
 let reward=[9,20,80][m.type],exp=[18,40,120][m.type];a.gold+=reward;a.kills++;xp(a,exp);advance(a,'kill');if(m.type)advance(a,m.type===2?'boss':'elite')
 if(a.kills%5===0)a.med++
 fx(a,'text','+'+exp+' XP','#bcff6b');save(a)
 }}
function enemies(p){return mobs.filter(m=>same(p,m)&&m.hp>0).sort((a,b)=>dist(p,a)-dist(p,b))}
function attack(p,m){
 if(p.cd[0]>now||!m||!m.hp)return
 p.cd[0]=now+[515,470,570][p.c];p.grace=0
 fx(p,'beam',[m.x,m.y],['#cbff49','#bc9bff','#64faff'][p.c]);damage(p,m,power(p))
}
function action(p,o){
 if(!o||typeof o!=='object')return
 let a=o.a,q=quests[p.q]
 if(a==='talk'&&now>=(p.talk||0)){let text=String(o.text||'').trim().slice(0,100)
 if(text){p.talk=now+900;chat.push({id:++serial,name:p.name,text});if(chat.length>16)chat.shift()}return}
 if(a==='party'){p.party=String(o.text||'').replace(/[^\p{L}\p{M}0-9_-]/gu,'').slice(0,14);note(p,p.party?'เข้าปาร์ตี้ '+p.party:'ออกจากปาร์ตี้แล้ว');return}
 if(!p.hp)return
 if(a==='watch'){p.watch=!!o.on;p.target=null;p.dx=p.dy=0;if(!p.watch)p.grace=now+2500;return}
 if(p.watch)return
 if(a==='claim'&&q&&p.n>=q.count){p.q++;p.n=0;p.gold+=45;p.med++;xp(p,55);note(p,'+45 เหรียญ • +55 XP • ยา +1');save(p);return}
 if(a==='warp'&&!(p.warp>now)){p.z=1-p.z;p.warp=now+2500;Object.assign(p,camp);p.target=null;p.dx=p.dy=0;save(p);return}
 if(a==='buy'&&['gear','armor','med'].includes(o.item)){
 let k=o.item,cost=k==='med'?15:35+p[k]*30
 if(p.gold<cost)return note(p,'เหรียญไม่พอ')
 p.gold-=cost;p[k]++;if(k==='armor')p.hp+=16;save(p);note(p,'อัปเดตกระเป๋าแล้ว');return}
 if(a==='go'&&Number.isFinite(o.x)&&Number.isFinite(o.y)){
 p.target=[...nodes,...mobs].find(m=>same(p,m)&&m.id===o.id&&m.hp!==0)||{x:o.x,y:o.y}
 if(!p.target.id)bounds(p.target)
 }
 if(a==='skill'&&[0,1,2,3].includes(o.i)){
 let i=o.i;if(p.cd[i]>now)return
 let list=enemies(p)
 if(i===0){if(list[0])p.target=list[0];else note(p,'รอศัตรูเกิดใหม่');return}
 if(i===3){if(!p.med)return note(p,'ซื้อยาได้ในกระเป๋า');if(p.hp>=max(p))return note(p,'พลังเต็มแล้ว');p.med--;p.hp=Math.min(max(p),p.hp+Math.ceil(max(p)*.5));p.cd[i]=now+4500;fx(p,'text','+ HP','#72ffad');save(p);return}
 if(i===2){p.cd[i]=now+10500;for(let b of players.values())if(b.hp&&same(b,p)&&dist(p,b)<240&&(b===p||p.c===2)){b.hp=Math.min(max(b),b.hp+Math.ceil(max(b)*(p.c===2?.55:.22)));b.shield=now+3000;fx(b,'ring',70,'#63ffdd')}return}
 let r=[175,295,235][p.c],near=list.filter(m=>dist(p,m)<r)
 if(!near.length)return note(p,'ขยับเข้าใกล้ศัตรูอีกนิด')
 p.grace=0;p.cd[i]=now+5200;fx(p,'ring',r,['#cbff49','#bd7cff','#48ffea'][p.c])
 for(let m of near)damage(p,m,Math.round(power(p)*[2.8,2.3,2.2][p.c]))
 }}
function hurt(p,v){if(safe(p)||!p.hp)return
 v=Math.max(1,Math.round(v*(p.shield>now?.25:1)*.94**p.armor));p.hp=Math.max(0,p.hp-v);fx(p,'text','−'+v,'#ff747c')
 if(!p.hp){p.revive=now+4000;p.target=null;note(p,'หมดสติ • กลับค่ายใน 4 วินาที')}}
function tick(){
 now=Date.now()
 while(effects.length&&effects[0].at<now-1250)effects.shift()
 for(let [key,p] of players){
 if(now-p.last>12000){save(p);players.delete(key);continue}
 if(!p.hp&&now>=p.revive){Object.assign(p,camp);p.hp=max(p);p.dx=p.dy=0}
 if(!p.hp||p.watch)continue
 if(dist(p,camp)<122&&p.hp<max(p))p.hp=Math.min(max(p),p.hp+1)
 if(p.dx||p.dy){p.target=null;move(p,{x:p.x+p.dx*100,y:p.y+p.dy*100},10);continue}
 let t=p.target;if(!t)continue
 if(t.hp===0){p.target=null;continue}
 if(dist(p,t)>(t.mh?[86,218,172][p.c]:t.kind?40:4)){move(p,t,10);continue}
 if(t.mh){attack(p,t);continue}
 if(t.kind&&!(p.collected[t.id]>now)){
 p.collected[t.id]=now+22000;p.gold+=3;xp(p,6);advance(p,t.kind);fx(p,'text','+3 ◈','#ffdc73');save(p)}
 p.target=null
 }
 for(let m of mobs){
 if(!m.hp){if(now>=m.revive){m.hp=m.mh;m.x=m.hx;m.y=m.hy;m.hit.clear()}continue}
 let near=[...players.values()].filter(p=>p.hp&&same(p,m)&&!safe(p)&&dist(m,p)<(m.type===2?265:165)||p.hp&&same(p,m)&&!safe(p)&&m.hit.has(p.id)&&dist(m,p)<350).sort((a,b)=>dist(a,m)-dist(b,m))
 let b=near[0]
 if(m.wind){if(now>=m.wind){for(let p of near)if(dist(p,m)<150)hurt(p,42+20*m.z);m.wind=0;fx(m,'ring',150,'#ff515d')}continue}
 if(!b){move(m,{x:m.hx+Math.sin(now/1800+m.hy)*26,y:m.hy+Math.cos(now/1900+m.hx)*19},2);continue}
 if(m.type===2&&m.spell<now&&dist(m,b)<135){m.wind=now+1400;m.spell=now+6100;continue}
 if(dist(m,b)>41)move(m,b,[3,4,4.5][m.type])
 else if(m.cd<now){hurt(b,[7,12,20][m.type]+m.z*5);m.cd=now+1050}
 }}
function input(p,o){
 p.last=now
 if(o.seq>p.seq){p.seq=o.seq
 p.dx=clamp(Number(o.dx)||0,-1,1);p.dy=clamp(Number(o.dy)||0,-1,1)
 if(Array.isArray(o.acts))for(let a of o.acts.slice(0,10))action(p,a)
 }}
function actor(a){return {id:a.id,x:Math.round(a.x),y:Math.round(a.y),hp:a.hp,mh:a.mh||max(a),name:a.name,c:a.c,lv:a.lv,party:a.party,guard:a.shield>now,watch:a.watch,type:a.type,wind:a.wind>now}}
function snap(p){
 let events=effects.filter(e=>e.s>p.lastSeq&&e.z===p.z);p.lastSeq=serial
 let {id,z,xp,gold,gear,armor,med,q,n,kills,party}=p
 return {id,z,xp,gold,gear,armor,med,q,n,kills,party,need:need(p),power:power(p),cd:p.cd.map(t=>Math.max(0,t-now)),count:players.size,
 target:p.target&&{x:p.target.x,y:p.target.y,id:p.target.id},
 ps:[...players.values()].filter(a=>same(p,a)).map(actor),ms:mobs.filter(a=>same(a,p)&&a.hp).map(actor),
 nodes:nodes.filter(a=>same(a,p)&&!(p.collected[a.id]>now)),events,notes:p.notices.splice(0),chat:chat.slice(-6)}
}
const actionRoom=require('./action/rooms.cjs')
const files={'/':'index.html','/action':'action/play.html',
 '/action/three.js':'node_modules/three/build/three.module.min.js',
 '/action/three.core.min.js':'node_modules/three/build/three.core.min.js',
 '/action/merge.js':'node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'}
files['/action/loaders/GLTFLoader.js']='node_modules/three/examples/jsm/loaders/GLTFLoader.js'
files['/action/utils/BufferGeometryUtils.js']=files['/action/merge.js']
for(const asset of fs.readdirSync('action/assets')){
 if(/^[\w-]+\.(png|jpg|glb)$/.test(asset))files['/action/assets/'+asset]='action/assets/'+asset
}
for(let f of ['location.js','art.js','actor.js','world.js','sim.mjs','play.css','play.js','dusk.png'])files['/action/'+f]='action/'+f
for(let f of ['cover.png','street.png','lab.png','regular.ttf','bold.ttf','style.css','game.js','quests.json','story.mp4'])files['/'+f]=f
for(const [url,file] of Object.entries(require('./scripts/defense-files.cjs')())) files['/'+url]=file
files['/defense/']='defense/index.html'
if(process.env.RESET_DOWNLOAD_DIR){
 for(const name of ['ResetAction.zip','ResetOnline.zip','Reset.zip']){
  files['/'+name]=require('node:path').join(process.env.RESET_DOWNLOAD_DIR,name)
 }
 files['/classic']=require('node:path').join(process.env.RESET_DOWNLOAD_DIR,'index.html')
}
function allowed(q){try{return !q.headers.origin||[q.headers.host,q.headers['x-forwarded-host'],process.env.PREVIEW_HOST].includes(new URL(q.headers.origin).host)}catch{return false}}
const server=http.createServer(async(q,r)=>{
 let route=q.url.split('?')[0]
 if(route==='/defense'){r.writeHead(302,{Location:'/defense/'});r.end();return}
 if(route==='/sync'&&q.method==='POST'&&allowed(q)){
 try{let raw='';q.setEncoding('utf8');for await(let chunk of q){raw+=chunk;if(raw.length>5000)throw Error()}
 let o=JSON.parse(raw),p=players.get(hash(o.key))
 if(!p||p.session!==o.session){if(!o.join)throw Error();p=login(o)}
 input(p,o);r.setHeader('Content-Type','application/json');r.end(JSON.stringify({...snap(p),session:p.session}))}catch{r.writeHead(400);r.end()}return}
 let f=files[route];if(typeof f!=='string'||!fs.existsSync(f)){r.writeHead(404);return r.end()}
 let n=fs.statSync(f).size,m=/bytes=(\d+)-(\d*)/.exec(q.headers.range||''),start=m?+m[1]:0,end=m&&m[2]?Math.min(n-1,+m[2]):n-1
 if(start>end){r.writeHead(416);return r.end()}
 if(m)r.setHeader('Content-Range','bytes '+start+'-'+end+'/'+n)
 let mime={bin:'application/octet-stream',webp:'image/webp',md:'text/plain; charset=utf-8',txt:'text/plain',woff2:'font/woff2',svg:'image/svg+xml',mp3:'audio/mpeg',glb:'model/gltf-binary',jpg:'image/jpeg',mjs:'text/javascript',mp4:'video/mp4',html:'text/html; charset=utf-8',zip:'application/zip',js:'text/javascript',css:'text/css',ttf:'font/ttf',json:'application/json',png:'image/png'}
 r.writeHead(m?206:200,{'Content-Type':mime[f.split('.').pop()],'Content-Length':end-start+1,'Accept-Ranges':'bytes','Cache-Control':'no-cache'})
 if(q.method==='HEAD')return r.end()
 let stream=fs.createReadStream(f,{start,end});stream.pipe(r);r.on('close',()=>stream.destroy())
})
const wss=new WebSocketServer({server,maxPayload:5000,path:'/live'})
wss.on('connection',(ws,req)=>{
 if(!allowed(req))return ws.close()
 const params=new URL(req.url,'http://localhost').searchParams
 if(params.has('room'))return actionRoom(ws,params)
 ws.on('error',()=>ws.terminate())
 ws.on('message',data=>{try{let o=JSON.parse(data)
 if(!ws.p){ws.p=login(o);ws.session=ws.p.session}
 if(ws.session!==ws.p.session)return ws.close()
 input(ws.p,o)
 }catch{ws.close()}})
})
setInterval(tick,50)
setInterval(()=>{for(let ws of wss.clients)if(ws.p&&ws.readyState===1){
 if(ws.session!==ws.p.session||players.get(ws.p.key)!==ws.p)ws.close()
 else if(ws.bufferedAmount<100000)ws.send(JSON.stringify(snap(ws.p)))
}},100)
setInterval(()=>{for(let p of players.values())save(p)},5000)
const port=+process.env.PORT||3000
server.listen(port,'0.0.0.0',()=>{
 console.log('RESET Online • http://localhost:'+port)
 for(let a of Object.values(require('node:os').networkInterfaces()).flat())if(!a.internal&&a.family==='IPv4')console.log('LAN • http://'+a.address+':'+port)
})
function shutdown(){for(let p of players.values())save(p);db.close();process.exit()}
process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown)
