import * as T from 'three'
import { local, PI, siteFrame } from '../../../engine/scene/kit.js'

const wood = 0x533123, timber = 0x714332
const stone = 0xb9b4a7, slate = 0x626967

// The six-sided pavilion and square lantern have the same upturned rows of
// tiles. Run warped faces between adjacent ridges, never cones at the corners.
function tiledRoof(kit, x, z, sides, size, height, rise, lift) {
  const tiles = new T.MeshLambertMaterial({ map: kit.tiles, color: 0xd9dddb, side: T.DoubleSide })
  const trim = new T.MeshLambertMaterial({ color: slate })
  const positions = [], coords = [], indices = []
  const turn = PI * 2 / sides
  const width = size * Math.sin(turn / 2)
  const n = sides === 6 ? 20 : 8
  const rows = sides === 6 ? 10 : 5
  const ridge = (points, radius) => {
    const line = new T.CatmullRomCurve3(points)
    kit.grouped(new T.TubeGeometry(line, points.length - 1, radius, 6, false), trim)
  }
  for (let face = 0; face < sides; face++) {
    const angle = (face + 0.5) * turn
    const lip = [], spine = []
    for (let j = 0; j <= rows; j++) {
      const t = 0.025 + 0.975 * j / rows
      for (let i = 0; i <= n; i++) {
        const s = i * 2 / n - 1
        const tip = s ** 4 * t ** 4
        const r = t + 0.107 * tip
        const [a, b] = local(x, z, angle, width * s * r, size * Math.cos(turn / 2) * r)
        const y = height + rise * (1 - t) ** 1.85 + lift * (tip + 0.14 * t ** 5)
        const at = positions.length / 3
        positions.push(a, y, b)
        coords.push((s + 1) * width, (1 - t) * size)
        if (i && j) {
          const prev = at - n - 1
          indices.push(prev - 1, at, prev, prev - 1, at - 1, at)
        }
        if (!i) spine.push(new T.Vector3(a, y + size * 0.019, b))
        if (j === rows) lip.push(new T.Vector3(a, y - size * 0.012, b))
      }
    }
    const end = spine.at(-1)
    spine.push(new T.Vector3(x, end.y, z).lerp(end, 1.043).setY(end.y + lift * 0.38))
    ridge(spine, size * 0.022)
    ridge(lip, size * 0.019)
    if (sides === 6) {
      // Short half-round end tiles hang just below the fascia.
      for (const [i, p] of lip.entries()) {
        if (i === 0) continue
        const mid = p.clone().lerp(lip[i - 1], 0.5)
        const tile = new T.CylinderGeometry(0.081, 0.081, 0.118, 8)
        tile.rotateX(PI / 2).rotateY(angle).translate(mid.x, mid.y - 0.068, mid.z)
        kit.grouped(tile, trim)
      }
    }
  }
  const roof = new T.BufferGeometry()
  roof.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  roof.setAttribute('uv', new T.Float32BufferAttribute(coords, 2))
  roof.setIndex(indices)
  roof.computeVertexNormals()
  kit.grouped(roof, tiles)
}

export function pavilion(kit, deck) {
  const { center: [x, z], radius, segments, y, steps: [step] } = deck
  kit.cylinder(x, 0.053, z, step.radius, step.radius - 0.12, (step.y - 0.053) * 2, slate, segments)
  kit.cylinder(x, (y + step.y) / 2, z, radius, radius, y - step.y, stone, segments)
  const backRest = new T.MeshLambertMaterial({ color: wood })
  for (let i = 0; i < segments; i++) {
    const a = i * PI / 3
    const [u, v] = local(x, z, a, 0, 2.76)
    kit.cylinder(u, 1.96, v, 0.126, 0.144, 3.4, wood, 12)
    kit.cylinder(u, 0.321, v, 0.27, 0.27, 0.122, slate, 8)
    kit.cylinder(u, 0.433, v, 0.224, 0.17, 0.103, stone, 12)
    kit.cylinder(u, 0.52, v, 0.179, 0.224, 0.078, stone, 12)
    kit.obstacle(u, v, 0.401, 0.401, a, 3.72)

    const face = a + PI / 6
    const { block, solid } = siteFrame(kit, x, z, face)
    block(0, 3.44, 2.39, 2.99, 0.26, 0.27, wood)
    for (const side of [-1, 1]) {
      block(1.32 * side, 3.63, 2.39, 0.76, 0.143, 0.47, timber)
      block(1.19 * side, 3.53, 2.39, 0.49, 0.246, 0.2, timber)
    }
    for (const level of [2.94, 3.103, 3.27]) block(0, level, 2.39, 2.85, 0.047, 0.094, timber)
    for (let j = -7; j <= 7; j++) {
      block(j * 0.158, 3.105, 2.39, 0.036, 0.343, 0.082, wood)
    }
    // Two openings to the north, four tilted benches facing the water.
    if (i === 2 || i === 3) continue
    solid(0, 2.385, 2.71, 0.52, 1.28)
    block(0, 0.68, 2.385, 2.71, 0.109, 0.515, timber)
    block(0, 1.266, 2.72, 2.78, 0.105, 0.155, wood)
    for (const side of [-1, 1]) block(0.91 * side, 0.46, 2.335, 0.12, 0.4, 0.337, wood)
    for (let j = -6; j <= 6; j++) {
      const slat = new T.BoxGeometry(0.048, 0.59, 0.063)
      slat.rotateX(0.29).translate(0.183 * j, 0.98, 2.627).rotateY(face).translate(x, 0, z)
      kit.grouped(slat, backRest)
    }
  }
  tiledRoof(kit, x, z, 6, 4.45, 3.69, 2.47, 0.9)
  kit.cylinder(x, 6.17, z, 0.175, 0.46, 0.36, slate, 6)
  kit.cylinder(x, 6.39, z, 0.19, 0.111, 0.19, stone, 12)
  kit.cylinder(x, 6.62, z, 0.029, 0.19, 0.28, slate, 12)
}

