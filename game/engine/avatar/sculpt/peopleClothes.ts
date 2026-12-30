import { faces, headStyle, travelKits, uniforms } from '../wardrobe.js'
import { complexions, dyes, type Profile } from '../../../platform/identity'
import { physique, type Build } from '../physique'
import type { BufferGeometry } from 'three'
import type { Look } from './peopleFaces'
import { illustratedTop } from './peopleIllustration'
import { type Sculpt, type Bind, type Loop, type Path, sin, cos, abs, max, clamp, tone, blend } from './peopleMesh'

export type Limb = {
  side: number
  arm: number
  elbow: number
  hand: number
  fingers: number
  leg: number
  knee: number
  foot: number
}
export type Clothes = Look & {
  outer: number, panel: number, pants: number, pack: number, accent: number
  jacket: boolean, shorts: boolean, variant: number
  illustration?: number
}

const navy = 0x17273e
const offWhite = 0xf4f3eb
const web = 0x263140
const metal = 0xbfcad0
const ink = 0x131d29

const kits = uniforms.map(({ kit }) => kit)
export type Appearance = { look: number, face: number, portrait?: Profile | null }

// The portable avatar has one coloured mesh. Keep its handmade seams,
// zipper and pocket trim on the same surface as the resized garments.
export function fitClothes(g: BufferGeometry, f: Build, restShoulder: number, limbs: Limb[],
  spine: number, head: number, harness: number, bag: number, skirtStart?: number) {
  const { position: p, skinIndex, skinWeight } = g.attributes
  const torsoScale = restShoulder < .2 ? .92 : 1
  for (let i = 0; i < p.count; ++i) {
    const j = skinIndex.getX(i), other = skinIndex.getY(i), influence = skinWeight.getY(i)
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const l = j >= limbs[1].arm ? limbs[1] : limbs[0]
    if (skirtStart !== undefined && i >= skirtStart) {
      // The hem follows each thigh, blending across the centre while the waistband stays on the hips.
      const sway = clamp((.983 - y) * 2.8), left = clamp(.5 + x * 4)
      skinIndex.setXYZW(i, j, limbs[0].leg, limbs[1].leg, 0)
      skinWeight.setXYZW(i, 1 - sway, sway * (1 - left), sway * left, 0)
      p.setXYZ(i, x * f.hip, y, z * f.hip)
    } else if (j === spine || j === harness || j === bag || (j === 0 && y > .96)) {
      const pack = j === harness || j === bag
      const chest = clamp((y - 1.14) * 5)
      const hem = clamp((1.15 - y) * 6)
      const neck = clamp((y - 1.42) * 10)
      const waist = f.waist + (f.chest - f.waist) * chest + (f.hip - f.waist) * hem
      const width = pack ? f.chest : waist / torsoScale
      // The neck is blended with the head; correct only the offset not
      // already supplied by that joint or by the two backpack joints.
      const raise = pack
        ? f.trunk * (.54 + (y - 1.241) * 1.15 - (j === bag ? .8 : .54))
        : f.trunk * .8 * (clamp((y - .997) / .458) - (other === head ? influence : 0))
      const inset = pack ? 1 : 1 - neck
      p.setXYZ(i, x * (1 + (width - 1) * inset), y + raise, z * (1 + (waist - 1) * .75 * inset))
    } else if (j === l.arm || j === l.elbow) {
      const c = clamp((y - 1.14) / .315), d = clamp((1.14 - y) / .3)
      const axis = l.side * (.224 + (restShoulder - .224) * c + .008 * d)
      const sleeve = 1 + (f.sleeve - 1) * clamp((y - .84) * 14)
      const connected = other === spine ? influence : 0
      p.setXYZ(i, axis + (x - axis) * sleeve + connected * l.side * (f.shoulder - restShoulder),
        y + connected * .8 * f.trunk, z * sleeve)
    } else if (j === l.leg || j === l.knee) {
      const thigh = clamp((y - .43) * 4), hip = clamp((y - .75) * 6)
      const axis = l.side * (.106 - .011 * thigh)
      const radius = f.calf + (f.thigh - f.calf) * thigh + (f.hip - f.thigh) * hip
      const leg = 1 + (radius - 1) * clamp((y - .12) * 8)
      p.setXYZ(i, x + (x - axis * (1 - hip)) * (leg - 1), y, z * leg)
    }
  }
  g.computeVertexNormals()
  g.computeBoundingSphere()
}

