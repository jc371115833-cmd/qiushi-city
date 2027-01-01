import * as T from 'three'
import { PI, canvasMap, ellipsoidBatch, local, random, siteFrame } from '../../../engine/scene/kit.js'
import { groveTrees, libraryWalk, walkDecks } from './libraryWalk.js'

// South library only. The playable stacks remain in the separate north building.
// Coordinates relative to the tower, with +v facing the lawn (docs/map/xixi.md).
const angle = 0.063758, at = (u, v) => local(28, 82, angle, u, v)
const sides = [-1, 1], stone = new T.Color(1.39, 1.56, 1.94)
const trim = 0xe7e6df, ink = 0x30343c, glass = 0x788496
const porch = {
  center: at(0, 13.56), angle, w: 16.4, d: 4.12, y: 0.64,
  steps: [{ w: 16.6, d: 4.8, y: 0.49 }, { w: 16.8, d: 5.48, y: 0.34 }, { w: 17, d: 6.16, y: 0.19 }],
}
const platform = {
  center: at(0.4, 30.5), angle, w: 4.4, d: 3.8, y: 0.39,
  steps: [{ w: 5, d: 4.4, y: 0.22 }, { w: 9.4, d: 8.36, y: 0.05 }],
}
export const libraryDecks = [porch, platform, ...walkDecks]

function steps(kit, deck, tint) {
  const { block } = siteFrame(kit, ...deck.center, angle)
  const layers = [deck, ...deck.steps]
  layers.forEach(({ w, d, y }, i) => {
    const floor = layers[i + 1]?.y ?? 0
    const paving = deck === platform && !floor
    block(0, (y + floor) / 2, 0, w, y - floor, d, kit.stone, paving ? 0xc1c6ca : tint)
    if (!paving) block(0, y - 0.021, 0, w + 0.034, 0.036, d + 0.034, kit.stone, tint)
  })
}

function eaves(kit, x, z, y, w, d, rise) {
  const { block } = siteFrame(kit, x, z, angle)
  block(0, y - 0.29, 0, w - 0.78, 0.37, d - 0.78, trim)
  block(0, y, 0, w, 0.25, d, ink)
  if (rise) kit.roof(x, y + 0.116, z, w, d, rise, angle)
}

