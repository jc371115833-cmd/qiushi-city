import { V, mix, lerp, smooth, weight } from './geometry.mjs'

const { cos, sin, PI } = Math
const XYZ = p => p.toArray()

function hand(body, f, side) {
  const { c, b, fingers, arm, palmScale: k, sign } = side
  const { palette: p, skinShadow } = f
  const wrist = arm('hand'), axis = c.clone().sub(b).normalize()
  const far = c.clone().add(V(sign * .061, -.06, .026).multiplyScalar(k))
  const center = c.clone().lerp(far, .56)
  const warm = (point, u, v) => mix(p.skin, skinShadow, .43 * v ** 2)
  body.strand([[...XYZ(c.clone().addScaledVector(axis, -.047 * k)), .027 * k, .03 * k],
    [...XYZ(c), .022 * k, .028 * k], [...XYZ(center), .023 * k, .041 * k],
    [...XYZ(far), .018 * k, .039 * k], [...XYZ(far.clone().addScaledVector(axis, .012 * k)), .01 * k, .032 * k]],
  0, warm, wrist, { sides: 12, steps: 8 })
  for (const { points, links, thumb } of fingers) {
    const r = (thumb ? .0128 : .0097) * k
    const tip = points[3].clone().lerp(points[2], -.22)
    const path = points.map((point, i) => [...XYZ(point), r * [1.07, 1, .943, .8][i]])
    path.push([...XYZ(tip), r * .13])
    body.strand(path, 0, warm, (q, u, v) => {
      const t = v * 4
      if (t < .28) return weight(wrist, links[0], smooth((t + .24) / .52))
      if (t < 1.5) return weight(links[0], links[1], smooth((t - .59) / .82))
      return weight(links[1], links[2], smooth((t - 1.6) / .8))
    }, { sides: 6, steps: 8, front: [sign, 0, .25] })
  }
}

function sleeve(body, f, side) {
  const { a, b, c, sign, arm } = side
  const { key, palette: p, girth } = f
  const blue = key === 'deepseek', mint = key === 'chatgpt'
  const cloth = mint ? p.paper : p.coat
  const shade = mix(cloth, p.dark, .27)
  const center = t => t < 1 ? a.clone().lerp(b, t) : b.clone().lerp(c, t - 1)
  const link = t => t < .23
    ? weight(arm('clavicle'), arm('upperarm'), smooth((t + .158) / .388))
    : weight(arm('upperarm'), arm('lowerarm'), smooth((t - .769) / .46))
  // Separate cuffs are tight against the wrist even when the elbow bends.
  const at = t => center(t).toArray()
  const band = blue || mint ? [
    [.268, .073, cloth], [.28, .073, p.dark], [.315, .073, p.dark], [.328, .073, cloth],
    [.412, .071, cloth], [.422, .071, p.accent], [.494, .07, p.accent],
    [.52, .07, blue ? p.paper : p.light], [.546, .07, p.accent], [.579, .069, p.accent],
    [.59, .068, cloth], [.636, .065, cloth], [.647, .065, p.accent], [.661, .065, p.accent],
    [.674, .064, cloth],
  ] : [[.258, .071], [.452, .067], [.638, .062]]
  const cuff = mint ? p.coat : p.dark
  const sleeve = [
    [-.18, .01], [-.12, .038], [-.04, .055], [.06, .065], [.142, .071], ...band,
    [.797, .066], [.94, .059], [1.02, .064],
    [1.15, .061], [1.28, .066], [1.46, .061], [1.61, .059], [1.73, .055],
    [1.797, .061], [1.829, .047], [1.843, .044, cuff], [1.873, .044, cuff],
    [1.899, .044, blue ? p.light : p.trim], [1.926, .044, cuff], [1.949, .04, cuff], [1.951, .022, cuff],
  ]
  // Fit at the shoulder, leave a little volume in the rolled forearm
  // and keep the original cuffs where the glove sockets meet the wrist.
  const width = t => f.mini ? 1 : 1 - .119 * smooth((t + .13) * 2.35) * smooth((1.852 - t) * 2.2)
  body.strand(sleeve.map(([t, r]) => [...at(t), r * girth * width(t)]), 0, (q, u, v) => {
    const j = Math.round(v * (sleeve.length - 1))
    const [t, , ink] = sleeve[j]
    if (ink) return ink
    return mix(cloth, shade, .26 + .17 * cos(u * PI * 2) + ([.94, 1.15, 1.73, 1.829].includes(t) ? .42 : 0))
  }, (q, u, v) => link(sleeve[Math.round(v * (sleeve.length - 1))][0]),
  { sides: 14, steps: sleeve.length - 1 })
  if (!blue && !mint) {
    const patch = center(.39).addScaledVector(V(sign, .91, .85).normalize(), .063 * girth * width(.39))
    body.oval(XYZ(patch), [.02 * girth, .037 * girth, .042 * girth], p.paper, arm('upperarm'), 14, 7, sign * .78)
    body.oval(XYZ(patch.clone().addScaledVector(V(sign, 1, 1), .011)),
      [.014 * girth, .022 * girth, .025 * girth], p.accent, arm('upperarm'), 11, 6, sign * .78)
  }
  hand(body, f, side)
}

