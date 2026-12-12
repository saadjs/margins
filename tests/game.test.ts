import test from 'node:test'
import assert from 'node:assert/strict'
import { Run, connected, endpoint, guide, maxLead, mix, step, type Gap } from '../src/game.ts'

function bridge(run: Run, gap: Gap) {
  for (let i = 1; i <= 40; i++) {
    run.draw(gap, mix(gap.a.x, gap.b.x, i / 40), guide(gap, i / 40))
  }
}

test('a partial bridge can be picked up, drawn forward and snapped to the edge', () => {
  const game = new Run(0),
    g = game.current
  game.draw(g, 200, -40)
  const left = game.lead
  game.draw(g, 180, 20)
  assert.equal(game.lead, left)
  game.draw(g, g.b.x - 8, 21)
  assert.deepEqual(endpoint(g), g.b)
  assert.ok(connected(g))
  assert.ok(game.lead < left)
  assert.equal(game.events.filter((e) => e.type === 'bridge').length, 1)
})

test('pencil runs dry, refills over time, and never overdraws', () => {
  const game = new Run(1),
    g = game.current
  game.lead = 5
  game.draw(g, g.b.x, 0)
  assert.ok(!connected(g))
  assert.ok(endpoint(g).x < g.a.x + 6)
  assert.ok(game.lead >= 0 && game.lead < 0.01)
  for (let i = 0; i < 45; i++) game.tick(false)
  assert.ok(game.lead > 40)
})

test('a clean bridge collects three stars, replenishes lead, and missing the next gap ends the run', () => {
  const game = new Run(42)
  bridge(game, game.current)
  for (let i = 0; i < 1200 && !game.lost; i++) game.tick(false)
  assert.equal(game.lost, 'fall')
  assert.equal(game.stars, 3)
  assert.equal(game.lead, maxLead)
  const x = game.x
  game.tick(false)
  assert.equal(game.x, x)
})

test('a straight shortcut collides with the ink monster', () => {
  const game = new Run(390)
  for (const g of game.gaps.slice(0, 2)) {
    game.lead = maxLead
    game.draw(g, g.b.x, g.b.y)
  }
  for (let i = 0; i < 700 && !game.lost; i++) game.tick(false)
  assert.equal(game.lost, 'crash')
})

test('ramp direction controls launch velocity and low gravity extends a jump', () => {
  function jump(chapter: number, slope: number) {
    const r = new Run(2)
    r.current.chapter = chapter
    r.draw(r.current, 203, slope)
    while (r.x < 211) r.tick(false)
    assert.ok(!r.grounded)
    return r
  }
  const up = jump(0, -60),
    down = jump(0, 60),
    space = jump(3, -60)
  assert.ok(up.vy < 0 && down.vy > 0)
  assert.ok(space.y < up.y)
})

test('a continuous route works over repeated subjects, flights and maximum speed', () => {
  for (let seed = 0; seed < 36; seed++) {
    const game = new Run(89223 * seed)
    for (let i = 0; i < 195 / step && !game.lost; i++) {
      const g = game.current
      if (!g.flight && !connected(g) && g.a.x - game.x < 145) bridge(game, g)
      const u = (game.x - g.a.x) / (g.b.x - g.a.x)
      const aim = -20 - 86 * Math.sin((u + 0.07) * 3 * Math.PI)
      game.tick(game.hero.y + game.vy * 0.22 > aim)
      game.events.length = 0
    }
    assert.equal(
      game.lost,
      '',
      'seed ' + seed + ' gap ' + game.current.id + ' lost at ' + game.meters + 'm',
    )
    assert.equal(game.gaps.length, 7)
    assert.ok(game.stars > 250 && game.chapter >= 10)
    assert.ok(game.lead >= 0 && game.lead <= maxLead)
  }
})
