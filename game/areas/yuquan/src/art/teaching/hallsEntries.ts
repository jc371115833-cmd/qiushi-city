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
      if (p.open) {
        const y = .12 * (i + 1)
        p.slab(0, y - .022, depth + .013, w + (3 - i) * .04, .044, .026, 0xd7d5c8)
        p.horizontal(0, y + .002, depth - .068, w, .028, 0x746f65)
        // Stagger the tread joints and continue the top course onto the porch.
        const run = i === 3 ? depth : .38
        for (let j = -4; j <= 4; j++) {
          p.horizontal((j + (i % 2 ? .5 : 0)) * w / 10, y + .003, depth - run / 2, .009, run, 0x807d77)
        }
      }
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
  if (p.open && p.m.near) {
    // Layer the exposed timber tails below the edge of the little tiled roof.
    // The barrel texture has ten full rolls between its inset UV edges.
    p.slab(0, y - .173, d + .356, width, .067, .211, 0x472f27)
    for (let i = 0; i < n * 10; i++) {
      const u = (i + .5) * width / (n * 10) - x
      p.slab(u, y - .228, d + .205, .119, .135, .57, 0x86402d)
      p.face(u, y - .228, d + .493, .084, .094, 0xd9c7a5)
      p.m.beam(p.p(u, y + .058, d + .091), p.p(u, y + .01, d + .485), .046, 0x4e5051, 5)
    }
  }
  for (const sign of [-1, 1]) {
    p.m.beam(p.p(sign * x, y, d + .48), p.p(sign * x, y + .65, d - .66), .11, 0x534f4b, 5)
    p.slab(sign * x, y + .71, d - .66, .2, .29, .22, 0x544e45, Cell.smooth, true)
  }
}

/** Projecting stepped stone brackets below the three bays of the portico. */
function bracket(p: Plane, u: number, y: number, d: number, sign: number) {
  const pt = (x: number, h: number, z: number) => p.p(u - sign * x, y - h, d + z)
  const profile = [[.2, 0], [.92, 0], [.92, .108], [.719, .132], [.68, .239],
    [.562, .258], [.343, .508], [.2, .514]]
  for (let i = 1; i < profile.length; i++) {
    const [a, b] = profile[i - 1], [x, h] = profile[i]
    const near = pt(x, h, .152), far = pt(x, h, -.152)
    p.m.quad(pt(a, b, .152), near, far, pt(a, b, -.152), 0xbdb6a9)
    if (i > 1) for (const z of [-.152, .152]) {
      p.m.quad(pt(.2, 0, z), pt(a, b, z), pt(x, h, z), null, 0xcec8bd)
    }
  }
}

function stoneScreen(p: Plane, u: number, y: number) {
  p.face(u, y, 2.536, 1.256, 1.85, white, Cell.portalGrate)
  for (const side of [-1, 1]) {
    p.slab(u + side * .672, y, 2.56, .105, 1.913, .127, 0xd4d1c8)
    p.face(u + side * .61, y, 2.546, .044, 1.83, 0x796e63)
  }
  p.slab(u, y + .957, 2.563, 1.484, .12, .171, 0xd6d2c6)
  p.slab(u, y - .968, 2.595, 1.51, .119, .272, 0xbdb8ae)
  p.slab(u, y - 1.046, 2.569, 1.443, .048, .181, 0x918a83)
}

/** The fourth hall has a flat balcony with daylight between the rail posts. */
function balcony(p: Plane, w: number, y: number) {
  const d = 2.526
  const step = w / 3
  for (const rise of [-.294, .424]) {
    p.slab(0, y + rise, d, w + .71, .129, .307, 0xdedbd1, Cell.smooth, true)
    for (const sign of [-1, 1]) {
      p.slab(sign * w / 2, y + rise, d / 2, .292, .129, d, 0xdedbd1, Cell.smooth, true)
    }
  }
  for (const i of [-1.5, -.5, .5, 1.5]) {
    const u = i * step
    p.slab(u, y, d, .354, 1.052, .364, 0xd3cfc3, Cell.smooth, true)
    p.slab(u, y + .515, d, .424, .125, .425, marble, Cell.smooth, true)
    p.face(u, y + .035, d + .19, .25, .615, white, Cell.cornice)
  }
  for (const i of [-1, 0, 1]) {
    // A rail across the lower third separates each pair of openings.
    p.slab(i * step, y - .07, d, step - .31, .081, .141, 0xbfbab0, Cell.smooth, true)
    for (const j of [-1.5, -.5, .5, 1.5]) {
      p.slab(i * step + j * (step - .33) / 5, y + .06, d, .117, .627, .19, marble, Cell.smooth, true)
    }
  }
  for (const sign of [-1, 1]) for (const depth of [.585, 1.164, 1.743]) {
    p.slab(sign * w / 2, y + .058, depth, .184, .632, .121, marble, Cell.smooth, true)
  }
}