// Recessed glazing behind a continuous row of piers. No hidden windows at
// the junctions of the low wings with the tower and end pavilions.
function wing(kit, u, v, w, d, pavilion) {
  const [x, z] = at(u, v)
  const { block, solid, point } = siteFrame(kit, x, z, angle)
  const bays = pavilion ? 4 : 6, pitch = (w - 1.58) / bays
  block(0, 10.62, 0, w, 21.24, d, kit.stone, stone)
  block(0, 0.35, 0, w + 0.18, 0.7, d + 0.18, 0x858682)
  solid(0, 0, w, d, pavilion ? 25.4 : 21.9)
  for (const s of sides) {
    for (let j = 0; j < 6; j++) {
      const y = 2.2 + j * 3.46
      // One room per bay so the shared dusk shader can light rooms independently.
      for (let i = 0; i < bays; i++) {
        const a = (i - (bays - 1) / 2) * pitch
        block(a, y, s * (d / 2 + 0.053), pitch - 0.41, 2.31, 0.12, kit.glass, glass, false)
      }
      block(0, y - 1.18, s * (d / 2 + 0.13), w - 1.29, 0.15, 0.33, trim)
      if (pavilion && s === Math.sign(u))
        for (let i = -3; i <= 3; i++) block(s * (w / 2 + 0.05), y, i * 2.67, 0.12, 2.31, 1.84, kit.glass, glass, false)
    }
    for (let i = 0; i <= bays * 2; i++) {
      const a = (i - bays) * pitch / 2
      if (i % 2) block(a, 10.71, s * (d / 2 + 0.122), 0.092, 19.4, 0.067, trim, undefined, false)
      else block(a, 10.7, s * (d / 2 + 0.19), 0.55, 20.26, 0.48, kit.stone, stone)
    }
    if (pavilion) {
      for (const i of [-1, 0, 1])
        block(i * 3.92, 22.92, s * (d / 2 - 0.71), 3.91, 1.47, 0.15, kit.glass, glass, false)
      for (let i = -2; i <= 2; i++) block(i * 2.12, 22.93, s * (d / 2 - 0.61), 0.56, 1.93, 0.28, trim)
    }
  }
  eaves(kit, x, z, pavilion ? 21.79 : 21.44, w + 2.21, d + 2.08, pavilion ? 0 : 0.86)
  if (pavilion) {
    block(0, 22.88, 0, w - 1.56, 2.46, d - 1.56, kit.stone, stone)
    eaves(kit, x, z, 24.23, w + 1.53, d + 1.5, 1.26)
    return
  }
  // The upper gallery has its own tiled lip below the main roof. Outdoor
  // units are visible against the dark recess of the east wing.
  const edge = d / 2
  kit.roof(x, 18.06, z, w + 1.63, d + 1.84, 0.74, angle)
  block(0, 18.96, edge + 0.79, w - 0.38, 0.063, 0.08, 0x6c7279, undefined, false)
  for (let i = 0; i <= bays; i++)
    block((i - bays / 2) * pitch, 19.65, edge + 0.65, 0.33, 3.13, 0.33, kit.stone, stone)
  if (u < 0) return
  const fan = new T.MeshLambertMaterial({ color: 0x39424b })
  for (let i = 0; i < bays; i++) {
    const a = (i - (bays - 1) / 2) * pitch - 0.94
    block(a, 18.47, edge + 0.42, 0.92, 0.71, 0.45, 0xdfded9)
    const [p, q] = point(a - 0.084, edge + 0.677)
    kit.grouped(new T.CircleGeometry(0.267, 12).rotateY(angle).translate(p, 18.48, q), fan, false)
  }
}

function bookTower(kit, { block, solid }) {
  block(0, 16.46, 0.24, 21.6, 32.92, 24.44, kit.stone, stone)
  block(0, 0.35, 0.24, 21.74, 0.7, 24.6, 0x858682)
  solid(0, 0.24, 21.6, 24.44, 37.7)
  for (const s of sides) {
    const front = 0.24 + 12.22 * s
    for (let j = 0; j < 8; j++) {
      const y = 7.32 + j * 3.23 + (j === 7 ? 1.02 : 0)
      for (const i of [-1, 0, 1])
        block(i * 4.18, y, front + s * 0.053, 4.08, 2.35, 0.12, kit.glass, glass, false)
      block(0, y - 1.2, front + s * 0.125, 12.68, 0.11, 0.29, trim)
      for (const side of sides) block(8.61 * side, y, front + s * 0.05, 0.92, 2.1, 0.12, kit.glass, glass, false)
      for (let k = -3; k <= 3; k++) {
        if (j < 5 && k < 2) continue
        block(s * 10.85, y, k * 3.18, 0.12, 2.14, 1.45, kit.glass, glass, false)
      }
    }
    for (const i of [-1, 0, 1]) {
      for (const side of sides) {
        const u = i * 4.18 + side * 0.691
        block(u, 19.12, front + s * 0.11, 0.414, 25.88, 0.25, kit.stone, stone)
      }
    }
    for (const i of [-3, -1, 1, 3])
      block(i * 2.09, 19.08, front + s * 0.21, 0.62, 26.97, 0.51, trim)
    for (let i = -4; i <= 4; i++) block(i * 1.42, 35.67, 1.32 + s * 9.6, 0.93, 3.1, 0.18, kit.glass, glass, false)
  }
  eaves(kit, 28, 82, 33.02, 25.21, 27.88, 0)
  block(0, 35.35, 1.32, 13.81, 4.89, 19.13, kit.stone, stone)
  eaves(kit, ...at(0, 1.32), 37.94, 16.62, 21.63, 0.91)
  block(0, 38.77, 11.53, 0.49, 1.57, 0.49, ink)
}

