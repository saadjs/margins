import { clamp, random } from './art.ts'

export interface Point {
  x: number
  y: number
}
export interface Sample extends Point {
  kind: 'paper' | 'flight' | 'line' | 'jump'
}
export interface Pickup extends Point {
  taken: boolean
}
export interface Blot extends Point {
  r: number
  motion: number
}
export type Cue = 'star' | 'bridge' | 'crash' | 'fall' | 'plane' | 'land' | 'perfect'
export const subjects = ['Doodles', 'Geometry', 'Biology', 'Space']
export const maxLead = 450
export const step = 1 / 120
export const planeMin = -155,
  planeMax = 129

export interface Gap {
  id: number
  chapter: number
  a: Point
  b: Point
  arc: number
  flight: boolean
  trail: Point[]
  stars: Pickup[]
  blots: Blot[]
  perfect: boolean
}

export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const endpoint = (gap: Gap) => gap.trail[gap.trail.length - 1]
export const connected = (gap: Gap) => endpoint(gap).x === gap.b.x
export const monsterY = (blot: Blot, time: number) =>
  blot.y + blot.motion * Math.sin(time * 3.1 + blot.x)
export const guide = (gap: Gap, u: number) => mix(gap.a.y, gap.b.y, u) + gap.arc * 4 * u * (1 - u)
export const section = (gap: Gap) => gap.chapter % subjects.length
const starAt = (x: number, y: number) => ({ x, y, taken: false })

function generate(prev: Gap | undefined, rng: () => number): Gap {
  const id = prev ? prev.id + 1 : 0
  const flight = id % 5 === 3
  const chapter = Math.floor((id + 1) / 5)
  const a = {
    x: prev ? prev.b.x + (flight ? 155 : prev.flight ? 265 : 200 + rng() * 58) : 130,
    y: prev?.b.y ?? 0,
  }
  const b = {
    x: a.x + (flight ? 1120 : id === 0 ? 235 : 230 + Math.round(rng() * 76)),
    y: flight ? 0 : id === 0 ? -8 : Math.round((rng() - 0.5) * 86),
  }
  const gap: Gap = {
    id,
    chapter,
    flight,
    a,
    b,
    arc: 0,
    trail: [a],
    stars: [],
    blots: [],
    perfect: false,
  }
  if (flight) {
    for (let i = 0; i < 11; i++) {
      const u = (i + 1) / 13
      gap.stars.push(starAt(mix(a.x, b.x, u), -20 - 86 * Math.sin(u * 3 * Math.PI)))
    }
    for (const [u, y] of [
      [0.19, 64],
      [0.49, -94],
      [0.78, 58],
    ]) {
      gap.blots.push({ x: mix(a.x, b.x, u), y, r: 30, motion: 0 })
      if (chapter > 0)
        gap.blots.push({ x: mix(a.x, b.x, u), y: y > 0 ? 117 : -148, r: 29, motion: 0 })
    }
  } else {
    gap.arc = id === 0 ? -58 : id === 1 ? -75 : (rng() < 0.5 ? 1 : -1) * (78 + rng() * 16)
    for (const u of [0.23, 0.5, 0.77]) {
      gap.stars.push(starAt(mix(a.x, b.x, u), guide(gap, u) - 25))
    }
    if (id > 0) {
      const motion = section(gap) === 2 ? 17 : 0
      gap.blots.push({
        x: (a.x + b.x) / 2,
        y: (a.y + b.y) / 2 - 25,
        r: 20 + Math.min(6, chapter),
        motion,
      })
      if (section(gap) === 1 || chapter >= 4) {
        // The second blot blocks the opposite side of the gap.
        gap.blots.push({
          x: (a.x + b.x) / 2,
          y: (a.y + b.y) / 2 - 25 - Math.sign(gap.arc) * 86,
          r: 27,
          motion: 0,
        })
      }
    }
  }
  return gap
}

function surface(gap: Gap, x: number): number | undefined {
  if (x <= gap.a.x) return gap.a.y
  if (x >= gap.b.x) return gap.b.y
  if (x > endpoint(gap).x) return
  const path = gap.trail
  let left = 0,
    right = path.length - 1
  while (right - left > 1) {
    const i = (left + right) >> 1
    if (path[i].x < x) left = i
    else right = i
  }
  const p = path[left],
    q = path[right]
  return mix(p.y, q.y, (x - p.x) / (q.x - p.x))
}

export class Run {
  gaps: Gap[] = []
  route: Sample[] = [{ x: 0, y: 0, kind: 'paper' }]
  private spacing = 6
  x = 0
  y = 0
  vy = 0
  tilt = 0
  speed = 154
  lead = maxLead
  stars = 0
  streak = 0
  grounded = true
  flying = false
  time = 0
  phase = 0
  chapter = 0
  lost: '' | 'crash' | 'fall' = ''
  events: { type: Cue; pos: Point }[] = []
  private rng: () => number
  private index = 0
  private landingY = 0

  constructor(seed: number) {
    this.rng = random(seed)
    for (let i = 0; i < 7; i++) this.gaps.push(generate(this.gaps.at(-1), this.rng))
  }
  get current() {
    return this.gaps[this.index]
  }
  get meters() {
    return Math.floor(this.x / 32)
  }
  get next() {
    return this.gaps.find((g) => !g.flight && g.b.x > this.x && !connected(g))
  }
  get hero() {
    return { x: this.x, y: this.y - 25 }
  }
  private cue(type: Cue, pos: Point = this.hero) {
    this.events.push({ type, pos })
  }

