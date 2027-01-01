import * as T from 'three'
import { canvasMap, local, siteFrame } from '../../../engine/scene/kit.js'
import data from './huajiachi.json' with { type: 'json' }

// OSM way 338125057. The long north side keeps the existing reading rooms.
// The diagonal between the two wings faces the lake. Its outward axis is +v.
const library = data.buildings.find(b => b.id === 338125057)
const ring = library.points
function edge(i) {
  const [x, z] = ring[i], [tx, tz] = ring[(i + 1) % ring.length]
  return { x: (x + tx) / 2, z: (z + tz) / 2, width: Math.hypot(tx - x, tz - z), angle: Math.atan2(tz - z, x - tx) }
}
const { x, z, angle, width } = edge(7)
const at = (u, v) => local(x, z, angle, u, v)
const sides = [-1, 1]
const height = 20.5, level = 3.24, landing = 8.1, run = 7.4
// Leave room for the diagonal pedestrian route and for turning on the landing.
const inner = 5.5, outer = 11.5, stair = (inner + outer) / 2
const steps = 20, tread = run / steps
const cream = 0xfaf7ee, sill = 0xd2cdc3, bronze = 0x403936, dark = 0x323d43
// Neutralise the beige concrete texture while retaining the original relief.
const plaster = new T.Color(2.04, 2.4, 2.83)
const plinth = new T.Color(1.42, 1.55, 1.79)

export const libraryStop = ['图书馆 · 临湖', ...at(0, 43), -angle, undefined, .148, 'library-lake']

export function libraryLocation(pos) {
  const [u, v] = local(0, 0, -angle, pos.x - x, pos.z - z)
  if (Math.abs(u) < 12 && v > 0 && v < landing + run) return '图书馆 · 临湖门廊'
}

export function libraryBeds(garden) {
  for (const side of sides) {
    const count = side < 0 ? 6 : 11
    for (let i = 0; i < count; i++) {
      garden.shrub(...at(side * (12.8 + (i % 2) * .24), 5.6 + 1.32 * i), 1.3 + (i % 3) * .19)
    }
  }
}

// Apron stops at the inside kerb of Huachi East Road. Use the district's
// paving material, rain response and plant exclusion instead of a flat decal.
const [cx, cz] = at(0, 8.4)
export const libraryApproach = {
  x: cx, z: cz, w: 24.4, d: 16.8, angle,
  points: [at(-12.2, 0), at(12.2, 0), at(12.2, 26.6), at(-12.2, 16.8)],
}

// The rendering and collision sampler consume identical top surfaces. Tiny
// overlaps cover floating point rounding at shared edges in world coordinates.
const deck = (u, v, w, d, y) => ({ center: at(u, v), angle, w, d, y })
export const libraryDecks = [
  deck(0, landing / 2, outer * 2, landing, level),
  ...sides.flatMap(side => Array.from({ length: steps }, (_, i) =>
    deck(side * stair, landing + (i + .5) * tread, outer - inner, tread + .001, level * (1 - (i + 1) / (steps + 1))))),
]

