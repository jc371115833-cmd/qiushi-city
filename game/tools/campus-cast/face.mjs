import { V, clamp, lerp, mix, smooth } from './geometry.mjs'

// The face, lids, iris and lashes all use the same curved reference so
// a three-quarter view has real depth and blinking does not pierce the skin.
const profile = [
  [-1.01, .016, .028, .34], [-.98, .18, .21, .328], [-.897, .39, .425, .232],
  [-.76, .61, .598, .115], [-.63, .746, .701, .065], [-.505, .819, .779, .023],
  [-.36, .875, .839, -.01], [-.195, .907, .869, -.034], [-.061, .923, .882, -.032],
  [.16, .941, .906, -.031], [.42, .907, .893, -.053], [.67, .824, .813, -.077],
  [.88, .662, .659, -.095], [1.02, .453, .438, -.11], [1.095, .215, .215, -.11],
  [1.118, .016, .018, -.11],
]
function shape(y, mini) {
  let i = 1
  while (i + 1 < profile.length && y > profile[i][0]) i++
  const [bottom, x, z, c] = profile[i - 1]
  const [top, w, d, center] = profile[i]
  const t = clamp((y - bottom) / (top - bottom))
  const round = mini ? 1 + .058 * smooth((-y - .11) * 3) : 1
  return [lerp(x, w, t) * round, lerp(z, d, t), lerp(c, center, t)]
}
const spot = (x, y, w, h) => Math.exp(-((x / w) ** 2 + (y / h) ** 2))

export function sculptFace(body, lids, f) {
  const { palette: p, mini, face, eyeX, eyeY, key } = f
  const cheek = mini ? 0xff998a : 0xfe9b8c
  const nose = (x, y) => (mini ? .052 : .088) * spot(x, y + .389, .115, .105)
    + .039 * spot(x, y + .254, .092, .18) + .016 * spot(x, y + .621, .21, .06)
  const front = (x, y) => {
    const [w, d, c] = shape(y, mini)
    const r = Math.min(1, (x / w) ** 2)
    return c + d * Math.sqrt(1 - r) * (1 + .274 * r) + nose(x, y)
  }
  body.space(face)
  body.patch(56, 36, (u, v) => {
    const a = u * Math.PI * 2, y = lerp(-1.01, 1.118, v)
    const [w, d, c] = shape(y, mini)
    const s = Math.sin(a), q = Math.cos(a)
    const x = w * s, z = q > 0 ? front(x, y) : c + d * q
    const blush = spot(Math.abs(x) - .49, y + .39, .241, .137)
    const shadow = Math.max(smooth((.55 - q) * 1.77) * .63, smooth((y - .02) * 2.25) * .52,
      .35 * smooth((-y - .72) * 3.5), .19 * spot(Math.abs(x) - eyeX, y - .064, .3, .16))
    const ink = mix(p.skin, 0xc37466, shadow)
    if (q > 0) ink.lerp(mix(cheek, p.skin, 0), .69 * blush + .44 * spot(x, y + .43, .105, .078))
    return [V(x, y, z), ink, 'head']
  })
  for (const sign of [-1, 1]) {
    body.oval([sign * .888, -.34, -.018], [.124, .191, .094], p.skin, 'head', 12, 8, sign * -.26)
    body.oval([sign * .925, -.335, .035], [.078, .128, .061], 0xf3a893, 'head', 12, 6, sign * -.26)
    const brow = key === 'deepseek' ? .245 : .28
    const line = (u, y) => {
      const x = sign * (eyeX + u)
      return [x, y, front(x, y) + .025]
    }
    body.strand([[-.226, .004, .009], [-.14, .047, .027], [.009, .069, .028], [.14, .067, .02], [.268, .029, .001]]
      .map(([x, y, r]) => [...line(x, eyeY + y + brow), r, r * .48]), 0, mix(p.lashes, p.hair[1], .42), 'head')
    if (key === 'claude') {
      for (const [u, y] of [[.008, -.406], [.093, -.369], [.177, -.403], [.137, -.454]])
        body.oval(line(u, y), [.013, .012, .006], 0xcf7e60, 'head', 7, 4)
    }
    for (let i = 0; i < 3; i++) {
      const u = .076 + i * .061
      body.strand([[...line(u - .011, -.49), .003], [...line(u + .013, -.444), .008], [...line(u + .025, -.422), .002]],
        .008, key === 'claude' ? 0xf69774 : 0xef9788, 'head', { sides: 4, steps: 3 })
    }
    eye(lids, f, sign, front)
  }
  const lips = key === 'claude' ? .165 : key === 'deepseek' ? .127 : .141
  const smile = key === 'claude' ? .06 : .039
  const along = (y, amplitude, offset = 0) => [-1, -.66, -.29, 0, .3, .68, 1].map(t => {
    const x = t * lips
    const h = y + t * t * amplitude + t * offset
    return [x, h, front(x, h) + .021, .016 - .01 * Math.abs(t)]
  })
  if (key === 'claude') {
    body.patch(18, 6, (u, v) => {
      const t = u * 2 - 1, x = t * lips
      const y = lerp(-.702 + t * t * .124, -.596 + t * t * .018, v)
      return [V(x, y, front(x, y) + .024), [0xa5383e, 0xfa8073, 0xd35357, 0x8b2935, 0x852b39, 0xffedcd, 0x9a343f][Math.round(v * 6)], 'head']
    }, false)
  } else {
    body.strand(along(-.624, smile, key === 'deepseek' ? -.012 : 0), .014, 0x963e48, 'head', { sides: 6, steps: 10 })
    body.oval([0, -.682, front(0, -.682) + .012], [.05, .011, .008], 0xffeed4, 'head', 12, 4)
  }
  body.oval([-.018, -.373, front(-.018, -.373) + .004], [.022, .012, .006], 0xffebd0, 'head', 10, 5)
  if (key === 'chatgpt') readingGlasses(body, f)
  body.space()
}

