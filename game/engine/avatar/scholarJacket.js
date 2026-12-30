import { PI, cos, sin, lerp, ramp, row, bell } from './garmentMesh.js'

// Sleeves are drafted at the shoulder in the rig's bind pose. Every edge,
// including the rolled cuff, samples the same elbow and wrist weights.
export function scholarSleeve(g, outfit, shirt, sign, scale, tube) {
  const { jacket, cuff } = outfit
  const reverse = sign > 0
  const seam = outfit.natural ? (shirt ? 0x698c86 : 0x222d40) : shirt ? 0xc3a896 : 0x45404c
  const hem = cuff - (shirt ? 40 : 36)
  const contour = shirt
    ? [[-39, 57], [12, 65], [68, 69], [126, 72], [208, 68], [266, 71], [310, 72], [hem, 55]]
    : [[-39, 58], [14, 67], [78, 71], [145, 73], [226, 75], [301, 74], [357, 73], [hem, 52]]
  // The fold runs diagonally past the upper arm, then crosses back as it
  // bunches above the cuff. The inner edge stays darker under the lip.
  const creases = shirt
    ? [[222, 40, .22, 9, 25], [287, -21, -.54, 12, 18], [325, 14, .32, 9, 12]]
    : [[251, 48, -.23, 9, 23], [306, -31, .62, 11, 18], [352, 22, .14, 10, 14]]
  function ridge(a, [height, skew, phase]) {
    return height + skew * sin(a + phase) + 9 * sin(2 * a + sign + phase)
  }
  function fabric(y, a, lift = 0) {
    const hanger = ramp(y, -26, 86) * (1-ramp(y, 176, 327))
    const ripple = .57 * sin(5*a-.006*y) + .36 * cos(8*a+.014*y)
    const dart = bell((cos(a + .17 + .0018*y) - .81)/.12) * bell((y-141)/89)
    let radius = row(contour, y)[0] + 5.4 * hanger * ripple - 3.8 * dart
    let shade = 1 + .08 * hanger * ripple - .15 * dart - .12 * Math.max(0, -sin(a))
    const amount = 1 - ramp(y, hem - 28, hem)
    const pleat = bell((a - 1.4 + .0036*y + .12*cos(y*.024))/.18) * bell((y-153)/91)
    radius -= 4 * pleat
    shade -= .21 * pleat
    for (const fold of creases) {
      const x = (y - ridge(a, fold)) / fold[4]
      const crown = bell(x-.92), trough = bell(x/.54)
      radius += amount * fold[3] * (crown - .77 * trough)
      shade += amount * (.052 * crown - .29 * trough)
    }
    return tube(y, a, radius * scale + lift, jacket, shade)
  }
  g.grid(48, 69, (u, v) => fabric(lerp(-39, hem, v), u * 2 * PI), false, reverse)
  if (outfit.natural && !shirt) {
    // Inlaid reflective tape follows every fold and uses the sleeve weights.
    for (const [offset, width, dye] of [[-.095, .06, 0x94acb7], [0, .14, 0xdadfdc]]) {
      g.grid(3, 61, (u, v) => {
        const t = lerp(34, hem, v)
        const p = fabric(t, 1.28 + offset + width*u + .058*cos(t*.014), 1.45)
        p[3] = dye
        return p
      }, false, reverse)
    }
  }
  // A dropped armhole and narrow allowance, both following the shoulder.
  const armhole = a => 88 - 33 * sin(a) - 5 * cos(2*a)
  for (const [offset, weight] of [[0, .79], [5, .47]]) {
    g.grid(2, 52, (u, v) => {
      const a = 2 * PI * v
      const p = fabric(armhole(a)+offset+(u-.5)*2*weight, a, 1.5)
      p[3] = offset ? (shirt ? 0xfffaf0 : 0x9292a3) : seam
      p[4] = 1
      return p
    }, false, !reverse)
  }
  // Tapered crease accents are part of the surface, not floating tubes.
  for (const [i, fold] of creases.entries()) {
    g.grid(2, 30, (u, v) => {
      const a = lerp(i === 1 ? -.26 : .21, i === 1 ? 1.74 : 2.52, v)
      const y = ridge(a, fold) + (u-.5) * 2.4 * sin(PI*v)
      const p = fabric(y, a, 1.75)
      p[3] = seam
      p[4] = .9
      return p
    }, false, !reverse)
  }

  if (!shirt) {
    // Double-knit ribbing pulls the voluminous sleeve tight at the elbow.
    g.grid(96, 12, (u, v, i, j) => {
      const a = u * 2 * PI
      const face = Math.min(1, v*1.2), roll = ramp(v, .84, 1)
      const t = hem - 5 + 42 * face + 3*sin(2*a-.25) - roll*9
      const stitch = cos(24*a)
      const radius = 57 - 5*face + 1.35*stitch + 1.6*sin(PI*face)
      const dye = j === 0 || j === 10 ? seam : outfit.natural ? 0x23354a : 0x666c80
      return tube(t, a, lerp(radius, 38, roll)*scale, dye, 1+.12*stitch-.38*roll)
    }, false, reverse)
    return
  }
  // Roll the shirt twice, with the upper edge sitting free of the seam.
  // The return ends inside the forearm, including in a bent book pose.
  const turn = [[-30, 65], [-26, 72], [-21, 78], [-10, 81], [4, 80], [18, 77],
    [30, 73], [39, 69], [43, 65], [44, 61], [41, 57], [35, 54], [27, 48], [19, 38]]
  g.grid(56, turn.length-1, (u, v, i, j) => {
    const a = 2 * PI*u, [t, r] = turn[j]
    const waviness = 6*sin(a*2+v*3.8) + 2*sin(a*4 + sign)
    const ridge = bell((t-4+sin(a*2+.22)*14)/7) * (1-ramp(v, .43, .76))
    const height = hem + t + 12*sin(a+.73) + waviness
    const radius = (r + 3*sin(3*a-.27) + 2.4*cos(5*a+.41) - 4*ridge) * scale
    const dye = j === 1 || j === 10 ? (outfit.natural ? seam : 0xb29a87)
      : j === 7 ? (outfit.natural ? 0xb9d1c8 : 0xfff8ea) : jacket
    const shade = 1.025-.24*ridge-.43*ramp(v, .68, .89)
    return tube(height, a, radius, dye, shade)
  }, false, reverse)
}

