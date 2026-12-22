import * as T from 'three'
import { random, around, key, dist } from './world.js'
const wood = 0x875338,
  iron = 0x34333b,
  brass = 0xc08d42,
  rock = 0x666970,
  black = 0x171923
const tint = (color, i) => new T.Color(color).multiplyScalar(i)
function cargo(d, barrel) {
  if (barrel) {
    d.add('skirt', wood, 0, 0.24, 0, 0.79, 0.44, 0.79, 0, Math.PI)
    d.add('skirt', wood, 0, 0.66, 0, 0.79, 0.44, 0.79)
    for (let j = 0; j < 12; j++) {
      d.push(0, 0, 0, (j * Math.PI) / 6)
      d.box(j % 2 ? 0x6d432c : wood, 0, 0.44, 0.305, 0.158, 0.84, 0.055)
      d.pop()
    }
    for (const y of [0.1, 0.42, 0.77]) d.add('rod', iron, 0, y, 0, 0.745, 0.08, 0.745)
    d.add('rod', 0x60422f, 0, 0.89, 0, 0.6, 0.03, 0.6)
  } else {
    d.box(0x452a22, 0, 0.42, 0, 0.86, 0.84, 0.86)
    for (let j = 0; j < 4; j++) {
      d.push(0, 0, 0, (j * Math.PI) / 2)
      for (let a = -1; a < 2; a++) d.box(a === 0 ? 0x745036 : wood, a * 0.245, 0.43, 0.434, 0.23, 0.7, 0.04)
      for (const a of [-1, 1]) {
        d.box(0xa67446, 0, 0.43 + a * 0.36, 0.452, 0.94, 0.105, 0.086)
        d.box(0x925e3a, a * 0.39, 0.43, 0.45, 0.09, 0.8, 0.08)
      }
      d.box(0xb07c4a, 0, 0.43, 0.464, 0.09, 0.96, 0.062, 0, 0, 0.8)
      d.pop()
    }
    for (let i = -2; i <= 2; i++) d.box(wood, i * 0.164, 0.86, 0, 0.151, 0.06, 0.85)
  }
}
function chest(d, used) {
  d.box(wood, 0, 0.27, 0, 0.93, 0.49, 0.6)
  d.push(0, 0.52, -0.3, 0, used ? -1.72 : 0)
  d.add('stone', 0x97532b, 0, 0.07, 0.3, 0.93, 0.26, 0.61)
  for (const x of [-0.33, 0.33]) d.box(brass, x, 0.07, 0.3, 0.095, 0.28, 0.64)
  d.pop()
  for (const x of [-0.33, 0.33]) d.box(iron, x, 0.24, 0, 0.09, 0.5, 0.64)
  d.box(brass, 0, 0.42, 0.33, 0.19, 0.2, 0.07)
  d.box(black, 0, 0.42, 0.37, 0.045, 0.09, 0.02)
}
function pillar(d, height) {
  for (let i = 0; i < height; i++)
    d.add('stone', i % 2 ? 0x686874 : 0x595969, 0, 0.22 + 0.42 * i, 0, 0.83, 0.417, 0.83)
  for (const y of [0.12, 0.35, height * 0.42 - 0.13]) d.add('stone', 0x777782, 0, y, 0, 1.05, 0.19, 1.05)
  if (height > 3) {
    for (const y of [0.6, 2.19]) d.box(iron, 0, y, 0, 0.9, 0.105, 0.9)
    d.add('stone', rock, 0, height * 0.42 + 0.08, 0, 1.18, 0.21, 1.18)
  }
}
function arch(d, lit = false) {
  d.box(black, 0, 1.13, 0, 2.16, 2.26, 0.15)
  d.add('rod', black, 0, 1.97, 0, 2.11, 0.16, 2.11, 0, Math.PI / 2)
  for (let j = -5; j <= 5; j++) {
    const h = 2 + Math.sqrt(1 - 0.036 * j * j)
    d.add('rod', 0x424353, j * 0.19, h * 0.5, 0.11, 0.068, h, 0.068)
  }
  for (let i = 0; i < 11; i++) {
    const a = ((i - 5) * Math.PI) / 11
    d.add(
      'stone',
      i === 5 ? 0xabaa9b : rock,
      1.23 * Math.sin(a),
      2 + 1.23 * Math.cos(a),
      0.11,
      0.35,
      i === 5 ? 0.61 : 0.43,
      0.49,
      0,
      0,
      -a,
    )
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 5; i++) d.add('stone', rock, s * 1.22, 0.2 + i * 0.4, 0.1, 0.43, 0.39, 0.48)
  for (const y of [0.45, 1.47]) d.box(iron, 0, y, 0.125, 2.18, 0.12, 0.09)
  if (lit) {
    for (const sign of [-1, 1]) {
      d.lit('box', 0x74c2c6, sign * 0.19, 2.47, 0.42, 0.04, 0.59, 0.06, 0, 0, sign * 0.71)
      d.lit('box', 0x74c2c6, sign * 0.48, 2.4, 0.42, 0.04, 0.49, 0.06, 0, 0, -sign * 0.46)
      d.lit('box', 0x74c2c6, sign * 0.55, 2.34, 0.42, 0.04, 0.59, 0.06, 0, 0, sign * 0.12)
    }
    d.lit('box', 0x74c2c6, 0, 2.06, 0.42, 1.07, 0.06, 0.06)
  }
}
function human(d, x, z, color, face = 0) {
  d.push(x, 0, z, face)
  d.shadow(0, 0, 1.5)
  d.add('skirt', color, 0, 0.49, 0, 0.71, 0.94, 0.64)
  d.add('ball', 0xb08a6c, 0, 1.1, 0, 0.4, 0.45, 0.4)
  d.add('ball', 0x4f392e, 0, 1.2, -0.04, 0.45, 0.38, 0.45)
  d.box(brass, 0, 0.61, 0, 0.59, 0.08, 0.52)
  d.pop()
}
function landmark(d, w, x, z, i) {
  d.push(x, 0, z)
  if (w.theme === 2) {
    // Stacked burial niches with carved capstones.
    for (const side of [-1, 1])
      for (let j = 0; j < 3; j++) {
        d.push(side * 3.87, 0.59 + j * 0.89, -5.37)
        d.add('stone', 0x343748, 0, 0, 0, 2.33, 0.83, 0.26)
        d.box(black, 0, 0, 0.151, 1.94, 0.52, 0.08)
        d.add('ball', 0xcfbf9b, -0.61, 0, 0.28, 0.34, 0.4, 0.36)
        for (const k of [-1, 1]) {
          d.box(black, -0.61 + k * 0.062, 0.035, 0.443, 0.09, 0.081, 0.051)
          d.add('rod', 0x948774, 0.29, -0.083 * k, 0.24, 0.094, 1.11, 0.094, 0, 0, 1.49)
        }
        d.pop()
      }
  } else if (w.theme === 3) {
    for (const side of [-1, 1]) {
      d.push(3.9 * side, 0, -5.29)
      d.box(black, 0, 1.3, 0, 2.45, 2.62, 0.17)
      for (let j = -5; j <= 5; j++) d.add('rod', iron, j * 0.209, 1.3, 0.093, 0.08, 2.6, 0.08)
      for (let j = 0; j < 3; j++) d.box(iron, 0, 0.42 + j, 0.114, 2.48, 0.093, 0.1)
      d.pop()
    }
  } else if (w.theme === 4 && i === 3) {
    for (let j = 0; j < 6; j++) {
      d.box(wood, 2, 0.048, -j * 0.3, 0.98, 0.07, 0.24)
      d.box(iron, 2, 0.081, -j * 0.3, 0.52, 0.06, 0.18)
    }
    for (let j = 0; j < 7; j++) {
      d.box(wood, -4.79, 1.4, -2.12 - j * 0.41, 0.31, 2.79, 0.39)
      d.box(brass, -4.57, 1.79, -2.12 - j * 0.41, 0.17, 0.11, 0.27)
    }
  } else if (w.theme === 5) {
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const x = side * (3 + i * 0.57)
        d.add('rod', 0x995527, x, 1.56, -5.19, 0.34, 3.09, 0.34)
        for (let j = 0; j < 4; j++) d.add('rod', brass, x, 0.29 + j * 0.84, -5.19, 0.46, 0.13, 0.46)
        d.lit('box', 0xff6d23, x, 1.5, -5, 0.078, 1.02, 0.056)
      }
      for (let j = 0; j < 8; j++)
        d.box(0xa4a093, side * (1.26 + j * 0.13), 0.028, -1.53, 0.058, 0.015, 0.3, 0.5)
    }
  } else if (w.theme === 6) {
    for (const r of [2.81, 2.96, 4.62])
      for (let n = 0; n < 60; n++) {
        const a = (n * Math.PI) / 30
        d.box(0xa58b65, Math.sin(a) * r, 0.023, Math.cos(a) * r, 0.103 * r, 0.014, 0.039, a)
      }
    for (let n = 0; n < 6; n++) {
      const a = (n * Math.PI) / 3
      d.push(Math.sin(a) * 3.75, 0.036, Math.cos(a) * 3.75, a)
      d.box(brass, 0, 0, 0, 0.69, 0.02, 0.89)
      d.box(0x524957, 0, 0.012, 0, 0.58, 0.027, 0.78)
      if (n !== 3) d.lit('gem', 0x84c4c9, 0, 0.027, 0, 0.17, 0.023, 0.48)
      d.pop()
    }
  }
  d.pop()
}
export function architecture(d, w) {
  const rng = random(w.seed),
    fires = [],
    walls = new Map()
  const stone = [0x9d9184, 0x696873, 0x647078, 0x786957, 0x7e7773, 0x665e61, 0x5f6474][w.theme]
  for (const { x, z, room } of w.tiles.values()) {
    d.box(0x242331, x, -0.28, z, 1, 0.4, 1)
    const c = tint(stone, 0.63 + rng() * 0.56)
    d.add('stone', c, x, -0.09 + rng() * 0.017, z, 0.97, 0.18, 0.975, rng() * 0.027)
    if (rng() < 0.42) {
      d.push(x, 0, z, rng() * 6)
      d.box(0x36343a, 0, 0.011, 0.22, 0.015, 0.006, 0.55)
      d.box(0x36343a, 0.09, 0.012, -0.11, 0.018, 0.005, 0.24, -0.83)
      d.pop()
    }
    if (rng() < 0.17)
      for (let j = 0; j < 4; j++)
        d.add(
          'ball',
          j % 2 ? 0x45543a : 0x384834,
          x + 0.35 + rng() * 0.18,
          0.01,
          z + 0.5 - rng() * 0.6,
          0.26,
          0.051,
          0.26,
        )
    if (rng() < 0.27)
      for (let j = 0; j < 3; j++)
        d.add(
          'ball',
          tint(stone, rng() + 0.2),
          x + rng() - 0.5,
          0.034,
          z + rng() - 0.5,
          0.06 + rng() * 0.14,
          0.07,
          0.11,
        )
    if ((w.theme === 4 || w.theme === 5) && z === 0)
      for (const s of [-1, 1]) d.box(0x402c26, x, 0.02, s * 0.37, 0.99, 0.017, 0.049)
    if (
      (w.theme === 1 || w.theme === 2 || w.theme === 6) &&
      ((x === 1 && z >= -4 && z <= 3) || rng() < (w.theme === 2 ? 0.31 : 0.055))
    ) {
      d.add('flat', 0xadcddd, x, 0.025, z, 0.98, 1, 0.966, 0, 0, 0, 'water')
    }
    for (const [a, b] of around)
      if (!w.tiles.has(key(x + a, z + b))) {
        const k = key(x + a, z + b)
        if (!walls.has(k) || a + b < 0) walls.set(k, { x: x + a, z: z + b, a, b, room })
      }
  }
  for (const { x, z, a, b, room } of walls.values()) {
    const high = a + b < 0 && room >= 0,
      layers = high ? 8 : 2
    d.push(x, 0, z, a ? Math.PI / 2 : 0)
    d.box(0x252732, 0, layers * 0.21 - 0.62, 0, 1, layers * 0.42 + 1, 0.86)
    for (let i = 0; i < layers; i++) {
      const n = i % 2 ? 2 : 1
      for (let j = 0; j < n; j++) {
        d.add(
          'stone',
          tint(stone, (i === 1 && w.theme === 1 ? 0.39 : 0.56) + rng() * 0.47),
          (j - (n - 1) / 2) / n,
          0.21 + i * 0.42,
          0,
          0.986 / n,
          0.413,
          0.93 + rng() * 0.077,
        )
      }
    }
    d.add('stone', tint(stone, 0.92), 0, layers * 0.42 + 0.063, 0, 0.99, 0.13, 1.08)
    d.pop()
  }
  w.rooms.forEach(({ x, z }, i) => {
    landmark(d, w, x, z, i)
    if (!w.theme) archShelter(d)
    if (w.theme && (i === 0 || (i === 3 && w.theme === 6))) {
      d.push(x, 0, z - 5.46)
      arch(d, w.theme === 6)
      d.pop()
    }
    for (const side of [-1, 1]) {
      for (const rot of [0, Math.PI / 2]) {
        const fx = rot ? x - 5.02 : x + side * 2.36,
          fz = rot ? z - side * 2.36 : z - 5.02
        d.push(fx, 0, fz, rot)
        d.box(iron, 0, 1.36, -0.3, 0.26, 0.52, 0.16)
        d.add('rod', wood, 0, 1.66, -0.13, 0.105, 0.89, 0.105, 0, 0.39)
        d.add('skirt', iron, 0, 1.99, 0, 0.32, 0.28, 0.32, 0, Math.PI)
        d.add('rod', brass, 0, 2.06, 0, 0.31, 0.057, 0.31)
        d.pop()
        fires.push({ x: fx, y: 2.16, z: fz })
      }
      for (let j = 0; j < 4; j++) {
        d.add('ball', 0x656064, x + side * (4 + rng()), 0.12, z - 4 + rng(), 0.5, 0.33, 0.36)
        d.add(
          'rod',
          0xc6be9e,
          x + side * (1 + rng()),
          0.067,
          z + 3 + rng(),
          0.06,
          0.42,
          0.06,
          rng() * 6,
          Math.PI / 2,
        )
      }
    }
    for (let j = 0; j < 4; j++) d.box(iron, x + 1, 0.036, z - 3.15 + j * 0.26, 0.91, 0.03, 0.052)
    if (w.theme === 1 || w.theme === 2) {
      for (let j = 0; j < 7; j++) d.box(iron, x + 1.64, 0.055, z + 1 + j * 0.14, 1.23, 0.052, 0.075)
      for (let j = 0; j < 2; j++) d.box(iron, x + 1.64 + j - 0.5, 0.065, z + 1.44, 0.082, 0.06, 1)
    }
  })
  for (const { x, z, kind } of w.props) {
    d.push(x, 0, z)
    d.shadow(0, 0, 2.3)
    if (kind === 'threshold') {
      d.pop()
      continue
    }
    if (kind === 'pillar') {
      if (z % 15 !== 3) d.add('stone', rock, 0, 0.11, 0, 1.09, 0.21, 1.09)
    } else if (kind === 'gate') pillar(d, 6)
    else if (kind === 'tomb') {
      d.add('stone', rock, 0, 0.42, 0, 0.85, 0.77, 0.72)
      d.add('stone', 0x888480, 0, 0.86, 0, 0.97, 0.16, 0.87)
      d.box(iron, 0, 0.54, 0.39, 0.41, 0.069, 0.04)
      d.box(iron, 0, 0.46, 0.39, 0.065, 0.45, 0.04)
    } else cargo(d, kind === 'barrel')
    d.pop()
  }
  return fires
}
function archShelter(d) {
  d.box(0x171820, 0, 1.49, -5.33, 3.4, 3.05, 0.2)
  d.lit('box', 0xffda8a, 0, 1.36, -5.2, 2.86, 2.63, 0.13)
}
function banner(d, x, z, t, rot = 0) {
  d.push(x, 0, z, rot)
  d.add('rod', brass, 0, 3.21, 0, 0.071, 1.31, 0.071, 0, 0, Math.PI / 2)
  for (let i = -4; i <= 4; i++) {
    const h = 2.26 - Math.abs(i) * 0.104,
      off = Math.cos(i * 1.5 + t) * 0.057
    d.box(i % 2 ? 0x7a1f23 : 0x942d23, i * 0.12, 3.19 - h * 0.5, off, 0.126, h, 0.067)
    d.box(brass, i * 0.12, 3.3 - h, off + 0.037, 0.124, 0.046, 0.016)
  }
  d.box(brass, 0, 2.18, 0.099, 0.064, 0.95, 0.032)
  for (const s of [-1, 1]) {
    d.box(brass, s * 0.196, 2.32, 0.1, 0.057, 0.61, 0.038, 0, 0, -s * 0.66)
    d.box(brass, s * 0.196, 2.13, 0.1, 0.057, 0.48, 0.038, 0, 0, s * 0.97)
  }
  d.pop()
}
export function objects(d, g, t, near, title) {
  const w = g.world,
    h = g.hero
  for (const p of w.props)
    if (p.kind === 'pillar' && near(p)) {
      d.push(p.x, 0, p.z)
      const front = (p.x - h.x) * 0.575 + (p.z - h.z) * 0.818,
        side = (p.x - h.x) * 0.818 - (p.z - h.z) * 0.575
      pillar(d, front > 0 && Math.abs(side) < 2.35 ? 2 : 7)
      d.pop()
    }
  for (const r of w.rooms)
    if (near(r)) {
      if (!w.tiles.has(key(r.x - 6, r.z))) banner(d, r.x - 5.36, r.z, t, Math.PI / 2)
      if (![2, 3, 5].includes(w.theme)) banner(d, r.x + 3.82, r.z - 5.31, t)
      if (w.theme === 1 || w.theme === 2 || w.theme === 6)
        for (let i = 0; i < 22; i++) {
          const u = t * 2 + i * 83
          d.lit(
            'flat',
            i % 2 ? 0x486885 : 0xad8049,
            r.x + 1 + Math.cos(u * 0.47) * 0.31,
            0.03,
            r.z + Math.sin(i * 2.97) * 3,
            0.15 + 0.13 * Math.sin(u),
            1,
            0.017,
          )
        }
    }
  if (g.home) {
    for (const s of [-1, 1]) {
      d.push(s * 1.46, 0, -4.72, -s * (g.openShelter ? 1.4 : 0))
      d.box(wood, -s * 0.72, 1.45, 0, 1.43, 2.9, 0.2)
      for (const y of [0.44, 2.29]) d.box(iron, -s * 0.72, y, 0.13, 1.42, 0.15, 0.09)
      d.pop()
      pillarAt(d, s * 1.83, -4.84)
    }
    for (let i = 0; i <= g.rescued; i++) {
      const p = g.openShelter ? Math.min(1, Math.max(0, (g.time - g.returnTime - i * 0.49) / 2.3)) : 0
      if (p < 1) human(d, (-3 + i * 0.8) * (1 - p), 1 - i * 0.49 - p * 6, i ? 0x86675c : 0x298485, Math.PI)
    }
  }
  for (const o of w.items)
    if (near(o)) {
      const { x, z, kind, used } = o
      d.push(x, 0, z)
      if (kind !== 'stairs' && kind !== 'shelter') d.shadow(0, 0, 1.9)
      if (kind === 'chest' || kind === 'armory' || (kind === 'clue' && g.depth === 2)) chest(d, used)
      else if (kind === 'key' || kind === 'cellkey') {
        if (kind === 'key') pillar(d, 2)
        if (!used) {
          d.push(0, (kind === 'key' ? 1.28 : 0.63) + 0.08 * Math.sin(t * 3), 0, t)
          d.lit('rod', 0xffc941, 0, 0, 0, 0.08, 0.63, 0.08)
          d.lit('gem', 0xffd859, 0, 0.28, 0, 0.32, 0.32, 0.22)
          d.lit('box', 0xffd859, 0.094, -0.23, 0, 0.2, 0.126, 0.08)
          d.pop()
        }
      } else if (kind === 'door') {
        d.push(-0.5, 0, 0, used ? 1.56 : 0)
        for (let i = 0; i < 5; i++) d.box(wood, i * 0.2 + 0.1, 1.09, 0, 0.19, 2.18, 0.16)
        for (const y of [0.24, 1.07, 1.96]) d.box(iron, 0.5, y, 0.01, 1, 0.13, 0.2)
        d.box(brass, 0.72, 1.06, 0.12, 0.2, 0.24, 0.06)
        d.pop()
      } else if (kind === 'stairs') {
        for (let i = 0; i < 5; i++)
          d.box(tint(rock, 0.48 + i * 0.23), 0, 0.05 + i * 0.078, 0.45 - i * 0.2, 1, 0.1, 0.185)
      } else if ((kind === 'clue' && g.depth === 3) || kind === 'tag') {
        if (!used) {
          human(d, 0, 0, kind === 'tag' ? 0x64473e : 0x6a8d93)
          if (kind === 'tag') for (const y of [0.41, 0.78]) d.add('rod', brass, 0, y, 0, 0.74, 0.13, 0.74)
          else for (let i = -2; i <= 2; i++) d.add('rod', iron, i * 0.24, 0.89, 0.4, 0.062, 1.78, 0.062)
        }
      } else if (kind === 'device') {
        pillar(d, 2)
        if (!used) {
          d.add('rod', brass, 0, 1.36, 0, 0.34, 1.04, 0.34)
          d.lit('gem', o.revealed ? 0xffaf24 : 0xd46361, 0, 1.88, 0, 0.58, 0.93, 0.58, t)
          for (let i = 0; i < 3; i++)
            d.add('rod', o.revealed ? 0xff8532 : 0x6f1a19, 0, 1.14 + i * 0.18, 0, 0.59, 0.11, 0.59)
        }
      } else if (kind === 'memory') {
        d.add('skirt', rock, 0, 0.45, 0, 1.59, 0.91, 1.59, 0, Math.PI)
        d.push(0, 0.916, 0, 0.613)
        d.lit('rod', 0x447a90, 0, 0, 0, 1.39, 0.03, 1.39)
        for (let j = -5; j < 6; j++) {
          const z = j * 0.105
          d.lit('flat', j < 0 ? 0xdb9751 : 0x426b85, 0, 0.021, z, Math.sqrt(0.41 - z * z) * 2, 1, 0.117)
        }
        d.lit('rod', 0xffefc2, 0, 0.03, -0.23, 0.26, 0.017, 0.26)
        for (const s of [-1, 1])
          for (let i = 0; i < 4; i++)
            d.lit('flat', 0x26394a, s * (0.34 + i * 0.069), 0.033, -0.089, 0.135, 1, 0.11 + i * 0.073)
        for (let i = 0; i < 7; i++)
          d.lit('flat', 0xffce89, 0.08 * Math.sin(i + t), 0.042, i * 0.078, 0.38 - i * 0.038, 1, 0.031)
        d.pop()
        if (!g.boss) human(d, -1.1, -0.47, 0xaddde9)
      } else if (kind === 'clerk') {
        human(d, 0, 0, 0x7e2925)
        d.box(wood, 0, 0.53, 0.48, 1.49, 0.13, 0.61)
        d.box(0xe6d4ad, 0, 0.61, 0.48, 0.78, 0.035, 0.4)
        if (used) d.box(0x870000, 0, 0.64, 0.48, 0.7, 0.02, 0.05)
      } else if (kind !== 'shelter') {
        pillar(d, 2)
        if (!used) {
          if (kind === 'clue' && g.depth === 4) {
            d.box(0x7b3f25, 0, 0.956, 0, 0.88, 0.147, 0.68, 0.22)
            d.box(brass, 0, 1.072, 0, 0.06, 0.029, 0.65, 0.22)
          }
          d.box(0xded1a6, 0, 0.96, 0, 0.74, 0.06, 0.57, 0.22)
          d.add('rod', 0x9e2115, 0.18, 1, 0.11, 0.19, 0.04, 0.19)
          if (dist(o, h) < 2 + g.upgrades[2] * 0.23) d.halo(0.18, 1.12, 0.11, 0.87, 0xffac38)
        }
      }
      d.pop()
      if (!used && !title && kind !== 'shelter') {
        const top = ['door', 'clue', 'device', 'tag'].includes(kind) ? 2.37 : 1.67
        const active = o === g.target
        d.lit(
          'gem',
          active ? 0xffffb8 : 0xe9bb63,
          x,
          top + 0.09 * Math.sin(t * 3),
          z,
          active ? 0.21 : 0.123,
          active ? 0.34 : 0.216,
          0.13,
          t,
        )
        if (active) ring(d, x, z, 0.84, 0xf8d58a, 30)
      }
    }
  for (const o of w.traps)
    if (near(o)) {
      d.push(o.x, 0, o.z)
      d.box(iron, 0, 0.021, 0, 0.98, 0.034, 0.98)
      if (o.kind === 'spikes') {
        for (let i = -1; i <= 1; i++)
          for (let j = -1; j <= 1; j++)
            d.add(
              'cone',
              0xb4bdc8,
              i * 0.31,
              o.live ? 0.38 : 0.084,
              j * 0.31,
              0.16,
              o.live ? 0.84 : 0.21,
              0.16,
            )
      } else {
        d.push(0, 2.7, 0, 0, 0, Math.cos((o.t * Math.PI) / 1.5) * 0.87)
        d.add('rod', iron, 0, -1.06, 0, 0.06, 2.2, 0.06)
        d.add('rod', 0xaec2ce, 0, -2.14, 0, 0.88, 0.12, 0.88, 0, Math.PI / 2)
        d.pop()
      }
      d.pop()
      if (o.t > 1.86 || o.kind === 'blade') ring(d, o.x, o.z, 0.77, 0xd74a29)
    }
  for (const e of g.enemies)
    if (e.wind > 0) {
      if (e.type === 'rune') {
        ring(d, e.mark.x, e.mark.z, 1.6, 0xff5431, 42)
        for (const o of g.devices)
          for (let i = 0; i < 16; i++) {
            const u = i / 16
            d.lit(
              'gem',
              0xff9757,
              o.x + (e.mark.x - o.x) * u,
              1.82 * (1 - u) + 0.1,
              o.z + (e.mark.z - o.z) * u,
              0.076,
              0.08,
              0.08,
            )
          }
      } else if (e.type === 'charge') {
        d.push(e.x, 0, e.z, e.face)
        for (const x of [-0.56, 0.56]) d.lit('box', 0xff4a29, x, 0.06, 2.44, 0.064, 0.012, 4.88)
        d.pop()
      } else ring(d, e.x, e.z, e.range, 0xff5936, 28, e.boss ? Math.PI : 1.35, e.face)
    }
  for (const c of g.loot)
    d.lit(
      c.potion ? 'gem' : 'rod',
      c.potion ? 0xff4241 : 0xffc44d,
      c.x,
      0.17 + Math.max(0, 0.4 - c.age) * Math.sin(c.age * 9),
      c.z,
      0.16,
      c.potion ? 0.29 : 0.05,
      0.16,
      t * 5,
      1.15,
    )
  for (const p of g.fx) {
    const a = p.age,
      v = p.v * Math.min(0.48, a)
    const x = p.x + Math.cos(p.a) * v,
      z = p.z + Math.sin(p.a) * v
    const y = Math.max(0.058, 0.59 + p.v * a - 6 * a * a)
    if (p.kind === 'spark') d.lit('box', p.color, x, y, z, 0.042, 0.036, 0.14, p.a, a * 6)
    else d.add('ball', p.color, x, y, z, 0.095, 0.08, 0.19, p.a)
  }
}
function pillarAt(d, x, z) {
  d.push(x, 0, z)
  pillar(d, 7)
  d.pop()
}
function ring(d, x, z, r, color, n = 24, a = Math.PI, face = 0) {
  for (let i = 0; i < n; i++) {
    const angle = face - a + (2 * a * i) / n
    d.lit(
      'box',
      color,
      x + r * Math.sin(angle),
      0.073,
      z + r * Math.cos(angle),
      (r * a * 1.47) / n,
      0.02,
      0.048,
      angle,
    )
  }
}