// Fine wire rims follow the cheeks; transparent lenses would sort badly
// against water and lit windows, so the glints sit on the metal itself.
function readingGlasses(body, { eyeX, eyeY, mini, palette }) {
  const gold = 0xda9346, ink = palette.dark
  const rx = mini ? .343 : .327, ry = mini ? .303 : .277
  for (const s of [1, -1]) {
    const points = []
    for (let i = 0; i <= 20; i++) {
      const a = i * Math.PI / 10
      const x = eyeX + rx * Math.sin(a)
      points.push([s * x, eyeY - .021 + ry * Math.cos(a), 1.019 - x * .112])
    }
    body.strand(points, .014, (q, u, v) => mix(gold, ink, smooth((Math.cos(v * Math.PI * 2) + .33) * 1.4)),
      'head', { sides: 6, steps: 32 })
    const corner = eyeX + rx
    body.strand([[s * corner, eyeY + .02, .939], [s * .879, eyeY + .046, .818],
      [s * .96, eyeY + .055, .264]], .018, ink, 'head', { front: [s, 0, 0], sides: 6, steps: 7 })
    body.oval([s * (corner + .012), eyeY + .032, .941], [.036, .025, .02], palette.trim, 'head', 9, 5)
    body.strand([[s * .49, eyeY - ry * .98, .98], [s * .535, eyeY - ry * .92, .979],
      [s * .578, eyeY - ry * .85, .976]], .009, 0xfff5cf, 'head', { sides: 5, steps: 4 })
  }
  body.strand([[-.092, eyeY + .007, 1.004], [0, eyeY + .044, 1.025], [.092, eyeY + .007, 1.004]],
    .014, gold, 'head', { sides: 6, steps: 8 })
}

