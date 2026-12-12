import './style.css'
import { grain, paper, sun, cloud } from './art.ts'
import { cover } from './cover.ts'
import { camera, render, recap, type Effect } from './render.ts'
import { connected, endpoint, guide, maxLead, Run, step, subjects, type Gap } from './game.ts'
import { Sound } from './sound.ts'

type Screen = 'cover' | 'help' | 'ready' | 'run' | 'paused' | 'end' | 'dying'
const get = (id: string) => document.getElementById(id)!
const canvas = (id: string) => (get(id) as HTMLCanvasElement).getContext('2d')!
const c = canvas('scene'),
  bg = canvas('paper')
const audio = new Sound()
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const keys = new Set<string>()
const effects: Effect[] = []
let screen: Screen = 'cover',
  beforePause: Screen = 'ready'
let w = 0,
  h = 0,
  best = 0,
  record = false
let game = new Run(1)
let time = 0,
  last = 0,
  accumulator = 0,
  deathTime = 0,
  lastCover = 0
let pointer: number | undefined, target: Gap | undefined
let px = 0,
  py = 0,
  keyboard = false,
  drawUntil = 0

function save(key: string, value: string) {
  try {
    localStorage.setItem('margins.' + key, value)
  } catch {
    /* Storage can be disabled. */
  }
}
function refreshBest() {
  try {
    // Another tab can finish a longer run while this one is playing.
    const saved = Number(localStorage.getItem('margins.best'))
    if (Number.isSafeInteger(saved)) best = Math.max(best, saved)
  } catch {
    /* Keep the session best when storage is unavailable. */
  }
}
refreshBest()
window.addEventListener('storage', (event) => {
  if (event.key === 'margins.best') {
    refreshBest()
    string('best', best + ' m')
  }
})
try {
  audio.muted = localStorage.getItem('margins.muted') === '1'
} catch {
  /* Use in-memory defaults. */
}

function resize() {
  if (pointer !== undefined) pause()
  w = get('game').clientWidth
  h = get('game').clientHeight
  const dpr = Math.min(3, devicePixelRatio, Math.sqrt(8e6 / (w * h)))
  for (const ctx of [c, bg]) {
    ctx.canvas.width = Math.round(w * dpr)
    ctx.canvas.height = Math.round(h * dpr)
    ctx.scale(dpr, dpr)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
  }
  paper(bg, w, h)
  paint()
}
function string(id: string, text: string) {
  const el = get(id)
  if (el.textContent !== text) el.textContent = text
}
function hud() {
  string('meters', game.meters + ' m')
  string('count', String(game.stars))
  string('subject', game.flying ? 'Flight' : subjects[game.chapter % subjects.length])
  get('lead').classList.toggle('low', game.lead < 120)
  get('lead').style.transform = 'scaleX(' + game.lead / maxLead + ')'
}

function updateSound() {
  get('sound').classList.toggle('muted', audio.muted)
  get('sound').setAttribute('aria-label', audio.muted ? 'Enable sound' : 'Mute sound')
}
function clearInput() {
  drawUntil = 0
  keys.clear()
  target = undefined
  pointer = undefined
  audio.pencil(false)
}
function playScreen() {
  return screen === 'run' || screen === 'ready'
}
function show(next: Screen) {
  clearInput()
  screen = next
  get('game').dataset.screen = screen
  const modal = screen === 'help' || screen === 'end' || screen === 'paused'
  get('sheet').hidden = !modal
  get('cover').hidden = screen !== 'cover'
  get('hud').hidden = !playScreen() && screen !== 'dying'
  get('pause').hidden = !playScreen()
  get('sound').hidden = modal || screen === 'dying'
  string('best', best + ' m')
  if (modal) {
    audio.release()
    get('instructions').hidden = screen !== 'help'
    get('result').hidden = screen !== 'end'
    get('restart').hidden = screen !== 'paused'
    string(
      'heading',
      screen === 'help'
        ? 'How to play'
        : screen === 'paused'
          ? 'Paused'
          : record
            ? 'New best!'
            : 'Page over!',
    )
    string('proceed', screen === 'help' ? 'Play' : screen === 'paused' ? 'Resume' : 'Try again')
    if (screen === 'end') {
      string('distance', game.meters + ' m')
      string(
        'summary',
        game.stars + ' ' + (game.stars === 1 ? 'star' : 'stars') + '  ·  Best ' + best + ' m',
      )
      string(
        'reason',
        game.lost === 'crash' ? 'Dodge the ink monsters!' : 'Draw all the way to the next edge.',
      )
    }
    get('heading').focus({ preventScroll: true })
  } else if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  paint()
}

