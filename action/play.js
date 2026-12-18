import { loadProps } from './location.js'
import * as T from 'three'
import {
  world,
  city,
  checkpoint,
  capacity,
  orders,
  price,
  guards,
  recruitable,
  cityLimit,
  hero,
  step,
  dist,
  angle,
  delta,
  clamp,
  pad,
  special,
  objective,
  nearby,
  floor,
} from './sim.mjs'
import { V } from './art.js'
import { buildActor } from './actor.js'
import { stage } from './world.js'

const $ = (id) => document.getElementById(id),
  overlay = $('overlay'),
  film = $('film'),
  hud = $('hud'),
  g = hud.getContext('2d')
const names = {
  kill: 'ฝ่าวงล้อมซอมบี้',
  boss: 'โค่นอสูรยักษ์',
  elite: 'จัดการผู้กลายพันธุ์',
  radio: 'เปิดสถานีสื่อสาร',
  box: 'เก็บเสบียง',
  crystal: 'เก็บผลึกพลัง',
}
const pages = document.documentElement.hasAttribute('data-pages')
const repoURL = 'https://github.com/niasmin/Zombie-Reset'
const movieURL = repoURL + '/releases/download/v1.0.0/story.mp4'
const propsReady = loadProps()
$('solo').textContent = 'กำลังโหลดฉาก…'
$('coop').disabled = true
const story = await fetch(pages ? './quests.json' : '/quests.json').then((r) =>
  r.json(),
)
const briefs = [
  'พวกเขาทิ้งคุณไว้บนถนนที่เต็มไปด้วยซอมบี้ ย่องเข้าข้างหลังตัวแรกแล้วฝ่าวงล้อมออกจากเขตกักกัน',
  'ตามหาลังอาหารให้ค่ายผู้รอดชีวิต ปีนจากลังเตี้ยไปบนรถเพื่อเข้าถึงเสบียงที่ซ่อนอยู่',
  'จับสัญญาณจากเสาสื่อสารบนที่สูงให้ครบ ก่อนอีกฝ่ายจะตามรอยกลุ่มของคุณเจอ',
  'ราชาซอมบี้ยักษ์ยืนขวางทาง เลี่ยงวงกระแทกของมัน หรือรอให้สัญญาณเปลี่ยนเป็นสีทองแล้วสวนกลับ',
  'เสบียงถูกกักไว้ตามจุดขนส่ง นำอาหารกลับไปให้คนที่รออยู่หน้าค่าย',
  'หลังสายฟ้าสีม่วงผ่าลงกลางค่าย ให้รวบรวมผลึกที่กระจัดกระจายอยู่บนหลังคา',
  'การเจรจาจบลงโดยไร้ข้อตกลง เปิดเสาสื่อสารเพื่อบอกทางกลับแก่ผู้รอดชีวิตที่พลัดหลง',
  'ผู้กลายพันธุ์บุกเข้าเมืองหลังมีคนทรยศ ใช้เงาของตู้สินค้าอ้อมไปด้านหลังพวกมัน',
  'ซอมบี้กำลังบุกที่พักพิง ฝ่าวงล้อมแล้วปลดปล่อยพลังแกนเมื่อแถบฟ้าเต็ม',
  'อสูรขวางทางเข้าห้องวิจัย เก็บพลังจากการต่อคอมโบแล้วฝ่าแนวป้องกันของมัน',
  'พลังสีม่วงเริ่มเปลี่ยนร่างคุณ ตามเก็บตัวอย่างผลึกตามแท่นทดลองก่อนที่จะสายไป',
  'ทดสอบพลังที่เพิ่งตื่นด้วยการกวาดล้างฝูงซอมบี้ที่หลุดออกจากห้องกักกัน',
  'ผู้กลายพันธุ์เฝ้าทางเข้าส่วนลึกของศูนย์วิจัย ใช้พื้นที่สูงจู่โจมก่อนถูกล้อม',
  'ระบบตรวจพบสัญญาณผลึกจากฟ้า สำรวจลานทดลองและรวบรวมชิ้นส่วนให้ครบ',
  'หลังการปะทะ ลังทรัพยากรถูกทิ้งไว้ในลานขนส่ง ขนกลับมาให้ฝ่ายวิจัย',
  'สายการผลิตหุ่นรบขาดการติดต่อ เชื่อมต่อสถานีควบคุมของโรงงานอีกครั้ง',
  'ฝูงซอมบี้ล้นห้องทดลอง ป้องกันการแพร่กระจายก่อนที่พวกมันจะหลุดไปถึงค่าย',
  'เหล่าผู้กลายพันธุ์เฝ้าร่างมหึมาอยู่ เปิดทางไปยังแกนกลางด้วยการปราบพวกมัน',
  'อสูรแกนกลางตื่นขึ้นแล้ว หลบวงกระแทก จับจังหวะสวนกลับ และปลดปล่อยพลังทั้งหมด',
  'แสงแดดกลับมาส่องเมืองอีกครั้ง เปิดเสาสื่อสารเพื่อส่งสัญญาณหาผู้รอดชีวิตกลุ่มสุดท้าย',
]
let ch = clamp(parseInt(localStorage.reset3D) || 0, 0, 19),
  w,
  p,
  online = false,
  leader = false,
  room = '',
  socket,
  round = -1,
  uid = 'local',
  playing = false,
  ending = false,
  menu = false
let loopStarted = false,
  software = false,
  renderer,
  scene,
  camera,
  animateStage,
  actors = new Map(),
  width,
  height,
  events = [],
  lastEvent = 0,
  lock = '',
  yaw = 0,
  pitch = 0.135,
  camDist = 4.1,
  shake = 0,
  delay = 0,
  acc = 0,
  last = 0,
  turnTime = 0,
  slow = 0,
  anim = 0
$('controls').classList.remove('quiet')
let input = {},
  queue = [],
  stick = { x: 0, y: 0 },
  drag,
  ac,
  audioOn = localStorage.sound3 !== 'off'
const mobile = matchMedia('(pointer:coarse),(max-width:840px)').matches
// Phones start with the simple layout: fewer, larger buttons and one smart button.
let simple = localStorage.touch3 !== 'full'
function touchLayout() {
  $('touch').classList.toggle('simple', simple)
  document.querySelector('[data-a="jump"]').textContent = simple
    ? 'กระโดด'
    : 'ปีน'
}
touchLayout()
function tone(freq = 240, time = 0.2, vol = 0.09, wave = 'sine', end = 50) {
  if (!audioOn || !ac) return
  let o = ac.createOscillator(),
    amp = ac.createGain()
  o.type = wave
  o.connect(amp)
  amp.connect(ac.destination)
  o.frequency.setValueAtTime(freq, ac.currentTime)
  o.frequency.exponentialRampToValueAtTime(end, ac.currentTime + time)
  amp.gain.setValueAtTime(vol, ac.currentTime)
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + time)
  o.start()
  o.stop(ac.currentTime + time)
}
// The environmental bed and contact sounds are generated locally.
let bed,
  ambience,
  filter,
  noise,
  soundLevel,
  lastFeet,
  steps = 0,
  airborne = false
