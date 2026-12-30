import * as T from 'three'
import { PI, canvasMap, ellipsoidBatch, random, texture } from '../../../engine/scene/kit.js'

// South-facing anniversary monument. Scaled from the two frontal views in
// docs/map/xixi.md. The walking surfaces double as construction dimensions.
const rim = { radius: 8.16, segments: 64, y: 0.047 }
const paving = { radius: 6.37, segments: 64, y: 0.094 }
const step = { w: 6.18, d: 4.62, y: 0.19 }
export const centuryDeck = { center: [39.3, 294.9], w: 5.88, d: 4.32, y: 0.275, steps: [rim, paving, step] }
const [x, z] = centuryDeck.center

function plinth(kit) {
  kit.cylinder(x, 0.017, z, rim.radius, rim.radius, 0.05, 0xb8b1a4, rim.segments)
  kit.cylinder(x, 0.044, z, paving.radius, paving.radius, 0.089, 0xb8b1a4, paving.segments)
  const skirts = new T.RingGeometry(paving.radius - 0.02, rim.radius, rim.segments)
  const tileMap = texture('pavement_01', 3.2)
  const tile = (g, y, color) => {
    g.rotateX(-PI / 2)
    const { position, uv } = g.attributes
    for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i), -position.getZ(i))
    kit.grouped(g.translate(x, y, z), new T.MeshLambertMaterial({ color, map: tileMap }), false)
  }
  tile(skirts, rim.y, new T.Color(1.12, 1.06, 1.01))
  tile(new T.CircleGeometry(paving.radius, paving.segments), paving.y, new T.Color(1.85, 1.56, 1.36))
  const slab = (w, d, bottom, top, color) =>
    kit.box(x, (bottom + top) / 2, z, w, top - bottom, d, kit.stone, 0, color)
  slab(step.w, step.d, 0.075, step.y, 0xc2977d)
  slab(centuryDeck.w, centuryDeck.d, step.y, centuryDeck.y, 0xf0d3b9)
  slab(5.04, 3.04, centuryDeck.y, 0.57, 0xcb8b69)

  // Four sloping faces with the inscription parallel to the south face.
  const width = 4.69, depth = 2.76, rise = 1.78, inset = 0.31
  const block = new T.BoxGeometry(width, rise, depth)
  const vertices = block.attributes.position
  for (let i = 0; i < vertices.count; i++) {
    if (vertices.getY(i) <= 0) continue
    vertices.setX(i, vertices.getX(i) * (1 - (2 * inset) / width))
    vertices.setZ(i, vertices.getZ(i) * (1 - (2 * inset) / depth))
  }
  block.computeVertexNormals()
  const grain = canvasMap(256, 256, (g, w, h) => {
    const rand = random(1897)
    const pixels = g.createImageData(w, h)
    for (let i = 0; i < pixels.data.length; i += 4) {
      const fleck = (rand() + rand() - 1) * 64
      pixels.data[i] = 157 + fleck
      pixels.data[i + 1] = 78 + fleck
      pixels.data[i + 2] = 58 + fleck
      pixels.data[i + 3] = 255
    }
    g.putImageData(pixels, 0, 0)
  })
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  grain.repeat.set(3, 1.3)
  const mid = 0.57 + rise / 2
  kit.grouped(block.translate(x, mid, z), new T.MeshPhongMaterial({ map: grain, shininess: 38 }))
  kit.obstacle(x, z, 5.04, 3.04, 0, 10)
  const lettering = canvasMap(1024, 456, (g, w) => {
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = '#ffedcd'
    g.shadowColor = '#48190c'
    g.shadowOffsetY = 4
    g.shadowBlur = 4
    g.font = 'bold 116px KaiTi, STKaiti, SimSun, serif'
    Array.from('世纪之光').forEach((letter, i) => g.fillText(letter, w / 2 + (i - 1.5) * 203, 101))
    g.font = '50px Georgia, "Times New Roman", serif'
    g.fillText('GLORY      OF      THE      CENTURY', w / 2, 245)
    g.font = 'bold 58px Georgia, serif'
    g.fillText('1897', w / 2 - 117, 371)
    g.fillText('1997', w / 2 + 117, 371)
    g.fillRect(w / 2 - 43, 370, 86, 4)
  })
  const face = new T.PlaneGeometry(3.88, 1.66).rotateX(-Math.atan2(inset, rise))
  const letters = new T.MeshBasicMaterial({ map: lettering, transparent: true, depthWrite: false, toneMapped: false })
  kit.mesh(face.translate(x, mid, z + (depth - inset) / 2 + 0.008), letters, false)
}

