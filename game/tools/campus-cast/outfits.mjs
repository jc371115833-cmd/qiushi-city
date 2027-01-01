import { lerp, mix, smooth, weight } from './geometry.mjs'

const { cos, sin } = Math
const chest = 'spine_03'
function spine(q) {
  if (q.y < .969) return weight('pelvis', 'spine_01', smooth((q.y - .875) / .094))
  if (q.y < 1.056) return weight('spine_01', 'spine_02', smooth((q.y - .969) / .087))
  return weight('spine_02', chest, smooth((q.y - 1.056) / .114))
}

function collar(body, f) {
  const { palette: p, key, mini } = f
  const blue = key === 'deepseek', mint = key === 'chatgpt'
  const top = mini ? 1.531 : 1.484
  body.loft([[1.303, .069, .076, -.012], [1.377, .053, .053, -.009],
    [1.421, .052, .049, -.004], [top, .066, .062]],
  (q, a, j) => [p.skin, p.skin, f.skinShadow, f.skinShadow][j],
  q => weight('neck_01', 'head', smooth((q.y - 1.369) / .114)), 18)
  const knit = blue ? p.dark : mint ? p.coat : p.accent
  body.loft([[1.302, .091, .084], [1.341, .083, .088], [1.35, .081, .086],
    [1.352, .081, .086], [1.357, .081, .086], [1.359, .081, .086], [1.369, .078, .079],
    [1.371, .048, .051]],
  (q, a, j) => j === 3 || j === 4 ? p.trim : knit, chest, 24)
  const accent = blue ? p.accent : mint ? p.light : p.paper
  for (const s of [-1, 1]) {
    // Turned lapels and a folded neckerchief. The two tips are pinned
    // down to the tunic so the bow stays in place during a forward bend.
    const lapel = blue ? p.dark : p.paper
    body.strand([[s * .068, 1.35, .006, .034, .016], [s * .097, 1.322, .067, .044, .016],
      [s * .091, 1.276, .114, .045, .016], [s * .054, 1.238, .137, .028, .013],
      [s * .016, 1.202, .138, .016, .009]],
    0, lapel, chest, { steps: 14, sides: 10 })
    body.strand([[s * .108, 1.343, .044], [s * .127, 1.307, .096],
      [s * .115, 1.267, .128], [s * .068, 1.217, .155]],
    .004, blue ? p.light : p.trim, chest)
    body.strand([[s * .004, 1.21, .159, .018, .012], [s * .044, 1.224, .151, .029, .022],
      [s * .081, 1.227, .15, .032, .019], [s * .086, 1.225, .145, .014, .012]],
    .019, accent, chest, { steps: 8 })
    body.strand([[s * .006, 1.208, .158, .011, .007], [s * .026, 1.147, .156, .023, .008],
      [s * .042, 1.106, .145, .016, .008], [s * .054, 1.075 + s * .019, .131, .004, .004]],
    0, blue ? p.accent : mint ? p.light : p.dark, spine, { steps: 8 })
  }
  body.oval([0, 1.211, .171], [.023, .027, .016], p.trim, chest, 12, 8)
  body.oval([0, 1.211, .185], [.013, .016, .006], mint ? p.coat : p.light, chest, 10, 6)
}