function initBeds() {
  if (!ac || noise) return
  noise = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate)
  let data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  bed = ac.createBufferSource()
  bed.buffer = noise
  bed.loop = true
  ambience = ac.createGain()
  ambience.gain.value = 0
  filter = ac.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = 1050
  filter.Q.value = 0.36
  bed.connect(filter).connect(ambience).connect(ac.destination)
  bed.start()
}
function burst(freq, volume, span, offset = 0, pan = 0) {
  if (!noise || !audioOn || !ac) return
  const n = ac.createBufferSource(),
    b = ac.createBiquadFilter(),
    gain = ac.createGain(),
    position = ac.createStereoPanner(),
    start = ac.currentTime + offset
  n.buffer = noise
  b.type = 'lowpass'
  b.frequency.setValueAtTime(freq, start)
  b.frequency.exponentialRampToValueAtTime(freq * 0.26, start + span)
  gain.gain.setValueAtTime(0.00001, start)
  gain.gain.linearRampToValueAtTime(volume, start + 0.009)
  gain.gain.exponentialRampToValueAtTime(0.00001, start + span)
  position.pan.value = pan
  n.connect(b).connect(gain).connect(position).connect(ac.destination)
  n.start(start, Math.random() * 2, span)
}
function footsteps() {
  if (!ambience) return
  let on = audioOn && playing && !menu && !document.hidden && !w?.over
  if (on !== soundLevel) {
    soundLevel = on
    ambience.gain.setTargetAtTime(on ? 0.046 : 0, ac.currentTime, 0.14)
  }
  if (!on || !p || !p.hp) {
    lastFeet = null
    return
  }
  const steel = (w.ch >= 10 && w.ch !== 14 && w.ch !== 19) || p.y > 0.6
  filter.frequency.setTargetAtTime(
    steel ? 110 : 900 + Math.sin(anim * 0.66) * 130,
    ac.currentTime,
    0.17,
  )
  const air = p.vy !== 0 || !!p.climb
  if (lastFeet && !air && !p.dash) steps += Math.min(0.69, dist(lastFeet, p))
  if (!air && (airborne || steps >= (p.sneak ? 0.74 : 1.46))) {
    const f = airborne ? 1.7 : p.sneak ? 0.42 : 1
    burst(210 + 55 * Math.random(), 0.62 * f, 0.14)
    burst(steel ? 1660 : 2520, 0.14 * f, 0.16, 0.018)
    if (!steel) burst(5110, 0.047 * f, 0.21, 0.064)
    steps = 0
  }
  lastFeet = { x: p.x, z: p.z }
  airborne = air
}

function wake() {
  try {
    ac ??= new AudioContext()
    ac.resume()
    initBeds()
  } catch {}
}
function choose(i) {
  ch = i
  let q = story[ch]
  $('chapter').textContent = q.title
  $('summary').textContent = briefs[ch]
  document.querySelector('.eyebrow').innerHTML =
    '<i></i> CHAPTER ' + pad(ch + 1) + '　/　20'
}
choose(ch)
$('cut').checked = localStorage.cut3 !== 'off'
$('cut').onchange = () => (localStorage.cut3 = $('cut').checked ? 'on' : 'off')
function resetInput() {
  input = {}
  queue = []
  stick = { x: 0, y: 0 }
  drag = null
  $('pad').firstChild.style.transform = ''
}
function popup(title, html, close = true) {
  resetInput()
  menu = true
  overlay.innerHTML =
    '<div class="between"><h2>' +
    title +
    '</h2>' +
    (close ? '<button id="close" class="close">✕</button>' : '') +
    '</div>' +
    html
  if (close) $('close').onclick = resume
  if (!overlay.open) overlay.showModal()
  overlay.scrollTop = 0
}
function resume() {
  menu = false
  overlay.close()
  last = performance.now()
}
overlay.oncancel = (e) => {
  e.preventDefault()
  if ($('close')) resume()
}
function home() {
  location.href = pages ? './' : '/action'
}
$('select').onclick = () => {
  popup(
    'เลือกบท',
    '<div class="list">' +
      story
        .map(
          (q, i) =>
            '<button data-ch="' +
            i +
            '"><b>' +
            pad(i + 1) +
            '</b> ' +
            q.title +
            '</button>',
        )
        .join('') +
      '</div>',
  )
  overlay.querySelectorAll('[data-ch]').forEach(
    (b) =>
      (b.onclick = () => {
        choose(+b.dataset.ch)
        resume()
      }),
  )
}
const cityGuide =
  '<p><b>สำรวจเมือง • เล่นเดี่ยว</b> กด M หรือแตะแผนที่เพื่อเลือกเขต เดินตามเส้นประ กำจัดผู้เฝ้าเขตสีแดงแล้วกด F ใกล้ผลึก ยึดให้ครบ 4 เขตเพื่อปลุกอสูรที่ประตูเหนือ</p><p>กด G ภายใน 10 วินาทีใกล้ซอมบี้ที่ล้มเพื่อเกณฑ์เข้าทีม ผู้กลายพันธุ์มีพลังสูงกว่า กด T สลับคำสั่งตามมา บุก หรือเฝ้าจุดที่ยืน กด U ใช้ผลึกเพิ่มระดับและขนาดทีมสูงสุด 5 ตัว สมาชิกที่ล้มจะฟื้นใน 14 วินาที</p><p>เกมจำทีม ผลึก และเขตที่ยึดในเบราว์เซอร์นี้ เมื่อกลับมาจะเริ่มที่ถนนกลางเมือง</p>'
const guide =
  '<p>เดินด้วย WASD หรือแป้นซ้าย ลากบนฉากเพื่อหมุนกล้อง กด Q เพื่อล็อกศัตรูใกล้ตัว</p><p>กด J หรือคลิกซ้าย 3 จังหวะเพื่อต่อคอมโบ หลบด้วย Shift หรือกด E เมื่อวงเตือนเปลี่ยนเป็นสีทองเพื่อสวนกลับ กด R เมื่อแถบสีฟ้าเต็ม</p><p>กด C เพื่อย่องเข้าด้านหลังแล้วกด F ใช้พลังจู่โจม กด Space ใกล้ขอบเพื่อปีนจากลังขึ้นหลังคา เมื่ออยู่เหนือศัตรูกด F เพื่อโจมตีจากด้านบน</p><p>ตามสัญลักษณ์ ◆ ไปเก็บเป้าหมายด้วย F หรือปุ่ม “ใช้” บนมือถือ แนะนำให้หมุนจอแนวนอน</p><p>บนมือถือ ปุ่มแบบง่ายมีแค่ ตี หลบ กระโดด และย่อง ปุ่มกลมที่กระพริบจะโผล่มาเองเมื่อสวนกลับได้ (สวน!) ลอบจู่โจมหรือเก็บของได้ หรือพลังแกนเต็ม เปลี่ยนเป็นปุ่มแบบเต็มได้ในเมนูพักเกม</p><p>จอย Xbox / PlayStation: ก้านซ้ายเดิน ก้านขวาหมุนกล้อง A/✕ โจมตี B/○ หลบ X/□ ใช้ Y/△ สวนกลับ LB ล็อกเป้า RB พลังแกน LT กระโดด / ปีน กดก้านซ้ายเพื่อย่อง Start เมนู ในเมนูใช้ปุ่มทิศทางเลือก A ตกลง B ปิด</p>' +
  cityGuide
