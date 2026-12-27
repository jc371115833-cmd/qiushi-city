import { Cell } from './hallsAtlas'
import { Plane, XYZ, white, granite, coping, sandstone } from './hallsMesh'

const wood = 0x4b3024
const rail = 0xbab5a5
const marble = 0xd0c7b8

function approach(p: Plane, w: number, apron: number, balustrade = false) {
  if (p.m.near) {
    for (let i = 0; i < 4; i++) {
      const depth = apron + (4 - i) * .38
      p.slab(0, .06 + .12 * i, depth / 2, w + (3 - i) * .04, .12, depth, i % 2 ? 0xb9b3a6 : 0xaaa698)
      p.face(0, .024 + .12 * i, depth + .014, w, .046, 0x837e76)
    }
  } else p.slab(0, .24, apron / 2 + .4, w, .48, apron + .8, granite)
  if (!balustrade || !p.m.mid) return
  for (const side of [-1, 1]) {
    const u = side * (w * .5 - .17)
    p.slab(u, .49, apron * .5 + .42, .32, .37, apron + .58, granite, Cell.smooth, true)
    p.slab(u, .89, apron * .5 + .27, .19, .46, apron + .14, rail, Cell.baluster, true)
    p.slab(u, 1.18, apron * .5 + .27, .27, .105, apron + .2, marble, Cell.smooth, true)
    for (const d of [.38, apron + .38]) {
      p.slab(u, 1.01, d, .28, 1.11, .29, coping, Cell.smooth, true)
      p.slab(u, 1.46, d, .34, .09, .33, rail, Cell.smooth, true)
      p.cylinder(u, 1.53, 1.68, d, .18, coping, 8, .07)
    }
    p.m.beam(p.p(u, .32, apron + .55), p.p(u, .535, apron + .55), .27, granite, 8)
  }
}

function tiledAwning(p: Plane, y: number, width: number, d: number) {
  const x = width / 2
  const profile = [[d - .66, y + .63], [d - .4, y + .23], [d + .1, y + .05], [d + .44, y]]
  const n = p.m.near ? Math.ceil(width / 2.25) : 2
  for (let i = 0; i < n; i++) {
    const u0 = width * i / n - x, u1 = u0 + width / n
    for (let j = 1; j < profile.length; j++) {
      const [front, low] = profile[j], [back, high] = profile[j - 1]
      p.m.quad(p.p(u0, low, front), p.p(u1, low, front), p.p(u1, high, back), p.p(u0, high, back), white, Cell.barrel)
    }
    p.face((u0 + u1) / 2, y - .08, d + .445, width / n, .17, white, Cell.tiles)
    p.horizontal((u0 + u1) / 2, y - .152, d, width / n, .89, white, Cell.eave)
  }
  p.slab(0, y - .22, d - .45, width - .14, .23, .93, 0x63372b, Cell.smooth, true)
  p.slab(0, y + .595, d - .66, width + .02, .15, .16, 0x504b45, Cell.smooth, true)
  for (const sign of [-1, 1]) {
    p.m.beam(p.p(sign * x, y, d + .48), p.p(sign * x, y + .65, d - .66), .11, 0x534f4b, 5)
    p.slab(sign * x, y + .71, d - .66, .2, .29, .22, 0x544e45, Cell.smooth, true)
  }
}

