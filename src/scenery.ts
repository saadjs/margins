import { at, cloud, dot, gold, ink, ivory, label, line, random, red, sun, type Pen } from './art.ts'
import { sprig } from './cover.ts'
import { monsterY, type Blot } from './game.ts'

export function monster(c: Pen, b: Blot, time: number) {
  const rng = random(Math.floor(b.x * 13))
  at(c, b.x, monsterY(b, time), b.r / 22, 0.1 * Math.sin(time * 3 + b.x))
  const spikes = new Path2D()
  for (let i = 0; i < 28; i++) {
    const a = (i * Math.PI) / 14
    const r = i % 2 ? 18 : 23 + 6 * rng() + 2 * Math.sin(i + time * 6)
    spikes.lineTo(Math.cos(a) * r, Math.sin(a) * r)
  }
  spikes.closePath()
  line(c, spikes, 2, ink, ink)
  line(c, 'M-19 -13Q-6 -25 14 -16Q28 -8 18 13M-18 14Q-27 3 -19 -12', 1.5)
  dot(c, -23, -19, 2)
  dot(c, 29, 3, 1.7)
  dot(c, 19, 23, 2.4)
  line(c, 'M-15 -6 -3 -1Q-14 11 -15 -6 M2 -1 14 -8Q14 9 2 -1', 1, ivory, ivory)
  line(c, 'M-5 11 -1 8 3 11 7 7', 1.6, ivory)
  c.restore()
}

function mushroom(c: Pen, s: number) {
  at(c, 0, 0, s)
  line(c, 'M-6 0Q-2 -9 -6 -22L6 -22Q4 -10 8 0Z', 2.4, ink, ivory)
  line(c, 'M-20 -18C-19 -44 13 -52 20 -20Q10 -13 -20 -18', 2.7, ink, red)
  dot(c, -9, -28, 4, ivory)
  dot(c, 2, -34, 3, ivory)
  dot(c, 9, -24, 2.8, ivory)
  line(c, 'M-5 -14 4 -15M-3 -10 1 -13', 1.4)
  c.restore()
}

export function ledge(c: Pen, left: number, right: number, y: number, id: number, theme: number) {
  const rng = random(id * 91)
  at(c, left, y)
  const width = right - left
  const edge = new Path2D()
  edge.moveTo(0, 0)
  for (let i = 0; i < width; i += 4) edge.lineTo(i, rng() * 1.15 - 0.5)
  edge.lineTo(width, 0)
  const hatch = new Path2D()
  for (let i = 2; i < width; i += 3 + rng() * 4) {
    const h = rng() * 10 + 7 + Math.cos(i / 33) * 4
    hatch.moveTo(i, 1)
    hatch.lineTo(i - h * 0.62, h)
    if (rng() > 0.62) {
      hatch.moveTo(i - 6, 6)
      hatch.lineTo(i + 1, 16)
    }
    if (rng() > 0.7) dot(c, i, h + 4 + rng() * 6, 0.6 + rng() * 0.5, '#473c33a1')
  }
  line(c, hatch, 1, '#363539ac')
  line(c, edge, 3.6)
  line(c, `M2 3Q${width * 0.52} 5 ${width - 3} 2`, 1.15, '#37383cc0')
  if (theme === 0) {
    sprig(c, width - 28, 0, 0.55, id % 3 === 0)
    sprig(c, width - 103, 0, 0.53)
  }
  if (theme === 1) {
    line(c, 'M18 0 46 -28 45 -1M37 -1 37 -8 45 -8M22 -3 29 -3M25 -6 32 -6M29 -10 35 -10', 1.8)
  }
  if (theme === 2) {
    at(c, width - 42, 0)
    mushroom(c, 0.85)
    c.translate(23, 0)
    mushroom(c, 0.48)
    c.restore()
    sprig(c, 44, 0, 0.8)
  }
  if (theme === 3) {
    line(
      c,
      'M14 0Q36 -29 54 -8L58 0M26 -3 32 -10M33 -4 37 -9M48 -5 51 -6M66 -1 70 -7 76 -5 78 0',
      1.9,
    )
  }
  c.restore()
}