/** Keep the set of skinned geometries finite even for crowds with arbitrary seeds. */
export function clothes(seed: number, hero: boolean, outfit: number, appearance?: Appearance) {
  const variant = Math.abs(Math.floor(hero ? outfit : seed)) % (hero ? kits.length : 24)
  const [outer, panel, pants, pack, accent] = kits[variant % kits.length]
  const person: Clothes = {
    hero, outer, panel, pants, pack, accent, variant, jacket: true, shorts: false, female: false,
    hair: 0x222632, skin: 0xedb18f, style: 2, glasses: false, cap: 0,
  }
  if (hero && appearance) {
    const { look, face } = appearance
    const cut = headStyle(look, face)
    const [outer, panel, pants, pack, accent] = travelKits[look] ?? kits[look - 3]
    Object.assign(person, { outer, panel, pants, pack, accent })
    person.skin = Number.parseInt(faces[face].tone.slice(1), 16)
    person.hair = [0x23212a, 0x372722, 0x482e2a][cut]
    person.glasses = cut === 1
    person.style = face === 3 ? 1 : cut === 2 ? 2 : 0
    const custom = appearance.portrait
    if (custom && !custom.original && custom.base === face) {
      person.profile = { ...custom }
      person.female = face >= 2
      person.skin = Number.parseInt(complexions[custom.skin].slice(1), 16)
      person.hair = Number.parseInt(dyes[custom.dye].slice(1), 16)
      person.style = custom.hair
      person.glasses = custom.glasses
    }
    return { person, key: 'Student • ' + look + '/' + face }
  }
  if (!hero) {
    person.female = variant % 2 === 1
    person.skin = [0xd89f7e, 0xf4c0a1, 0xedae88, 0xe2aa89, 0xc48c6b, 0xe6ae95, 0x9e664a][variant % 7]
    person.hair = [0x282120, 0x50352a, 0x211f23, 0x2b2522, 0x1d2028, 0x342c29, 0x302222][variant % 7]
    person.style = Math.floor(variant / 2) % 3
    person.glasses = variant % 5 === 1 || variant % 7 === 0
    person.cap = variant % 4 === 0 ? [navy, offWhite, 0x41664b][variant % 3] : 0
    person.jacket = variant % 5 < 2
    person.shorts = variant % 5 === 4
    person.outer = [
      0x345477, 0xe6dcc6, 0x6e877f, 0xeb9f8d, 0xe2e4da, 0xadcfe0, 0x495b51,
      0x91615d, 0x7a7e87, 0xf4c873, 0x24334b, 0xfaf2dc, 0x476792,
    ][variant % 13]
    person.panel = variant % 3 ? tone(person.outer, .76).getHex() : 0xeceae1
    person.pants = [0x425975, 0x414653, 0x384456, 0x756b65, 0x333943, 0x63768e, 0x9a8c75][(variant * 3) % 7]
    person.pack = variant % 3 === 1 || variant % 7 === 0 ? [navy, 0x5c5149, 0x3c4942, 0x865757][variant % 4] : 0
    person.accent = person.panel
  }
  return { person, key: (hero ? 'Student • ' : 'Pedestrian • ') + variant }
}

