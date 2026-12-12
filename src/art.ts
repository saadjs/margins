export type Pen = CanvasRenderingContext2D
export const ink = '#26262c',
  red = '#e94839',
  gold = '#ffd249',
  ivory = '#fffcf1'
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max))
export function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export function at(c: Pen, x: number, y: number, s = 1, angle = 0) {
  c.save()
  c.translate(x, y)
  if (angle) c.rotate(angle)
  c.scale(s, s)
}

export function line(c: Pen, d: string | Path2D, w = 3, color = ink, fill = '') {
  const p = typeof d === 'string' ? new Path2D(d) : d
  if (fill) {
    c.fillStyle = fill
    c.fill(p)
  }
  if (w > 0) {
    c.strokeStyle = color
    c.lineWidth = w
    c.stroke(p)
  }
}

export function dot(c: Pen, x: number, y: number, r: number, color = ink) {
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  c.fillStyle = color
  c.fill()
}

export function label(
  c: Pen,
  msg: string,
  x: number,
  y: number,
  size: number,
  color = ink,
  angle = 0,
) {
  at(c, x, y, 1, angle)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = '700 ' + size + 'px Caveat, cursive'
  c.fillStyle = color
  c.fillText(msg, 0, 0)
  c.restore()
}

export function paper(c: Pen, w: number, h: number) {
  const rng = random(99)
  const bg = c.createLinearGradient(0, 0, w, h)
  bg.addColorStop(0, '#fcf7ea')
  bg.addColorStop(0.52, '#fffbee')
  bg.addColorStop(1, '#fdf6e6')
  c.fillStyle = bg
  c.fillRect(0, 0, w, h)
  const interval = clamp(Math.min(w * 0.077, h * 0.051), 24, 60)
  const margin = w * (w / h < 0.8 ? 0.081 : 0.063)
  for (let y = h / 2 - Math.ceil(h / 2 / interval) * interval; y < h; y += interval) {
    line(c, `M0 ${y} q${w / 2} ${rng() - 0.5} ${w} 0`, 1.15, '#8bb5cb74')
  }
  line(c, `M${margin} 0 l.4 ${h}`, 1.55, '#e875709c')
  const shade = c.createLinearGradient(0, 0, margin, 0)
  shade.addColorStop(0, '#79664847')
  shade.addColorStop(0.12, '#7868471c')
  shade.addColorStop(0.7, '#99855f00')
  c.fillStyle = shade
  c.fillRect(0, 0, margin, h)
  const r = clamp(margin * 0.167, 6, 19)
  for (const y of [h * 0.146, h * 0.498, h * 0.856]) {
    const x = margin * 0.43
    dot(c, x, y + 1, r + 1, '#fffffa')
    const hole = c.createLinearGradient(x, y - r, x, y + r)
    hole.addColorStop(0, '#554f44')
    hole.addColorStop(0.24, '#89806f')
    hole.addColorStop(0.56, '#b1a895')
    hole.addColorStop(1, '#bcb29e')
    c.beginPath()
    c.arc(x, y, r, 0, 2 * Math.PI)
    c.fillStyle = hole
    c.fill()
  }
  // Short paper fibers break up the otherwise uniform printed rules.
  const fiber = new Path2D()
  for (let i = 0; i < (w * h) / 165; i++) {
    const x = rng() * w,
      y = rng() * h
    fiber.moveTo(x, y)
    fiber.lineTo(x + rng() * 4 - 2, y + rng() * 3 - 1.5)
  }
  line(c, fiber, 0.65, '#935e2914')
}

export function grain() {
  const tile = document.createElement('canvas')
  tile.width = tile.height = 256
  const ctx = tile.getContext('2d')!
  const pixels = ctx.createImageData(256, 256)
  const rng = random(883)
  for (let i = 0; i < pixels.data.length; i += 4) {
    const v = 80 + 175 * rng()
    pixels.data.set([v, v, v, 255], i)
  }
  ctx.putImageData(pixels, 0, 0)
  return 'url(' + tile.toDataURL() + ')'
}