function stairs(kit, frame) {
  const { block, solid } = frame
  // Four columns carry the recessed lower storey. The stair parapets prevent
  // stepping straight off the landing into the service recess.
  block(0, (level - .32) / 2, 3.2, 22.8, level - .32, 6.4, 0x57585b)
  for (const u of [-3.4, 0, 3.4]) {
    block(u, 1.32, 6.45, 3.02, 2.55, .15, dark, undefined, false)
    for (let j = 0; j < 8; j++)
      block(u, .42 + .26 * j, 6.56, 2.94, .1, .06, 0x858981, undefined, false)
    block(u, 2.83, 7.1, 1.06, .095, .24, cream)
  }
  block(0, level - .17, landing / 2, outer * 2 + .1, .34, landing, kit.stone, sill)
  for (const u of [-5.1, -1.7, 1.7, 5.1]) {
    block(u, 1.45, landing - .46, .62, 2.9, .64, kit.stone, 0xbfb09f)
    block(u, 2.75, landing - .46, .8, .28, .81, kit.stone, 0xc7baa6)
  }
  block(0, level + .14, landing, inner * 2, 1.48, .36, kit.stone, 0xcbbb9f)
  for (const y of [level - .59, level + .86])
    block(0, y, landing, inner * 2 + .24, .13, .54, 0xe3ddce)
  for (let i = -4; i <= 4; i++)
    block(i * 1.21, level + .14, landing + .19, .017, 1.34, .024, 0x978571, undefined, false)
  solid(0, landing - .22, inner * 2, .82, level + .92)
  for (const { center: [a, b], w, y, d } of libraryDecks.slice(1)) {
    kit.box(a, y / 2, b, w, y, d, kit.stone, angle, 0xc9c7c1)
    const [tx, tz] = local(a, b, angle, 0, d / 2)
    kit.box(tx, y - .025, tz, w, .05, .034, 0xe0dbce, angle, undefined, false)
  }
  const ramp = (u, top, bottom, w, material) => {
    const shape = new T.Shape([
      new T.Vector2(landing, bottom), new T.Vector2(landing, level + top),
      new T.Vector2(landing + run, top), new T.Vector2(landing + run, Math.max(0, bottom - level)),
    ])
    const geo = new T.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false })
    kit.grouped(geo.rotateY(-Math.PI / 2).translate(u + w / 2, 0, 0).rotateY(angle).translate(x, 0, z), material)
  }
  const stone = new T.MeshLambertMaterial({ color: 0xbeb4a6 })
  for (const side of sides) {
    block(side * outer, (level + .87) / 2, landing / 2, .34, level + .87, landing, kit.stone, sill)
    block(side * outer, level + .87, landing / 2, .46, .12, landing, 0xe3ddce)
    solid(side * outer, landing / 2, .34, landing, level + .92)
    for (const u of [inner * side, outer * side]) {
      ramp(u, .83, 0, .36, kit.stone)
      ramp(u, .95, level + .83, .47, stone)
      solid(u, landing + run / 2, .36, run, level + .95)
      block(u, .52, landing + run, .46, 1.04, .46, kit.stone, sill)
    }
  }
}

function pane(kit, block, u, y, v, w, h) {
  block(u, y, v, w + .17, h + .16, .16, bronze, undefined, false)
  block(u, y, v + .085, w, h, .04, kit.glass, 0xe4dbcb, false)
  block(u, y - h / 2 - .08, v + .02, w + .32, .11, .44, sill, undefined, false)
  block(u, y + h * .26, v + .12, w, .065, .043, bronze, undefined, false)
  for (const side of sides)
    block(u + w * side * .18, y, v + .12, .056, h, .045, bronze, undefined, false)
}

