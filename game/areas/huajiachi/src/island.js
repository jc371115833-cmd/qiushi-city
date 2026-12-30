import * as T from 'three'
import { ellipsoidBatch, local, PI, random, siteFrame } from '../../../engine/scene/kit.js'
import { inside } from '../../../engine/scene/grounds.js'
import { pavilion, stoneLantern } from './lakeside.js'
import data from './huajiachi.json' with { type: 'json' }

// The map, walking network, rails and first camera follow the same path.
// The first and last marked nodes are the abutments, inclusive.
const { points, bridge: [first, last] } = data.roads.find(r => r.id === -43)
export const islandStart = points[first - 1]
const bends = points.slice(first, last + 1)
const angle = bends.slice(1).map(([x, z], i) => Math.atan2(x - bends[i][0], z - bends[i][1]))
const half = 2
const spans = angle.map((a, i) => {
  const [x, z] = bends[i]
  const [u, v] = bends[i + 1]
  const d = Math.hypot(u - x, v - z)
  // The ends of a plank follow the angle bisectors. The same mitres close
  // the rails and the walkable surface on both the inside and outside bends.
  const front = Math.tan((a - (angle[i - 1] ?? a)) / 2)
  const back = Math.tan((a - (angle[i + 1] ?? a)) / 2)
  const edge = (offset, t) => front * offset * (1 - t) + (d + back * offset) * t
  const corner = (offset, t) => [offset, edge(offset, t) - d / 2]
  return {
    center: [(x + u) / 2, (z + v) / 2], angle: a, d, y: 0.135, edge,
    outline: [corner(-half, 0), corner(half, 0), corner(half, 1), corner(-half, 1)],
  }
})
const terrace = {
  center: points.at(-1), radius: 3.42, segments: 6, y: 0.26,
  steps: [{ radius: 3.68, segments: 6, y: 0.13 }],
}
export const islandDecks = [...spans, terrace]
export const lanternPoint = [-9.8, -181.5]

// This is only the land formerly enclosed by the two banks in v3.0.0.
// Never revive a point that was already in the lake. The roaming session
// calls this only for a finite saved point that cannot land safely.
const formerLand = [
  [-56.8, -230.5], [-52.8, -221.1], [-41, -219.3], [-42.1, -212.9],
  [-35.5, -210], [-37.6, -201.4], [-46.4, -208.3], [-66.7, -205.9],
  [-63.4, -189.2], [-56.7, -178.5], [-13.4, -182.6], [-3, -203.1],
  [-33.3, -200.4], [-31.2, -209], [0.6, -212.6], [3.6, -220.1],
  [3.6, -232], [-56.8, -232],
]
export function recoverIslandAnchor(p) {
  if (!inside(p.x, p.z, formerLand)) return null
  const [u, v] = local(0, 0, -Math.atan2(-4, 16), p.x + 34.5, p.z + 205)
  if (Math.abs(u) <= 2 && Math.abs(v) <= 5) {
    const t = (v / 10 + 0.5) * spans.length
    const i = Math.min(Math.floor(t), spans.length - 1)
    return {
      ...p,
      x: T.MathUtils.lerp(bends[i][0], bends[i + 1][0], t - i),
      z: T.MathUtils.lerp(bends[i][1], bends[i + 1][1], t - i),
    }
  }
  if (p.z > -209) {
    // The north shore of the island also changed. Stay on the island.
    const distance = q => Math.hypot(q[0] - p.x, q[1] - p.z)
    const nearest = points.slice(last + 1).reduce((a, b) => distance(b) < distance(a) ? b : a)
    return { ...p, x: nearest[0], z: nearest[1] }
  }
  return { ...p, x: islandStart[0], z: islandStart[1] }
}

