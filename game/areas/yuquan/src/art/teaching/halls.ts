/**
 * Yuquan Teaching Buildings 1–6. World coordinates are metres in the same
 * local frame as the road network (+X toward the campus's dormitory side).
 * Footprints adapted from © OpenStreetMap contributors, under ODbL 1.0
 * https://www.openstreetmap.org/copyright
 * Elevations and colour studies:
 * https://www.zju.edu.cn/2022/0408/c66108a2514991/pagem.htm
 * https://wbdl.hzwbzx.cn/house?id=137
 * https://commons.wikimedia.org/wiki/Category:Teaching_buildings_in_Yuquan_campus
 * https://commons.wikimedia.org/wiki/File:Yuquan_campus_80.JPG
 * https://commons.wikimedia.org/wiki/File:20250628_Di-Er_Jiaoxuelou.jpg
 * https://commons.wikimedia.org/wiki/File:20250628_Di-San_Jiaoxuelou.jpg
 * https://commons.wikimedia.org/wiki/File:The_Third_Teaching_Building_in_Zhejiang_University_Yuquan_Campus_01_2017-10.jpg
 * https://commons.wikimedia.org/wiki/File:20250628_Di-Si_Jiaoxuelou.jpg
 * https://commons.wikimedia.org/wiki/File:Yuquan_campus_78.JPG
 * https://commons.wikimedia.org/wiki/File:20250628_Di-Liu_Jiaoxuelou.jpg
 * https://k.sina.cn/article_7517400647_1c0126e4705902x9wm.html
 * All textures and models are procedural. Heights, occluded elevations and
 * roof equipment are estimates, not a survey.
 */
import * as T from 'three'
import { PORTALS as hallDoors } from '../../world/places'
import { Cell, hallSurface, numerals } from './hallsAtlas'
import { HallMesh, Plane, XZ, Quality, white, sandstone, granite, coping } from './hallsMesh'
import { palaceRoof, towerRoof, terrace } from './hallsRoofs'
import { portico, sideDoor } from './hallsEntries'
import type {Surfaces} from '../core/surfaces'

export { setHallNight } from './hallsAtlas'

type Finish = 'standard' | 'front' | 'side' | 'tower' | 'late' | 'wing' | 'secondary' | 'door' | 'blind' | 'party' | 'return' | 'inside' | 'raised'
type Edge = [number, number, Finish?]
const lower = 4.28
// The first pair have two visible tiers above the double-height porch. Their
// lower wings have shorter storeys, so terrace and eave lines do not align.
const storey = (no: number, roof: boolean) => no <= 2 ? (roof ? 4.06 : 3.28) : 3.68
const height = (levels: number, step = 3.68) => lower + (levels - 1) * step + .73
const cornice = 0xb8b1a3

function airConditioner(p: Plane, u: number, y: number) {
  const m = p.m
  if (!m.mid) return
  p.face(u, y - .191, .139, .94, .907, 0xc2b6a7, Cell.streaks, .86, .56)
  p.slab(u, y, .374, .915, .625, .421, 0xf0ede2, Cell.fan)
  if (m.near) {
    for (const side of [-1, 1]) {
      p.slab(u + side * .3, y - .35, .31, .052, .075, .56, 0x675f54)
      m.beam(p.p(u + side * .3, y - .61, .14), p.p(u + side * .3, y - .35, .49), .018, 0x705f50, 4)
    }
    m.beam(p.p(u + .431, y - .084, .354), p.p(u + .625, y + .241, .131), .04, 0x89827a, 5)
  }
}

