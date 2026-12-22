import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'

const server = await createServer({ server: { port: 5197, host: '127.0.0.1' }, logLevel: 'error' })
await server.listen()
let browser
const out = '.playtest'
await mkdir(out, { recursive: true })
try {
  browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage({ viewport: { width: 1100, height: 720 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  // Only the test page can arrange encounter fixtures. The shipped API has no shortcuts.
  await page.route('**/src/main.js*', async (route) => {
    const response = await route.fetch()
    await route.fulfill({ response, body: (await response.text()) + '\nwindow.fixture={g,poll,render};' })
  })
  await page.addInitScript(() => {
    window.controller = { buttons: Array.from({ length: 16 }, () => ({ pressed: false })), axes: [0, 0] }
    navigator.getGamepads = () => [controller]
  })
  const state = () => page.evaluate(() => __game.state())
  const snap = async (name) => {
    await page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
    )
    await page.screenshot({ path: out + '/' + name + '.jpg', quality: 90 })
  }
  const setup = (fn) => page.evaluate(fn)
  const fixtures = async (kind) =>
    page.evaluate((kind) => {
      const { g } = fixture
      const o = g.world.items.find((o) => o.kind === kind && !o.used)
      if (!o) throw Error('Missing ' + kind)
      Object.assign(g.hero, { x: o.x, z: o.z + (kind === 'stairs' ? 0 : 1), face: Math.PI })
      if (g.target !== o) throw Error('Incorrect target: ' + g.label(g.target))
    }, kind)
  const keyboard = {
    start: 'Enter',
    confirm: 'Enter',
    next: 'ArrowDown',
    prev: 'ArrowUp',
    attack: 'Space',
    torch: 'f',
    potion: 'q',
    dodge: 'Shift',
    interact: 'e',
    pause: 'Escape',
    back: 'Escape',
  }
  const gamepad = {
    start: 0,
    confirm: 0,
    next: 13,
    prev: 12,
    attack: 2,
    torch: 3,
    potion: 5,
    dodge: 1,
    interact: 0,
    pause: 9,
    back: 1,
  }
  for (const pad of [false, true]) {
    await page.goto(server.resolvedUrls.local[0])
    await page.waitForFunction(() => window.fixture !== undefined)
    const press = async (name) => {
      if (!pad) return page.keyboard.press(keyboard[name])
      await page.evaluate((i) => {
        controller.buttons[i].pressed = true
        fixture.poll()
        controller.buttons[i].pressed = false
        fixture.poll()
      }, gamepad[name])
    }
    assert.equal((await state()).mode, 'title')
    if (!pad) {
      await snap('title')
      await page.setViewportSize({ width: 412, height: 820 })
      await snap('portrait')
      await page.setViewportSize({ width: 1366, height: 768 })
      const fps = await page.evaluate(async () => {
        const frame = () => new Promise((r) => requestAnimationFrame(r))
        await frame()
        const start = await frame()
        for (let n = 0; n < 59; n++) await frame()
        return Math.round(60000 / ((await frame()) - start))
      })
      console.log('Headless Chrome title scene at 1366 × 768: ' + fps + ' fps')
    }
    await press('start')
    assert.equal((await state()).mode, 'playing')
    assert.equal(await setup(() => fixture.g.swing), null)
    if (!pad) {
      await snap('game')
      const fps = await setup(async () => {
        const frame = () => new Promise((r) => requestAnimationFrame(r))
        const start = await frame()
        for (let n = 0; n < 59; n++) await frame()
        return Math.round(60000 / ((await frame()) - start))
      })
      console.log('Headless Chrome opening combat at 1366 × 768: ' + fps + ' fps')
    }
    await setup(() => {
      fixture.g.enemies = []
      fixture.g.hero.hp = 3
    })
    await press('potion')
    assert.equal((await state()).hero.health, 8)
    if (pad)
      await setup(() => {
        controller.axes = [1, 0]
      })
    else await page.keyboard.down('d')
    await page.waitForFunction(() => __game.state().hero.x > 0.3)
    if (pad)
      await setup(() => {
        controller.axes = [0, 0]
      })
    else await page.keyboard.up('d')
    await press('attack')
    assert.ok(await setup(() => fixture.g.swing))
    await press('dodge')
    assert.ok(await setup(() => fixture.g.hero.roll > 0))
    await press('pause')
    assert.equal((await state()).mode, 'paused')
    await press('next')
    await press('confirm')
    assert.equal(await setup(() => fixture.g.page), 'Journal')
    await press('back')
    await press('back')
    assert.equal((await state()).mode, 'playing')
    for (let floor = 1; floor <= 6; floor++) {
      assert.equal((await state()).depth, floor)
      await setup(() => {
        const { g } = fixture
        g.enemies = g.enemies.filter((o) => o.boss)
        g.hero.hp = g.hero.max
      })
      const use = async (kind) => {
        await fixtures(kind)
        await press('interact')
      }
      await use('chest')
      if (floor !== 3) await use('key')
      if (floor === 3) {
        await setup(() => {
          const { g } = fixture
          g.hit(g.boss, 100, 0)
        })
        await use('cellkey')
      }
      if (floor <= 4) await use('clue')
      if (floor === 2) {
        await press('pause')
        await press('next')
        await press('confirm')
        await press('confirm')
        assert.ok(await setup(() => fixture.g.aligned))
        await press('back')
        await press('back')
      }
      if (floor === 5) {
        for (let j = 0; j < 3; j++) {
          await use('tag')
          for (let n = 0; n < j; n++) await press('next')
          await press('confirm')
        }
        assert.equal((await state()).witnesses, 4)
      }
      if (floor < 6) {
        await use('door')
        await use('stairs')
        assert.equal((await state()).mode, 'shrine')
        if (floor === 2) {
          await press('prev')
          await press('prev')
          await press('confirm')
          assert.equal((await state()).upgrades.sword, 1)
          await press('next')
          await press('next')
        }
        await press('confirm')
      } else {
        for (let i = 0; i < 3; i++) {
          await fixtures('device')
          await page.waitForFunction(() => !fixture.g.swing)
          if (!pad && i === 0) await snap('scar')
          await press('attack')
          await page.waitForFunction((n) => fixture.g.devices.length === n, 2 - i, { timeout: 4000 })
        }
        await setup(() => {
          const { g } = fixture
          g.hit(g.boss, 100, 0)
        })
        await use('memory')
        assert.equal((await state()).mode, 'decision')
        await press('next')
        await press('confirm')
        assert.equal((await state()).mode, 'return')
        await use('clerk')
        if (!pad) await snap('shelter')
        await use('shelter')
        assert.equal((await state()).mode, 'complete')
        await press('next')
        await press('confirm')
        await press('confirm')
        assert.equal((await state()).depth, 7)
      }
    }
    console.log((pad ? 'Simulated gamepad' : 'Keyboard') + ' interaction checks passed.')
  }
  assert.deepEqual(errors, [])
  console.log('No browser errors.')
} finally {
  await browser?.close()
  await server.close()
}