export function dressTorso(s: Sculpt, hip: number, spine: number, head: number, harness: number, bag: number, look: Clothes) {
  const { skin, hero, female, jacket, pants, outer, panel, accent } = look
  const n = hero ? 24 : 16
  const size = female ? .92 : 1
  s.loft(spine, skin, [
    [1.439, .077, .079, .002, 0, tone(skin, .7)],
    [1.495, .06, .057, .002, 0, tone(skin, .77)],
    [1.541, .052, .055, .002, 0, tone(skin, .83), [spine, head, .19]],
    [1.584, .054, .055, .005, 0, tone(skin, .73), [spine, head, .6]],
    [1.623, .054, .056, .007, 0, tone(skin, .74), head],
  ], hero ? 15 : 9)
  s.loft(hip, pants, [
    [.873, .053, .035, -.005, 0, tone(pants, .82)],
    [.891, .133, .077, -.006, 0, tone(pants, .91)],
    [.914, .155, .095, -.009],
    [.94, .16, .109, -.013],
    [.98, .161, .106, -.009],
    [1.04, .157, .106],
    [1.06, .153, .1],
  ], n, .68, (p, a) => {
    const seam = max(0, 1 - abs(p.x) * 45) * max(0, 1 - abs(p.y - .926) * 12)
    p.z -= seam * .006 * cos(a)
    return 1 - .21 * seam
  })
  if (look.illustration !== undefined) {
    illustratedTop(s, hip, spine, look, look.illustration)
    if (look.pack) backpack(s, harness, bag, look)
    return
  }
  const hem = tone(outer, .68)
  const neck = tone(outer, .59)
  const seam: Bind = [hip, spine, .43]
  const body: Loop[] = [
    [.965, .177, .126, -.001, 0, tone(hem, .79), [hip, spine, .18]],
    [.974, .187, .134, -.003, 0, hem, seam],
    [1, .189, .135, -.002, 0, hem, seam],
    [1.003, .196, .145, 0, 0, outer, seam],
    [1.047, .194, .149, .002, 0, outer, [hip, spine, .69]],
    [1.079, .183, .134],
    [1.14, .18, .133, .001],
    [1.223, .185, .138],
    [1.29, .199, .147, .002],
    [1.369, .216, .144, .004],
    [1.37, .218, .145, .004, 0, jacket ? panel : outer],
    [1.428, .221, .129, .003, 0, jacket ? panel : outer],
    [1.464, .214, .116, 0, 0, jacket ? panel : outer],
    [1.494, .168, .096, -.002, 0, jacket ? panel : outer],
    [1.517, .087, .079, -.003, 0, jacket ? panel : outer],
    [1.516, .064, .065, .002, 0, neck],
    [1.509, .054, .054, .001, 0, neck],
  ]
  if (!jacket) body.splice(10, 1)
  if (!hero) body.splice(4, 2)
  s.loft(spine, outer, body, n, .88, (p, a) => {
    const y = p.y
    const fold = sin(a * 7 + y * 31) * .0032 + sin(a * 11 - y * 17) * .0027
    const wrinkle = (max(0, 1 - abs(1.075 - y) * 5) * sin(a * 3 + y * 111) * .007 + fold) * (.33 + .67 * abs(sin(a)))
    p.x = p.x * size + sin(a) * wrinkle
    p.z += cos(a) * wrinkle + (female ? .014 * max(0, 1 - abs(y - 1.315) * 9) : 0)
    if (jacket && y > 1.35 && y < 1.39) p.y -= .05 * abs(cos(a)) ** 4
    if (y < 1.06) p.y += .007 * cos(a * 3.1) - .007 * cos(a)
    if (y > 1.48) p.y -= .026 * max(0, cos(a))
    if (y > 1.404) p.y -= .015 * abs(sin(a)) ** 2
    const strap = look.pack ? .27 * max(0, 1 - abs(abs(p.x) - .145) * 18) * clamp((y - 1.17) * 7) : 0
    return .99 + clamp(wrinkle * 25, -.21, .14) - .24 * abs(sin(a)) ** 4 - strap
  })

  if (jacket) {
    s.loft(spine, outer, [
      [1.465, .089, .083, 0, 0, tone(outer, .75)],
      [1.484, .096, .087],
      [1.533, .091, .082],
      [1.544, .088, .079, 0, 0, tone(panel, .94)],
      [1.542, .084, .074, 0, 0, tone(outer, .45)],
      [1.495, .068, .06, 0, 0, tone(outer, .6)],
    ], n, .91, (p, a) => { p.y -= .04 * max(0, cos(a)) ** 4 })

    const zip: Path[] = [
      [0, .971, .132, .005, .004, 1, seam], [0, 1.012, .15, .006, .004, 1, seam],
      [0, 1.044, .152, .006, .004, 1, [hip, spine, .69]],
      [0, 1.079, .136, .005], [0, 1.14, .136, .005], [0, 1.223, female ? .145 : .14, .005],
      [0, 1.306, female ? .166 : .152, .005], [0, 1.369, .149, .005],
      [0, 1.43, .133, .005], [0, 1.465, .115, .005], [0, 1.501, .084, .006],
    ]
    s.strand(spine, navy, zip, 5)
    if (hero) {
      s.oval(spine, metal, [0, 1.476, .11], [.006, .012, .004], 8, 4)
      s.strand(spine, accent, [[0, 1.471, .116, .0036], [.006, 1.429, .142, .004]], 5)
      for (const k of [-1, 1]) {
        s.strand(spine, tone(outer, .56), [
          [k * .109, 1.018, .139, .0035, .002, 1, seam],
          [k * .138, 1.097, .104, .005], [k * .154, 1.172, .082, .004],
        ], 6)
        s.strand(spine, metal, [[k * .153, 1.17, .085, .0026], [k * .148, 1.144, .092, .0028]], 5)
        s.strand(spine, tone(outer, .96), [
          [k * .038, 1.493, .084, .0033], [k * .046, 1.451, .124, .0031],
          [k * .051, 1.399, .145, .003], [k * .046, 1.337 + k * .013, .16, .003],
        ], 5)
        s.strand(spine, metal, [
          [k * .046, 1.337 + k * .013, .16, .0036], [k * .044, 1.319 + k * .013, .161, .0031],
        ], 5)
      }
      s.strand(spine, blend(outer, panel, .049), [
        [-.086, 1.488, .04, .031], [-.114, 1.504, -.04, .038],
        [-.119, 1.474, -.118, .046], [-.075, 1.452, -.169, .053],
        [.011, 1.428, -.177, .056], [.085, 1.449, -.166, .054],
        [.119, 1.47, -.116, .049], [.109, 1.501, -.04, .038], [.084, 1.49, .04, .033],
      ], 10)
      s.strand(spine, tone(outer, .64), [
        [-.105, 1.487, -.073, .009], [-.081, 1.484, -.137, .017],
        [0, 1.464, -.176, .017], [.08, 1.484, -.137, .017], [.101, 1.485, -.063, .009],
      ], 8)
    }
  } else {
    s.loft(spine, tone(outer, .64), [
      [1.498, .092, .1], [1.519, .084, .087], [1.518, .057, .063],
    ], 14, .91, (p, a) => { p.y -= .031 * max(0, cos(a)) })
  }
  if (look.pack) backpack(s, harness, bag, look)
  if (!hero) studentDetails(s, spine, look)
}

