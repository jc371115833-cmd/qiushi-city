/**
 * Material studies for Yuquan's old teaching buildings.
 * All surface detail here is drawn from primitives, no photographs are shipped.
 * One shared colour sheet and a matching emissive sheet keep each hall in one batch.
 */
import * as T from 'three'

export const Cell = {
  smooth: 0, stone: 1, brick: 2, paleBrick: 3, barrel: 4, petal: 5, grate: 6, panel: 7,
  glass: 8, // 8…23 are independent window arrangements
  timber: 24, glassDoor: 25, fan: 26, farPair4: 27, portalGrate: 28, frieze: 29, tiles: 30, baluster: 31,
  tablet: 32, // 32…37 are engraved name tablets
  farSingle4: 38, plaque: 39, cornice: 40, eave: 41, gable: 42, cloud: 43, louver: 44,
  farSingle5: 45, stoneBase: 46, bars: 47, ivy: 48, terrace: 56, flashing: 57,
  drain: 58, brackets: 59, farStone4: 60, streaks: 61, farStone5: 62, dim: 63,
} as const
const side = 8, pitch = 256, pad = 5, span = pitch - 2 * pad
export const tileSize = span / (side * pitch)
export const uvLeft = (slot: number) => ((slot % side) * pitch + pad) / (side * pitch)
export const uvBottom = (slot: number) => 1 - (Math.floor(slot / side) * pitch + pad + span) / (side * pitch)
export const numerals = '一二三四五六'
function random(seed: number) {
  let x = seed | 0
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) | 0
    return (x >>> 0) / 4294967296
  }
}

type Ctx = CanvasRenderingContext2D
const makeSheet = (shrink = 1) => {
  const c = document.createElement('canvas')
  c.width = pitch * side / shrink
  c.height = pitch * side / shrink
  return c
}