export function title(c: Pen, x: number, y: number, width: number) {
  at(c, x, y, width / 657, -0.075)
  c.translate(-328, -105)
  // Stacked pen passes and dry edges on the brush lettering.
  const strokes = [
    'M10 148Q18 103 34 17Q42 6 47 31L69 109Q84 71 126 16Q133 10 130 31Q118 97 119 144',
    'M222 74C196 41 149 93 154 131C160 167 204 130 225 71Q207 150 232 143',
    'M269 67Q266 104 257 142Q274 59 322 65',
    'M400 74C368 41 318 98 331 132C343 160 391 108 403 71C394 112 393 201 342 210C305 216 315 175 388 151L414 142',
    'M449 68Q426 151 448 141',
    'M487 70L475 143C492 100 521 54 543 67C559 78 521 153 557 140',
    'M639 66C626 46 550 88 600 103C675 124 582 168 573 139',
  ]
  const rng = random(222)
  for (const d of strokes) {
    const p = new Path2D(d)
    line(c, p, 22, ink)
    for (let i = 0; i < 7; i++) {
      at(c, (rng() - 0.5) * 6, (rng() - 0.5) * 5)
      line(c, p, 18 + rng() * 5, '#222329a8')
      c.restore()
    }
  }
  line(
    c,
    'M9 153Q16 94 32 18L38 8 45 32 68 110 74 102 Q64 147 54 95L38 46Q19 160 9 153 M108 135 119 26 135 13 121 144 M259 71 276 67 252 148 M484 75 497 71 470 149',
    4,
    ink,
    ink,
  )
  line(c, 'M442 28C438 14 458 5 467 16 479 31 451 48 442 28', 3, ink, ink)
  line(
    c,
    'M-4 141 9 81M16 53 25 15 M51 12 60 45 M141 28 131 102 M169 153Q191 149 202 130 M255 65 251 95M340 77Q369 43 394 55M310 192Q314 177 339 164M436 97 430 131 M439 19 446 11M483 57 476 87M556 69 551 100M614 51 638 52',
    1.7,
    '#212329a6',
  )
  line(c, 'M24 189Q121 166 288 172 M421 173Q520 172 633 195', 6, red)
  line(
    c,
    'M8 190Q154 155 307 169L262 173Q118 172 8 190M412 171Q569 169 653 199L591 190Q498 176 412 174',
    2,
    red,
    red,
  )
  line(c, 'M59 193Q151 176 243 179M445 181Q513 180 573 193', 2.8, red)
  line(
    c,
    'M-21 76 -48 63M-17 52 -32 31M-25 101 -44 105M667 91 698 76M663 67 678 44M668 115 687 117',
    5,
  )
  c.restore()
}

export function star(c: Pen, x: number, y: number, r: number, angle = 0, shine = false) {
  at(c, x, y, r / 30, angle)
  line(
    c,
    'M-1 -30Q1 -33 3 -28L11 -11 29 -9Q33 -8 29 -4L16 9 20 26Q20 31 16 29L0 20 -17 29Q-22 31 -21 24L-18 7 -31 -6Q-34 -10 -28 -10L-10 -12Z',
    3.6,
    ink,
    gold,
  )
  line(c, 'M-24 -5 -9 -7 -1 -24', 3, '#fff09a')
  line(c, 'M-16 23 -7 13M-4 16 18 -3M5 18 13 10M10 21 15 15M14 24 16 20', 2.3, '#efaa238c')
  if (shine) line(c, 'M-30 -27 -38 -37M-17 -36 -20 -45M28 22 37 27', 3)
  c.restore()
}

export function plane(c: Pen, x: number, y: number, size: number, angle = 0) {
  at(c, x, y, size / 130, angle)
  line(c, 'M-65 -14 65 -38 5 46 -18 12 -46 30 -36 1Z', 3.5, ink, '#fffdf6')
  line(c, 'M-46 30 -36 0 65 -38 -24 6 -18 12Z', 2.8, ink, '#c4c8cd')
  line(c, 'M-46 30 -24 6 -18 12Z', 2.4, ink, ink)
  line(
    c,
    'M-30 5 -7 -7 M-32 1 9 -13M-19 5 21 -13M-39 -5 -22 -9M-29 10 -32 14M-23 5 6 44 M9 34 21 20',
    1.4,
    '#555969',
  )
  line(c, 'M-60 -16 9 -29M34 9 64 -35', 1.25)
  c.restore()
}

export function cloud(c: Pen, x: number, y: number, size: number) {
  at(c, x, y, size / 130)
  line(
    c,
    'M-60 19Q-72 -4 -48 -7Q-37 -27 -22 -16C-12 -54 37 -48 40 -11Q64 -17 65 14 Q64 20 56 19L-60 19',
    2.9,
    ink,
    '#fffdf56e',
  )
  line(
    c,
    'M-51 28 34 27M41 28 51 28M-21 36 12 35M-54 13 -44 4 M-45 15 -32 1 M-36 14 -26 5M-26 13 -21 8 M31 -18Q29 -33 12 -34',
    2,
  )
  c.restore()
}