function studentDetails(s: Sculpt, spine: number, look: Clothes) {
  const { variant, female, outer, jacket } = look
  const extra = female ? .013 : 0
  if (variant % 4 === 1 || variant % 7 === 0) {
    // A campus card hanging from a woven lanyard.
    const strap = [0x234b7a, 0x824340, 0x21615a][variant % 3]
    for (const k of [-1, 1]) {
      s.strand(spine, strap, [
        [k * .081, 1.504, .048, .006, .003],
        [k * .077, 1.464, .116, .006, .003],
        [k * .056, 1.407, .143 + extra / 3, .006, .003],
        [k * .032, 1.335, .156 + extra, .006, .003],
        [k * .004, 1.267, .155 + extra, .006, .003],
      ], 5)
    }
    const z = .161 + extra
    s.patch(spine, offWhite, [
      [-.031, 1.178, .155], [.031, 1.178, .155], [.031, 1.268, z], [-.031, 1.268, z],
    ])
    s.patch(spine, strap, [
      [-.031, 1.244, z], [.031, 1.244, z], [.031, 1.268, z + .001], [-.031, 1.268, z + .001],
    ])
    s.patch(spine, 0xb3c3d3, [
      [-.021, 1.188, .159], [.021, 1.188, .159], [.021, 1.231, z], [-.021, 1.231, z],
    ])
  } else if (!jacket && variant % 3 === 2) {
    const ink = [offWhite, navy, 0xd65c38, 0xe9bb51][variant % 4]
    const z = .156 + extra
    s.patch(spine, ink, [
      [-.077, 1.293, z - .014], [-.002, 1.294, z], [-.032, 1.351, z - .004],
    ])
    s.patch(spine, ink, [
      [-.002, 1.294, z], [.081, 1.293, z - .016], [.03, 1.369, z - .006],
    ])
    s.patch(spine, ink, [
      [-.047, 1.269, z - .006], [.047, 1.269, z - .006], [.047, 1.279, z - .005], [-.047, 1.279, z - .005],
    ])
  } else if (!jacket) {
    const pocket = tone(outer, .76)
    s.patch(spine, pocket, [
      [.049, 1.255, .15 + extra], [.093, 1.241, .138 + extra], [.129, 1.255, .129 + extra],
      [.133, 1.353, .133 + extra], [.05, 1.353, .157 + extra],
    ])
    s.patch(spine, tone(outer, .52), [
      [.049, 1.341, .158 + extra], [.133, 1.341, .134 + extra],
      [.133, 1.354, .134 + extra], [.049, 1.354, .158 + extra],
    ])
  }
}

