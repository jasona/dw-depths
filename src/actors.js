import * as T from 'three'
const steel = 0x9fabb4,
  leather = 0x673826,
  boots = 0x38272a,
  gold = 0xd7a04c,
  bone = 0xd3c9a6
export function actor(d, o, g, t, torch) {
  const k = o.kind,
    hero = k === 'hero',
    rat = k === 'rat',
    goo = k === 'slime' || k === 'small',
    skel = k === 'sentry',
    mage = k === 'keeper'
  const swing = hero ? g.swing : null,
    p = swing ? 1 - o.attack / swing.length : 0
  const stride = o.moving ? Math.sin(o.walk) : 0,
    breath = Math.sin(t * 3 + o.x) * 0.017
  const wind = o.wind ? 1 - o.wind / o.duration : 0
  const scale = o.boss ? 1.43 : hero ? 1.12 : 1
  d.push(o.x, 0, o.z, o.face, 0, 0, scale)
  d.shadow(0, 0, 1.76, 1.43)
  d.push(
    0,
    0.59 + (o.roll ? 0.28 : 0) + Math.abs(stride) * 0.05 + breath,
    0,
    0,
    o.roll ? (1 - o.roll / 0.34) * Math.PI * 2 : o.flash ? -0.3 : -wind * 0.16,
  )
  d.push(0, -0.59, 0)
  if (rat) {
    d.add('ball', 0x78504a, 0, 0.29, 0, 0.61, 0.57, 0.91)
    d.add('skirt', 0x674340, 0, 0.31, 0.44, 0.46, 0.52, 0.45, 0, 1.55)
    d.add('ball', 0xca6e68, 0, 0.31, 0.68, 0.17, 0.12, 0.14)
    for (const s of [-1, 1]) {
      d.add('ball', 0xbc7364, s * 0.19, 0.54, 0.29, 0.238, 0.24, 0.11)
      d.lit('gem', 0xff5d28, s * 0.155, 0.394, 0.52, 0.082, 0.082, 0.082)
      for (const j of [-1, 1])
        d.add('ball', boots, s * 0.23, 0.115, j * 0.22 + stride * s * j * 0.097, 0.19, 0.16, 0.23)
    }
    for (let i = 0; i < 8; i++)
      d.add(
        'ball',
        0xb67366,
        Math.sin(i * 0.47 + t * 6) * i * 0.022,
        0.12,
        -0.39 - i * 0.09,
        0.086,
        0.091,
        0.154,
      )
  } else if (goo) {
    const size = k === 'small' ? 0.56 : 1,
      y = Math.max(0, stride) * 0.46
    d.push(0, y, 0, 0, 0, 0, size)
    d.add('ball', 0x579874, 0, 0.32, 0, 1, 0.87 + breath * 6, 1)
    d.add('ball', 0x75b397, 0, 0.58, -0.06, 0.69, 0.51, 0.69)
    for (const s of [-1, 1]) d.lit('box', 0xe8fd79, s * 0.148, 0.47, 0.409, 0.063, 0.108, 0.06)
    d.pop()
  } else {
    const robe = hero ? 0x176572 : mage ? 0x72243b : 0x3e394a
    const plate = hero ? 0x74858a : skel ? bone : 0x555465
    for (const s of [-1, 1]) {
      d.push(s * 0.124, 0.52, 0, 0, stride * s * 0.72)
      d.add('rod', skel ? bone : boots, 0, -0.23, 0, skel ? 0.087 : 0.164, 0.46, 0.16)
      d.box(skel ? bone : leather, 0, -0.393, 0.038, 0.182, 0.2, 0.23)
      d.box(skel ? bone : boots, 0, -0.476, 0.051, 0.196, 0.079, 0.27)
      d.pop()
    }
    d.add('skirt', robe, 0, 0.56, 0, 0.59, 0.34, 0.41)
    d.add('skirt', plate, 0, 0.813, 0, 0.592, 0.469, 0.4, 0, Math.PI)
    if (skel) for (let i = 0; i < 3; i++) d.box(boots, 0, 0.75 + i * 0.08, 0.19, 0.29, 0.036, 0.025)
    d.add('rod', boots, 0, 0.673, 0, 0.549, 0.116, 0.44)
    d.box(gold, 0, 0.672, 0.221, 0.122, 0.093, 0.039)
    if (hero || mage) {
      for (let i = -3; i <= 3; i++) {
        const y = Math.cos(i * 2) * 0.049
        d.box(
          i % 2 ? robe : hero ? 0x174b5c : 0x541934,
          i * 0.088,
          0.687 + y,
          -0.274,
          0.101,
          0.88,
          0.074,
          0,
          0.245 + stride * 0.09,
          i * 0.04,
        )
        d.box(gold, i * 0.088, 0.292 + y, -0.379, 0.092, 0.034, 0.064)
      }
      d.box(leather, 0.045, 0.862, 0.217, 0.093, 0.474, 0.046, 0, 0, 0.69)
    }
    d.add('ball', skel ? bone : robe, 0, 1.04, 0, 0.701, 0.264, 0.544)
    d.add('ball', skel ? bone : robe, 0, 1.262, -0.034, 0.618, 0.679, 0.623)
    if (hero || mage) {
      d.add('skirt', robe, 0, 1.327, -0.026, 0.682, 0.469, 0.644)
      d.add('ball', 0x111822, 0, 1.237, 0.182, 0.441, 0.406, 0.262)
      for (const s of [-1, 1]) d.box(gold, s * 0.186, 1.361, 0.254, 0.026, 0.311, 0.04, 0, -0.32, s * 0.62)
      d.box(robe, 0, 1.117, 0.288, 0.413, 0.138, 0.103)
      d.add('gem', gold, 0, 1.028, 0.291, 0.137, 0.161, 0.069)
    } else {
      d.box(skel ? bone : plate, 0, 1.19, 0.099, 0.388, 0.326, 0.344)
      if (!skel) d.box(boots, 0, 1.27, 0.284, 0.36, 0.094, 0.034)
      d.box(black, 0, 1.136, 0.275, 0.23, 0.048, 0.024)
    }
    for (const s of [-1, 1]) {
      d.lit('box', hero ? 0xffde93 : 0xff592f, s * 0.093, 1.276, 0.312, 0.067, 0.039, 0.035)
      d.add('ball', plate, s * 0.338, 0.962, 0, 0.311, 0.322, 0.37)
      d.add('rod', skel ? boots : gold, s * 0.34, 0.931, 0, 0.325, 0.046, 0.364)
      const flame = hero && s === -1
      const angle = flame
        ? swing?.stage === 3
          ? 2.48 * Math.sin(p * Math.PI)
          : 0
        : swing && swing.stage !== 3
          ? (swing.stage === 1 ? -1 : 1) * (1.19 - 3.22 * p)
          : wind * 0.85
      d.push(s * 0.339, 0.93, 0, angle)
      const lift = flame ? 0.19 + stride * 0.057 : -0.16 + wind * 0.42
      d.box(skel ? bone : boots, s * 0.063, lift * 0.45, 0.166, 0.142, 0.163, 0.424, 0, -lift * 2)
      d.add('ball', leather, s * 0.13, lift, 0.349, 0.19, 0.21, 0.201)
      d.push(
        s * 0.13,
        lift,
        0.352,
        0,
        flame ? -0.14 : hero ? -0.18 + (swing?.stage === 2 ? 1.98 * p : 1.24 * Math.sin(p * Math.PI)) : 0.4,
        hero && s === 1 ? -0.82 : -s * 0.39,
      )
      if (flame) {
        d.add('rod', leather, 0, 0.172, 0, 0.077, 0.748, 0.077)
        d.add('skirt', boots, 0, 0.54, 0, 0.187, 0.223, 0.187, 0, Math.PI)
        d.add('rod', gold, 0, 0.591, 0, 0.199, 0.046, 0.199)
        torch.position.set(-0.05, 0.83, 0.11).applyMatrix4(d.stack[d.level])
      } else if (s === 1) {
        if (mage) {
          d.add('rod', gold, 0, 0.26, 0, 0.082, 1.68, 0.082)
          d.lit('gem', 0xee4c2a, 0, 1.11, 0, 0.25, 0.443, 0.25)
        } else if (k === 'gaoler') {
          for (let i = 0; i < 8; i++) d.add('ball', steel, 0, 0.09 * i, 0, 0.078, 0.122, 0.078)
          d.add('ball', boots, 0, 0.84, 0, 0.39, 0.39, 0.39)
        } else {
          d.box(gold, 0, 0.156, 0, 0.462, 0.087, 0.1)
          d.add('gem', gold, 0, -0.165, 0, 0.131, 0.16, 0.131)
          d.box(0xdcecff, 0, 0.659, 0, 0.142, 0.898, 0.078)
          d.lit('box', 0xcfeaff, 0.057, 0.659, 0.035, 0.021, 0.898, 0.026)
          d.add('cone', steel, 0, 1.21, 0, 0.156, 0.25, 0.085)
        }
      } else if (skel) {
        d.add('rod', iron, 0, 0, 0.073, 0.67, 0.159, 0.67, 0, Math.PI / 2)
        d.add('rod', gold, 0, 0, 0.181, 0.232, 0.078, 0.232, 0, Math.PI / 2)
      }
      d.pop()
      d.pop()
    }
  }
  if (o.flash) d.halo(0, 0.83, 0.26, 2.5, 0xffffff)
  d.pop()
  d.pop()
  d.pop()
  if (swing && p > 0.17 && p < 0.8) {
    const a = swing.stage === 1 ? -1 : 1,
      r = [1.73, 1.9, 2.1, 1.9][swing.stage]
    d.push(o.x, 0, o.z, o.face)
    for (let i = 0; i < 18; i++) {
      const ang = (p * 4.55 - 1.64 - i * 0.063) * a
      d.lit(
        'box',
        swing.stage === 3 ? 0xff8722 : i < 7 ? 0xfff3c1 : 0xc6a064,
        Math.sin(ang) * r,
        0.77 + ang * 0.19,
        Math.cos(ang) * r,
        0.142,
        0.07 - i * 0.0036,
        0.038,
        ang,
      )
    }
    d.pop()
  }
}
const black = 0x191923,
  iron = 0x495261