function portico(kit) {
  const frame = siteFrame(kit, x, z, angle)
  const { block, solid, pole } = frame
  stairs(kit, frame)
  // Bronze doors on the terrace. The playable rooms retain the north
  // entrance to avoid moving existing interiors, old anchors or exits.
  block(0, 7, -.17, width + .1, 14, .35, kit.stone, plaster)
  solid(0, -.17, width, .35, 14)
  block(0, 5.1, .06, 18.7, 3.72, .15, bronze)
  for (let i = -6; i < 6; i++) {
    const u = (i + .5) * 1.48
    block(u, 5.1, .15, 1.41, 3.54, .084, kit.glass, 0xada59d, false)
    block(u, 6.1, .22, 1.42, .087, .08, bronze, undefined, false)
    if (i === 0 || i === -1) block(.21 * Math.sign(u), 4.55, .28, .064, .87, .084, 0xd4bb80)
  }
  const [px, pz] = at(0, .28)
  kit.poster(px, 6.49, pz, 3.4, .62, angle, (g, w, h) => {
    g.fillStyle = '#184345'
    g.fillRect(0, 0, w, h)
    g.textAlign = 'center'
    g.fillStyle = '#f3edd9'
    g.font = 'bold ' + h * .4 + 'px sans-serif'
    g.fillText('阅览室请走北门', w / 2, .46 * h)
    g.font = 'bold ' + h * .23 + 'px sans-serif'
    g.fillText('READING ROOM  ·  NORTH ENTRANCE', w / 2, .84 * h)
  })
  for (const u of [-5.1, -1.7, 1.7, 5.1]) {
    pole(u, 5.11, 1.85, .44, .44, 3.74, cream)
    pole(u, 3.41, 1.85, .48, .48, .34, 0xb7ab99)
    solid(u, 1.85, .79, .79, 6.98)
  }
  block(0, 7.08, 1.93, 20.6, .38, 4.09, sill)
  block(0, 8.17, 1.83, 19.82, 2.09, 3.77, kit.glass, 0xb5a89a)
  for (let i = -8; i <= 8; i++)
    block(i * 1.23, 8.21, 3.76, .087, 2.1, .15, bronze, undefined, false)
  for (const y of [7.37, 8.53, 9.09])
    block(0, y, 3.8, 19.9, .086, .15, bronze, undefined, false)
  block(0, 11.56, 2.1, 20.87, 4.84, 4.4, kit.stone, plaster)
  for (let i = -2.5; i < 3; i++) pane(kit, block, i * 3.32, 11.48, 4.34, 2.44, 1.8)
  block(0, 14.04, 2.12, 21.17, .23, 4.61, 0x88847e)
  // The two setback wings leave a strip of dark glazing above the canopy.
  block(0, 14.04, -2.8, width, .1, 5.66, sill)
  block(0, 15.23, -3.3, 13.62, 2.4, 4.98, kit.stone, plaster)
  block(0, 16.43, -3.3, 13.86, .17, 5.28, sill)
  block(0, 18.4, -5.45, 11.02, 3.7, 1.1, kit.glass, 0xd1ccbe)
  for (let i = -5; i <= 5; i++)
    block(i * 1.08, 18.4, -4.88, .095, 3.7, .15, dark, undefined, false)
  block(0, 20.32, -5.3, 11.4, .36, 1.34, sill)
}

function inscription(kit, frame, rot, u) {
  const map = canvasMap(256, 928, (g, w, h) => {
    g.font = 'bold 222px KaiTi, STKaiti, SimSun, serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.shadowColor = '#23170cb8'
    g.shadowOffsetX = 5
    g.shadowOffsetY = 7
    g.shadowBlur = 5
    for (const [i, letter] of [...'圖書館'].entries()) {
      const y = (i + .5) * h / 3
      const bronze = g.createLinearGradient(0, y - 110, 0, y + 110)
      bronze.addColorStop(0, '#957440')
      bronze.addColorStop(.55, '#62461d')
      bronze.addColorStop(1, '#392615')
      g.fillStyle = bronze
      g.fillText(letter, w / 2, y)
    }
  })
  const [a, b] = frame.point(u, .05)
  const letters = kit.mesh(new T.PlaneGeometry(2.68, 9.74),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }), false)
  letters.position.set(a, 10.7, b)
  letters.rotation.y = rot
}