function windowBay(p: Plane, u: number, y: number, w: number, h: number, n: number, vent = false, bars = false) {
  const three = w > 2.11 || (p.open && p.m.no <= 2 && w > 1.9)
  const cell = vent ? Cell.grate : Cell.glass + Math.abs(n) % 8 + (three ? 8 : 0)
  p.face(u, y, p.m.near ? .106 : .224, w + .06, h + .05, white, cell, .99, .84)
  if (!p.m.near) return
  p.slab(u, y - h * .5 - .042, .097, w + .192, .096, .226, 0xc1b9ac)
  // A returned stone sill, a drip groove and a narrow shadow under the lip.
  p.slab(u, y - h * .5 - .015, .178, w + .226, .057, .245, 0xd8cebb)
  p.face(u, y - h * .5 - .113, .091, w + .134, .055, 0x695949, Cell.smooth, .92, .52)
  if (bars) p.face(u, y, .138, w, h, white, Cell.bars)
  if (vent || w < 1.25) return
  // Exposed jambs and a thin head give the glazing depth under raking light.
  for (const side of [-1, 1]) {
    p.face(u + side * (w / 2 + .056), y, .148, .085, h, 0xb2a99d, Cell.smooth, .92, .77)
    const edge = u + side * (w / 2 + .014)
    p.m.quad(p.p(edge, y - h / 2, .091), p.p(edge, y - h / 2, .148),
      p.p(edge, y + h / 2, .148), p.p(edge, y + h / 2, .091), 0x877f72)
  }
  p.face(u, y + h / 2 - .083, .151, w, .175, 0x36403d, Cell.smooth, .68, .43)
  if (p.open && Math.abs(u) < 8) {
    // Stand the steel transom and glazing bars proud of the glass. Match
    // the two- and three-light windows baked into the night atlas.
    const steel = 0x384242
    p.slab(u, y + h * .296, .141, w, .058, .065, steel)
    for (const dx of three ? [-w / 6, w / 6] : [0]) {
      p.slab(u + dx, y - h * .109, .137, .049, h * .786, .058, steel)
    }
    if (three) p.slab(u, y + h * .39, .137, .043, h * .18, .058, steel)
    p.slab(u, y + h * .5, .152, w + .202, .086, .218, 0xd6d1c5)
  }
}

interface Bay {
  center: number
  width: number
  pair?: boolean
  vent?: boolean
}

function rhythm(p: Plane, width: number, style: Finish): Bay[] {
  const m = p.m
  const bays: Bay[] = []
  const line = (a: number, b: number, count: number, pair?: boolean) => {
    const step = (b - a) / count
    for (let k = 0; k < count; k++) bays.push({ center: a + (k + .5) * step, width: step, pair })
  }
  const half = width / 2
  if (style === 'front') {
    line(-half + .52, -8.58, 4, true)
    line(-8.16, 8.16, 5)
    line(8.58, half - .52, 4, true)
  } else if (style === 'tower' || style === 'late') {
    const atTower = style === 'tower'
    const gap = atTower ? .13 : .5
    if (!atTower) line(-half + .27, -7.21, 3)
    bays.push({ center: atTower ? -6.97 : -6.15, width: 1.48, vent: true })
    bays.push({ center: -3.29, width: 2.59 }, { center: 0, width: 3.9 }, { center: 3.29, width: 2.59 })
    bays.push({ center: atTower ? 6.97 : 6.15, width: 1.48, vent: true })
    if (!atTower) line(7.21, half - .27, 3)
    if (atTower && half > 10) for (const ss of [-1, 1]) {
      bays.push({ center: ss * (half - 1.38), width: 1.71 + gap, vent: true })
    }
  } else if (style === 'secondary') {
    line(-half + .65, -4.69, 2); line(-4.45, 4.45, 3); line(4.69, half - .65, 2)
  } else if (width > 2.2) {
    const early = m.no < 3
    const count = Math.max(1, Math.round(width / (early ? 3.64 : 3.91)))
    const side = style === 'side'
    line(-half + .41, half - .41, side && count % 2 === 0 ? count + 1 : count, early)
  }
  return bays
}

