import * as T from 'three'
import { courtFor } from '../../../gameplay/roaming/court.js'
import { random, siteFrame as frame } from '../../../engine/scene/kit.js'
import { century, centuryDeck, centuryGarden } from './century.js'
import { southGate, southDeck, southGarden } from './southGate.js'
import { libraryDecks, libraryGarden, southLibrary } from './library.js'
import data from './xixi.json' with { type: 'json' }

// X points east and Z south. Court, ball and spawn share the same frame.
const { PI } = Math
const court = courtFor(data.sports.find((p) => p.kind === 'basketball'))
const stops = [
  ['西溪南门', 47.4, 380.5, -0.135, undefined, -0.055, 'south'],
  ['世纪之光', 41, 311, 0.108, undefined, 0.097, 'century'],
  ['田家炳书院', 92, 186, 1.26, undefined, 0.14, 'academy'],
  ['图书馆南楼', 34, 151, -0.169, undefined, 0.232, 'library'],
  ['教学主楼', 100, 137, 0.835, undefined, 0.23, 'main'],
  ['西二教学楼', 3, 296, -1.3, undefined, 0.136, 'west'],
  ['田径运动场', -87, -120, -1.83, undefined, -0.12, 'track'],
  ['北园', -319, -248, -0.03, undefined, -0.06, 'north'],
  ['北园篮球场', ...court.start, undefined, -0.095, 'basketball'],
  ['图书馆北楼', 7, -12, 2.47887, undefined, 0.228, 'stacks'],
]

const clearings = [
  [45, 371, 22],
  [43, 350, 10],
  [42, 332, 8],
  [40, 314, 11],
  [39.3, 295, 14],
  [89, 182, 16],
  [106, 178, 14],
  [103, 138, 14],
  [29, 107, 17],
  [31, 128, 13],
  [34, 145, 13],
  [-7, 290, 12],
  [16, -4, 14],
  [-319, -253, 12],
  ...stops.map(([, x, z]) => [x, z, 8]),
]

const sides = [-1, 1]
const granite = 0xb99c89,
  trim = 0xe5decb,
  ink = 0x31373c,
  umber = 0x754442

