import * as T from 'three'
import { canvasMap, random } from '../../../engine/scene/kit.js'
import { drawBook } from '../../../engine/scene/furniture.js'
import { graphics } from '../../../platform/graphics.ts'
import { boardName, bookmarkName, shelfZ } from './bookHunt.js'

const both = [-1, 1]
const maple = 0xeac597, steel = 0xd5dbd9, ink = 0x29434f

// One map for the entire room. Sixteen groups of spines, then eight aisle cards.
// Several volumes share a solid so a shelf needs only eight boxes of books.
function catalog() {
  const randomBook = random(1015)
  const palette = ['#397676','#d2dad7','#587a94','#ab6957','#dbbd91','#38516b','#e7e1ce','#6e969a']
  const size = graphics() === 'high' ? 768 : 512
  const map = canvasMap(size, size, g => {
    g.scale(size / 768, size / 768)
    g.fillStyle = '#333a40'
    g.fillRect(0, 0, 768, 768)
    for (let i = 0; i < 16; i++) {
      const y = Math.floor(i / 4) * 152, count = 4 + i % 3
      const width = 192 / count
      for (let j = 0; j < count; j++) {
        const x = i % 4 * 192 + j * width
        const spine = g.createLinearGradient(x, 0, x + width, 0)
        const color = palette[Math.floor(randomBook() * palette.length)]
        spine.addColorStop(0, '#263341')
        spine.addColorStop(.13, color)
        spine.addColorStop(.86, color)
        spine.addColorStop(1, '#273740')
        g.fillStyle = spine
        g.fillRect(x, y, width - 1, 152)
        g.fillStyle = '#ffffef95'
        g.fillRect(x + 3, y + 7, width - 6, 2)
        for (let k = 0; k < 3 + j; k++) {
          g.fillRect(x + width * .405, y + 19 + k * 9, width * .19, 6)
        }
        g.fillStyle = '#fffdec'
        g.fillRect(x + 2, y + 104, width - 4, 29)
        g.fillStyle = '#273d4b'
        g.font = 'bold 10px monospace'
        g.textAlign = 'center'
        g.fillText('R' + (10 + i * 4 + j), x + width / 2, y + 116)
        g.fillText(String(102 + j * 63), x + width / 2, y + 127)
      }
    }
    g.fillStyle = '#e9ddc4'
    g.fillRect(0, 605, 768, 3)
    for (let i = 0; i < 8; i++) {
      const x = 96 * i
      g.fillStyle = i % 2 ? '#165763' : '#38556d'
      g.fillRect(x, 608, 96, 160)
      g.fillStyle = '#f6e8be'
      g.font = 'bold 22px sans-serif'
      g.fillText('书架', x + 48, 644)
      g.font = 'bold 42px Arial'
      g.fillText('0' + (i + 1), x + 48, 700)
      g.fillRect(x + 14, 711, 68, 2)
      g.font = 'bold 16px Arial'
      g.fillText('STACKS', x + 48, 738)
    }
  })
  return new T.MeshLambertMaterial({ map })
}

function tile(geometry, x, y, w, h) {
  const uv = geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) {
    // Endpapers on top/bottom and at the edges of each group of volumes.
    if (geometry.attributes.normal.getZ(i) === 0) uv.setXY(i, .5, 1 - 606 / 768)
    else uv.setXY(i, (x + 2 + uv.getX(i) * (w - 4)) / 768, 1 - (y + h - 2 - uv.getY(i) * (h - 4)) / 768)
  }
  return geometry
}

function bookcase({ box, grouped, obstacle }, map, side, row) {
  const x = side * 2.17, z = shelfZ(row), index = 2 * row + Number(side > 0)
  obstacle(x, z, 2.35, .53, 0, .17 + 4 * .405)
  box(x, .062, z, 2.31, .124, .48, ink)
  box(x, .9, z, 2.26, 1.6, .025, 0x5d5044)
  box(x, .92, z, .04, 1.71, .53, steel)
  for (const s of both) box(x + s * 1.151, .895, z, .048, 1.79, .53, maple)
  box(x, 1.76, z, 2.35, .06, .53, maple)
  for (let j = 0; j < 4; j++) {
    const y = .115 + j * .405
    box(x, y, z, 2.265, .033, .521, steel)
    for (let i = 0; i < 8; i++) {
      const cell = (i * 5 + j * 3 + index * 7) % 16
      const h = .279 + .019 * (cell % 5)
      const u = x + (i - 3.5) * .271 + Math.sign(i - 3.5) * .023
      const books = new T.BoxGeometry(.269, h, .462 + .009 * (cell % 4))
      grouped(tile(books, cell % 4 * 192, Math.floor(cell / 4) * 152, 192, 152)
        .translate(u, y + .017 + h / 2, z), map, false)
    }
  }
  const card = tile(new T.PlaneGeometry(.33, .55), index * 96, 608, 96, 160)
  grouped(card.rotateY(-side * Math.PI / 2).translate(x - side * 1.18, 1.37, z), map, false)
}