function pearl(g, [x, y, z]) {
  // Convex mother-of-pearl centre, raised rim and two thread holes.
  g.grid(18, 7, (u, v, i, j) => {
    const a = 2 * PI*u
    const r = [0, 7.4, 7.4, 6.9, 5.65, 5.35, 3, 0][j]
    const front = [-4, -3, .4, 1.7, 1.7, .91, 1.62, 2.1][j]
    const glint = (j === 3 || j === 4) && sin(a) > .2
    const dye = j <= 2 ? 0xaa8773 : glint ? 0xffffff : j === 5 ? 0xe9cfb6 : 0xffefdd
    return [x+r*cos(a), y+r*sin(a), z+front, dye, .99+.1*sin(a)]
  })
  for (const d of [-1, 1]) {
    g.line([[x+d*1.67, y-.64, z+2.23], [x+d*1.67, y+.64, z+2.23]], 0xc0917c, .69, 2)
  }
}

// The hardware, tape and pocket mouths all ride the same folded front as
// the outer layer, so the pull tab stays attached when the hips rotate.
export function scholarFront(g, outfit, shirt, placket, point) {
  const { jacket, bottom } = outfit
  if (shirt) {
    for (const s of [-1, 1]) {
      g.grid(8, 59, (u, v) => {
        const p = placket(s, lerp(bottom, 559, v), 16*u, 3.8+1.4*cos(u*PI))
        p[4] *= 1.03 - .20*ramp(u, .68, 1)
        return p
      }, false, s < 0)
      const path = Array.from({ length: 60 }, (_, i) => placket(s, lerp(bottom, 562, i/59), 15, 4.1))
      g.line(path, 0xcab29f, .64, 52)
    }
    for (let y = outfit.natural ? 549 : 533; y > bottom+24; y -= 79) pearl(g, placket(1, y, 0, 8))
    return
  }

  for (const s of [-1, 1]) {
    g.grid(10, 71, (u, v) => {
      const p = placket(s, lerp(bottom, 601, v), 21*u, 4.3+1.5*sin(PI*u))
      p[4] *= .62 + .32 * sin(PI*u)
      return p
    }, false, s < 0)
    const tape = Array.from({ length: 76 }, (_, i) => placket(s, lerp(bottom+1, 598, i/75), 1, 6.3))
    g.line(tape, 0x3b3d4b, 3.3, 85)
    // Two rows of alternating silver teeth. Keep a bright continuous
    // centre to avoid sparkling as the zipper falls below a pixel.
    g.grid(4, 180, (u, v, i, j) => {
      const p = placket(s, lerp(bottom+2, 595, v), u*5-1.4, 9.15+.65*sin(PI*u))
      p[3] = i === 1 ? 0xfff6d8 : j%2 ? 0xf5e4ca : 0x757580
      p[4] = 1
      return p
    }, false, s < 0)
    const allowance = Array.from({ length: 70 }, (_, i) => placket(s, lerp(bottom+4, 586, i/69), 16, 6))
    g.line(allowance, 0x95929a, .54, 74)
    if (s === 1) {
      const [x, y, z] = placket(s, bottom+25, 2, 11)
      const slider = [[-5, 3], [-4, -6], [4, -6], [6, 3], [5, 8], [-4, 8], [-5, 3]]
      g.line(slider.map(([a, b]) => [x+a, y+b, z]), 0xc4b9a5, 2.8, 13)
      const loop = [[-2, 0], [0, -18], [6, -18], [4, 0], [-2, 0]]
      g.line(loop.map(([a, b]) => [x+a, y+b, z+4-b*.2]), 0xe8dac5, 1.92, 13)
    }

    // Slanted double welt with an inset mouth and stitched bar tacks.
    function welt(u, v) {
      const a = 1.24 - .21*v + .172*(u-.5)
      const ends = 1-ramp(v, 0, .065) + ramp(v, .94, 1)
      const p = point(86 + v*164 + 5*u, s*a, 1.3 + (1-ends)*5.6*sin(PI*u))
      p[3] = u > .87 ? 0x353445 : jacket
      p[4] *= .84 + .23*sin(PI*u) - .26*ends
      return p
    }
    g.grid(9, 29, welt, false, s < 0)
    const hem = Array.from({ length: 30 }, (_, i) => welt(.86, i/29))
    g.line(hem, 0x353342, 1.18, 33)
    for (const v of [0, 1]) {
      const tack = Array.from({ length: 7 }, (_, i) => welt(i/6, v))
      g.line(tack, 0x363443, 1, 8)
    }
  }
}
