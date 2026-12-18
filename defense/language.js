export const en={
 sound:'Sound',full:'Fullscreen',eyebrow:'Outpost 07  /  Survival',intro:'Defend the last settlement at dusk. Take the high ground and hold the perimeter with eight survivors.',
 manual:'Field manual',settings:'Settings',credits:'Credits & licenses',location:'Northern perimeter',deploy:'Enter camp',loading:'Loading',
 health:'Camp',skip:'Skip prep',open:'Buy supplies',weapons:'Weapons',reload:'Reload',pause:'Pause',aim:'Aim',fire:'Fire',frag:'Grenade',back:'Back',
 camp:'Outpost 07',prep:'Preparation',assault:'Under attack',wave:'Wave',rally:'To your posts',enemies:'infected left',
 supply:'Supply',climb:'Climb a stairway to reach the firing line.',visit:'Visit a supply counter to restock.',defend:'Watch the red contacts. Protect every wall.',attack:'Wall under attack',danger:'Camp critical',
 pistol:'Service pistol',rifle:'Bolt-action rifle',auto:'Light machine gun',grenade:'Fragmentation grenade',
 killed:'Elimination',head:'Headshot',won:'Wave cleared',empty:'Out of ammo',reloading:'Reloading',loadingFail:'The camp could not load. Check your connection and WebGL 2 support, then try again.',retry:'Try again',
 play:'Resume',again:'Defend again',paused:'Paused',lost:'Camp overrun',finished:'Waves cleared',kills:'Your eliminations',heads:'Headshots',time:'Time survived',best:'Best wave',quit:'Return to title',confirm:'Leave the outpost?',forfeit:'Your current run will end.',leave:'End run',cancel:'Stay',
 store:'Supply station',stock:'Reserve',rounds:'rounds',buy:'Buy',range:'Approach the counter.',poor:'Not enough cash',bought:'Added to supplies',fullStock:'Full',funds:'Balance',fullBag:'At capacity',
 controls:'Controls',move:'Move',sprint:'Sprint',look:'Look around',aimHold:'Aim (hold)',swap:'Change weapon',throw:'Throw grenade',use:'Buy supplies at a counter',mouse:'Mouse',left:'Left click',right:'Right click',scroll:'Wheel',drag:'Drag on the right to look around. Use the left stick to move and the buttons on the right for combat. Push the stick to the edge to sprint.',
 guide:'Your camp has 10,000 shared health. The run ends when it reaches zero. Each cleared wave pays cash and gives you three minutes to prepare. Skipping leaves five seconds for guards to get into position.',
 legend:'Follow the amber crates to the counters. The four stairs lead to the perimeter. Blue dots are your guards. Red dots are infected.',
 sensitivity:'Look sensitivity',volume:'Sound volume',graphics:'Graphics',low:'Performance',balanced:'Balanced',ultra:'Cinematic',autoPreset:'Automatic',apply:'Apply',qualityHint:'Graphics changes take effect on the next page load.',reset:'Defaults',hint:'WASD to move  ·  Right click to aim  ·  Left click to fire',fallback:'Drag to look around. Press F to fire.',map:'Perimeter map',north:'North',east:'East',south:'South',west:'West',compass:['N','E','S','W']
}
export let t=en
export function refresh(){
 for(let e of document.querySelectorAll('[data-i]'))e.textContent=t[e.dataset.i]
 for(let e of document.querySelectorAll('[data-tip]')){
  e.title=t[e.dataset.tip];e.setAttribute('aria-label',e.title)
 }
}
en.ambient=[
 [
  ['Mara','The radio picked up a voice last night.'],
  ['Cal','From the towers?'],
  ['Mara','Farther north. I’ll try again after dark.'],
  ['Cal','The west wall needed another row of sandbags.'],
  ['Mara','We used the last ones this morning.'],
  ['Cal','Then I’ll go through the old sacks by the generator.']
 ],
 [
  ['Jon','Keep a place by the fire for the night watch.'],
  ['Lin','They get the last of the coffee, too.'],
  ['Jon','I’ll tell them when I take the north wall.'],
  ['Lin','Did you hear that? Out past the road.'],
  ['Jon','Branches. Wind’s picking up.'],
  ['Lin','I’ll check the tower anyway.']
 ]
]
en.distance='m'
en.fortification='Outpost'
en.bunk='Bunk'
en.language='Language'
en.station='Supply'
en.tent='Bunk'
en.voice='Survivors'
export const th={
 language:'ภาษา', sound:'เสียง',full:'เต็มหน้าจอ',eyebrow:'ด่าน 07  /  เอาชีวิตรอด',intro:'ยามโพล้เพล้ ฝูงซอมบี้กำลังมุ่งหน้ามายังค่ายสุดท้าย ขึ้นแนวกำแพงแล้วร่วมป้องกันค่ายกับผู้รอดชีวิตอีก 8 คน',
 manual:'คู่มือภาคสนาม',settings:'ตั้งค่า',credits:'เครดิตและสิทธิ์การใช้งาน',location:'แนวป้องกันทิศเหนือ',deploy:'เข้าค่าย',loading:'กำลังโหลด',
 health:'พลังค่าย',skip:'ข้ามช่วงเตรียมตัว',open:'ซื้อเสบียง',weapons:'เปลี่ยนปืน',reload:'เติมกระสุน',pause:'พักเกม',aim:'เล็ง',fire:'ยิง',frag:'ระเบิดมือ',back:'กลับ',
 camp:'ด่าน 07',prep:'เตรียมป้องกัน',assault:'ซอมบี้บุก',wave:'ระลอกที่',rally:'เข้าประจำตำแหน่ง',enemies:'ซอมบี้ที่เหลือ',
 supply:'เสบียง',climb:'ขึ้นบันไดไปยังแนวยิงบนกำแพง',visit:'เติมกระสุนและระเบิดที่จุดเสบียง',defend:'ดูจุดสีแดงบนแผนที่ แล้วช่วยกันป้องกันกำแพงทั้งสี่ด้าน',attack:'กำแพงถูกโจมตี',danger:'ค่ายใกล้พัง',
 pistol:'ปืนพกประจำกาย',rifle:'ปืนไรเฟิลลูกเลื่อน',auto:'ปืนกลเบา',grenade:'ระเบิดมือสะเก็ด',
 killed:'กำจัดซอมบี้',head:'ยิงเข้าศีรษะ',won:'ป้องกันสำเร็จ',empty:'กระสุนหมด',reloading:'กำลังเติมกระสุน',loadingFail:'โหลดค่ายไม่สำเร็จ โปรดตรวจสอบการเชื่อมต่อและการรองรับ WebGL 2 แล้วลองอีกครั้ง',retry:'ลองอีกครั้ง',
 play:'เล่นต่อ',again:'เริ่มป้องกันใหม่',paused:'พักเกม',lost:'ค่ายแตก',finished:'ระลอกที่ป้องกันได้',kills:'ซอมบี้ที่คุณกำจัด',heads:'ยิงเข้าศีรษะ',time:'เวลาที่รอดชีวิต',best:'ระลอกสูงสุด',quit:'กลับหน้าหลัก',confirm:'ออกจากค่ายหรือไม่',forfeit:'การเล่นรอบนี้จะสิ้นสุดลงเมื่อออกจากค่าย',leave:'จบการเล่นรอบนี้',cancel:'อยู่ต่อ',
 store:'จุดเสบียง',stock:'สำรอง',rounds:'นัด',buy:'ซื้อ',range:'เดินเข้าไปใกล้เคาน์เตอร์',poor:'เงินไม่พอ',bought:'เพิ่มเสบียงแล้ว',fullStock:'เต็ม',funds:'เงินคงเหลือ',fullBag:'เก็บเพิ่มไม่ได้แล้ว',
 controls:'การควบคุม',move:'เคลื่อนที่',sprint:'วิ่งเร็ว',look:'หมุนมุมมอง',aimHold:'เล็ง (กดค้าง)',swap:'เปลี่ยนอาวุธ',throw:'ขว้างระเบิด',use:'ซื้อที่เคาน์เตอร์เสบียง',mouse:'เมาส์',left:'คลิกซ้าย',right:'คลิกขวา',scroll:'ล้อเมาส์',drag:'ลากหน้าจอด้านขวาเพื่อหมุนมุมมอง ใช้แป้นด้านซ้ายเพื่อเดิน ดันจนสุดเพื่อวิ่งเร็ว และแตะปุ่มทางขวาเพื่อเล็ง ยิง เปลี่ยนปืน เติมกระสุน หรือขว้างระเบิด',
 guide:'ทุกคนใช้พลังค่าย 10,000 หน่วยร่วมกัน ถ้าพลังหมด เกมจะจบลง เมื่อป้องกันสำเร็จแต่ละระลอก คุณจะได้รับเงินและมีเวลาเตรียมตัว 3 นาที หากข้าม ทหารจะมีเวลา 5 วินาทีกลับเข้าประจำตำแหน่ง',
 legend:'เครื่องหมายลังสีเหลืองคือจุดเสบียง บันไดทั้งสี่ด้านขึ้นไปยังแนวกำแพงได้ จุดสีฟ้าคือทหารฝ่ายเรา จุดสีแดงคือซอมบี้',
 sensitivity:'ความไวกล้อง',volume:'ระดับเสียง',graphics:'คุณภาพกราฟิก',low:'ประหยัด',balanced:'สมดุล',ultra:'ภาพยนตร์',autoPreset:'อัตโนมัติ',apply:'ยืนยัน',qualityHint:'การเปลี่ยนคุณภาพกราฟิกจะมีผลเมื่อโหลดหน้าเกมครั้งถัดไป',reset:'ค่าเริ่มต้น',hint:'WASD เดิน  ·  คลิกขวาเล็ง  ·  คลิกซ้ายยิง',fallback:'ลากเพื่อหมุนมุมมอง กด F เพื่อยิง',map:'แผนที่แนวป้องกัน',north:'เหนือ',east:'ตะวันออก',south:'ใต้',west:'ตะวันตก',compass:['น','อ','ต','ตก'],
 distance:'ม.',fortification:'ด่าน',bunk:'โรงนอน',station:'เสบียง',tent:'โรงนอน',voice:'ผู้รอดชีวิต',
 ambient:[
  [
   ['มารา','เมื่อคืนวิทยุจับเสียงคนได้ด้วยนะ'],
   ['แคล','จากแถวตึกสูงนั่นเหรอ'],
   ['มารา','ไกลขึ้นไปทางเหนืออีก มืดแล้วฉันจะลองใหม่'],
   ['แคล','กำแพงตะวันตกต้องเสริมกระสอบทรายอีกแถว'],
   ['มารา','เราใช้ใบสุดท้ายไปเมื่อเช้าแล้ว'],
   ['แคล','งั้นเดี๋ยวฉันไปดูถุงเก่าแถวเครื่องปั่นไฟ']
  ],[
   ['จอน','เก็บที่ข้างกองไฟไว้ให้พวกเข้าเวรดึกด้วยนะ'],
   ['หลิน','กาแฟที่เหลือก็ยกให้พวกเขาด้วยเลย'],
   ['จอน','เดี๋ยวฉันบอกให้ตอนไปเปลี่ยนเวรฝั่งเหนือ'],
   ['หลิน','ได้ยินไหม เสียงจากอีกฝั่งถนนนั่น'],
   ['จอน','กิ่งไม้ละมั้ง ลมเริ่มแรงแล้ว'],
   ['หลิน','ฉันจะขึ้นหอไปดูหน่อยแล้วกัน']
  ]
 ]
}
export function selectLanguage(locale){
 t=locale==='th'?th:en
 document.documentElement.lang=t===th?'th':'en'
 document.title='Last Light · '+t.camp+' · Zombie Reset'
 refresh()
 document.dispatchEvent(new Event('outpost-language'))
}