$('help').onclick = () => popup('วิธีเล่น', guide)
function pause() {
  if (!playing || ending) return
  popup(
    online ? 'เมนูห้อง ' + room : 'พักเกม',
    (online ? '<p>เพื่อนยังเล่นต่อและศัตรูยังเคลื่อนที่อยู่</p>' : '') +
      '<button class="wide prime" id="back">เล่นต่อ</button><button class="wide" id="sound">เสียง • ' +
      (audioOn ? 'เปิด' : 'ปิด') +
      '</button>' +
      (online
        ? ''
        : '<button class="wide" id="retry">' +
          (w.free ? 'กลับจุดรวมพล' : 'เริ่มบทนี้ใหม่') +
          '</button>') +
      (mobile
        ? '<button class="wide" id="layout">ปุ่มบนจอ • ' +
          (simple ? 'แบบง่าย' : 'แบบเต็ม') +
          '</button>'
        : '') +
      '<button class="wide" id="home">กลับไปเลือกบท</button>' +
      guide,
  )
  $('back').onclick = resume
  $('home').onclick = home
  $('sound').onclick = () => {
    audioOn = !audioOn
    localStorage.sound3 = audioOn ? 'on' : 'off'
    tone()
    pause()
  }
  if ($('layout'))
    $('layout').onclick = () => {
      simple = !simple
      localStorage.touch3 = simple ? 'simple' : 'full'
      touchLayout()
      pause()
    }
  if ($('retry'))
    $('retry').onclick = () => {
      resume()
      if (w.free) explore(checkpoint(w))
      else solo(false)
    }
}
$('pause').onclick = pause
function video(full = false) {
  if (!full && !$('cut').checked) return Promise.resolve()
  return new Promise((resolve) => {
    let q = story[ch],
      start = full === 'ending' ? q.end - 20 : q.start,
      stop = full ? q.end : Math.min(q.end, q.start + 13)
    if (pages && full !== true) {
      start = 0
      stop = full === 'ending' ? 20 : 13
    }
    $('cinema').hidden = false
    $('clip').textContent = 'CHAPTER ' + pad(ch + 1) + '　/　' + q.title
    $('skip').textContent = full ? 'กลับสู่เกม　›' : 'ข้ามฉาก　›'
    function done() {
      film.pause()
      film.onended = film.onerror = film.ontimeupdate = null
      film.removeAttribute('src')
      film.load()
      $('cinema').hidden = true
      resolve()
    }
    $('skip').onclick = done
    film.onended = film.onerror = done
    film.ontimeupdate = () => {
      if (film.currentTime >= stop) done()
    }
    film.controls = full === true
    film.muted = !audioOn
    film.src = pages
      ? full === true
        ? movieURL + '#t=' + start
        : './clips/' + (full === 'ending' ? 'ending' : ch + 1) + '.mp4'
      : '/story.mp4#t=' + start
    film.play().catch(() => {
      if (film.hasAttribute('src')) film.controls = true
    })
  })
}
function init() {
  if (renderer) return true
  try {
    renderer = new T.WebGLRenderer({
      canvas: $('view'),
      antialias: !mobile,
      powerPreference: 'high-performance',
    })
    let gl = renderer.getContext(),
      debug = gl.getExtension('WEBGL_debug_renderer_info')
    software =
      !!debug &&
      /SwiftShader|llvmpipe/i.test(
        gl.getParameter(debug.UNMASKED_RENDERER_WEBGL),
      )
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFShadowMap
    renderer.shadowMap.autoUpdate = !mobile && !software
    camera = new T.PerspectiveCamera(58, 1, 0.06, 225)
    resize()
    return true
  } catch {
    if (pages) {
      popup(
        'ต้องใช้ WebGL 2',
        '<p>เปิดการเร่งกราฟิกในเบราว์เซอร์ หรือลองใช้ Chrome หรือ Edge รุ่นล่าสุดบนเครื่องที่รองรับ WebGL 2</p>',
      )
      return false
    }
    popup(
      'อุปกรณ์ไม่รองรับ WebGL 2',
      '<p>ลองเปิดการเร่งกราฟิกในเบราว์เซอร์ หรือกลับไปเล่นโหมด 2D</p><a href="/">กลับหน้าหลัก</a>',
    )
    return false
  }
}
function resize() {
  width = innerWidth
  height = innerHeight
  if (!renderer) return
  renderer.setPixelRatio(
    Math.min(
      devicePixelRatio,
      1.35,
      Math.sqrt(
        (software ? 396000 : mobile ? 905000 : 1800000) / (width * height),
      ),
    ),
  )
  renderer.setSize(width, height, false)
  camera.aspect = width / height
  camera.fov = width < height ? 68 : 56
  camera.updateProjectionMatrix()
  let d = Math.min(2, devicePixelRatio)
  hud.width = width * d
  hud.height = height * d
  g.setTransform(d, 0, 0, d, 0, 0)
}
window.onresize = resize
function setup() {
  if (scene) {
    let disposed = new Set()
    scene.traverse((o) => {
      if (o.isLight) o.shadow?.dispose()
      if (!o.isMesh && !o.isPoints) return
      if (!disposed.has(o.geometry)) {
        o.geometry.dispose()
        disposed.add(o.geometry)
      }
      for (const map of [
        o.material?.map,
        o.material?.normalMap,
        o.material?.aoMap,
        o.material?.metalnessMap,
        o.material?.roughnessMap,
      ])
        if (map && !disposed.has(map)) {
          map.dispose()
          disposed.add(map)
        }
      o.material?.dispose()
    })
  }
  scene = new T.Scene()
  actors.clear()
  animateStage = stage(scene, w)
  renderer.shadowMap.needsUpdate = true
  yaw = 0
  pitch = 0.135
  lock = ''
  lastEvent = 0
  events = []
  anim = 0
  $('controls').classList.remove('quiet')
  acc = 0
  camDist = 4.1
  delay = 0
  ending = false
  playing = true
  shake = 0
  slow = 0
  turnTime = 0
  resetInput()
  $('ui').hidden = false
  $('begin').hidden = true
  $('army').hidden = $('map').hidden = !w.free
  $('number').textContent = 'CHAPTER　' + pad(ch + 1) + '　/　20'
  $('title').textContent = story[ch].title
  if (!w.free) localStorage.reset3D = ch
  $('online').textContent = online ? 'ห้อง ' + room : ''
  if (!loopStarted) {
    loopStarted = true
    requestAnimationFrame(frame)
  }
  last = performance.now()
}
async function solo(cut = true) {
  wake()
  if (!init()) return
  playing = false
  $('ui').hidden = true
  if (cut) await video()
  uid = 'local'
  w = world(ch, story[ch])
  p = hero(uid, 'ผู้รอดชีวิต')
  w.heroes.push(p)
  setup()
}
const saveKey = 'resetCity13'
let savedRevision = -1,
  waypoint = '',
  saving = true
