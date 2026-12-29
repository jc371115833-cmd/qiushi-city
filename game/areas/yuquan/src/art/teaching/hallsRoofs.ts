import * as T from 'three'
import { Cell } from './hallsAtlas'
import { HallMesh, Plane, XYZ, XZ, white, sandstone, coping, dark } from './hallsMesh'

const ridges = 0x434345
const rafter = 0x69372d

function inside(x: number, z: number, loop: XZ[]) {
  let hit = false
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
    const [a, b] = loop[j], [c, d] = loop[i]
    if ((b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a) hit = !hit
  }
  return hit
}

/** Recess the roof surface below the parapet and add asphalt strips and a
 * compact mechanical cluster in one sheltered area of each large roof. */
export function terrace(m: HallMesh, loop: XZ[], h: number, tower: boolean) {
  const floor = h - (m.no <= 2 ? .98 : .71)
  m.roof(loop, floor, 0x837e78)
  if (!m.mid) return
  const ax = loop.map(v => v[0]), az = loop.map(v => v[1])
  const x0 = Math.min(...ax), x1 = Math.max(...ax), z0 = Math.min(...az), z1 = Math.max(...az)
  const nx = Math.max(1, Math.round((x1 - x0 - 1.1) / 4.8))
  const nz = Math.max(1, Math.round((z1 - z0 - 1.1) / 5.3))
  const dx = (x1 - x0 - 1.1) / nx, dz = (z1 - z0 - 1.1) / nz
  const p = new Plane(m, 0, 0, 0, 1)
  const candidates: XZ[] = []
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + .55 + (i + .5) * dx, z = z0 + .55 + (j + .5) * dz
    if (![-.5, .5].every(a => [-.5, .5].every(b => inside(x + a * dx, z + b * dz, loop)))) continue
    const shade = 233 + (i * 29 + j * 17) % 21
    p.horizontal(x, floor + .028, z, dx, dz, shade * 0x010101, Cell.terrace)
    if (i > 0 && i < nx - 1) candidates.push([x, z])
  }
  if (tower || candidates.length < 3) return
  const [x, z] = candidates[Math.floor(candidates.length * (m.no % 2 === 0 ? .69 : .32))]
  const frame = p.at(x, z)
  frame.slab(0, floor + .11, 0, 4.2, .208, 2.4, 0xa9a396, Cell.smooth, true)
  for (const u of [-1.35, 0, 1.35]) {
    frame.slab(u, floor + .77, 0, 1.15, 1.15, 1.21, 0xc5c3bb, Cell.louver, true)
    frame.horizontal(u, floor + 1.364, 0, 1.13, 1.13, white, Cell.drain)
    frame.face(u, floor + .77, -.617, 1.06, 1.06, 0xc3bbb2, Cell.louver)
  }
  const mid = Math.floor(candidates.length / 2)
  if (m.no > 2 && candidates.length >= 10) {
    const [ex, ez] = candidates[mid + (m.no % 2 === 0 ? -1 : 1)]
    if (Math.abs(ex - x) + Math.abs(ez - z) < 6) return
    frame.slab(ex - x, floor + 1.14, ez - z, 3.17, 2.28, 3.9, 0xb7aa98, Cell.stone, true)
    frame.face(ex - x, floor + 1.11, ez - z + 1.97, 1.1, 2.16, 0x857f72, Cell.louver)
    frame.slab(ex - x, floor + 2.36, ez - z, 3.56, .229, 4.16, 0x959089, Cell.smooth, true)
    frame.horizontal(ex - x, floor + 2.5, ez - z, 3.52, 4.14, white, Cell.flashing)
  }
}

// The 1950s designs replaced traditional roof animals with doves. The raised
// tail and fan of feathers are particularly visible in silhouette from the road.
function dove(p: Plane, u: number, y: number, d: number, size: number, flip: number) {
  const m = p.m
  const path = [[-.28, .05], [-.66, .13], [-.43, .22], [-.39, .49], [-.23, .79],
    [-.06, .94], [.13, .99], [.07, .79], [.01, .6], [.02, .46], [.15, .32], [.26, .45],
    [.37, .5], [.49, .45], [.58, .37], [.45, .34], [.42, .18], [.26, .02], [.1, 0]]
  const pt = (x: number, h: number, z: number) => p.p(u + x * size * flip, y + h * size, d + z * size)
  for (const [i, j, k] of T.ShapeUtils.triangulateShape(path.map(v => new T.Vector2(v[0], v[1])), [])) {
    m.quad(pt(path[i][0], path[i][1], 0), pt(path[j][0], path[j][1], 0), pt(path[k][0], path[k][1], 0), null, 0xf2eee3)
  }
  m.beam(pt(-.42, .17, 0), pt(.26, .17, 0), size * .04, 0xe7e3d6, 6, size * .18)
  m.beam(pt(.26, .17, 0), pt(.385, .426, 0), size * .18, 0xe7e3d6, 6, size * .085)
  if (size > .75) {
    m.beam(pt(.39, .427, -.09), pt(.39, .427, .09), size * .02, 0x632f25, 5)
    for (let k = 0; k < 4; k++) {
      const [x, v] = path[k + 3]
      m.beam(pt(-.12, .24, .012), pt(x + .03, v - .03, .012), .013, 0xb9b8b1, 3)
    }
  }
}