// The third hall has a darker parapet with carved blocks over the columns.
function carvedParapet(p: Plane, w: number, y: number) {
  const stone = 0xaea99f
  p.slab(0, y, 2.526, w + .55, .777, .165, stone, Cell.baluster, true)
  for (const i of [-1, 0, 1]) p.face(i * w / 3, y, 2.636, w / 3 - .24, .698, white, Cell.brackets)
  p.slab(0, y + .436, 2.526, w + .79, .127, .325, granite, Cell.smooth, true)
  for (const i of [-1.5, -.5, .5, 1.5]) {
    p.slab(i * w / 3, y, 2.57, .329, 1.07, .366, stone, Cell.smooth, true)
    p.slab(i * w / 3, y + .553, 2.57, .405, .112, .44, marble, Cell.smooth, true)
    p.face(i * w / 3, y + .027, 2.759, .285, .285, white, Cell.petal)
  }
  for (const k of [-1, 1]) {
    p.slab(k * (w / 2 + .13), y, 1.21, .18, .8, 2.58, stone, Cell.smooth, true)
    stoneLion(p, (w / 2 + .62) * k)
  }
}

// The College of Optical Science records the pair of stone lions at the
// entrance. Stance and carved detail are approximated at pedestrian scale.
// https://www.zju.edu.cn/2016/1208/c32787a1514555/page.psp
function stoneLion(p: Plane, u: number) {
  const m = p.m
  p.slab(u, .4, 3.86, .719, .76, .76, 0xa9aba5, Cell.panel, true)
  p.slab(u, .78, 3.86, .799, .1, .84, 0xafada5, Cell.smooth, true)
  p.slab(u, .193, 3.86, .787, .136, .82, 0x83837e, Cell.stoneBase, true)
  p.slab(u, .691, 3.86, .768, .079, .808, 0x87857c, Cell.smooth, true)
  p.face(u, .466, 4.248, .424, .321, 0xd4d3cb, Cell.petal)
  if (!m.near) return
  const sculpt = (x: number, y: number, d: number, w: number, h: number, depth: number, col: number) => {
    const sides = w > .13 ? 8 : 5
    const point = (i: number, a: number) => p.p(u + x + Math.cos(i) * Math.cos(a) * w, y + Math.sin(a) * h, 3.86 + d + Math.sin(i) * Math.cos(a) * depth)
    for (let i = 0; i < sides; i++) for (let j = -2; j < 2; j++) {
      const a = i * Math.PI * 2 / sides, b = (i + 1) * Math.PI * 2 / sides
      const r = j * Math.PI / 4, t = (j + 1) * Math.PI / 4
      if (j === -2) m.quad(point(b, t), point(a, t), point(a, r), null, col)
      else m.quad(point(a, r), point(b, r), point(b, t), j === 1 ? null : point(a, t), col)
    }
  }
  const stone = 0x98978d, detail = 0x77786e, shade = 0x52544f
  // Seat, breast, collar and bell.
  sculpt(0, 1.13, -.094, .264, .33, .284, stone)
  sculpt(0, 1.249, .048, .236, .269, .197, 0xaaa898)
  sculpt(0, 1.251, .037, .25, .071, .229, shade)
  sculpt(0, 1.189, .254, .047, .072, .051, 0xb0a994)
  // A scalloped mane surrounds the brow. Split lower jaw and muzzle so
  // the mouth is readable in profile as well as from the front.
  sculpt(0, 1.492, .037, .275, .253, .257, detail)
  for (let j = -4; j <= 4; j++) {
    const a = j * .483
    sculpt(.261 * Math.sin(a), 1.485 + .236 * Math.cos(a), .034, .093, .092, .136, j % 2 ? stone : 0x838478)
  }
  sculpt(0, 1.395, .254, .135, .057, .108, stone)
  sculpt(0, 1.445, .258, .148, .042, .121, shade)
  sculpt(0, 1.556, .352, .077, .048, .055, 0x66665f)
  for (const s of [-1, 1]) {
    sculpt(.074 * s, 1.491, .298, .104, .068, .089, 0xaca99f)
    sculpt(.113 * s, 1.588, .237, .068, .058, .058, 0xb4b3a7)
    sculpt(.113 * s, 1.584, .282, .033, .032, .024, shade)
    m.beam(p.p(u + .052 * s, 1.633, 4.123), p.p(u + .197 * s, 1.67, 4.062), .043, stone, 6, .033)
    sculpt(.193 * s, 1.013, -.119, .128, .188, .206, stone)
    sculpt(.137 * s, 1.079, .156, .09, .217, .091, stone)
    sculpt(.137 * s, .883, .209, .119, .072, .135, stone)
    for (const offset of [-.066, 0, .066]) sculpt(.137 * s + offset, .863, .308, .042, .047, .052, 0xaaa99e)
  }
}