function stoneLion(p: Plane, u: number) {
  const m = p.m
  p.slab(u, .4, 3.86, .72, .76, .76, 0x94958d, Cell.panel, true)
  p.slab(u, .78, 3.86, .8, .1, .84, 0xa29f94, Cell.smooth, true)
  if (!m.near) return
  const sculpt = (x: number, y: number, d: number, w: number, h: number, depth: number, col: number) => {
    const point = (i: number, a: number) => p.p(u + x + Math.cos(i) * Math.cos(a) * w, y + Math.sin(a) * h, 3.86 + d + Math.sin(i) * Math.cos(a) * depth)
    for (let i = 0; i < 7; i++) for (let j = -2; j < 2; j++) {
      const a = i * Math.PI * 2 / 7, b = (i + 1) * Math.PI * 2 / 7
      const r = j * Math.PI / 4, t = (j + 1) * Math.PI / 4
      if (j === -2) m.quad(point(b, t), point(a, t), point(a, r), null, col)
      else m.quad(point(a, r), point(b, r), point(b, t), j === 1 ? null : point(a, t), col)
    }
  }
  const stone = 0x919286, detail = 0x717467
  sculpt(0, 1.15, -.085, .25, .33, .28, stone)
  sculpt(0, 1.51, .03, .293, .28, .26, detail)
  sculpt(0, 1.455, .216, .157, .125, .12, stone)
  for (const s of [-1, 1]) {
    sculpt(.132 * s, 1.61, .231, .05, .046, .043, 0x545851)
    sculpt(.21 * s, 1.71, .07, .083, .11, .095, stone)
    sculpt(.14 * s, 1.074, .15, .098, .25, .095, stone)
  }
}