// Include the ribbon in the folded paper mesh so it follows the daily pick.
function bookmark(kit) {
  const folds = new T.BufferGeometry()
  const tip = [.113, .064, .01], crease = [-.045, -.012, .01]
  folds.setAttribute('position', new T.Float32BufferAttribute([
    ...tip, -.118, .018, .02, ...crease,
    ...tip, ...crease, -.071, -.076, .07,
    ...tip, -.071, -.076, .07, -.027, -.03, .026,
    ...tip, -.027, -.03, .026, .018, -.081, .036,
    -.013, 0, .01, .013, 0, .01, .013, .095, -.012,
    -.013, 0, .01, .013, .095, -.012, -.013, .095, -.012,
  ], 3))
  folds.computeVertexNormals()
  const paper = new T.MeshLambertMaterial({ color: 0xffce38, side: T.DoubleSide, emissive: 0x5c3200 })
  kit.mesh(folds, paper, false).name = bookmarkName
}

export function openStacks(kit) {
  const { box, poster, obstacle, cylinder } = kit
  const map = catalog()
  box(0, .002, 0, 7.86, .01, 9.86, 0x647889)
  box(0, 2.75, -4.9, 5.18, 1.64, .052, ink)
  const board = kit.mesh(new T.PlaneGeometry(5.09, 1.55), new T.MeshBasicMaterial({
    map: canvasMap(1024, 312, () => {}), toneMapped: false,
  }), false)
  board.name = boardName
  board.position.set(0, 2.75, -4.866)
  for (const s of both) {
    // Retain the shared reading layout's back-to-front collider order.
    for (let i = 3; i >= 0; i--) bookcase(kit, map, s, i)
    // Keep the two lake prints at the ends of the first aisle.
    box(3.9 * s, 2.37, 1.81, 1.96, 1.28, .052, ink, -s * Math.PI / 2)
    poster(3.867 * s, 2.37, 1.81, 1.87, 1.19, -s * Math.PI / 2, (g, w, h) => {
      g.fillStyle = s < 0 ? '#c6e6df' : '#354862'
      g.fillRect(0, 0, w, h)
      g.fillStyle = s < 0 ? '#e98953' : '#ffe3ad'
      g.beginPath()
      g.arc(w * .795, h * .305, w * .087, 0, Math.PI * 2)
      g.fill()
      for (const [i, tint] of ['#598c90', '#276375', '#183e54'].entries()) {
        g.fillStyle = tint
        g.beginPath()
        g.moveTo(0, h)
        for (let x = 0; x <= w; x++)
          g.lineTo(x, h * (.47 + i * .12 + .08 * Math.sin(.022 * x + 2 * i) + .04 * Math.sin(.058 * x + i)))
        g.lineTo(w, h)
        g.fill()
      }
      g.fillStyle = s < 0 ? '#124550' : '#ffe2ab'
      g.font = 'bold 32px sans-serif'
      g.fillText(s < 0 ? '湖畔晨光' : '双江湖月色', 29, 56)
      g.font = 'bold 14px Arial'
      g.fillText('医学与人文   /   MEDICINE & HUMANITIES', 31, 83, w - 62)
      g.scale(w / 1000, w / 1000)
      drawBook(g, h * 1000 / w)
    })
  }
  bookmark(kit)
  cylinder(-3.24, .205, 3.9, .215, .157, .41, 0xfff9eb, 12)
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4, h = .42 + (i % 4) * .16
    box(-3.24 + .125 * Math.sin(a), .41 + h / 2, 3.9 + .125 * Math.cos(a),
      .103, h, .029, [0x3a694e, 0x558554, 0x7c9a5a][i % 3], a)
  }
  obstacle(-3.24, 3.9, .42, .42, 0, 1.1)
}