// In-game directions on the closed front doors, not a photographed room sign.
function readingGuide(g, w, h) {
  g.fillStyle = '#183b3c'
  g.fillRect(0, 0, w, h)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillStyle = '#fee096'
  g.font = 'bold ' + h * 0.37 + 'px sans-serif'
  g.fillText('阅览室 · 书库　地图搜「北楼」', w / 2, h * 0.34, w * 0.9)
  g.fillStyle = '#f4f4ee'
  g.font = h * 0.218 + 'px sans-serif'
  g.fillText('Reading & stacks · Map → North Library', w / 2, h * 0.745, w * 0.9)
}

function portico(kit, { block, solid, text, point }, plant) {
  steps(kit, porch, 0xe2dfd9)
  block(0, 5.79, 14.33, 17.13, 0.54, 4.37, trim)
  const [x, z] = point(0, 14.33)
  block(0, 6.105, 14.33, 17.38, 0.135, 4.59, ink)
  kit.roof(x, 6.161, z, 17.48, 4.68, 0.87, angle)
  block(0, 5.54, 16.48, 5.57, 1.21, 0.19, 0x422d26)
  text('图书馆', 0, 5.54, 16.593, 3.73, 1.04)
  for (const i of [-3, -1, 1, 3]) {
    block(i * 2.26, 3.08, 15.02, 0.62, 4.92, 0.62, kit.stone, stone)
    block(i * 2.26, 0.86, 15.02, 0.84, 0.44, 0.84, 0x858682)
    solid(i * 2.26, 15.02, 0.84, 0.84, 5.52)
  }
  block(0, 3.04, 12.54, 14.51, 4.85, 0.24, ink)
  for (let i = -1; i <= 1; i++) {
    const u = i * 4.52
    block(u, 4.57, 12.67, 4.15, 1.46, 0.1, kit.glass, glass, false)
    block(u, 4.57, 12.72, 0.077, 1.48, 0.065, ink, undefined, false)
    for (const s of sides) {
      block(u + s * 1.05, 2.23, 12.67, 2.02, 2.98, 0.1, kit.glass, glass, false)
      block(u + s * 1.05, 1.67, 12.726, 2.02, 0.175, 0.015, 0x244d50, undefined, false)
      block(u + s * 1.05, 0.87, 12.736, 2.02, 0.253, 0.04, ink, undefined, false)
      block(u + s * 0.22, 1.94, 12.77, 0.054, 0.72, 0.075, 0xd5b57e, undefined, false)
    }
  }
  const [a, b] = point(-4.52, 12.746)
  kit.poster(a, 3.01, b, 3.85, 0.739, angle, readingGuide)
  solid(0, 12.54, 14.51, 0.34, 5.52)
  for (const s of sides) {
    const u = s * 9.7
    block(u, 0.45, 14.19, 2.39, 0.9, 3.49, kit.stone)
    solid(u, 14.19, 2.39, 3.49, 1.41)
    for (let i = 0; i < 15; i++) plant(...point(u + ((i % 3) - 1) * 0.63, 12.93 + Math.floor(i / 3) * 0.63), 1.17, 0.61)
  }
}