// Join a series of elliptical sections with shared normals. Close the seam
// around each zero and cap the two exposed cuts on each turning page.
function sweep(steps, loop, sample) {
  const sides = 16, vertices = [], indices = []
  for (let i = 0; i < steps + (loop ? 0 : 1); i++) {
    const section = sample(i / steps)
    for (let j = 0; j < sides; j++) {
      const a = (2 * PI * j) / sides
      const [u, y, v] = section(Math.cos(a), Math.sin(a))
      vertices.push(x + u, y, z + v)
      if (i === steps) continue
      const next = loop ? (i + 1) % steps : i + 1
      const b = (j + 1) % sides
      const p = i * sides, q = next * sides
      indices.push(p + j, q + j, q + b, p + j, q + b, p + b)
    }
  }
  if (!loop) {
    const end = steps * sides
    for (let i = 1; i < sides - 1; i++) indices.push(0, i, i + 1, end, end + i + 1, end + i)
  }
  const mesh = new T.BufferGeometry()
  mesh.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  mesh.setIndex(indices)
  mesh.computeVertexNormals()
  // Warm stone reflected in the underside, bright sky on the upper folds.
  const tint = []
  const { normal } = mesh.attributes
  for (let i = 0; i < normal.count; i++) {
    const sky = T.MathUtils.smoothstep(normal.getY(i), -0.48, 0.34)
    tint.push(0.24 + 0.76 * sky, 0.18 + 0.82 * sky, 0.12 + 0.88 * sky)
  }
  mesh.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  return mesh
}

function silver(kit) {
  const metal = new T.MeshPhongMaterial({
    color: 0xe4ddd2, specular: 0xffffff, vertexColors: true, shininess: 96,
    envMap: kit.glass.envMap, combine: T.MixOperation, reflectivity: 0.44,
  })
  // The openings sit higher than the outer contours and tilt toward the viewer.
  function curl(rim, cx, cy, tilt) {
    const outline = new T.CatmullRomCurve3(rim.map(([u, y, v]) => new T.Vector3(u, y, v)), true)
    kit.grouped(sweep(56, true, t => {
      const edge = outline.getPoint(t)
      const hole = new T.Vector2(0.415 * Math.cos(2 * PI * t), 0.294 * Math.sin(2 * PI * t))
      hole.rotateAround(new T.Vector2(), tilt)
      return (a, b) => {
        const f = (1 + a) * 0.5
        return [
          T.MathUtils.lerp(cx + hole.x, edge.x, f),
          T.MathUtils.lerp(cy + hole.y, edge.y, f) - b * 0.067,
          T.MathUtils.lerp(0.13, edge.z, f) + b * 0.646,
        ]
      }
    }), metal)
  }
  curl([
    [1.67, 3.53, -0.25], [1.17, 4.18, -0.27], [0.47, 4.32, -0.16], [-0.32, 4.08, 0.12],
    [-1.11, 3.63, 0.36], [-0.69, 2.97, 0.28], [-0.58, 2.31, 0.11], [0.66, 2.22, -0.09], [1.55, 2.76, -0.27],
  ], 0.21, 3.63, 0.45)
  curl([
    [1.08, 5.15, -0.26], [0.56, 5.79, -0.33], [-0.25, 5.97, -0.19], [-0.92, 5.79, 0.1],
    [-1.31, 5.43, 0.26], [-1.85, 5.13, 0.4], [-1.17, 4.48, 0.16], [-0.23, 4.12, -0.09], [0.93, 4.37, -0.29],
  ], -0.36, 5.39, 0.39)
  function page(points) {
    const path = new T.CatmullRomCurve3(points.map(([u, y, v]) => new T.Vector3(u, y, v)))
    const sizes = new T.CatmullRomCurve3(points.map(([, , , w, d]) => new T.Vector3(w, d, 0)))
    kit.grouped(sweep(40, false, t => {
      const p = path.getPoint(t), dir = path.getTangent(t), size = sizes.getPoint(t)
      const edge = n => Math.sign(n) * Math.abs(n) ** 0.56
      return (a, b) => [
        p.x + dir.y * edge(a) * size.x,
        p.y - dir.x * edge(a) * size.x + b * size.y * 0.13,
        p.z + edge(b) * size.y,
      ]
    }), metal)
  }
  page([
    [-2.74, 6.15, 0.5, 0.043, 0.12], [-1.61, 5.93, 0.28, 0.26, 0.63],
    [0.08, 6.52, -0.05, 0.35, 0.93], [2.26, 6.71, -0.09, 0.42, 0.97], [3.32, 7.91, -0.24, 0.13, 0.54],
  ])
  page([
    [-0.61, 6.07, 0, 0.09, 0.15], [-0.74, 6.79, -0.16, 0.21, 0.81],
    [-2.17, 7.47, -0.1, 0.17, 0.64], [-2.82, 8.43, -0.08, 0.12, 0.47], [-3.14, 10.02, 0, 0.108, 0.37],
  ])
}

