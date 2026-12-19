// Local poses face +Z. Distances are metres before the body scale is
// applied. The stride is a complete left-right cycle.
export const stride = 1.18
export const uniforms = [
  'ranger',
  'scout',
  'medic',
  'ranger',
  'scout',
  'ranger',
  'medic',
  'ranger',
]
export function bodyScale(kind, index) {
  const height = kind === 'medic' ? 1.102 : kind === 'scout' ? 0.961 : 1
  return height * (1 + 0.013 * Math.sin(index * 8))
}
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const ease = (t) => t * t * (3 - 2 * t)
const clamp = (u, low, high) => Math.min(high, Math.max(low, u))

// Hold the planted foot fixed in world space throughout its stance.
export function stepTarget(u) {
  const contact = 0.6,
    step = (u - contact) / (1 - contact)
  if (u < contact) return [(contact / 2 - u) * stride, 0, 0]
  const a = Math.PI * step
  return [
    stride * contact * (ease(step) - 0.5),
    0.138 * Math.sin(a) ** 1.4,
    0.36 * Math.sin(2 * a),
  ]
}

// The torso can track a target through a small arc without rotating either
// boot. For a larger turn, pick up one foot at a time and shift the hips.
export function footwork() {
  const feet = [{ heading: 0 }, { heading: 0 }]
  let time = -1,
    heading = 0,
    swing = null
  return (t, yaw, moving) => {
    const dt = t - time
    const velocity = dt > 0 ? wrap(yaw - heading) / dt : 0
    heading = yaw
    time = t
    if (moving || dt < 0 || dt > 0.19) {
      for (const foot of feet) foot.heading = yaw
      swing = null
    } else if (!swing) {
      const gap = feet.map((f) => wrap(yaw - f.heading))
      const lead =
        Math.abs(gap[0]) === Math.abs(gap[1])
          ? gap[0] > 0
            ? 0
            : 1
          : Number(Math.abs(gap[1]) > Math.abs(gap[0]))
      const delta = gap[lead]
      const limit =
        Math.abs(wrap(feet[0].heading - feet[1].heading)) > 0.18 ? 0.18 : 0.42
      if (Math.abs(delta) > limit) {
        const span = clamp(0.257 - Math.abs(velocity) * 0.026, 0.134, 0.25)
        const advance = clamp(velocity * span * 0.72, -0.37, 0.37)
        swing = {
          foot: feet[lead],
          start: t,
          span,
          from: feet[lead].heading,
          arc: delta + advance,
        }
      }
    }
    for (const foot of feet) foot.lift = 0
    if (swing) {
      const u = clamp((t - swing.start) / swing.span, 0, 1)
      swing.foot.heading = swing.from + swing.arc * ease(u)
      swing.foot.lift = 0.062 * Math.sin(Math.PI * u) ** 1.3
      if (u === 1) swing = null
    }
    for (const foot of feet) foot.turn = wrap(foot.heading - yaw)
    return feet
  }
}