function start() {
  audio.unlock()
  audio.cue('start')
  game = new Run(Math.floor(Math.random() * 4294967296))
  effects.length = 0
  accumulator = time = 0
  show('ready')
}
function go() {
  if (screen !== 'ready') return
  screen = 'run'
  get('game').dataset.screen = screen
}
function pause() {
  if (!playScreen()) return
  beforePause = screen
  show('paused')
}
function resume() {
  audio.unlock()
  last = performance.now()
  show(beforePause)
}
function proceed() {
  if (screen === 'paused') resume()
  else start()
}
get('play').onclick = start
get('help').onclick = () => show('help')
get('home').onclick = () => show('cover')
get('pause').onclick = pause
get('proceed').onclick = proceed
get('restart').onclick = start
get('sound').onclick = () => {
  audio.muted = !audio.muted
  if (audio.muted) audio.release()
  else if (screen === 'cover') audio.preview()
  else {
    audio.unlock()
    audio.cue('start')
  }
  save('muted', audio.muted ? '1' : '0')
  updateSound()
  if (playScreen()) get('sound').blur()
}

function stroke() {
  if (pointer === undefined || !target || game.flying || connected(target)) return
  const { left, zero, scale } = camera(w, h, game)
  const x = left + px / scale
  const y = (py - zero) / scale
  const n = target.trail.length
  game.draw(target, x, y)
  if (target.trail.length !== n) {
    drawUntil = time + 0.06
    if (connected(target)) go()
  }
}
c.canvas.addEventListener('pointerdown', (e) => {
  if (!playScreen() || pointer !== undefined || e.button !== 0) return
  e.preventDefault()
  audio.unlock()
  keyboard = false
  pointer = e.pointerId
  c.canvas.setPointerCapture(e.pointerId)
  px = e.clientX
  py = e.clientY
  if (!game.flying) {
    const next = game.next
    if (!next || game.current.flight) return
    target = next
    stroke()
  }
})
c.canvas.addEventListener('pointermove', (e) => {
  if (pointer !== e.pointerId) return
  for (const move of e.getCoalescedEvents?.() ?? []) {
    px = move.clientX
    py = move.clientY
    stroke()
  }
  px = e.clientX
  py = e.clientY
  stroke()
})
function lift(e: PointerEvent) {
  if (e.pointerId !== pointer) return
  if (e.type === 'pointerup') {
    px = e.clientX
    py = e.clientY
    stroke()
  }
  if (target && endpoint(target).x - target.a.x > 12) go()
  else if (target && screen === 'ready') {
    target.trail.length = 1
    game.lead = maxLead
  }
  pointer = undefined
  target = undefined
  audio.pencil(false)
}
c.canvas.addEventListener('pointerup', lift)
c.canvas.addEventListener('lostpointercapture', lift)
c.canvas.addEventListener('pointercancel', (e) => {
  if (pointer === e.pointerId) pause()
})
c.canvas.addEventListener('contextmenu', (e) => e.preventDefault())

