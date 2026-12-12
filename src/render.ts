import {
  at,
  clamp,
  dot,
  ink,
  ivory,
  gold,
  red,
  label,
  line,
  plane,
  runner,
  star,
  type Pen,
} from './art.ts'
import {
  connected,
  endpoint,
  guide,
  mix,
  Run,
  section,
  type Gap,
  type Point,
  type Cue,
} from './game.ts'
import { ledge, monster, sky } from './scenery.ts'

export function camera(w: number, h: number, run: Run) {
  const scale = Math.min(w / 565, h / 535, Math.max(w / 985, h / 940))
  const left = run.x - (w * 0.205) / scale
  const zero = h * 0.55
  return { scale, left, zero, right: left + w / scale }
}

export type Effect = Point & { type: Cue; age: number; combo: number }

function sparks(c: Pen, e: Effect) {
  const u = e.age / 0.65
  at(c, e.x, e.y)
  c.globalAlpha = clamp((1 - u) * 2, 0, 1)
  if (e.type === 'perfect') {
    label(c, e.combo > 1 ? 'Perfect ×' + e.combo : 'Perfect!', -42, -45 - u * 53, 32, red, -0.14)
  } else if (e.type === 'star') {
    for (let i = 0; i < 8; i++) {
      c.rotate(Math.PI / 4)
      dot(c, 0, 14 + 43 * Math.sqrt(u), 3.8 * (1 - u), i % 2 ? '#e8a32c' : gold)
    }
  } else if (e.type === 'bridge' || e.type === 'land') {
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI) / 4
      const r = 8 + 19 * u
      const l = r + 12 * (1 - u)
      line(
        c,
        `M${Math.cos(a) * r} ${-Math.sin(a) * r} L${Math.cos(a) * l} ${-Math.sin(a) * l}`,
        2.4,
      )
    }
  } else if (e.type === 'plane') {
    for (let i = 0; i < 10; i++) {
      c.rotate(Math.PI / 5)
      line(c, `M0 ${12 + u * 68} v12`, 3, red)
    }
  } else {
    for (let i = 0; i < 12; i++) {
      c.rotate(0.52)
      line(c, `M0 ${12 + u * 78} v${20 * (1 - u)}`, 3.7, i % 3 ? ink : red)
    }
    c.rotate(u * 8)
    line(
      c,
      'M-20 -8C15 -56 49 -16 5 19S-38 -13 8 -21 26 25 -8 27 -22 -12 14 -16 21 9 -7 13 -23 -25 8 -36',
      5,
    )
  }
  c.restore()
}

function pencil(c: Pen, x: number, y: number, s: number) {
  at(c, x, y, s, 0.05)
  line(c, 'M0 0 11 -28 63 -80Q68 -85 79 -70L25 -15Z', 2.7, ink, gold)
  line(c, 'M0 0 11 -28 18 -26 19 -21 25 -15Z', 2.3, ink, '#f6dab2')
  line(c, 'M0 0 5 -12 11 -6Z', 2, ink, ink)
  line(c, 'M54 -71 64 -81Q71 -85 79 -71L69 -60Z', 2, ink, '#f0766b')
  line(c, 'M49 -66 55 -72 70 -60 64 -54Z', 2, ink, '#b3b2ac')
  line(c, 'M18 -27 53 -62M24 -20 59 -57', 1.6)
  c.restore()
}

function bridge(c: Pen, g: Gap, ready: boolean, t: number, active: boolean) {
  const p = endpoint(g)
  if (g.flight) {
    if (!active) {
      at(c, g.a.x, g.a.y - 41 + Math.sin(t * 3) * 4)
      line(c, 'M-36 1 -53 1M-43 -7 -64 -7M-36 9 -51 9', 2)
      plane(c, 0, 0, 63, -0.12)
      c.restore()
    }
    return
  }
  if (!connected(g)) {
    const opacity = 0.58 + 0.14 * Math.sin(t * 4)
    if (g.id === 0 && p === g.a) {
      c.save()
      c.setLineDash([7, 9])
      const path = new Path2D()
      for (let i = 0; i <= 40; i++) path.lineTo(mix(g.a.x, g.b.x, i / 40), guide(g, i / 40))
      line(c, path, 2.4, '#34343bab')
      c.restore()
    }
    c.save()
    c.globalAlpha = opacity
    dot(c, p.x, p.y, 10, red)
    dot(c, p.x, p.y, 4, ivory)
    dot(c, g.b.x, g.b.y, 9, ink)
    dot(c, g.b.x, g.b.y, 5, ivory)
    c.restore()
  }
  if (g.trail.length > 1) {
    const path = new Path2D()
    for (const pt of g.trail) path.lineTo(pt.x, pt.y)
    line(c, path, 5.2, ink)
    at(c, 0, 3)
    line(c, path, 1.1, '#282932a6')
    c.restore()
  }
  if (ready && p === g.a) {
    const u = clamp(((t % 2.45) - 0.32) * 0.66, 0, 1)
    pencil(c, mix(g.a.x, g.b.x, u), guide(g, u), 0.67)
  }
}