export function palaceRoof(m: HallMesh, x: number, z: number, width: number, depth: number, h: number) {
  const p = new Plane(m, x, z, -1, 0)
  const ridge = width * .45, end = width * .5 + 1.76, edge = depth * .5 + 1.72
  const rise = 6.7, knee = .64
  const along = m.near ? 20 : 12
  const section = m.near ? [0, .13, .26, .39, .52, knee, .76, .88, .96, 1] : [0, .28, knee, .85, 1]
  const span = (t: number) => ridge + (end - ridge) * Math.max(0, (t - knee) / (1 - knee))
  const curve = (t: number) => h + rise * Math.pow(1 - t, 1.56) + .095 * Math.pow(t, 10)
  const lift = (u: number, t: number) => .73 * Math.pow(Math.max(0, (Math.abs(u) - .7) / .3), 2.6) * Math.pow(t, 2.6)
  const surface = (u: number, t: number, f: number, dh = 0) => {
    const up = lift(u, t)
    return p.p(span(t) * u, curve(t) + up + dh, f * (edge * t + up * .38))
  }
  const side = (u: number, t: number, f: number, dh = 0) => p.p(span(t) * f, curve(t) + lift(u, t) + dh, u * (edge * t + lift(1, t) * .38))
  const panel = (a: XYZ, b: XYZ, c: XYZ, d: XYZ) => m.quad(a, b, c, d, m.mid ? white : 0x43434b, m.mid ? Cell.barrel : Cell.smooth, .86, 1)
  // Bilaterally curved slopes, with the short hip opening into a painted gable.
  for (const f of [-1, 1]) {
    for (let j = 1; j < section.length; j++) {
      const t = section[j], t0 = section[j - 1]
      for (let k = 0; k < along; k++) {
        const u0 = k * 2 / along - 1, u1 = (k + 1) * 2 / along - 1
        panel(surface(u0, t, f), surface(u1, t, f), surface(u1, t0, f), surface(u0, t0, f))
      }
      const v0 = surface(f, t0, 1), v1 = surface(f, t, 1)
      const v2 = surface(f, t, -1), v3 = surface(f, t0, -1)
      if (t > knee) {
        const divisions = m.mid ? 8 : 3
        for (let k = 0; k < divisions; k++) {
          const u0 = k * 2 / divisions - 1, u1 = (k + 1) * 2 / divisions - 1
          panel(side(u0, t, f), side(u1, t, f), side(u1, t0, f), side(u0, t0, f))
        }
      } else {
        m.quad(v2, v1, v0, t0 === 0 ? null : v3, 0x28473e)
      }
      for (const g of [-1, 1]) {
        const radius = t <= knee ? .18 : .185
        m.beam(surface(g, t0, f, radius), surface(g, t, f, radius), radius, ridges, m.mid ? 7 : 4)
        if (m.mid) m.beam(surface(g, t0, f, -.045), surface(g, t, f, -.045), .13, 0x312c2a, 5)
      }
    }
    // Lower eave and a dark timber soffit. The colour transition simulates
    // occlusion by the wall, including when dynamic shadows are disabled.
    for (const [fn, n, world] of [[surface, along, width], [side, Math.round(along * .55), depth]] as const) {
      for (let i = 0; i < n; i++) {
        const u0 = i * 2 / n - 1, u1 = (i + 1) * 2 / n - 1
        const a = fn(u0, 1, f), b = fn(u1, 1, f)
        const c = fn(u1, 1, f, -.27), d = fn(u0, 1, f, -.27)
        const inside = (v: XYZ): XYZ => [x + (v[0] - x) * .78, h - .47, z + (v[2] - z) * .78]
        m.quad(d, c, b, a, white, Cell.tiles)
        m.quad(d, c, inside(c), inside(d), white, Cell.eave, .9, .36)
        if (m.mid && fn === surface) m.beam(d, c, .071, 0x35443d, 6)
        if (m.near) {
          const count = Math.ceil(world / n / .412)
          for (let j = 0; j < count; j++) {
            const pt = fn(u0 + (j + .5) / count * (u1 - u0), 1, f, -.367)
            m.beam(inside(pt), pt, .099, rafter, 4)
            const [x, y, z] = pt
            const end = new Plane(m, x, z, fn === surface ? -f : 0, fn === surface ? 0 : f)
            end.m.quad(end.p(-.079, y, .003), end.p(0, y - .079, .003),
              end.p(.079, y, .003), end.p(0, y + .079, .003), 0xe0c5a1)
          }
        }
      }
    }
    const fascia = new Plane(m, x, z + f * ridge, 0, f)
    m.quad(fascia.p(-6, h + 1.65, .04), fascia.p(6, h + 1.65, .04), fascia.p(0, h + 6.56, .04), null, white, Cell.gable)
    if (m.mid) {
      dove(p, f * ridge, h + rise + .24, 0, 1.3, -f)
      for (const g of [-1, 1]) {
        const [xx, yy, zz] = surface(f, knee, g, .36)
        dove(new Plane(m, xx, zz, 0, 1), 0, yy, 0, .65, g)
        if (m.near) for (let j = 0; j < 6; j++) {
          const [x1, y1, z1] = surface(f, knee + (j + .76) * (1 - knee) / 6, g, .35)
          dove(new Plane(m, x1, z1, -.707, .707 * f * g), 0, y1, 0, .36, f)
        }
      }
    }
  }
  p.slab(0, h + rise + .14, 0, ridge * 2 + .25, .4, .46, ridges, Cell.smooth, true)
  p.slab(0, h + rise + .32, 0, ridge * 2 + .35, .085, .57, dark, Cell.smooth, true)
}