function distantFacade(p: Plane, width: number, floors: number, style: Finish, roof: boolean) {
  const m = p.m
  const h = height(floors, storey(m.no, roof))
  const early = m.no <= 2
  const tall = floors === 5
  const main = style === 'front' || style === 'tower' || style === 'late'
  const noGlass = style === 'party' || style === 'blind' || style === 'return' || width < 2.5
  if (noGlass) {
    p.face(0, h / 2, 0, width, h, style === 'return' ? 0xb9826b : coping, Cell.smooth, .69, .94)
    return
  }
  const count = Math.max(1, Math.round(width / (early ? 3.55 : 3.84)))
  const dx = width / count
  for (let i = 0; i < count; i++) {
    const u = (i + .5) * dx - width / 2
    const stone = style === 'secondary' || ((style === 'late' || style === 'tower') && Math.abs(u) < 8)
    const slot = stone ? (tall ? Cell.farStone5 : Cell.farStone4)
      : early ? Cell.farPair4 : (tall ? Cell.farSingle5 : Cell.farSingle4)
    const tint = (i * 271 + m.no * 103) % 17
    p.face(u, h / 2, 0, dx, h, (255 - tint) * 0x010101, slot, .88, roof ? .77 : .96)
  }
  if (!roof) p.horizontal(0, h, 0, width + .22, .46, granite)
  if (main || style === 'side' || style === 'door' || style === 'secondary') {
    const w = main ? 9.78 : style === 'secondary' ? 6 : 2.75
    const y = main ? 5.26 : 3.73
    const depth = main ? 2.6 : 1.21
    p.slab(0, y / 2, depth / 2, w, y, depth, 0x605548)
    p.slab(0, y, depth / 2, w + 1.18, .82, depth + .73, coping)
    for (const k of [-1, 0, 1]) {
      if (k && !main) continue
      p.slab(k * w / 3, 2.19, depth + .216, w * (main ? .27 : .82), 3.12, .448, 0xe0d8cb, Cell.timber)
    }
    if (main) {
      for (const k of [-1.5, -.5, .5, 1.5]) p.slab(k * w / 3, y / 2, depth + .3, .56, y, .48, sandstone)
      if (early) for (const k of [-1, 1]) p.slab(k * (w / 2 + 1.8), 3.82, 1.27, 3.76, 7.64, 2.68, granite)
    }
  }
}

