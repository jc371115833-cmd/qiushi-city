import { V, lerp, mix, smooth, tau, weight } from './geometry.mjs'

const { sin, cos, PI } = Math

// A shaped cap keeps the scalp closed from every direction. Separate
// flowing locks carry the rim lights and colour paths of each design.
export function hairstyle(body, f) {
  const { key, palette: p, mini } = f
  const blue = key === 'deepseek', mint = key === 'chatgpt'
  const [shade, base, color, light] = p.hair
  body.space(f.face)
  const head = 'head'
  const flow = p => weight('head', 'spine_03', .65 * smooth((-p.y - .86) / 1.57))
  const trail = p => weight('ribbon', 'spine_03', .42 * smooth((-p.y - .71) / 1.31))
  const rim = (u, v) => {
    const a = u * tau
    const edge = smooth((cos(a) - .38) / .355)
    const bottom = lerp(-1.126, blue ? .183 : .32, edge)
    const b = lerp(bottom, PI / 2, v)
    const r = cos(b) * (1.059 + .016 * sin(a * 19 + 1.1 * v) + (blue ? .024 : 0) * edge)
    return V(r * sin(a), .095 + 1.175 * sin(b), -.084 + r * 1.086 * cos(a))
  }
  body.patch(56, 16, (u, v) => {
    const q = rim(u, v)
    const stripes = .06 * cos(u * tau * 23 + 3 * v)
    const lit = smooth((q.y + .5) * .75 + stripes)
    return [q, mix(shade, base, lit).lerp(mix(color, light, .13), .7 * smooth(q.y)), head]
  })

  // Broad-to-narrow locks use a flattened cross section and hand placed
  // gradients. Tuck the root under the adjacent layer and expose the tip.
  function lock(path, front = [0, 0, 1], band = .2, steps = 12, joint = head) {
    body.strand(path, 0, (q, u, t) => {
      const stripe = Math.max(0, cos((u - .061) * tau))
      const c = mix(shade, base, .42 + .55 * stripe)
      c.lerp(mix(color, light, 0), .82 * stripe * (.46 + .54 * smooth(q.y + .5)))
      const silk = Math.exp(-(((q.y - .598 - .096 * sin(q.x * 3)) / .093) ** 2))
      c.lerp(mix(light, color, 0), stripe ** 2 * (.57 * silk + .08 * sin(t * PI) ** 2))
      return c.lerp(mix(p.tip, light, .06), band * smooth((t - .51) / .49))
    }, joint, { front, steps, sides: 8 })
  }
  const fringe = blue ? [
    [[-.31, 1.11, .316, .13, .097], [-.22, .91, .782, .335, .116], [.144, .572, .968, .256, .116],
      [.413, .327, .944, .148, .061], [.715, .203, .772, .001, .001]],
    [[-.324, 1.074, .392, .103, .088], [-.17, .717, .889, .22, .124], [-.042, .453, .997, .166, .11],
      [.077, .201, .988, .089, .065], [.093, -.112, .953, .002, .002]],
    [[-.303, 1.149, .341, .061, .054], [-.485, .826, .733, .252, .137], [-.5, .483, .858, .219, .136],
      [-.632, .248, .843, .136, .076], [-.863, -.007, .544, .002, .002]],
    [[-.309, 1.14, .413, .08, .077], [.129, 1.024, .664, .215, .126], [.577, .646, .751, .318, .164],
      [.794, .304, .629, .154, .118], [1.009, .005, .394, .003, .003]],
  ] : mint ? [
    [[.092, 1.199, .206, .09, .096], [-.165, .918, .768, .288, .155], [-.256, .604, .942, .198, .139],
      [-.43, .356, .927, .137, .074], [-.681, .18, .804, .002, .002]],
    [[.051, 1.192, .239, .082, .109], [.197, .89, .753, .258, .118], [.348, .541, .908, .25, .138],
      [.63, .271, .894, .136, .096], [.824, .026, .721, .001, .001]],
    [[.025, 1.107, .46, .066, .09], [.073, .728, .893, .142, .118], [.075, .505, .985, .107, .074],
      [-.024, .257, .988, .068, .047], [-.222, .106, .969, .001, .001]],
  ] : [
    [[.264, 1.079, .385, .072, .079], [.463, .771, .82, .284, .111], [.533, .538, .868, .234, .131],
      [.735, .308, .839, .175, .093], [.939, .068, .593, .003, .002]],
    [[.261, 1.064, .344, .131, .084], [.149, .776, .778, .249, .13], [.193, .425, .99, .194, .106],
      [.281, .206, .992, .117, .068], [.463, .116, .928, .002, .002]],
    [[.267, 1.12, .389, .085, .118], [-.173, .915, .775, .334, .172], [-.432, .614, .926, .273, .159],
      [-.731, .391, .727, .146, .108], [-.923, .078, .648, .001, .002]],
    [[.065, 1.031, .591, .12, .083], [-.227, .704, .966, .2, .111], [-.321, .443, .997, .171, .088],
      [-.509, .257, .924, .087, .062], [-.677, .228, .749, .001, .001]],
    [[.255, .994, .602, .104, .067], [.056, .702, 1.001, .16, .111], [-.075, .359, 1.048, .149, .085],
      [-.048, .166, .999, .079, .051], [.038, .019, .986, .003, .002]],
  ]
  for (const path of fringe) lock(path, undefined, mint ? .38 : .11)
  for (const s of [-1, 1]) {
    const flip = path => path.map(([x, ...rest]) => [s * x, ...rest])
    lock(flip([[.16, 1.21, .247, .109, .052], [.572, .944, .582, .251, .109],
      [.777, .551, .704, .217, .137], [.834, .1, .663, .159, .115],
      [.796, -.465, .608, .122, .092], [mint ? .622 : .706, -.89 + .08 * s, .604, .002, .002]]), [s * .52, 0, 1], .55, 16)
    lock(flip([[.699, .889, .373, .184, .125], [.953, .516, .466, .217, .136],
      [.97, -.114, .378, .17, .115], [1.015, -.576, .339, .185, .133],
      [blue ? .84 : 1.096, -.865, .287, .139, .111], [blue ? .793 : .911, -1.08, .382, .003, .003]]),
    [s * .74, 0, .604], .49, 15)
    for (let i = 0; i < 7; i++) {
      const a = (i + .36) * PI / 7.21 * .96 + 1.431
      if (a > PI + .04) break
      const x = s * sin(a), z = cos(a), d = .12 * cos(i * 4 + s)
      const end = (blue ? -.92 : mint ? -1.206 : -1.15) + d
      lock([[.18 * x, 1.179, z * .27 - .109, .152, .084], [x * .768, .857, z * .859 - .076, .254, .118],
        [x * 1.02, .191, z * 1.087 - .12, .31, .153], [x * (1.009 + d * .36), -.421, z * 1.016 - .125, .316, .169],
        [x * (mint ? .806 : 1.023), end + .22, z * .814 - .102, .198, .128],
        [x * (blue ? .586 : mint ? .784 : .981), end, z * .72 - .12, .003, .003]], [x, 0, z], mint ? .73 : .31, 13, flow)
    }
  }
  if (blue) {
    for (const s of [-1, 1]) {
      // Ocean lab headphones, two enamel wave fins and a gold rivet.
      body.oval([s * .99, -.18, -.032], [.178, .311, .272], p.dark, head, 16, 10, s * .15)
      body.oval([s * 1.092, -.16, -.04], [.126, .266, .222], p.paper, head, 16, 9)
      body.oval([s * 1.166, -.153, -.032], [.083, .177, .162], p.accent, head)
      body.oval([s * 1.232, -.146, -.032], [.029, .074, .075], p.light, head)
      for (const k of [0, 1]) body.strand([[s * 1.08, -.013, -.072, .068, .055], [s * 1.154, .207 - k * .124, -.214, .085, .065],
        [s * 1.123, .352 - k * .177, -.369 - k * .092, .059, .043],
        [s * 1.12, .589 - k * .322, -.486 - k * .169, .002, .002]], 0,
      k ? p.light : p.paper, head, { front: [s, 0, 0] })
    }
    // High, offset ponytail. Its lower half follows the back when pedalling.
    body.oval([.621, .654, -.941], [.28, .295, .321], p.dark, head)
    body.oval([.737, .718, -1.042], [.245, .262, .256], p.trim, head)
    for (let i = -2; i <= 2; i++) {
      const k = i * .129
      lock([[.676, .71, -1.077, .139, .115], [1.004 + k, .827 - k * .38, -1.249 + k, .244, .214],
        [1.28 + k, .31, -1.327 + k, .246, .199], [1.227 + k, -.591, -1.378 + k, .247, .178],
        [.852 + k, -1.417, -1.618 + k, .234, .171], [.948 + k, -2.011 + k, -1.644 + k, .149, .082],
        [1.411 + k, -2.193 + k, -1.356 + k, .003, .003]], [.37, .1, -.89], .86, 19, trail)
    }
    for (const s of [-1, 1]) {
      body.strand([[.769, .778, -1.152, .083, .043], [.813 + s * .271, 1.02, -1.204, .167, .052],
        [.82 + s * .498, 1.124, -1.138, .005, .004]], 0, p.paper, head, { front: [0, 0, -1] })
    }
    lock([[-.018, 1.13, -.266, .063, .082], [-.281, 1.42, -.138, .072, .061],
      [-.541, 1.318, -.034, .027, .02], [-.569, 1.195, -.063, .002, .001]], undefined, .68)
    // Tiny sea-glass stars above the temple, silhouetted against the bangs.
    for (const [x, y, z, r] of [[.699, .421, .892, .118], [.493, .519, 1.021, .069]]) {
      for (let i = 0; i < 5; i++) {
        const a = i * tau / 5 + .236
        body.strand([[x, y, z, .53 * r, .21 * r],
          [x - r * sin(a), y + r * cos(a), z + .32 * r * sin(a), .005, .005]],
        0, p.trim, head, { steps: 1, sides: 5 })
      }
      body.oval([x, y, z + .13 * r], [r * .34, r * .34, r * .23], p.paper, head, 8, 6)
    }
  } else if (mint) {
    for (const s of [-1, 1]) {
      const r = mini ? .43 : .392
      body.oval([s * .916, .719, -.384], [r * 1.066, r * 1.068, r], color, head, 18, 13)
      body.oval([s * 1.286, .548, -.398], [.124, .185, .172], p.coat, head, 16, 9, -.44 * s)
      body.oval([s * 1.372, .507, -.398], [.064, .108, .103], p.trim, head, 12, 7, -.44 * s)
      body.oval([s * 1.409, .49, -.398], [.039, .07, .071], p.light, head, 12, 7, -.44 * s)
      for (let i = -2; i <= 2; i++) {
        const track = []
        for (let j = 0; j <= 10; j++) {
          const a = j / 10 * tau, b = i * .449
          const y = r * cos(b) * cos(a), x = r * sin(b)
          track.push([s * (.91 + .887 * x + .46 * y), .716 + .887 * y - .46 * x, -.393 + r * sin(a) * cos(b),
            .112, .056])
        }
        body.strand(track, 0, (q, u) => mix(base, light, .6 + .24 * cos(u * tau)),
          head, { front: q => [q.x - s * .91, q.y - .716, q.z + .393], steps: 16 })
      }
      body.strand([[s * .678, .627, -.09], [s * .924, .41, -.158], [s * 1.058, .346, -.43], [s * .958, .48, -.784]],
        .079, p.coat, head)
      body.oval([s * 1.006, .433, -.159], [.088, .095, .098], p.trim, head)
      for (const k of [-1, 1]) {
        body.strand([[s * 1.016, .435, -.475, .068, .023], [s * (1.076 + k * .08), -.286, -.694, .077, .028],
          [s * (1.151 + k * .136), -.82, -.749, .075, .027], [s * (1.024 + k * .211), -1.597 + k * .253, -.871, .084, .02]],
        0, k < 0 ? p.accent : p.trim, trail, { front: [s * .41, 0, -1], steps: 11 })
      }
      body.strand([[s * .666, .437, .95], [s * .76, .483, .906], [s * .921, .594, .77]], .025, p.coat, head)
      body.oval([s * .759, .494, .926], [.056, .054, .038], p.trim, head)
    }
    // A folded sprout, visible from the rear as well as in the card.
    for (const s of [-1, 1])
      body.strand([[0, 1.121, -.07, .033, .024], [s * .083, 1.364, -.1, .063, .038],
        [s * .274, 1.436 + s * .079, -.074, .107, .059], [s * .432, 1.385 + s * .094, -.01, .005, .005]],
      0, s > 0 ? p.accent : p.light, head, { steps: 10 })
  } else {
    const tilt = (v, a) => { v.y += .047 + v.x * .15 + .015 * sin(5 * a); v.x -= .112 }
    body.loft([[.521, .938, .985, -.128], [.584, 1.03, 1.056, -.146], [.728, 1.191, 1.144, -.161],
      [.967, 1.174, 1.16, -.18], [1.172, .991, .938, -.21], [1.322, .647, .584, -.254],
      [1.374, .236, .225, -.276], [1.389, .001, .001, -.273]], (_, a, j) =>
      mix(p.accent, p.coat, Math.min(1, .28 * j + .13 * sin(a * 6))), head, 36, tilt)
    body.loft([[.482, .976, 1.019, -.128], [.537, 1.044, 1.069, -.128],
      [.588, 1.049, 1.076, -.133], [.624, 1.096, 1.107, -.157]], (_, a, j) =>
      [p.dark, p.dark, p.trim, p.accent][j], head, 36, tilt)
    body.oval([-.12, 1.445, -.27], [.086, .118, .077], p.dark, head, 11, 6, -.22)
    // A pressed ginkgo brooch, with a contrasting teardrop bead.
    for (let i = -1; i <= 1; i++)
      body.oval([-.782 + i * .089, .604 + .026 * i, .804 - .051 * -i], [.068, .132, .04],
        i === 0 ? p.paper : p.light, head, 10, 7, -.664 * i)
    body.oval([-.74, .482, .826], [.07, .084, .056], 0x248674, head)
    for (const s of [-1, 1]) {
      body.oval([s * .954, -.666, -.03], [.055, .122, .055], p.trim, head)
      body.oval([s * .949, -.786, -.028], [.061, .083, .062], p.light, head)
    }
  }
  body.space()
}
