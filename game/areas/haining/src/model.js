import { buildBridge, lakeFinish } from './bridge.js'
import { buildGround, surfaceSamples } from './ground.js'
export { archCentres, bridgeHeight } from './bridge.js'

// Campus11 local coordinates: x east, z south, y up. Five floats per vertex.
export const metres = 57 / 27.5
export function buildCampus() {
  const P = Math.PI,
    S = Math.sin,
    C = Math.cos,
    cream = 0xede0c7,
    brick = 0xa35840,
    tile = 0x424854,
    glass = 0x344c59,
    stone = 0xccc2b1,
    road = 0x777e81,
    grass = 0x7a914f,
    water = 0x428492,
    white = 0xf5f2dc
  let seed = 711,
    R = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
    A = new Float32Array(2000000),
    N = 0,
    groups = []
  // Register footprints before tessellation. The bridge is a raised surface
  // with rails, not a row of impassable piers on the pedestrian layer.
  const solids = [], buildings = [], saplings = [], lamps = [], flagRuns = []
  function obstacle(x, z, a, b, y, h, radial = false) {
    if (y > 1 || y + h < 0.24 || !a || !b || !h || (radial && a > 10 && y + h <= 0.38)) return
    const group = groups.at(-1).name
    if (group === '求真湖 · 启尔桥') return
    if (group === '钟楼' || group === 'Clock_Dress') {
      x = 382 + (x - 382) * 0.72
      z = 324 + (z - 324) * 0.72
      a *= 0.72
      b *= 0.72
    }
    solids.push({ x, z, a, b, y, top: y + h, radial })
  }
  function group(name, x, z, h, info) {
    groups.push({ name, start: N / 5, x, z, h, info })
  }
  function v(p, c, m) {
    if (N + 5 > A.length) {
      let a = new Float32Array(A.length * 2)
      a.set(A)
      A = a
    }
    A[N++] = p[0]
    A[N++] = p[1]
    A[N++] = p[2]
    A[N++] = c
    A[N++] = m || 0
  }
  let face = 0
  function tri(a, b, c, k, m) {
    let ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2])
    let f = face || (Math.abs(ny) > 0.000001 ? (ny > 0 ? 1 : -1) : 0)
    if (f >= 0) {
      v(a, k, m)
      v(b, k, m)
      v(c, k, m)
    }
    if (f <= 0) {
      v(c, k, m)
      v(b, k, m)
      v(a, k, m)
    }
  }
  function q(a, b, c, d, k, m) {
    tri(a, b, c, k, m)
    tri(c, d, a, k, m)
  }
  function flat(x, z, w, l, y, k, m) {
    q(
      [x - w / 2, y, z - l / 2],
      [x + w / 2, y, z - l / 2],
      [x + w / 2, y, z + l / 2],
      [x - w / 2, y, z + l / 2],
      k,
      m,
    )
  }
  function box(x, z, w, l, y, h, c, m = 0, t = 1, u = t) {
    obstacle(x, z, w / 2, l / 2, y, h)
    let r = (a, b, d) =>
        [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([i, j]) => [x + (i * w * b) / 2, a, z + (j * l * d) / 2]),
      a = r(y, 1, 1),
      b = r(y + h, t, u)
    face = -1
    for (let i = 0; i < 4; i++) {
      let j = (i + 1) % 4
      q(a[i], a[j], b[j], b[i], c, m)
    }
    q(...b, c, m === 1 ? 0 : m)
    face = 0
  }
  function disc(x, z, w, l, y, h, c, t = 1, n = 32, m = 0, phi = 0) {
    obstacle(x, z, w, l, y, h, true)
    for (let i = 0; i < n; i++) {
      let p = (j, r, v) => [x + w * r * C((j * 2 * P) / n + phi), v, z + l * r * S((j * 2 * P) / n + phi)],
        a = p(i, t, y + h),
        b = p(i + 1, t, y + h)
      face = -1
      if (h) q(p(i, 1, y), p(i + 1, 1, y), b, a, c, m)
      if (t) tri([x, y + h, z], a, b, c, m)
      face = 0
    }
  }
  function line(x, z, X, Z, w, k, y = 0.055, m = 0) {
    let l = Math.hypot(x - X, z - Z),
      i = ((Z - z) * w) / l / 2,
      j = ((x - X) * w) / l / 2
    q([x + i, y, z + j], [X + i, y, Z + j], [X - i, y, Z - j], [x - i, y, z - j], k, m)
  }
  function path(a, w, k, y, m) {
    for (let i = 2; i < a.length; i += 2) {
      line(...a.slice(i - 2, i + 2), w, k, y + ((i / 2) % 2) * 0.003, m)
      disc(a[i], a[i + 1], w / 2, w / 2, y - 0.008, 0, k, 1, 14, m)
    }
  }
  function poly(a, x, z, y, c, m) {
    for (let i = 0; i < a.length; i += 2) {
      let j = (i + 2) % a.length
      tri([x, y, z], [a[i], y, a[i + 1]], [a[j], y, a[j + 1]], c, m)
    }
  }
  group('地形与河网')
  flat(340, 350, 1100, 1100, -0.12, grass, 3)
  let lake = [
    260, 298, 278, 287, 282, 272, 301, 265, 333, 266, 345, 276, 365, 279, 365, 305, 374, 318, 371, 343, 356,
    365, 365, 378, 340, 381, 326, 379, 307, 383, 282, 384, 262, 376, 254, 360, 250, 349, 239, 343, 242, 316,
    249, 303, 260, 298,
  ]
  path(lake, 5, stone, -0.053, 9)
  // Small stands of reeds follow the shore in short, irregular patches.
  // Their feet stay on the water side, clear of the paved walking line.
  for (let j = 0; j + 3 < lake.length; j += 2) {
    const dx = lake[j + 2] - lake[j], dz = lake[j + 3] - lake[j + 1]
    const size = Math.hypot(dx, dz)
    for (let i = 0; i < size * 2; i++) {
      const t = i / (size * 2)
      const x = lake[j] + dx * t, z = lake[j + 1] + dz * t
      if (Math.abs(x - 307) < 7 || S(x * 0.53 + z * 0.47) < 0.18) continue
      for (let k = 0; k < 6; k++) {
        const a = k * 2.39 + j * 1.75 + i * 0.39, shift = 0.35 + 0.27 * C(3 * a)
        const bx = x - dz / size * shift, bz = z + dx / size * shift
        const p = (s) => [bx - s * S(a), -0.03, bz + s * C(a)]
        tri(p(-0.047), p(0.047), [bx + 0.23 * C(a), 0.32 + 0.21 * S(a) ** 2, bz + 0.22 * S(a)],
          [0x658844, 0x92ac53, 0x7c963d][k % 3])
      }
    }
  }
  poly(lake, 306, 323, 0, water, 4)
  path(
    [
      194, 90, 169, 154, 135, 240, 120, 316, 126, 363, 174, 438, 211, 533, 235, 570, 270, 582, 374, 583, 439,
      554, 480, 493, 537, 378, 570, 304, 566, 143, 535, 95,
    ],
    12,
    water,
    0,
    4,
  )
  path([382, 381, 401, 401, 406, 455, 430, 482, 475, 493], 7, water, 0, 4)
  disc(394, 586, 72, 48, 0.001, 0, water, 1, 50, 4)
  path([286, 138, 289, 181, 276, 239, 296, 268], 5, water, 0, 4)
  function arch(x, z, y, r, spring, top, depth, c, axis = 0) {
    let pt = (u, h, t) => (axis ? [x + t, h, z + u] : [x + u, h, z + t])
    for (let i = 0; i < 12; i++) {
      let a = (i * P) / 12,
        b = a + P / 12,
        u = r * C(a),
        v = r * C(b),
        h = spring + r * S(a),
        H = spring + r * S(b)
      for (let s of [-depth / 2, depth / 2]) q(pt(u, h, s), pt(v, H, s), pt(v, top, s), pt(u, top, s), c)
      q(pt(u, h, -depth / 2), pt(v, H, -depth / 2), pt(v, H, depth / 2), pt(u, h, depth / 2), cream)
    }
    for (let s of [-1, 1]) {
      let a = pt(s * (r + 0.16), y, 0)
      box(a[0], a[2], axis ? depth : 0.32, axis ? 0.32 : depth, y, top - y, c)
    }
  }
  group('求真湖 · 启尔桥', 307, 322, 5, '南北向十五孔桥，南端连接学术大讲堂。拱形与坡度按游戏比例估算。')
  // Stepped aprons soften the drop from the bridge deck to the lakeside.
  flat(307, 254, 6.8, 20, 0.012, stone, lakeFinish.deck)
  flat(307, 259, 6, 10, 0.113, stone, lakeFinish.deck)
  flat(307, 261, 5.2, 7, 0.204, stone, lakeFinish.deck)
  box(307, 266, 4.4, 12.01, 0, 0.289, stone, lakeFinish.deck)
  box(307, 380, 4.4, 16.01, 0, 0.289, stone, lakeFinish.deck)
  buildBridge(q, box)
  group('南门', 307, 548, 7, '五跨拱门与南北景观轴。中间拱门较宽，浅色石材包边。')
  for (let i = -2; i <= 2; i++) {
    let x = 307 + i * 6.35,
      r = i === 0 ? 2.78 : 2.34
    arch(x, 548, 0, r, 1.46, 5.38, 2.8, brick)
    for (let s of [-1, 1])
      box(x + (s * (3.175 + r + 0.32)) / 2, 548, 3.175 - r - 0.32, 2.798, 0, 5.38, brick, 1)
  }
  box(307, 548, 33.6, 3.7, 5.37, 0.42, cream)
  box(307, 548, 34, 4, 5.79, 0.16, tile)

  function hall(x, z, w, l, f = 4, kind = 0) {
    let h = f * 1.91 + 0.28,
      col = kind === 3 ? cream : brick
    buildings.push({ x, z, w, l })
    flat(x, z, w + 1, l + 1, 0.082, stone)
    box(x, z, w, l, 0.08, h, col, 1)
    box(x, z, w + 0.16, l + 0.16, 0, kind === 1 ? 2.14 : 0.52, stone, 9)
    box(x, z, w + 0.25, l + 0.25, 0.12, 0.13, 0xb8ac96)
    box(x, z, w + 0.23, l + 0.23, kind === 1 ? 2.11 : 0.49, 0.068, cream)
    box(x, z, w + 0.25, l + 0.25, h - 0.11, 0.28, cream)
    box(
      x,
      z,
      w + 0.74,
      l + 0.74,
      h + 0.17,
      kind === 2 ? 0.23 : 1.38,
      tile,
      5,
      kind === 2 ? 1 : w > l ? 0.76 : 0.12,
      kind === 2 ? 1 : w > l ? 0.12 : 0.76,
    )
    if (kind === 2)
      for (let i = -1; i < 2; i++) box(x + w * i * 0.24, z, w * 0.16, l * 0.46, h + 0.4, 0.52, 0x657078)
    for (const a of [0, 1])
      for (const s of [-1, 1]) {
        const L = a ? l : w,
          n = Math.max(2, Math.round(L / 1.8)),
          step = L / n
        const wall = (u, y, b, H, t, k, m) => {
          const X = x + (a ? s * (w / 2 + t) : u),
            Z = z + (a ? u : s * (l / 2 + t))
          face = a ? -s : s
          if (a) q([X, y, Z - b / 2], [X, y, Z + b / 2], [X, y + H, Z + b / 2], [X, y + H, Z - b / 2], k, m)
          else q([X - b / 2, y, Z], [X + b / 2, y, Z], [X + b / 2, y + H, Z], [X - b / 2, y + H, Z], k, m)
          face = 0
        }
        if (kind === 1 && f === 4) {
          wall(0, h - 1.64, L - 0.16, 1.51, 0.228, glass, 6)
          for (let i = 0; i <= n; i++)
            wall((i / n - 0.5) * (L - 0.21), h - 1.67, 0.109, 1.67, 0.262, 0x25373e)
        }
        for (let k = 0; k < n; k++) {
          let u = (k + 0.5) * step - L / 2
          wall(u, 0.49, step * (kind === 2 ? 0.68 : 0.54), h - 0.61, 0.098, glass, 6)
          if (kind !== 3) {
            wall(u, 0.5, 0.058, h - 0.69, 0.121, tile)
            for (let j = 0; j < f; j++) wall(u, j * 1.91 + 1.46, step * 0.56, 0.067, 0.122, tile)
          }
          if (kind !== 3) {
            let W = step * (kind === 2 ? 0.68 : 0.54)
            for (let t of [-1, 1]) wall(u + t * W * 0.48, 0.46, 0.048, h - 0.58, 0.13, 0x272d35)
            for (let j = 0; j < f; j++) {
              let l1 = u
              wall(l1, j * 1.91 + 0.49, W, 0.056, 0.128, tile)
              if (kind !== 2)
                box(
                  x + (a ? s * (w / 2 + 0.12) : u),
                  z + (a ? u : s * (l / 2 + 0.12)),
                  a ? 0.28 : W + 0.16,
                  a ? W + 0.16 : 0.28,
                  j * 1.91 + 0.4,
                  0.089,
                  cream,
                )
            }
          }
          if (k % 3 === 0 && kind !== 3) {
            let t = u - step / 2 + 0.08
            box(
              x + (a ? (s * w) / 2 : t),
              z + (a ? t : (s * l) / 2),
              a ? 0.38 : 0.28,
              a ? 0.28 : 0.38,
              0.28,
              h - 0.39,
              col,
              1,
            )
          }
          if (kind !== 3) wall(u, 0.3, step * 0.63, 0.17, 0.105, cream)
        }
        if (kind !== 3)
          for (let j = 1; j < f; j++)
            wall(0, j * 1.91 + 0.05, L, 0.5, 0.11, j === 1 && kind === 1 ? cream : brick, 1)
        if (!a && w > 13 && kind !== 3) {
          for (let i = -1; i <= 1; i++)
            arch(x + i * 2.65, z + s * (l / 2 + 0.66), 0, 1.15, 1.02, 2.38, 1.12, kind === 1 ? cream : brick)
          box(x, z + s * (l / 2 + 0.66), 8.55, 1.62, 2.37, 0.14, cream)
          box(x, z + s * (l / 2 + 0.14), 2.16, 0.32, 0, 1.95, glass)
        }
      }
  }
  // Keep a walkable lane between the residential wings.
  // North and south portals line up with the interior lantern workshop.
  function opening(x, z, width, depth, floors) {
    const wing = width / 2 - 1.95
    for (const s of [-1, 1]) hall(x + s * (1.95 + wing / 2), z, wing, depth, floors, 1)
    if (floors === 1) {
      box(x, z, 4.1, depth, 2.12, 0.26, cream)
      box(x, z, 4.5, depth + 0.65, 2.38, 0.42, tile, 5, 0.87, 0.72)
    } else {
      box(x, z, 3.9, depth, 2.34, 5.65, brick, 1)
      box(x, z, 4.2, depth + 0.4, 8, 0.3, cream)
      box(x, z, 4.4, depth + 0.65, 8.3, 1.15, tile, 5, 0.85, 0.18)
      for (const side of [-1, 1]) {
        for (let i = -1; i <= 1; i++)
          for (let h = 2.87; h < 7.2; h += 1.9) {
            box(x + i, z + side * (depth / 2 + 0.05), 0.61, 0.13, h, 1.2, glass, 6)
            box(x + i, z + side * (depth / 2 + 0.13), 0.79, 0.24, h - 0.08, 0.11, cream)
          }
      }
    }
    for (const s of [-1, 1]) {
      box(x + s * 1.75, z, 0.35, depth, 0.08, 2.34, cream)
      box(x + s * 1.73, z, 0.43, depth + 0.05, 0.08, 0.36, stone)
      lamps.push([x, z + s * (depth / 2 - 0.49), 1.96])
    }
  }
  function court(x, z, w, l, f = 4, k = 0, b = 6) {
    flat(x, z, w, l, 0.09, 0xbfb6a6)
    flat(x, z, w - 2 * b - 2, l - 2 * b - 2, 0.1, grass, 3)
    for (let s of [-1, 1]) {
      if (b === 7) opening(x, z + (s * (l - b)) / 2, w, b, f)
      else hall(x, z + (s * (l - b)) / 2, w, b, f, k)
      hall(x + (s * (w - b)) / 2, z, b, l - 2 * b, f, k)
    }
  }
  function gable(x, z, s) {
    box(x, z, 3, 8, 0, 10.1, brick, 1)
    box(x, z, 3.3, 8.3, 10.1, 2.4, brick, 1, 1, 0)
    for (let t of [-1, 1]) {
      beam([x + s * 1.71, 10.06, z + t * 4.12], [x + s * 1.71, 12.5, z], 0.18, cream)
      box(x + s * 1.92, z + t * 2.34, 0.51, 0.57, 0, 10.41, brick, 1)
      for (let h of [0.22, 1.22, 7.12, 9.7, 10.36])
        box(x + s * 1.92, z + t * 2.34, 0.62, 0.74, h, 0.122, cream)
      for (let j = 0; j < 4; j++) {
        let Z = z + t * (5.41 + j * 2.6)
        arch(x + s * 1.18, Z, 0.07, 1.14, 1.23, 2.63, 1.78, brick, 1)
        for (let k = 0; k < 12; k++) {
          let p = (a) => [x + s * 2.106, 1.23 + 1.2 * S(a), Z + 1.2 * C(a)]
          beam(p((k * P) / 12), p(((k + 1) * P) / 12), 0.106, cream)
        }
      }
      box(x + s * 1.15, z + t * 9.3, 2.2, 10.54, 2.63, 0.147, stone)
    }
    for (let k = -2; k <= 2; k++) box(x + s * 1.63, z + k * 0.75, 0.076, 0.066, 1.1, 7.36, 0x735537)
    for (let h of [1.58, 3.87, 6.01, 7.5]) box(x + s * 1.65, z, 0.114, 3.91, h, 0.16, cream)
    for (let j = 0; j < 18; j++) {
      let p = (a) => [x + s * 1.74, 10.58 + 0.5 * S(a), z + 0.5 * C(a)]
      tri([x + s * 1.74, 10.58, z], p((j * P) / 9), p(((j + 1) * P) / 9), glass)
      beam(p((j * P) / 9), p(((j + 1) * P) / 9), 0.076, stone)
    }
    box(x + s * 1.51, z, 0.1, 4, 1.1, 7.2, glass, 6)
    arch(x + s * 1.8, z, 0, 2, 7.1, 10.2, 0.5, brick, 1)
    for (let i of [-1, 1]) box(x + s * 1.6, z + i * 3.4, 0.5, 0.64, 0, 10.6, brick, 1)
  }
  for (let s of [-1, 1]) {
    let x = 307 + s * 45
    group(
      s < 0 ? '浙江大学伊利诺伊大学厄巴纳香槟校区联合学院' : '浙江大学爱丁堡大学联合学院',
      x,
      493,
      12,
      '方院广场侧的联合学院组团。参考实景中的连续竖窗、轴线山墙与红砖院落。',
    )
    for (let t of [-1, 1]) {
      court(x, 492 + t * 27.6, 48, 20, 5, 0, 5.6)
      gable(x - s * 23.4, 492 + t * 27.6, -s)
    }
    court(x - s * 8, 492, 27, 21, 4, 0, 5.4)
    for (let t of [-1, 1]) hall(x - s * 17, 492 + t * 14, 5, 7, 3)
  }
  for (let [name, x, z, w, l, f, k] of [
    ['国际联合商学院', 252, 423, 22, 27, 4, 0],
    ['南教学楼', 364, 415, 23, 42, 4, 0],
    ['文理楼', 364, 267, 32, 21, 4, 2],
    ['北教学楼 A', 406, 267, 27, 20, 4, 2],
    ['北教学楼 B', 410, 296, 19, 29, 4, 2],
    ['学生中心', 406, 355, 30, 36, 4, 1],
    ['学术交流中心', 187, 385, 42, 43, 4, 1],
  ]) {
    group(name, x, z, 11, '依据校方地图定位，楼层及内院细节按建筑类型近似。')
    court(x, z, w, l, f, k, 5.45)
  }
  for (let [name, x, z, w, l, f, k] of [
    ['行政楼', 254, 397, 16, 11, 4, 0],
    ['多功能厅', 279, 405, 17, 16, 3, 0],
    ['8 号楼', 337, 405, 17, 16, 3, 0],
    ['校医院', 467, 163, 14, 13, 3, 1],
    ['教职公寓', 165, 325, 26, 17, 5, 1],
  ]) {
    group(name, x, z, 10, '按校方地图的外接轮廓和中心位置建立体量。')
    hall(x, z, w, l, f, k)
  }
  for (let s of [-1, 1]) {
    let x = 307 + s * 23
    group(s < 0 ? '西讲堂' : '东讲堂', x, 429, 7, '对称分布在大草坪北端。')
    disc(x, 429, 6.3, 6.3, 0, 5.7, brick, 1, 8, 1, P / 8)
    disc(x, 429, 6.65, 6.65, 5.7, 1, tile, 0.77, 8, 5, P / 8)
    hall(x - s * 7.4, 429, 6.3, 10, 3)
  }
  for (let [name, x, z, w, l] of [
    ['惟学书院', 458, 281, 40, 51],
    ['来同书院', 515, 281, 40, 51],
    ['观通书院', 500, 353, 55, 55],
    ['书院组团（南）', 474, 419, 56, 45],
  ]) {
    group(name, x, z, 10, '红砖与浅色石材基座、灰色坡顶和双院落。院内分隔按同类书院近似。')
    court(x, z, w, l, 4, 1, 7)
    opening(x, z, w - 14, 4, 1)
    flat(x, z, 2.48, l + 11, 0.117, stone, 8)
    for (const side of [-1, 1]) {
      const lane = z + side * (l / 2 - 5) / 2
      if (name !== '书院组团（南）') {
        // Choose a mullion between two windows. The bronze mounts overlap
        // the inner wall and project 0.32 units into the court.
        const wallLength = l - 14
        const step = wallLength / Math.round(wallLength / 1.8)
        const nearest = Math.round((wallLength / 2 + 7) / step)
        const lineZ = z + side * (nearest * step - wallLength / 2)
        const offset = w / 2 - 7, reach = 0.32
        for (const wing of [-1, 1]) {
          const edge = x + wing * offset
          box(edge - wing * 0.072, lineZ, 0.244, 0.32, 4.45, 0.47, 0x574235)
          box(edge - wing * 0.235, lineZ, 0.261, 0.076, 4.655, 0.09, 0xc19a60)
        }
        flagRuns.push({ x, z: lineZ, span: offset - reach, y: 4.7 })
      }
      flat(x, lane, w - 14, 1.72, 0.114, stone, 8)
      for (const wing of [-1, 1]) {
        const px = x + wing * (w / 2 - 7) / 2
        for (const t of [-1, 1]) {
          box(px, lane + t * 2.7, w * 0.19, 2.82, 0.09, 0.23, stone)
          box(px, lane + t * 2.7, w * 0.184, 2.66, 0.29, 0.34, 0x457455, 7)
          for (let i = -3; i <= 3; i++) {
            const u = px + i * w * 0.021
            const v = lane + t * 2.7
            for (let k = 0; k < 6; k++) {
              const phase = (i + wing + t * 2 + k) * 2.39996
              const cx = u + C(phase) * 0.29, cz = v + S(phase) * (0.63 + 0.28 * C(phase * 7))
              const h = 0.704 + S(phase * 3) * 0.05
              const tint = [0xcc4f54, 0xffb895, 0xf4af38, 0xffe9c0][(i + 4 + k) % 4]
              for (let n = 0; n < 5; n++) {
                const a = phase + n * 2 * P / 5
                const b = (side) => [cx + C(a + side) * 0.19, h + 0.083, cz + S(a + side) * 0.19]
                tri([cx, h, cz], b(-0.42), b(0.42), tint)
                tri([cx, h, cz], [cx - S(a) * 0.18, 0.625, cz + C(a) * 0.18],
                  [cx + C(a) * 0.31, 0.635, cz + S(a) * 0.31], n % 2 ? 0x609142 : 0x3d753e)
              }
            }
          }
        }
        lamps.push([px, lane, 2.13])
      }
    }
    for (let s of [-1, 1]) {
      hall(x + s * 6, z - l / 2, 8, 9, 4, 1)
      hall(x + s * 6, z + l / 2, 8, 9, 4, 1)
    }
    path(
      [
        x - w / 2 - 4,
        z - l / 2 - 3,
        x + w / 2 + 4,
        z - l / 2 - 3,
        x + w / 2 + 4,
        z + l / 2 + 3,
        x - w / 2 - 4,
        z + l / 2 + 3,
        x - w / 2 - 4,
        z - l / 2 - 3,
      ],
      2,
      stone,
      0.098,
    )
  }
  group('海纳公寓片区', 213, 201, 11, '西北公寓片区按导览图的疏密与朝向简化，未逐栋定位。')
  for (let j = 0; j < 6; j++)
    for (let i = 0; i < 5; i++) {
      let x = 155 + i * 25 + (j % 2) * 4,
        z = 149 + j * 15
      if (x < 188 - j * 6) continue
      hall(x, z, 18, 5.4, 5, 3)
    }
  group('教工俱乐部', 261, 280, 6, '白墙黛瓦的滨湖院落。')
  for (let [x, z, w, l] of [
    [261, 277, 13, 6],
    [253, 284, 5, 10],
    [264, 288, 7, 5],
    [268, 271, 8, 4],
  ])
    hall(x, z, w, l, 2, 3)
  group('学术大讲堂', 307, 397, 13, '圆形阶梯体量，外倾红砖肋墙、石材基座与环形屋面。')
  for (const [radius, h] of [[15.2, 0.025], [14.72, 0.142], [14.27, 0.258]])
    disc(307, 397, radius, radius, 0, h, stone)
  disc(307, 397, 13.8, 13.8, 0.09, 0.28, stone)
  disc(307, 397, 10, 10, 0.37, 2.8, glass)
  disc(307, 397, 12, 12, 3.16, 0.42, cream)
  disc(307, 397, 10.5, 10.5, 3.58, 6.4, glass, 1.11, 72, 6)
  for (let i = 0; i < 80; i++) {
    let a = (i * P) / 40,
      p = (u, h, r) => [307 + r * C(a + u), h, 397 + r * S(a + u)]
    q(p(-0.018, 3.57, 10.63), p(0.018, 3.57, 10.63), p(0.018, 10, 11.85), p(-0.018, 10, 11.85), brick, 1)
    if (!(i % 2)) box(307 + 11 * C(a), 397 + 11 * S(a), 0.53, 0.53, 0.35, 2.81, cream)
  }
  for (let y of [5.02, 6.57, 8.13, 9.8])
    disc(307, 397, 10.62 + (y - 3.5) * 0.19, 10.62 + (y - 3.5) * 0.19, y, 0.21, brick)
  disc(307, 397, 12.3, 12.3, 10, 0.42, stone)
  disc(307, 397, 10.2, 10.2, 10.42, 1.22, tile)
  disc(307, 397, 6, 6, 11.64, 0.55, glass)
  group('钟楼', 382, 324, 28, '公开报道高度 57 米。四面深色表盘、钟室三连拱、四角尖塔和金棕色尖顶。')
  box(382, 324, 5.6, 5.6, 0, 18.9, cream)
  for (let i of [0, 1])
    for (let s of [-1, 1]) {
      let p = (u, h, t = 2.84) => (i ? [382 + t * s, h, 324 + u] : [382 + u, h, 324 + t * s])
      for (let k = 0; k < 48; k++) {
        let a = (k * P) / 24,
          b = a + P / 24
        tri(p(0, 16.81), p(1.2 * C(a), 16.81 + 1.2 * S(a)), p(1.2 * C(b), 16.81 + 1.2 * S(b)), 0x1e2d39, lakeFinish.dial)
        if (k % 4 === 0)
          q(
            p(0.88 * C(a), 16.81 + 0.88 * S(a), 2.86),
            p(1.11 * C(a), 16.81 + 1.11 * S(a), 2.86),
            p(1.11 * C(a + 0.08), 16.81 + 1.11 * S(a + 0.08), 2.86),
            p(0.88 * C(a + 0.08), 16.81 + 0.88 * S(a + 0.08), 2.86),
            cream, lakeFinish.indices,
          )
      }
      for (let h = 2; h < 15; h += 2.4)
        q(p(-0.18, h), p(0.18, h), p(0.18, h + 0.72), p(-0.18, h + 0.72), glass)
      for (let j = -1; j <= 1; j++) {
        let [x, , z] = p(j * 1.66, 0, 2.46)
        arch(x, z, 18.9, 0.67, 21.06, 22.1, 0.55, cream, i)
      }
      for (let j of [-1, 1]) {
        let [x, , z] = p(j * 2.42, 0, 2.86)
        box(x, z, 0.35, 0.38, 0, 21.9, stone)
        if (!i) box(382 + j * 2.69, 324 + s * 2.69, 0.73, 0.73, 21.9, 2.12, cream, 0, 0)
      }
    }
  // The bell chamber stays open in daylight. A recessed light only
  // appears after dusk, behind the arches and clear of the footpath.
  box(382, 324, 2.42, 2.42, 18.95, 3, cream, lakeFinish.lantern)
  for (let h of [0.1, 14.9, 18.56, 21.92]) box(382, 324, 6, 6, h, 0.35, cream)
  box(382, 324, 4.48, 4.48, 22.25, 5.25, 0xb38844, 0, 0)
  group('图书馆', 377, 301, 10, '三层八角形馆舍，浅色石材、二层拱窗与红色坡顶。')
  disc(377, 301, 14.9, 14.9, 0, 6.85, cream, 1, 8, 0, P / 8)
  for (let y of [0.13, 2.18, 2.33, 4.63, 4.79, 6.68, 6.87])
    disc(377, 301, 15.1, 15.1, y, 0.09, stone, 1, 8, 0, P / 8)
  disc(377, 301, 15.18, 15.18, 6.96, 1.3, 0xa34530, 0.79, 8, 5, P / 8)
  disc(377, 301, 11.97, 11.97, 8.26, 0.09, 0x484951, 1, 8, 0, P / 8)
  disc(377, 301, 7.9, 7.9, 8.35, 0.13, glass, 1, 8, 0, P / 8)
  box(398, 301, 15, 3, 2.3, 0.45, stone)

  group('综合体育馆', 371, 196, 10, '两翼红砖馆体，中间为浅拱形雨棚。东侧布置看台和标准田径场。')
  for (let s of [-1, 1]) hall(371, 196 + s * 21, 34, 24, 4, 2)
  for (let i = 0; i < 18; i++) {
    let h = (k) => 7.2 + 2.6 * S((k * P) / 18),
      z = 187 + i
    q([355, h(i), z], [387, h(i), z], [387, h(i + 1), z + 1], [355, h(i + 1), z + 1], white)
    for (let x = 355; x <= 387; x += 8)
      q(
        [x - 0.14, h(i) + 0.11, z],
        [x + 0.14, h(i) + 0.11, z],
        [x + 0.14, h(i + 1) + 0.11, z + 1],
        [x - 0.14, h(i + 1) + 0.11, z + 1],
        0xb57344,
      )
  }
  for (let t of [-1, 1]) {
    for (let k = -6; k <= 6; k++) {
      let z = 196 + t * 21 + 1.71 * k
      box(388.26, z, 0.17, 1.56, 0.4, 7.24, 0x344658)
      box(388.38, z, 0.14, 0.62, 0.4, 7.24, 0x567283)
    }
    for (let j = 0; j < 11; j++) box(389 + 0.39 * j, 196 + t * 17, 0.41, 3.85, 0.11, 3.6 - j * 0.31, brick)
  }
  for (let k = 0; k < 10; k++) box(388 + k * 0.58, 196, 0.6, 30, 0.1, 3.8 - 0.36 * k, 0xb04733)
  group('田径场', 412, 196, 1, '椭圆跑道、足球场、看台及东西两侧球场。跑道与球场线型按常用样式近似。')
  for (let i = 0; i < 17; i++) {
    let r = 17 - Math.floor(i / 2) * 0.66 - (i % 2 ? 0.56 : 0),
      c = i === 16 ? 0x508457 : i % 2 ? white : 0xb0513f,
      y = 0.09 + i * 0.011
    flat(412, 196, r * 2, 33, y, c)
    for (let s of [-1, 1]) disc(412, 196 + s * 16.5, r, r, y, 0, c, 1, 52)
  }
  for (let j = 0; j < 11; j++) flat(412, 174 + j * 4.4, 21, 4.4, 0.28, j % 2 ? 0x639654 : 0x54894d, 3)
  path([401.5, 172, 422.5, 172, 422.5, 220, 401.5, 220, 401.5, 172], 0.16, white, 0.31)
  line(401.5, 196, 422.5, 196, 0.15, white, 0.31)
  disc(412, 196, 4, 4, 0.31, 0, white)
  disc(412, 196, 3.85, 3.85, 0.32, 0, 0x588652)
  for (let s of [-1, 1]) {
    let z = 196 + s * 24
    path([405, z, 405, z - s * 7, 419, z - s * 7, 419, z], 0.15, white, 0.34)
    for (let j of [-1, 1]) box(412 + j * 2, z, 0.15, 0.15, 0.28, 1.25, white)
    box(412, z, 4, 0.15, 1.5, 0.13, white)
  }
  group('球场与训练区', 331, 185, 2, '西侧蓝色运动场地及条纹训练草坪，东侧成组球场。')
  for (let x of [319, 331, 441, 453, 466, 478])
    for (let j = 0; j < 5; j++) {
      if ((x < 350 && j < 2) || (x > 460 && j < 2)) continue
      let z = 150 + j * 17.8
      flat(x, z, 11.25, 16.7, 0.081, x < 350 ? 0x51839e : 0x497e72)
      path([x - 4, z - 7, x + 4, z - 7, x + 4, z + 7, x - 4, z + 7, x - 4, z - 7], 0.08, white, 0.096)
      line(x - 4, z, x + 4, z, 0.09, white, 0.096)
      box(x, z, 8, 0.09, 0.1, 0.62, stone)
    }
  for (let i = 0; i < 9; i++) flat(328, 142 + i * 3.3, 28, 3.3, 0.12, i % 2 ? 0x649859 : 0x49814a)
  group('林荫与街具')
  function overLake(x, z) {
    let hit = false
    for (let i = 2; i < lake.length; i += 2) {
      let [a, b, c, d] = lake.slice(i - 2, i + 2)
      if (b > z != d > z && x < a + ((z - b) * (c - a)) / (d - b)) hit = !hit
    }
    return hit
  }
  function tree(x, z, k = 1) {
    if (
      (Math.abs(x - 377) < 9 && z > 311 && z < 343) ||
      (Math.abs(x - 307) < 18 && Math.abs(z - 548) < 8) ||
      overLake(x, z) ||
      (z > 559 && x > 315) ||
      (z > 543 && z < 553 && x > 290 && x < 324)
    )
      return
    let h = (2.2 + R() * 2.95) * k,
      r = h * (0.28 + R() * 0.15),
      c = [0x547334, 0x38643c, 0x698441, 0x415f32, 0x73924b, 0x547c36][Math.floor(R() * 6)]
    saplings.push([x, z, r, h, c])
    // Preserve the deterministic layout after moving the original 5 × 6
    // crown samples out of the terrain mesh and into instanced vegetation.
    for (let i = 0; i < 30; i++) R()
  }
  function row(x, z, X, Z, d = 5, k = 1) {
    let n = Math.ceil(Math.hypot(x - X, z - Z) / d)
    for (let i = 0; i < n; i++)
      tree(x + ((X - x) * i) / n + R() * 0.65, z + ((Z - z) * i) / n + R() * 0.65, k)
  }
  for (let a of [
    [222, 340, 222, 515],
    [398, 397, 398, 449],
    [231, 554, 286, 554],
    [327, 554, 381, 554],
    [226, 541, 292, 541],
    [321, 541, 394, 541],
    [288, 454, 288, 531, 4, 0.79],
    [325, 454, 325, 531, 4, 0.79],
    [268, 440, 358, 440],
    [270, 395, 297, 395],
    [321, 395, 349, 395],
    [427, 235, 553, 235],
    [303, 249, 482, 249],
    [436, 325, 436, 385],
    [433, 392.1, 514, 392.1],
    [423, 253, 423, 380],
    [346, 149, 346, 235],
    [300, 137, 300, 222],
    [487.5, 143, 487.5, 230],
    [552, 159, 552, 328],
    [320, 128, 546, 145],
    [133, 257, 118, 328],
    [128, 382, 182, 458],
    [174, 459, 215, 548],
    [243, 565, 287, 565],
    [320, 554, 346, 554],
    [549, 340, 498, 457],
    [233, 332, 233, 297],
    [244, 363, 264, 383],
    [342, 384, 368, 377],
    [385, 342, 386, 384],
    [345, 271, 342, 268],
    [284, 266, 333, 262],
    [187, 250, 252, 250],
    [213, 352, 213, 428],
  ])
    row(...a)
  for (let [x, z, w, l, n] of [
    [504, 173, 44, 56, 76],
    [512, 210, 58, 41, 78],
    [167, 294, 61, 27, 65],
    [204, 452, 29, 46, 43],
    [416, 502, 35, 63, 57],
    [274, 313, 1, 1, 0],
    [454, 354, 22, 36, 34],
    [319, 272, 0, 0, 0],
    [266, 261, 20, 10, 18],
    [138, 354, 19, 25, 19],
    [374, 360, 7, 20, 17],
    [201, 268, 45, 22, 32],
    [311, 134, 26, 8, 19],
  ])
    for (let i = 0; i < n; i++) tree(x + (R() - 0.5) * w, z + (R() - 0.5) * l, 0.7 + R() * 0.8)
  for (let x of [291, 323])
    for (let z = 455; z < 535; z += 10) {
      box(x, z, 0.1, 0.1, 0, 2.65, glass)
      lamps.push([x, z, 2.7])
      disc(x, z, 0.25, 0.25, 2.62, 0.38, white, 0.68, 7, 10)
    }

  for (let [n, x, z] of [
    ['北门', 350, 127],
    ['西门', 105, 342],
    ['东门', 583, 242],
    ['东南门', 484, 470],
  ]) {
    group(n, x, z, 3, '校方地图标注的出入口。门房形态为简化表达。')
    box(x, z, 2.8, 2.8, 0, 1.8, glass)
    box(x, z, 4, 4, 1.8, 0.22, cream)
  }
  group('滨水景观及院落绿化')
  for (let a of [
    [384, 280, 386, 286],
    [365, 315, 376, 315],
    [374, 331, 385, 331],
    [375, 336, 384, 336],
    [397, 330, 418, 330],
    [402, 380, 420, 380],
    [341, 264, 348, 267],
    [368, 315, 377, 319],
    [375, 339, 376, 350],
    [265, 292, 277, 289],
    [278, 284, 283, 275],
    [260, 380, 281, 386],
    [319, 385, 332, 385],
    [288, 385.4, 298, 385.4],
    [394, 262, 394, 303],
    [431, 257, 431, 310],
    [446, 313, 482, 313],
    [495, 313, 531, 313],
    [530, 331, 530, 373],
    [471, 333, 471, 375],
    [446, 380, 464, 380],
    [503, 407, 503, 437],
    [407, 376, 417, 376],
    [239, 374, 255, 382],
    [238, 399, 238, 430],
    [236, 456, 236, 527],
    [379, 459, 379, 527],
    [337, 538, 374, 538],
    [248, 538, 279, 538],
    [336, 380, 348, 380],
    [384, 405, 384, 433],
    [275, 422, 275, 435],
    [338, 433, 338, 439],
    [300, 548, 281, 548],
    [264, 559, 285, 559],
    [326, 559, 362, 559],
    [244, 448, 277, 448],
    [340, 450, 372, 450],
    [288, 129, 284, 208],
    [364, 234, 429, 234],
    [437, 136, 481, 136],
    [530, 152, 530, 222],
    [545, 154, 545, 232],
    [141, 382, 169, 425],
    [314, 256, 352, 256],
    [261, 293, 251, 302],
    [368, 356, 359, 367],
    [153, 260, 188, 259],
  ])
    row(...a, 3.4, 0.82)
  for (let [x, z] of [
    [381, 333],
    [372, 319],
    [339, 278],
    [319, 256],
    [356, 253],
    [244, 326],
    [257, 365],
    [362, 377],
    [330, 387],
    [278, 376],
    [376, 349],
    [385, 367],
    [402, 376],
    [275, 432],
    [337, 435],
    [277, 451],
    [338, 451],
    [264, 538],
    [344, 536],
    [452, 337],
    [458, 368],
  ]) {
    if (overLake(x, z)) continue
    disc(x, z, 4.6, 2.35, 0.123, 0, 0x537139, 1, 18, 3)
    for (let j = 0; j < 14; j++) {
      let u = x + (R() - 0.5) * 8,
        t = z + (R() - 0.5) * 3
      disc(u, t, 0.84, 0.77, 0.13, 0.43 + R() * 0.35, j % 3 ? 0x436639 : 0x809542, 0.69, 7, 7)
    }
    tree(x, z, 0.96)
  }
  for (let x of [290, 324]) for (let j = 0; j < 8; j++) box(x, 459 + j * 9.6, 1, 8, 0.08, 0.5, 0x52783c, 7)
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 4; j++) {
      let x = 360 + i * 31,
        z = 288 + 6 * j
      box(x, z, 0.13, 0.13, 0, 2.1, glass)
      lamps.push([x, z, 2.3])
      disc(x, z, 0.21, 0.21, 2.1, 0.34, cream, 0.75, 6, 10)
    }

  group('Clock_Dress')
  const bronze = 0x735537,
    gold = 0xd6ae66,
    metal = 0x25373e,
    oak = 0xa36d42
  function beam(a, b, w, k) {
    let dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2],
      len = Math.hypot(dx, dy, dz),
      l = Math.hypot(dx, dz)
    if (l < 0.00001) {
      box(a[0], a[2], w, w, Math.min(a[1], b[1]), len, k)
      return
    }
    let u = [-dz / l, 0, dx / l],
      v = [(dx * dy) / l / len, -l / len, (dz * dy) / l / len],
      r = (p) =>
        [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([m, n]) => p.map((x, j) => x + w * 0.5 * (u[j] * m + v[j] * n)))
    let h = r(a),
      t = r(b)
    face = 1
    for (let j = 0; j < 4; j++) q(h[j], h[(j + 1) % 4], t[(j + 1) % 4], t[j], k)
    q(...t, k)
    q(...h.reverse(), k)
    face = 0
  }
  for (let axis of [0, 1])
    for (let side of [-1, 1]) {
      let p = (u, h, t = 2.918) => (axis ? [382 + side * t, h, 324 + u] : [382 + u, h, 324 + side * t])
      for (let k = 0; k < 60; k++) {
        let polar = (r, a, t) => p(r * C((a * P) / 30), 16.81 + r * S((a * P) / 30), t)
        beam(polar(1.255, k, 2.88), polar(1.255, k + 1, 2.88), 0.092, bronze)
        beam(polar(k % 5 ? 1.09 : 0.94, k, 2.91), polar(1.166, k, 2.91), k % 5 ? 0.018 : 0.043, gold)
      }
      for (let j of [-1, 1])
        for (let k = 0; k < 3; k++) {
          let [x, , z] = p(j * (2.43 - 0.18 * k), 0, 2.854)
          box(x, z, 0.092, 0.092, 0.5, 14.25, cream)
        }
      for (let h = 2; h < 15; h += 2.4) {
        let [x, , z] = p(0, 0, 2.9)
        box(x, z, axis ? 0.28 : 0.61, axis ? 0.61 : 0.28, h - 0.06, 0.08, stone)
      }
      if (!axis && side === 1)
        for (let h of [0.6, 1.1, 14.58, 15.29, 18.28, 19.03, 21.83]) box(382, 324, 5.98, 5.98, h, 0.11, stone)
      for (let i = -1; i <= 1; i++)
        for (let t of [-1, 1]) {
          let [x, , z] = p(i * 1.66 + 0.69 * t, 0, 2.71)
          disc(x, z, 0.118, 0.118, 19, 2.06, cream, 1, 8)
          box(x, z, 0.31, 0.31, 20.94, 0.15, stone)
        }
    }
  for (let i of [-1, 1])
    for (let j of [-1, 1]) beam([382 + i * 2.22, 22.28, 324 + j * 2.22], [382, 27.5, 324], 0.055, bronze)
  for (let k = 0; k < 4; k++) {
    let a = (k * P) / 2,
      p = (u, h, r) => [382 + r * C(a) - u * S(a), h, 324 + r * S(a) + u * C(a)]
    tri(p(-2.57, 22.19, 2.81), p(2.57, 22.19, 2.81), p(0, 23.48, 2.81), cream)
    for (let t of [-1, 1]) {
      beam(p(t * 2.57, 22.19, 2.83), p(0, 23.48, 2.83), 0.12, stone)
      tri(p(t * 2.57, 22.19, 2.81), p(0, 23.48, 2.81), p(0, 23.48, 1.64), stone)
    }
  }
  group('Library_Dress')
  for (let i = 0; i < 8; i++) {
    let a = (i * P) / 4,
      p = (u, h, r = 13.84) => [377 + r * C(a) - u * S(a), h, 301 + r * S(a) + u * C(a)]
    function panel(x, y, w, h, k, d = 13.84) {
      q(p(x - w / 2, y, d), p(x + w / 2, y, d), p(x + w / 2, y + h, d), p(x - w / 2, y + h, d), k)
    }
    function bar(x, y, X, Y, w = 0.038, k = bronze, d = 13.91) {
      beam(p(x, y, d), p(X, Y, d), w, k)
    }
    function win(u, y, w, h, cut = 1) {
      panel(u, y, w, h, glass)
      for (let t of [-1, 1]) bar(u + (t * w) / 2, y, u + (t * w) / 2, y + h)
      if (cut) bar(u, y, u, y + h)
      for (let j = 0; j <= 3; j++) bar(u - w / 2, y + (h * j) / 3, u + w / 2, y + (h * j) / 3)
      bar(u - w / 2 - 0.038, y - 0.05, u + w / 2 + 0.038, y - 0.05, 0.083, stone)
    }
    for (let t of [-1, 1]) {
      for (let k = 2; k <= 4; k++) {
        let u = t * k * 1.23
        panel(u, 0.12, 0.76, 1.64, k === 3 ? 0x172532 : glass)
        for (let j of [-1, 1]) bar(u + j * 0.405, 0.12, u + j * 0.405, 1.82, 0.088, stone)
        bar(u - 0.48, 1.85, u + 0.48, 1.85, 0.102, cream)
      }
      for (let k = 1; k <= 4; k++) {
        let u = t * k * 1.23
        for (let j of [-1, 1]) win(u + j * 0.235, 5.01, 0.296, 1.14, 0)
      }
      for (let k of [1.85, 5.57]) bar(t * k, 0.15, t * k, 6.9, 0.21, cream, 13.94)
      for (let j = 0; j < 10; j++)
        bar(t * 1.74, 0.35 + j * 0.206, t * 1.98, 0.35 + j * 0.206, 0.016, stone, 14.052)
    }
    panel(0, 0.11, 2.96, 1.14, 0x15222b)
    for (let j = 0; j < 24; j++) {
      let t = -1.48 + (j * 2.96) / 24,
        u = t + 2.96 / 24,
        y = (x) => 1.8 - 0.255 * x * x
      q(p(t, 1.24), p(u, 1.24), p(u, y(u)), p(t, y(t)), 0x15222b)
      bar(t, y(t), u, y(u), 0.116, stone, 13.99)
    }
    for (let j = -2; j <= 2; j++) bar(j * 0.5, 0.11, j * 0.5, 1.8 - 0.255 * (j * 0.5) ** 2, 0.038, metal)
    for (let j = -4; j <= 4; j++) {
      let u = 1.23 * j
      win(u, 2.84, 0.685, 1.08)
      for (let k = 0; k < 16; k++) {
        let point = (t) => p(u + 0.426 * C(t), 3.96 + 0.426 * S(t), 13.891)
        tri(p(u, 3.96, 13.891), point((k * P) / 16), point(((k + 1) * P) / 16), 0xd4c5aa)
        beam(point((k * P) / 16), point(((k + 1) * P) / 16), 0.058, stone)
      }
    }
    win(0, 5.01, 0.664, 1.32)
    for (let j = 0; j < 14; j++)
      beam(
        p(0.424 * C((j * P) / 14), 6.51 + 0.424 * S((j * P) / 14), 13.95),
        p(0.424 * C(((j + 1) * P) / 14), 6.51 + 0.424 * S(((j + 1) * P) / 14), 13.95),
        0.07,
        stone,
      )
    for (let u of [-3.69, 0, 3.69]) {
      let w = u === 0 ? 1.91 : 0.5,
        h = u === 0 ? 1.73 : 0.97,
        r = 14.06
      tri(p(u - w, 6.92, r), p(u + w, 6.92, r), p(u, 6.92 + h, r), cream)
      for (let j of [-1, 1]) {
        tri(p(u + j * w, 6.92, r), p(u, 6.92 + h, r), p(u, 8.26, 11.02), 0x9d3825)
        bar(u + j * w, 6.92, u, 6.92 + h, 0.103, stone, r + 0.065)
        if (!u) bar(j * 1.56, 6.98, 0, 8.39, 0.047, bronze, r + 0.069)
      }
      if (u) {
        panel(u, 6.99, 0.59, 0.29, glass, 14.12)
        tri(p(u - 0.295, 7.28, 14.12), p(u + 0.295, 7.28, 14.12), p(u, 7.7, 14.12), glass)
        bar(u, 6.99, u, 7.7, 0.033, metal, 14.14)
        bar(u - 0.29, 7.27, u + 0.29, 7.27, 0.031, metal, 14.14)
      }
    }
  }
  for (let i = 0; i < 3; i++)
    box(377, 315.04 + i * 0.23, 5.2 + i * 0.18, 0.24, 0.064, 0.111 - i * 0.036, stone)

  group('Street_Furniture')
  function seat(x, z) {
    for (let i = 0; i < 5; i++) box(x, z + i * 0.063, 1.14, 0.054, 0.285, 0.036, oak)
    for (let t of [-1, 1]) {
      box(x + t * 0.43, z + 0.116, 0.06, 0.31, 0.08, 0.21, metal)
      box(x + t * 0.43, z - 0.03, 0.043, 0.043, 0.19, 0.47, metal)
    }
    for (let j = 0; j < 3; j++) box(x, z - 0.03, 1.14, 0.055, 0.41 + j * 0.093, 0.078, oak)
  }
  for (let x of [279, 285, 292, 322, 329, 336]) seat(x, 386.3)
  for (let x of [372, 375, 379, 385]) seat(x, 319)
  for (let x of [290, 324]) for (let j = 0; j < 8; j++) seat(x + (x === 290 ? 1 : -1), 459 + 9.6 * j)
  for (let x of [293, 321])
    for (let i = 0; i < 10; i++) {
      let z = 451 + i * 9
      lamps.push([x, z, 3.1])
      disc(x, z, 0.145, 0.145, 0.06, 0.32, metal, 0.76, 8)
      disc(x, z, 0.067, 0.067, 0.38, 2.51, metal, 0.68, 8)
      for (let t of [-1, 1]) {
        beam([x, 2.57, z], [x + 0.34 * t, 2.9, z], 0.053, metal)
        disc(x + 0.34 * t, z, 0.18, 0.18, 2.9, 0.34, white, 0.83, 8, 10)
        disc(x + 0.34 * t, z, 0.207, 0.207, 3.24, 0.145, metal, 0.11, 8)
      }
    }
  group('Gate_Trim')
  for (let t of [-1, 1]) {
    for (let j = 0; j < 6; j++) {
      let x = 307 + (j - 2.5) * 6.35,
        z = 548 + t * 1.57
      for (let s of [-1, 1]) {
        let X = x + s * 0.317
        box(X, z, 0.574, 0.61, 0, 0.645, stone)
        disc(X, z, 0.243, 0.243, 0.645, 4.38, cream, 0.84, 16)
        for (let h of [0.66, 0.77, 4.87, 5.02]) disc(X, z, 0.28, 0.28, h, 0.11, stone, 1, 16)
        box(X, z, 0.56, 0.56, 5.13, 0.26, cream)
      }
    }
    for (let i = -2; i <= 2; i++) {
      let x = 307 + i * 6.35,
        r = i === 0 ? 2.78 : 2.34,
        z = 548 + t * 1.443
      for (let j = 0; j < 30; j++) {
        let a = (P * j) / 30,
          b = (P * (j + 1)) / 30
        beam(
          [x + (r + 0.07) * C(a), 1.46 + (r + 0.07) * S(a), z],
          [x + (r + 0.07) * C(b), 1.46 + (r + 0.07) * S(b), z],
          0.141,
          cream,
        )
      }
      for (let s of [-1, 1]) box(x + s * (r + 0.076), z, 0.15, 0.17, 0, 1.5, cream)
      box(x, z, 0.35, 0.26, r + 1.5, 0.43, cream)
    }
    for (let j = -36; j <= 36; j++) box(307 + j * 0.45, 548 + t * 1.56, 0.18, 0.34, 5.48, 0.24, cream)
    box(307, 548 + t * 1.6, 33.9, 0.44, 5.38, 0.105, stone)
  }

  for (let [i, g] of groups.entries())
    if (g.name === '钟楼' || g.name === 'Clock_Dress') {
      for (let k = g.start * 5; k < groups[i + 1].start * 5; k += 5) {
        let h = A[k + 1]
        if (
          h > 15.45 &&
          h < 18.17 &&
          Math.min(Math.abs(A[k] - 382), Math.abs(A[k + 2] - 324)) < 1.39 &&
          Math.max(Math.abs(A[k] - 382), Math.abs(A[k + 2] - 324)) > 2.82
        )
          h = 16.81 + ((h - 16.81) * 0.72) / 0.92
        A[k] = 382 + (A[k] - 382) * 0.72
        A[k + 2] = 324 + (A[k + 2] - 324) * 0.72
        A[k + 1] =
          h < 14.9
            ? (h * 12.94) / 14.9
            : h < 18.9
              ? 12.94 + (h - 14.9) * 0.92
              : h < 22.25
                ? 16.62 + (h - 18.9) * 1.08
                : 20.238 + ((h - 22.25) * (27.5 - 20.238)) / 5.25
      }
    }
  // Lamp stands sit off the walking line. The bridge lantern is fixed
  // to the existing parapet, so it has no separate footprint on the deck.
  for (const [x, z] of [[388.5, 343], [456.5, 290]]) {
    box(x, z, 0.68, 0.68, 0.05, 0.3, stone)
    box(x + (x < 400 ? 0.32 : -0.32), z, 0.095, 0.095, 0.34, 1.51, bronze)
    box(x, z, 0.9, 0.36, 1.83, 0.13, bronze)
  }
  const roadStart = N / 5
  const routes = []
  function route(width, coords, r = 8) {
    let p = [],
      a = []
    for (let j = 0; j < coords.length; j += 2) a.push(coords.slice(j, j + 2))
    p.push(a[0])
    for (let j = 1; j < a.length - 1; j++) {
      let v = a[j],
        delta = (b) => Math.hypot(b[0] - v[0], b[1] - v[1])
      let cut = Math.min(r, 0.43 * delta(a[j - 1]), 0.43 * delta(a[j + 1]))
      let near = (b) => v.map((c, k) => c + ((b[k] - c) * cut) / delta(b)),
        l = near(a[j - 1]),
        h = near(a[j + 1])
      for (let i = 0; i <= 12; i++) {
        let t = i / 12
        p.push(v.map((c, k) => (1 - t) ** 2 * l[k] + 2 * t * (1 - t) * c + t * t * h[k]))
      }
    }
    p.push(a.at(-1))
    routes.push({ width, p })
  }
  route(9, [100, 100, 592, 140])
  route(8, [572, 136, 586, 207, 584, 327, 551, 427, 495, 500], 16)
  route(8, [160, 99, 104, 246, 104, 343, 161, 471, 172, 593], 14)

  route(
    4.7,
    [
      307, 534.7, 248, 534.7, 229, 516, 225, 341, 225, 309, 236, 280, 264, 251, 290, 242, 548, 242, 548, 336,
      498, 454, 438, 454, 392, 476, 392, 484, 392, 515, 373, 534.7, 307, 534.7,
    ],
    19,
  )
  for (let coords of [
    [104, 337, 111, 337, 118, 342, 225, 342],
    [350, 120, 345, 127, 346, 131, 350, 143, 350, 242],
    [484, 242, 484, 147, 350, 143],
    [548, 242, 574, 242, 583, 237, 585.5, 237],
    [392, 389, 392, 476],
    [226, 389, 259, 389],
    [228, 445, 392, 445],
    [428, 242, 428, 389, 438, 411, 438, 454],
    [428, 316, 548, 316],
    [484, 242, 487, 255, 487, 316],
    [392, 389, 525.55, 389],
    [225, 312, 149, 312, 149, 342],
    [149, 342, 149, 392, 166, 419, 184, 419, 193, 415, 227, 415],
    [225, 375, 217, 375, 217, 415],
    [454, 454, 476, 477, 507, 486],
  ])
    route(3.7, coords, 10)
  const junctions = [
    [350, 242],
    [428, 242],
    [484, 242],
    [487, 242],
    [548, 242],
    [428, 316],
    [487, 316],
    [548, 316],
    [428, 389],
    [525.55, 389],
    [392, 389],
    [392, 445],
    [392, 476],
    [438, 454],
    [454, 454],
    [225, 312],
    [225, 342],
    [149, 342],
    [226, 389],
    [227, 415],
    [228, 445],
    [217, 415],
    [350, 143],
  ]
  const stripes = [
    [307, 445, 0, 3.7],
    [307, 534.7, 0, 4.7],
    [307, 242, 0, 4.7],
    [428, 323, 1, 3.7],
    [428, 382, 1, 3.7],
    [435, 316, 0, 3.7],
    [480, 316, 0, 3.7],
    [421, 389, 0, 3.7],
    [487, 309, 1, 3.7],
    [428, 249, 1, 3.7],
    [350, 235, 1, 3.7],
    [385, 445, 0, 3.7],
    [392, 452, 1, 3.7],
    [541, 316, 0, 3.7],
  ]
  const noPaint = [
    ...junctions,
    [104, 337],
    [158, 105],
    [572, 138],
    [350, 120],
    [585, 237],
    [226, 375],
    [217, 375],
    [300.65, 534.7],
    [313.35, 534.7],
    [307, 534.7],
    [509, 486],
    [392, 476],
  ]
  function strip(p, w, y, c, m = 0, offset = 0) {
    let sides = p.map(([x, z], i) => {
      let a = p[Math.max(0, i - 1)],
        b = p[Math.min(p.length - 1, i + 1)],
        l = Math.hypot(b[0] - a[0], b[1] - a[1])
      return [-1, 1].map((s) => [
        x + ((offset + (s * w) / 2) * (b[1] - a[1])) / l,
        y,
        z - ((offset + (s * w) / 2) * (b[0] - a[0])) / l,
      ])
    })
    for (let j = 1; j < sides.length; j++) q(...sides[j - 1], sides[j][1], sides[j][0], c, m)
  }
  group('Walk')
  routes.forEach(({ width: w, p }, i) => strip(p, w + 2.35, 0.018 + i * 0.00055, stone))
  group('Asphalt')
  routes.forEach(({ width: w, p }, i) => strip(p, w, 0.04 + i * 0.00066, road, 2))

  // Round off the inside corners only where both road arms exist.
  for (let [x, z, arms] of [
    [428, 316, 'nse'],
    [487, 316, 'nwe'],
    [548, 316, 'nsw'],
    [428, 389, 'nwe'],
    [392, 445, 'nsw'],
    [428, 242, 'swe'],
    [484, 242, 'swe'],
    [350, 242, 'nwe'],
    [225, 342, 'nsw'],
    [226, 389, 'nse'],
  ]) {
    let dx = x === 548 || x === 225 || x === 226 ? 2.35 : 1.85,
      dz = z === 242 ? 2.35 : 1.85
    for (let i of [-1, 1])
      for (let j of [-1, 1]) {
        if (!arms.includes(i > 0 ? 'e' : 'w') || !arms.includes(j > 0 ? 's' : 'n')) continue
        let f = (u, v) => [x + i * (dx + u - 0.05), 0.059, z + j * (dz + v - 0.05)]
        for (let k = 0; k < 16; k++) {
          let arc = (t) => f(2.6 * (1 - C((t * P) / 32)), 2.6 * (1 - S((t * P) / 32)))
          tri(f(0, 0), arc(k), arc(k + 1), road, 2)
        }
      }
  }
  group('Kerb')
  routes.forEach(({ width: w, p }, i) => {
    let rem = 0
    for (let j = 1; j < p.length; j++) {
      let [x, z] = p[j - 1],
        [X, Z] = p[j],
        L = Math.hypot(X - x, Z - z),
        a = (X - x) / L,
        b = (Z - z) / L
      let steps = Math.ceil(L / 0.76)
      for (let k = 0; k < steps; k++) {
        let u = (L * (k + 0.5)) / steps,
          t = x + u * a,
          v = z + u * b
        if (
          stripes.some(([X, Z]) => Math.hypot(t - X, v - Z) < 1.5) ||
          noPaint.some(([xx, zz]) => Math.hypot(xx - t, zz - v) < (w > 6 ? 6 : 4.9))
        )
          continue
        for (let s of [-1, 1]) {
          let d = s * (w / 2 + 0.044),
            f = (r, D) => [x + a * r + b * D, 0.052, z + b * r - a * D]
          beam(f((k * L) / steps + 0.004, d), f(((k + 1) * L) / steps - 0.004, d), 0.095, stone)
          if (L > 15 && k % 29 === 10) {
            let D = s * (w / 2 - 0.36),
              bar = (r, R, y, W, c) =>
                line(x + a * r + b * D, z + b * r - a * D, x + a * R + b * D, z + b * R - a * D, W, c, y)
            bar(u - 0.205, u + 0.205, 0.069, 0.24, 0x44474a)
            for (let j = -4; j <= 4; j++)
              bar(u + j * 0.04 - 0.011, u + j * 0.04 + 0.011, 0.072, 0.19, 0x202326)
          }
          strip(
            [
              [x + (a * k * L) / steps, z + (b * k * L) / steps],
              [x + (a * (k + 1) * L) / steps, z + (b * (k + 1) * L) / steps],
            ],
            0.057,
            0.063 + i * 0.00022,
            white,
            0,
            s * (w / 2 - 0.18),
          )
        }
      }
      for (let u = rem; u < L; u += 3.1) {
        let t = x + u * a,
          v = z + u * b,
          h = Math.min(L - u, 1.38)
        if (
          !stripes.some(([X, Z]) => Math.hypot(t - X, v - Z) < 2.6) &&
          !noPaint.some(([xx, zz]) => Math.hypot(xx - t, zz - v) < 6)
        )
          line(t, v, t + a * h, v + b * h, 0.075, cream, 0.077)
      }
      rem = (rem - (L % 3.1) + 3.1) % 3.1
    }
  })

  group('Crossings')
  for (let [x, z, axis, w] of stripes)
    for (let i = -3; i <= 3; i++) {
      let shift = (i * (w - 0.62)) / 6
      flat(
        x + (axis ? shift : 0),
        z + (axis ? 0 : shift),
        axis ? 0.23 : 1.86,
        axis ? 1.86 : 0.23,
        0.058,
        white,
      )
    }
  group('SouthGate')
  flat(307, 547, 34, 21, 0.034, stone)
  flat(307, 556, 25, 4, 0.036, stone)
  strip(
    [
      [307, 534.7],
      [307, 554],
      [307, 556],
    ],
    4.38,
    0.064,
    road,
    2,
  )
  for (let d of [-1, 1]) line(307 + d * 2, 538, 307 + d * 2, 553, 0.079, white, 0.074)
  for (let s of [-1, 1]) {
    let x = 307 + s * 6.35
    let lane = Array.from({ length: 51 }, (_, j) => [x + s * 9 * (j / 50) ** 2, 555 + j])
    lane.unshift([x, 534.7], [x, 551])
    strip(lane, 4.12, 0.065, road, 2)
    for (let d of [-1, 1]) {
      strip(lane.slice(d === -s ? 13 : 1), 0.079, 0.073, white, 0, 1.84 * d)
      line(x + d * 1.84, 538, x + d * 1.84, 551, 0.079, white, 0.073)
    }
    let fan = Array.from({ length: 25 }, (_, j) => [
      307 + s * (0.91 + (5.64 * (1 - C((j * P) / 24))) / 2),
      552 + j * 0.56,
    ])
    strip(fan, 2.62, 0.067 + s * 0.0006, road, 2)
    strip(fan.slice(10), 0.074, 0.075, white, 0, -s * 1.18)
    strip(
      [
        [307 + s * 12.7, 536],
        [307 + s * 12.7, 551],
        [307 + s * 12, 555],
        ...lane.slice(4).map(([a, b]) => [a + s * 3.33, b]),
      ],
      2.48,
      0.061,
      stone,
    )
    strip(lane.slice(13), 0.32, 0.062, stone, 0, -s * 2.18)
  }
  for (let j = 0; j < 47; j++) {
    let edge = (s, t) => [307 + s * Math.min(1.6 + t * 1.14, 4.05 + 9 * ((t + 3) / 50) ** 2), 0.039, 558 + t]
    q(edge(-1, j), edge(1, j), edge(1, j + 1), edge(-1, j + 1), 0x89a44b, 3)
  }
  for (let s of [-1, 1]) line(307 + s * 4.35, 566, 307 - s * 9.73, 596, 0.92, stone, 0.046 + s * 0.001)
  flat(307, 601, 31, 8, 0.054, road, 2)
  group('Paths')
  function ramp(z, Z, y, Y) {
    let f = (x, t) => [307 + x * 2.2, y + (Y - y) * t, z + (Z - z) * t]
    q(f(-1, 0), f(1, 0), f(1, 1), f(-1, 1), stone, lakeFinish.deck)
  }
  ramp(244.35, 260, 0.064, 0.289)
  for (let s of [-1, 1]) {
    let corner = (d, j) => [307 + s * (2.19 + 4.6 * d), 0.29 - 0.2 * d, 385 + j * 1.25]
    q(corner(0, -1), corner(0, 1), corner(1, 1), corner(1, -1), stone, lakeFinish.deck)
  }
  for (let s of [-1, 1])
    path(
      [307, 385, 307 + s * 10, 385, 307 + s * 17, 389, 307 + s * 17, 403, 307 + s * 10, 414, 307, 418],
      2,
      stone,
      0.081,
    )
  let walks = [
    [237, 343, 239, 302, 263, 280, 293, 259, 342, 260, 350, 275, 357, 278],
    [
      377, 322, 381, 343, 371, 377, 348, 386, 326, 382, 316, 385, 307, 385, 297, 386, 287, 387, 260, 380, 247,
      369, 237, 343,
    ],
    [259, 389, 288, 389, 292, 385],
    [323, 387, 370, 387, 390, 389],
    [386, 316, 386, 389],
    [426.1, 316, 386, 316],
    [307, 411, 307, 443],
    [307, 447, 307, 532.35],
    [406, 316, 406, 322, 377, 322],
    [429.9, 280, 437, 274],
    [426.1, 357, 422, 357],
    [488.9, 273, 495, 273],
    [485.1, 273, 478, 273],
    [429.9, 348, 472, 348],
    [439.9, 421, 445, 421],
    [351.9, 196, 354, 196],
    [347, 244.4, 347, 255],
    [407, 244.4, 407, 257],
    [390.1, 416, 375, 416],
    [228.8, 418, 241, 418],
    [458, 247, 458, 316, 428, 316],
    [458, 316, 515, 316, 515, 310],
    [500, 316, 500, 325],
    [473, 389, 474, 398],
    [382, 330, 386, 330],
    [434, 248, 458, 247, 515, 247, 515, 253],
  ]
  flat(307, 418, 47, 50, 0.034, stone)
  flat(307, 492, 33, 80, 0.039, 0x89a44b, 3)
  flat(381, 323, 18, 20, 0.045, stone, 8)
  // A small paved apron joins the clock lantern to the existing east path.
  box(387.75, 341.25, 4.92, 16.54, -0.12, 0.178, stone, 8)
  flat(376, 302, 32, 32, 0.043, stone)
  for (let s of [-1, 1]) {
    let x = 307 + 16 * s
    walks.push(
      [x, 447, x, 532.35],
      [307, 454, x, 471, 307, 491, x, 510, 307, 531],
      [307, 491, 307 + s * 23, 491],
      [307, 531, 307 + s * 25, 532.35],
    )
  }
  for (let [j, p] of walks.entries()) path(p, j < 4 ? 1.85 : 1.27, stone, 0.086 + j * 0.00053)
  for (let z of [454, 491, 531]) disc(307, z, 2.15, 2.15, 0.108, 0, stone, 1, 32)

  for (let [x, z, axis, w] of stripes)
    for (let s of [-1, 1]) {
      let d = s * (w / 2 + 0.48),
        X = x + (axis ? d : 0),
        Z = z + (axis ? 0 : d)
      box(X, Z, axis ? 0.47 : 1.68, axis ? 1.68 : 0.47, 0.013, 0.022, 0xc49a52)
      for (let i = -14; i <= 14; i++)
        for (let k = -3; k <= 3; k++)
          disc(
            X + 0.055 * (axis ? k : i),
            Z + 0.055 * (axis ? i : k),
            0.014,
            0.014,
            0.035,
            0.003,
            0xe3b86a,
            0.8,
            6,
          )
    }
  for (let [x, z] of [
    [429, 331],
    [427, 369],
    [460, 315],
    [503, 317],
    [345, 535.6],
    [278, 533.8],
    [351, 444],
    [393, 421],
    [349, 183],
    [226, 361],
    [305.8, 544],
    [312, 552],
  ]) {
    disc(x, z, 0.21, 0.21, 0.078, 0.003, 0x24272a, 1, 36)
    disc(x, z, 0.184, 0.184, 0.082, 0.002, 0x505254, 1, 36)
    for (let i = -3; i <= 3; i++) {
      let r = Math.sqrt(0.025 - i * i * 0.0016)
      line(x - r, z + i * 0.04, x + r, z + i * 0.04, 0.012, 0x34373b, 0.086)
    }
  }
  const vertices = A.subarray(0, N)
  const cells = surfaceSamples(vertices)
  const ground = buildGround({ solids, cells })
  // Keep the survey's planted rows, but screen the final positions against
  // the finished lake, new courtyards, seats and curved roadway. Use one
  // list for the rendering, map and collisions. Never re-roll random rows.
  // Leave a turning pocket beside the bicycle at the college crossing.
  const lanes = [[[422, 316.5], [425, 316.5], 1]]
  for (const { width, p } of routes) {
    for (let i = 1; i < p.length; i++) lanes.push([p[i - 1], p[i], width / 2 + 0.27])
  }
  for (const p of walks) {
    for (let i = 2; i < p.length; i += 2) lanes.push([p.slice(i - 2, i), p.slice(i, i + 2), 0.57])
  }
  const trees = []
  for (const tree of saplings) {
    const [x, z, , h] = tree
    if (!ground.can(x, z, 0.19) || lanes.some((line) => onLane(x, z, line))) continue
    if (trees.some((t) => (x - t[0]) ** 2 + (z - t[1]) ** 2 < 0.25)) continue
    trees.push(tree)
    obstacle(x, z, 0.115, 0.115, 0, h * 0.68)
  }
  return { vertices, cells, groups, roadStart, routes, lake, walks, solids, buildings, trees, lamps, flagRuns }
}

function onLane(x, z, [[a, b], [X, Z], margin]) {
  if (x < Math.min(a, X) - margin || x > Math.max(a, X) + margin ||
      z < Math.min(b, Z) - margin || z > Math.max(b, Z) + margin) return false
  const dx = X - a, dz = Z - b
  const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)))
  return (x - a - t * dx) ** 2 + (z - b - t * dz) ** 2 < margin * margin
}