function flag(kit) {
  // Standard 30 × 20 construction grid. Small stars point to the large one.
  const map = canvasMap(384, 256, (g, w, h) => {
    g.fillStyle = '#de2910'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#ffde00'
    for (const [x, y] of [[5, 5], [10, 2], [12, 4], [12, 7], [10, 9]]) {
      const start = x === 5 ? -PI / 2 : Math.atan2(5 - y, 5 - x)
      g.beginPath()
      for (let i = 0; i < 10; i++) {
        const a = start + PI * i / 5, r = (x === 5 ? 3 : 1) * (i % 2 ? 0.381966 : 1)
        g.lineTo((x + Math.cos(a) * r) * w / 30, (y + Math.sin(a) * r) * h / 20)
      }
      g.fill()
    }
  })
  const cloth = new T.PlaneGeometry(2.4, 1.6, 16, 5).translate(1.2, 0, 0)
  const material = new T.MeshLambertMaterial({ map, side: T.DoubleSide, emissive: 0x360600 })
  const mesh = kit.mesh(cloth, material, false)
  const [x, z] = platform.center
  mesh.position.set(x, 14.64, z)
  mesh.rotation.y = angle
  const { position, uv } = cloth.attributes
  position.setUsage(T.DynamicDrawUsage)
  cloth.attributes.normal.setUsage(T.DynamicDrawUsage)
  let last = -1
  mesh.onBeforeRender = () => {
    const time = performance.now() / 1000
    if (time - last < 1 / 30) return
    last = time
    for (let i = 0; i < position.count; i++) {
      const u = uv.getX(i), v = uv.getY(i)
      const wave = Math.sin(u * 8 + v - time * 4.3)
      position.setY(i, (v - 0.5) * 1.6 + u * (wave * 0.088 - u * 0.26))
      position.setZ(i, u * (wave * 0.22 + 0.05 * Math.cos(16 * u - time * 8.6)))
    }
    position.needsUpdate = true
    cloth.computeVertexNormals()
  }
}

function flagCourt(kit, scene) {
  steps(kit, platform, 0x813f44)
  const { pole, solid, point, block } = siteFrame(kit, ...platform.center, angle)
  const steel = 0xd3dadd
  pole(0, 8, 0, 0.046, 0.107, 15.25, steel)
  pole(0, 0.51, 0, 0.17, 0.26, 0.25, steel)
  pole(0, 15.64, 0, 0.067, 0.096, 0.1, steel)
  solid(0, 0, 0.37, 0.37, 15.69)
  flag(kit)

  // Leave the pedestrian approach just west of the platform unobstructed.
  const hedge = ellipsoidBatch('西溪 · 升旗台两侧绿篱'), rand = random(1024)
  for (const s of sides) {
    block(8 * s, 0.13, 0, 4.94, 0.26, 1.71, kit.stone, 0xd4c5b1)
    solid(8 * s, 0, 4.94, 1.71, 0.93)
    for (const row of [-1, 1]) {
      for (let i = 0; i < 15; i++) {
        const u = 8 * s + (i - 7) * 0.3
        const [x, z] = point(u, row * 0.34 + rand() * 0.1)
        const tint = row < 0 ? (rand() < 0.5 ? 0x455b25 : 0x587527) : (rand() < 0.5 ? 0x70343b : 0x81353b)
        const y = 0.43 - row * 0.086
        hedge.add(x, y, z, 0.38, 0.43 + rand() * 0.08, 0.47, tint, angle + rand() * 0.55, rand() - 0.5)
        for (const m of sides) {
          const [a, b] = point(u + m * 0.11, row * 0.49 + rand() * 0.24)
          const color = row < 0 ? (rand() < 0.5 ? 0x577821 : 0x719229) : (rand() < 0.5 ? 0x8a3638 : 0xa44a43)
          hedge.add(a, y + 0.35 + rand() * 0.08, b, 0.17, 0.132, 0.23, color, angle + rand(), rand())
        }
      }
    }
  }
  scene.add(hedge.finish())
}

export function southLibrary(kit, scene, plant) {
  // The east wing is set farther back than the west on footprint 29724404.
  wing(kit, -23.97, -2.86, 26.43, 18.39, false)
  wing(kit, -45.09, -1.38, 16.12, 21.25, true)
  wing(kit, 23.11, -3.55, 24.87, 16.54, false)
  wing(kit, 42.78, -1.45, 14.83, 20.41, true)
  const tower = siteFrame(kit, 28, 82, angle)
  bookTower(kit, tower)
  portico(kit, tower, plant)
  flagCourt(kit, scene)
  libraryWalk(kit)
}

export function libraryGarden(garden, tree) {
  for (const s of sides) {
    const [x, z] = at(13.53 * s, 31.62)
    tree(x, z, 14.6 + 0.58 * s, 'camphor')
    garden.shrub(x - 0.37 * s, z + 0.16, 1.03)
  }
  groveTrees(garden, tree)
}