function paintSheets() {
  const day = makeSheet(), night = makeSheet(2)
  const c = day.getContext('2d')!, n = night.getContext('2d')!
  const rng = random(563983)
  const select = (ctx: Ctx, slot: number) => {
    const scale = ctx === n ? .5 : 1
    ctx.setTransform(scale, 0, 0, scale, (slot % side) * pitch * scale, Math.floor(slot / side) * pitch * scale)
  }
  function tile(slot: number, bg?: string) {
    for (const ctx of [c, n]) {
      ctx.save(); select(ctx, slot)
      ctx.beginPath(); ctx.rect(0, 0, pitch, pitch); ctx.clip()
    }
    if (bg) { c.fillStyle = bg; c.fillRect(0, 0, pitch, pitch) }
    n.fillStyle = '#000'; n.fillRect(0, 0, pitch, pitch)
  }
  function end() { c.restore(); n.restore() }
  function rect(col: string | CanvasGradient, x: number, y: number, w: number, h: number, ctx = c) {
    ctx.fillStyle = col; ctx.fillRect(x, y, w, h)
  }
  function frame(col: string, x: number, y: number, w: number, h: number, thickness: number) {
    c.strokeStyle = col; c.lineWidth = thickness; c.strokeRect(x, y, w, h)
  }
  function grad(stops: string[], horizontal = false, from = 0, to = pitch) {
    const g = horizontal ? c.createLinearGradient(from, 0, to, 0) : c.createLinearGradient(0, from, 0, to)
    stops.forEach((color, i) => g.addColorStop(i / (stops.length - 1), color))
    return g
  }
  function grit(count: number, strength: number, scale = 1.5) {
    for (let i = 0; i < count; i++) {
      c.globalAlpha = strength * rng()
      rect(rng() < .4 ? '#fffde4' : '#382314', rng() * pitch, rng() * pitch, scale * (.4 + rng()), scale * (.4 + rng()))
    }
    c.globalAlpha = 1
  }
  function trim(x: number, y: number, w: number, h: number, t: number) {
    frame('#a99c8a', x, y, w, h, t)
    frame('#eee5d5', x + t, y + t, w - 2 * t, h - 2 * t, t)
  }
  function ring(x: number, y: number, r: number, color: string, lw: number) {
    c.lineWidth = lw; c.strokeStyle = color; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke()
  }
  function diamond(x: number, y: number, size: number, color: string, weight: number) {
    c.save(); c.translate(x, y); c.rotate(Math.PI * .25)
    frame(color, -size / 2, -size / 2, size, size, weight)
    c.restore()
  }
  function lattice(x: number, y: number, w: number, h: number, col: string, thickness: number) {
    frame(col, x, y, w, h, thickness)
    for (const u of [x, x + w]) for (const v of [y, y + h]) {
      frame(col, u - w * .105, v - h * .105, w * .21, h * .21, thickness * .7)
    }
  }
  tile(Cell.smooth, '#ffffff')
  grit(1300, .045)
  end()
  for (const [slot, rows] of [[Cell.stone, 5], [Cell.stoneBase, 7]]) {
    tile(slot, '#f8f7f1')
    const h = span / rows
    for (let row = -1; row <= rows; row++) {
      const y = pad + row * h
      rect(grad(['#ebebe6', '#f8f7f4', '#f3f3f0'], false, y, y + h), 0, y, pitch, h)
      rect('#bbb7af', 0, y, pitch, 1.2); rect('#ffffff', 0, y + 1.2, pitch, 1)
      if (slot === Cell.stoneBase) {
        for (let i = 0; i < 3; i++) {
          const x = (row % 2 === 0 ? 0 : .5) * span / 2 + pad + i * span / 2
          rect('#c4c2bc', x, y, 1.35, h)
        }
      }
    }
    grit(4900, .095); end()
  }
  for (const slot of [Cell.brick, Cell.paleBrick]) {
    tile(slot, '#d8bfaa')
    // The long side of a brick plus its mortar bed is approximately a quarter metre.
    for (let row = -2; row < 42; row++) for (let b = -1; b < 11; b++) {
      const x = pad + (b + (row % 2 === 0 ? 0 : .5)) * span / 10
      const y = pad + row * span / 40
      const v = Math.round(29 * rng()) - 14
      const red = slot === Cell.brick ? 169 : 183
      rect('rgb(' + (red + v) + ',' + (red - 65 + v) + ',' + (red - 82 + v) + ')', x, y, span / 10 - .92, span / 40 - .92)
      rect('rgba(69,27,12,.28)', x, y, span / 10 - .9, .7)
      rect('rgba(252,185,139,.22)', x, y + span / 40 - 1.85, span / 10 - 1.2, .7)
    }
    grit(5900, .18, 1.3)
    end()
  }
  tile(Cell.barrel, '#464c50')
  for (let i = -1; i < 13; i++) {
    const x = pad + i * span / 12, step = span / 12
    rect(grad(['#282730', '#444348', '#65635e', '#515055', '#34353b', '#292932', '#58585d', '#47474b'], true, x, x + step), x, 0, step + .6, pitch)
    for (let j = 0; j < 9; j++) {
      rect('#2a2b2d', x, pad + j * span / 8, step, 1.5)
      rect('#676568', x, pad + j * span / 8 + 1.6, step, 1)
    }
  }
  grit(2200, .18)
  end()
  tile(Cell.petal, '#d2c7b7')
  c.translate(128, 128)
  for (let o = 0; o < 12; o++) {
    c.rotate(Math.PI / 6); c.beginPath(); c.moveTo(0, -102); c.bezierCurveTo(24, -90, 24, -44, 0, -22)
    c.bezierCurveTo(-24, -44, -24, -90, 0, -102)
    c.fillStyle = '#e6decc'; c.fill(); c.lineWidth = 5; c.strokeStyle = '#a29581'; c.stroke()
  }
  ring(0, 0, 21, '#9d8d75', 7)
  end()
  tile(Cell.grate, '#2f3434')
  for (const [col, shift] of [['#171d20', 3], ['#b9bdad', 0]] as const) {
    for (let y = 0; y < 3; y++) for (let x = 0; x < 2; x++) {
      const px = 75 + 106 * x, py = 53 + 75 * y + shift
      diamond(px, py, 55, col, 12)
      rect(col, px + 34, py - 5.8, 38, 12)
      rect(col, px - 72, py - 5.8, 38, 12)
    }
  }
  frame('#abab9d', 15, 15, 226, 226, 12)
  frame('#514e4a', 7, 7, 242, 242, 5)
  end()
  tile(Cell.portalGrate, '#2b302f')
  for (const [offset, tone] of [[4, '#151916'], [0, '#b7b7a8']] as const) {
    c.strokeStyle = tone; c.lineWidth = 11; c.lineJoin = 'bevel'
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const x = 128 + i * 99, y = 128 + j * 78 + offset
      c.beginPath()
      for (let n = 0; n < 8; n++) {
        const a = (n + .5) * Math.PI / 4
        c.lineTo(x + Math.cos(a) * 37, y + Math.sin(a) * 29)
      }
      c.closePath(); c.stroke()
      rect(tone, x - 6, y + 23, 12, 30)
      rect(tone, x + 31, y - 5, 37, 10)
      diamond(x + 50, y + 39, 25, tone, 10)
    }
  }
  frame('#a4a296', 10, 10, 236, 236, 14); end()
  tile(Cell.panel, '#d5cbba'); trim(18, 26, 220, 204, 4); grit(1200, .09); end()

  // Glass reflects a soft sky above a dark band of trees. Different rooms have
  // different blinds, light temperature and transoms, even when viewed obliquely.
  for (let i = 0; i < 16; i++) {
    tile(Cell.glass + i, '#253238')
    const a = i % 4
    const warm = (i % 5) === 1
    const glow = [0, 1, 3, 5, 8, 10, 12, 14].includes(i)
    const tones = [
      ['#4e5e6c', '#83949c', '#697c80', '#445250'],
      ['#495765', '#637381', '#586672', '#36423e'],
      ['#647786', '#a2b3b5', '#748781', '#4b5e60'],
      ['#444f5d', '#5c6d75', '#495961', '#384843'],
    ]
    rect(grad(tones[a]), 10, 10, 236, 236)
    if (glow) {
      const lamp = n.createLinearGradient(0, 12, 0, 246)
      lamp.addColorStop(0, warm ? '#fff3cb' : '#fffbec')
      lamp.addColorStop(.41, warm ? '#f5cd93' : '#dcd7ca')
      lamp.addColorStop(1, warm ? '#785e38' : '#7a8480')
      rect(lamp, 10, 10, 236, 236, n)
      for (let k = 0; k < 4; k++) {
        rect('#695f51', 14 + 53 * k, 200 + 29 * rng(), 29 + 18 * rng(), 15, n)
      }
    }
    if (i % 4 === 0 || i % 4 === 1) {
      const width = 34 + rng() * 108
      for (let k = 0; k < width; k += 10) {
        rect(grad(['#afa89a', '#d5cec1', '#b5b2aa', '#929893'], true, 11 + k, 21 + k), 11 + k, 60, 10, 184)
        if (glow) rect('#ae9f90', 11 + k, 60, 10, 184, n)
      }
    }
    if (i === 6 || i === 10) for (let k = 0; k < 13; k++) {
      rect('#aaa497', 11, 62 + k * 8, 232, 6)
        if (glow) rect('#625c54', 11, 62 + k * 8, 232, 7, n)
    }
    // Soft reflected leaf silhouettes along the bottom edge.
    c.fillStyle = 'rgba(28,46,41,.08)'
    for (let k = 0; k < 45; k++) {
      c.beginPath(); c.arc(15 + rng() * 220, 183 + rng() * 63, 5 + 20 * rng(), 0, Math.PI * 2); c.fill()
    }
    rect(grad(['rgba(13,19,24,.48)', 'rgba(18,23,23,0)'], false, 8, 43), 8, 8, 240, 38)
    frame('#283034', 9, 9, 238, 238, 8)
    frame('#849096', 12, 12, 232, 232, 2)
    const bar = (x: number, y: number, w: number, h: number) => {
      rect('#2b3738', x, y, w, h); rect('#0d0d0d', x, y, w, h, n)
      if (w > h) rect('#818786', x, y + h - 1.5, w, 1.5)
      else rect('#838887', x + w - 1.5, y, 1.5, h)
    }
    bar(9, 54, 238, 7)
    if (i < 8) bar(125, 57, 6, 188)
    else { bar(86, 57, 5, 188); bar(165, 57, 5, 188); bar(125, 13, 5, 41) }
    if (glow && a > 0) rect('#fff4ca', 120, 33, 82, 4, n)
    end()
  }
  for (const slot of [Cell.timber, Cell.glassDoor]) {
    tile(slot, '#2b1d19')
    for (const x of [14, 134]) {
      rect('#51382c', x, 12, 108, 234)
      rect('#24292b', x + 11, 19, 86, 40)
      rect('#242d2d', x + 11, 72, 86, 105)
      rect('#57392d', x + 11, 189, 86, 42)
      rect('#dabe8f', x + 11, 19, 86, 40, n)
      rect(slot === Cell.glassDoor ? '#dabe8f' : '#504338', x + 11, 72, 86, 105, n)
      lattice(x + 24, 25, 60, 28, '#855f44', 4)
      lattice(x + 24, 87, 60, 72, '#8e6d4e', 4)
      frame('#291c19', x + 8, 186, 92, 48, 3)
      frame('#815b3d', x + 10, 188, 88, 44, 2)
    }
    for (const x of [111, 140]) {
      rect('#332617', x, 143, 7, 29); rect('#c8a869', x + 1, 144, 4, 27)
    }
    grit(2100, .08); end()
  }
  tile(Cell.fan, '#e8e3d6')
  frame('#aaa599', 10, 10, 236, 236, 3)
  c.fillStyle = '#656767'; c.beginPath(); c.arc(98, 129, 85, 0, Math.PI * 2); c.fill()
  for (let r = 10; r < 86; r += 6) ring(98, 129, r, '#b6bab6', 2)
  for (let i = 0; i < 12; i++) {
    c.save(); c.translate(98, 129); c.rotate(i * Math.PI / 6)
    rect('#aaaeb0', -1.5, 0, 3, 83); c.restore()
  }
  rect('#82939c', 192, 38, 44, 13)
  for (let y = 164; y < 210; y += 6) rect('#a29e90', 194, y, 37, 3)
  grit(1900, .14); end()
  tile(Cell.frieze, '#c7b8a4')
  for (const i of [0, 1]) {
    c.lineWidth = 6; c.strokeStyle = i ? '#f1e3cb' : '#766c60'
    c.beginPath(); c.moveTo(4, 144 + i * 7)
    for (let x = 5; x < 250; x += 82) {
      c.bezierCurveTo(x + 24, 30, x + 38, 199, x + 19, 151)
      c.bezierCurveTo(x + 4, 78, x + 62, 36, x + 64, 115)
      c.bezierCurveTo(x + 64, 172, x + 32, 144, x + 56, 94)
      c.lineTo(x + 82, 144 + i * 7)
    }
    c.stroke(); c.translate(0, 6)
  }
  end()
  tile(Cell.tiles, '#323035')
  for (let i = 0; i < 5; i++) {
    const x = pad + span * (.5 + i) / 5
    c.save(); c.translate(x, 110); c.scale(.19, .82)
    ring(0, 0, 108, '#8e877f', 13); ring(0, 0, 81, '#6f6b63', 8)
    for (let j = -1; j <= 1; j++) rect('#aaa098', -55, -5 + 35 * j, 110, 10)
    rect('#aaa098', -5, -60, 10, 120); c.restore()
  }
  end()
  tile(Cell.baluster, '#554e47')
  for (let j = 0; j < 4; j++) {
    rect('#bdb5a5', 14 + j * 61, 10, 9, 235)
    rect('#c2b298', 24 + j * 61, 65, 46, 28)
    rect('#c2b298', 24 + j * 61, 165, 46, 28)
  }
  end()
  function words(slot: number, str: string, bg: string, col: string, engraving = false) {
    tile(slot, bg)
    frame(engraving ? '#a19168' : '#92805a', 10, 22, 236, 212, 2)
    c.translate(128, 128); c.scale(1, 4.3)
    c.fillStyle = col; c.font = 'bold 31px KaiTi, STKaiti, SimSun, serif'
    c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillText(str, 0, 1, 222)
    end()
  }
  for (let k = 0; k < 6; k++) words(Cell.tablet + k, '第' + numerals[k] + '教学大楼', '#2a2a2b', '#efdcaf')
  words(Cell.plaque, '浙江大学', '#c1a56e', '#392e20', true)
  tile(Cell.cornice, '#cfc1a9')
  trim(8, 10, 240, 236, 5)
  for (const f of [16, 48, 173, 205]) trim(f, 35, 29, 186, 4)
  trim(84, 40, 84, 176, 4); end()
  tile(Cell.eave, '#432621')
  for (let i = 0; i < 10; i++) {
    const x = pad + i * span / 10
    rect(grad(['#4e2d22', '#a05438', '#793c2b'], false), x + 4, 13, 14, 235)
  }
  end()
  tile(Cell.gable, '#315045')
  for (let x = 3; x < 255; x += 6) rect('#213935', x, 0, 2, 256)
  c.fillStyle = '#ae883c'
  c.beginPath(); c.moveTo(76, 229); c.lineTo(128, 108); c.lineTo(180, 229); c.closePath(); c.fill()
  c.save(); c.clip()
  for (let i = 0; i < 32; i++) {
    ring(128 + (rng() - .5) * 98, 126 + rng() * 110, 7 + rng() * 12, '#785d2f', 1.8)
  }
  ring(128, 191, 26, '#efcf76', 3); ring(128, 191, 22, '#5a5025', 3)
  for (let i = 0; i < 8; i++) {
    c.save(); c.translate(128, 191); c.rotate(i * Math.PI / 4)
    c.fillStyle = '#f7de8e'; c.beginPath(); c.ellipse(0, -10, 3.2, 9.2, 0, 0, Math.PI * 2); c.fill(); c.restore()
  }
  c.restore()
  end()
  tile(Cell.cloud, '#c9bcaa')
  c.strokeStyle = '#85786b'; c.lineWidth = 6
  c.beginPath(); c.moveTo(5, 120); c.lineTo(46, 122); c.lineTo(87, 186); c.lineTo(170, 186)
  c.lineTo(211, 120); c.lineTo(251, 120); c.stroke()
  ring(105, 143, 19, '#867968', 7); ring(151, 143, 19, '#867968', 7); end()
  tile(Cell.louver, '#52575a')
  for (let k = 0; k < 20; k++) rect('#818583', 8, 6 + 12 * k, 240, 5)
  end()
  tile(Cell.bars)
  for (let x = 4; x < 255; x += 19) rect('#4b5252', x, 3, 3, 250)
  for (let y = 32; y < 250; y += 94) rect('#545c59', 0, y, 255, 4)
  end()
  for (let k = 0; k < 8; k++) {
    // The ivy is grown from a branching centreline. Each patch joins the next
    // along a brick pier rather than repeating the same silhouette up the wall.
    tile(Cell.ivy + k)
    const shade = ['#253b20', '#2d4b2a', '#37512b', '#44602c', '#506831', '#658238', '#709040']
    const leaf = (x: number, y: number, s: number) => {
      c.save(); c.translate(x, y); c.rotate((rng() - .5) * 3.15); c.scale(s, s)
      c.fillStyle = shade[Math.floor(rng() * shade.length)]
      c.beginPath(); c.moveTo(0, 8); c.lineTo(-2.5, 3); c.lineTo(-6, 3)
      c.lineTo(-4.2, -.8); c.lineTo(-6.5, -4); c.lineTo(-1, -3.9)
      c.lineTo(0, -5.3); c.lineTo(2, -4.1); c.lineTo(6, -5); c.lineTo(4.3, -.2)
      c.lineTo(6.2, 3.5); c.lineTo(2.4, 3.1); c.closePath(); c.fill()
      c.fillStyle = 'rgba(37,56,16,.35)'; c.fillRect(-.4, -4, .8, 9); c.restore()
    }
    for (let j = 0; j < 16; j++) {
      let x = 120 + rng() * 16, y = 250 - rng() * 35
      const spread = (rng() - .5) * (k < 4 ? 2.6 : 4.6)
      const count = 22 + rng() * 53
      for (let i = 0; i < count; i++) {
        const nx = x + spread + (rng() - .5) * 10, ny = y - rng() * 6.5
        if (nx < 18 || nx > 238 || ny < 18) break
        c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.strokeStyle = '#605134'; c.lineWidth = 1.4; c.stroke()
        for (let l = 0; l < 3; l++) leaf(nx + (rng() - .5) * 17, ny + (rng() - .5) * 11, .48 + rng() * .54)
        x = nx; y = ny
      }
    }
    end()
  }
  tile(Cell.terrace, '#96908a')
  for (let k = 0; k < 5; k++) {
    const x = pad + span * k / 5
    rect(k % 2 === 0 ? '#918d86' : '#9d9890', x, 0, span / 5, pitch)
    rect('#77746e', x, 0, 1.3, pitch); rect('#aea79d', x + 1.5, 0, .9, pitch)
    const y = pad + ((k % 3) * 69)
    rect('#807d74', x, y, span / 5, 1.2)
  }
  grit(7500, .15, 2.2); end()
  tile(Cell.flashing, '#a09b96')
  for (let i = 0; i < 19; i++) {
    const x = pad + span * i / 19
    rect('#625f5c', x, 0, 2, pitch); rect('#b7b4ae', x + 2, 0, 2, pitch)
  }
  end()
  tile(Cell.drain, '#878b82')
  for (let r = 10; r < 112; r += 7) ring(128, 128, r, '#495451', 3.5)
  for (let i = 0; i < 4; i++) {
    c.save(); c.translate(128, 128); c.rotate(i * Math.PI * .25)
    rect('#adb4b3', -3, -109, 6, 218); c.restore()
  }
  end()
  tile(Cell.brackets, '#bbad96')
  for (let i = 0; i < 4; i++) {
    const d = 38 + i * 60
    c.save(); c.translate(d, 128); c.scale(.4, 1)
    diamond(0, 0, 74, '#746c59', 9)
    diamond(4, -7, 74, '#ddcebc', 8)
    ring(0, 0, 17, '#94826d', 6)
    c.restore()
  }
  end()
  tile(Cell.streaks, '#f7f3ed')
  for (let i = 0; i < 91; i++) {
    const x = rng() * pitch, w = 2 + rng() * 14
    const strength = rng() * .069
    rect(grad(['rgba(85, 61, 28, ' + strength + ')', 'rgba(89,82,66,0)'], false, 0, 72 + rng() * 190), x, 0, w, pitch)
  }
  grit(1100, .06); end()
  tile(Cell.dim, '#ddd2bd')
  rect('#f8dcab', 9, 9, 238, 238, n)
  end()
  // Distant bays are baked from the same atlas. This removes stacked wall,
  // panel and glazing planes at depths where a 24-bit z-buffer cannot resolve
  // their physical separation, with just two triangles for an entire column.
  for (const slot of [Cell.farPair4, Cell.farSingle4, Cell.farSingle5, Cell.farStone4, Cell.farStone5]) {
    const paired = slot === Cell.farPair4
    const stone = slot === Cell.farStone4 || slot === Cell.farStone5
    const floors = slot === Cell.farPair4 || slot === Cell.farSingle4 || slot === Cell.farStone4 ? 4 : 5
    const lineHeight = span / floors
    tile(slot, stone ? '#cec6b6' : paired ? '#af705b' : '#b97d66')
    rect('#cec5b8', 0, pad + span - lineHeight, pitch, lineHeight + pad)
    rect('#cec7bb', paired ? 38 : 48, 10, paired ? 180 : 160, span - lineHeight)
    rect('#948f85', 0, 0, pitch, 11)
    rect('#aba495', 0, pad + span - 13, pitch, 21)
    for (let i = 0; i < floors; i++) {
      const top = pad + (floors - i - .78) * lineHeight
      for (let j = 0; j < (paired ? 2 : 1); j++) {
        const glass = Cell.glass + ((i * 13 + j * 9 + slot) % 8) + (paired ? 0 : 8)
        const sx = (glass % side) * pitch + pad
        const sy = Math.floor(glass / side) * pitch + pad
        const x = paired ? 42 + 89 * j : 51
        const w = paired ? 83 : 154
        c.drawImage(day, sx, sy, span, span, x, top, w, lineHeight * .55)
        n.drawImage(night, sx * .5, sy * .5, span * .5, span * .5, x, top, w, lineHeight * .55)
      }
    }
    end()
  }
  return [day, night].map((canvas) => {
    const tex = new T.CanvasTexture(canvas)
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 4
    return tex
  })
}

let surface: T.MeshLambertMaterial | undefined
let darkness = 0
export function hallSurface() {
  if (!surface) {
    const [map, emissiveMap] = typeof document === 'undefined' ? [null, null] : paintSheets()
    surface = new T.MeshLambertMaterial({
      name: '玉泉老教学楼 · 砖石、彩绘与透窗',
      side: T.DoubleSide, vertexColors: true, map, emissiveMap,
      emissive: 0xffedcf, emissiveIntensity: emissiveMap ? darkness * .89 : 0, alphaTest: .43
    })
    surface.shadowSide = T.DoubleSide
  }
  return surface
}
export function setHallNight(night: number) {
  darkness = T.MathUtils.clamp(night, 0, 1)
  if (surface?.emissiveMap) surface.emissiveIntensity = darkness * .89
}