function eye(mesh, f, sign, front) {
  const { key, palette: p, eyeX, eyeY, mini, size, face } = f
  const w = mini ? .258 : .233, h = (mini ? .225 : .19) * (key === 'deepseek' ? .878 : 1)
  const slope = key === 'deepseek' ? .047 : key === 'chatgpt' ? .019 : .004
  const top = t => .905 * h * Math.sqrt(Math.max(0, 1 - t * t)) + slope * t + .008
  const bottom = t => -.77 * h * Math.pow(Math.max(0, 1 - t * t), .72) + slope * t - .003
  function vertex(t, y, depth, ink, lid = 0) {
    const x = sign * (eyeX + t * w), Y = eyeY + y
    const z = front(x, Y) + depth
    const target = eyeY - .054 + t * t * .063 + slope * t + lid
    const toZ = front(x, target) + depth
    return [face(x, Y, z), ink, 'head', { side: sign > 0 ? 0 : 1, delta: V(0, target - Y, toZ - z).multiplyScalar(size) }]
  }
  function strip(range, n, m, paint) {
    mesh.patch(n, m, (u, v) => paint(lerp(range[0], range[1], u), v), false, sign < 0)
  }
  strip([-1, 1], 24, 5, (t, v) => vertex(t, lerp(bottom(t), top(t), v), .016,
    mix(0xfffcf7, 0xbfaaba, .79 * v ** 5 + .12 * t * t)))
  // A deeper limbal ring, an illuminated lower arc and an elliptical pupil.
  // Clip the iris to the painted upper eyelid instead of using protruding orbs.
  const iris = mini ? .758 : .703
  function disc(offset, y, width, d, depth, paint, segments = 18, layers = 10) {
    strip([-1, 1], segments, layers, (k, v) => {
      const t = offset + k * width, radius = d * Math.sqrt(Math.max(0, 1 - k * k))
      const delta = y + (v * 2 - 1) * radius
      const dy = Math.min(top(t), Math.max(bottom(t), delta))
      return vertex(t, dy, depth, typeof paint === 'function' ? paint(k, (delta - y) / d) : paint)
    })
  }
  const [deep, mid, flare] = p.eyes
  disc(-.034, .02, iris, h * .99, .025, (x, y) => {
    const r = Math.sqrt(x * x + y * y)
    const fill = mix(mid, deep, smooth(y * 1.1 + .46))
    fill.lerp(mix(flare, mid, 0), .91 * smooth(-y * 1.8 - .31))
    return fill.lerp(mix(deep, 0x150f20, .3), smooth((r - .79) * 5.8))
  }, 30, 16)
  disc(-.028, .018, iris * .399, h * .635, .035, mix(deep, 0x100b25, .41))
  disc(-.034, -h * .41, .216, .018, .041, mix(mid, flare, .62), 12, 5)
  disc(-.034 - sign * .235, h * .427, .187, h * .213, .048, 0xffffff, 14, 6)
  disc(-.034 + sign * .248, -h * .238, .084, h * .102, .049, 0xfffded, 9, 4)
  disc(-.034 + sign * .35, h * .21, .064, h * .083, .049, flare, 8, 4)
  strip([-.98, 1.264], 32, 2, (t, v) => {
    const k = clamp((t + .93) * .86), end = smooth((1.264 - t) * 3.15)
    const line = t < .76 ? top(t) - .012 : top(.76) - .012 - (t - .76) * .044
    const thickness = (.012 + .034 * k) * end
    return vertex(t, line + (v - .31) * thickness - .059 * smooth((t - .81) * 5.6) * (1 - v) * end,
      .057, p.lashes, (v - .5) * thickness)
  })
  strip([.85, 1.175], 7, 1, (t, v) => {
    const amount = (t - .85) / .325
    return vertex(t, top(.8) + amount * .089 + (v - .5) * .056 * (1 - amount), .054, p.lashes, (v - .5) * .015)
  })
  strip([-.7, 1], 24, 1, (t, v) => vertex(t, bottom(t) - (1 - v) * (.003 + .013 * smooth(t)),
    .021, mix(p.lashes, 0xcf7562, .51), 0))
}
