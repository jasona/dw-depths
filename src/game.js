import { generate, chapters, records, people, tags, field, key, basis, dist, around } from './world.js'
const dir = (a, b) => Math.atan2(b.x - a.x, b.z - a.z)
const bosses = ['keeper', 'gaoler']
export const names = {
  rat: 'Wharf rat',
  slime: 'Slime',
  small: 'Slime',
  sentry: 'Sentry',
  keeper: 'The Ritekeeper',
  gaoler: 'The Gaoler',
}
function body(kind, x, z, hp, r = 0.31) {
  return {
    kind,
    x,
    z,
    hp,
    max: hp,
    r,
    face: 0.35,
    walk: 0,
    flash: 0,
    hurt: 0,
    kx: 0,
    kz: 0,
    cool: 0,
    wind: 0,
    roll: 0,
    attack: 0,
    step: 0,
    moving: false,
  }
}
export class Game {
  constructor(sound = () => {}, seed = Math.floor(Math.random() * 1e7)) {
    this.sound = sound
    this.reset(seed)
  }
  reset(seed = this.seed + 7919) {
    Object.assign(this, {
      seed,
      depth: 1,
      hero: body('hero', 0, 0, 10),
      gold: 0,
      potions: 3,
      slain: 0,
      upgrades: [0, 0, 0],
      evidence: [],
      rescued: 0,
      decision: null,
      ending: false,
      aligned: false,
      openShelter: false,
      time: 0,
    })
    this.level()
    this.mode = 'title'
  }
  level(home = false) {
    this.world = generate(this.depth, this.seed, home)
    this.enemies = []
    this.loot = []
    this.fx = []
    this.key = false
    this.done = false
    this.hitPause = 0
    this.lastTile = null
    this.home = home
    this.swing = null
    this.comboUntil = 0
    this.shake = 0
    this.chapter = chapters[this.depth - 1] || [
      'Lower passages',
      'Recover the relic and escape.',
      'Relic',
      'An old relic, recovered.',
    ]
    Object.assign(this.hero, body('hero', 0, home ? 2 : 0, this.hero.hp), { max: 10 + this.upgrades[0] * 2 })
    for (const o of this.world.spawns) this.spawn(o.kind, o.x, o.z)
    this.set(home ? 'return' : 'playing')
    this.notify(this.objective())
  }
  spawn(kind, x, z) {
    const boss = bosses.includes(kind)
    const hp =
      { rat: 2, sentry: 5, slime: 4, small: 1, gaoler: 22, keeper: 32 }[kind] +
      Math.min(24, Math.floor(this.depth / 7))
    const e = body(kind, x, z, hp, boss ? 0.45 : kind === 'small' ? 0.19 : 0.28)
    Object.assign(e, { boss, origin: { x, z }, phase: Math.random() * 6, cool: 0.4, turn: 0 })
    this.enemies.push(e)
    return e
  }
  get boss() {
    return this.enemies.find((e) => e.boss && e.hp > 0)
  }
  get devices() {
    return this.world.items.filter((o) => o.kind === 'device' && !o.used)
  }
  get active() {
    return this.mode === 'playing' || this.mode === 'return'
  }
  get target() {
    return this.world.items
      .filter(
        (o) => !o.used && dist(this.hero, o) < (o.kind === 'stairs' ? 1.48 : 1.6) && this.sight(this.hero, o),
      )
      .sort((a, b) => dist(this.hero, a) - dist(this.hero, b))[0]
  }
  label(o) {
    if (!o) return ''
    return {
      key: 'Take key',
      cellkey: 'Take cell key',
      armory: 'Open armoury',
      door: 'Unlock gate',
      stairs: 'Descend',
      chest: 'Open chest',
      clue: this.chapter[2],
      tag: 'Read tag ' + tags[o.index],
      device: o.revealed ? 'Cut wax with sword' : 'Bring torch closer',
      memory: 'Examine the basin',
      clerk: 'Present testimony',
      shelter: 'At the shelter',
      relic: 'Take relic',
    }[o.kind]
  }
  objective() {
    if (this.home) return this.openShelter ? 'Enter the shelter.' : 'Present the testimony to the clerk.'
    if (this.depth === 6) {
      if (!this.key) return 'Collect the records key in the side chamber.'
      if (this.devices.length) return 'Torch and cut the wax bindings · ' + (3 - this.devices.length) + '/3'
      if (this.boss) return 'Defeat the Ritekeeper.'
      return 'Examine the basin.'
    }
    if (this.depth === 3 && !this.boss && !this.key) return 'Take the cell key from the fallen Gaoler.'
    if (!this.done)
      return this.depth === 5
        ? 'Free the captives · ' + this.world.items.filter((o) => o.kind === 'tag' && o.used).length + '/3'
        : this.chapter[1]
    if (this.boss) return 'Defeat the Gaoler.'
    if (!this.key) return 'Find the key in the side chamber.'
    return this.world.items.find((o) => o.kind === 'door')?.used
      ? 'Descend the stairs.'
      : 'Unlock the gate to the stairs.'
  }
  state() {
    const h = this.hero
    return {
      mode: this.mode,
      hero: { x: h.x, z: h.z, facing: h.face, health: h.hp, maxHealth: h.max },
      potions: this.potions,
      depth: this.depth,
      gold: this.gold,
      slain: this.slain,
      key: this.key,
      objective: this.objective(),
      evidence: [...this.evidence],
      witnesses: this.rescued,
      upgrades: { hearts: this.upgrades[0], sword: this.upgrades[1], torch: this.upgrades[2] },
      decision: this.decision,
      target: this.label(this.target),
      items: this.world.items.map(({ kind, x, z, used }) => ({ kind, x, z, used: !!used })),
      enemies: this.enemies.map(({ kind, x, z, hp }) => ({ kind, x, z, hp })),
    }
  }
  notify(s) {
    this.message = s
    this.messageTime = 3.7
  }
  set(mode) {
    this.mode = mode
    this.selection = 0
    this.page = ''
    this.messageTime = 0
  }
  pause() {
    if (this.active) {
      this.previous = this.mode
      this.set('paused')
    }
  }
  options() {
    switch (this.mode) {
      case 'title':
        return ['Start']
      case 'paused':
        return this.page === 'Journal' && this.evidence.length >= 2
          ? [this.aligned ? 'Separate copies' : 'Align charters', 'Back']
          : this.page
            ? ['Back']
            : ['Resume', 'Journal', 'Controls', this.muted ? 'Enable sound' : 'Mute sound', 'Return to title']
      case 'shrine':
        return ['Vitality · +2 health', 'Sword · +1 damage', 'Torch · wider reach']
          .map((s, i) => s + '   —   ' + this.cost(i) + ' gold')
          .concat('Descend')
      case 'decision':
        return records.map((r) => r[0])
      case 'tag':
        return [...people, 'Back']
      case 'complete':
        return this.ending ? ['End expedition', 'Continue deeper'] : ['New run', 'Return to title']
      case 'dead':
        return ['New run', 'Return to title']
      default:
        return []
    }
  }
  cost(i) {
    return [10, 14, 8][i] + this.upgrades[i] * 8
  }
  choose(i = this.selection) {
    const option = this.options()[i]
    if (!option) return
    if (this.mode === 'title') {
      this.set('playing')
      this.notify(this.chapter[1])
      this.sound('stairs')
    } else if (option === 'Return to title' || option === 'New run') {
      this.reset()
      if (option === 'New run') this.choose(0)
    } else if (this.mode === 'paused') {
      if (option === 'Resume') this.set(this.previous)
      else if (option === 'Back') {
        this.page = ''
        this.selection = 0
      } else if (option === 'Journal' || option === 'Controls') {
        this.page = option
        this.selection = 0
      } else if (this.page === 'Journal') this.aligned = !this.aligned
      else this.muted = !this.muted
    } else if (this.mode === 'tag') {
      this.set('playing')
      if (i === this.tag.index) {
        this.rescued++
        this.tag.used = true
        this.sound('unlock')
        if (this.world.items.every((o) => o.kind !== 'tag' || o.used)) this.discover()
        else this.notify(people[i] + ' is free.')
      } else if (i !== 3) this.notify('Tag mismatch. Check the ledger in your journal.')
    } else if (this.mode === 'shrine') {
      if (i === 3) {
        this.depth++
        this.level()
        this.sound('stairs')
      } else if (this.gold >= this.cost(i)) {
        this.gold -= this.cost(i)
        this.upgrades[i]++
        this.sound('coin')
        if (i === 0) {
          this.hero.max += 2
          this.hero.hp += 2
        }
      } else this.notify('Insufficient gold.')
    } else if (this.mode === 'decision') {
      this.decision = records[i][0]
      this.level(true)
    } else if (this.mode === 'complete' && this.ending) {
      this.ending = false
      if (i === 1) {
        this.set('shrine')
        this.selection = 3
      }
    }
  }
  act(action, args = {}) {
    const h = this.hero
    if (!this.active) {
      const n = this.options().length
      if (action === 'back' || action === 'pause') {
        if (this.mode === 'paused') {
          if (this.page) {
            this.page = ''
            this.selection = 0
          } else this.set(this.previous)
        } else if (['tag', 'shrine', 'decision'].includes(this.mode))
          this.set(this.home ? 'return' : 'playing')
        else if (this.mode === 'complete' && this.ending) this.set('return')
      } else if (action === 'next' || action === 'prev')
        this.selection = (this.selection + (action === 'next' ? 1 : n - 1)) % n
      else if (action === 'confirm' || (action === 'start' && this.mode === 'title')) this.choose(args.index)
      return
    }
    if (action === 'pause') {
      this.pause()
      return
    }
    if (action === 'interact') {
      this.interact()
      return
    }
    if (this.home) return
    if (action === 'potion' && this.potions && h.hp < h.max) {
      this.potions--
      h.hp = Math.min(h.max, h.hp + 5)
      this.sound('potion')
      this.burst(h, 0x70ffa9, 14)
    }
    if (h.roll > 0) return
    if (action === 'dodge' && h.cool <= 0) {
      if (args.x || args.z) {
        const v = basis(args.x || 0, args.z || 0)
        h.face = Math.atan2(v.x, v.z)
      }
      h.roll = 0.34
      h.cool = 0.72
      this.swing = null
      h.attack = 0
      this.sound('swing')
    }
    if (action === 'attack' || action === 'torch') {
      if (h.attack > 0) {
        if (h.attack < 0.28 && action === 'attack') this.swing.queued = true
        return
      }
      const stage = action === 'torch' ? 3 : this.time < this.comboUntil ? (h.step + 1) % 3 : 0
      const length = [0.38, 0.42, 0.56, 0.49][stage]
      h.attack = length
      h.step = stage
      this.comboUntil = stage === 3 ? 0 : this.time + length + 0.48
      this.swing = { length, stage, angle: h.face }
      this.sound('swing')
    }
  }
  discover() {
    this.done = true
    this.evidence.push(this.chapter[2])
    this.notify(this.chapter[3])
    this.sound('unlock')
  }
  interact() {
    const o = this.target
    if (!o) return
    const warn = (s) => this.notify(s)
    switch (o.kind) {
      case 'chest':
      case 'armory':
        this.gold += 8
        this.potions++
        this.sound('coin')
        warn('+8 gold   ·   +1 potion')
        break
      case 'key':
        this.key = true
        this.sound('unlock')
        warn('Gate key acquired.')
        break
      case 'cellkey':
        this.key = true
        this.sound('unlock')
        warn('Cell key acquired.')
        break
      case 'clue':
        if (this.depth === 3) {
          if (!this.key) return warn(this.boss ? 'The Gaoler has the cell key.' : 'Take the cell key.')
          this.rescued++
        }
        this.discover()
        break
      case 'tag':
        this.tag = o
        this.set('tag')
        return
      case 'relic':
        this.done = true
        warn(this.objective())
        break
      case 'door':
        if (!this.key || !this.done || this.boss)
          return warn(this.objective() + '  ' + (!this.key ? 'Key required.' : ''))
        this.world.solid.delete(key(o.x, o.z))
        this.lastTile = null
        this.sound('unlock')
        warn('Gate open. Approach the stairs.')
        break
      case 'stairs':
        if (!this.world.items.find((t) => t.kind === 'door').used) return warn(this.objective())
        this.set('shrine')
        this.selection = 3
        return
      case 'device':
        return warn(o.revealed ? 'Strike the wax with your sword.' : 'Hold the torch close to the wax.')
      case 'memory':
        if (this.boss || !this.key || this.devices.length) return warn(this.objective())
        if (!this.done) this.discover()
        this.set('decision')
        return
      case 'clerk':
        this.openShelter = true
        this.returnTime = this.time
        this.sound('unlock')
        warn('The clerk strikes out the restriction.')
        break
      case 'shelter':
        if (!this.openShelter) return warn(this.objective())
        this.set('complete')
        this.ending = true
        return
      default:
        return
    }
    o.used = true
  }
  sight(a, b) {
    const samples = Math.ceil(dist(a, b) * 8)
    for (let i = 1; i < samples; i++) {
      const x = a.x + ((b.x - a.x) * i) / samples,
        z = a.z + ((b.z - a.z) * i) / samples
      if (!this.world.open(x, z) && key(x, z) !== key(b.x, b.z)) return false
    }
    return true
  }
  free(o, x, z) {
    const r = o.r
    for (let a = Math.round(x - r); a <= Math.round(x + r); a++)
      for (let b = Math.round(z - r); b <= Math.round(z + r); b++) {
        if (
          !this.world.open(a, b) &&
          Math.hypot(Math.max(0, Math.abs(x - a) - 0.5), Math.max(0, Math.abs(z - b) - 0.5)) < r
        )
          return false
      }
    return ![this.hero, ...this.enemies].some(
      (e) => e !== o && e.hp > 0 && Math.hypot(x - e.x, z - e.z) < r + e.r - 0.001,
    )
  }
  move(o, dx, dz) {
    const n = Math.ceil(Math.hypot(dx, dz) / 0.12)
    for (let i = 0; i < n; i++) {
      if (this.free(o, o.x + dx / n, o.z)) o.x += dx / n
      if (this.free(o, o.x, o.z + dz / n)) o.z += dz / n
    }
  }
  burst(o, color, n, kind = 'spark') {
    for (let i = 0; i < n; i++)
      this.fx.push({
        x: o.x,
        z: o.z,
        color,
        kind,
        age: 0,
        a: Math.random() * 6.28,
        v: 0.4 + Math.random() * 2.4,
      })
  }
  hit(o, amount, angle, force = 3) {
    const h = o === this.hero
    if (o.hp <= 0 || o.roll > 0 || o.hurt > 0) return
    if (o.kind === 'keeper' && this.devices.length) {
      this.notify('The devices shield the Ritekeeper.')
      return
    }
    o.hp = Math.max(0, o.hp - amount)
    o.flash = 0.12
    o.hurt = h ? 0.72 : 0.14
    o.kx = Math.sin(angle) * force
    o.kz = Math.cos(angle) * force
    this.sound(h ? 'hurt' : 'hit')
    this.burst(o, h ? 0xff6544 : 0xffda83, 9)
    this.shake = h ? 0.16 : 0.075
    this.hitPause = 0.046
    if (h) {
      if (!o.hp) this.set('dead')
      return
    }
    if (o.kind === 'slime') {
      o.hp = 0
      for (let j = 0; j < 2; j++) {
        const child = body('small', o.x, o.z, 1, 0.19)
        for (let i = 0; i < 32; i++) {
          const x = o.x + Math.sin(i * 2.4) * (0.25 + i * 0.04),
            z = o.z + Math.cos(i * 2.4) * (0.25 + i * 0.04)
          if (this.free(child, x, z)) {
            this.spawn('small', x, z).awake = true
            break
          }
        }
      }
    }
    if (o.hp <= 0) {
      this.slain++
      this.sound('cry')
      this.burst(o, ['slime', 'small'].includes(o.kind) ? 0x72a876 : 0xd1bd95, 7, 'debris')
      for (let i = 0; i < (o.boss ? 10 : 2); i++)
        this.loot.push({ x: o.x, z: o.z, age: 0, a: Math.random() * 6.28, potion: Math.random() < 0.09 })
      if (o.boss && this.depth === 3) this.world.items.push({ kind: 'cellkey', x: o.x, z: o.z })
    }
  }
  strike(s) {
    const h = this.hero,
      reach = [1.82, 1.98, 2.18, 2 + this.upgrades[2] * 0.23][s.stage]
    const inside = (o) =>
      dist(h, o) < reach &&
      this.sight(h, o) &&
      Math.cos(dir(h, o) - s.angle) > [0.23, 0.05, -0.28, -0.12][s.stage]
    for (const o of this.devices)
      if (o.revealed && inside(o) && s.stage !== 3) {
        o.used = true
        this.sound('unlock')
        this.burst(o, 0xffbe4e, 20)
        this.notify(this.objective())
      }
    for (const e of [...this.enemies])
      if (inside(e)) {
        if (s.stage === 3) {
          if (['rat', 'slime', 'small'].includes(e.kind)) {
            e.wind = 0
            e.cool = 1.4
            e.stun = 0.8
            e.kx = Math.sin(dir(h, e)) * 8
            e.kz = Math.cos(dir(h, e)) * 8
            this.burst(e, 0xff9a37, 7)
          }
        } else if (
          e.kind === 'sentry' &&
          e.cool <= 0 &&
          e.wind <= 0 &&
          Math.cos(dir(e, h) - e.face) > 0.45 &&
          s.stage !== 2
        ) {
          this.sound('unlock')
          this.burst(e, 0xcee6f3, 6)
        } else this.hit(e, 2 + this.upgrades[1] + (s.stage === 2 ? 2 : 0), dir(h, e), e.boss ? 1 : 3)
      }
  }
  tick(dt, input = { x: 0, z: 0 }) {
    if (this.messageTime > 0 && this.mode === 'shrine') this.messageTime -= dt
    if (!this.active) return
    if (this.hitPause > 0) {
      this.hitPause -= dt
      return
    }
    this.time += dt
    this.messageTime -= dt
    this.shake = Math.max(0, this.shake - dt)
    const h = this.hero
    for (const o of [h, ...this.enemies]) {
      for (const k of ['cool', 'flash', 'hurt', 'roll', 'stun']) o[k] = Math.max(0, (o[k] || 0) - dt)
      if (Math.abs(o.kx) + Math.abs(o.kz) > 0.02) {
        this.move(o, o.kx * dt, o.kz * dt)
        o.kx *= Math.exp(-10 * dt)
        o.kz *= Math.exp(-10 * dt)
      }
    }
    const v = basis(input.x, input.z),
      l = Math.hypot(v.x, v.z)
    h.moving = l > 0.1
    if (h.roll > 0) {
      this.move(h, Math.sin(h.face) * 7 * dt, Math.cos(h.face) * 7 * dt)
    } else if (h.moving) {
      if (!h.attack) h.face = Math.atan2(v.x, v.z)
      const speed = (dt * (h.attack ? 2 : 4.3)) / Math.max(1, l)
      this.move(h, v.x * speed, v.z * speed)
      h.walk += dt * 13
      if (this.time > (h.foot || 0)) {
        this.sound('foot')
        h.foot = this.time + 0.26
      }
    }
    if (this.swing) {
      const s = this.swing
      h.attack = Math.max(0, h.attack - dt)
      if (!s.hit && h.attack < s.length * 0.57) {
        s.hit = true
        this.strike(s)
      }
      if (!h.attack) {
        this.swing = null
        if (s.queued) this.act('attack')
      }
    }
    for (const o of this.devices) if (dist(o, h) < 1.65 + 0.23 * this.upgrades[2]) o.revealed = true
    for (const p of this.fx) p.age += dt
    this.fx = this.fx.filter((p) => p.age < (p.kind === 'spark' ? 0.4 : 12))
    for (const c of this.loot) {
      c.age += dt
      if (c.age < 0.22) {
        const x = c.x + Math.sin(c.a) * dt * 2,
          z = c.z + Math.cos(c.a) * dt * 2
        if (this.world.open(x, z)) {
          c.x = x
          c.z = z
        }
      } else if (dist(c, h) < 2.6) {
        c.x += (h.x - c.x) * dt * 10
        c.z += (h.z - c.z) * dt * 10
        if (dist(c, h) < 0.44) {
          c.taken = true
          if (c.potion) this.potions++
          else this.gold++
          this.sound('coin')
        }
      }
    }
    this.loot = this.loot.filter((c) => !c.taken)
    for (const t of this.world.traps) {
      t.t = (t.t + dt) % 3
      const blade = t.kind === 'blade'
      t.live = blade ? Math.abs(Math.cos((t.t * Math.PI) / 1.5)) < 0.36 : t.t > 2.37
      if (t.live) for (const o of [h, ...this.enemies]) if (dist(o, t) < 0.79) this.hit(o, 2, dir(t, o))
    }
    const k = key(h.x, h.z)
    if (this.lastTile !== k) {
      this.path = field(this.world, h)
      this.lastTile = k
    }
    for (const e of this.enemies) if (e.hp && this.active) this.enemy(e, dt)
    this.enemies = this.enemies.filter((e) => e.hp)
  }
  enemy(e, dt) {
    const h = this.hero,
      d = dist(e, h),
      a = dir(e, h),
      rat = e.kind === 'rat',
      goo = ['slime', 'small'].includes(e.kind)
    const cell = key(e.x, e.z),
      cost = this.path.get(cell) ?? 100
    e.moving = false
    if (cost < 8 || (d < 3 && cost < 11)) e.awake = true
    if (e.stun) return
    if (e.charge > 0) {
      e.charge -= dt
      this.move(e, dt * 10 * Math.sin(e.face), dt * 10 * Math.cos(e.face))
      if (dist(h, e) < 1.08) this.hit(h, 3, e.face)
      return
    }
    if (e.wind > 0) {
      e.wind = Math.max(0, e.wind - dt)
      if (!e.wind) {
        e.cool = e.boss ? 2.1 : rat ? 1.4 : 1.65
        if (e.type === 'charge') e.charge = 0.46
        else if (e.type === 'rune') {
          if (dist(h, e.mark) < 1.62) this.hit(h, 3, a)
          this.burst(e.mark, 0xff7245, 19)
        } else if (this.sight(e, h) && d < e.range && (e.boss || Math.cos(a - e.face) > 0.22))
          this.hit(h, e.boss ? 3 : rat || goo ? 1 : 2, e.face)
        this.sound('swing')
      }
      return
    }
    const reach = e.kind === 'keeper' ? 7 : e.boss ? 2.55 : rat || goo ? 1.17 : 1.75
    const clear = e.kind === 'keeper' || (d < 5 && this.sight(e, h))
    if (
      e.awake &&
      clear &&
      !e.cool &&
      cost < 9 &&
      (d < reach - 0.12 || (e.kind === 'gaoler' && d < 4.7 && e.turn % 2))
    ) {
      e.face = a
      e.range = reach
      e.type = e.kind === 'keeper' ? 'rune' : e.kind === 'gaoler' && e.turn % 2 ? 'charge' : 'sweep'
      e.turn++
      e.wind = e.duration = e.boss ? 1.12 : rat ? 0.32 : goo ? 0.48 : 0.75
      e.mark = { x: h.x, z: h.z }
      return
    }
    let ang = a,
      speed = rat ? 2.9 : goo ? 1.8 : 1.48
    if (!e.awake) {
      const p = this.time * 0.65 + e.phase
      ang = dir(e, { x: e.origin.x + Math.cos(p) * 0.74, z: e.origin.z + Math.sin(p) * 0.74 })
      speed = 0.49
    } else if (e.cool > 0.55) {
      if (!rat) return
      ang += 2.26
    } else if (clear && d < reach - 0.14 && cost < 6) return
    else if (cost > 1) {
      const nx = Math.round(e.x),
        nz = Math.round(e.z)
      const steps = around
        .map(([dx, dz]) => ({ x: nx + dx, z: nz + dz }))
        .filter((p) => this.path.get(key(p.x, p.z)) < cost)
      const best = steps.sort((p, q) => dist(p, h) - dist(q, h))[0]
      if (best) {
        // Center in the current tile before turning a tight corner.
        const align = best.x !== nx ? Math.abs(e.z - nz) : Math.abs(e.x - nx)
        ang = dir(e, align > 0.5 - e.r ? { x: nx, z: nz } : best)
      }
    }
    e.face = ang
    e.moving = true
    e.walk += dt * (goo ? 5 : 10)
    if (goo) speed *= Math.max(0, Math.sin(e.walk)) * 2.4
    this.move(e, Math.sin(ang) * dt * speed, Math.cos(ang) * dt * speed)
  }
}
