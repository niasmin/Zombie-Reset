'use strict'
const $=id=>document.getElementById(id),modal=$('modal'),field=$('field'),ctx=field.getContext('2d')
const paths={
play:'M6 4L20 12 6 20Z',book:'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20',full:'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15',download:'M12 3V16M6 10L12 16 18 10M3 16V21H21V16',mute:'M2 9H6L12 4V20L6 15H2ZM16 9L22 15M16 15L22 9',sound:'M2 9H6L12 4V20L6 15H2ZM16 9Q19 12 16 15M19 5Q25 12 19 19',close:'M5 5L19 19M19 5L5 19',team:'M14 8A4 4 0 1 1 6 8A4 4 0 1 1 14 8M2 21Q2 14 10 14T18 21M17 5Q23 8 17 11M19 15Q22 16 22 21',bag:'M9 6V3H15V6M5 21Q3 21 3 18V11Q3 6 8 6H16Q21 6 21 11V18Q21 21 19 21ZM7 21V14H17V21M8 10H16',menu:'M3 6H21M3 12H21M3 18H21',send:'M2 3L22 12 2 21 5 12ZM5 12H21',map:'M2 6L9 3 15 6 22 3V18L15 21 9 18 2 21ZM9 3V18M15 6V21',med:'M9 3H15V9H21V15H15V21H9V15H3V9H9Z',shield:'M12 2L21 6Q21 18 12 22Q3 18 3 6ZM8 12L11 15 16 9',burst:'M13 2L4 14H11L10 22 20 9H13Z',hit:'M12 2L15 9 22 12 15 15 12 22 9 15 2 12 9 9ZM12 9V15M9 12H15'}
function icon(k){return '<svg width="22" height="22" viewBox="0 0 24 24" fill="'+(k==='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[k]+'"/></svg>'}
document.querySelectorAll('[data-ic]').forEach(e=>e.innerHTML=icon(e.dataset.ic))
let sound=false,ac
function beep(f=450){if(!sound)return;try{ac??=new AudioContext();let o=ac.createOscillator(),g=ac.createGain();o.type='triangle';o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(f*.53,ac.currentTime+.18);o.connect(g);g.connect(ac.destination);g.gain.value=.12;g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.21);o.start();o.stop(ac.currentTime+.22)}catch{}}
function audio(){sound=!sound;$('audio').innerHTML=icon(sound?'sound':'mute');beep()}
$('audio').innerHTML=icon('mute');$('audio').onclick=audio
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
if(location.protocol==='file:'){document.body.innerHTML='<div style="padding:10vw">เกมนี้ต้องใช้เซิร์ฟเวอร์ เปิดไฟล์ start.bat หรือเรียก node server.cjs แล้วไปที่ http://localhost:3000</div>';throw Error('Server required')}
const roles=['ผู้พิทักษ์','จอมเวท','ผู้เยียวยา'],tints=['#c1ff42','#c8a4ff','#66f8e5'],info=['พลังชีวิตสูง • ต่อสู้ระยะประชิดและปล่อยคลื่นกระแทก','โจมตีระยะไกล • สร้างพายุพลังงานเป็นวงกว้าง','โจมตีระยะกลาง • ฟื้นพลังและกางโล่ให้เพื่อนใกล้ตัว']
const labels={box:'เก็บเสบียง',radio:'เปิดจุดสื่อสาร',kill:'กำจัดซอมบี้',elite:'ปราบผู้กลายพันธุ์',boss:'โค่นบอส',crystal:'เก็บผลึก'},zones=['เมืองร้าง','ศูนย์วิจัยใต้ดิน']
let quests=[],maps=['street','lab'].map(s=>{let img=new Image();img.src=s+'.png';return img})
const loaded=fetch('quests.json').then(r=>r.json()).then(q=>quests=q)
let s,me,hero,joined=false,ws,mode,session,seq=0,acts=[],keys={},joy=null,fx=[],prev={},positions={},messageTimer,watch=false,storyBack,selected=0,drawTime=0
const clean=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const pad=n=>String(n).padStart(2,'0')
function pop(title,html){stopVideo();keys={};joy=null;$('stick').hidden=true;modal.innerHTML='<div class="between"><h2>'+title+'</h2><button class="close" id="close" aria-label="ปิด">'+icon('close')+'</button></div>'+html;$('close').onclick=()=>modal.close();if(!modal.open)modal.showModal();modal.scrollTop=0}
function stopVideo(){modal.querySelector('video')?.pause();if(watch){act('watch',{on:false});watch=false}}
modal.onclose=stopVideo
function toast(t){clearTimeout(messageTimer);$('toast').hidden=false;$('toast').textContent=t;messageTimer=setTimeout(()=>$('toast').hidden=true,3000)}
function chapters(){
 pop('บันทึกเนื้อเรื่อง','<p>เลือกดูเหตุการณ์จากวิดีโอต้นฉบับทั้ง 20 บท</p><div class="list">'+quests.map((v,i)=>'<button data-j="'+i+'"><b>'+pad(i+1)+'</b>'+v.title+'</button>').join('')+'</div>')
 modal.querySelectorAll('[data-j]').forEach(b=>b.onclick=()=>movie(+b.dataset.j))
}
function movie(i){
 let q=quests[i]
 pop(pad(i+1)+' • '+q.title,'<video controls playsinline></video><p>'+q.desc+'</p><div class="row"><button id="back">เลือกบท</button><button id="next" class="prime">'+(i===19?'จบเรื่อง':'บทถัดไป')+'</button></div>')
 if(joined){watch=true;act('watch',{on:true})}
 let v=modal.querySelector('video')
 $('back').onclick=chapters;$('next').onclick=()=>i<19?movie(i+1):modal.close()
 v.onerror=()=>{
  if(!v.isConnected)return
  let link=document.createElement('a')
  link.href='https://github.com/niasmin/Zombie-Reset/releases/download/v1.0.0/story.mp4'
  link.textContent='ดาวน์โหลด story.mp4 ไปวางข้าง server.cjs'
  v.replaceWith(link)
 }
 v.src='story.mp4#t='+q.start;v.ontimeupdate=()=>{if(v.currentTime>=q.end)v.pause()};v.play().catch(()=>{})
}
$('story').onclick=async()=>{await loaded;chapters()}
let saved=JSON.parse(localStorage.getItem('resetHero2')||'null')
if(saved&&!localStorage.resetRoster)localStorage.resetRoster=JSON.stringify([saved]);if(saved)$('startText').textContent='เล่นต่อ 2D'
$('start').onclick=async()=>{
 await loaded
 if(saved){
 let roster=JSON.parse(localStorage.getItem('resetRoster')||'[]')
 pop('เลือกผู้รอดชีวิต',roster.map((a,i)=>'<button class="wide '+(a.key===saved.key?'prime':'')+'" data-pick="'+i+'">'+clean(a.name)+' · '+roles[a.c]+'</button>').join('')+'<button id="create" class="wide">+ สร้างตัวละครใหม่</button>')
 modal.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{modal.close();connect(roster[b.dataset.pick])})
 $('create').onclick=()=>{saved=null;$('start').onclick();saved=JSON.parse(localStorage.resetHero2)}
 return
 }
 pop('สร้างผู้รอดชีวิต','<input maxlength="16" id="name" placeholder="ชื่อตัวละคร" autocomplete="off"><div class="cards">'+roles.map((n,i)=>'<button data-c="'+i+'"><canvas width="80" height="90"></canvas>'+n+'</button>').join('')+'</div><p id="explain"></p><button id="join" class="prime wide">เข้าสู่เมืองร้าง　→</button>')
 let cards=modal.querySelectorAll('[data-c]')
 cards.forEach((b,j)=>{sprite(b.firstChild.getContext('2d'),40,79,{c:j},0,1,1.27);b.onclick=()=>{selected=j;cards.forEach((v,k)=>v.classList.toggle('active',j===k));$('explain').textContent=info[j]}})
 cards[selected].click()
 $('join').onclick=()=>{let name=$('name').value.trim();if(!name){$('name').focus();$('name').placeholder='กรุณาตั้งชื่อก่อนเข้าเกม';return}
 let key=[...crypto.getRandomValues(new Uint8Array(24))].map(v=>v.toString(16).padStart(2,'0')).join('')
 modal.close();connect({name,key,c:selected})}
 $('name').onkeydown=e=>{if(e.key==='Enter')$('join').click()}
}
function act(a,props={}){acts.push({a,...props});if(mode==='ws'&&ws.readyState===1)send()}
function packet(){
 let dx=joy?.x||padMove.x||(+!!keys.d-!!keys.a),dy=joy?.y||padMove.y||(+!!keys.s-!!keys.w)
 if(modal.open||document.activeElement===$('say'))dx=dy=0
 return {seq:++seq,dx,dy,acts:acts.splice(0,10)}
}
function send(){if(mode==='ws'&&ws.readyState===1)ws.send(JSON.stringify(packet()))}
setInterval(send,100)
async function poll(){
 if(mode!=='http')return
 try{
 let r=await fetch('sync',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...hero,...packet(),session,join:!session}),signal:AbortSignal.timeout(5000)})
 if(!r.ok)throw Error()
 let v=await r.json();session=v.session;receive(v)
 }catch{session=null;if(!joined)$('startText').textContent='ลองเชื่อมต่อใหม่…';toast('กำลังเชื่อมต่ออีกครั้ง…');return setTimeout(poll,1800)}
 setTimeout(poll,90)
}
function connect(h){
 if(mode)return
 hero=h;mode='ws';$('startText').textContent='กำลังเชื่อมต่อ'
 ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/live')
 ws.onopen=()=>ws.send(JSON.stringify({...hero,...packet()}))
 ws.onmessage=e=>receive(JSON.parse(e.data))
 ws.onclose=()=>{mode='http';poll()}
 setTimeout(()=>{if(!joined&&mode==='ws')ws.close()},3600)
}
function receive(v){
 let won=s?.q===19&&v.q===20
 s=v;me=s.ps.find(p=>p.id===s.id)
 if(!joined){
 joined=true;saved=hero;let roster=JSON.parse(localStorage.getItem('resetRoster')||'[]');if(!roster.some(a=>a.key===hero.key))roster.push(hero);localStorage.resetRoster=JSON.stringify(roster);localStorage.setItem('resetHero2',JSON.stringify(hero));$('lobby').hidden=true;$('world').hidden=false;resize()
 toast('แตะพื้นเพื่อเดิน • แตะศัตรูเพื่อต่อสู้ • กดภารกิจเพื่อหาทาง')
 requestAnimationFrame(draw)
 }
 for(let e of v.events){fx.push({...e,time:performance.now()});if(e.type==='beam')beep(225);if(e.type==='ring')beep(520)}
 if(v.notes.length)toast(v.notes.join(' / '))
 hud()
 if(won){
 pop('ภารกิจสุดท้ายสำเร็จ','<em>ผู้รอดชีวิต • ครบทั้ง 20 บท</em><p>คุณผ่านเมืองร้างและศูนย์วิจัยใต้ดินมาแล้ว พร้อมกับกำจัดศัตรู '+s.kills+' ตัว ดูตอนจบของเรื่อง หรือกลับไปช่วยผู้รอดชีวิตคนอื่นในโลกออนไลน์ได้เสมอ</p><button id="lastChapter" class="wide prime">ดูตอนจบ</button><button id="again" class="wide">ออกสำรวจต่อ</button>')
 $('lastChapter').onclick=()=>movie(19);$('again').onclick=()=>modal.close()
 }
}
function change(id,v){if(prev[id]!==v){$(id).innerHTML=v;prev[id]=v}}
function hud(){
 let q=quests[s.q]
 change('stats','<div class="between"><b>'+clean(me.name)+'</b><em>Lv. '+me.lv+'</em></div><div class="meter"><i style="width:'+100*me.hp/me.mh+'%"></i></div><div class="between"><span>'+me.hp+' / '+me.mh+' HP</span><span style="color:#ffda7b">◈ '+s.gold+'</span></div><div class="meter xp"><i style="width:'+100*s.xp/s.need+'%"></i></div>')
 change('where',icon('map')+zones[s.z]+' · '+s.count+' คน')
 change('quest',q?'<small>QUEST　'+pad(s.q+1)+' / 20</small><b>'+q.title+'</b><em>'+(s.n>=q.count?'✓ รับรางวัล →':s.z!==q.zone?'ไปยัง'+zones[q.zone]:labels[q.kind]+'　'+s.n+'/'+q.count+'　›')+'</em>':'<em>★ ผ่านครบ 20 บท</em><br>เปิดบันทึกเรื่องราว')
 change('feed',s.chat.slice(-3).map(o=>'<div><em>'+clean(o.name)+'</em>　'+clean(o.text)+'</div>').join(''))
 s.cd.forEach((v,i)=>$('cd'+i).textContent=v>0&&i?Math.ceil(v/1000):'')
 $('meds').textContent='R • '+s.med
}
function objective(a){let q=quests[s.q];return q&&s.n<q.count&&q.zone===s.z&&(a.kind?q.kind===a.kind:a.type!=null&&(q.kind==='kill'||q.kind===['','elite','boss'][a.type]))}
function guide(){
 let targets=[...s.ms,...s.nodes].filter(objective).sort((a,b)=>Math.hypot(me.x-a.x,me.y-a.y)-Math.hypot(me.x-b.x,me.y-b.y))
 if(targets.length)go(targets[0]);else toast('รอเป้าหมายเกิดใหม่สักครู่')
}
function mission(){
 let q=quests[s.q];if(!q)return chapters()
 let done=s.n>=q.count,diff=s.z!==q.zone
 pop('บท '+(s.q+1)+' • '+q.title,'<p>'+q.desc+'</p><em>'+labels[q.kind]+'　'+s.n+' / '+q.count+'</em><p>'+zones[q.zone]+' • รางวัล 45 เหรียญ + 55 XP + ยา 1 ขวด</p><button class="prime wide" id="track">'+(done?'รับรางวัล':diff?'เดินทางไป'+zones[q.zone]:'ไปยังเป้าหมายที่ใกล้ที่สุด')+'</button><button class="wide" id="video">'+icon('play')+' ดูวิดีโอบทนี้</button>')
 $('track').onclick=()=>{modal.close();if(done)act('claim');else if(diff)act('warp');else guide()}
 $('video').onclick=()=>movie(s.q)
}
$('quest').onclick=mission
$('where').onclick=()=>{pop('เดินทาง','<p>ค่ายทางซ้ายบนของแต่ละพื้นที่จะฟื้นพลังชีวิตให้คุณ</p><button id="warp" class="wide prime">ไปยัง'+zones[1-s.z]+'</button>');$('warp').onclick=()=>{act('warp');modal.close()}}
$('team').onclick=()=>{
 pop('ปาร์ตี้ • '+s.count+' คนออนไลน์','<p>กรอกรหัสเดียวกับเพื่อนเพื่อร่วมทีม สมาชิกที่อยู่ใกล้จะแชร์ค่าประสบการณ์ เหรียญ และยอดกำจัด</p><input id="code" maxlength="14" placeholder="ตั้งหรือกรอกรหัสกลุ่ม" value="'+clean(s.party)+'"><button id="party" class="prime wide">เข้าปาร์ตี้</button>'+(s.party?'<button class="wide" id="leave">ออกจากปาร์ตี้</button>':'')+'<p>ผู้เล่นใน'+zones[s.z]+'</p>'+s.ps.map(p=>'<div class="between"><span>'+clean(p.name)+' • Lv. '+p.lv+'</span><em>'+clean(p.party||'อิสระ')+'</em></div>').join(''))
 $('party').onclick=()=>{act('party',{text:$('code').value});modal.close()}
 if($('leave'))$('leave').onclick=()=>{act('party',{text:''});modal.close()}
}
$('bag').onclick=()=>{
 pop('กระเป๋า • ◈ '+s.gold,'<em>'+roles[me.c]+' Lv. '+me.lv+'</em><p>พลังโจมตี '+s.power+' • พลังชีวิตสูงสุด '+me.mh+'<br>XP '+s.xp+' / '+s.need+' • กำจัดแล้ว '+s.kills+' ตัว</p>'+['gear','armor','med'].map((k,i)=>'<button class="wide" data-buy="'+k+'">'+['เพิ่มพลังแกน +6','เสริมเกราะ HP +16','ซื้อยาฟื้นพลัง 50%'][i]+'　◈ '+(i===2?15:35+30*s[k])+'</button>').join('')+'<p>แกน +'+s.gear+'　เกราะ +'+s.armor+'　ยา '+s.med+' ขวด</p>')
 modal.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>{act('buy',{item:b.dataset.buy});modal.close()})
}
$('menu').onclick=()=>{
 pop('ระบบ','<em>'+roles[me.c]+'</em><p>'+info[me.c]+'</p><p>WASD / แตะพื้นหรือลากเพื่อเดิน<br>Space / แตะศัตรูเพื่อโจมตีต่อเนื่อง<br>Q พลังหมู่　E โล่และฟื้นพลัง　R ยา<br>แตะกล่อง ผลึก หรือเสาสื่อสารเพื่อเก็บ<br>หลบวงแดงของบอสก่อนที่พลังจะปะทุ</p><p>จอย Xbox / PlayStation<br>ก้านซ้ายเดิน　A/✕ โจมตี　X/□ พลังหมู่<br>B/○ โล่　Y/△ ยา　Start เมนู　Select ภารกิจ<br>LB เดินทาง　RB กระเป๋า　↑ ปาร์ตี้<br>ในเมนูใช้ปุ่มทิศทางเลือก A ตกลง B ปิด</p><button class="wide" id="journal">บันทึกเนื้อเรื่อง</button><button class="wide" id="snd">เสียง '+(sound?'เปิด':'ปิด')+'</button><button class="wide" id="exit">กลับหน้าหลัก</button>')
 $('journal').onclick=chapters;$('snd').onclick=()=>{audio();modal.close()};$('exit').onclick=()=>location.reload()
}
$('chat').onsubmit=e=>{e.preventDefault();if($('say').value)act('talk',{text:$('say').value});$('say').value='';$('say').blur()}
$('skills').innerHTML=[3,2,1,0].map(i=>'<button data-i="'+i+'" title="'+['โจมตี','พลังหมู่','โล่และฟื้นพลัง','ใช้ยา'][i]+'" style="color:'+['#15230c','#cca5ff','#6ce8fa','#ff9191'][i]+'">'+icon(['hit','burst','shield','med'][i])+'<i id="cd'+i+'"></i><b '+(i===3?'id="meds"':'')+'>'+['Space','Q','E','R'][i]+'</b></button>').join('')
$('skills').querySelectorAll('button').forEach(b=>b.onclick=()=>act('skill',{i:+b.dataset.i}))
document.onkeydown=e=>{
 if(!joined||modal.open||document.activeElement===$('say'))return
 let k=e.key.toLowerCase();if(k==='enter'){e.preventDefault();$('say').focus();return}
 if(e.repeat)return
 let i=['Space','KeyQ','KeyE','KeyR'].indexOf(e.code)
 if(i>=0){e.preventDefault();act('skill',{i})}
 if(['KeyW','KeyA','KeyS','KeyD'].includes(e.code)){keys[e.code.slice(-1).toLowerCase()]=true;send()}
}
document.onkeyup=e=>{delete keys[e.code.slice(-1).toLowerCase()];send()}
window.onblur=()=>{keys={};joy=null;$('stick').hidden=true}
// Controllers follow the browser's standard Gamepad layout (Xbox / PlayStation).
let padMove={x:0,y:0},padPrev=[],padNav=0
const padAxis=v=>Math.abs(v)<.2?0:(v-Math.sign(v)*.2)/.8
function padItems(scope){return[...scope.querySelectorAll('button,a[href],input,select')].filter(b=>!b.disabled&&b.getClientRects().length&&!b.closest('[hidden]'))}
function padFocus(scope,dx,dy){
 let all=padItems(scope),now=document.activeElement;if(!all.length)return
 if(!all.includes(now)){(all.find(b=>b.classList.contains('prime'))||all[0]).focus();return}
 let a=now.getBoundingClientRect(),best,score=1/0
 for(let b of all){if(b===now)continue;let r=b.getBoundingClientRect(),x=r.x+r.width/2-a.x-a.width/2,y=r.y+r.height/2-a.y-a.height/2,along=x*dx+y*dy,side=Math.abs(x*dy-y*dx);if(along>1&&along+side*2.5<score){score=along+side*2.5;best=b}}
 if(best){best.focus();best.scrollIntoView({block:'nearest'})}
}
function padPoll(now){
 requestAnimationFrame(padPoll)
 let g=[...(navigator.getGamepads?.()||[])].find(g=>g?.connected)
 if(!g){if(padMove.x||padMove.y){padMove={x:0,y:0};send()}return}
 let held=g.buttons.map(b=>b.pressed||b.value>.5),prev=padPrev,hit=i=>held[i]&&!prev[i],lx=padAxis(g.axes[0]||0),ly=padAxis(g.axes[1]||0)
 if(held.some((v,i)=>v&&!prev[i])||lx||ly)document.body.classList.add('joy')
 padPrev=held
 let typing=document.activeElement?.matches('input:not([type=checkbox]),textarea')
 if(modal.open||!joined){
  if(padMove.x||padMove.y){padMove={x:0,y:0};send()}
  let scope=modal.open?modal:document,dx=(held[15]?1:0)-(held[14]?1:0)||Math.round(lx),dy=(held[13]?1:0)-(held[12]?1:0)||Math.round(ly)
  if(dx||dy){if(now>=padNav){padFocus(scope,dx,dy);padNav=now+(padNav?160:380)}}else padNav=0
  if(hit(0)&&padItems(scope).includes(document.activeElement)){if(typing&&$('join'))$('join').click();else document.activeElement.click()}
  if(modal.open&&(hit(1)||hit(9))){if(typing)document.activeElement.blur();else modal.close()}
  return
 }
 if(typing){if(hit(1)||hit(0))document.activeElement.blur();return}
 let x=Math.round(lx*10)/10,y=Math.round(ly*10)/10
 if(x!==padMove.x||y!==padMove.y){padMove={x,y};send()}
 ;[0,2,1,3].forEach((b,i)=>{if(hit(b))act('skill',{i})})
 if(hit(9))$('menu').click()
 if(hit(8))$('quest').click()
 if(hit(4)||hit(14))$('where').click()
 if(hit(5)||hit(15))$('bag').click()
 if(hit(12))$('team').click()
}
addEventListener('gamepadconnected',e=>{document.body.classList.add('joy');toast('เชื่อมต่อจอยแล้ว • '+e.gamepad.id.split('(')[0].trim())})
addEventListener('gamepaddisconnected',()=>{padPrev=[];padMove={x:0,y:0};send();toast('จอยหลุดการเชื่อมต่อ')})
addEventListener('pointerdown',()=>document.body.classList.remove('joy'))
requestAnimationFrame(padPoll)
// Pixel characters use independent leg, torso, hair and energy layers.
function sprite(g,x,y,a,step,dir,scale=1){
 let monster=a.type!=null,boss=a.type===2,elite=a.type===1,c=a.c||0
 let accent=monster?(boss?'#e966ff':elite?'#ff8c4a':'#a8eb69'):tints[c],ink='#0e131e',coat=monster?(boss?'#642986':elite?'#824135':'#4b554d'):['#273745','#463777','#1a6068'][c],skin=monster?(boss?'#a57aca':'#8da68a'):'#f5c6a4',hair=monster?'#35443e':['#202534','#e2d3ff','#71e3d6'][c]
 g.save();g.translate(Math.round(x),Math.round(y));let k=scale*(boss?4.9:elite?3.4:monster?2.55:2.9);g.scale(dir*k,k)
 function r(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
 r(-5,-6+step,4,6,ink);r(1,-6-step,4,6,ink);r(-4,-5+step,2,3,coat);r(2,-5-step,2,3,coat);r(-5,-2+step,5,1,'#46515f');r(1,-2-step,5,1,'#46515f')
 g.translate(0,-Math.abs(step))
 if(!monster){r(-6,-14,11,8,ink);r(-7,-8,3,4,coat);r(-8,-6,2,3,accent);r(-5,-4,2,2,ink)}
 r(-5,-14,10,10,ink);r(-4,-13,8,7,coat);r(-4,-9,7,1,'#18202a');r(1,-12,1,6,accent);r(-3,-12,2,2,'#ffffff55');r(-4,-6,3,1,'#7c7880')
 r(-7,-13,4,7,ink);r(-6,-12,2,4,coat);r(-6,-8,2,2,skin);r(4,-13,3,7,ink);r(4,-12,2,4,coat);r(5,-8,2,2,skin)
 if(monster){r(4,-12,6,3,ink);r(5,-12,4,2,skin);r(9,-13,1,2,skin);r(-3,-10,2,2,'#862c40');g.translate(2,1)}
 if(boss||elite){for(let side of [-1,1]){r(side*6-2,-16,5,5,ink);r(side*6-1,-18,3,6,accent);r(side*6,-20,1,7,'#fff2ed')}}
 r(-5,-22,10,9,ink);r(-6,-20,12,6,ink);r(-4,-20,9,6,skin);r(-5,-17,2,2,skin);r(-3,-15,7,1,monster?'#62756c':'#d49673')
 r(-1,-18,1,2,ink);r(3,-18,1,2,ink);r(-2,-18,2,1,monster?'#fc4634':'#fafaff');r(3,-18,2,1,monster?'#fc4634':'#fff')
 if(!monster){r(-6,-21,3,6,ink);r(-4,-23,9,3,ink);r(-3,-24,5,2,ink);r(-5,-22,10,3,hair);r(-6,-20,4,3,hair);r(-3,-23,5,2,hair);r(-3,-21,2,4,hair);r(0,-21,2,3,hair);r(4,-21,3,2,hair);r(-4,-22,5,1,'#ffffff42');r(-5,-14,9,2,accent);r(-6,-15,4,2,coat)
 if(c===1){r(-7,-20,2,9,hair);r(-8,-14,2,5,hair)}
 if(c===2){r(-6,-23,4,3,'#fff');r(-5,-24,1,5,'#ff6075');r(-6,-22,3,1,'#ff6075')}
 r(7,-10,2,3,ink);r(7,-11,2,3,accent);r(6,-10,4,1,'#fff');r(8,-12,1,5,'#fff')
 }else{r(-5,-21,8,2,hair);r(-6,-20,2,4,hair);r(-2,-15,4,1,'#401a24');r(-2,-21,2,2,'#894455');r(1,-14,2,2,'#913343');if(boss){r(-6,-25,2,6,accent);r(4,-25,2,6,accent);r(-4,-22,8,2,'#32174c');r(-1,-24,2,4,'#ebceff')}}
 g.restore()
}
let W,H,zoom,cam={x:0,y:0},dpr
function resize(){W=innerWidth;H=innerHeight;dpr=Math.min(devicePixelRatio||1,2);field.width=W*dpr;field.height=H*dpr;zoom=Math.max(W/1536,H/1024,Math.min(1.45,Math.max(.82,W/1160)))}
window.onresize=resize
function go(a){act('go',{x:a.x,y:a.y,id:a.id})}
field.onpointerdown=e=>{field.setPointerCapture(e.pointerId);joy={x:0,y:0,u:e.clientX,v:e.clientY}}
field.onpointermove=e=>{if(!joy)return
 let a=e.clientX-joy.u,b=e.clientY-joy.v,l=Math.hypot(a,b)
 if(l>9||joy.drag){joy.drag=true;joy.x=a/Math.max(l,1);joy.y=b/Math.max(l,1);let stick=$('stick');stick.hidden=false;stick.style.left=joy.u-49+'px';stick.style.top=joy.v-49+'px';stick.firstChild.style.transform='translate('+joy.x*29+'px,'+joy.y*29+'px)'}}
field.onpointerup=e=>{
 if(joy&&!joy.drag){
 let x=e.clientX/zoom+cam.x,y=e.clientY/zoom+cam.y
 let near=a=>Math.hypot(a.x-x,a.y-y-(a.type===2?54:25))
 let found=[...s.ms,...s.nodes].sort((a,b)=>near(a)-near(b))[0]
 go(found&&near(found)<(found.type===2?70:47)?found:{x,y})
 }
 joy=null;$('stick').hidden=true;send()
}
field.onpointercancel=window.onblur
function ellipse(x,y,w,h,c,fill=true,l=2){
 ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2)
 if(fill){ctx.fillStyle=c;ctx.fill()}else{ctx.strokeStyle=c;ctx.lineWidth=l;ctx.stroke()}
}
function text(x,y,t,c='#fff',size=14,bg=false){
 ctx.font='800 '+size+'px K';ctx.textAlign='center';ctx.textBaseline='middle'
 if(bg){let w=ctx.measureText(t).width+14;ctx.fillStyle='#061016ce';ctx.beginPath();ctx.roundRect(x-w/2,y-size*.8,w,size*1.55,4);ctx.fill()}
 ctx.lineWidth=3;ctx.strokeStyle='#080e16';ctx.strokeText(t,x,y);ctx.fillStyle=c;ctx.fillText(t,x,y)
}
function glow(x,y,c,r){let g=ctx.createRadialGradient(x,y,1,x,y,r);g.addColorStop(0,c);g.addColorStop(1,'transparent');ellipse(x,y,r,r,g)}
function marker(x,y,t){y+=Math.sin(t/240)*4;text(x,y,'♦','#ecff65',22)}
function item(a,t){
 let {x,y,kind}=a,hot=objective(a),col=kind==='box'?'#ffc369':kind==='radio'?'#6cdcff':'#db9dff'
 ellipse(x,y,23,7,'#0007');glow(x,y-16,col+'66',32)
 let r=(u,v,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x+u,y+v,w,h)}
 if(kind==='box'){
 r(-19,-29,38,29,'#28231f');r(-16,-26,32,23,'#86542b');r(-16,-26,32,8,'#efa548');r(-17,-18,34,3,'#382721')
 for(let i of [-12,9])r(i,-27,4,25,'#e6cc88');r(-4,-19,8,7,'#211b16');r(-2,-18,4,4,'#fff49a')
 }else if(kind==='radio'){
 r(-13,-35,26,35,'#142631');r(-10,-32,20,12,col);r(-9,-31,18,8,'#338daa');r(-8,-15,16,2,col);r(-8,-10,11,2,col);r(6,-52,3,18,'#142631');r(5,-54,5,5,t%1200<600?'white':col)
 }else{ctx.save();ctx.translate(x,y-21+Math.sin(t/300)*4);ctx.scale(.65,1);ctx.rotate(.785);ctx.fillStyle='#7449c5';ctx.fillRect(-14,-14,28,28);ctx.fillStyle=col;ctx.fillRect(-14,-14,17,22);ctx.fillStyle='#ffeaff';ctx.fillRect(-12,-11,7,16);ctx.restore()}
 if(hot){ellipse(x,y,29,12,'#e9fa50',false);marker(x,y-65,t)}
}
function draw(t){
 let dt=Math.min(70,t-drawTime);drawTime=t
 const people=[...s.ps,...s.ms]
 for(let a of people){
 let p=positions[a.id]??={x:a.x,y:a.y,dir:1}
 let dx=a.x-p.x,dy=a.y-p.y,d=Math.hypot(dx,dy)
 if(Math.abs(dx)>1)p.dir=Math.sign(dx)
 let ratio=d>170?1:1-Math.exp(-dt/65)
 p.x+=dx*ratio;p.y+=dy*ratio;p.walk=d>2
 }
 let self=positions[s.id]
 cam.x=Math.max(0,Math.min(1536-W/zoom,self.x-W/zoom/2));cam.y=Math.max(0,Math.min(1024-H/zoom,self.y-H/zoom/2))
 let k=dpr*zoom;ctx.setTransform(k,0,0,k,-cam.x*k,-cam.y*k);ctx.imageSmoothingEnabled=false
 ctx.fillStyle='#171923';ctx.fillRect(0,0,1536,1024)
 if(maps[s.z].naturalWidth)ctx.drawImage(maps[s.z],0,0,1536,1024)
 ctx.fillStyle='#070f1c22';ctx.fillRect(0,0,1536,1024)
 ellipse(215,300,122,122,'#73ffb110');ellipse(215,300,122,122,'#74ffc568',false)
 text(215,181,'✚  ค่ายฟื้นพลัง','#8cffbe',14,true)
 if(s.target){let x=s.target.x,y=s.target.y;ctx.beginPath();ctx.moveTo(self.x,self.y);ctx.lineTo(x,y);ctx.setLineDash([4,10]);ctx.lineDashOffset=-t/60;ctx.strokeStyle='#d6fc79b0';ctx.lineWidth=2;ctx.stroke();ctx.setLineDash([]);ellipse(x,y,21,10,'#e5ff9b',false)}
 for(let a of s.ms)if(a.wind){ellipse(a.x,a.y,150,150,'#ff182d50');ellipse(a.x,a.y,150,150,'#ff5544',false,3)}
 for(let a of [...people,...s.nodes].sort((a,b)=>a.y-b.y)){
 if(a.kind){item(a,t);continue}
 let p=positions[a.id],x=Math.round(p.x),y=Math.round(p.y),mine=a.id===s.id,monster=a.type!=null,boss=a.type===2,hot=objective(a)
 if(!a.hp){text(x,y-12,'✚','#ff6e82',32);continue}
 ellipse(x,y, boss?44:24,boss?13:8,'#03091488')
 if(mine||s.target?.id===a.id)ellipse(x,y,28,11,mine?'#c1ff42':'#ff625f',false,2.5)
 if(a.guard||a.watch)ellipse(x,y-30,43,47,'#80f7ff',false,2)
 if(boss)glow(x,y-40,'#bb43e677',88)
 sprite(ctx,x,y,a,p.walk?Math.round(Math.sin(t/73)*1.6):0,p.dir)
 let top=y-(boss?133:a.type===1?94:monster?69:81)
 if(!monster)text(x,top,(a.watch?'▶ ':'')+a.name,mine?'#d5ff84':me.party&&a.party===me.party?'#89ecff':'white',14,true)
 else{
 if(a.type)text(x,top-17,boss?(s.z?'อสูรแกนกลาง':'ราชาซอมบี้'):'ผู้กลายพันธุ์',boss?'#ef9aff':'#ffd391',14,true)
 if(hot)marker(x,top-(a.type?43:17),t)
 }
 if(!mine||me.hp<me.mh){let w=boss?100:46;ctx.fillStyle='#17131c';ctx.fillRect(x-w/2-1,top+7,w+2,6);ctx.fillStyle=monster?'#ff6564':'#53ed89';ctx.fillRect(x-w/2,top+8,w*a.hp/a.mh,4)}
 }
 fx=fx.filter(e=>t-e.time<800)
 for(let e of fx){
 let f=(t-e.time)/800;ctx.globalAlpha=1-f*f
 if(e.type==='text')text(e.x,e.y-66-f*59,e.value,e.color,19)
 if(e.type==='ring')ellipse(e.x,e.y,e.value*Math.sqrt(f),e.value*Math.sqrt(f)*.85,e.color,false,7*(1-f))
 if(e.type==='beam'&&f<.35){
 let [x,y]=e.value;ctx.beginPath();ctx.moveTo(e.x,e.y-27);ctx.lineTo(x,y-30);ctx.strokeStyle=e.color;ctx.lineWidth=7-14*f;ctx.stroke()
 glow(x,y-30,e.color,37);for(let j=0;j<8;j++)ellipse(x+Math.cos(j*3)*99*f,y-30+Math.sin(j*3)*99*f,3,3,'white')
 }
 ctx.globalAlpha=1
 }
 ctx.setTransform(dpr,0,0,dpr,0,0)
 for(let i=0;i<27;i++){let x=(i*138.71+t/65)%W,y=H-(i*82.2+t/45)%H;ellipse(x,y,1.4,1.4,s.z?'#acdcff93':'#ffcd7994')}
 if(!me.hp)text(W/2,H/2,'หมดสติ • กำลังกลับค่าย','#ffb3af',21,true)
 requestAnimationFrame(draw)
}

fetch('/ResetAction.zip',{method:'HEAD'}).then(r=>{
 if(!r.ok){
  const link=$('download')
  link.href='/action'
  link.removeAttribute('download')
  link.textContent='แอ็กชัน 3D • เล่นกับเพื่อน'
 }
}).catch(()=>{})