function readCity() {
  try {
    return JSON.parse(localStorage.getItem(saveKey))
  } catch {
    return null
  }
}
function explore(data = readCity()) {
  wake()
  if (!init()) return
  w = city(data)
  p = hero('local', 'ผู้บัญชาการ')
  uid = p.id
  w.heroes.push(p)
  savedRevision = -1
  waypoint = ''
  setup()
}
function storeCity() {
  if (!w.free || savedRevision === w.revision) return
  let data = checkpoint(w)
  if (w.over === 'win') {
    data.round = Math.min(10, data.round + 1)
    data.sites = []
    data.defeated = []
  }
  try {
    localStorage.setItem(saveKey, JSON.stringify(data))
    saving = true
  } catch {
    saving = false
  }
  savedRevision = w.revision
}
function endCity() {
  let win = w.over === 'win'
  popup(
    win ? 'ปลดปล่อยเมืองสำเร็จ' : 'หน่วยช่วยเหลือมาถึงแล้ว',
    '<p>รอบ ' +
      w.round +
      '　•　ยึดเขต ' +
      Math.min(w.n, 4) +
      '/4　•　กองทัพ Lv. ' +
      w.rank +
      '</p><p>' +
      (win
        ? 'คุณโค่นอสูรที่ประตูเหนือแล้ว รอบใหม่จะเริ่มพร้อมทีมและผลึกเดิม'
        : 'กลับมารวมพลที่ถนนกลางเมือง เขตที่ยึดได้และทีมของคุณยังอยู่') +
      '</p><button class="wide prime" id="next">' +
      (win ? 'เล่นรอบใหม่' : 'กลับเข้าเมือง') +
      '</button><button class="wide" id="home">เมนูหลัก</button>',
    false,
  )
  $('home').onclick = home
  $('next').onclick = () => {
    const data = checkpoint(w)
    if (win)
      Object.assign(data, {
        round: Math.min(10, w.round + 1),
        sites: [],
        defeated: [],
      })
    resume()
    explore(data)
  }
}
function destination() {
  const remaining = w.items.filter((a) => !a.done)
  return (
    remaining.find((a) => a.id === waypoint) ||
    nearby(p, remaining, 200) ||
    w.enemies.find((a) => a.type === 'boss' && a.hp)
  )
}
$('map').onclick = () => {
  const sites = w.items.filter((a) => !a.done)
  if (sites.length)
    waypoint = sites[(sites.indexOf(destination()) + 1) % sites.length].id
}
function mapCity(dest) {
  const c = $('radar').getContext('2d')
  c.clearRect(0, 0, 320, 320)
  c.save()
  c.translate(160, 160)
  c.scale(2.4, 2.4)
  c.fillStyle = '#516166'
  for (const b of w.blocks) c.fillRect(b.x - b.w / 2, b.z - b.d / 2, b.w, b.d)
  function dot(a, s, color) {
    c.fillStyle = color
    c.beginPath()
    c.arc(a.x, a.z, s, 0, Math.PI * 2)
    c.fill()
  }
  if (dest) {
    c.strokeStyle = '#dfff86'
    c.lineWidth = 0.96
    c.setLineDash([2.5, 2.5])
    c.beginPath()
    c.moveTo(p.x, p.z)
    c.lineTo(dest.x, dest.z)
    c.stroke()
    c.setLineDash([])
    c.beginPath()
    c.arc(dest.x, dest.z, 6.6 + Math.sin(anim * 4) * 0.8, 0, Math.PI * 2)
    c.stroke()
  }
  for (const a of w.items) dot(a, 3.7, a.done ? '#77ffba' : a.color)
  for (const a of w.enemies)
    if (a.hp && (a.type === 'boss' || dist(a, p) < 19))
      dot(a, a.type === 'boss' ? 4 : 1.65, '#ff5a49')
  for (const a of w.squad) if (a.hp) dot(a, 1.9, '#56fff2')
  c.fillStyle = '#ffffff'
  c.textAlign = 'center'
  c.font = 'bold 10px sans-serif'
  c.fillText('N', 0, -54)
  c.translate(p.x, p.z)
  c.rotate(yaw)
  c.beginPath()
  c.moveTo(0, -6)
  c.lineTo(-4, 4)
  c.lineTo(0, 2)
  c.lineTo(4, 4)
  c.closePath()
  c.fill()
  c.restore()
}
function paintCity() {
  const dest = destination(),
    boss = dest?.type === 'boss'
  mapCity(dest)
  $('title').textContent = dest
    ? (boss ? 'อสูรประตูเหนือ' : dest.name) +
      '　' +
      Math.round(dist(p, dest)) +
      ' ม.'
    : 'เมืองปลอดภัย'
  const defenders = dest && !boss ? guards(w, dest) : []
  $('goal').textContent = !dest
    ? 'ภารกิจสำเร็จ'
    : boss
      ? 'โค่นอสูรแกนกลาง'
      : defenders.length
        ? 'ผู้เฝ้าเขต ' +
          defenders.length +
          ' ตัว • ' +
          (mobile ? 'แตะแผนที่' : 'M') +
          ' เปลี่ยนเขต'
        : 'เข้าหาผลึกเพื่อยึดเขต'
  $('number').textContent = 'OPEN WORLD　/　' + Math.min(4, w.n) + ' จาก 4 เขต'
  $('roster').textContent =
    'Lv. ' +
    w.rank +
    '　ทีม ' +
    w.squad.filter((a) => a.hp).length +
    '/' +
    capacity(w) +
    '　◆ ' +
    w.cores +
    (saving ? '' : '　บันทึกไม่ได้')
  $('order').textContent = orders[w.order]
  $('upgrade').textContent = w.rank === 3 ? 'สูงสุด' : 'อัป ' + price(w) + '◆'
  document
    .querySelector('[data-a="upgrade"]')
    .classList.toggle('ready', w.rank < 3 && w.cores >= price(w))
  let canRecruit = w.squad.length < capacity(w) && recruitable(w, p)
  document
    .querySelector('[data-a="recruit"]')
    .classList.toggle('ready', !!canRecruit)
  for (const a of w.squad) {
    const pos = project(a, a.type === 'elite' ? 2.76 : 2.2)
    if (pos.back || dist(p, a) > 17) continue
    if (!a.hp) text(pos.x, pos.y, 'ฟื้นใน ' + Math.ceil(a.dead), '#75fff0', 12)
    else {
      g.fillStyle = '#101d22'
      g.fillRect(pos.x - 17, pos.y, 34, 4)
      g.fillStyle = '#82fff1'
      g.fillRect(pos.x - 17, pos.y, (34 * a.hp) / a.max, 3)
      text(pos.x, pos.y - 6, '⌄', '#82fff1', 18)
    }
  }
  let opt = special(w, p)
  if (opt?.item)
    $('tip').textContent = guards(w, opt.item).length
      ? 'กำจัดผู้เฝ้าเขตก่อน'
      : (mobile ? 'ใช้' : '[F]') + ' ยึด' + opt.item.name
  else if (canRecruit)
    $('tip').textContent =
      (mobile ? 'แตะเกณฑ์' : '[G]') +
      ' รับ' +
      (canRecruit.type === 'elite' ? 'ผู้กลายพันธุ์' : 'ซอมบี้') +
      'เข้าทีม'
  else if (!opt && anim < 7)
    $('tip').textContent = mobile
      ? 'กำจัดซอมบี้แล้วแตะเกณฑ์'
      : 'กด G ใกล้ซอมบี้ที่ล้มเพื่อเกณฑ์เข้าทีม'
}