window.addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey) return
  const k = e.code
  if (k === 'Escape' || k === 'KeyP') {
    if (e.repeat) return
    if (screen === 'paused') resume()
    else if (screen === 'help') show('cover')
    else pause()
    return
  }
  if (k === 'KeyR' && screen !== 'cover' && screen !== 'help' && !e.repeat) {
    start()
    return
  }
  if (k === 'Space' && e.repeat && !keys.has('Space')) return
  if (e.target instanceof HTMLButtonElement && (k === 'Enter' || k === 'Space')) return
  if (k === 'Space' || k === 'ArrowUp' || k === 'ArrowDown' || k === 'Enter') {
    e.preventDefault()
    keyboard = true
    if (!playScreen()) {
      if (!e.repeat && (k === 'Space' || k === 'Enter') && screen !== 'dying') proceed()
      return
    }
    if (k === 'Space' && !e.repeat) {
      audio.unlock()
      go()
    }
    keys.add(k)
  }
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
function background() {
  if (playScreen()) pause()
  else audio.release()
}
window.addEventListener('blur', background)
window.addEventListener('pagehide', background)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) background()
  last = performance.now()
})
function keyStroke() {
  const g = game.next
  if (!g || !keys.has('Space') || game.flying || game.current.flight || g.a.x - game.x > 300) return
  const p = endpoint(g)
  const x = p.x + step * 400
  const dir = Number(keys.has('ArrowDown')) - Number(keys.has('ArrowUp'))
  const y = dir
    ? p.y + dir * step * 506
    : g.id === 0
      ? guide(g, (x - g.a.x) / (g.b.x - g.a.x))
      : p.y
  game.draw(g, x, y)
  drawUntil = time + 0.06
}
function update(dt: number) {
  if (screen === 'run') {
    accumulator += dt
    while (accumulator >= step && !game.lost) {
      keyStroke()
      stroke()
      const wasFlying = game.flying
      game.tick(keys.has('Space') || pointer !== undefined)
      // A climb ends at touchdown. Require a fresh press to draw the next bridge.
      if (wasFlying && !game.flying) keys.delete('Space')
      accumulator -= step
    }
  }
  if (screen === 'ready' || screen === 'run') {
    for (const { type, pos } of game.events) {
      audio.cue(type)
      effects.push({ ...pos, type, age: 0, combo: game.streak })
    }
    game.events.length = 0
    if (game.lost) {
      deathTime = time
      refreshBest()
      record = game.meters > best
      if (record) {
        best = game.meters
        save('best', String(best))
      }
      show('dying')
    }
    audio.pencil(time < drawUntil)
  }
  for (let i = effects.length - 1; i >= 0; i--) {
    effects[i].age += dt
    if (effects[i].age >= 0.65) effects.splice(i, 1)
  }
  if (screen === 'dying' && time - deathTime > 0.56) show('end')
}
function paint() {
  c.clearRect(0, 0, w, h)
  const t = reduced.matches ? 0 : time
  if (screen === 'cover') cover(c, w, h, t)
  else if (playScreen() || screen === 'dying') {
    hud()
    render(c, w, h, game, t, screen === 'ready', effects, keyboard)
  } else {
    if (screen === 'end') recap(canvas('recap'), game)
    if (w / h > 1.32 && h > 510) {
      const s = Math.min(w / 1330, h / 770)
      sun(c, w * 0.164, h * 0.235, s * 96, 0)
      cloud(c, w * 0.87, h * 0.26, s * 125)
    } else if (w / h < 0.63 && h > 680 && screen !== 'help') {
      sun(c, w * 0.22, h * 0.146, w * 0.13, 0)
      cloud(c, w * 0.81, h * 0.173, w * 0.16)
    }
  }
}
function loop(now: number) {
  const dt = Math.min(0.065, Math.max(0, (now - last) / 1000))
  last = now
  if (!document.hidden && (screen === 'cover' || playScreen() || screen === 'dying')) {
    time += dt
    if (screen === 'cover') {
      if (!reduced.matches && now - lastCover >= 1000 / 26) {
        paint()
        lastCover = now
      }
    } else {
      update(dt)
      paint()
    }
  }
  requestAnimationFrame(loop)
}
resize()
window.addEventListener('resize', resize)
get('grain').style.backgroundImage = grain()
updateSound()
show('cover')
requestAnimationFrame(loop)