export function render(
  c: Pen,
  w: number,
  h: number,
  game: Run,
  t: number,
  ready: boolean,
  effects: Effect[],
  keyboard: boolean,
) {
  const { scale, left, right, zero } = camera(w, h, game)
  const portrait = w / h < 0.92
  c.save()
  c.globalAlpha = game.flying && !portrait ? 0.34 : 1
  sky(c, w, h, game.x, game.chapter % 4, t)
  c.restore()
  at(c, -left * scale, zero, scale)
  let start = game.gaps[0].a.x - 720
  for (const g of game.gaps) {
    if (start > right + 80) break
    if (g.a.x >= left - 60) ledge(c, start, g.a.x, g.a.y, g.id, section(g))
    start = g.b.x
    if (g.b.x < left - 80 || g.a.x > right + 100) continue
    for (const s of g.stars) {
      if (!s.taken)
        star(c, s.x, s.y + Math.sin(t * 3 + s.x / 41) * 2, 15.5, Math.sin(t * 2 + s.x) * 0.15)
    }
    for (const b of g.blots) monster(c, b, game.time)
    bridge(c, g, ready && !g.id, t, game.flying && game.current === g)
  }
  if (!game.lost) {
    if (game.flying) {
      at(c, game.x, game.y - 25, 1, game.tilt)
      line(c, 'M-21 2Q-46 -9 -65 5L-57 5 -60 11Q-44 3 -24 9Z', 1.6, ink, red)
      plane(c, 0, 0, 63)
      c.restore()
    } else {
      if (!ready)
        line(c, `M${game.x - 33} ${game.y - 15}h-15M${game.x - 27} ${game.y - 7}h-12`, 1.8)
      runner(
        c,
        game.x,
        game.y,
        portrait ? 62 : 54,
        ready ? 1.34 : Math.round(game.phase * 1.3) / 1.3,
        game.tilt,
        !game.grounded,
        t * 8,
      )
    }
  }
  for (const e of effects) sparks(c, e)
  c.restore()
  const size = clamp(Math.min(w * 0.077, h * 0.055), 20, 49)
  const msgY = portrait ? h * 0.685 : h * 0.803
  if (ready) {
    label(c, keyboard ? 'Hold Space to draw' : 'Draw a bridge', w * 0.51, msgY, size, ink, -0.06)
    at(c, w * 0.51, msgY + size * 0.63, size / 36, -0.06)
    line(c, 'M-78 4Q-7 -5 79 0M47 -6 80 0 57 7', 2.5, red)
    c.restore()
  } else if (game.flying) {
    label(
      c,
      'Hold to climb · Release to dive',
      w * 0.51,
      portrait ? h * 0.75 : h * 0.932,
      size * 0.78,
      ink,
      -0.035,
    )
  } else if (game.current.id === 1 && !connected(game.current)) {
    label(c, 'Dodge the ink!', w * 0.51, msgY, size * 0.85, red, -0.055)
  } else if (game.lead < 45) {
    label(c, 'Refilling…', w * 0.51, msgY, size * 0.77, red, -0.04)
  }
}

export function recap(c: Pen, game: Run) {
  const { clientWidth: w, clientHeight: h } = c.canvas
  const ratio = Math.min(3, devicePixelRatio)
  c.canvas.width = Math.ceil(w * ratio)
  c.canvas.height = Math.ceil(h * ratio)
  c.scale(ratio, ratio)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  const s = clamp(Math.min(h / 95, w / 490), 0.6, 1.6)
  const left = 38 * s
  const width = w - left - 20 * s
  const route = game.route
  const low = Math.min(-102, ...route.map((p) => p.y))
  const high = Math.max(110, ...route.map((p) => p.y))
  const x = (p: Point) => left + (p.x * width) / game.x
  const y = (p: Point) => h * 0.34 + ((p.y - low) / (high - low)) * h * 0.51
  const baseline = y(route[0])
  runner(c, left - 11 * s, baseline, 37 * s, 1.32, -0.06)
  line(c, `M${4 * s} ${baseline}H${left}`, 2.6 * s)
  let lastHatch = -1,
    lastPlane = -500
  const air = new Path2D(),
    paper = new Path2D(),
    road = new Path2D()
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1],
      p = route[i]
    const flying = p.kind === 'flight'
    const path = p.kind === 'paper' ? paper : p.kind === 'line' ? road : air
    if (i === 1 || a.kind !== p.kind) path.moveTo(x(a), y(a))
    path.lineTo(x(p), y(p))
    if (p.kind === 'paper' && x(p) - lastHatch >= 5 * s) {
      lastHatch = x(p)
      line(c, `M${x(p)} ${y(p)}l${-5 * s} ${s * (5 + Math.sin(i) * 2)}`, 1.2 * s, '#373538a8')
    }
    if (flying && x(p) - lastPlane > 91 * s && p.y < -58) {
      lastPlane = x(p)
      plane(c, x(p), y(p) - 13 * s, 24 * s, -0.26)
    }
  }
  line(c, paper, 3 * s)
  line(c, road, 2.4 * s)
  c.setLineDash([3 * s, 5 * s])
  line(c, air, 2 * s)
  c.setLineDash([])
  const end = route.at(-1)!
  at(c, x(end), y(end), s)
  line(c, 'M-8 -7 8 6M-9 7 7 -9', 4, red)
  c.restore()
}