// A single pagoda with five open eyes, not painted circles. In each fifth
// of the belly join a recessed round rim to its sector boundaries.
function belly(kit, x, z) {
  const vertices = [], indices = []
  const size = 0.673, h = 0.382
  for (let panel = 0; panel < 5; panel++) {
    const start = vertices.length / 3
    const rows = 6, arc = 32
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i < arc; i++) {
        const a = i * 2 * PI / arc
        const u = Math.sin(a), v = Math.cos(a)
        const far = 1 / Math.max(Math.abs(u), Math.abs(v))
        const t = Math.max(0, (j - 1) / (rows - 1))
        const angle = panel * 2 * PI / 5 + u * T.MathUtils.lerp(0.139 / size, far * PI / 5, t)
        const y = v * T.MathUtils.lerp(0.139, far * h, t)
        const radius = size * Math.sqrt(1 - 0.717 * (y / h) ** 2) - (j ? 0 : 0.092)
        vertices.push(x + radius * Math.sin(angle), 0.644 + y, z + radius * Math.cos(angle))
        if (!j) continue
        const k = start + j * arc + i, next = start + j * arc + (i + 1) % arc
        indices.push(k - arc, next - arc, next, k - arc, next, k)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  kit.mesh(geo, new T.MeshLambertMaterial({ color: 0xb4b6ab, side: T.DoubleSide }))
}

export function stoneLantern(kit, x, z) {
  kit.cylinder(x, 0.105, z, 0.41, 0.51, 0.23, slate)
  kit.cylinder(x, 0.237, z, 0.439, 0.433, 0.092, stone)
  belly(kit, x, z)
  kit.cylinder(x, 1.067, z, 0.384, 0.406, 0.112, slate)
  kit.cylinder(x, 1.174, z, 0.35, 0.402, 0.13, stone)
  tiledRoof(kit, x, z, 4, 0.844, 1.14, 0.283, 0.134)
  kit.cylinder(x, 1.394, z, 0.411, 0.417, 0.128, stone, 4)
  for (let i = 0; i < 4; i++) {
    const angle = i * PI / 2
    const [u, v] = local(x, z, angle, 0, 0.308)
    kit.box(u, 1.667, v, 0.091, 0.449, 0.091, stone, angle + PI / 4)
    const { block } = siteFrame(kit, x, z, angle + PI / 4)
    for (const side of [-1, 1]) block(0.137 * side, 1.821, 0.219, 0.086, 0.096, 0.083, stone)
  }
  kit.cylinder(x, 1.894, z, 0.463, 0.346, 0.114, slate, 4)
  tiledRoof(kit, x, z, 4, 0.681, 1.89, 0.237, 0.101)
  for (let i = 0; i < 4; i++) {
    const r = 0.211 - 0.033 * i
    kit.cylinder(x, 2.134 + 0.086 * i, z, r - 0.056, r, 0.09, slate, 12)
  }
  kit.cylinder(x, 2.491, z, 0.091, 0.05, 0.11, stone, 12)
  kit.cylinder(x, 2.62, z, 0.012, 0.091, 0.154, slate, 12)
  // Reuse the lake's dusk transition. A warm core is reflected by the water
  // and seen through the windows without a per-frame shadow-casting light.
  const night = kit.waterNight ??= { value: 0 }
  const lamp = new T.MeshBasicMaterial({ toneMapped: false })
  lamp.onBeforeRender = () => {
    const t = night.value
    lamp.color.setRGB(0.06 + 0.94 * t, 0.043 + 0.549 * t, 0.02 + 0.183 * t)
  }
  const core = kit.mesh(new T.CylinderGeometry(0.092, 0.14, 1.42, 12).translate(x, 1.113, z), lamp, false)
  core.name = '和平岛 · 一潭印月'
}
