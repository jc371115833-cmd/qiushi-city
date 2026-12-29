import { type Sculpt, type Loop, type Path, type V, PI, clamp, cos, sin, abs, max, tone, blend, curve } from './peopleMesh'
import type {Profile} from '../../../../../platform/identity'
import {portraitSkin,portraitHair,portraitFeatures,portraitGlasses} from './portraitSculpt'

export type Look = {
  hero: boolean
  female: boolean
  skin: number
  hair: number
  style: number
  glasses: boolean
  cap: number
  profile?: Profile
}

/** Sculpt a face with its own jawline, cheek planes and orbital sockets. */
export function makeHead(s: Sculpt, head: number, eyes: number, look: Look) {
  const start=s.mark
  const { hero, skin, hair, female } = look
  const lip = blend(skin, 0x8a3033, female ? .58 : .45)
  const ear = blend(skin, 0xb94e45, .3)
  const jaw = (female ? (look.profile ? .94 : .87) : 1) + (hero ? 0 : (look.style - 1) * .06)
  const rings: Loop[] = [
    [1.554, .02, .018, .049, 0, tone(skin, .62)],
    [1.562, .032 * jaw, .042, .039, 0, tone(skin, .77)],
    [1.58, .051 * jaw, .061, .025, 0, tone(skin, .91)],
    [1.601, .063 * jaw, .073, .016],
    [1.625, .071 * jaw, .084, .007],
    [1.646, .078, .093, .002],
    [1.66, .08, .095, .002],
    [1.677, .079, .095, .002],
    [1.691, .079, .099, .002],
    [1.715, .08, .098, 0],
    [1.743, .074, .087, -.003, 0, tone(skin, .87)],
    [1.775, .054, .065, -.006, 0, tone(skin, .8)],
    [1.79, .028, .027, -.006],
  ]
  if (look.profile) {
    portraitSkin(s, head, skin, rings, female)
    portraitFeatures(s, head, eyes, skin, hair, female)
    s.reshapeFace(start, look.profile)
    portraitHair(s, head, hair, look.profile.hair)
    // Hard frames should not stretch with the eyes or eyebrows.
    if (look.glasses) portraitGlasses(s, head)
    return
  }

  s.loft(head, skin, rings, hero ? 32 : 16, 1, (p, a, j) => {
    if (cos(a) <= 0) return .84
    const x = abs(p.x)
    const orbit = max(0, 1 - abs(x - .033) / .033)
    const depth = rings[j][2]
    p.z += depth * (curve(cos(a), .78) - cos(a))
    if (j === 7) p.z -= orbit * .0027
    if (j === 5 || j === 6) p.z += .002 * orbit
    if (j < 4) p.y += .009 * (1 - cos(a))
    if (j === 4) p.y += .004 * (1 - cos(a))
    if (j === 7) return .94 - .18 * orbit
    if (j === 6) return .99 - .05 * orbit
    if (j === 9) return .87
    if (j === 4) return .97 - .13 * max(0, 1 - x / .023)
    if (j === 3) return .94 - .13 * max(0, 1 - x / .025)
    return .96 + .04 * cos(a)
  })

  const width = female ? .87 : 1
  s.loft(head, skin, [
    [1.628, .004, .004, .094, 0, tone(ear, .71)],
    [1.632, .015 * width, .008, .097, 0, tone(ear, .88)],
    [1.636, .015 * width, .011, .099, 0, ear],
    [1.641, .011 * width, .012, .101],
    [1.646, .01 * width, .011, .101],
    [1.664, .008 * width, .0085, .098],
    [1.684, .009 * width, .0046, .097],
    [1.697, .012 * width, .003, .096],
  ], hero ? 12 : 7)
  const smile = female ? .0035 : .003
  const mouth: Path[] = [
    [-.021, 1.604 + smile, .087, .0005], [-.012, 1.604, .09, .0019],
    [0, 1.603, .0908, .0025], [.012, 1.604, .09, .0019], [.021, 1.604 + smile, .087, .0005],
  ]
  if (hero) {
    s.oval(head, lip, [0, 1.601, .0893], [.016, .0039, .0025], 10, 4)
    s.oval(head, tone(lip, .84), [0, 1.606, .0898], [.017, .0028, .0023], 10, 4)
  }
  s.strand(head, tone(lip, .36), mouth.map(([x, y, z, r]) => [x, y, z + .0019, r * .47]), 4)

  for (const k of [-1, 1]) {
    s.oval(head, ear, [k * .079, 1.647, -.003], [.013, .031, .017], hero ? 10 : 6, 5, [0, k * .26, -k * .19])
    if (hero) {
      s.oval(head, tone(ear, .68), [k * .089, 1.648, .002], [.003, .018, .011], 9, 5)
      s.oval(head, skin, [k * .087, 1.642, .01], [.0036, .008, .004], 8, 4)
      s.strand(head, ear, [
        [.087 * k, 1.636, -.012, .002], [.093 * k, 1.651, -.015, .003],
        [.093 * k, 1.664, -.013, .0035], [.088 * k, 1.671, -.003, .0035],
        [.085 * k, 1.664, .007, .003], [.087 * k, 1.658, .001, .002],
      ], 5)
      s.oval(head, tone(lip, .33), [k * .008, 1.632, .104], [.0039, .0019, .002], 8, 3)
    }

    // Eyelids overlap the iris. Keeping a narrow opening avoids a doll-like stare.
    const eyeY = 1.672
    const yaw = k * .35
    const opening = female ? .0068 : .0056
    s.oval(eyes, blend(0xe7dbd2, skin, .17), [k * .032, eyeY, .0894], [.016, opening, .0036], hero ? 12 : 7, 4, [0, yaw, k * .04])
    if (hero) {
      s.oval(eyes, 0x563627, [k * .032, eyeY, .092], [.0058, .0059, .0019], 12, 5, [0, yaw, 0])
    }
    s.oval(eyes, 0x1b1715, [k * .032, eyeY + .0004, .0928], [hero ? .0037 : .0052, opening * .83, .0016], 8, 4, [0, yaw, 0])
    if (hero) s.oval(eyes, 0xfff7df, [k * .032 - .0016, eyeY + .0027, .0948], [.0012, .0012, .0008], 5, 3)
    s.strand(eyes, 0x37201c, [
      [k * .016, eyeY, .096, .0005], [k * .024, eyeY + opening * .92, .095, .0012],
      [k * .035, eyeY + opening, .091, .0015], [k * .044, eyeY + .004, .086, .0015],
      [k * .05, eyeY + .001, .0799, .0006],
    ], 4)
    if (hero) s.strand(eyes, tone(lip, 1.25), [
      [k * .017, eyeY - .002, .095, .0003], [k * .031, eyeY - opening, .092, .0009],
      [k * .046, eyeY - .002, .083, .0005],
    ], 4)
    if (hero) s.strand(head, tone(skin, .61), [
      [k * .019, 1.679, .0967, .0002], [k * .031, 1.682, .094, .00083],
      [k * .044, 1.682, .086, .00068], [k * .051, 1.678, .0795, .00014],
    ], 4)
    s.strand(head, tone(hair, 1.27), [
      [k * .013, 1.693, .1, .001], [k * .023, 1.695, .0987, female ? .002 : .0034],
      [k * .039, 1.696, .092, .003], [k * .05, 1.694, .085, .0024],
      [k * .06, 1.688, .074, .0004],
    ], 5)
    if (look.glasses) {
      const rim = 0x343333
      s.strand(head, rim, [
        [.007 * k, 1.686, .111, .0019], [.052 * k, 1.686, .101, .0027],
        [.059 * k, 1.682, .099, .0023], [.056 * k, 1.658, .098, .0018],
        [.05 * k, 1.654, .099, .0018], [.017 * k, 1.654, .107, .0018],
        [.01 * k, 1.66, .11, .0018], [.007 * k, 1.686, .111, .002],
      ], 4)
      s.strand(head, rim, [
        [.058 * k, 1.681, .099, .0025], [.075 * k, 1.681, .084, .0026], [.086 * k, 1.673, -.025, .002],
      ], 4)
    }
  }
  if (look.glasses) s.strand(head, 0x343333, [[-.008, 1.679, .11, .002], [.008, 1.679, .11, .002]], 4)
  styleHair(s, head, look)
}