export function sun(c: Pen, x: number, y: number, size: number, t: number) {
  at(c, x, y, size / 120, -0.15)
  line(c, 'M-37 4C-42 -50 35 -51 37 -4 C41 45 -35 48 -37 4', 3.3, ink, '#ffda56')
  line(c, 'M-28 12 -18 1M-24 18 -13 7 M-18 24 -10 15M15 21 25 10M20 25 30 15', 3, '#efac38')
  line(c, 'M-32 -11Q-27 -27 -9 -30', 3, '#fff4ba')
  line(c, 'M-9 7Q0 19 11 6M-12 -8 -12 -3M10 -9 10 -4', 3.8)
  for (let i = 0; i < 12; i++) {
    at(c, 0, 0, 1, (i * Math.PI) / 6 + 0.04 * Math.sin(i * 10 + t))
    line(c, 'M0 -46L1 ' + (-59 - Math.sin(i * 4 + t) * 4), 3.5)
    c.restore()
  }
  c.restore()
}

// The pose is constructed from two jointed strides. The feet share a ground
// reference so the same sprite can bank with a ramp or hang in midair.
export function runner(
  c: Pen,
  x: number,
  y: number,
  height: number,
  phase: number,
  tilt = 0,
  air = false,
  t = phase,
) {
  at(c, x, y, height / 100, tilt)
  const stride = Math.sin(phase),
    bob = air ? -3 : -3 * Math.abs(stride)
  const hip = bob - 31
  const limb = (
    x: number,
    y: number,
    kx: number,
    ky: number,
    ex: number,
    ey: number,
    w: number,
  ) => {
    line(
      c,
      `M${x} ${y} Q${kx * 0.65 + x * 0.35} ${ky * 0.65 + y * 0.35} ${kx} ${ky} L${ex} ${ey}`,
      w,
    )
  }
  for (const side of [-1, 1]) {
    const swing = air ? side : side * stride
    const lift = air ? 1 : Math.max(0, Math.cos(phase) * side)
    const legX = -4 + 25 * swing - 12 * lift
    const legY = -3 - 10 * Math.abs(swing) - 12 * lift + Math.max(swing, 0) * 5
    limb(-4, hip, 3 + 14 * swing + 6 * lift, hip + 16 - 5 * Math.max(0, swing), legX, legY, 6.1)
    line(c, `M${legX - 1} ${legY}l${7 - 4 * lift} ${4 + 3 * lift - 6 * Math.max(swing, 0)}`, 6)
    limb(
      1,
      bob - 51,
      4 - 22 * swing,
      bob - 40 - 10 * Math.abs(swing),
      6 - 30 * swing,
      bob - 44 + 13 * swing - (air ? 10 : 0),
      5.8,
    )
  }
  line(c, `M-4 ${hip + 1}L5 ${bob - 60}`, 8)
  c.translate(6, bob - 59)
  const flap = 4 * Math.sin(t * 1.45)
  line(
    c,
    `M-5 2Q-30 ${-21 + flap} -54 ${-6 + flap} L-45 ${-5 + flap} -49 ${3 + flap} Q-26 ${-9 + flap} -5 9Z`,
    2.7,
    ink,
    red,
  )
  line(
    c,
    `M-6 3Q-31 0 -39 ${16 - flap} L-32 ${14 - flap} -30 ${19 - flap} Q-21 9 -5 9Z`,
    2.4,
    ink,
    '#dc372d',
  )
  line(c, 'M-17 -15C-15 -46 31 -44 30 -16 29 12 -18 14 -17 -15', 4.4, ink, ivory)
  line(c, 'M-13 -30 Q-3 -44 15 -36M-12 -12 -8 -17M-9 -7 -4 -12M-5 -5 -2 -9', 1.4, '#676461')
  line(c, 'M8 -19 8 -15M22 -19 22 -15', 3.9)
  line(c, air ? 'M10 -9Q15 -4 20 -10' : 'M10 -9Q15 -5 19 -10', 2.7)
  line(c, 'M-10 -1Q0 3 9 2L7 10Q-3 11 -12 7Z', 2.5, ink, red)
  c.restore()
}