function academicBuildings(kit, plant) {
  // Local façade facing +Z, with independent rear windows and roof edges.
  function wing(x, z, w, d, rot, floors, style) {
    const { block, solid } = frame(kit, x, z, rot)
    const old = style === 'west',
      tower = style === 'tower'
    const h = 3.78 * floors + 0.65
    const face = old ? 0xf3d18c : tower ? 0xb0bec3 : 0xead8bb
    block(0, h / 2, 0, w, h, d, kit.stone, face)
    block(0, 0.41, 0, w + 0.17, 0.82, d + 0.17, 0x787875)
    solid(0, 0, w, d, h)
    if (old) block(0, 2.38, 0, w + 0.05, 3.11, d + 0.05, umber)
    for (const s of sides) {
      const n = Math.max(2, Math.floor(w / 3.87))
      const spacing = (w - 1) / n
      for (let i = 0; i < n; i++) {
        const u = spacing * (i - (n - 1) / 2)
        for (let j = 0; j < floors; j++) {
          const y = 2.52 + j * 3.78,
            width = spacing * (tower ? 0.91 : old ? 0.5 : 0.71)
          block(u, y, s * (d / 2 + 0.056), width, old ? 2.44 : 2.23, 0.12, kit.glass)
          if (!tower) {
            block(u, y - 1.18, s * (d / 2 + 0.12), width + 0.21, 0.133, 0.31, trim)
            block(u, y, s * (d / 2 + 0.133), 0.086, 2.26, 0.063, old ? ink : trim)
          }
          if (old) block(u, y + 0.45, s * (d / 2 + 0.15), width, 0.095, 0.11, ink)
        }
      }
      for (let j = 0; j < floors; j++) {
        const y = 2.54 + j * 3.78
        for (let v = -d / 2 + 2; v < d / 2 - 1.5; v += 3.86)
          block(s * (w / 2 + 0.056), y, v, 0.12, 2.12, 1.83, kit.glass)
      }
    }
    block(0, h + 0.05, 0, w + 1.56, 0.41, d + 1.56, trim)
    if (old) kit.roof(x, h + 0.54, z, w + 1.86, d + 1.86, 1.95, rot)
    else {
      block(0, h + 0.32, 0, w + 1.2, 0.14, d + 1.2, ink)
      block(0, h + 1.35, -d * 0.17, w * 0.31, 2.25, d * 0.39, 0xc5c4bd)
      for (let j = 1; j <= floors; j++) block(0, j * 3.78 + 0.42, 0, w + 0.56, 0.25, d + 0.56, trim)
    }
    if (tower) {
      for (const s of sides)
        for (let i = -3; i <= 3; i++) block((i * w) / 7, h / 2, s * (d / 2 + 0.18), 0.34, h, 0.6, 0xe2e6e6)
    }
  }

  function portico(x, z, rot, label, w, height, style) {
    const { block, pole, solid, text, point } = frame(kit, x, z, rot)
    block(0, height, 1.96, w, 0.66, 4.3, trim)
    block(0, height + 0.41, 1.96, w + 0.39, 0.22, 4.56, granite)
    for (let i = 0; i < 6; i++)
      block(0, 0.135 + i * 0.12, 3.05 - i * 0.23, w - 0.7, 0.2, 6.08 - i * 0.46, kit.stone)
    for (const j of [-3, -1, 1, 3]) {
      const u = j * w * 0.132
      if (style === 'west') pole(u, height / 2, 3.2, 0.39, 0.43, height, trim)
      else block(u, height / 2, 3.2, 0.67, height, 0.67, kit.stone, 0xfff7e8)
      block(u, 1, 3.2, 0.87, 0.6, 0.87, trim)
    }
    for (let j = -1; j <= 1; j++) {
      block(j * w * 0.264, 2.42, 0.27, w * 0.204, 3.51, 0.35, ink)
      for (const s of sides) block((j * 0.264 + s * 0.05) * w, 2.42, 0.465, w * 0.092, 3.4, 0.09, kit.glass)
    }
    solid(0, 3, w, 6.12, height + 0.4)
    block(0, height - 0.34, 4.17, 5.87, 1.38, 0.28, 0x422d26)
    text(label, 0, height - 0.34, 4.335, 5.38, 1.16)
    for (const s of sides) {
      const u = s * (w / 2 + 1.62)
      block(u, 0.49, 2.15, 3.18, 0.94, 4.23, kit.stone)
      solid(u, 2.15, 3.18, 4.23, 1.4)
      for (let i = 0; i < 15; i++)
        plant(...point(u + ((i % 3) - 1), 0.52 + Math.floor(i / 3) * 0.79), 1.23, 0.74)
    }
  }

  // West II: ochre render above a red plinth, projecting round-column porch.
  const west = 0.05059
  wing(-21.62, 290.9, 48, 14.2, west - PI / 2, 4, 'west')
  wing(-67.6, 303.11, 78.5, 16.55, west, 3, 'west')
  wing(-54.13, 273.61, 50.9, 10.51, west, 3, 'west')
  portico(-14.48, 290.5, west + PI / 2, '西二教学楼', 10.7, 4.56, 'west')

  // Two narrow open courtyards separate the academy's wings.
  const a = 0.027181
  wing(120.22, 178.58, 33.49, 21.22, a - PI / 2, 7, 'academy')
  wing(154.22, 184.03, 51.02, 10.68, a, 5, 'academy')
  wing(154.95, 161.11, 50.04, 10.08, a, 4, 'academy')
  for (const x of [136, 155, 174]) wing(x, 172.3, x === 155 ? 5.55 : 11, 13.85, a, 4, 'academy')
  portico(109.58, 178.98, a - PI / 2, '田家炳书院', 12.55, 5.34, 'academy')

  const m = 0.068088
  wing(141.42, 86, 76.2, 22.6, m, 9, 'tower')
  wing(122.3, 106.15, 36.28, 20.13, m, 5, 'tower')
  wing(160.6, 113.13, 39.14, 36.7, m, 4, 'tower')
  portico(122.43, 116.2, m, '教学主楼', 12.8, 5.1, 'tower')
}

function build(kit, scene) {
  const rand = random(19970503)
  const leaves = {}
  const palette = [0x36552a, 0x596f32, 0x2f532c]
  function plant(x, z, y, r) {
    const c = palette[Math.floor(rand() * palette.length)]
    const mat = (leaves[c] ??= new T.MeshLambertMaterial({ color: c, flatShading: true }))
    const g = new T.IcosahedronGeometry(r, 0).rotateY(rand() * PI)
    kit.grouped(g.scale(1, 0.73 + rand() * 0.26, 1).translate(x, y, z), mat)
  }
  southGate(kit, scene, stops)
  century(kit, scene)
  southLibrary(kit, scene, plant)
  academicBuildings(kit, plant)
}

export const xixi = {
  id: 'xixi',
  architecture: {
    classroom: 'humanities',
    oldFacade: (residential, rand) => !residential || rand() < 0.3,
    brickTint: 0xffe4d5,
    mullion: 0x695746,
    stonework: 0xdfccb0,
    libraryPlate: 0x244b51,
  },
  garden: {
    seed: 409, attempts: 1700, autumn: 0.17,
    landmarkTrees(garden, tree) {
      centuryGarden(garden, tree)
      southGarden(garden, tree)
      libraryGarden(garden, tree)
    },
  },
  name: '西溪校区',
  data,
  stops,
  build,
  clearings,
  decks: [centuryDeck, southDeck, ...libraryDecks],
}