function footbridge(kit) {
  const wood = 0x5a3528, top = 0x7b4730, granite = 0xb4afa2
  const boards = [0x92664a, 0x865e47, 0x91634a, 0x9a7157].map(n => new T.Color(n))
  const vertices = [], colors = []
  for (const [i, span] of spans.entries()) {
    const { center: [x, z], angle, d, y, edge } = span
    const { block, solid, point } = siteFrame(kit, x, z, angle)
    const count = Math.round(d / 0.165)
    function vertex(u, t, height, color) {
      const [a, b] = point(u, edge(u, t) - d / 2)
      vertices.push(a, height, b)
      colors.push(color.r, color.g, color.b)
    }
    for (let j = 0; j < count; j++) {
      // Thin bevels catch light without coplanar overlapping joints.
      const tint = boards[j % boards.length]
      const shadow = tint.clone().multiplyScalar(0.37)
      for (const [start, end, y0, y1, color] of [
        [0, 0.935, y, y, tint], [0.935, 0.97, y, y - 0.007, shadow], [0.97, 1, y - 0.007, y, shadow],
      ]) {
        const a = (j + start) / count, b = (j + end) / count
        for (const [u, t, h] of [[-half, a, y0], [-half, b, y1], [half, a, y0],
          [half, a, y0], [-half, b, y1], [half, b, y1]]) vertex(u, t, h, color)
      }
    }
    for (const side of [-1, 1]) {
      const u = side * (half - 0.17)
      const start = edge(u, 0) - d / 2
      const length = edge(u, 1) - edge(u, 0)
      const mid = start + length / 2
      block(u, 0.07, mid, 0.4, 0.12, length + 0.08, granite)
      solid(u, mid, 0.18, length + 0.05, 1.15)
      for (const level of [0.32, 0.88, 1.09]) {
        block(u, level, mid, 0.115, 0.094, length, level > 1 ? top : wood)
      }
      const bays = Math.round(length / 1.7)
      const bay = length / bays
      for (let j = 0; j < bays; j++) {
        const v = start + j * bay
        block(u, 0.66, v, 0.167, 1.15, 0.167, wood)
        block(u, 1.24, v, 0.21, 0.068, 0.21, top)
        for (const dir of [-1, 1]) {
          const c = v + bay / 2
          block(u, 0.6, c + dir * bay * 0.3, 0.061, 0.5, 0.055, wood)
          block(u, 0.6 + dir * 0.111, c, 0.06, 0.04, bay * 0.58, wood)
          block(u, 0.6, c + dir * bay * 0.126, 0.061, 0.226, 0.04, wood)
          block(u, 0.6, c + dir * bay * 0.39, 0.054, 0.49, 0.049, wood)
        }
      }
      if (i === spans.length - 1) {
        block(u, 0.66, start + length, 0.167, 1.15, 0.167, wood)
        block(u, 1.24, start + length, 0.21, 0.068, 0.21, top)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  kit.grouped(geo, new T.MeshLambertMaterial({ vertexColors: true }), false)
}

export const islandBeds = [
  [-57.8, -195.4], [-26.4, -194], [-33.8, -200.8],
  [-10.3, -199.8], [-56.9, -188.8], [-46.3, -196.5],
]

// Keep the approach open, with a lower canopy over the diagonal island path.
export function islandTrees(garden, tree) {
  for (const [x, z, h, kind] of [
    [-9.4, -225.8, 8.9, 'willow'], [-21.2, -225.95, 9.4, 'camphor'],
    [-8.4, -205, 8.1, 'pine'], [-18.8, -207.1, 7.4, 'willow'],
    [-21.3, -190.4, 9.8, 'camphor'], [-29.6, -202.1, 8.7, 'pine'],
    [-32, -191.7, 10.1, 'camphor'], [-43.1, -197.9, 9.5, 'willow'],
    [-36.6, -184.2, 7.2, 'pine'], [-55.8, -191.5, 10, 'camphor'],
    [-60.4, -188.8, 8.9, 'pine'],
  ]) tree(x, z, h, kind)
  for (const [x, z] of [
    [-10.4, -226.3], [-21.5, -225.1], [-21, -205.4], [-17.8, -207.6],
    [-28.9, -194.4], [-35.6, -199.4], [-39.7, -189], [-44.9, -186.8],
    [-50.2, -194], [-53.5, -191.6], [-59.9, -186.3], [-49.7, -181.4],
  ]) garden.shrub(x, z, 1.8)
}

function bank(scene) {
  const rng = random(1223)
  const stones = ellipsoidBatch('和平岛 · 驳岸与芦苇')
  const shore = data.water.find(ring => ring.id === 338125047).points
  // Follow the rendered shoreline rather than a second hand-drawn ring.
  for (let i = 1; i < shore.length; i++) {
    const [x, z] = shore[i - 1], [u, v] = shore[i]
    const length = Math.hypot(u - x, v - z)
    for (let p = 0; p < length; p += 0.43 + rng() * 0.39) {
      const X = x + (u - x) * p / length, Z = z + (v - z) * p / length
      if (X < -67 || X > 7 || Z < -229 || Z > -178) continue
      if ((X > -18.1 && X < -11.3 && Z < -211) || Math.hypot(X - terrace.center[0], Z - terrace.center[1]) < 3.55) continue
      const rot = Math.atan2(u - x, v - z)
      stones.add(X, 0.062, Z, 0.27 + 0.17 * rng(), 0.13 + 0.23 * rng(), 0.43 + 0.26 * rng(),
        rng() < 0.5 ? 0x8b8c7a : 0x77786b, rot, rng() * 0.55)
      if (rng() > 0.16) continue
      for (let j = 0; j < 14; j++) {
        const h = 0.28 + rng() * 0.32
        stones.add(X + rng() - 0.5, h * 0.82, Z + rng() - 0.5, 0.069, h, 0.037,
          j % 2 ? 0x709444 : 0x9cab4b, rng() * PI * 2, rng() * 0.98 - 0.49)
      }
    }
  }
  scene.add(stones.finish())
}

export function buildIsland(kit, scene) {
  footbridge(kit)
  bank(scene)
  pavilion(kit, terrace)
  stoneLantern(kit, ...lanternPoint)
}