function facade(p: Plane, width: number, floors: number, style: Finish, roof: boolean) {
  const m = p.m, hStorey = storey(m.no, roof), h = height(floors, hStorey)
  // Both towers stand on connected four-storey wings. Only build the
  // exposed faces above the lower terraces. Full walls would close
  // the side corridors and the rear reading rooms.
  if (style === 'inside') return
  if (style === 'raised') {
    const low = height(4) - .71
    p.face(0, (h + low) / 2, 0, width, h - low, 0xded8cc, Cell.stone, .82)
    p.slab(0, h - .162, .081, width + .24, .324, .368, granite)
    return
  }
  if (!m.mid) { distantFacade(p, width, floors, style, roof); return }
  const early = m.no < 3, one = m.no === 1
  const main = style === 'front' || style === 'tower' || style === 'late'
  const brick = early ? Cell.brick : Cell.paleBrick
  p.open = main && m.no <= 4
  const tint = one ? 0xfff1ef : m.no === 4 ? 0xffdbc3 : white
  // Allow for the ends of the interior cornices where they meet the
  // front wall. An unoffset facing leaves bright lines across the stone.
  const skin = p.open ? .047 : 0
  const returnWall = style === 'return'
  const stone = style === 'tower' || style === 'secondary' || style === 'blind' || style === 'late' || (returnWall && floors === 5 && !early)
  const stoneColor = p.open ? 0xe3e1db : m.no === 6 ? 0xd3d2cb : m.no === 5 ? 0xe0d8c7 : 0xd4cdc2

  if (style === 'party') {
    p.face(0, h / 2, 0, width, h, granite, Cell.stone)
    return
  }
  const half = width / 2
  const solidBase = early ? lower : style === 'tower' ? h : style === 'late' ? lower + hStorey : 3.98
  if (!stone) {
    p.tiled(0, (h + solidBase) / 2, skin, width, h - solidBase, tint, brick, 2.5, 2.56, .86, roof ? .58 : .86)
    p.tiled(0, solidBase / 2, skin, width, solidBase, stoneColor, Cell.stone, 6.9, 3.7, .68)
  } else if (style === 'late') {
    const span = half - 7.25
    p.tiled(0, h / 2, 0, 14.5, h, stoneColor, Cell.stone, 7, 3.67, .71, .85)
    for (const sign of [-1, 1]) {
      const u = sign * (7.25 + span / 2)
      p.tiled(u, (h + lower) / 2, 0, span, h - lower, tint, brick, 2.6, 2.57, .96, .83)
      p.tiled(u, lower / 2, 0, span, lower, stoneColor, Cell.stone, 6.9, 3.7, .68)
    }
  } else p.tiled(0, h / 2, skin, width, h, stoneColor, Cell.stone, 7, 3.67, .71, .85)
  if (width < .23) return
  for (const sign of p.open ? [-1, 1] : [0]) {
    const mid = sign * (half + 1.28) / 2, w = p.open ? half - 1.28 : width
    p.slab(mid + sign * .02, .424, .042, w + .04, .852, .197, 0x9f988e, Cell.stoneBase)
    p.slab(mid + sign * .0335, .82, .071, w + .067, .138, .265, granite)
  }
  p.slab(0, lower, .072, width + .18, .197, .325, coping)
  if (m.near) {
    p.slab(0, lower - .196, .035, width + .08, .091, .191, cornice)
    p.face(0, lower - .331, skin + .038, width, .204, 0xa79785, Cell.smooth, .91, .64)
  }
  if (roof) {
    p.slab(0, h - .178, .106, width + .4, .352, .423, 0x674638)
    p.tiled(0, h - .517, .077, width, .399, 0xb09174, Cell.eave, 3, 1)
  } else {
    p.slab(0, h - .525, -.058, width + .04, 1.048, .133, 0xb3ac9e, Cell.smooth, true)
    p.slab(0, h - .167, .084, width + .23, .299, .345, granite)
    p.slab(0, h + .021, .051, width + .45, .117, .512, cornice)
    if (style === 'late') p.slab(0, h + .073, -.038, 14.67, .316, .818, 0x494342, Cell.smooth, true)
    const motif = style === 'secondary' || style === 'tower' ? Cell.cloud : m.no >= 5 ? Cell.cornice : Cell.frieze
    p.tiled(0, h - .643, skin + .042, width, .688, white, motif, 2.59, .66, .94, .7)
    p.slab(0, h - 1.009, .043, width + .04, .103, .188, coping)
  }
  if (returnWall || style === 'blind' || width < 1.8) return

  if (style === 'tower' || style === 'late') {
    for (const col of [-4.48, -1.917, 1.917, 4.48]) {
      if (p.open) {
        p.slab(col, (5.41 + h - 1) * .5, .113, .69, h - 6.41, .134, tint, brick)
        p.slab(col, h - 1.096, .137, .792, .108, .268, coping)
      } else p.tiled(col, (5.41 + h - 1) * .5, .058, .69, h - 6.41, tint, brick, .77, 2.54)
    }
  }

  const bays = rhythm(p, width, style)
  const hasDoor = style === 'side' || style === 'secondary' || style === 'door'
  for (let k = 0; k < bays.length; k++) {
    const { center: u, width: b, pair, vent } = bays[k]
    const inFront = main && Math.abs(u) < (style === 'front' ? 8.22 : 5.3)
    const door = hasDoor && Math.abs(u) < (style === 'secondary' ? 3.75 : 1.56)
    const w = vent ? .98 : pair ? b * .694 : b * (style === 'tower' ? .716 : style === 'late' && Math.abs(u) < 5 ? .612 : .619)
    const firstLevel = inFront && early ? 2 : inFront || door ? 1 : 0
    if (!vent) {
      const low = inFront && early ? 8.01 : inFront ? 6.43 : lower + .13
      p.face(u, (low + h - 1.013) * .5, m.near ? (p.open ? .065 : .034) : .093, w + .108, h - 1.013 - low, stoneColor)
    }
    for (let j = firstLevel; j < floors; j++) {
      const seed = (Math.imul(k * 421 + j * 13 + Math.round(p.x * 9 + p.z * 5) + m.no * 37, 0x45d9f3b) >>> 8) % 821
      const special = (style === 'tower' || style === 'late') && j === 1 && inFront
      const height = vent ? 1.59 : special ? 1.28 : j === 0 ? 2.16 : early ? (roof ? 2.29 : 1.85) : 2.046
      const y = j === 0 ? 2.44 : lower + (j - .5) * hStorey + (special ? .697 : 0)
      if (pair) {
        for (const s of [-1, 1]) windowBay(p, u + s * (w + .115) / 4, y, w / 2 - .105, height, seed + s, false, j === 0 && seed % 3 === 0)
      } else windowBay(p, u, y, w, height, seed, vent && m.no === 3, j === 0 && seed % 4 === 1)
      if (p.open && m.no === 3 && special && m.near) {
        for (const sign of [-1, 1]) p.slab(u + sign * w / 4, y + .12, .16, .041, .989, .056, 0x42847d)
        p.slab(u, y + .367, .168, w, .044, .092, 0x43857e)
      }
      if (!vent && j > firstLevel && j > 1 && m.near) {
        const row = lower + (j - 1) * hStorey
        if (p.open && inFront) {
          p.slab(u, row, .11, w * .949, hStorey - height - .31, .105, white, Cell.panel)
        } else p.face(u, row, .078, w * .945, hStorey - height - .22, 0xfbf9f5, Cell.panel, .99, .87)
      }
      if (p.open && inFront) {
        if (m.no === 2 && j === 3 && Math.abs(u) > 1) airConditioner(p, u, y - height * .5 - .49)
        // Paired units below the outer lights of the third hall, as in
        // the June 2025 front view. Leave the middle panels uninterrupted.
        if (m.no === 3 && Math.abs(u) > 1 && (j === 2 || j === 3)) {
          for (const side of [-1, 1]) {
            if (j === 3 && side < 0) continue
            airConditioner(p, u + side * .489, y - height * .5 - .49)
          }
        }
      } else if (!vent && j > firstLevel && j > 0 && !special &&
        (m.no === 6 && style === 'late' && inFront ? u < -2 && j < 4 : seed % (one ? 7 : 4) === 2)) {
        airConditioner(p, u + (seed % 11 < 6 ? 1 : -1) * Math.max(0, (w - .98) / 2), y - height * .5 - .41)
      }
    }
  }
  if (style === 'front') {
    for (const j of [-8.45, -4.89, 4.89, 8.45]) {
      p.cylinder(j, 7.88, h - .52, .041, .325, sandstone, m.near ? 12 : 6)
      p.cylinder(j, h - .86, h - .48, .041, .324, coping, 10, .43)
      if (p.open && m.near) {
        p.cylinder(j, 8.21, 8.36, .041, .403, 0xe6e2d3, 12, .34)
        p.cylinder(j, h - .962, h - .86, .041, .356, 0xe4ded2, 12)
        const pipe = j - Math.sign(j) * .54
        p.cylinder(pipe, 7.86, h + .08, .228, .065, 0x37504d, 7)
        for (const at of [8.6, 12.42, 16.09]) p.cylinder(pipe, at, at + .082, .228, .086, 0x546860, 8)
        m.beam(p.p(pipe, h, .228), p.p(pipe, h + .143, 1.653), .065, 0x37504d, 7)
      }
    }
  }
  if (main) portico(p)
  if (hasDoor) sideDoor(p, style === 'side', style === 'secondary')
  if (width > 7) {
    const u = half - .254
    p.cylinder(u, .15, h - .065, .214, .071, 0x4d6561, 6)
    if (m.near) {
      for (let j = 0; j < floors; j++) p.cylinder(u, .86 + j * hStorey, .942 + j * hStorey, .214, .103, 0x47524d, 6)
      m.beam(p.p(u, .187, .214), p.p(u, .096, .418), .071, 0x4d6561, 6)
    }
    if (!main && !early && width >= 11.3 && m.no !== 6 && style !== 'secondary') {
      const rich = m.no === 3
      const baseSeed = Math.round(Math.abs(17 * p.x + 37 * p.z))
      for (let i = 1; i < bays.length; i++) {
        const number = (i * 37 + baseSeed) % 67
        if (number > (rich ? 33 : 16)) continue
        const u = (bays[i - 1].center + bays[i].center) / 2
        if (hasDoor && Math.abs(u) < 4) continue
        const hh = Math.min(h - 1, 5.9 + (number % 13) * .785)
        // The stems turn and fan out at the sill of each floor.
        let x = u
        for (let y = 0, j = 0; y < hh - 1; y += 2.33, j++) {
          const w = 2.29 + (rich ? .86 : .44) + (number + 11 * j) % 5 * .35
          const ph = Math.min(hh - y + .71, 4.47)
          const bend = Math.sin(i * 17 + j * .88) * 1.14
          const level = .267 + j * .009 + (i % 2) * .005
          const patch = Cell.ivy + (j * 5 + i + number) % 8
          m.quad(p.p(x - w / 2, y, level), p.p(x + w / 2, y, level),
            p.p(x + bend + w / 2, y + ph, level), p.p(x + bend - w / 2, y + ph, level), white, patch)
          if (rich && (i + j * 3) % 5 < 3) {
            const shoot = (i + j) % 2 ? -1 : 1
            p.face(x + .8 * shoot, y + ph / 2 + .72, level + .024, 3.83, 3.64, 0xe2e2df, Cell.ivy + 4 + i % 4)
          }
          x += bend * .51
        }
      }
    }
  }
}