function styleHair(s: Sculpt, head: number, look: Look) {
  const { hero, style, female, hair, cap } = look
  const cropped = style === 0 && !hero
  const full = hero || style === 2
  const bob = female && style === 1
  const h = cap ? .092 : full ? .127 : .112
  const r = full ? .094 : .09

  // A swept cap with a shaped nape, two temples and a sloping parting.
  const rows: Loop[] = [
    [1.615, .078, .091, -.004, 0, tone(hair, .63)],
    [1.666, .086, .106, -.006],
    [1.7, r, .112, -.006],
    [1.734, r * .99, .111, -.004],
    [1.77, r * .87, .09, .002],
    [1.798, r * .61, .068, .001],
    [1.816, r * .3, .031, -.002],
    [1.821, .011, .008, -.005],
  ]
  s.loft(head, hair, rows, hero ? 36 : 15, 1, (p, a, i) => {
    const front = clamp((cos(a) + .25) * 1.22)
    const ear = clamp(1 - abs(cos(a)) * 2.8)
    const start = 1.605 + (.109 + (cropped ? .023 : 0)) * front + .051 * ear + .005 * sin(a * 7.1)
    const t = (p.y - 1.615) / .206
    p.y = start + t * (1.694 + h - start)
    p.x -= .008 * t * t
    p.z -= ear * (1 - t) * .003
    if (i < 3) p.z += front * (2 - i) * .007
    if (cap) {
      p.z *= .92
      p.x *= .89
    }
    if (hero) {
      p.x *= .96
      if (cos(a) < 0) p.z += clamp((1.688 - p.y) / .083) * .024 * abs(cos(a))
      if (i < 2 && cos(a) < 0) p.x *= 1 - (.118 - i * .064) * abs(cos(a))
    }
    p.y += .002 * cos(a * 11) * (1 - t)
    const fade = clamp((1.673 - p.y) * 16)
    return .94 + .08 * cos(7 * a) + t * .19 + fade * (hero ? 1.95 : .05)
  })
  for (const k of [-1, 1]) {
    s.strand(head, tone(hair, .86), [
      cap ? [.069 * k, 1.705, .035, .013, .01] : [.072 * k, 1.735, .053, .021, .016],
      [.079 * k, 1.692, .036, .014, .009],
      [.078 * k, 1.66, .018, .004, .0025],
    ], 6, [0, 0, 1])
  }

  if (!cropped && !cap && !bob) {
    const n = hero ? 17 : 7
    for (let i = 0; i < n; i++) {
      const f = i / (n - 1) * 2 - 1
      const variation = sin(i * 2.47)
      const x = f * .083
      const z = Math.sqrt(1 - .9 * f * f)
      const part = f > .27 ? 1 : -1
      const length = (full ? .02 : .01) * (.69 + .31 * variation)
      const endY = 1.715 - length - abs(f) * .016 + .009 * cos(f * 7 - 2.2)
      const c = tone(hair, 1.09 + .31 * variation)
      const w = hero ? .012 + .003 * variation : .023
      const sweep = hero ? .008 * sin(i * .94) : 0
      s.strand(head, c, [
        [x * .46 - part * .024, 1.69 + h - .021, .038 * z, .009, .006, .81],
        [x * .61 - part * .017, 1.69 + h - .015 - .011 * f * f, .055 * z, w, .01, 1.2],
        [x * .74 - part * .004 + sweep, 1.69 + h - .028 - .016 * f * f, .083 * z, w, .012, 1.46],
        [x * .95 + part * .005 + sweep, 1.763 - .013 * f * f, .102 * z, w + .001, .012, 1.07],
        [x + part * .008 + sweep, 1.747 - length * .39, .113 * z, w * .94, .009, .92],
        [x + sweep * .59, 1.732 - length * .86, .116 * z, w * .65, .006, .87],
        [x - .012 * part + .008 * variation, endY, .112 * z, .0008, .0007, .78],
      ], hero ? 7 : 5, [z, 0, -f])
    }
  }
  if (hero) {
    // Layered ends and tapered locks, particularly visible from the chase camera.
    for (let i = 0; i < 38; i++) {
      const a = .924 + i * .119
      const variation = sin(i * 2.36)
      const hairline = 1.655 + .013 * variation + .057 * clamp(cos(a) + .57) + .012 * sin(i * .6)
      const points: Path[] = []
      for (let k = 0; k <= 7; k++) {
        const v = k / 7
        const ang = a + .37 * (1 - v) + .108 * sin(v * PI * 1.7 + .6 * sin(i * .8)) + .089 * variation * v
        const radial = [.28, .59, .8, .953, 1.008, 1.015, .937, .834][k] + .022 * variation
        const y = [1.812, 1.803, 1.786, 1.76, 1.739, 1.721, hairline * .68 + 1.721 * .32, hairline][k]
        points.push([
          -.008 * (1 - v) + r * radial * sin(ang), y + .004 * variation,
          -.007 + radial * .111 * cos(ang), [.01, .015, .016, .015, .013, .011, .006, .0007][k],
          [.005, .009, .01, .01, .008, .006, .004, .0006][k], [.94, 1.34, 1.26, 1.24, 1.04, .93, .82, .76][k],
        ])
      }
      s.strand(head, tone(hair, 1.05 + .27 * variation), points, 6, [cos(a), 0, -sin(a)])
      if (i % 2 === 0) {
        const wisp: Path[] = points.slice(2).map(([x, y, z], j) => [
          x + .006 * sin(a) + .002 * sin(j * .7), y + .004 * variation, z + .006 * cos(a),
          [.002, .003, .0029, .0023, .0016, .0003][j],
        ])
        s.strand(head, tone(hair, 1.34 + .29 * variation), wisp, 4)
      }
    }
    for (let i = 0; i < 16; i++) {
      const x = (i - 7.5) * .0081
      const shade = .92 + .41 * sin(i * 5.45)
      const lift = sin(i * .93) * .004 + .003 * cos(i * 2.14)
      s.strand(head, tone(hair, shade), [
        [x * .6 + .014, 1.777, -.052, .005, .003],
        [x * .89 + .009, 1.804 + lift - x * x * 8, -.037, .009, .0055, 1.14],
        [x, 1.817 + lift - x * x * 8, -.01, .012, .0065, 1.21],
        [x - .012, 1.819 + lift - x * x * 8, .019, .012, .006, 1.38],
        [x - .015, 1.815 + lift - x * x * 7, .043, .009, .005, 1.13],
        [x - .012, 1.799 + lift - x * x * 6, .068, .007, .004, 1.11],
        [x - .006, 1.778 + lift - x * x * 5, .087, .0008, .001],
      ], 5)
    }
  }
  if (bob) {
    for (let i = 0; i < 15; ++i) {
      const a = 1.095 + .293 * i
      const x = sin(a), z = cos(a)
      const end = 1.509 + .017 * cos(i * 2.36)
      s.strand(head, tone(hair, 1 + .21 * sin(2.7 * i)), [
        [x * .046, 1.788, z * .064, .015],
        [x * .071, 1.754, z * .088, .022],
        [x * .084, 1.701, z * .105, .023],
        [x * .092, 1.631, z * .112, .021],
        [x * .097, end + .041, z * .123, .022],
        [x * .088, end + .013, z * .121, .016],
        [x * .069, end, z * .111, .003],
      ], 6)
    }
    for (let i = 0; i < 9; ++i) {
      const f = i / 4 - 1
      const z = Math.sqrt(1 - .61 * f * f)
      s.strand(head, tone(hair, 1 + .17 * cos(i * 2.4)), [
        [.044 * f + .017, 1.768, .071 * z, .017, .01],
        [.064 * f + .008, 1.744, .106 * z, .015, .007],
        [.07 * f, 1.712, .108 * z, .011, .006],
        [.066 * f - .006, 1.704 - .009 * f * f, .107 * z, .004, .003],
      ], 5)
    }
  } else if (female) {
    s.oval(head, hair, [0, 1.701, -.115], [.048, .043, .054], 8, 5, [.3, 0, 0])
    s.oval(head, 0xd8ae78, [0, 1.676, -.142], [.026, .013, .021], 8, 4, [.4, 0, 0])
    if (style !== 0) s.strand(head, hair, [
      [0, 1.676, -.142, .022], [.006, 1.62, -.159, .038],
      [.006, 1.539, -.178, .034], [-.015, 1.469, -.201, .021], [-.029, 1.442, -.213, .004],
    ], 8)
  }
  if (cap) {
    s.loft(head, cap, [
      [1.701, .098, .114], [1.716, .098, .117], [1.771, .089, .099],
      [1.81, .065, .075], [1.827, .022, .028],
    ], 14, .94, (p, a) => { p.y += .01 * cos(a) })
    const bill: Path[] = []
    for (let i = -4; i <= 4; ++i) {
      const b = i / 4
      bill.push([b * .086, 1.72 - .016 * b * b, .143 - .064 * b * b, .004, .048 - .02 * b * b])
    }
    s.strand(head, cap, bill, 6, [0, 1, 0])
    const badge: V[] = [[-.013, 1.738, .116], [.013, 1.738, .116], [0, 1.762, .108]]
    s.patch(head, 0xfbfcf3, badge)
  }
}
