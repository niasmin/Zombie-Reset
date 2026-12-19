import { resource } from './urls.js'
import { guns, clamp } from './sim.mjs'
const names =
  'wind voices rack side dirtL dirtR woodL woodR z1 z2 z3 pistol rifle auto boom'.split(
    ' ',
  )
export function sound() {
  let ctx,
    master,
    noise,
    listener,
    lastAmbient = -10,
    fireTime = 0,
    narration,
    level = 0.75
  const clips = {},
    streams = new Map(),
    pending = new Map()
  const jitter = () => 0.94 + Math.random() * 0.12
  const ready = Promise.all(
    names.map(async (id) => {
      try {
        let res = await fetch(resource('sound/' + id + '.mp3'))
        if (res.ok) pending.set(id, await res.arrayBuffer())
      } catch {}
    }),
  )
  function position(source, p) {
    const dx = p.x - listener.x,
      dz = p.z - listener.z
    const d = Math.hypot(dx, dz) || 0.01
    const offset =
      (dx * Math.cos(listener.yaw) + dz * Math.sin(listener.yaw)) / d
    source.pan.pan.setTargetAtTime(0.92 * offset, ctx.currentTime, 0.02)
    const f = Math.min(1, source.radius / (1 + d * 0.88))
    source.gain.gain.setTargetAtTime(source.vol * f, ctx.currentTime, 0.018)
    source.filter.frequency.setTargetAtTime(
      1900 + 15800 * f,
      ctx.currentTime,
      0.02,
    )
  }
  function channel(volume, origin, radius) {
    const gain = ctx.createGain()
    gain.connect(master)
    gain.gain.value = volume
    const c = { in: gain, vol: volume, radius, gain, origin }
    if (origin && listener) {
      c.pan = ctx.createStereoPanner()
      c.filter = ctx.createBiquadFilter()
      c.filter.type = 'lowpass'
      c.filter.connect(c.pan).connect(gain)
      c.in = c.filter
      position(c, origin)
      c.gain.gain.value =
        volume *
        Math.min(
          1,
          radius /
            (1 +
              Math.hypot(origin.x - listener.x, origin.z - listener.z) * 0.88),
        )
      c.pan.pan.value =
        0.86 *
        Math.sin(
          Math.atan2(origin.x - listener.x, listener.z - origin.z) -
            listener.yaw,
        )
      c.filter.frequency.value = Math.min(
        20100,
        2200 + (17000 * c.gain.gain.value) / volume,
      )
    }
    return c
  }
  function play(
    id,
    vol = 0.5,
    speed = 1,
    origin,
    radius = 4,
    delay = 0,
    loop = false,
    offset = 0,
    duration,
  ) {
    if (!clips[id] || !ctx) return
    const chan = channel(vol, origin, radius)
    const src = ctx.createBufferSource()
    src.buffer = clips[id]
    src.loop = loop
    src.playbackRate.value = speed
    src.connect(chan.in)
    src.start(ctx.currentTime + delay, offset, duration)
    if (loop) streams.set(id, chan)
    return src
  }
  function tone(f, h, length, amp, delay = 0, origin, noiseOnly = false) {
    if (!ctx) return
    const at = ctx.currentTime + delay
    const ch = channel(amp, origin, 4)
    const env = ctx.createGain()
    env.gain.setValueAtTime(0.005, at)
    env.gain.exponentialRampToValueAtTime(1, at + 0.003)
    env.gain.exponentialRampToValueAtTime(0.001, at + length)
    env.connect(ch.in)
    let o
    if (noiseOnly) {
      o = ctx.createBufferSource()
      o.buffer = noise
      o.loop = true
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.value = f
      filter.frequency.exponentialRampToValueAtTime(h, at + length)
      o.connect(filter)
      filter.connect(env)
    } else {
      o = ctx.createOscillator()
      o.frequency.setValueAtTime(f, at)
      o.frequency.exponentialRampToValueAtTime(h, at + length)
      o.connect(env)
    }
    o.start(at)
    o.stop(at + length + 0.024)
  }
  function click(n = 1, delay = 0, p) {
    tone(3900 * n, 1800 * n, 0.055, 0.24, delay, p, true)
    tone(910 * n, 520 * n, 0.064, 0.071, delay + 0.01, p)
  }
  function action(type, a) {
    if (!ctx || ctx.state !== 'running') return
    switch (type) {
      case 'cancel':
        narration?.stop()
        break
      case 'inspect':
        play('rack', 0.16, jitter(), a, 3.8)
        break
      case 'shot':
        play(a.id, 0.78, jitter())
        tone(
          a.id === 'rifle' ? 122 : 99,
          37,
          0.22,
          a.id === 'pistol' ? 0.25 : 0.45,
        )
        if (a.id === 'rifle')
          play('rack', 0.26, 1.18, null, 1, 0.22, false, 1.12, 0.4)
        if (!a.victim && a.dist < 40) {
          const delay = a.dist * (1 / 343 + 1 / 740)
          const metal = a.surface === 'metal'
          const wood = a.surface === 'timber'
          tone(
            metal ? 5180 : wood ? 1670 : 920,
            182,
            metal ? 0.34 : 0.176,
            0.41,
            delay,
            a.point,
            true,
          )
          if (metal)
            tone(2420 * jitter(), 1510, 0.264, 0.067, delay + 0.013, a.point)
          if (wood) tone(226, 93, 0.14, 0.16, delay, a.point)
        }
        break
      case 'cover': {
        const travel = Math.hypot(a.g.x - listener.x, a.g.z - listener.z) / 343
        play(a.g.gun, 0.31, jitter(), a.g, 4.12, travel)
        break
      }
      case 'patrol': {
        const d = Math.hypot(a.x - listener.x, a.z - listener.z)
        if (d < 11)
          play(a.left ? 'woodL' : 'woodR', 0.157, jitter() * 0.93, a, 2.65)
        break
      }
      case 'growl':
        play('z' + ((a.id % 3) + 1), 0.44, 0.77 + Math.random() * 0.29, a, 7.4)
        break
      case 'hit':
        if (a.player) {
          tone(1360, 340, 0.091, 0.23, 0, undefined, true)
          if (a.kill) tone(a.critical ? 1700 : 880, 360, 0.13, 0.092, 0.036)
        }
        tone(
          468,
          94,
          0.18,
          0.48,
          Math.hypot(a.point.x - listener.x, a.point.z - listener.z) / 343,
          a.point,
          true,
        )
        if (a.kill && Math.random() < 0.32)
          play('z' + (1 + (a.m.id % 3)), 0.24, 1.14, a.point)
        break
      case 'step': {
        play((a.wood ? 'wood' : 'dirt') + (a.left ? 'L' : 'R'), 0.29, jitter())
        if (a.wood) tone(156, 82, 0.17, 0.065)
        break
      }
      case 'swap':
      case 'pin':
        click(0.76)
        click(1.21, 0.14)
        break
      case 'empty':
        click(0.7)
        break
      case 'reload':
        narration?.stop()
        narration = play(
          a.id === 'pistol' ? 'side' : 'rack',
          0.41,
          1.56 / guns[a.id].reload,
        )
        break
      case 'loaded':
        click(0.85)
        break
      case 'toss':
        tone(790, 112, 0.24, 0.16, 0, undefined, true)
        break
      case 'bounce':
        click(0.45, 0, a)
        break
      case 'strike':
        tone(118, 46, 0.48, 0.38, 0, a)
        tone(1310, 173, 0.31, 0.57, 0.018, a, true)
        break
      case 'blast': {
        const delay = Math.hypot(a.x - listener.x, a.z - listener.z) / 343
        play('boom', 1.18, 0.95, a, 17, delay)
        tone(94, 28, 0.82, 0.83, delay, a)
        tone(459, 78, 0.7, 0.64, delay, a, true)
        break
      }
      case 'raid':
        for (let j = 0; j < 3; j++) tone(241, 379, 0.79, 0.17, j * 0.61)
        break
      case 'bonus':
        for (let i = 0; i < 3; i++)
          tone([392, 494, 587][i], 392, 0.46, 0.092, i * 0.11)
        break
      case 'buy':
        click(1.03)
        tone(980, 1270, 0.21, 0.096, 0.05)
        break
      case 'lost':
        tone(157, 38, 3, 0.28)
        break
    }
  }
  async function resume(player) {
    listener = player
    if (!window.AudioContext) return
    if (ctx) {
      await ctx.resume()
      return
    }
    ctx = new AudioContext({ latencyHint: 'interactive' })
    master = ctx.createGain()
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -13
    limiter.ratio.value = 5
    limiter.attack.value = 0.002
    limiter.release.value = 0.17
    // Remove subsonic energy in the field recordings before compression
    // so a burst of shots does not duck footsteps or produce speaker rumble.
    const highpass = ctx.createBiquadFilter()
    highpass.type = 'highpass'
    highpass.frequency.value = 32
    highpass.Q.value = 0.707
    master.gain.value = level
    master.connect(highpass).connect(limiter).connect(ctx.destination)
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const samples = noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    await ctx.resume()
    await ready
    await Promise.all(
      [...pending].map(async ([key, bytes]) => {
        try {
          clips[key] = await ctx.decodeAudioData(bytes)
        } catch {}
      }),
    )
    pending.clear()
    play('wind', 0.44, 1, null, 1, 0, true)
    play('voices', 0.21, 0.936, { x: -5.3, z: -2.8 }, 2.21, 0, true)
    clips.campfire = clips.voices
    play('campfire', 0.2, 1.032, { x: 4.45, z: 3.04 }, 2.15, 0, true, 8.21)
  }
  function update(s) {
    if (!ctx || ctx.state !== 'running') return
    listener = s.player
    for (let [id, ch] of streams)
      if (ch.origin) {
        ch.vol = s.phase === 'prep' && s.timer > 7 ? 0.168 : 0.032
        position(ch, ch.origin)
      }
    if (s.time > lastAmbient) {
      let a = Math.random() * Math.PI * 2
      const p = { x: Math.cos(a) * 62, z: Math.sin(a) * 62 }
      play('rifle', 0.235, 0.86, p, 12)
      if (Math.random() < 0.64) play('pistol', 0.18, 0.95, p, 12, 0.37)
      lastAmbient = s.time + 9 + Math.random() * 18
    }
    if (s.time > fireTime) {
      tone(
        900 + Math.random() * 1100,
        189,
        0.085 + Math.random() * 0.12,
        0.077,
        0,
        { x: 4.45, z: 3.04 },
        true,
      )
      fireTime = s.time + 0.08 + Math.random() * 0.37
    }
  }
  function volume(v) {
    level = clamp(v, 0, 1)
    master?.gain.setTargetAtTime(level, ctx.currentTime, 0.012)
  }
  function reset() {
    narration?.stop()
    lastAmbient = -10
    fireTime = 0
  }
  return { action, resume, pause: () => ctx?.suspend(), volume, update, reset }
}
