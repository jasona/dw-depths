export const chapters = [
  [
    'Darkwind City Sewers',
    'Find the seal mould beneath the wharf.',
    'Seal mould',
    'The fresh wax matches the order at the shelter. A discarded charter still bears the city seal.',
  ],
  [
    'Sorrowmere Graveyard',
    'Recover the rubbing from the mason’s chest.',
    'Mason’s chest',
    '“I cut the promise into stone myself. Every traveller, it said.” Compare the charters in your journal.',
  ],
  [
    'The Copying Rooms',
    'Defeat the Gaoler and free the witness.',
    'Prisoner',
    '“I carried one charter. I remember both deliveries.” The witness scratches the route to the Confluence road on your map.',
  ],
  [
    'The Confluence Road',
    'Follow the tracks and recover the ledger.',
    'Workshop ledger',
    'Three names. Six payments for each. Each delivery rehearsed until the memory took. Tags 17 · Sella, 32 · Orrin, 48 · Neve.',
  ],
  [
    'The Imitation Chambers',
    'Match the brass tags and free three captives.',
    'Brass restraints',
    'The clamps fall away. Three people with borrowed memories can finally speak for themselves.',
  ],
  [
    'The Founding Scar',
    'Reveal the wax with your torch. Cut all three bindings.',
    'The sixth place',
    'The stone remembers a transformation. No name marks the sixth place. The new cuts are mortal work.',
  ],
]
export const records = [
  [
    'Publish the instructions',
    'The public archive holds an open copy. Anyone can study the rite, including its dangers.',
  ],
  ['Divide custody', 'The Quest Hall and shelter each keep half. Neither can open the record alone.'],
  ['Destroy the instructions', 'Only the testimony survives. The witnesses hold their own accounts.'],
]
export const people = ['Sella', 'Orrin', 'Neve'],
  tags = [17, 32, 48]