function wings(kit, i) {
  const { x: a, z: b, width: w, angle: rot } = edge(i)
  const frame = siteFrame(kit, a, b, rot)
  const { block, solid } = frame
  function ground(u, size) {
    block(u, 2, -.16, size + .12, 4, .34, kit.stone, plinth)
    block(u, .26, .025, size + .12, .52, .12, 0x89817a)
    solid(u, -.16, size + .12, .36, height)
  }
  const north = i === 0
  if (north) {
    // Shared furnished hall is 21.2 m wide. Only side walls reach the ground.
    const side = w / 2 - 10.6
    for (const s of sides) ground(s * (10.6 + side / 2), side)
    block(0, 4.2, 1.7, 12, .44, 3.9, kit.stone, cream)
    block(0, 4.13, 3.7, 12.08, .14, .12, dark)
    for (const s of sides) {
      frame.pole(5.4 * s, 2, 3.1, .31, .31, 4, cream)
      solid(5.4 * s, 3.1, .61, .61, 4.2)
    }
    block(0, 4.63, 3.72, 5.8, .95, .17, 0x21464a)
    frame.text('图书馆 · 北门', 0, 4.63, 3.82, 5.1, .64, 'white')
  } else ground(0, w)
  block(0, (4 + height) / 2, -.16, w + .12, height - 4, .34, kit.stone, plaster)
  block(0, height + .13, 0, w + .3, .45, .53, 0xe0ddd3)
  block(0, height + .39, 0, w + .37, .12, .6, 0x696763)
  const named = i === 6
  const usable = w - (named ? 4.8 : 0)
  if (named) inscription(kit, frame, rot, w / 2 - 2.36)
  const n = Math.max(1, Math.floor(usable / 3.75))
  const spacing = (usable - 1.14) / n
  for (let j = 0; j < n; j++) {
    const u = (j + .5) * spacing + .57 - w / 2
    const size = Math.min(3.16, spacing * .72)
    for (let floor = 0; floor < 5; floor++) {
      if (north && !floor && Math.abs(u) < 10.65 + size / 2) continue
      const y = 2.05 + 4.03 * floor
      if (i === 5 && floor === 2) {
        block(u, y, .075, spacing, 2.3, .12, kit.glass, 0xddd6cb, false)
        block(u - spacing / 2, y, .15, .077, 2.31, .075, dark, undefined, false)
      } else pane(kit, block, u, y, .055, size, 1.96)
      if ((i === 5 || i === 8 || i === 9) && floor && floor !== 2 && (j + i) % 3 === 0) {
        block(u, y - 1.6, .32, 1.07, .59, .54, 0xbdbdb2)
        for (let k = -1; k <= 1; k++)
          block(u, y - 1.6 + k * .12, .602, .8, .065, .025, 0x6c716d, undefined, false)
      }
    }
  }
}

function skylights(kit) {
  // The upper two storeys turn in behind the projected front windows.
  const outline = [...ring.slice(0, 8), at(5.4, -5.8), at(-5.4, -5.8), ...ring.slice(8)]
  const roof = new T.Shape(outline.map(([a, b]) => new T.Vector2(a, -b)))
  const cap = new T.MeshLambertMaterial({ color: 0x94938b, side: T.DoubleSide })
  kit.grouped(new T.ShapeGeometry(roof).rotateX(-Math.PI / 2).translate(0, height, 0), cap)
  for (let i = 7; i <= 9; i++) {
    const [a, b] = outline[i], [c, d] = outline[i + 1]
    const rot = Math.atan2(d - b, a - c)
    const { block } = siteFrame(kit, (a + c) / 2, (b + d) / 2, rot)
    const w = Math.hypot(a - c, b - d)
    block(0, 17.25, -.16, w + .18, 6.5, .35, kit.stone, plaster)
    block(0, 20.42, 0, w + .23, .22, .5, sill)
  }
  // Glass pyramids are batched together rather than issuing one draw per light.
  const material = new T.MeshPhongMaterial({ color: 0x69858d, shininess: 80, flatShading: true })
  const [a, b] = at(0, -18.4)
  kit.box(a, 20.86, b, 16.1, .73, 16.1, 0x48545a)
  for (let i = -2; i <= 2; i++) {
    for (let j = -2; j <= 2; j++) {
      const pane = new T.ConeGeometry(2.12, 1.06, 4, 1, true).rotateY(Math.PI / 4)
      kit.grouped(pane.translate(a + i * 3.17, 21.74, b + j * 3.17), material)
    }
  }
}

export function libraryExterior(kit, building, door) {
  if (building.id !== library.id || !door) return false
  const north = edge(0)
  if (Math.hypot(north.x - door.x, north.z - door.z) > .01) return false
  for (let i = 0; i < ring.length; i++) if (i !== 7) wings(kit, i)
  portico(kit)
  skylights(kit)
  return true
}