// Low stone walls follow the inner edge of the roundabout. The two gaps lead
// to the same paved centre, with a clear passage on both sides of the plinth.
function beds(kit, scene) {
  const plants = ellipsoidBatch('世纪之光 · 弧形花坛')
  const rand = random(19970503)
  const gap = 0.37, span = PI - 2 * gap
  for (const half of [0, PI]) {
    const count = 16, sweep = span / count
    for (let i = 0; i < count; i++) {
      const a = half + gap + (i + 0.5) * sweep
      const at = r => [x + Math.sin(a) * r, z + Math.cos(a) * r]
      const wall = (r, y, h, depth, tint) => {
        const [X, Z] = at(r)
        kit.box(X, y, Z, 2 * (r + depth / 2) * Math.tan(sweep / 2), h, depth, kit.stone, a, tint)
      }
      wall(5.36, 0.21, 0.34, 1.11, 0x807f74)
      wall(5.86, 0.39, 0.088, 0.15, 0xcac7b9)
      wall(4.87, 0.453, 0.114, 0.39, 0xdedbcd)
      kit.obstacle(...at(5.3), 2 * 5.36 * Math.tan(sweep / 2), 1.21, a, 0.56)
    }
    for (let i = 0; i < 154; i++) {
      const a = half + gap + span * ((i + rand()) / 154)
      const tint = Math.sin(6 * a) > 0.4 ? 0x66469f : rand() < 0.63 ? 0xffc526 : 0xf68a10
      for (const r of [5.17, 5.42, 5.67]) {
        const px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r
        const y = 0.507 + rand() * 0.079 + 0.035 * Math.cos(a * 12)
        plants.add(px, 0.438, pz, 0.19, y - 0.4, 0.19, rand() < 0.48 ? 0x446529 : 0x72943b, a, rand())
        plants.add(px, y + 0.033, pz, 0.067, 0.042, 0.07, tint, a, rand() - 0.5)
        plants.add(px + rand() * 0.15 - 0.075, y + 0.072, pz - 0.041, 0.038, 0.026, 0.047,
          rand() < 0.83 ? tint : 0xffed9b, a, rand() - 0.5)
      }
    }
  }
  scene.add(plants.finish())
}

export function centuryGarden(garden, tree) {
  for (const side of [-1, 1]) {
    for (const [i, v] of [-28, -20, -12, -5, 6, 13, 21, 29].entries()) {
      const u = (i % 2 ? 15.6 : 16.3) * side
      const X = x + u + v * 0.066, Z = z + v - u * 0.063
      tree(X, Z, 18.6 + Math.sin(i * 3.7 + side) * 2.25, 'redwood')
      for (let j = -1; j <= 1; j++) garden.shrub(X - side * 1.1, Z + j * 1.22, 0.88)
    }
    for (const [u, v, h] of [[7.9, -24, 11], [11, -19, 9.3], [8.6, -14.5, 7.7]]) {
      tree(x + u * side - 1, z + v, h + side * 0.72, 'pine')
    }
    for (let j = 0; j < 7; j++) garden.shrub(x + side * (4.4 + j * 1.29) - 1, z - 13.8, 1.75)
  }
}

export function century(kit, scene) {
  plinth(kit)
  silver(kit)
  beds(kit, scene)
}