function shoe(body, f, side) {
  const { arm, sign } = side, { bones, palette: p, mini, key, ankle } = f
  const foot = arm('foot'), ball = arm('ball'), heel = bones[foot]
  const autumn = key === 'claude', scale = mini ? .902 : 1, k = ankle / .078
  const point = (x, y, z) => V(heel.x + x * scale + sign * .087 * z, y * k, z * scale)
  const support = (q) => weight(foot, ball, smooth((q.z / scale - .08) / .069))
  const sole = [
    [0, .047, .103, .044], [.006, .055, .12, .047], [.017, .057, .125, .051],
    [.033, .057, .124, .05], [.039, .056, .121, .05], [.045, .055, .12, .05],
  ]
  const leather = [
    [.042, .054, .12, .05], [.053, .055, .12, .05], [.065, .052, .116, .048],
    [.079, .05, .102, .036], [.093, .048, .081, .018], [.114, .046, .061, .001],
    [.131, .047, .056, -.004], [.141, .047, .053, -.005], [.142, .034, .048, -.005],
  ]
  const relief = (q, a, j) => {
    const x = q.x * (1 + .098 * cos(a) + .058 * sin(2 * a))
    q.copy(point(x, q.y, q.z))
  }
  body.loft(sole, (q, a, i) => [p.dark, p.dark, p.paper, p.paper, p.accent, p.accent][i], support, 20, relief)
  body.loft(leather, (q, a, i) => {
    if (i >= 6) return i === 6 ? p.dark : p.trim
    return mix(p.shoe, p.accent, .6 * smooth((q.y - .068 * k) * 26) * Math.max(.12, -cos(a)))
  }, support, 20, relief)
  // A closed outsole also reads from below when jumping or flying.
  body.patch(18, 1, (u, v) => {
    const a = u * PI * 2
    const q = point(v * sin(a) * .05, .001, .044 + .111 * v * cos(a))
    return [q, p.dark, support(q)]
  })
  const top = p.paper
  for (let j = 0; j < 3; j++) {
    const y = .084 + j * .012, z = .114 - j * .019
    body.strand([[-.032, y - .005, z - .015], [0, y + .005, z + .002], [.032, y - .005, z - .015]]
      .map(row => point(...row).toArray()), .0041 * scale, autumn ? p.light : top, support, { sides: 5, steps: 5 })
  }
  body.strand([[.046, .052, -.012], [.054, .064, .041], [.056, .057, .092]]
    .map(([x, y, z]) => point(x * sign, y, z).toArray()), .007 * scale, autumn ? p.trim : p.accent, support,
  { front: [sign, 0, 0], sides: 6, steps: 5 })
}

function leg(body, f, side) {
  const { arm, sign } = side, { bones, girth, palette: p, key } = f
  const thigh = arm('thigh'), calf = arm('calf'), foot = arm('foot')
  const knee = bones[calf], origin = bones[foot]
  const blue = key === 'deepseek', mint = key === 'chatgpt'
  const stocking = blue ? 0x202f4a : mint ? 0x294446 : 0x643e3c
  const link = q => weight(calf, thigh, smooth((q.y - knee.y) / (f.mini ? .079 : .122) + .5))
  // Lower and upper legs meet at t=1. Style stripes follow the leg taper
  // and do not need separate geometry or material slots.
  const path = [
    [-.024, .032], [.117, .035], [.18, .038], [.28, .042], [.49, .054], [.68, .058],
    [.79, .053], [.817, .053], [.84, .053], [.859, .055], [.91, .051], [1, .052],
    [1.126, .051], [1.34, .059], [1.51, .066], [1.707, .071], [1.908, .072], [2.075, .067],
  ]
  const rings = path.map(([t, r]) => {
    const q = t < 1 ? origin.clone().lerp(knee, t) : knee.clone().lerp(bones[thigh], t - 1)
    const rear = .01 * sin(t * PI) - .01 * smooth(t - 1)
    return [q.y, r * girth, 1.078 * r * girth, q.z - rear, q.x]
  })
  body.loft(rings, (q, a, i) => {
    const sock = i < 7 ? p.sock : i === 7 ? p.trim : i <= 9 ? p.dark : stocking
    return mix(sock, p.dark, .19 * smooth(sign * sin(-a) + .16))
  }, link, 14)
  shoe(body, f, side)
}

export function limbs(body, f) {
  for (const side of f.sides) {
    sleeve(body, f, side)
    leg(body, f, side)
  }
}