function hem(body, f) {
  const { key, palette: p } = f
  const blue = key === 'deepseek', mint = key === 'chatgpt'
  // Two opaque cuffed trouser legs move independently. The outside
  // panels follow the thigh on that side and fold at the waist.
  for (const sign of [1, -1]) {
    const x = .085 * sign, thigh = sign > 0 ? 'thigh_l' : 'thigh_r'
    const color = mint ? p.dark : mix(p.dark, p.accent, .083)
    body.loft([[.592, .065, .072, 0, x], [.604, .079, .084, 0, x], [.627, .08, .087, 0, x],
      [.667, .078, .084, 0, x], [.748, .078, .085, 0, x], [.845, .077, .081, 0, x * .94],
      [.913, .071, .081, 0, x * .82], [.934, .038, .056, 0, x * .82]],
    (q, a, i) => i === 1 && mint ? p.accent : color,
    q => weight(thigh, 'pelvis', smooth((q.y - .767) / .112)), 18)
  }
  const hem = mint ? .635 : blue ? .54 : .563
  // Fine contrast piping and box pleats inspired by folded paper.
  const layers = [
    [hem, .239, .188], [hem + .009, .241, .191], [hem + .023, .241, .19],
    [hem + .029, .24, .189], [hem + .041, .239, .188], [hem + .048, .238, .186],
    [hem + .062, .236, .184], [lerp(hem, .862, .495), .215, .161], [.811, .192, .148],
    [.864, .168, .123], [.942, .149, .105], [.953, .141, .103],
  ]
  const lap = (q, a) => {
    const bend = smooth((.874 - q.y) / .14)
    if (bend === 0) return 'pelvis'
    const l = smooth(.5 + .701 * sin(a))
    const front = smooth(.5 + .84 * cos(a))
    const panels = [['pleat_front_l', l * front], ['pleat_front_r', (1 - l) * front],
      ['pleat_back_l', l * (1 - front)], ['pleat_back_r', (1 - l) * (1 - front)]]
    return [...panels.filter(([, w]) => w > 0).map(([name, w]) => [name, w * bend]), ['pelvis', 1 - bend]]
  }
  body.loft(layers, (q, a, j) => {
    const ridge = .5 + .5 * cos(a * 14)
    const cloth = blue ? mix(p.dark, p.accent, .17) : mint ? p.coat : mix(p.dark, p.accent, .39)
    if (j === 2 || j === 3) return blue ? p.light : p.trim
    if (j === 5) return mint ? p.accent : p.paper
    if (mint && cos(a) > .66) return p.dark
    if (!blue && !mint && j > 5) {
      const panel = Math.round(a * 28 / Math.PI)
      if (panel % 7 === 0) return mix(p.accent, p.trim, .31)
      if (panel % 7 === 1) return p.accent
      if (j === 7) return mix(p.accent, p.coat, .28)
    }
    return mix(cloth, p.dark, .73 * ridge)
  }, lap, 56, (q, a, j) => {
    const fold = (1 - cos(a * 14)) * (blue ? .009 : .005) * (1 - smooth((q.y - .716) / .151))
    q.x += fold * sin(a)
    q.z += fold * cos(a)
    // Allow the hands to swing outside the cloth when standing at ease.
    q.x *= 1 - .129 * smooth((.813 - q.y) * 12)
    if (mint) {
      q.y += .055 * smooth((cos(a) - .29) * 1.48) * smooth((.875 - q.y) * 6)
      q.x *= 1 - .059 * smooth((.89 - q.y) * 7)
      q.z *= .93
    }
    if (j < 7) q.y += .007 * sin(a * 4)
  })
}

function jacket(body, f) {
  const { key, palette: p } = f
  const blue = key === 'deepseek', mint = key === 'chatgpt'
  const rings = [
    [.841, .171, .126], [.852, .174, .13], [.879, .172, .13], [.894, .167, .128],
    [.911, .182, .137], [.959, .174, .131], [1.027, .158, .115], [1.096, .165, .117],
    [1.163, .181, .127], [1.224, .188, .123], [1.276, .19, .108],
    [1.319, .18, .079, -.007], [1.346, .136, .066, -.009], [1.357, .056, .056, -.008],
  ]
  body.loft(rings, (q, a, j) => {
    if (j < 4) return [p.dark, p.dark, p.accent, p.dark][j]
    if (blue && cos(a) < -.58 && q.y > 1.09) return p.dark
    const fold = .011 + .063 * (1 + cos(13 * a + q.y * 17))
    return mix(p.coat, mix(p.dark, p.coat, .3), fold + (j === 4 ? .23 : 0))
  }, spine, 36, (q, a) => {
    const t = smooth((1.139 - q.y) * 7)
    q.x += t * .005 * sin(17 * a)
    q.z += t * .004 * cos(16 * a + q.y * 10)
  })
  if (blue) {
    for (let i = 0; i < 2; i++) {
      const h = 1.11 + .024 * i
      body.strand([[-.162, h + .079, -.079], [-.128, h, -.104], [0, h - .016, -.136],
        [.128, h, -.104], [.162, h + .079, -.079]], .005, i ? p.accent : p.paper, chest, { front: [0, 0, -1] })
    }
  }
  for (const s of [-1, 1]) {
    const outer = s * .128
    body.strand([[s * .089, 1.038, .109], [outer, 1.011, .086], [s * .153, .959, .068]],
      .009, blue ? p.accent : mint ? p.light : p.paper, spine)
    if (mint) {
      body.strand([[s * .119, 1.33, -.022, .029, .017], [s * .145, 1.31, .058, .03, .014],
        [s * .142, 1.228, .102, .028, .015], [s * .115, 1.137, .117, .028, .012],
        [s * .093, 1.063, .11, .026, .013]], 0, p.dark, spine, { steps: 13 })
      body.oval([s * .115, 1.145, .13], [.014, .016, .008], p.trim, chest)
    }
  }
  for (const [y, z] of [[1.077, .127], [1.018, .128], [.963, .143], [.905, .14]])
    body.oval([0, y, z], [.011, .011, .007], blue ? p.accent : p.trim, spine, 8, 5)
}