/** Each edge is tagged with the elevation starting at that footprint vertex.
 * Height changes are split into wings rather than extruding a bounding box. */
function wing(m: HallMesh, points: Edge[], floors = 4, roof = false) {
  const loop = points.map(([x, z]): XZ => [x, z])
  const orientation = Math.sign(T.ShapeUtils.area(loop.map(v => new T.Vector2(...v))))
  for (let i = 0; i < points.length; i++) {
    const [x, z, style = 'standard'] = points[i]
    const [tx, tz] = points[(i + 1) % points.length]
    const dx = tx - x, dz = tz - z
    const w = Math.hypot(dx, dz)
    const p = new Plane(m, (x + tx) / 2, (z + tz) / 2, orientation * dz / w, -orientation * dx / w)
    if (style === 'front' || style === 'tower' || style === 'late') {
      // Set the portal on the footpath axis, even where the surveyed body is asymmetric.
      const [ex, ez] = hallDoors[m.no - 1]
      const offset = (ex - p.x) * p.cos - (ez - p.z) * p.sin
      if (Math.abs(offset) > .25) {
        const mainW = w - 2 * Math.abs(offset)
        facade(p.at(offset), mainW, floors, style, roof)
        facade(p.at(-Math.sign(offset) * (w / 2 - Math.abs(offset))), 2 * Math.abs(offset), floors, 'return', roof)
        continue
      }
    }
    facade(p, w, floors, style, roof)
  }
  const h = height(floors, storey(m.no, roof))
  if (roof) {
    m.roof(loop, h, 0x48372f)
    if (m.no === 2) {
      const annex = new Plane(m, -70.7, -181, -1, 0)
      annex.horizontal(0, h + .043, 0, 9.95, 8.62, white, Cell.terrace)
      annex.slab(0, h + .07, 4.51, 10.55, .19, .33, granite, Cell.smooth, true)
      for (const sign of [-1, 1]) annex.slab(5.11 * sign, h + .07, 0, .33, .19, 8.94, granite, Cell.smooth, true)
    }
  }
  else terrace(m, loop, h, floors === 5 && (m.no === 3 || m.no === 4))
}

