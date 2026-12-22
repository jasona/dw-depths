import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { around, dist, field, key, yaw } from '../src/world.js'

// Walk each segment through the movement integrator to catch routes that fit
// a point on the grid but fail for a hero with a nonzero collision radius.
function walk(g, kind) {
  const target = g.world.items.find((o) => o.kind === kind)
  const h = g.hero
  const costs = field(g.world, target)
  const inputFor = (dx, dz) => ({
    x: dx * Math.cos(yaw) - dz * Math.sin(yaw),
    z: dx * Math.sin(yaw) + dz * Math.cos(yaw),
  })
  for (let i = 0; i < 120; i++) {
    if (g.target === target) {
      g.act('interact')
      return
    }
    const x = Math.round(h.x),
      z = Math.round(h.z)
    const best = around.find(([dx, dz]) => costs.get(key(x + dx, z + dz)) < costs.get(key(x, z)))
    assert.ok(best, 'No route to ' + kind)
    const [dx, dz] = best
    const next = { x: x + dx, z: z + dz }
    for (let n = 0; n < 19 && dist(h, next) > 0.05; n++) {
      if (g.target === target) break
      g.tick(
        1 / 60,
        inputFor(
          next.x - h.x > 0.05 ? 1 : next.x - h.x < -0.05 ? -1 : 0,
          next.z - h.z > 0.05 ? 1 : next.z - h.z < -0.05 ? -1 : 0,
        ),
      )
    }
  }
  assert.fail('Failed to reach ' + kind)
}
test('the hero can walk from spawn to the key, seal mould, lock and stairs', () => {
  for (let i = 0; i < 12; i++) {
    const g = new Game(() => {}, 1241 + i * 7919)
    g.act('start')
    // Isolate traversal from combat. Keep all props, gates and collision.
    g.enemies = []
    g.world.traps = []
    for (const step of ['key', 'clue', 'door', 'stairs']) walk(g, step)
    assert.equal(g.mode, 'shrine')
    g.act('confirm')
    assert.equal(g.depth, 2)
  }
})
test('a pillar obstructs both sword and sentry attacks', () => {
  const g = new Game()
  g.act('start')
  g.enemies = []
  Object.assign(g.hero, { x: -3, z: -2.13, face: Math.PI })
  const enemy = g.spawn('sentry', -3, -3.87)
  g.strike({ stage: 2, angle: Math.PI })
  assert.equal(enemy.hp, enemy.max)
  enemy.wind = 0.01
  enemy.range = 2
  enemy.face = 0
  g.tick(1 / 60)
  assert.equal(g.hero.hp, 10)
})