export const key = (x, z) => Math.round(x) + ',' + Math.round(z)
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const yaw = Math.PI * 0.195
export const basis = (x, z) => ({
  x: x * Math.cos(yaw) + z * Math.sin(yaw),
  z: z * Math.cos(yaw) - x * Math.sin(yaw),
})
export const around = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
]
export function random(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export function field(world, start) {
  const cost = new Map([[key(start.x, start.z), 0]]),
    q = [[Math.round(start.x), Math.round(start.z)]]
  for (let i = 0; i < q.length; i++) {
    const [a, b] = q[i]
    for (const [dx, dz] of around) {
      const x = a + dx,
        z = b + dz,
        k = key(x, z)
      if (world.open(x, z) && !cost.has(k)) {
        cost.set(k, cost.get(key(a, b)) + 1)
        q.push([x, z])
      }
    }
  }
  return cost
}
export function validate(w) {
  const costs = field(w, { x: 0, z: 0 })
  const door = w.items.find((o) => o.kind === 'door'),
    stairs = w.items.find((o) => o.kind === 'stairs')
  if (stairs) {
    if (!door || costs.has(key(stairs.x, stairs.z))) return false
    const unlocked = field(
      { ...w, open: (x, z) => (x === door.x && z === door.z) || w.open(x, z) },
      { x: 0, z: 0 },
    )
    if (!unlocked.has(key(stairs.x, stairs.z))) return false
  }
  return (
    w.items.every(
      (o) => o.kind === 'stairs' || around.some(([dx, dz]) => costs.has(key(o.x + dx, o.z + dz))),
    ) && w.spawns.every((o) => costs.has(key(o.x, o.z)))
  )
}
export function generate(depth, seed, home = false) {
  const rng = random(seed + depth * 173),
    pick = (list) => list[Math.floor(rng() * list.length)]
  const tiles = new Map(),
    solid = new Map(),
    rooms = [],
    props = [],
    items = [],
    spawns = [],
    traps = []
  const theme = home ? 0 : depth <= 6 ? depth : pick([1, 2, 3, 4, 5])
  const w = {
    tiles,
    solid,
    rooms,
    props,
    items,
    spawns,
    traps,
    theme,
    seed,
    open: (x, z) => tiles.has(key(x, z)) && !solid.has(key(x, z)),
  }
  function rect(cx, cz, rx, rz, room) {
    for (let x = cx - rx; x <= cx + rx; x++)
      for (let z = cz - rz; z <= cz + rz; z++) tiles.set(key(x, z), { x, z, room })
  }
  function room(x, z) {
    rect(x, z, 5, 5, rooms.length)
    rooms.push({ x, z })
  }
  function prop(kind, x, z, list = props, blocking = true) {
    const o = { kind, x, z }
    list.push(o)
    if (blocking) solid.set(key(x, z), o)
    return o
  }
  const obj = (kind, x, z, block = true) => prop(kind, x, z, items, block)
  const spawn = (kind, x, z) => spawns.push({ kind, x, z })
  room(0, 0)
  if (home) {
    for (let x = -2; x <= 2; x++) prop('threshold', x, -5)
    obj('clerk', 2, -2)
    obj('shelter', 0, -4, false)
    return w
  }
  const side = pick([1, -1]),
    branch = pick([1, -1])
  const mid = 15 * side,
    end = mid + side * pick([14, 16, 18])
  const wing = pick([0, mid]),
    span = pick([14, 16, 18])
  const exit = wing === 0 ? 1 : branch
  const lane = pick([-1, 0, 1])
  rect(side * 8, 0, 4, 1, -1)
  rect((mid + end) / 2, lane, 5, 1, -1)
  rect(wing, (exit * span) / 2, 1, 5, -1)
  room(mid, 0)
  room(wing, exit * span)
  room(end, 0)
  for (const [i, { x, z }] of rooms.entries()) {
    for (const dx of [-3, 3])
      for (const dz of [-3, 3]) {
        if (i === 3 && depth === 6) continue
        if (i === 0 && dx === 3 && dz === 3) continue
        prop(i === 0 || rng() < 0.65 ? 'pillar' : pick(['crate', 'barrel', 'tomb']), x + dx, z + dz)
      }
    for (const dx of [-4, 4]) {
      prop(pick(['barrel', 'crate', 'tomb']), x + dx, z - 4)
      prop('crate', x + dx, z + 4)
      if (i !== 3) prop('barrel', x + dx, z + 3)
    }
    if (i === 1 || i === 2) prop(pick(['pillar', 'tomb']), x + pick([-2, 2]), z + pick([-1, 1]))
    if (i === 0) {
      prop('crate', -4, -3)
      prop('barrel', -4, -2)
      prop('barrel', 4, -3)
      obj('chest', -2, 2)
    }
    if (i === 1) obj('chest', x + 2, z + 3)
    if (i === 2) obj(depth === 3 ? 'armory' : 'key', x, z + exit * 3)
    if (i !== 3 || depth !== 6) {
      const pool =
        theme === 1
          ? ['rat', 'rat', 'slime']
          : theme === 2
            ? ['sentry', 'sentry', 'rat']
            : ['rat', 'sentry', 'slime']
      const spots = [
        [i === 0 ? -1 : -2, i === 0 ? -3 : -2],
        [2, -2],
        [2, 2],
        [-2, 2],
        [0, -3],
        [0, 2],
      ]
      const count = Math.min(
        i === 0 ? 3 : 6,
        (i === 0 ? 2 : 3) + Math.floor(depth / 5) + Math.floor(rng() * 2),
      )
      for (let j = 0; j < count; j++) {
        const [a, b] = spots[j]
        if (i === 0 && j >= 2) continue
        if (i === 3 && j >= 4) continue
        if (w.open(x + a, z + b)) spawn(i === 0 && depth === 1 ? 'rat' : pick(pool), x + a, z + b)
      }
    }
  }
  for (const [x, z] of [
    [side * 7, 0],
    [(mid + end) / 2, lane],
    [wing, (exit * span) / 2],
  ]) {
    traps.push({ x, z, kind: pick(['blade', 'spikes']), t: rng() * 3 })
    spawn(pick(['rat', 'sentry']), x + 1, z + 1)
  }
  if (depth === 6) {
    for (const [x, z] of [
      [-3, -2],
      [3, -2],
      [0, 3],
    ])
      obj('device', end + x, z)
    obj('memory', end, -4)
  } else {
    if (depth === 5) {
      for (let i = 0; i < 3; i++) obj('tag', end + (i - 1) * 3, -2).index = i
    } else if (depth <= 4) obj('clue', end - 2, -2)
    else obj('relic', end - 2, -2)
    obj('door', end, -4)
    obj('stairs', end, -5, false)
    for (const dx of [-1, 1]) prop('gate', end + dx, -5)
  }
  if (depth % 3 === 0) spawn(depth === 6 ? 'keeper' : 'gaoler', end, 0)
  // Move enemies away from story props and each other before validating the layout.
  const occupied = new Set()
  for (const s of spawns) {
    if (!w.open(s.x, s.z) || occupied.has(key(s.x, s.z))) {
      const tile = [...tiles.values()]
        .filter((t) => w.open(t.x, t.z) && !occupied.has(key(t.x, t.z)))
        .sort((a, b) => dist(a, s) - dist(b, s))[0]
      s.x = tile.x
      s.z = tile.z
    }
    occupied.add(key(s.x, s.z))
  }
  if (!validate(w)) throw Error('Unreachable objective in layout ' + seed)
  return w
}
