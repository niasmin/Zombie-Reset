import { world } from './world.js'
import { newGame, step, items, nearby, purchase, skip } from './sim.mjs'
import { hud, $, two, icon, money, clock } from './hud.js'
import { inputs } from './input.js'
import { sound } from './audio.js'
import { selectLanguage, t } from './language.js'

const read = (key, fallback) => {
  try {
    return localStorage.getItem('lastlight-' + key) ?? fallback
  } catch {
    return fallback
  }
}
const write = (key, val) => {
  try {
    localStorage.setItem('lastlight-' + key, val)
  } catch {}
}
const prefs = {
  volume: Number(read('volume', 72)),
  sensitivity: Number(read('sensitivity', 100)),
  quality: read('quality', 'auto'),
}
let mode = 'home',
  modal = '',
  game,
  progress = 0,
  failed = false,
  loading = true,
  prev = 0,
  lag = 0
let best = Number(read('wave', 0))
const ui = hud(),
  audio = sound()
let state = newGame(event)
let animation = 0,
  frameAge = 0
function event(type, data) {
  game?.event(type, data)
  audio.action(type, data)
  ui.event(type, data)
}
const controls = inputs({
  get state() {
    return state
  },
  playing: () => mode === 'live',
  sensitivity: () => prefs.sensitivity / 100,
  pause: () => dialog('pause'),
  shop: () => {
    if (nearby(state) >= 0) dialog('store')
  },
  back,
  fallback: () => ui.say(t.fallback),
})
const on = (id, fn) => ($(id).onclick = fn)
const btn = (id, label, ico = '', cl = 'secondary') =>
  '<button class="' +
  cl +
  '" id="' +
  id +
  '">' +
  (ico ? icon(ico) : '') +
  label +
  '</button>'
const line = (label, value) =>
  '<div class="row line">' + label + '<span>' + value + '</span></div>'
const stat = (title, value) =>
  '<div class="stats"><span>' + title + '</span><b>' + value + '</b></div>'