function backpack(s: Sculpt, spine: number, bag: number, look: Clothes) {
  const { hero, pack, female } = look
  const half = hero ? .159 : .142
  const dark = tone(pack, .68)
  for (const k of [-1, 1]) {
    const d = female ? .92 : 1
    const path: Path[] = [
      [k * .101, 1.425, -.17, .024, .009],
      [k * .126, 1.488, -.088, .029, .012],
      [k * .134, 1.515, -.006, .03, .012],
      [k * .144, 1.49, .072, .03, .013],
      [k * .149 * d, 1.413, .116, .027, .012],
      [k * .155 * d, 1.306, .124, .025, .011],
      [k * .171 * d, 1.231, .092, .021, .01],
      [k * .191 * d, 1.154, .025, .013, .005],
      [k * .177 * d, 1.095, -.084, .012, .005],
      [k * .131, 1.062, -.15, .011, .005],
    ]
    s.strand(spine, web, path, hero ? 8 : 5)
    if (!hero) continue
    s.strand(spine, tone(web, 1.86), [
      [k * .131, 1.518, -.082, .009, .004], [k * .135, 1.527, -.007, .011, .004],
      [k * .144, 1.497, .082, .011, .004], [k * .149, 1.413, .128, .011, .004],
      [k * .155, 1.306, .134, .01, .003], [k * .167, 1.258, .114, .01, .003],
    ], 6)
    s.oval(spine, ink, [k * .159, 1.28, .126], [.021, .014, .008], 8, 4, [.36, -k * .2, k * .11], .45)
    s.oval(spine, metal, [k * .159, 1.281, .132], [.009, .003, .004], 7, 3)
    s.strand(spine, ink, [
      [k * .159, 1.278, .126, .009, .003], [k * .164, 1.218, .113, .009, .003],
      [k * .16, 1.162, .11, .009, .003],
    ], 5)
  }

  s.loft(bag, pack, [
    [1.007, half * .76, .062, -.201, 0, ink],
    [1.021, half * .96, .083, -.207, 0, web],
    [1.07, half, .089, -.208, 0, web],
    [1.074, half, .089, -.208, 0, dark],
    [1.12, half, .088, -.207],
    [1.322, half * .98, .086, -.202],
    [1.386, half * .96, .079, -.199],
    [1.426, half * .81, .066, -.194],
    [1.448, half * .63, .049, -.189],
    [1.452, half * .46, .034, -.187, 0, dark],
  ], hero ? 20 : 10, .62, (p, a) => {
    const d = .0028 * sin(7 * a + 34 * p.y)
    p.z += d
    return .97 + 27 * d - .19 * abs(sin(a)) ** 4 - .18 * max(0, 1 - abs(p.y - 1.218) * 23)
  })
  s.loft(bag, pack, [
    [1.06, half * .68, .017, -.286, 0, dark],
    [1.082, half * .84, .029, -.294],
    [1.195, half * .83, .028, -.292],
    [1.221, half * .78, .026, -.286],
    [1.233, half * .63, .023, -.28, 0, dark],
    [1.238, half * .51, .014, -.277, 0, dark],
  ], hero ? 16 : 8, .54)
  if (!hero) return

  s.strand(bag, web, [
    [-.054, 1.434, -.221, .01, .004], [-.041, 1.482, -.229, .01, .004],
    [-.023, 1.493, -.227, .01, .004], [.03, 1.493, -.227, .01, .004],
    [.047, 1.479, -.229, .01, .004], [.058, 1.43, -.221, .01, .004],
  ], 6, [0, 0, 1])
  s.strand(bag, web, [
    [-.154, 1.154, -.248, .004], [-.154, 1.342, -.239, .005], [-.146, 1.389, -.235, .005],
    [-.126, 1.425, -.23, .005], [-.084, 1.444, -.226, .005], [0, 1.452, -.223, .005],
    [.084, 1.444, -.226, .005], [.126, 1.425, -.23, .005], [.146, 1.389, -.235, .005],
    [.154, 1.342, -.239, .005], [.154, 1.154, -.248, .004],
  ], 6)
  s.strand(bag, tone(pack, .55), [
    [-.132, 1.093, -.302, .003], [-.13, 1.192, -.299, .004], [-.114, 1.218, -.298, .004],
    [-.082, 1.229, -.296, .004], [.082, 1.229, -.296, .004],
    [.114, 1.218, -.298, .004], [.13, 1.192, -.299, .004], [.132, 1.093, -.302, .003],
  ], 6)
  s.strand(bag, navy, [
    [-.119, 1.186, -.31, .003], [-.089, 1.186, -.319, .004],
    [0, 1.186, -.323, .0045], [.089, 1.186, -.319, .004], [.119, 1.186, -.31, .003],
  ], 6)
  for (const k of [-1, 1]) {
    s.strand(bag, web, [
      [k * .125, 1.31, -.281, .011, .004], [k * .155, 1.305, -.255, .011, .004],
      [k * .162, 1.302, -.198, .011, .004], [k * .147, 1.297, -.148, .011, .003],
    ], 6, [0, 1, 0])
    s.oval(bag, ink, [k * .121, 1.312, -.28], [.015, .017, .007], 8, 5, [0, -k * .4, 0], .45)
    s.strand(bag, metal, [
      [k * .081, 1.187, -.323, .003], [k * .087, 1.176, -.33, .003],
      [k * .079, 1.166, -.332, .003], [k * .077, 1.18, -.329, .003],
    ], 5)
    s.strand(bag, web, [
      [k * .081, 1.17, -.331, .005, .003], [k * .088, 1.134, -.334, .004, .003],
    ], 5)
    s.loft(bag, web, [
      [1.056, .025, .048, -.209, k * .148],
      [1.069, .039, .065, -.21, k * .151],
      [1.16, .033, .057, -.21, k * .161],
      [1.167, .032, .058, -.21, k * .16, ink],
      [1.175, .031, .058, -.209, k * .16, ink],
    ], 10, .76)
  }
  // Refillable water bottle, held by the near-side elastic pocket.
  s.loft(bag, 0x55a7ba, [
    [1.112, .035, .035, -.21, -.153], [1.224, .035, .035, -.21, -.154],
    [1.241, .024, .024, -.21, -.154], [1.247, .019, .019, -.21, -.154],
    [1.249, .022, .022, -.21, -.154, offWhite], [1.267, .022, .022, -.21, -.154, offWhite],
  ], 11)
  // A stitched night-blue patch with a folded paper aeroplane.
  s.oval(bag, tone(pack, .56), [0, 1.322, -.29], [.063, .046, .0058], 16, 6, [0, 0, -.05], .46)
  s.oval(bag, navy, [0, 1.322, -.293], [.059, .042, .0058], 16, 6, [0, 0, -.05], .46)
  s.patch(bag, offWhite, [[-.041, 1.343, -.3], [.002, 1.31, -.3], [.043, 1.322, -.3]], true)
  s.patch(bag, 0x82b7f0, [[-.041, 1.343, -.3], [-.005, 1.296, -.3], [.001, 1.307, -.3]], true)
  s.patch(bag, 0xb1e4f6, [[-.041, 1.343, -.3], [-.031, 1.311, -.3], [-.009, 1.305, -.3]], true)
  s.strand(bag, tone(pack, .66), [
    [-.141, 1.249, -.266, .002], [-.098, 1.253, -.287, .002], [-.051, 1.257, -.29, .002],
    [0, 1.258, -.292, .002], [.051, 1.257, -.29, .002], [.098, 1.253, -.287, .002], [.141, 1.249, -.266, .002],
  ], 5)
  s.patch(bag, 0xd5dce3, [[-.05, 1.107, -.326], [.05, 1.107, -.326], [.05, 1.094, -.326], [-.05, 1.094, -.326]])
  s.oval(bag, 0xffde82, [.123, 1.24, -.305], [.014, .016, .008], 8, 5)
  s.strand(bag, navy, [[.122, 1.31, -.289, .002], [.116, 1.265, -.298, .002], [.123, 1.251, -.305, .002]], 4)
}