await propsReady
$('explore').disabled = false
$('explore').onclick = () => explore()
$('solo').textContent = '▶　เริ่มภารกิจ'
$('coop').disabled = false
$('solo').disabled = false
$('solo').onclick = () => solo()
$('coop').onclick = () => {
  if (pages) {
    popup(
      'เล่นกับเพื่อน',
      '<p>หน้านี้เล่นเดี่ยวได้ครบ 20 บท หากต้องการเล่นร่วมกัน ให้เปิดเกมด้วย Node.js 24 บนคอมพิวเตอร์หนึ่งเครื่อง แล้วให้เพื่อนเข้าผ่าน Wi-Fi เดียวกัน</p><a class="prime wide" href="' +
        repoURL +
        '#readme" target="_blank" rel="noopener">ดูวิธีเปิดเซิร์ฟเวอร์</a>',
    )
    return
  }
  popup(
    'ร่วมทีมออนไลน์',
    '<p>เพื่อนใช้รหัสเดียวกันบนเซิร์ฟเวอร์เดียวกันได้สูงสุด 4 คน คนแรกเลือกบท ทุกคนเริ่มเล่นทันทีโดยไม่รอคัตซีน</p><input id="nick" maxlength="14" placeholder="ชื่อในเกม"><input id="code" class="wide" maxlength="10" placeholder="รหัสห้อง 4–10 ตัว" value="' +
      Math.random().toString(36).slice(2, 8).toUpperCase() +
      '"><button id="join" class="prime wide">สร้าง / เข้าห้อง</button><p id="error"></p>',
  )
  $('join').onclick = () => {
    room = $('code').value.trim().toUpperCase()
    if (!/^[A-Z0-9]{4,10}$/.test(room)) {
      $('error').textContent = 'กรอก A–Z หรือ 0–9 จำนวน 4 ถึง 10 ตัว'
      return
    }
    let nick = $('nick').value.trim()
    wake()
    resume()
    if (!init()) return
    online = true
    popup(
      'กำลังเชื่อมต่อ…',
      '<p>ห้อง ' + room + '</p><button id="cancel">ยกเลิก</button>',
      false,
    )
    $('cancel').onclick = home
    socket = new WebSocket(
      (location.protocol === 'https:' ? 'wss://' : 'ws://') +
        location.host +
        '/live?' +
        new URLSearchParams({ room, nick, chapter: ch }),
    )
    socket.onmessage = (e) => {
      let v = JSON.parse(e.data)
      uid = v.id
      leader = v.leader
      if (round !== v.round) {
        round = v.round
        ch = v.state.ch
        w = Object.assign(world(ch, story[ch]), v.state)
        resume()
        setup()
      } else Object.assign(w, v.state)
      p = w.heroes.find((a) => a.id === uid)
      $('online').textContent =
        room + '　' + w.heroes.length + '/4' + (leader ? ' • หัวหน้า' : '')
      if (ending && leader && $('next')) {
        $('next').disabled = false
        $('next').textContent = w.over === 'win' ? 'บทถัดไป' : 'ลองอีกครั้ง'
      }
    }
    socket.onclose = (e) => {
      playing = false
      popup(
        e.code === 4002 ? 'ห้องเต็ม' : 'การเชื่อมต่อสิ้นสุด',
        '<button class="wide" id="return">กลับไปเลือกห้อง</button>',
        false,
      )
      $('return').onclick = home
    }
  }
}
setInterval(() => {
  if (online && socket?.readyState === 1 && playing)
    socket.send(JSON.stringify(controls()))
}, 50)
async function finish() {
  ending = true
  if (w.free) return endCity()
  let win = w.over === 'win',
    final = ch === 19,
    pass = win && !final
  if (pass) localStorage.reset3D = ch + 1
  if (!online && win && final && $('cut').checked) {
    playing = false
    $('ui').hidden = true
    await video('ending')
    playing = true
    $('ui').hidden = false
  }
  tone(win ? 530 : 130, 0.72, 0.16, 'triangle', win ? 1040 : 38)
  popup(
    win ? (final ? 'ผ่านบทสุดท้ายแล้ว' : 'ภารกิจสำเร็จ') : 'เสียหลักกลางวงล้อม',
    '<small>CHAPTER ' +
      pad(ch + 1) +
      '</small><p>' +
      story[ch].title +
      '　•　' +
      Math.min(w.n, w.q.count) +
      ' / ' +
      w.q.count +
      '</p><button class="wide prime" id="next">' +
      (online && !leader
        ? 'รอหัวหน้าห้อง'
        : win
          ? final
            ? 'เริ่มเรื่องใหม่'
            : 'บทถัดไป'
          : 'ลองอีกครั้ง') +
      '</button>' +
      (!online
        ? '<button class="wide" id="watch">ดูวิดีโอบทนี้เต็มตอน</button>'
        : '') +
      '<button class="wide" id="leave">กลับไปเลือกบท</button>',
    false,
  )
  $('leave').onclick = home
  if ($('watch'))
    $('watch').onclick = async () => {
      overlay.close()
      await video(true)
      overlay.showModal()
    }
  $('next').disabled = online && !leader
  $('next').onclick = () => {
    if (online) {
      socket.send(JSON.stringify({ next: true }))
      return
    }
    resume()
    if (win) ch = (ch + 1) % 20
    solo(win)
  }
}
function action(a) {
  if (!playing || menu || w.over || ending) return
  if (a === 'map') {
    if (w.free) $('map').onclick()
    return
  }
  if (a === 'lock') {
    let target = nearby(p, w.enemies, 25, (m) => m.hp)
    lock = lock ? '' : target?.id || ''
    return
  }
  queue.push(a)
}
const keymap = {
  Space: 'jump',
  KeyC: 'sneak',
  KeyJ: 'attack',
  KeyK: 'heavy',
  KeyG: 'recruit',
  KeyT: 'order',
  KeyU: 'upgrade',
  KeyM: 'map',
  KeyF: 'use',
  KeyR: 'power',
  KeyE: 'parry',
  KeyQ: 'lock',
  ShiftLeft: 'dodge',
  ShiftRight: 'dodge',
}
window.onkeydown = (e) => {
  joyHints(false)
  if (!playing || menu) return
  if (e.code === 'Escape') {
    pause()
    return
  }
  input[e.code] = true
  if (keymap[e.code]) {
    e.preventDefault()
    if (!e.repeat) action(keymap[e.code])
  }
}
window.onkeyup = (e) => delete input[e.code]
window.onblur = () => {
  resetInput()
  if (playing && !menu && !online && !ending && !w.over) pause()
}
function controls() {
  let x = stick.x + joyMove.x + (input.KeyD ? 1 : 0) - (input.KeyA ? 1 : 0),
    z = stick.y + joyMove.y + (input.KeyS ? 1 : 0) - (input.KeyW ? 1 : 0),
    l = Math.hypot(x, z)
  if (l > 1) {
    x /= l
    z /= l
  }
  return {
    x: x * Math.cos(yaw) - z * Math.sin(yaw),
    z: x * Math.sin(yaw) + z * Math.cos(yaw),
    yaw: delta(0, yaw),
    lock,
    actions: queue.splice(0),
  }
}
const canvas = $('view')
canvas.oncontextmenu = (e) => e.preventDefault()
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId)
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, total: 0 }
}
canvas.onpointermove = (e) => {
  if (!drag || drag.id !== e.pointerId) return
  let dx = e.clientX - drag.x,
    dy = e.clientY - drag.y
  drag.total += Math.hypot(dx, dy)
  drag.x = e.clientX
  drag.y = e.clientY
  if (drag.total > 4) {
    lock = ''
    yaw += dx * 0.006
    pitch = clamp(pitch + dy * 0.004, -0.12, 0.86)
    turnTime = anim
  }
}
canvas.onpointerup = (e) => {
  if (drag && drag.total < 6) action(e.button === 2 ? 'parry' : 'attack')
  drag = null
}
canvas.onpointercancel = () => (drag = null)
let padElem = $('pad')
padElem.onpointerdown = (e) => {
  padElem.setPointerCapture(e.pointerId)
  padElem.onpointermove(e)
}
padElem.onpointermove = (e) => {
  if (!padElem.hasPointerCapture(e.pointerId)) return
  let a = padElem.getBoundingClientRect(),
    x = e.clientX - a.x - a.width / 2,
    y = e.clientY - a.y - a.height / 2,
    d = Math.max(36, Math.hypot(x, y))
  stick = { x: x / d, y: y / d }
  padElem.firstChild.style.transform =
    'translate(' + stick.x * 36 + 'px,' + stick.y * 36 + 'px)'
}
padElem.onpointerup = padElem.onpointercancel = () => {
  stick = { x: 0, y: 0 }
  padElem.firstChild.style.transform = ''
}
document.querySelectorAll('[data-a]').forEach(
  (b) =>
    (b.onpointerdown = (e) => {
      e.preventDefault()
      action(b.dataset.a)
    }),
)
// Controllers use the browser's standard Gamepad mapping (Xbox / PlayStation layout).
const joyKeys = {
  0: 'attack',
  1: 'dodge',
  2: 'use',
  3: 'parry',
  4: 'lock',
  5: 'power',
  6: 'jump',
  7: 'attack',
  10: 'sneak',
  11: 'lock',
}
const keyHints = $('controls').innerHTML
const padHints =
  '<div><kbd>L</kbd> เดิน　<kbd>R</kbd> หมุนกล้อง　<kbd>LB</kbd> ล็อกเป้า　<kbd>LT</kbd> กระโดด / ปีน　<kbd>L3</kbd> ย่อง</div>' +
  '<div><kbd>A</kbd> โจมตี　<kbd>B</kbd> หลบ　<kbd>X</kbd> ใช้　<kbd>Y</kbd> สวนกลับ　<kbd>RB</kbd> พลังแกน　<kbd>Start</kbd> เมนู</div>'