function translate(lang) {
  write('language', lang)
  selectLanguage(lang)
  $('language').textContent = lang === 'th' ? 'EN' : 'ไทย'
  $('map').setAttribute('aria-label', t.map)
  readout()
  if (failed) $('failure').textContent = t.loadingFail
  if (modal) dialog(modal)
  if (game && mode !== 'live' && mode !== 'home') {
    ui.reset()
    ui.update(state, game, 0)
    game.render(state, 0)
  }
}
function flip() {
  translate(document.documentElement.lang === 'en' ? 'th' : 'en')
}
function readout(v = progress) {
  progress = v
  $('bar').style.width = loading ? Math.floor(v * 100) + '%' : '0'
  $('startText').textContent = failed ? t.retry : loading ? t.loading : t.deploy
  $('loadCount').textContent = loading ? Math.floor(v * 100) + '%' : ''
  $('start').disabled = loading
}
function volume(value) {
  prefs.volume = Number(value)
  write('volume', prefs.volume)
  audio.volume(prefs.volume / 100)
  $('mute').innerHTML = icon(prefs.volume ? 'sound' : 'mute')
}
function page(key) {
  mode = key
  document.body.dataset.page = key
  $('hud').hidden = key === 'home'
  $('shade').hidden = !modal
  $('menu').inert =
    $('header').inert =
    $('foot').inert =
    $('hud').inert =
      !!modal
}
function resume(fresh = false) {
  if (loading || failed) return
  if (fresh) {
    state = newGame(event, Math.floor(Math.random() * 4294967295))
    state.intersect = game.intersect
    ui.reset()
    game.reset()
    audio.reset()
    if (!matchMedia('(pointer:coarse)').matches) ui.say(t.hint, 2.7)
  }
  modal = ''
  page('live')
  document.activeElement?.blur()
  controls.clear()
  controls.capture()
  audio.resume(state.player).catch(() => {})
  prev = performance.now()
  lag = frameAge = 0
  animation = requestAnimationFrame(loop)
}
function home() {
  modal = ''
  controls.unlock()
  audio.pause()
  page('home')
}
function back() {
  if (mode === 'live') return dialog('pause')
  if (mode === 'home') {
    if (modal) home()
    return
  }
  if (modal === 'pause' || modal === 'store') resume()
  else if (modal === 'lost') home()
  else dialog('pause')
}
function dialog(type) {
  if (mode === 'live') {
    cancelAnimationFrame(animation)
    page('hold')
    controls.unlock()
    if (type !== 'lost' && type !== 'store') audio.pause()
  }
  modal = type
  page(mode)
  const body = $('content')
  body.replaceChildren()
  $('tag').textContent =
    mode === 'home' ? t.camp : t.wave + ' ' + two(state.wave) + ' / ' + t.camp
  $('heading').textContent = t[type] || t.paused
  $('close').hidden = type === 'lost'
  if (type === 'manual') {
    const touch = matchMedia('(pointer:coarse)').matches
    body.innerHTML =
      '<p>' +
      t.guide +
      '</p><p>' +
      t.legend +
      '</p>' +
      (touch
        ? '<p>' + t.drag + '</p>'
        : [
            [t.move, 'W A S D'],
            [t.sprint, 'Shift'],
            [t.look, t.mouse],
            [t.fire, t.left + ' / F'],
            [t.aimHold, t.right + ' / Q'],
            [t.reload, 'R'],
            [t.swap, '1  2  3 / ' + t.scroll],
            [t.throw, 'G'],
            [t.use, 'E'],
            [t.skip, 'Enter'],
            [t.pause, 'Esc / P'],
          ]
            .map((r) => line(...r))
            .join('')) +
      btn('back', t.back, '', 'primary action')
    on('back', back)
  } else if (type === 'settings') {
    const range = (id, max, min) =>
      '<input aria-label="' +
      t[id] +
      '" type="range" id="' +
      id +
      '" min="' +
      min +
      '" max="' +
      max +
      '" value="' +
      prefs[id] +
      '">'
    body.innerHTML =
      line(
        t.language,
        btn('languageOption', $('language').textContent, '', 'lang'),
      ) +
      line(t.volume, range('volume', 100, 0)) +
      line(t.sensitivity, range('sensitivity', 200, 15)) +
      line(
        t.graphics,
        '<select id="quality" aria-label="' +
          t.graphics +
          '">' +
          ['auto', 'low', 'balanced', 'ultra']
            .map(
              (v) =>
                '<option value="' +
                v +
                '">' +
                t[v === 'auto' ? 'autoPreset' : v] +
                '</option>',
            )
            .join('') +
          '</select>',
      ) +
      '<p>' +
      t.qualityHint +
      '</p>' +
      btn('back', t.back, '', 'primary action')
    on('languageOption', flip)
    $('quality').value = prefs.quality
    $('quality').onchange = (e) =>
      write('quality', (prefs.quality = e.target.value))
    $('volume').oninput = (e) => volume(e.target.value)
    $('sensitivity').oninput = (e) =>
      write('sensitivity', (prefs.sensitivity = Number(e.target.value)))
    on('back', back)
  } else if (type === 'pause') {
    $('heading').textContent = t.paused
    body.innerHTML =
      '<div class="stack">' +
      btn('continue', t.play, 'play', 'primary') +
      (state.phase === 'prep' && state.timer > 5
        ? btn('rally', t.skip, 'skip')
        : '') +
      btn('guide', t.manual, 'book') +
      btn('options', t.settings, 'controls') +
      btn('quit', t.quit, 'close') +
      '</div>'
    if ($('rally'))
      on('rally', () => {
        skip(state)
        resume()
      })
    on('continue', () => resume())
    on('guide', () => dialog('manual'))
    on('options', () => dialog('settings'))
    on('quit', () => dialog('confirm'))
  } else if (type === 'store') {
    $('tag').textContent = t.supply + '  /  ' + two(nearby(state) + 1)
    shopBody()
  } else if (type === 'confirm') {
    body.innerHTML =
      '<p>' +
      t.forfeit +
      '</p><div class="stack">' +
      btn('stay', t.cancel, '', 'primary') +
      btn('quit', t.leave) +
      '</div>'
    on('stay', () => dialog('pause'))
    on('quit', home)
  } else if (type === 'lost') {
    best = Math.max(state.wave, best)
    write('wave', best)
    body.innerHTML =
      stat(t.finished, state.cleared) +
      stat(t.kills, state.kills) +
      stat(t.heads, state.headshots) +
      stat(t.time, clock(Math.floor(state.time))) +
      stat(t.best, best) +
      '<div class="stack">' +
      btn('again', t.again, 'play', 'primary') +
      btn('quit', t.quit) +
      '</div>'
    on('again', () => resume(true))
    on('quit', home)
  }
  $('panel').scrollTop = 0
  $('panel')
    .querySelector('button:not([hidden])')
    ?.focus({ preventScroll: true })
}
function shopBody(note = '') {
  const p = state.player
  let rows = ''
  for (let [id, v] of Object.entries(items)) {
    const frag = id === 'frag',
      n = frag ? p.frags : p.ammo[id].reserve
    const amount = Math.min(v.box, v.limit - n),
      label = frag ? t.grenade : t[id]
    const status = amount
      ? '+' + amount + (frag ? '' : ' ' + t.rounds)
      : t.fullStock
    rows +=
      '<div class="stockItem">' +
      icon(frag ? 'frag' : 'rounds') +
      '<div><b>' +
      label +
      '</b><small>' +
      status +
      ' · ' +
      t.stock +
      ' ' +
      n +
      ' / ' +
      v.limit +
      '</small></div><button aria-label="' +
      t.buy +
      ' ' +
      label +
      ' ' +
      money(v.price) +
      '" id="buy-' +
      id +
      '" ' +
      (!amount ? 'disabled' : '') +
      '>' +
      money(v.price) +
      '</button></div>'
  }
  $('content').innerHTML =
    '<div class="balance">' +
    stat(t.funds, money(state.cash)) +
    '</div>' +
    rows +
    '<p id="shopNote" role="status">' +
    note +
    '</p>' +
    btn('done', t.play, 'play', 'primary action')
  for (let id in items)
    on('buy-' + id, () => {
      const result = purchase(state, id)
      shopBody(t[result === 'full' ? 'fullBag' : result])
      ui.update(state, game, 0)
      $('buy-' + id)?.focus({ preventScroll: true })
    })
  on('done', () => resume())
}
function loop(now) {
  if (mode !== 'live') return
  const dt = Math.max(0, Math.min((now - prev) / 1000, 1.25))
  prev = now
  lag += dt
  const fixed = 1 / 60
  while (lag >= fixed) {
    step(state, controls.sample(), fixed)
    lag -= fixed
  }
  frameAge += dt
  if (game.available()) {
    game.draw(state, frameAge)
    ui.update(state, game, frameAge)
    frameAge = 0
  }
  audio.update(state)
  if (state.phase === 'lost') dialog('lost')
  else animation = requestAnimationFrame(loop)
}
on('language', flip)
on('manual', () => dialog('manual'))
on('settings', () => dialog('settings'))
on('mute', () => volume(prefs.volume ? 0 : 72))
on('full', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    $('full').hidden = true
  }
})
$('full').hidden = !document.fullscreenEnabled
on('start', () => (failed ? location.reload() : resume(true)))
on('close', back)
addEventListener('resize', () => {
  game?.size()
  if (game && mode !== 'live' && mode !== 'home') game.render(state, 0)
})
function failure(err) {
  console.error(err)
  loading = false
  failed = true
  readout()
  $('failure').textContent = t.loadingFail
  $('failure').hidden = false
}
$('game').addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  home()
  failure(Error('Graphics context lost'))
})
async function init() {
  translate(read('language', 'en'))
  volume(prefs.volume)
  readout()
  try {
    await document.fonts.load('700 28px Local')
    game = await world($('game'), state, prefs.quality, readout)
    loading = false
    readout(1)
  } catch (err) {
    failure(err)
  }
}
init()