function planet(c: Pen) {
  line(c, 'M-40 10C-58 -38 15 -66 37 -19 61 36 -20 67 -40 10', 3, ink, '#ffda69')
  line(c, 'M-42 -4Q-4 8 29 -28M-42 5Q-8 18 34 -19M-28 29 Q8 34 41 6', 2, '#906731')
  line(c, 'M-42 -4C-145 72 145 -18 37 -19L41 -13Q72 -15 -9 10Q-75 27 -42 2Z', 2.6, ink, ivory)
  line(c, 'M-29 -18 -23 -24M-19 -20 -11 -29 M22 29 32 18', 1.8)
}

function atom(c: Pen) {
  for (let i = 0; i < 3; i++) {
    c.rotate(Math.PI / 3)
    const path = new Path2D()
    path.ellipse(0, 0, 15, 44, 0, 0, Math.PI * 2)
    line(c, path, 2.1)
    dot(c, 13, 22, 4.5)
  }
  dot(c, 0, 0, 8, red)
}

function butterfly(c: Pen, t: number) {
  for (const sign of [-1, 1]) {
    c.save()
    c.scale(sign * (0.84 + 0.15 * Math.sin(5 * t)), 1)
    line(c, 'M0 0C69 -89 77 -1 31 6C61 46 2 48 0 9', 3, ink, '#ffda69')
    line(c, 'M6 3Q48 -36 46 -17Q42 4 6 3M11 12Q34 8 26 22Q17 29 11 12 M2 -7Q3 -22 11 -24', 2.4)
    dot(c, 12, -24, 3)
    c.restore()
  }
  line(c, 'M0 -8V21', 7)
}

function sparkle(c: Pen, x: number, y: number, s: number) {
  at(c, x, y, s)
  line(c, 'M0 -11Q1 -1 9 0Q1 2 0 12Q-1 1 -8 0Q-2 -1 0 -11Z', 2, ink, gold)
  c.restore()
}

// A separate slow-moving layer gives the subjects depth while the ruled
// paper stays still under the player's hand.
export function sky(c: Pen, w: number, h: number, x: number, theme: number, t: number) {
  const portrait = w < h
  const s = Math.min(w / 675, h / 710)
  const drift = (x * 0.083 * s) % (w * 1.42)
  const parallax = (u: number) => ((w * (u + 0.21) - drift + w * 1.42) % (w * 1.42)) - w * 0.21
  const top = h * (portrait ? 0.235 : 0.211)
  const bottom = h * (portrait ? 0.826 : 0.852)
  const a = parallax(0.18),
    b = parallax(0.823),
    d = parallax(0.74)
  if (theme === 0) {
    sun(c, a, top, s * 96, t)
    cloud(c, b, top + s * 8, s * 126)
    if (portrait) cloud(c, parallax(0.43), top + s * 55, s * 69)
    at(c, d, bottom, s, -0.16)
    line(c, 'M-15 -13 Q-3 -15 0 -1Q6 -13 19 -12M17 -26 Q24 -27 29 -19 Q32 -28 43 -28', 2.7)
    c.restore()
  } else if (theme === 1) {
    at(c, a, top, s, 0.17)
    line(c, 'M-40 30 38 30 38 -37ZM26 30V18H38M-30 21Q-23 25 -26 30', 2.8)
    label(c, 'a', 53, 0, 26)
    label(c, 'b', 0, 43, 26)
    label(c, 'c', -10, -17, 26)
    c.restore()
    label(c, 'a² + b² = c²', b, top, s * 34, ink, -0.08)
    label(c, 'π ≈ 3.14159…', d, bottom, s * 25, ink, 0.05)
  } else if (theme === 2) {
    at(c, a, top, s, -0.24)
    butterfly(c, t)
    c.restore()
    at(c, b, top, s)
    atom(c)
    c.restore()
    label(c, 'H₂O', d, bottom, s * 35, ink, -0.13)
  } else {
    at(c, a, top, s, -0.24)
    planet(c)
    c.restore()
    for (let i = 0; i < 7; i++) {
      sparkle(
        c,
        parallax(0.12 * i + 0.27),
        i % 2 ? top + s * Math.sin(i * 2) * 41 : bottom + s * Math.cos(i) * 34,
        s,
      )
    }
    label(c, 'orbit', b, top + s * 20, s * 27, ink, -0.08)
  }
}
