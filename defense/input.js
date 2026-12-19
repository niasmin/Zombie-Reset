import { action, loadout, nearby, clamp } from './sim.mjs'
import { $ } from './hud.js'

export function inputs(app) {
  const canvas = $('game'),
    held = new Set()
  let mouseAim = false,
    shoot = false,
    aimTouch = false,
    x = 0,
    z = 0,
    look = null,
    joystick = null,
    mouseDrag = false,
    wasLocked = false,
    queued = false
  function clear() {
    held.clear()
    mouseAim = shoot = mouseDrag = aimTouch = queued = false
    x = z = 0
    look = joystick = null
    $('stick').firstElementChild.style.transform = ''
    $('aim').classList.remove('on')
  }
  function sample() {
    const state = {
      x:
        x +
        Number(held.has('KeyD') || held.has('ArrowRight')) -
        Number(held.has('KeyA') || held.has('ArrowLeft')),
      z:
        z +
        Number(held.has('KeyW') || held.has('ArrowUp')) -
        Number(held.has('KeyS') || held.has('ArrowDown')),
      aim: mouseAim || aimTouch || held.has('KeyQ'),
      fire: shoot || queued || held.has('KeyF'),
      sprint: held.has('ShiftLeft') || held.has('ShiftRight') || z > 0.92,
    }
    queued = false
    return state
  }
  function turn(dx, dy, touch = false) {
    const p = app.state.player
    const sens =
      app.sensitivity() *
      (touch ? 0.0041 : 0.00212) *
      (1 - p.ads * (p.id === 'rifle' ? 0.71 : 0.27))
    p.yaw += clamp(dx, -390, 390) * sens
    p.pitch = clamp(p.pitch - clamp(dy, -390, 390) * sens, -1.325, 1.37)
  }
  async function capture() {
    if (matchMedia('(pointer:coarse)').matches) return
    if (!canvas.requestPointerLock) {
      app.fallback()
      return
    }
    try {
      await canvas.requestPointerLock()
    } catch {
      app.fallback()
    }
  }
  function unlock() {
    clear()
    wasLocked = false
    if (document.pointerLockElement === canvas) document.exitPointerLock()
  }
  function change(dir = 1) {
    const i = loadout.indexOf(app.state.player.id)
    action(app.state, loadout[(i + dir + 3) % 3])
  }
  function press(key) {
    if (app.playing()) action(app.state, key)
  }
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement === canvas) {
      if (!app.playing()) document.exitPointerLock()
      else wasLocked = true
    } else if (wasLocked && app.playing()) app.pause()
  })
  document.addEventListener('pointerlockerror', () => app.fallback())
  document.addEventListener('contextmenu', (e) => {
    if (app.playing()) e.preventDefault()
  })
  addEventListener('blur', () => {
    clear()
    if (app.playing()) app.pause()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && app.playing()) app.pause()
  })
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (e.code === 'Escape' && !e.repeat) {
      app.back()
      return
    }
    if (!app.playing()) return
    if (
      [
        'Enter',
        'Space',
        'ArrowUp',
        'ArrowRight',
        'ArrowLeft',
        'ArrowDown',
        'Tab',
      ].includes(e.code)
    )
      e.preventDefault()
    if (e.repeat) return
    held.add(e.code)
    if (e.code === 'Enter') press('skip')
    else if (e.code === 'KeyE' && nearby(app.state) >= 0) app.shop()
    else if (e.code === 'KeyR') press('reload')
    else if (e.code === 'KeyG') press('frag')
    else if (e.code === 'KeyP') app.pause()
    else if (e.code === 'KeyF') queued = true
    else if (/^Digit[123]$/.test(e.code))
      press(loadout[Number(e.code.at(-1)) - 1])
  })
  addEventListener('keyup', (e) => held.delete(e.code))
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (!app.playing()) return
      e.preventDefault()
      change(Math.sign(e.deltaY))
    },
    { passive: false },
  )
  document.addEventListener('mousemove', (e) => {
    if (!app.playing()) return
    if (document.pointerLockElement === canvas || mouseDrag)
      turn(e.movementX, e.movementY)
  })
  canvas.addEventListener('mousedown', (e) => {
    if (!app.playing() || e.sourceCapabilities?.firesTouchEvents) return
    if (document.pointerLockElement !== canvas) {
      mouseDrag = true
      if (e.button === 0) capture()
    }
    if (e.button === 0) queued = shoot = true
    else if (e.button === 2) mouseAim = true
  })
  addEventListener('mouseup', (e) => {
    if (e.button === 0) mouseDrag = shoot = false
    if (e.button === 2) mouseAim = false
  })
  function startLook(e) {
    if (!app.playing() || look || e.pointerType === 'mouse') return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    look = { x: e.clientX, y: e.clientY, id: e.pointerId }
  }
  canvas.addEventListener('pointerdown', startLook)
  $('shoot').addEventListener('pointerdown', (e) => {
    e.preventDefault()
    $('shoot').setPointerCapture(e.pointerId)
    queued = shoot = true
    startLook(e)
  })
  $('stick').addEventListener('pointerdown', (e) => {
    const rect = $('stick').getBoundingClientRect()
    joystick = {
      id: e.pointerId,
      x: rect.left + rect.width * 0.5,
      y: rect.top + rect.height * 0.5,
      r: rect.width * 0.37,
    }
    $('stick').setPointerCapture(e.pointerId)
    drag(e)
  })
  function drag(e) {
    if (look && look.id === e.pointerId) {
      turn(e.clientX - look.x, e.clientY - look.y, true)
      look.x = e.clientX
      look.y = e.clientY
    }
    if (joystick?.id === e.pointerId) {
      let a = e.clientX - joystick.x,
        b = e.clientY - joystick.y
      const scale = Math.max(joystick.r, Math.hypot(a, b))
      x = a / scale
      z = -b / scale
      $('stick').firstElementChild.style.transform =
        'translate(' + x * joystick.r + 'px,' + -z * joystick.r + 'px)'
    }
  }
  function release(e) {
    if (look?.id === e.pointerId) look = null
    if (joystick?.id === e.pointerId) {
      joystick = null
      x = z = 0
      $('stick').firstElementChild.style.transform = ''
    }
    if (e.target === $('shoot')) shoot = false
  }
  addEventListener('pointermove', drag)
  addEventListener('pointerup', release)
  addEventListener('pointercancel', release)
  $('aim').onclick = () => {
    $('aim').classList.toggle('on', (aimTouch = !aimTouch))
  }
  $('nextGun').onclick = () => change()
  $('nade').onclick = () => press('frag')
  $('reload').onclick = () => press('reload')
  $('skip').onclick = () => press('skip')
  $('shop').onclick = () => app.shop()
  $('pause').onclick = () => app.pause()
  return { sample, capture, unlock, clear }
}
