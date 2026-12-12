import {
  at,
  clamp,
  cloud,
  dot,
  ink,
  line,
  plane,
  random,
  runner,
  star,
  sun,
  title,
  type Pen,
} from './art.ts'

export function sprig(c: Pen, x: number, y: number, s: number, flower = false) {
  at(c, x, y, s)
  line(c, 'M-3 0Q-8 -10 -16 -12M2 -2Q3 -9 11 -14 M1 0Q-4 -11 -1 -18', 2.4)
  if (flower) {
    line(c, 'M-6 1Q-7 -15 -18 -30M-10 -13Q-12 -26 -2 -30Q1 -22 -10 -13', 2.5)
    at(c, -20, -34)
    for (let i = 0; i < 5; i++) {
      c.rotate(1.25)
      line(c, 'M0 0C-17 -16 11 -19 0 0', 2.1, ink, '#fffdf1')
    }
    dot(c, 0, 0, 5, ink)
    dot(c, 0, 0, 3.2, '#ffc934')
    c.restore()
  }
  c.restore()
}

function hill(c: Pen, x: number, y: number, width: number, s: number, facing: number) {
  at(c, x, y, s)
  c.scale(facing, 1)
  const len = width / s
  const rng = random(facing === 1 ? 53 : 42)
  const f = (u: number) =>
    clamp(len / 420, 0.45, 1) *
    (facing === 1 ? 48 * Math.sin(u * 4.6) + 32 * u : 26 * Math.sin(u * 6.1) + 64 * u)
  const edge = new Path2D()
  for (let i = 0; i <= len + 5; i += 3) {
    const h = f(i / len) + rng() * 1.1
    if (i === 0) edge.moveTo(i, h)
    else edge.lineTo(i, h)
  }
  for (let i = 2; i < len; i += 6 + rng() * 4) {
    const h = f(i / len),
      depth = 8 + rng() * 19 + 11 * Math.sin(i / 36)
    const dx = depth * 0.73
    line(c, `M${i} ${h + 2}l${dx} ${depth}`, 1 + rng() * 1.3, '#373438b5')
    if (rng() > 0.76) line(c, `M${i + 6} ${h + 5}l${-dx * 0.55} ${depth * 0.55}`, 1.3, '#373438a1')
    if (rng() > 0.64) dot(c, i, h + depth + 11 * rng(), rng() + 0.6, '#454047aa')
  }
  line(c, edge, 4.8)
  c.translate(2, 3)
  line(c, edge, 1.4, '#404044d9')
  c.translate(-2, -3)
  for (const u of len < 300 && facing < 0 ? [0.81] : [0.072, 0.51, 0.74, 0.91])
    sprig(c, u * len, f(u), u === 0.74 ? 1.1 : 0.8, u === 0.74)
  const pebble = (u: number) => {
    at(c, u * len, f(u), 0.8)
    line(c, 'M-9 0Q-11 -8 -3 -8Q6 -12 10 0M-5 -1 -2 -5M16 0Q17 -5 22 -1', 2.5)
    c.restore()
  }
  if (len > 300) {
    pebble(0.58)
    pebble(0.16)
  }
  c.restore()
  return f
}

export function cover(c: Pen, w: number, h: number, t: number) {
  const portrait = w / h < 0.92,
    low = h < 510
  const cx = w * 0.511
  const unit = Math.min(w / 1170, h / 785)
  const s = portrait ? Math.min(w / 640, h / 860) : unit
  const tw = portrait ? Math.min(w * 0.734, h * 0.475) : Math.min(w * 0.53, h * 0.69)
  const ty = portrait ? h * 0.297 : h * (low ? 0.238 : 0.227)
  const y = h * (portrait ? 0.595 : low ? 0.574 : 0.589)
  const gap = portrait ? w * 0.41 : Math.min(w * 0.315, h * 0.5)
  const left = cx - gap / 2,
    right = cx + gap / 2
  const arc = gap * (portrait ? 0.404 : 0.232)
  const rise = gap * 0.054
  const starR = clamp(gap * 0.075, 13, 55)
  const slow = t * 1.8
  sun(
    c,
    portrait ? w * 0.212 : cx - tw * 0.72,
    portrait ? h * 0.164 : ty - h * 0.015,
    s * (portrait ? 86 : 102),
    t,
  )
  cloud(
    c,
    portrait ? w * 0.276 : w * 0.134,
    portrait ? y - h * 0.173 : y - h * 0.158,
    s * (portrait ? 86 : 139),
  )
  cloud(c, w * 0.87, portrait ? h * 0.408 : y - h * 0.148, s * (portrait ? 109 : 127))
  if (!portrait && w / h > 1.18) cloud(c, w * 0.79, y - h * 0.083, s * 60)
  const planeX = portrait ? w * 0.746 : Math.min(w * 0.92, cx + tw * 0.875)
  const planeY = portrait ? h * 0.147 : ty - h * 0.038
  at(
    c,
    planeX,
    planeY,
    s * (portrait ? Math.min(0.8, (0.49 * h) / w) : w / h < 1.43 ? 0.83 : 1),
    portrait ? -0.09 : -0.16,
  )
  c.setLineDash([8, 10])
  line(
    c,
    portrait
      ? 'M-47 7 C-141 70 -171 -9 -122 -5 C-80 -1 -112 48 -184 54'
      : 'M-47 7 C-137 84 -181 -5 -129 1 C-78 8 -122 76 -199 79',
    2.7,
  )
  c.setLineDash([])
  plane(c, 0, Math.sin(slow) * 4, portrait ? 130 : 120, Math.sin(slow) * 0.04)
  c.restore()
  title(c, cx, ty, tw)
  at(c, w * (portrait ? 0.143 : 0.2), y - h * (portrait ? 0.107 : 0.083), s * 0.8, -0.25)
  line(c, 'M-11 -7 Q-3 -6 1 2 Q6 -6 15 -5M15 -25 Q23 -24 24 -19Q30 -26 35 -25', 3)
  c.restore()
  const slope = hill(c, left, y, left, s, -1)
  hill(c, right, y + rise, w - right, s, 1)
  const point = (u: number) => y + rise * u - 4 * arc * u * (1 - u)
  c.setLineDash([10 * s, 13 * s])
  line(
    c,
    `M${left} ${y} Q${cx} ${y - 2 * arc + rise * 0.5} ${right} ${y + rise}`,
    3.4 * s,
    '#37363bdb',
  )
  c.setLineDash([])
  for (const u of [0.21, 0.5, 0.79]) {
    star(
      c,
      left + gap * u,
      point(u) - starR * 1.59 + Math.sin(slow + u * 6) * s * 3,
      starR,
      (u - 0.5) * 0.86 + Math.sin(slow + u * 21) * 0.055,
      u === 0.5,
    )
  }
  const hero = s * (portrait ? 95 : 104)
  const hx = left - hero * (portrait ? 0.52 : 0.8)
  const hy = y + s * slope((left - hx) / left)
  const frame = Math.floor(t * 12) / 12
  at(c, hx, hy, hero / 100, -0.21)
  line(c, 'M-60 -31 -88 -32 M-74 -21 -93 -21 M-54 -16 -64 -16', 3)
  c.restore()
  runner(c, hx, hy + 2 * s, hero, frame * 10 + 1.4, portrait ? -0.14 : -0.24, false, frame * 9)
}