export function dressArm(s: Sculpt, limb: Limb, spine: number, look: Clothes) {
  const { side: k, arm, elbow, hand } = limb
  const { hero, skin, female, jacket, outer, panel, accent } = look
  const x = (female ? .194 : .21) * k
  const e = .224 * k, w = .232 * k
  const cuff = tone(outer, .65)
  const n = hero ? 14 : 8
  const elbowMid: Bind = [arm, elbow, .5]
  const shoulder: Bind = [arm, spine, .44]
  const size = female && !physique(look.profile) ? .9 : 1
  const shirt = jacket ? panel : outer
  const sleeve: Loop[] = [
    [1.22, .065, .074, 0, e, jacket ? outer : tone(outer, .74)],
    [1.238, .069, .075, 0, e],
    [1.329, .073, .077, -.003, x + k * .007],
    [1.355, .075, .079, -.002, x + k * .005, jacket ? outer : shirt],
    [1.357, .076, .079, -.002, x + k * .005],
    [1.409, .076, .087, -.003, x],
    [1.438, .073, .085, -.004, x - k * .002, shirt, [arm, spine, .18]],
    [1.465, .056, .076, -.005, x - k * .013, shirt, shoulder],
    [1.482, .037, .046, -.005, x - k * .034, shirt, [arm, spine, .65]],
    [1.488, .013, .02, -.006, x - k * .051, shirt, spine],
  ]
  if (jacket) {
    sleeve[0][5] = sleeve[1][5] = sleeve[2][5] = outer
    sleeve.unshift(
      [.855, .039, .043, .002, w, cuff, elbow],
      [.897, .042, .046, .002, w, cuff, elbow],
      [.899, .049, .052, .002, w, outer, elbow],
      [.915, .061, .064, .002, w + k * .002, outer, elbow],
      [.961, .053, .062, .001, w, outer, elbow],
      [1.044, .068, .074, 0, e + k * .006, outer, elbow],
      [1.107, .068, .072, -.007, e, outer, [arm, elbow, .89]],
      [1.142, .066, .078, -.009, e, outer, elbowMid],
      [1.176, .067, .072, -.004, e, outer, [arm, elbow, .19]],
    )
  } else {
    s.loft(arm, skin, [
      [.833, .027, .032, .003, w, skin, [elbow, hand, .54]],
      [.88, .029, .037, .001, w, skin, elbow],
      [.997, .043, .046, 0, e + k * .004, skin, elbow],
      [1.061, .051, .054, 0, e, skin, elbow],
      [1.142, .044, .049, -.003, e, skin, elbowMid],
      [1.202, .049, .054, -.003, e, tone(skin, .91)],
      [1.254, .054, .055, 0, e, tone(skin, .63)],
    ], 8)
  }
  if (!hero) {
    for (let i = sleeve.length - 1; i >= 0; --i) {
      if ([.899, .961, 1.107, 1.176, 1.238, 1.329, 1.409, 1.482].includes(sleeve[i][0])) sleeve.splice(i, 1)
    }
  }
  s.loft(arm, shirt, sleeve, n, 1, (p, a, i) => {
    const y = p.y
    const wrinkle = .002 * sin(4 * a + y * 58) + .0026 * cos(5 * a - y * 103)
    const scale = size * (1 + wrinkle * 12)
    const cx = sleeve[i][4] || 0
    p.x = cx + (p.x - cx) * scale
    p.z *= scale
    if (y < 1.37) p.y += .0063 * cos(2 * a + 38 * y)
    if (y > 1.35 && y < 1.36) p.y += k * .027 * sin(a)
    return 1 + wrinkle * 29 - .25 * max(0, -k * sin(a))
  })
  if (hero && look.illustration === undefined) {
    s.strand(arm, tone(outer, .93), [
      [x + k * .077, 1.389, -.002, .008, .003],
      [x + k * .082, 1.298, -.003, .009, .003],
      [e + k * .068, 1.224, .002, .01, .003],
      [e + k * .07, 1.151, -.007, .01, .003, 1, elbowMid],
      [e + k * .074, 1.054, -.004, .009, .003, 1, elbow],
      [w + k * .058, .956, -.001, .008, .003, 1, elbow],
      [w + k * .048, .904, .001, .008, .003, 1, elbow],
    ], 5, [0, 0, 1])
    if (k > 0) {
      s.oval(arm, navy, [x + .071, 1.402, .008], [.008, .03, .029], 10, 6)
      s.oval(arm, accent, [x + .076, 1.403, .008], [.004, .022, .021], 10, 6)
      s.oval(arm, offWhite, [x + .079, 1.405, .008], [.003, .004, .018], 8, 4, [.46, 0, 0])
    } else {
      s.loft(elbow, ink, [
        [.827, .034, .038, .001, w], [.848, .034, .039, .002, w],
      ], 11, .87)
      s.oval(elbow, web, [w - .033, .837, .001], [.008, .019, .021], 10, 6)
      s.oval(elbow, 0x86cdce, [w - .04, .837, .002], [.003, .016, .017], 10, 5)
    }
  }

  // Hands rest palms-in. The fingers fold towards the thigh.
  s.loft(hand, skin, [
    [.764, .021, .038, .006, w, tone(skin, .83)],
    [.78, .026, .044, .005, w],
    [.81, .026, .04, .005, w],
    [.839, .026, .033, .002, w, skin, [elbow, hand, .64]],
    [.867, .03, .033, .003, w, tone(skin, .79), elbow],
  ], hero ? 10 : 6)
  if (hero) {
    for (let finger = 0; finger < 4; ++finger) {
      const z = .033 - .0184 * finger
      const len = [.059, .066, .061, .048][finger]
      const width = .0104 - .0007 * finger
      s.strand(limb.fingers, skin, [
        [w + .003 * k, .776, z, width * 1.06, width, 1, hand],
        [w + .003 * k, .767, z, width * 1.03, width, 1, [hand, limb.fingers, .68]],
        [w + .002 * k, .768 - len * .38, z, width],
        [w - .009 * k, .77 - len * .83, z + .002, width * .89],
        [w - .022 * k, .77 - len, z + .003, width * .75],
        [w - .026 * k, .771 - len, z + .004, .003],
      ], 6)
    }
  } else {
    s.oval(hand, skin, [w - .005 * k, .748, .006], [.018, .036, .036], 6, 4, [0, 0, -k * .22])
  }
  s.strand(hand, skin, [
    [w - .007 * k, .812, .027, .016], [w - .017 * k, .787, .043, .014],
    [w - .022 * k, .761, .048, .011], [w - .023 * k, .754, .045, .007],
  ], hero ? 7 : 5)
}