  // A stroke grows only forward. The slope limits create a soft snap at the
  // far bank, so a shaky fingertip cannot leave a vertical wall at the seam.
  draw(gap: Gap, x: number, y: number) {
    if (this.lost || this.flying || gap.flight || connected(gap) || gap.b.x < this.x) return
    const p = endpoint(gap)
    const end = gap.b
    if (x >= end.x - 14) x = end.x
    if (x < p.x + 1.5 && x !== end.x) return
    const maxSlope = 1.88
    const reach = maxSlope * (end.x - x)
    const climb = maxSlope * (x - p.x)
    y = clamp(
      y,
      Math.max(-132, end.y - reach, p.y - climb),
      Math.min(135, end.y + reach, p.y + climb),
    )
    const cost = Math.hypot(x - p.x, y - p.y)
    const part = Math.min(1, this.lead / cost)
    if (part * cost < 1 && part < 1) return
    const tip = part === 1 ? { x, y } : { x: mix(p.x, x, part), y: mix(p.y, y, part) }
    gap.trail.push(tip)
    this.lead = Math.max(0, this.lead - cost * part)
    if (connected(gap)) this.cue('bridge', gap.b)
  }
  private fly(g: Gap, dt: number, held: boolean) {
    if (!this.flying) {
      this.flying = true
      this.vy = -90
      this.grounded = false
      this.cue('plane')
    }
    const remaining = g.b.x - this.x
    if (remaining > 160) {
      this.vy = clamp(this.vy + (held ? -590 : 490) * dt, -194, 194)
      this.y = clamp(this.y + this.vy * dt, planeMin + 25, planeMax + 25)
      if (this.y === planeMin + 25 || this.y === planeMax + 25) this.vy = 0
      this.landingY = this.y
    } else {
      const u = clamp(1 - remaining / 160, 0, 1)
      this.y = mix(this.landingY, g.b.y, u * u * (3 - 2 * u))
      this.vy = ((g.b.y - this.landingY) * 6 * u * (1 - u) * this.speed) / 160
    }
    this.tilt = Math.atan2(this.vy, this.speed) * 0.6
  }
  private run(g: Gap, dt: number) {
    const floor = surface(g, this.x)
    const oldY = this.y
    if (this.grounded && floor !== undefined) {
      this.y = floor
      this.vy = clamp((this.y - oldY) / dt, -240, 230)
    } else {
      this.grounded = false
      this.vy += dt * (section(g) === 3 ? 425 : 880)
      this.y += this.vy * dt
      if (floor !== undefined && this.vy >= 0 && this.y >= floor && oldY <= floor + 13) {
        this.y = floor
        this.vy = 0
        this.grounded = true
      }
    }
    this.tilt = mix(this.tilt, clamp(Math.atan2(this.vy, this.speed) * 0.47, -0.51, 0.51), dt * 20)
    if (this.y > 217) this.lost = 'fall'
  }
  private record(g: Gap) {
    if (!this.lost && this.x - this.route.at(-1)!.x < this.spacing) return
    const kind = this.flying
      ? 'flight'
      : !this.grounded
        ? 'jump'
        : this.x < g.a.x
          ? 'paper'
          : 'line'
    this.route.push({ x: this.x, y: this.y, kind })
    // For long runs, retain the entire page at a coarser resolution.
    if (this.route.length > 2048) {
      this.route = this.route.filter((_, i) => i % 2 === 0)
      this.spacing *= 2
    }
  }
  tick(held: boolean) {
    if (this.lost) return
    const dt = step
    this.time += dt
    const g = this.current
    const flying = g.flight && this.x >= g.a.x
    const base = 154 + Math.min(94, this.x / 245)
    this.speed = mix(
      this.speed,
      flying ? 224 + Math.min(44, this.x / 480) : base + this.vy * 0.17,
      dt * 4,
    )
    this.x += this.speed * dt
    this.phase += this.speed * dt * 0.082
    this.lead = Math.min(maxLead, this.lead + dt * (this.x < g.a.x ? 136 : 61))
    if (g.flight && this.x >= g.a.x) this.fly(g, dt, held)
    else this.run(g, dt)
    const hero = this.hero
    for (const s of g.stars) {
      if (s.taken || Math.hypot(s.x - hero.x, s.y - hero.y) > 34) continue
      s.taken = true
      this.lead = Math.min(maxLead, this.lead + 28)
      this.stars++
      this.cue('star', s)
      if (g.stars.every((p) => p.taken)) {
        g.perfect = true
        this.streak++
        this.cue('perfect', s)
      }
    }
    for (const b of g.blots) {
      if (Math.hypot(b.x - hero.x, monsterY(b, this.time) - hero.y) < b.r + 10) this.lost = 'crash'
    }
    this.record(g)
    if (this.lost) {
      this.cue(this.lost)
      return
    }
    if (this.x >= g.b.x) {
      if (!g.perfect) this.streak = 0
      if (this.flying) {
        this.flying = false
        this.grounded = true
        this.y = g.b.y
        this.tilt = this.vy = 0
        this.cue('land')
      }
      this.index++
      this.chapter = this.current.chapter
      if (this.index > 1) {
        this.gaps.shift()
        this.index--
        this.gaps.push(generate(this.gaps.at(-1), this.rng))
      }
    }
  }
}
