import { Vector3 } from 'three'
import { stations } from './layout.mjs'
import { guns, MAX_HP, nearby, conversation } from './sim.mjs'
import { t } from './language.js'

export const $ = (id) => document.getElementById(id)
export const two = (n) => String(n).padStart(2, '0')
export const clock = (n) => two(Math.floor(n / 60)) + ':' + two(n % 60)
export const money = (n) => '$' + n.toLocaleString('en-US')
export const icon = (id) =>
  '<svg aria-hidden="true"><use href="#i-' + id + '"/></svg>'
const set = (id, value) => {
  const node = $(id)
  if (node.textContent !== String(value)) node.textContent = value
}
const marker = new Vector3()
function tactical(s) {
  const c = $('map').getContext('2d')
  const p = s.player
  c.clearRect(0, 0, 340, 340)
  c.save()
  c.translate(170, 170)
  c.beginPath()
  c.arc(0, 0, 165, 0, 2 * Math.PI)
  c.clip()
  c.fillStyle = '#091319bd'
  c.fillRect(-170, -170, 340, 340)
  c.strokeStyle = '#e3daae6b'
  c.lineWidth = 3
  c.stroke()
  c.lineWidth = 1
  c.strokeStyle = '#e5eacf1f'
  for (let i = -160; i <= 160; i += 32) {
    c.beginPath()
    c.moveTo(i, -160)
    c.lineTo(i, 160)
    c.moveTo(-160, i)
    c.lineTo(160, i)
    c.stroke()
  }
  c.fillStyle = '#d3e4d118'
  c.fillRect(-65, -65, 130, 130)
  c.strokeStyle = '#f9e3b09c'
  c.lineWidth = 3
  c.strokeRect(-65, -65, 130, 130)
  for (let i = 0; i < 4; i++) {
    c.save()
    c.rotate((i * Math.PI) / 2)
    c.fillStyle = '#e0e6cd94'
    for (let j = 0; j < 4; j++) c.fillRect(-6, -54 + j * 6, 12, 3)
    if (s.alerts[i].flash > 0) {
      c.fillStyle = '#ff6946'
      c.fillRect(-65, -70, 130, 7)
    }
    c.translate(0, -141)
    c.rotate((-i * Math.PI) / 2)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold 24px Local, sans-serif'
    c.fillStyle = i ? '#dadbcf' : '#ffbf69'
    c.fillText(t.compass[i], 0, 0)
    c.restore()
  }
  function dot(o, r, tint) {
    c.beginPath()
    c.fillStyle = tint
    c.arc(o.x * 3.82, o.z * 3.82, r, 0, 2 * Math.PI)
    c.fill()
  }
  for (const a of stations) {
    c.fillStyle = '#ffc267'
    c.fillRect(a.x * 3.82 - 7, a.z * 3.82 - 6, 14, 12)
    c.fillStyle = '#1f2420'
    c.fillRect(a.x * 3.82 - 5, a.z * 3.82 - 2, 10, 2)
  }
  for (const g of s.guards) dot(g, 5, '#89d8e0')
  for (const m of s.foes)
    if (m.hp > 0) dot(m, m.hitting ? 7 : 5, m.hitting ? '#ffaf76' : '#ff6042')
  c.translate(p.x * 3.82, p.z * 3.82)
  c.rotate(p.yaw)
  const view = c.createRadialGradient(0, 0, 6, 0, 0, 93)
  view.addColorStop(0, '#fff8d95e')
  view.addColorStop(1, '#fffbe500')
  c.fillStyle = view
  c.beginPath()
  c.moveTo(0, 0)
  c.lineTo(-84, -89)
  c.lineTo(84, -89)
  c.closePath()
  c.fill()
  c.fillStyle = '#fffef6'
  c.strokeStyle = '#101a19'
  c.lineWidth = 2
  c.beginPath()
  c.moveTo(0, -15)
  c.lineTo(10, 9)
  c.lineTo(0, 5)
  c.lineTo(-10, 9)
  c.closePath()
  c.fill()
  c.stroke()
  c.restore()
}
export function hud() {
  let hurt = 0,
    feed = 0,
    caption = 0,
    nextMap = 0,
    notice = ''
  function say(value, duration = 3.5) {
    caption = duration
    notice = value
  }
  function event(type, a) {
    if (type === 'hit' && a.player) {
      hurt = 0.19
      $('hit').style.color = a.kill ? '#ff6948' : '#fff'
      if (a.kill) {
        feed = 1.4
        set('feedback', a.critical ? t.head : t.killed)
      }
    }
    if (type === 'empty') say(t.empty, 1.4)
    if (type === 'bonus') say(t.won + '  /  +' + money(a.reward), 4.5)
    if (type === 'raid')
      say(t.wave + ' ' + two(a.wave) + '  /  ' + t.assault, 2.65)
    if (type === 'buy') say(t.bought, 1.67)
  }
  function update(s, world, dt) {
    const p = s.player,
      a = p.ammo[p.id]
    const prep = s.phase === 'prep',
      scoped = p.ads > 0.839 && p.id === 'rifle'
    const near = nearby(s)
    const pct = (100 * s.camp) / MAX_HP
    const time = Math.ceil(s.timer)
    set('hp', s.camp.toLocaleString('en-US'))
    $('fill').style.width = pct + '%'
    $('fill').style.background = pct < 23 ? '#ff573a' : ''
    set('cash', money(s.cash))
    set('waveTop', t.wave + '  ' + two(s.wave))
    set('status', prep ? clock(time) : s.remaining + ' / ' + s.total)
    set('meta', prep ? (time <= 5 ? t.rally : t.prep) : t.enemies)
    set('ammo', two(a.mag))
    $('ammo').style.color = a.mag ? '' : '#ff7e4b'
    set('spare', a.reserve)
    set('frags', p.frags)
    set(
      'weaponTitle',
      '0' + (['pistol', 'rifle', 'auto'].indexOf(p.id) + 1) + '  /  ' + t[p.id],
    )
    $('bullets').style.setProperty('--mag', 100 / guns[p.id].mag + '%')
    $('bullets').style.setProperty(
      '--remain',
      (100 * a.mag) / guns[p.id].mag + '%',
    )
    $('skip').hidden = !prep || time <= 5
    $('shop').hidden = near < 0
    const low = !a.mag && !a.reserve
    set(
      'mission',
      near >= 0
        ? ''
        : low
          ? t.visit
          : p.y < 2.75
            ? t.climb
            : prep
              ? t.visit
              : t.defend,
    )
    $('mission').hidden = near >= 0 || !!p.ads
    $('scope').hidden = !scoped
    $('reticle').hidden = scoped || !!p.reload || p.sprint > 0.3 || !!p.throwing
    $('reticle').style.setProperty(
      '--r',
      8 + 8 * p.run + 14 * p.kick - 4 * p.ads + 'px',
    )
    $('reticle').style.opacity = 1 - 0.77 * p.ads
    $('progress').hidden = !p.reload && (!!a.mag || low)
    $('progress').style.setProperty('--p', p.reload * 100 + '%')
    set('progress', p.reload ? t.reloading : t.reload + '  [R]')
    hurt -= dt
    caption -= dt
    feed -= dt
    $('hit').style.opacity = Math.min(1, Math.max(0, hurt * 10))
    $('feedback').hidden = feed <= 0
    $('caption').hidden = caption <= 0
    set('caption', notice)
    let warnings = s.alerts.filter((o) => o.flash > 0)
    const faces = [t.north, t.east, t.south, t.west]
    set(
      'callout',
      warnings.length
        ? (pct < 23 ? t.danger : t.attack) +
            '  /  ' +
            warnings.map((o) => faces[o.side]).join(' · ')
        : '',
    )
    $('callout').hidden = !warnings.length
    if (s.time > nextMap || s.time < nextMap - 0.15) {
      tactical(s)
      nextMap = s.time + 0.058
    }
    const bench = Math.hypot(p.x + 5.3, p.z + 2.8) < 3.88
    const stove = Math.hypot(p.x - 4.45, p.z - 3.04) < 3.37
    const group = bench ? 0 : 1
    const line =
      (bench || stove) && !p.ads && !p.reload ? conversation(s, group) : null
    $('nearby').hidden = !line
    if (line) {
      const [name, words] = t.ambient[group][line.index]
      const box = $('nearby')
      if (box.dataset.line !== words) {
        box.dataset.line = words
        const tag = document.createElement('b')
        tag.textContent = name
        box.replaceChildren(tag, document.createTextNode(words))
      }
    }
    let show = false
    if (!p.ads && near < 0 && p.y < 1.6) {
      for (let [i, st] of stations.entries()) {
        const d = Math.hypot(st.x - p.x, st.z - p.z)
        if (d > 15 || d < 2.6) continue
        marker.set(st.x, 3.42, st.z).project(world.camera)
        if (
          marker.z > 1 ||
          Math.abs(marker.x) > 0.85 ||
          Math.abs(marker.y) > 0.64
        )
          continue
        const hint = $('supply')
        hint.lastElementChild.textContent =
          t.supply + '  ' + Math.round(d) + ' ' + t.distance
        hint.style.left = (marker.x + 1) * 50 + '%'
        hint.style.top = (1 - marker.y) * 50 + '%'
        show = true
        break
      }
    }
    $('supply').hidden = !show
  }
  return {
    event,
    update,
    say,
    reset() {
      hurt = feed = caption = nextMap = 0
    },
  }
}