// Rounded sewn bags are visible during ordinary third-person play.
function pack(body, f) {
  const { key, palette: p } = f
  const blue = key === 'deepseek', mint = key === 'chatgpt'
  const leather = blue ? p.accent : mint ? p.paper : p.dark
  const x = blue ? -.044 : mint ? 0 : .046
  const bag = (y, w, d, z = -.165) => [y, w, d, z, x]
  for (const s of [-1, 1]) {
    body.strand([[x + s * .074, 1.152, -.173], [s * .122, 1.264, -.108],
      [s * .126, 1.332, -.064], [s * .133, 1.332, .012], [s * .138, 1.273, .058]],
    .019, p.dark, chest, { sides: 8, steps: 13 })
  }
  const h = mint ? 1.087 : 1.039
  const w = mint ? .123 : .139
  const corners = (q, a) => {
    q.x += .02 * sin(a * 2) * cos(a)
    q.z += .024 * sin(a * 2) * sin(a)
  }
  body.loft([bag(h - .128, .043, .027), bag(h - .12, w - .03, .048), bag(h - .096, w, .058),
    bag(h + .066, w, .061), bag(h + .099, w - .012, .048), bag(h + .107, w - .066, .029)],
  (q, a, i) => i < 2 ? p.dark : leather, spine, 24, corners)
  body.loft([bag(h + .009, w, .062), bag(h + .021, w + .006, .067), bag(h + .074, w + .007, .066),
    bag(h + .113, w - .018, .059), bag(h + .126, w - .047, .033), bag(h + .131, .003, .003)],
  (q, a, j) => j === 1 ? p.trim : mint ? p.accent : blue ? p.dark : p.accent, spine, 24, corners)
  body.oval([x, h + .014, -.244], [.035, .038, .012], p.trim, spine)
  body.oval([x, h + .014, -.255], [.023, .025, .009], p.dark, spine)
  for (const s of [-1, 1]) {
    body.oval([x + s * .014, h + .016, -.265], [.009, .022, .004], p.light, spine, 11, 6, s * -.714)
    body.oval([x + s * .098, h + .078, -.229], [.009, .01, .011], p.trim, spine, 8, 6)
  }
  // Small details at a scale the follow camera can read. The colour of
  // each silhouette is still visible after the bag turns away from the sun.
  if (mint) {
    for (const s of [1, -1]) {
      body.strand([[x + s * .076, h - .11, -.212], [x + s * .078, h - .079, -.226],
        [x + s * .074, h + .023, -.235]], .011, p.dark, spine)
      body.oval([x + s * .075, h - .058, -.237], [.014, .012, .009], p.trim, spine)
    }
  } else if (blue) {
    for (let j = 0; j < 2; j++) {
      const wave = Array.from({ length: 9 }, (_, i) => {
        const a = i - 4
        return [x + a * .028, h - .058 - .027 * j + .008 * cos(1.43 * a), -.236 + a * a * .0011]
      })
      body.strand(wave, .006, j ? p.paper : p.light, spine, { front: [0, 0, -1], steps: 16, sides: 5 })
    }
  } else {
    // A field book in the lower pocket, two sharpened colour pencils.
    for (const [i, color] of [p.trim, 0x249583].entries()) {
      const shaft = [[x - .047, h + .048, -.161], [x - .077 - .035 * i, h + .194 - .029 * i, -.162]]
      body.strand(shaft, .013, color, spine, { steps: 2, sides: 6 })
      const [, [a, b, c]] = shaft
      body.strand([[a, b, c, .013], [a - .01, b + .034, c, .001]], 0, p.paper, spine, { steps: 1, sides: 6 })
    }
    body.loft([bag(h - .103, .097, .011, -.217), bag(h - .042, .106, .013, -.221),
      bag(h - .032, .106, .014, -.222), bag(h - .024, .101, .013, -.221),
      bag(h - .016, .099, .009, -.22)], (q, a, j) => [p.accent, p.accent, p.trim, p.dark, p.paper][j], spine, 18)
  }
  const sign = blue ? -1 : 1
  const edge = x + sign * (w - .019)
  body.strand([[edge, h + .044, -.201], [edge + sign * .041, h + .029, -.209],
    [edge + sign * .046, h - .041, -.222]], .004, p.trim, 'charm')
  const charm = edge + sign * .046
  if (blue) {
    body.oval([charm, h - .066, -.223], [.045, .03, .03], p.light, 'charm')
    body.oval([charm, h - .077, -.234], [.033, .016, .024], p.paper, 'charm')
    body.oval([charm + .019, h - .061, -.249], [.004, .005, .004], p.dark, 'charm')
    for (const s of [-1, 1])
      body.oval([charm - .044, h - .061 + s * .011, -.226], [.019, .01, .012], p.accent, 'charm', 9, 6, s * -.57)
  } else if (mint) {
    body.oval([charm, h - .072, -.227], [.027, .033, .026], p.accent, 'charm')
    for (const s of [-1, 1])
      body.oval([charm + s * .016, h - .04, -.227], [.018, .009, .01], p.light, 'charm', 9, 6, s * .624)
  } else {
    body.oval([charm, h - .07, -.221], [.024, .034, .022], p.trim, 'charm')
    body.oval([charm, h - .052, -.221], [.029, .019, .027], p.accent, 'charm')
  }
}

export function outfit(body, f) {
  body.space(f.suit)
  hem(body, f)
  jacket(body, f)
  collar(body, f)
  pack(body, f)
  body.space()
}