export function towerRoof(m: HallMesh, x: number, z: number, base: number) {
  const half = 7.15, eave = half + 1.32, h = base + 3.42
  const apex: XYZ = [x, h + 2.26, z]
  for (const [s, c] of [[0, 1], [-1, 0], [0, -1], [1, 0]]) {
    const p = new Plane(m, x, z, s, c)
    p.face(0, base + 1.29, half, 2 * half + .06, 4.23, sandstone, Cell.stone, .78, .76)
    p.slab(0, base + .23, half, half * 2 + .6, .19, .51, coping)
    for (const i of [-1, 0, 1]) {
      const u = i * 3.2
      p.face(u, base + 1.78, half + .04, 2.65, 2.1, 0xe3ecec, Cell.glass + 8 + (3 + i + m.no) % 8)
      if (m.mid) p.slab(u, base + .694, half + .121, 2.74, .097, .32, 0xc7bdad)
    }
    for (const i of [-1.5, -.5, .5, 1.5]) {
      const u = i * 3.2
      p.face(u, base + 1.65, half + .055, .57, 3.35, 0xffe1ca, Cell.paleBrick)
      if (m.mid) {
        p.slab(u, h - .26, half + .4, .17, .32, 1.6, rafter, Cell.smooth, true)
        p.slab(u, h - .31, half + .817, .299, .167, 1.168, 0x823c2b, Cell.smooth, true)
        p.slab(u, h - .509, half + .445, .261, .251, .79, 0x663427, Cell.smooth, true)
        p.face(u, h - .306, half + 1.411, .185, .094, 0xc7af87)
        m.beam(p.p(u, h - .809, half + .006), p.p(u, h - .355, half + 1.058), .095, rafter, 5)
      }
    }
    p.horizontal(0, h - .11, half, 2 * eave, 2.7, 0xc8bca4)
    p.slab(0, h, eave, 2 * eave + .08, .22, .2, m.no === 3 ? 0x345f5a : 0x4d4c47)
    if (m.mid) {
      p.slab(0, h - .137, eave - .08, 2 * eave, .08, .19, 0x613a2a)
      p.slab(0, h + .089, eave, 2 * eave + .14, .098, .254, 0x3d3a36)
      p.tiled(0, h + .085, eave + .136, 2 * eave, .096, white, Cell.tiles, 1.092, .096)
    }
    const a = p.p(-eave, h, eave)
    // Maintain the barrel-tile scale on a tapering slope. Each course sheds
    // two tilesheets, while the pitch remains continuous across the hips.
    const rows = m.near ? 4 : m.mid ? 3 : 1
    const unit = eave / rows
    const point = (j: number, k: number) => p.p(unit * k, h + 2.26 * (1 - j / rows), unit * j)
    for (let j = rows; j >= 1; j--) {
      for (let k = 1 - j; k < j - 1; k++) {
        m.quad(point(j, k), point(j, k + 1), point(j - 1, k + 1), point(j - 1, k), 0xc2ddd7, Cell.barrel)
      }
      for (const sign of [-1, 1]) {
        m.quad(point(j, sign * j), point(j, sign * (j - 1)), point(j - 1, sign * (j - 1)), null, 0xc2ddd7, Cell.barrel, 1, 1, 1)
      }
    }
    m.beam(a, apex, .096, 0x485b56, 5)
  }
  const center = new Plane(m, x, z, 0, 1)
  center.cylinder(0, h + 2.22, h + 2.7, 0, .25, 0x827353, 8, .09)
  center.cylinder(0, h + 2.62, h + 3.28, 0, .095, 0x97865d, 8, .008)
}