let joyMove = { x: 0, y: 0 },
  joyPrev = [],
  joyNav = 0,
  joyTime = 0,
  joyOn = false
function joyHints(on) {
  if (joyOn === on) return
  joyOn = on
  document.body.classList.toggle('joy', on)
  $('controls').innerHTML = on ? padHints : keyHints
}
function joyNote(text) {
  let n =
    $('joyNote') || document.body.appendChild(document.createElement('div'))
  n.id = 'joyNote'
  n.textContent = text
  n.hidden = false
  clearTimeout(joyNote.t)
  joyNote.t = setTimeout(() => (n.hidden = true), 2600)
}
const axis = (v) => (Math.abs(v) < 0.2 ? 0 : (v - Math.sign(v) * 0.2) / 0.8)
function focusable(scope) {
  return [...scope.querySelectorAll('button,a[href],input')].filter(
    (b) =>
      !b.disabled && b.getClientRects().length && !b.closest('[hidden],#ui'),
  )
}
// Move focus to the nearest control in the pushed direction.
function joyFocus(scope, dx, dy) {
  let all = focusable(scope)
  if (!all.length) return
  let now = document.activeElement
  if (!all.includes(now)) {
    ;(all.find((b) => b.classList.contains('prime')) || all[0]).focus()
    return
  }
  let a = now.getBoundingClientRect(),
    best,
    score = Infinity
  for (let b of all) {
    if (b === now) continue
    let r = b.getBoundingClientRect(),
      x = r.x + r.width / 2 - (a.x + a.width / 2),
      y = r.y + r.height / 2 - (a.y + a.height / 2),
      along = x * dx + y * dy,
      side = Math.abs(x * dy - y * dx)
    if (along <= 1) continue
    if (along + side * 2.5 < score) {
      score = along + side * 2.5
      best = b
    }
  }
  best?.focus()
  best?.scrollIntoView({ block: 'nearest' })
}
function joyPoll(now) {
  requestAnimationFrame(joyPoll)
  let dt = Math.min(0.1, (now - joyTime) / 1000 || 0)
  joyTime = now
  let g = [...(navigator.getGamepads?.() || [])].find((g) => g?.connected)
  if (!g) {
    joyMove = { x: 0, y: 0 }
    return
  }
  let held = g.buttons.map((b) => b.pressed || b.value > 0.5),
    prev = joyPrev,
    hit = (i) => held[i] && !prev[i],
    lx = axis(g.axes[0] || 0),
    ly = axis(g.axes[1] || 0),
    rx = axis(g.axes[2] || 0),
    ry = axis(g.axes[3] || 0)
  if (held.some((v, i) => v && !prev[i]) || Math.hypot(lx, ly, rx, ry))
    joyHints(true)
  joyPrev = held
  let scene3 = !$('cinema').hidden,
    dialog = overlay.open
  if (scene3) {
    joyMove = { x: 0, y: 0 }
    if (hit(0) || hit(1) || hit(9)) $('skip').click()
    return
  }
  if (dialog || !playing) {
    joyMove = { x: 0, y: 0 }
    let dx = (held[15] ? 1 : 0) - (held[14] ? 1 : 0) || Math.round(lx),
      dy = (held[13] ? 1 : 0) - (held[12] ? 1 : 0) || Math.round(ly)
    if (dx || dy) {
      // First push moves once; holding repeats after a short delay.
      if (now >= joyNav) {
        joyFocus(dialog ? overlay : document, dx, dy)
        joyNav = now + (joyNav ? 160 : 380)
      }
    } else joyNav = 0
    if (
      hit(0) &&
      focusable(dialog ? overlay : document).includes(document.activeElement)
    )
      document.activeElement.click()
    if (dialog && (hit(1) || (hit(9) && menu)) && $('close')) $('close').click()
    return
  }
  joyMove = { x: lx, y: ly }
  if (rx || ry) {
    lock = ''
    yaw += rx * 2.6 * dt
    pitch = clamp(pitch + ry * 1.5 * dt, -0.12, 0.86)
    turnTime = anim
  }
  if (hit(9) || hit(8)) {
    pause()
    return
  }
  for (let i in joyKeys) if (hit(i)) action(joyKeys[i])
}
addEventListener('gamepadconnected', (e) => {
  joyNote('เชื่อมต่อจอยแล้ว • ' + e.gamepad.id.split('(')[0].trim())
  joyHints(true)
})
addEventListener('gamepaddisconnected', () => {
  joyNote('จอยหลุดการเชื่อมต่อ')
  joyHints(false)
  joyPrev = []
  if (playing && !menu && !online) pause()
})
requestAnimationFrame(joyPoll)
$('smart').onpointerdown = (e) => {
  e.preventDefault()
  if ($('smart').dataset.a) action($('smart').dataset.a)
}
// The smart button shows only the move that helps right now.
function smartButton(opt) {
  let b = $('smart'),
    near = (m) => m.hp && m.wind > 0 && m.wind < 0.48 && dist(p, m) < 4.2,
    pick = !p.hp
      ? null
      : w.enemies.some(near)
        ? ['parry', 'สวน!', 'gold']
        : opt
          ? [
              'use',
              { silent: 'ลอบจู่โจม', air: 'จู่โจมจากบน', take: 'เก็บ' }[
                opt.kind
              ],
              'go',
            ]
          : p.energy >= 100
            ? ['power', 'พลัง', 'blue']
            : null
  b.hidden = !pick
  if (!pick || b.textContent === pick[1]) return
  b.dataset.a = pick[0]
  b.textContent = pick[1]
  b.className = pick[2]
}
function updateCamera(dt) {
  let target = w.enemies.find((m) => m.id === lock && m.hp)
  if (!target) lock = ''
  if (target) {
    yaw += delta(yaw, angle(p, target)) * Math.min(1, dt * 9)
    pitch += (0.27 - pitch) * dt * 5
  }
  if (!lock && anim - turnTime > 1.2 && p.swing && p.combo)
    yaw += delta(yaw, p.yaw) * dt * 5
  let shoulder = width < height ? 0.43 : 0.85
  let pivot = V(
    p.x + shoulder * Math.cos(yaw),
    p.y + (p.sneak ? 1.04 : 1.31),
    p.z + shoulder * Math.sin(yaw),
  )
  let dir = V(
    -Math.sin(yaw) * Math.cos(pitch),
    Math.sin(pitch),
    Math.cos(yaw) * Math.cos(pitch),
  )
  let len = target ? 4.7 : width < height ? 4.45 : 3.54
  for (let a = 0.45; a < len; a += 0.18) {
    let at = pivot.clone().addScaledVector(dir, a)
    if (
      (w.free
        ? Math.max(Math.abs(at.x), Math.abs(at.z)) > cityLimit + 1
        : Math.abs(at.x) > 17.1 || at.z > 25 || at.z < -33) ||
      floor(w.blocks, at, 0.16) > at.y - 0.14
    ) {
      len = Math.max(0.45, a - 0.14)
      break
    }
  }
  camDist = Math.min(len, camDist + dt * 6)
  camera.position.copy(pivot).addScaledVector(dir, camDist)
  if (
    !online &&
    anim < 1.6 &&
    turnTime === 0 &&
    !p.run &&
    !p.swing &&
    !p.sneak &&
    !p.vy &&
    !p.dash
  ) {
    const f = (1 - anim / 1.6) ** 4
    camera.position.y += f * 2.2
    camera.position.x -= f * 3
    camera.position.z += f * 1.6
  } else if (anim < 1.6 && turnTime === 0) turnTime = anim

  if (shake > 0) {
    camera.position.x += (Math.random() - 0.5) * shake
    camera.position.y += (Math.random() - 0.5) * shake
    shake = Math.max(0, shake - dt * 0.96)
  }
  const sway = (p.run || 0) * (p.sneak ? 0.012 : 0.022)
  camera.position.y += sway * Math.sin(anim * 25)
  camera.position.addScaledVector(
    V(Math.cos(yaw), 0, Math.sin(yaw)),
    sway * Math.sin(anim * 12.5),
  )
  camera.lookAt(pivot)
  camera.updateMatrixWorld()
}
function project(a, y) {
  let u = V(a.x, a.y + y, a.z).project(camera)
  return {
    x: ((1 + u.x) * width) / 2,
    y: ((1 - u.y) * height) / 2,
    back: u.z > 1 || u.z < -1,
  }
}
function text(x, y, t, color = '#fff', size = 15) {
  g.font = '800 ' + size + 'px K'
  g.fillStyle = color
  g.textAlign = 'center'
  g.strokeStyle = '#0b0f16bd'
  g.lineWidth = 3
  g.strokeText(t, x, y)
  g.fillText(t, x, y)
}
function feedback(e) {
  if (e.id <= lastEvent) return
  lastEvent = e.id
  events.push({ ...e, time: anim })
  if (e.k === 'swipe') burst(1570, 0.32, 0.21)
  if (e.k === 'dash') burst(740, 0.44, 0.33)
  if (['counter', 'air', 'silent', 'take', 'perfect', 'order'].includes(e.k)) {
    tone(890, 0.42, 0.15, 'triangle', 320)
    slow = 0.26
  }
  if (
    e.k === 'surge' ||
    e.k === 'hit' ||
    e.k === 'hurt' ||
    e.k === 'quake' ||
    e.k === 'blast'
  ) {
    tone(130, 0.18, 0.21, 'sine', 36)
    burst(655, 0.66, 0.17)
    burst(2420, 0.16, 0.12, 0.04)
    shake = 0.135
  }
  if (e.k === 'hurt' && e.who === uid) {
    $('flash').style.opacity = 1
    delay = 0.21
  }
}
function paint() {
  g.clearRect(0, 0, width, height)
  let grd = g.createLinearGradient(0, 0, 0, height)
  grd.addColorStop(0, '#0004')
  grd.addColorStop(0.23, '#0000')
  grd.addColorStop(0.74, '#0000')
  grd.addColorStop(1, '#060913af')
  g.fillStyle = grd
  g.fillRect(0, 0, width, height)
  let goals = []
  const waypoint = w.free ? destination() : null
  for (let a of w.enemies) {
    if (!a.hp) {
      if (w.free && a.dead && dist(a, p) < 9 && w.squad.length < capacity(w)) {
        let pos = project(a, 0.7)
        if (!pos.back)
          text(pos.x, pos.y, '＋ ' + Math.ceil(a.dead), '#76fae5', 14)
      }
      continue
    }
    let h = a.type === 'boss' ? 4 : a.type === 'elite' ? 2.76 : 2.13,
      pos = project(a, h),
      d = dist(p, a)
    if (objective(w.q, a) || waypoint === a) goals.push(a)
    if (
      w.free &&
      a.site &&
      a.site === waypoint?.id &&
      !pos.back &&
      d < 25 &&
      !a.alert
    )
      text(pos.x, pos.y - 12, '◆', '#ff7763', 14)
    if (pos.back || d > 21 || (pos.y < 128 && pos.x < 285)) continue
    let { x, y } = pos,
      l = a.type === 'boss' ? 114 : clamp(540 / (d + 3), 32, 75)
    if (a.alert || a.hp < a.max || a.id === lock || a.type === 'boss') {
      g.fillStyle = '#0a1016df'
      g.fillRect(x - l / 2, y, l, 5)
      g.fillStyle = a.wind ? '#ffbf52' : '#ee6555'
      g.fillRect(x - l / 2, y, (l * a.hp) / a.max, 4)
    }
    if (a.wind)
      text(
        x,
        y - 10,
        a.wind < 0.48 ? 'สวนกลับ!' : '!',
        a.wind < 0.48 ? '#ffe255' : '#ff8958',
        18,
      )
    else if (a.type === 'boss')
      text(x, y - 8, a.frenzy ? 'อสูร • คลุ้มคลั่ง' : 'อสูรแกนกลาง', '#ffc499')
    else if (a.id === lock) text(x, y - 6, '◎', '#fff', 21)
    else if (a.alert || (objective(w.q, a) && d < 12))
      text(x, y - 7, a.alert ? '!' : '◆', a.alert ? '#ff9351' : '#d5ff66', 14)
  }
  for (let a of w.heroes)
    if (a !== p) {
      let u = project(a, 2.2)
      if (!u.back) text(u.x, u.y, a.name, '#78f4ff')
    }
  for (let a of w.items)
    if (!a.done && (!w.free || a === waypoint)) {
      goals.push(a)
      let u = project(a, 1.68)
      if (!u.back && !(u.x < 300 && u.y < 134))
        text(
          u.x,
          u.y,
          '◆ ' + (w.free ? a.name + ' ' : '') + Math.round(dist(p, a)) + ' ม.',
          a.color || '#dbff6b',
        )
    }
  let near = nearby(p, goals, 150)
  if (near) {
    let diff = delta(yaw, angle(p, near)),
      u = project(near, 1.3)
    if (u.back || u.x < 20 || u.x > width - 20 || u.y < 0 || u.y > height) {
      let right = diff > 0
      text(
        right ? width - 52 : 52,
        height * 0.46,
        (right ? '' : '◀ ') +
          Math.round(dist(p, near)) +
          ' ม.' +
          (right ? ' ▶' : ''),
        '#d5ff68',
        16,
      )
    }
  }
  events = events.filter((e) => anim - e.time < 0.69)
  for (let e of events) {
    let f = (anim - e.time) / 0.69,
      u = project(e, 1.3)
    if (u.back) continue
    g.globalAlpha = 1 - f
    if (e.k === 'pulse' || e.k === 'quake') {
      let radius = f * width * 0.75
      g.beginPath()
      g.ellipse(u.x, u.y + 45, radius, radius * 0.37, 0, 0, Math.PI * 2)
      g.strokeStyle = e.k === 'pulse' ? '#8affec' : '#ff5454'
      g.lineWidth = 7
      g.stroke()
    }
    if (e.k !== 'swipe' && e.k !== 'dash') {
      let label = {
        counter: 'สวนกลับ',
        perfect: 'หลบสมบูรณ์',
        air: 'จู่โจมกลางอากาศ',
        silent: 'ลอบจู่โจม',
        take: 'เก็บแล้ว',
      }[e.k]
      let color = e.k === 'hurt' ? '#ff7363' : label ? '#d9ff73' : '#ffe3ad'
      text(u.x, u.y - 44 - 66 * f, label || String(e.v || ''), color, 22)
      g.fillStyle = color
      for (let j = 0; j < 12; j++)
        g.fillRect(
          u.x + Math.cos(j * 4) * f * 70,
          u.y + Math.sin(j * 4) * f * 75 + f * f * 40,
          4,
          4,
        )
    }
    g.globalAlpha = 1
  }
  $('health').style.width = (p.hp / p.max) * 100 + '%'
  $('energy').style.width = p.energy + '%'
  $('hp').textContent = p.hp + ' / ' + p.max
  $('stance').textContent =
    p.energy >= 100
      ? 'พลังแกนพร้อม'
      : p.sneak
        ? 'ย่อง'
        : p.guard
          ? 'ตั้งรับ'
          : lock
            ? 'ล็อกเป้า'
            : ''
  $('skill').textContent = p.focus
    ? 'พุ่งพิเศษ • ' + p.focus.toFixed(1)
    : (mobile ? '' : '[K] ') +
      (p.heavyCD ? 'พุ่ง ' + p.heavyCD.toFixed(1) : 'พุ่งพร้อม')
  document
    .querySelector('[data-a="heavy"]')
    .classList.toggle('ready', !!p.focus)
  if (!w.free)
    $('goal').textContent =
      names[w.q.kind] + '　' + Math.min(w.n, w.q.count) + ' / ' + w.q.count
  let opt = special(w, p)
  if (simple && mobile) smartButton(opt)
  document.querySelector('[data-a="sneak"]').classList.toggle('on', !!p.sneak)
  $('tip').textContent = !p.hp
    ? 'กำลังฟื้นตัว…'
    : opt
      ? (joyOn ? '[X]' : mobile ? (simple ? 'แตะ' : 'ใช้') : '[F]') +
        '  ' +
        { silent: 'ลอบจู่โจม', air: 'โจมตีจากด้านบน', take: names[w.q.kind] }[
          opt.kind
        ]
      : p.climb
        ? 'ปีนขึ้น'
        : !w.free && anim < 5 && ch === 0
          ? joyOn
            ? 'กดก้านซ้ายเพื่อย่องเข้าด้านหลัง แล้วกด X'
            : mobile && simple
              ? 'แตะ ย่อง แล้วเข้าใกล้ด้านหลังศัตรู จากนั้นแตะ ลอบจู่โจม'
              : mobile
                ? 'ย่องเข้าใกล้ด้านหลัง แล้วแตะ ใช้'
                : 'กด C เพื่อย่องเข้าด้านหลัง แล้วกด F'
          : ''
  if (w.free) paintCity()
}
function frame(now) {
  requestAnimationFrame(frame)
  let dt = clamp((now - last) / 1000, 0, 0.14)
  last = now
  footsteps()
  if (!playing || (!online && menu) || !p) return
  anim += dt
  if (anim > 8) $('controls').classList.add('quiet')
  delay -= dt
  if (delay <= 0) $('flash').style.opacity = 0
  if (!online) {
    acc += dt * (slow > 0 ? 0.32 : 1)
    slow -= dt
    while (acc >= 1 / 60) {
      step(w, { [uid]: controls() }, 1 / 60)
      acc -= 1 / 60
    }
  }
  for (let e of w.events) feedback(e)
  storeCity()
  let chars = [...w.heroes, ...w.enemies, ...(w.squad || [])]
  for (let [id, o] of actors)
    if (!chars.some((a) => a.id === id)) {
      o.remove()
      actors.delete(id)
    }
  chars.forEach((a, i) => {
    if (w.free && a.type && (dist(p, a) > 25 || (!a.hp && !a.dead))) {
      actors.get(a.id)?.hide()
      return
    }
    if (!actors.has(a.id))
      actors.set(a.id, buildActor(scene, a, a === p ? 0 : i + 1))
    actors.get(a.id).pose(a, anim, dt, w.blocks)
  })
  updateCamera(dt)
  animateStage(anim, camera)
  if ((mobile || software) && renderer.shadowMap.needsUpdate)
    for (let o of actors.values())
      o.root.traverse((m) => (m.castShadow = false))
  renderer.render(scene, camera)
  paint()
  if (w.over && !ending && w.age > 0.86) finish()
}
