import { outfits, linen, thread } from '../../../../../engine/avatar/illustratedKits.js'
import type { Clothes } from './peopleClothes'
import { type Sculpt, type Loop, type Path, type Bind, abs, clamp, cos, max, sin, tone, PI, TAU } from './peopleMesh'

export function applyOutfit(person: Clothes, id: number) {
  const kit = outfits[id]
  if (!kit) return
  person.illustration = id
  person.outer = person.panel = kit.jacket
  person.pants = kit.pants
  person.pack = id === 0 ? 0x262b3a : 0
  person.accent = thread
}

// A single loft includes both layers. Reserve three columns either side of
// the centre line for the T-shirt and the folded edge of the outer garment.
export function illustratedTop(s: Sculpt, hip: number, spine: number, look: Clothes, id: number) {
  const { outer, pants, female } = look
  const shirt = id === 1, sweater = id === 4
  const open = !shirt && !sweater
  const knit = id === 3 || id === 5
  const hem = .952 + outfits[id].bottom * .00072
  const width = female ? .92 : 1
  const seam: Bind = [hip, spine, .45]
  const top = Math.max(1.052, hem + .012)
  s.loft(hip, pants, [
    [.933, .149, .105, -.009], [.97, .174 * width, .123, -.009],
    [top - .032, .164 * width, .121, -.006],
    [top - .029, .166 * width, .122, -.006, 0, tone(pants, .68)],
    [top, .162 * width, .116, -.003, 0, pants, seam],
  ], 24, .87)
  const waist = knit || shirt ? .183 : .193
  const rows: Loop[] = [
    [hem, waist, .146, 0, 0, outer, seam],
    [hem + .02, waist + .004, .149, 0, 0, outer, seam],
    [1.139, .181, .136], [1.218, .187, .141],
    [1.303, .204, female ? .161 : .15, .003],
    [1.377, .219, .149, .004], [1.429, .223, .132, .003],
    [1.465, .216, .118], [1.491, .172, .099],
    [1.515, .089, .08], [1.513, .056, .061],
  ]
  const segments = 40
  const index = (a: number) => Math.round((a < PI ? a : TAU - a) * segments / TAU)
  const edge = tone(outer, .68)
  const chest = (a: number, i: number) => {
    if (!open) return outer
    const j = index(a)
    if (j < 3) return i > 9 ? thread : linen
    return j === 3 ? edge : outer
  }
  const line: Path[] = []
  s.loft(spine, outer, rows, segments, 1, (p, angle, i) => {
    const j = index(angle)
    let a = angle
    if (open) {
      const gap = (knit ? .215 : id === 2 ? .34 : .275) + .2 * clamp((p.y - 1.42) * 11)
        + (knit ? .02 : .18) * clamp((1.19 - p.y) * 5)
      a = (angle > PI ? -1 : 1) * (j < 3 ? gap * j / 2 : gap + .018 + (PI - gap - .018) * (j - 3) / 17)
    }
    const front = max(0, cos(a))
    const fold = (.0028 * sin(11 * a + p.y * 22) + .003 * sin(6 * a - p.y * 35)) * abs(sin(a))
    const lift = open && j >= 3 ? .009 : 0
    p.x = (rows[i][1] * width + lift + fold) * sin(a)
    p.z = (rows[i][2] + lift + fold) * cos(a) + (rows[i][3] || 0)
    p.y -= clamp((p.y - 1.45) * 17) * front * (shirt ? .047 : .031)
    if (i > 5) p.y -= .016 * sin(a) ** 2
    if (j === (open ? 3 : 0) && angle < PI && i < 10) {
      line.push([p.x, p.y, p.z + .003, knit ? .007 : .004, .003, 1, rows[i][6] ?? spine])
    }
    return (i === 0 ? .74 : 1) + fold * 29 - .19 * sin(a) ** 4 - (open && j === 2 ? .24 : 0)
  }, true, chest)
  s.loft(spine, sweater || shirt || id === 2 ? linen : outer, [
    [1.489, .081, .081], [1.519, .077, .076],
    [sweater || shirt ? 1.542 : 1.527, .071, .071], [1.522, .051, .052],
  ], 20, 1, (p, a) => { p.y -= (shirt ? .047 : .027) * max(0, cos(a)) ** 3 })
  if (!sweater) {
    if (open) s.strand(spine, outer, line.map(([x, ...rest]): Path => [-x, ...rest]))
    s.strand(spine, shirt ? thread : outer, line)
    if (id !== 0) {
      for (const [x, y, z, , , , joint] of line.slice(1, 7)) {
        s.oval(joint!, knit ? linen : 0xcbbdaa, [x, y, z + .004], [.0055, .0055, .0028], 7, 3)
      }
    }
  }
  if (shirt || sweater || id === 2) {
    for (const k of [-1, 1]) {
      s.patch(spine, shirt ? thread : id === 2 ? outer : linen, [
        [k * .064, 1.425, .146], [k * .096, 1.481, .097],
        [k * .056, 1.525, .062], [k * .009, 1.475, .118],
      ], k < 0)
    }
  }
}

export function pleats(s: Sculpt, hip: number, pants: number) {
  s.loft(hip, pants, [
    [.571, .235, .177], [.578, .236, .179], [.721, .219, .17],
    [.925, .192, .154, -.006], [1.023, .18, .138], [1.065, .157, .128],
  ], 64, .96, (p, a) => {
    const fold = cos(16 * a) * clamp((1.03 - p.y) * 3.8)
    p.x += .011 * sin(a) * fold
    p.z += .012 * cos(a) * fold
    return .84 + .24 * fold
  }, false)
}