export function portico(p: Plane) {
  const m = p.m, early = m.no <= 2, tower = m.no === 3 || m.no === 4
  const w = early ? 9.4 : tower ? 10.1 : 9.1
  const step = w / 3
  const y = early ? 5.29 : tower ? 4.96 : 4.58
  const d = 2.22
  const stone = early ? 0xc8c1b5 : tower ? 0xb6afa4 : 0xd5cbb8
  approach(p, w + 1.02, 2.96, early)
  // Recessed timber transoms with an independent area of lamp light inside.
  p.face(0, (y + .26) / 2, .166, w + .29, y - .26, 0x605a50, Cell.stone, 1, .5)
  for (const k of [-1, 0, 1]) {
    const center = k * step, dw = k === 0 ? step * .82 : step * .63
    p.face(center, 2.21, .205, dw + .23, 3.46, 0x34291f)
    p.face(center, 2.145, .232, dw, 3.33, 0xcac3b9, k ? Cell.timber : Cell.glassDoor)
    if (m.mid) {
      for (const sign of [-1, 1]) p.slab(center + sign * (dw + .12) * .5, 2.16, .245, .116, 3.43, .136, wood)
      p.slab(center, 3.904, .246, dw + .235, .16, .15, wood)
      for (const sign of [-1, 1]) {
        const u = center + sign * step / 2, t = y - .3
        const pts: XYZ[] = [[u, t, d], [u - sign * .86, t, d], [u - sign * .59, t - .21, d], [u, t - .63, d]]
        m.quad(pts[0], pts[1], pts[2], pts[3], stone)
      }
    }
  }
  // Square plinths, round shafts and collar stones. All stand clear of the wall.
  for (const k of [-1.5, -.5, .5, 1.5]) {
    const u = k * step
    p.slab(u, .73, d, .72, .5, .74, rail, Cell.smooth, true)
    p.cylinder(u, .89, y - .28, d, early ? .313 : .272, stone, m.mid ? 12 : 6, early ? .288 : .25)
    if (m.mid) {
      p.cylinder(u, .982, 1.063, d, .348, coping, 12, .321)
      p.cylinder(u, 1.06, 1.135, d, .322, rail, 12)
      p.cylinder(u, y - .58, y - .35, d, .286, stone, 10, .39)
      p.slab(u, y - .362, d, .784, .202, .77, stone, Cell.smooth, true)
      if (!early) p.slab(u, y + .652, d + .312, .31, .416, .938, 0xb7afa1, Cell.petal, true)
      p.face(u, y, d + .468, .31, .63, white, Cell.cornice)
    }
  }
  p.slab(0, y, 1.345, w + .88, .71, 2.62, stone, Cell.smooth, true)
  for (const k of [-1, 0, 1]) p.face(k * step, y, 2.68, step - .5, .64, 0xe2dccf, early ? Cell.panel : Cell.frieze)
  if (m.mid) {
    p.slab(0, y + .41, 1.38, w + 1.13, .16, 2.83, 0xc6baad, Cell.smooth, true)
    p.slab(0, y + .576, 1.476, w + 1.32, .18, 3, 0x9a9285, Cell.smooth, true)
    for (const i of [-1, 0, 1]) {
      p.horizontal(i * step, y - .37, 1.05, 1.9, 1.65, white, Cell.petal)
      p.slab(i * step, y - .481, 1.025, .31, .16, .31, 0xe8dfb2, Cell.dim, true)
      p.horizontal(i * step, y - .568, 1.025, .322, .322, white, Cell.dim)
    }
  }
  if (early) {
    for (const k of [-1, 1]) {
      const u = k * (w / 2 + 1.91)
      p.slab(u, 4.06, 1.22, 3.88, 8.12, 2.53, 0xcec5b4, Cell.stone, true)
      if (m.mid) p.tiled(u, 4.48, 2.498, 3.88, 5.64, 0xcfc9bc, Cell.stone, 4, 2.94, .79, .74)
      p.slab(u, .77, 1.32, 3.95, 1.54, 2.74, granite, Cell.stoneBase)
      p.slab(u, 1.49, 1.31, 4.17, .218, 2.98, coping)
      p.face(u + k * .168, 2.69, 2.56, 1.23, 1.84, white, Cell.portalGrate)
      p.slab(u + k * .168, 1.72, 2.54, 1.38, .12, .23, granite)
      p.slab(u, 7.76, 1.225, 4.093, .715, 2.744, coping, Cell.frieze)
      p.slab(u, 8.18, 1.223, 4.135, .176, 2.85, 0xa09990)
    }
    p.slab(0, 7.34, .97, w, 1.186, 1.76, granite, Cell.panel, true)
    if (m.mid) {
      for (const i of [-1, 0, 1]) p.face(i * w / 3, 7.386, 1.868, w / 3 - .22, .78, 0xf6f4ee, Cell.panel)
      for (const i of [-.5, .5]) p.face(i * w / 3, 7.386, 1.892, .46, .52, white, Cell.petal)
    }
    p.slab(0, 7.97, .97, w + .16, .13, 1.92, coping)
    p.slab(0, 6.27, 1.04, w, 1.2, 1.88, 0x8d8579)
    tiledAwning(p, 6.023, w + .08, 2.593)
    p.slab(m.no === 1 ? -5.41 : 5.41, 2.796, 2.58, .98, .56, .083, white, Cell.plaque)
  } else {
    const railing = y + 1.03
    p.slab(0, railing, 2.526, w + .55, .81, .165, 0xb9b1a7, Cell.baluster, true)
    if (m.mid) for (const i of [-1, 0, 1]) p.face(i * step, railing, 2.636, step - .21, .712, white, Cell.brackets)
    p.slab(0, railing + .46, 2.526, w + .8, .11, .315, granite, Cell.smooth, true)
    for (const k of [-1.5, -.5, .5, 1.5]) p.slab(k * step, railing, 2.54, .31, 1.05, .31, coping, Cell.smooth, true)
    for (const k of [-1, 1]) {
      p.slab(k * (w / 2 + .16), railing, 1.21, .18, .8, 2.58, coping, Cell.smooth, true)
      if (m.no === 3) stoneLion(p, (w / 2 + .62) * k)
    }
  }
  p.slab(0, y + .012, 2.74, 2.1, .54, .082, white, Cell.tablet + m.no - 1)
}

export function sideDoor(p: Plane, hanging: boolean, wide = false) {
  const count = wide ? 3 : 1
  const w = wide ? 6.15 : 2.32
  approach(p, w + .86, .4)
  for (let k = 0; k < count; k++) {
    const u = (k - (count - 1) * .5) * (w / count)
    p.slab(u, 2.001, .13, w / count, 3.17, .22, 0xe1d8cb, Cell.timber)
  }
  for (const k of [-1, 1]) {
    p.slab(k * w * .5, 2.073, .209, .24, 3.21, .33, hanging ? wood : sandstone)
  }
  p.slab(0, 3.67, .642, w + 1.09, .214, 1.32, hanging ? wood : granite)
  if (hanging) {
    tiledAwning(p, 4.01, w + 1.36, 1.038)
    for (const k of [-1, 1]) {
      p.cylinder(k * w / 2, 3.08, 3.71, 1.06, .13, wood)
      p.cylinder(k * w / 2, 2.9, 3.13, 1.06, .017, 0x604533, 8, .18)
    }
  }
}