// Wing breaks follow the original first-hall elevation and the return walls
// of each plan. Plant rooms and dormer heights are approximated independently.
function build(m: HallMesh) {
  switch (m.no) {
    case 1: {
      // Move the change of roof height 0.94 m along the same front line,
      // clear of room 4D. Keep the portal and the footprint corners fixed.
      const join = 38.95 - .94 * .1 / 47.4
      wing(m, [[39.05, -205.1], [62.49, -205.1], [62.41, -156.76, 'party'], [join, -156.76, 'front']], 4, true)
      wing(m, [[39.1, -223.1, 'door'], [75.3, -222.9], [75.2, -208.8], [62.5, -208.9, 'return'], [62.49, -205.1, 'party'], [39.05, -205.1, 'side']])
      wing(m, [[join, -156.76, 'inside'], [62.41, -156.76, 'return'], [62.4, -153.5], [73.8, -153.4], [73.8, -139.8, 'door'], [38.9, -140, 'side']])
      palaceRoof(m, 50.72, -180.93, 48.34, 23.6, height(4, storey(1, true)) + .35)
      break
    }
    case 2:
      wing(m, [[-66.2, -207.6], [-45.1, -207.6, 'front'], [-45.1, -156.8], [-66.2, -156.8], [-66.2, -175.9], [-75.1, -175.9, 'door'], [-75.1, -186.2], [-66.2, -186.1]], 4, true)
      wing(m, [[-75.7, -224.3, 'door'], [-39.1, -224.2, 'side'], [-39.1, -209.9, 'return'], [-45.1, -209.9, 'return'], [-45.1, -207.6, 'party'], [-66.2, -207.6], [-75.7, -207.6]])
      wing(m, [[-66.2, -156.8, 'party'], [-45.1, -156.8, 'return'], [-40.6, -156.8, 'side'], [-40.6, -138.5, 'door'], [-77.1, -138.6], [-77.1, -153.5], [-66.2, -153.5, 'return']])
      palaceRoof(m, -55.65, -182.2, 50.8, 21.1, height(4, storey(2, true)) + .35)
      break
    case 3:
      wing(m, [[56.7, -348.2], [77.4, -347.8, 'raised'], [77.4, -329, 'raised'], [56.42, -329, 'tower']], 5)
      towerRoof(m, 66.98, -338.6, height(5))
      wing(m, [[56.42, -329, 'inside'], [77.4, -329, 'inside'], [77.4, -325.4], [76.9, -278.97, 'inside'], [56, -279.4, 'wing']])
      wing(m, [[53.4, -279.5, 'return'], [56, -279.4, 'inside'], [76.9, -278.97, 'return'], [82.4, -278.8], [82.2, -258.6], [53.2, -259, 'secondary']])
      wing(m, [[77.4, -347.8], [99.9, -347.42, 'party'], [99.9, -325.1], [77.4, -325.4, 'inside']])
      wing(m, [[99.9, -347.42], [118.5, -347.1], [117.6, -254.9], [99.2, -255.2, 'door'], [99.9, -325.1, 'party']])
      break
    case 4:
      wing(m, [[-61.9, -329.2, 'tower'], [-61.5, -346.4, 'standard'], [-76.7, -346.8, 'return'], [-76.8, -348.9, 'return'], [-80.83, -348.95, 'raised'], [-80.9, -328, 'party'], [-79.2, -328.11, 'raised']], 5)
      towerRoof(m, -71.06, -337.88, height(5))
      airConditioner(new Plane(m, -71.06 + 7.15, -337.88, 1, 0), 3.24, height(5) + .63)
      wing(m, [[-80.83, -348.95], [-100.9, -349.2, 'door'], [-101.1, -328.3], [-80.9, -328, 'inside']])
      wing(m, [[-56.7, -261.3, 'wing'], [-56.7, -329.2, 'return'], [-61.9, -329.2, 'inside'], [-79.2, -328.11], [-78.9, -280, 'return'], [-83.4, -280], [-84.1, -260.4, 'door']])
      break
    case 5:
      wing(m, [[54.2, -465.7, 'late'], [55.04, -432.3, 'party'], [70.89, -432.3], [70.2, -465.5]], 5)
      wing(m, [[55.04, -432.3, 'wing'], [55.9, -400.7, 'door'], [95.8, -402.1], [95.7, -419.6], [71.2, -419.4], [70.89, -432.3, 'party']])
      break
    case 6:
      wing(m, [[-49.8, -433.4, 'late'], [-48.5, -466.5], [-72.5, -466.8], [-73.43, -433.23, 'party']], 5)
      wing(m, [[-98.1, -403, 'door'], [-53.6, -402, 'wing'], [-53.9, -433.38, 'party'], [-73.43, -433.23], [-73.8, -420.5], [-98.3, -419.4]])
      break
  }
}

const centers: XZ[] = [[55, -181], [-58, -182], [79, -301], [-75, -301], [70, -433], [-70, -433]]
export function createHall(no: number, facing:Surfaces['facing']): T.Group {
  if (!Number.isInteger(no) || no < 1 || no > 6) throw new RangeError('教学楼编号范围为 1 到 6')
  const [x, z] = centers[no - 1]
  const root = new T.Group()
  root.name = '第' + numerals[no - 1] + '教学大楼'
  const lod = new T.LOD()
  lod.position.set(x, 0, z)
  const material = hallSurface()
  for (const detail of [2, 1, 0] as Quality[]) {
    const m = new HallMesh(no, detail)
    build(m)
    const mesh = new T.Mesh(m.finish(x, z), m.mid ? [material, facing.clay, facing.stone] : material)
    mesh.name = root.name + ' · ' + ['远景', '中景', '近景'][detail]
    mesh.castShadow = detail > 0
    mesh.receiveShadow = true
    lod.addLevel(mesh, [202, 106, 0][detail], .08)
    mesh.visible = detail === 2
  }
  root.add(lod)
  return root
}