export function portico(p: Plane) {
  const m = p.m, early = m.no <= 2, tower = m.no === 3 || m.no === 4
  const w = early ? 9.4 : tower ? 10.1 : 9.1
  const step = w / 3
  const y = early ? 5.29 : tower ? 4.96 : 4.58
  const d = 2.22
  const stone = m.no === 3 ? 0xaaa69e : m.no === 1 ? 0xe5e3dd : p.open ? 0xd5d3cb : 0xd5cbb8
  approach(p, w + 1.02, 2.96, early)
  // Recessed timber transoms with an independent area of lamp light inside.
  p.face(0, (y + .26) / 2, .166, w + .29, y - .26, p.open ? 0xbcb7ac : 0x605a50, Cell.stone, 1, .5)
  for (const k of [-1, 0, 1]) {
    const center = k * step, dw = k === 0 ? (p.open ? 2.56 : step * .82) : step * .63
    if (k || !p.open) {
      p.face(center, 2.21, .205, dw + .23, 3.46, 0x34291f)
      p.face(center, 2.145, .232, dw, 3.33, p.open ? white : 0xcac3b9, k ? Cell.timber : Cell.glassDoor)
      if (p.open && m.near) {
        for (const side of [-1, 1]) {
          const u = center + side * .097
          p.cylinder(u, 1.543, 1.922, .318, .022, 0xcaa563, 8)
          for (const height of [1.561, 1.905]) p.slab(u, height, .274, .052, .057, .094, 0xa98653)
        }
        p.slab(center, 2.14, .253, .042, 3.316, .049, 0x5b3526)
        p.slab(center, 3.041, .262, dw, .09, .062, wood)
      }
    }
    if (m.mid) {
      for (const sign of [-1, 1]) p.slab(center + sign * (dw + .12) * .5, 2.16, .245, .116, 3.43, .136, wood)
      p.slab(center, 3.904, .246, dw + .235, .16, .15, wood)
      if (p.open) {
        p.slab(center, 3.986, .261, dw + .336, .056, .235, 0x76513b)
        if (early || m.no === 3) for (const sign of [-1, 1]) bracket(p, center + sign * step / 2, y - .35, d, sign)
        continue
      }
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
    p.cylinder(u, .89, y - .28, d, early ? .313 : .272, stone, p.open && m.near ? 20 : m.mid ? 12 : 6, early ? .288 : .25)
    if (m.mid) {
      p.cylinder(u, .982, 1.063, d, .348, coping, 12, .321)
      p.cylinder(u, 1.06, 1.135, d, .322, rail, 12)
      p.cylinder(u, y - .58, y - .35, d, .286, stone, 10, .39)
      p.slab(u, y - .362, d, .784, .202, .77, stone, Cell.smooth, true)
      if (p.open && m.near) {
        p.slab(u, .555, d, .748, .113, .77, 0xaba597, Cell.smooth, true)
        p.slab(u, .936, d, .763, .073, .779, 0xd5d1c7, Cell.smooth, true)
        p.cylinder(u, 1.136, 1.206, d, .339, 0xded9c8, 16, early ? .315 : .274)
        p.cylinder(u, y - .65, y - .576, d, early ? .299 : .265, marble, 16, .317)
        p.slab(u, y - .434, d, .823, .05, .813, 0xaea99e, Cell.smooth, true)
      }
      if (!early && !p.open) p.slab(u, y + .652, d + .312, .31, .416, .938, 0xb7afa1, Cell.petal, true)
      p.face(u, y, d + .468, .31, .63, white, Cell.cornice)
    }
  }
  p.slab(0, y, 1.345, w + .88, .71, 2.62, stone, Cell.smooth, true)
  for (const k of [-1, 0, 1]) p.face(k * step, y, 2.68, step - .5, .64, 0xe2dccf,
    early ? Cell.panel : p.open ? Cell.brackets : Cell.frieze)
  if (p.open) {
    p.slab(0, y - .34, 2.657, w + .987, .072, .194, 0xafa99c)
    p.slab(0, y + .309, 2.67, w + .995, .064, .162, marble)
    p.slab(0, y + .012, 2.689, 2.21, .589, .056, 0x7a6b56)
  }
  if (m.mid) {
    p.slab(0, y + .41, 1.38, w + 1.13, .16, 2.83, 0xc6baad, Cell.smooth, true)
    p.slab(0, y + .576, 1.476, w + 1.32, .18, 3, 0x9a9285, Cell.smooth, true)
    for (const i of [-1, 0, 1]) {
      p.horizontal(i * step, y - .37, 1.05, 1.9, 1.65, white, m.no === 2 || m.no === 4 ? Cell.panel : Cell.petal)
      if (p.open && m.near) {
        for (const sign of [-1, 1]) p.slab(i * step + sign * (step / 2 - .082), y - .412, 1.19,
          .164, .122, 2.032, 0xc9c2b2, Cell.smooth, true)
        p.slab(i * step, y - .422, 1.025, .424, .069, .429, 0x574d42)
      }
      p.slab(i * step, y - .481, 1.025, .31, .16, .31, 0xe8dfb2, Cell.dim, true)
      p.horizontal(i * step, y - .568, 1.025, .322, .322, white, Cell.dim)
    }
  }
  if (early) {
    for (const k of [-1, 1]) {
      const u = k * (w / 2 + 1.91)
      p.slab(u, 4.06, 1.22, 3.88, 8.12, 2.53, 0xcec5b4, Cell.stone, true)
      p.tiled(u, 4.48, 2.498, 3.88, 5.64, 0xdddcd7, Cell.stone, 4, 2.94, .79, .74)
      p.slab(u, .77, 1.32, 3.95, 1.54, 2.74, granite, Cell.stoneBase)
      p.slab(u, 1.49, 1.31, 4.17, .218, 2.98, coping)
      for (const at of [2.69, 5.687]) stoneScreen(p, u + k * .168, at)
      p.slab(u, 7.367, 1.289, 4.017, .155, 2.693, 0xaeaba4)
      for (const dir of [-1, 1]) {
        p.slab(u + dir * 1.748, 7.777, 2.604, .525, .634, .115, white, Cell.petal)
      }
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
    if (m.no === 1) {
      p.slab(-5.41, 3.048, 2.573, .949, 1.33, .104, 0x8d7350)
      p.slab(-5.41, 3.37, 2.623, .914, .595, .053, white, Cell.plaque)
      p.slab(-5.41, 2.728, 2.623, .914, .596, .053, 0xd0b177)
      for (let j = 0; j < 3; j++) p.face(-5.41, 2.832 - j * .111, 2.654, j === 1 ? .695 : .469, .021, 0x846d4e)
    } else p.slab(5.41, 2.796, 2.58, .98, .56, .083, white, Cell.plaque)
  } else if (m.no === 3) {
    carvedParapet(p, w, y + 1.03)
  } else if (m.no === 4) {
    balcony(p, w, y + 1.03)
  } else {
    const railing = y + 1.03
    p.slab(0, railing, 2.526, w + .55, .81, .165, 0xb9b1a7, Cell.baluster, true)
    if (m.mid) for (const i of [-1, 0, 1]) p.face(i * step, railing, 2.636, step - .21, .712, white, Cell.brackets)
    p.slab(0, railing + .46, 2.526, w + .8, .11, .315, granite, Cell.smooth, true)
    for (const k of [-1.5, -.5, .5, 1.5]) p.slab(k * step, railing, 2.54, .31, 1.05, .31, coping, Cell.smooth, true)
    for (const k of [-1, 1]) {
      p.slab(k * (w / 2 + .16), railing, 1.21, .18, .8, 2.58, coping, Cell.smooth, true)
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