export function dressLeg(s: Sculpt, limb: Limb, hip: number, look: Clothes) {
  const { side: k, leg, knee, foot } = limb
  const { hero, female, shorts, pants, skin } = look
  const slim = female && !physique(look.profile)
  const x = k * .092, m = k * .098, a = k * .106
  const c = tone(pants, .71)
  const n = hero ? 16 : 9
  const seam: Bind = [leg, knee, .5]
  const trouser: Loop[] = [
    [.571, .075, .082, 0, m, shorts ? c : pants],
    [.61, .077, .086, -.002, m],
    [.696, .082, .094, .004, m - k * .001],
    [.798, .09, .113, .004, x + k * .002],
    [.859, .096, .122, -.002, x],
    [.886, .097, .124, -.006, x, pants, [leg, hip, .27]],
    [.922, .098, .127, -.01, x, pants, [leg, hip, .68]],
    [.967, .089, .114, -.011, x, pants, [leg, hip, .91]],
    [1.004, .077, .099, -.004, x, pants, hip],
  ]
  if (shorts) {
    s.loft(knee, skin, [
      [.096, .036, .038, 0, a],
      [.188, .034, .043, 0, a],
      [.301, .053, .062, -.014, a],
      [.378, .059, .064, -.011, m + .003 * k],
      [.464, .05, .054, 0, m, skin, [leg, knee, .85]],
      [.503, .05, .06, .006, m, skin, seam],
      [.552, .054, .064, .002, m, skin, leg],
      [.625, .062, .069, .004, m, tone(skin, .72), leg],
    ], 8)
    s.loft(knee, offWhite, [
      [.087, .038, .041, 0, a], [.191, .038, .046, 0, a], [.202, .041, .048, 0, a, navy],
    ], 8)
  } else {
    trouser.unshift(
      [.123, .046, .052, -.001, a, c, knee],
      [.161, .047, .054, -.001, a, c, knee],
      [.167, .059, .063, 0, a, pants, knee],
      [.194, .06, .065, -.002, a, pants, knee],
      [.235, .054, .063, -.003, a, pants, knee],
      [.333, .069, .074, -.012, a, pants, knee],
      [.397, .067, .075, -.01, m + .003 * k, pants, knee],
      [.452, .063, .074, -.002, m, pants, knee],
      [.487, .073, .079, 0, m, pants, [leg, knee, .76]],
      [.505, .071, .083, .003, m, pants, seam],
      [.542, .072, .081, .003, m, pants, [leg, knee, .15]],
    )
  }
  if (!hero) {
    for (let i = trouser.length - 1; i >= 0; --i) {
      if ([.167, .235, .397, .487, .542, .61, .798, .967].includes(trouser[i][0])) trouser.splice(i, 1)
    }
  }
  s.loft(leg, pants, trouser, n, .94, (p, angle, i) => {
    const y = p.y, cx = trouser[i][4] || 0
    const upper = clamp((y - .57) * 4)
    const fold = .003 * cos(5 * angle + y * 50) + .002 * sin(3 * angle - y * 76)
    const skirt = look.illustration === 3
    const flare = look.illustration === undefined || skirt ? 0 : .22 * clamp((.58 - y) * 3)
    const d = (skirt ? .82 : slim ? .91 : 1) + fold * (upper ? 4 : 13) + flare
    p.x = cx + (p.x - cx) * d
    p.z *= d
    // Transition from two separate tubes to the left and right halves of one waistband.
    if (y > .86) {
      const blend = clamp((y - .86) * 16)
      const waist = (y < .94 ? .187 : .175) * (slim ? .95 : 1)
      const outer = k * sin(angle)
      const edge = k * waist * max(-.04, outer * .94 + .06)
      p.x += (edge - p.x) * blend
      p.z += ((y < .94 ? .13 : .121) * cos(angle) - .011 - p.z) * blend
    }
    if (y < .57 && y > .161) p.y += .009 * sin(angle * 2 - y * 30)
    return 1 + fold * 25 - .35 * max(0, -k * sin(angle)) ** 2
  })
  if (hero && look.illustration === undefined) {
    const side = x + k * .09
    s.oval(leg, tone(pants, 1.19), [side, .723, -.021], [.012, .085, .077], 12, 6, [-.064, 0, 0], .43)
    s.oval(leg, c, [side + .008 * k, .793, -.019], [.011, .021, .078], 10, 5, [-.064, 0, 0], .4)
    s.oval(leg, 0x8b97a2, [side + .017 * k, .795, -.015], [.003, .004, .034], 8, 4, [0, 0, 0], .4)
    s.strand(leg, ink, [
      [side + k * .002, .845, .006, .004], [side - .008 * k, .892, .062, .004],
      [side - .026 * k, .954, .081, .0045, .004, 1, [leg, hip, .6]],
    ], 5)
    s.strand(knee, tone(pants, 1.29), [
      [a + k * .058, .193, -.003, .002], [a + k * .052, .235, -.003, .002],
      [a + k * .068, .33, -.012, .002], [m + k * .069, .397, -.01, .002],
      [m + k * .062, .452, -.002, .002], [m + k * .072, .497, .003, .002, .002, 1, seam],
    ], 5)
    s.loft(knee, 0xdedfd9, [
      [.069, .037, .041, 0, a], [.149, .037, .043, 0, a],
    ], 10)
  }
  sneaker(s, foot, a, k, look)
}

