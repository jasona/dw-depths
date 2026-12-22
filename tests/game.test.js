import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game.js'
import { generate, validate, dist, field, key, records } from '../src/world.js'
const wait = (g, s, input) => {
  for (let i = 0; i < s * 60; i++) g.tick(1 / 60, input)
}
function newGame(depth = 1) {
  const g = new Game(() => {}, 1234)
  g.depth = depth
  g.level()
  return g
}
function stand(g, kind, index = 0) {
  const o = g.world.items.filter((o) => o.kind === kind)[index]
  assert.ok(o, kind)
  for (const [x, z, angle] of [
    [0, 1, Math.PI],
    [1, 0, -Math.PI / 2],
    [-1, 0, Math.PI / 2],
    [0, -1, 0],
    [0, 0, 0],
  ]) {
    if (!g.world.open(o.x + x, o.z + z)) continue
    Object.assign(g.hero, { x: o.x + x, z: o.z + z, face: angle })
    if (g.target === o) return o
  }
  assert.fail('No interaction spot at ' + kind)
}
function use(g, kind, index) {
  stand(g, kind, index)
  g.act('interact')
}
test('title, idle, pause and death never trigger player input or restart', () => {
  const g = new Game(),
    start = g.state()
  wait(g, 70, { x: 1, z: 1 })
  assert.deepEqual(g.state(), start)
  assert.equal(g.time, 0)
  g.act('start')
  assert.equal(g.mode, 'playing')
  assert.equal(g.swing, null)
  g.pause()
  const paused = g.state()
  wait(g, 65, { x: 1, z: 0 })
  assert.deepEqual(g.state(), paused)
  g.act('back')
  const enemies = g.enemies
  g.enemies = []
  wait(g, 67)
  assert.deepEqual(g.state().hero, start.hero)
  assert.equal(g.potions, 3)
  g.enemies = enemies
  wait(g, 70)
  assert.equal(g.mode, 'dead')
  assert.equal(g.potions, 3)
  wait(g, 64)
  assert.equal(g.mode, 'dead')
  g.act('confirm')
  assert.equal(g.mode, 'playing')
  assert.equal(g.hero.hp, 10)
})
test('generated routes reach all objectives before the locked gate and stairs after unlocking', () => {
  const shapes = new Set()
  for (let i = 1; i <= 240; i++) {
    const w = generate(1 + (i % 12), i * 3487)
    assert.ok(validate(w))
    shapes.add(w.rooms.map((o) => key(o.x, o.z)).join(';'))
    const door = w.items.find((o) => o.kind === 'door'),
      stairs = w.items.find((o) => o.kind === 'stairs')
    if (door) {
      const goal = key(stairs.x, stairs.z)
      assert.equal(field(w, { x: 0, z: 0 }).has(goal), false)
      w.solid.delete(key(door.x, door.z))
      assert.ok(field(w, { x: 0, z: 0 }).has(goal))
    }
  }
  assert.ok(shapes.size >= 4)
})
test('manual movement, dodge and knockback stop at objects, creatures and walls', () => {
  const g = newGame(),
    h = g.hero
  g.enemies = []
  g.move(h, 0, 18)
  assert.ok(h.z <= 5.2)
  h.x = -2
  h.z = 0
  h.face = 0
  g.act('dodge')
  wait(g, 0.39)
  assert.ok(h.z <= 1.2)
  g.hit(h, 1, 0, 18)
  wait(g, 0.4)
  assert.ok(h.z <= 1.2)
  h.x = 0
  h.z = 0
  const rat = g.spawn('rat', 0, 1)
  g.move(h, 0, 4)
  assert.ok(h.z < rat.z && dist(h, rat) >= h.r + rat.r - 0.001)
})
test('potion and combo require direct commands, small slimes cannot divide', () => {
  const g = newGame()
  g.enemies = []
  g.act('potion')
  assert.equal(g.potions, 3)
  g.hero.hp = 3
  g.act('potion')
  assert.equal(g.potions, 2)
  assert.equal(g.hero.hp, 8)
  g.hero.face = 0
  g.spawn('slime', 0, 1)
  g.act('attack')
  wait(g, 0.28)
  assert.equal(g.enemies.filter((e) => e.kind === 'small').length, 2)
  g.act('attack')
  wait(g, 0.38)
  assert.equal(g.hero.step, 1)
  g.act('attack')
  wait(g, 0.35)
  assert.equal(g.hero.step, 2)
  wait(g, 1)
  assert.equal(g.swing, null)
})
test('Gaoler drops a key, prisoners are rescued, charter comparison and ledger work', () => {
  const g = newGame(3)
  g.evidence = ['Seal mould', 'Mason’s chest']
  use(g, 'clue')
  assert.equal(g.rescued, 0)
  g.hit(g.boss, 100, 0)
  use(g, 'cellkey')
  use(g, 'clue')
  assert.equal(g.rescued, 1)
  g.pause()
  g.act('next')
  g.act('confirm')
  g.act('confirm')
  assert.ok(g.aligned)
  g.depth = 5
  g.level()
  use(g, 'tag')
  g.choose(1)
  assert.equal(g.rescued, 1)
  for (let i = 0; i < 3; i++) {
    use(g, 'tag', i)
    g.choose(i)
  }
  assert.equal(g.rescued, 4)
  assert.ok(g.done)
  assert.equal(g.slain, 1)
})
test('clues, keys, gates and stairs are separate steps, shrine spending is explicit', () => {
  const g = newGame()
  use(g, 'door')
  assert.ok(!g.world.items.find((o) => o.kind === 'door').used)
  use(g, 'clue')
  use(g, 'door')
  assert.ok(g.objective().includes('key'))
  use(g, 'key')
  use(g, 'door')
  stand(g, 'stairs')
  assert.equal(g.depth, 1)
  g.act('interact')
  assert.equal(g.mode, 'shrine')
  g.gold = 12
  g.choose(0)
  assert.equal(g.gold, 2)
  assert.equal(g.hero.max, 12)
  g.choose(1)
  assert.equal(g.upgrades[1], 0)
  g.choose(3)
  assert.equal(g.depth, 2)
  assert.equal(g.key, false)
})
test('bindings shield the Ritekeeper until revealed and cut, all choices allow a return and endless mode', () => {
  for (let i = 0; i < 3; i++) {
    const g = newGame(6)
    g.enemies = [g.boss]
    g.rescued = 4
    use(g, 'key')
    const boss = g.boss
    g.hit(boss, 200, 0)
    assert.equal(boss.hp, boss.max)
    for (let n = 0; n < 3; n++) {
      const o = stand(g, 'device', n)
      g.tick(1 / 60)
      assert.ok(o.revealed)
      g.act('attack')
      wait(g, 0.68)
      assert.ok(o.used)
    }
    g.hit(boss, 100, 0)
    use(g, 'memory')
    assert.equal(g.mode, 'decision')
    g.choose(i)
    assert.equal(g.decision, records[i][0])
    assert.equal(g.mode, 'return')
    use(g, 'clerk')
    use(g, 'shelter')
    wait(g, 70)
    assert.equal(g.mode, 'complete')
    if (i === 0) {
      g.choose(0)
      wait(g, 65)
      assert.equal(g.mode, 'complete')
      g.choose(1)
      assert.equal(g.mode, 'title')
      assert.equal(g.decision, null)
    } else {
      g.choose(1)
      g.choose(3)
      assert.equal(g.depth, 7)
      assert.ok(g.openShelter)
      assert.ok(g.world.items.some((o) => o.kind === 'relic'))
      assert.equal(g.devices.length, 0)
    }
  }
})