function sneaker(s: Sculpt, foot: number, a: number, k: number, look: Clothes) {
  const { hero, outer, accent, female } = look
  const midsole = 0xe8e7de
  const fabric = hero ? 0xf3f2e9 : [0x34393d, 0xded6c9, 0xf1f0e7, 0x794b44, 0x32466c, 0xe9e8d9, 0x464c51][look.variant % 7]
  const upper = hero || look.jacket ? outer : 0x546171
  const n = hero ? 18 : 10
  const shape: Loop[] = [
    [.001, .055, .136, .048, a, ink],
    [.009, .059, .145, .048, a, navy],
    [.01, .06, .146, .048, a, midsole],
    [.032, .061, .143, .048, a, offWhite],
    [.042, .059, .14, .048, a, 0xbac4cb],
    [.052, .057, .138, .048, a, fabric],
    [.068, .055, .131, .046, a, fabric],
    [.083, .053, .121, .041, a, fabric],
    [.103, .051, .089, .021, a, fabric],
    [.132, .049, .067, .004, a, upper],
    [.145, .047, .055, -.003, a, upper],
    [.143, .035, .048, -.003, a, navy],
  ]
  if (!hero) shape.splice(4, 2)
  s.loft(foot, fabric, shape, n, .79, (p, angle) => {
    const f = cos(angle)
    const y = p.y
    const z = p.z
    const toe = clamp((z - .124) * 17)
    p.x = a + (p.x - a) * (.93 + .13 * f) * (female ? .93 : 1) - k * .009 * max(0, f) ** 3
    if (y < .04) p.y += toe * .013
    else if (y >= .083) p.y -= clamp((z - .06) * 13) * (.015 + .005 * clamp((y - .09) * 20))
  })
  if (!hero) return
  for (const side of [-1, 1]) {
    const offset = a + side * .053
    s.strand(foot, outer, [
      [offset - side * .012, .088, -.054, .01, .002],
      [offset - side * .003, .076, -.01, .011, .003],
      [offset, .056, .059, .009, .003],
      [offset + side * .002, .066, .101, .004, .002],
    ], 6, [0, 1, 0])
    s.strand(foot, accent, [
      [offset - .004 * side, .097, .007, .004, .002],
      [offset, .072, .053, .004, .002], [offset, .06, .081, .003, .002],
    ], 5, [0, 1, 0])
  }
  s.oval(foot, tone(fabric, .82), [a, .104, .084], [.037, .014, .061], 10, 5, [.61, 0, 0])
  for (let i = 0; i < 5; ++i) {
    const z = .056 + i * .015
    const y = .138 - i * .01
    s.strand(foot, offWhite, [
      [a - .032, y - .013, z - .005, .0025], [a, y, z, .0028], [a + .032, y - .014, z + .005, .0025],
    ], 5)
  }
  s.strand(foot, accent, [
    [a, .052, -.09, .011, .003], [a, .097, -.075, .011, .004],
    [a, .144, -.064, .01, .003], [a, .158, -.073, .009, .003], [a, .14, -.075, .009, .003],
  ], 5)
}
