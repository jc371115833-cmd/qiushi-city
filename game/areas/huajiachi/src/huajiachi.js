// WGS84 metric plan from tools/huajiachi.py. Architectural details follow the
// university's photo gallery (sources in meta) with estimated heights and bays.
import * as T from 'three'
import { canvasMap, ellipsoidBatch, local, random, PI, siteFrame as frame } from '../../../engine/scene/kit.js'
import { courtFor } from '../../../gameplay/roaming/court.js'
import { buildIsland, islandBeds, islandDecks, islandStart, islandTrees, recoverIslandAnchor } from './island.js'
import { buildGallery, galleryHeight, galleryLocation, galleryRamp, galleryWalk } from './wisteriaBridge.js'
import { libraryApproach, libraryBeds, libraryDecks, libraryExterior, libraryLocation, libraryStop } from './lakeLibrary.js'
import data from './huajiachi.json' with { type: 'json' }

const court = courtFor(data.sports.find((s) => s.kind === 'basketball'))
const stops = [
  ['西门 · 凯旋路', -427, -165, 1.396, undefined, 0.048, 'west'],
  ['植物园', -375, -198, 0, undefined, -0.02, 'garden'],
  ['紫藤长廊', -333, -179, PI - 0.076, undefined, -0.066, 'wisteria'],
  ['阡陌之舞', -252, -246, -0.41, undefined, -0.121, 'farm'],
  ['中心大楼', -26, -273, -0.013, undefined, 0.044, 'center'],
  ['和平岛', ...islandStart, PI - 0.085, undefined, 0.048, 'island'],
  ['图书馆', 87.2, -259, PI, undefined, 0.19, 'library'],
  ['奋进广场', 197, 2, 0, undefined, 0.018, 'plaza'],
  ['篮球场', ...court.start, undefined, -0.054, 'basketball'],
  ['西大楼', -92, -231, 0.025, undefined, 0.095, 'brick'],
  libraryStop,
]

const clearings = [
  [68, -259, 7], // Keep the old library bookmark clear.
  [77, -250, 13],
  [87.2, -247, 7],
  [65, -177, 11],
  [-410, -168, 16],
  [-392, -171, 10],
  [-379, -174, 9],
  [-366, -178, 10],
  [-357, -181, 9],
  [-375, -208, 9],
  [-375, -219, 6],
  [-375, -231, 7],
  [-375, -242, 7],
  [-26, -277, 20],
  [-26, -303, 34],
  [-26, -324, 25],
  [-26, -344, 16],
  [-15, -211, 10],
  [-17, -204, 6],
  [-34, -198, 9],
  [-44, -192, 8],
  [-55, -182, 7],
  [-90, -243, 14],
  [44, -248, 14],
  [197, -27, 41],
  [-254, -276, 54],
  [-254, -307, 42],
  ...stops.map(stop => [stop[1], stop[2], stop[6] === 'island' ? 5 : 7]),
  ...Array.from({ length: 13 }, (_, i) => [-332.3 + i * 0.76, -174 + i * 10, 7]),
]

const pale = 0xe8e1ce,
  dark = 0x383b39,
  ink = 0x282a2c,
  bronze = 0x66402c,
  sides = [-1, 1]

function westGate(kit) {
  const rot = -1.457
  const { block: box, point, solid: wall } = frame(kit, -410.7, -168.1, rot)
  // The older west entrance at 268 Kaixuan Rd has a flush, gridded granite
  // header, a deep central passage and two smaller side portals.
  function granite(x, y, w, h, d, cols, rows) {
    box(x, y, 0, w, h, d, 0x9f9d97)
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        box(
          x + w * ((i + 0.5) / cols - 0.5),
          y + h * ((j + 0.5) / rows - 0.5),
          0,
          w / cols - 0.022,
          h / rows - 0.022,
          d + 0.055,
          kit.stone,
          (i + j) % 3 ? 0xfbf3e9 : 0xeee9df,
        )
      }
  }
  granite(0, 8.8, 16, 3.6, 4.5, 16, 4)
  box(0, 10.66, 0, 16.32, 0.18, 4.82, 0xaaa397)
  box(0, 10.8, 0, 16.5, 0.12, 4.95, 0xeae3d6)
  for (let i = -5; i <= 5; i++) box(i, 6.96, 0, 0.039, 0.08, 4.4, dark)
  for (let i = -2; i <= 2; i++) box(0, 6.95, i, 10.9, 0.06, 0.027, dark)
  for (const side of sides) {
    const u = side * 6.75
    granite(u, 3.5, 2.5, 7, 4.5, 3, 8)
    wall(u, 0, 2.5, 4.5, 10.8)
    granite(side * 10.1, 5.85, 4.2, 1.7, 3.2, 4, 2)
    granite(side * 11.6, 2.5, 1.2, 5, 3.2, 1, 5)
    wall(side * 11.6, 0, 1.2, 3.2, 7)
    for (let j = 0; j < 6; j++) box(side * (8.3 + j * 0.65), 6.1, 1.7, 0.14, 0.45, 0.26, 0xb2aeaa)
    // Sliding gates stowed along the jambs
    for (let j = 0; j < 21; j++) box(side * 5.39, 2.04, -2 + j * 0.2, 0.068, 3.97, 0.04, ink)
    for (const y of [0.32, 0.55, 3.21, 3.58]) box(side * 5.39, y, 0, 0.095, 0.073, 4.05, ink)
    box(side * 13.9, 0.51, 0, 3.6, 1.02, 1.1, kit.stone)
    for (let j = 0; j < 18; j++) box(side * (12.3 + j * 0.2), 1.79, 0, 0.045, 1.7, 0.05, dark)
  }
  for (const [text, u, y, w, h, bg, fg] of [
    ['浙江大学', 0, 8.79, 9.5, 2.32, null, '#2d2b30'],
    ['凯旋路 268', 6.66, 4, 1.29, 0.52, '#173e70', '#faf5e7'],
    ['华家池校区', -6.64, 4, 1.57, 0.73, '#c5a364', '#372816'],
  ]) {
    const [x, z] = point(u, 2.318)
    if (!bg) {
      const texture = canvasMap(1536, 384, (g) => {
        g.font = 'bold 337px KaiTi,STKaiti,SimSun,serif'
        g.textAlign = 'center'
        g.textBaseline = 'middle'
        g.shadowOffsetY = 11
        g.shadowBlur = 8
        g.shadowColor = '#41353294'
        g.fillStyle = fg
        ;[...text].forEach((ch, i) => g.fillText(ch, 192 + 384 * i, 190))
      })
      const plaque = kit.mesh(
        new T.PlaneGeometry(w, h),
        new T.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }),
        false,
      )
      plaque.position.set(x, y, z)
      plaque.rotation.y = rot
    } else
      kit.poster(x, y, z, w, h, rot, (g, W, H) => {
        g.fillStyle = bg
        g.fillRect(0, 0, W, H)
        g.fillStyle = fg
        g.textAlign = 'center'
        g.textBaseline = 'middle'
        g.font = 'bold ' + Math.floor((W / text.length) * 0.84) + 'px SimSun, serif'
        g.fillText(text, W / 2, H / 2)
      })
  }
  // Security booth and blue awning inside the gate, off the traffic lane.
  box(-7.2, 1.37, -6, 3.2, 2.74, 3.7, 0xf3eee1)
  box(-7.2, 1.87, -6, 3.3, 1.32, 3.8, kit.glass)
  box(-7.2, 2.79, -6, 3.6, 0.26, 4, 0x325577)
  wall(-7.2, -6, 3.3, 3.8, 3)
  box(9.25, 2.8, 2.6, 3.6, 0.32, 3.6, 0x20539e)
  for (const i of sides)
    for (const j of sides) box(9.25 + 1.62 * i, 1.36, 2.6 + 1.62 * j, 0.05, 2.72, 0.05, pale)
  const [x, z] = point(9.25, 2.6)
  kit.grouped(
    new T.ConeGeometry(2.54, 1.22, 4).rotateY(rot + PI / 4).translate(x, 3.55, z),
    new T.MeshLambertMaterial({ color: 0x285cad }),
  )
  box(0, 0.012, 0, 25, 0.033, 11, 0xb8b3a7)
}

function botanicalGarden(kit, scene, rand) {
  const { block: box, solid: wall, text: label } = frame(kit, -375, -209)
  const plants = ellipsoidBatch('植物园 · 藤蔓与林下花境')
  box(0, 3.56, 0, 6.4, 0.72, 0.72, kit.stone, 0xb7b796)
  label('植物园', 0, 3.55, 0.42, 3.9, 0.59, 'gold')
  for (const side of sides) {
    box(2.41 * side, 1.74, 0, 0.64, 3.48, 0.68, kit.stone)
    box(2.41 * side, 3.07, 0, 1, 0.23, 0.99, pale)
    wall(2.41 * side, 0, 0.64, 0.68, 3.6)
    for (let i = 0; i < 20; i++) box(side * (2.8 + i * 0.18), 1.46, 0, 0.052, 2.92, 0.071, dark)
    for (let i = 0; i < 5; i++) {
      const x = -375 + side * 2.4,
        z = -214 - i * 6
      kit.cylinder(x, 1.43, z, 0.036, 0.065, 2.9, dark, 8)
      kit.box(x, 2.83, z, 0.7, 0.12, 0.62, dark)
      kit.box(x, 2.53, z, 0.4, 0.49, 0.4, 0xffebaf)
    }
    for (let i = 0; i < 170; i++) {
      const x = -375 + side * (2.7 + rand() * 5),
        z = -208 - rand() * 34
      plants.add(
        x,
        0.56,
        z,
        0.52 + rand(),
        0.6 + rand() * 0.37,
        0.78,
        rand() > 0.4 ? 0x57773c : 0x296238,
        rand() * 6,
      )
      if (i % 2) plants.add(x, 1.08, z, 0.23, 0.18, 0.24, rand() > 0.5 ? 0xf4b8c0 : 0xf4dc7c)
    }
  }
  for (let i = 0; i < 80; i++) {
    plants.add(
      -375 + rand() * 9 - 4.5,
      4.08 + rand() * 0.3,
      -209 + rand() - 0.5,
      0.48 + rand() * 0.65,
      0.43 + rand() * 0.45,
      0.65,
      rand() > 0.5 ? 0x46762d : 0x325226,
      rand() * 6,
    )
  }
  // Small stone bust on an inscribed plinth at the end of the garden walk.
  box(0, 0.92, -32, 1.46, 1.84, 1.4, kit.stone)
  box(0, 1.1, -31.28, 1.02, 0.8, 0.07, dark)
  label('植物园', 0, 1.1, -31.21, 0.9, 0.25, 'gold')
  wall(0, -32, 1.46, 1.4, 3.4)
  plants.add(-375, 2.15, -241, 1, 0.58, 0.46, 0x737b6d)
  plants.add(-375, 2.88, -241, 0.36, 0.54, 0.39, 0x999c88)
  scene.add(plants.finish())
}

export const huajiachi = {
  id: 'huajiachi',
  architecture: {
    exterior: libraryExterior,
    classroom: 'agriculture',
    oldFacade: (_residential, rand) => rand() < 0.22,
    brickTint: 0xe6bead,
    mullion: 0x275049,
    stonework: 0xe6e4d9,
    libraryPlate: 0x20463a,
  },
  garden: {
    seed: 814, attempts: 2700, autumn: 0.06,
    promenade: galleryWalk,
    inlandBeds: [[...islandStart, 8]],
    landmarkTrees(garden, tree) {
      islandTrees(garden, tree)
      for (const [x, z, size] of [
        [-337, -173, 1.64], [-338.6, -172.1, 1.3], [-336.1, -174.4, .98], [-339, -170.7, 1.53],
        [-328.1, -174.6, 1.37], [-326.8, -173.9, 1.72], [-325.4, -173.6, 1.25], [-328, -175.7, .87],
      ]) garden.shrub(x, z, size)
      libraryBeds(garden)
    },
  },
  recoverAnchor: recoverIslandAnchor,
  name: '华家池校区',
  location: pos => libraryLocation(pos) ?? galleryLocation(pos),
  data: { ...data, onRamp: galleryRamp, approaches: [...(data.approaches ?? []), libraryApproach] },
  stops,
  clearings,
  decks: [...islandDecks, ...libraryDecks],
  build(kit, scene) {
    const rand = random(1934)
    westGate(kit)
    botanicalGarden(kit, scene, rand)
    causeway(kit, scene, rand)
    buildIsland(kit, scene)
    lakesidePlanting(kit, scene, rand)
    teachingWings(kit)
    forecourt(kit, scene, rand)
    demonstrationPlots(kit, scene, rand)
    sculpture(kit, scene)
  },
}

// Two locally painted cutout textures, shared across the whole 125 m gallery.
// The compound leaflets and pendant racemes use separate, crossed cards.
function wisteria(scene) {
  const rng = random(3506)
  const leaves = canvasMap(512, 512, (g) => {
    for (let stem = 0; stem < 41; stem++) {
      g.save()
      g.translate(254 + (rng() - 0.5) * 184, 140 + rng() * 123)
      g.rotate((rng() - 0.5) * 4.5)
      const size = 0.58 + rng() * 0.52
      g.scale(size, size)
      g.lineWidth = 2.3
      g.strokeStyle = '#705934'
      g.beginPath()
      g.moveTo(0, 0)
      g.quadraticCurveTo(-25, 106, 12, 206)
      g.stroke()
      const tone = 89 + Math.floor(rng() * 78)
      for (let i = 0; i < 7; i++)
        for (const side of sides) {
          g.save()
          g.translate(-11 + i * i * 0.55, 14 + i * 29 + rng() * 10)
          g.rotate(side * (0.55 + rng() * 0.9))
          g.scale(0.73 + rng() * 0.48, 0.65 + rng() * 0.5)
          g.fillStyle = 'rgb(' + Math.floor(tone * 0.74) + ',' + tone + ',47)'
          g.beginPath()
          g.moveTo(0, 0)
          g.bezierCurveTo(17, 22, 18, 37, 0, 60)
          g.bezierCurveTo(-20, 42, -15, 21, 0, 0)
          g.fill()
          g.fillStyle = '#b6d17448'
          g.beginPath()
          g.moveTo(0, 0)
          g.bezierCurveTo(17, 22, 18, 37, 0, 60)
          g.fill()
          g.restore()
        }
      g.restore()
    }
  })
  const bloom = canvasMap(192, 512, (g) => {
    g.fillStyle = '#66542b'
    g.fillRect(95, 0, 3, 473)
    for (let i = 0; i < 92; i++) {
      const t = i / 92
      const w = 1 - t * 0.72
      const x = 96 + Math.sin(i * 2.4) * w * (24 + rng() * 46)
      const y = 469 - t * 407
      g.save()
      g.translate(96 + (x - 96) * (1 - w + 0.26) + 5 * Math.sin(8 * t), y)
      g.rotate(Math.sin(i) * 0.75)
      const size = 0.21 + t * 0.86 + .14 * Math.sin(i * 2.76)
      g.scale(size, size)
      for (const [a, b, rx, ry, tint] of [
        [0, 8, 13, 21, '#8662b1'],
        [-11, 4, 11, 15, '#d0b9f1'],
        [11, 3, 10, 16, '#b398d2'],
        [0, -6, 21, 13, i % 3 ? '#ead3f5' : '#faeaff'],
        [0, 1, 6, 4, '#ebd497'],
      ]) {
        g.fillStyle = tint
        g.beginPath()
        g.ellipse(a, b, rx, ry, 0, 0, 2 * PI)
        g.fill()
      }
      g.restore()
    }
  })
  function batch(map, name) {
    const matrices = [], colors = [],
      object = new T.Object3D()
    function add(x, y, z, w, h, yaw, pitch, lean = 0, color = 0xffffff) {
      object.position.set(x, y, z)
      object.rotation.set(pitch, yaw, lean, 'YXZ')
      object.scale.set(w, h, 1)
      object.updateMatrix()
      matrices.push(object.matrix.clone())
      colors.push(color)
    }
    function finish() {
      const m = new T.MeshLambertMaterial({
        map,
        side: T.DoubleSide,
        alphaTest: 0.36,
        emissive: map === leaves ? 0x0c1703 : 0x37244d,
      })
      const mesh = new T.InstancedMesh(new T.PlaneGeometry(), m, matrices.length)
      const tint = new T.Color()
      matrices.forEach((matrix, i) => {
        mesh.setMatrixAt(i, matrix)
        mesh.setColorAt(i, tint.setHex(colors[i]))
      })
      mesh.castShadow = mesh.receiveShadow = true
      mesh.name = name
      scene.add(mesh)
    }
    return { add, finish }
  }
  return [batch(leaves, '紫藤 · 羽状复叶'), batch(bloom, '紫藤 · 总状花序')]
}

// Tangled vines spill over a permeable concrete pergola. The path is aligned
// with OSM bridge 338125073. Its clear span is wide enough for a bicycle.
function causeway(kit, scene, rand) {
  const { block: box, point, posts } = buildGallery(kit)
  const [leaves, flowers] = wisteria(scene)
  // Additional details have a separate seed. Preserve the existing sequence
  // for the lotus beds, teaching district and other landmarks.
  const detail = random(3731)
  const bark = new T.MeshLambertMaterial({ color: 0x846144, map: kit.stone.map })
  function branch(u, y, v) {
    const [x, z] = point(u, v)
    return new T.Vector3(x, galleryHeight(v) + y, z)
  }
  for (const [i, v] of posts.entries()) {
    box(0, galleryHeight(v) + 3.54, v, 5.8, 0.24, 0.28, kit.stone, 0xe1e0d9)
    for (const s of sides) {
      if (i % 5 === (s > 0 ? 3 : 2)) continue
      const twist = (detail() - .44) * 1.33, phase = detail() * PI * 2
      for (let strand = 0; strand < 2; strand++) {
        const path = []
        for (let j = 0; j <= 12; j++) {
          const a = phase + j * twist + .91 * Math.sin(j * .57 + i) + strand * .46
          const r = .22 + detail() * .106
          path.push(branch(s * (2.27 + Math.sin(a) * r), j * .279, v + Math.cos(a) * r))
        }
        const spread = strand ? .18 : -.49
        for (let j = 1; j <= 5; j++) {
          const direction = i === posts.length - 1 ? -1 : 1
          path.push(branch(s * (2.27 + spread * j), 3.46 + .063 * j + detail() * .21,
            v + direction * (j * .45 + detail() * .26)))
        }
        kit.grouped(
          new T.TubeGeometry(new T.CatmullRomCurve3(path), 24, strand ? .035 : .061 + detail() * .035, 6, false),
          bark,
        )
      }
    }
  }
  for (let i = 0; i < 155; i++) {
    const v = i * 0.8 + 0.17
    const base = galleryHeight(v)
    const fullness = u => .52 + .24 * Math.sin(v * .61 + u) + .21 * Math.cos(v * .33 - u * 1.2)
    if (i % 5) box(0, base + 3.55, v, 5.6, 0.14, 0.14, kit.stone, 0xc9c8b5)
    for (let n = 0; n < 10; n++) {
      const u = (n - 4.5) * 0.64 + rand() * 0.52 - 0.26
      const [x, z] = point(u, v + rand() * 0.63)
      const vigor = fullness(u)
      const y = base + 3.63 + rand() * .34 + vigor * .66 - .067 * Math.abs(u)
      const a = rand() * PI
      const w = 1.35 + rand() * .59, pitch = PI / 2 + rand() * .48 - .24
      const h = 1.12 + rand() * .57, lean = rand() * .67 - .33
      if (vigor + detail() < .56) continue
      const tone = vigor < .43 ? 0xb9dfaf : 0xfff8cc
      leaves.add(x, y, z, w, 1.57, a, pitch, 0, tone)
      leaves.add(x, y, z, 1.81, h, a + 1.25, lean, 0, tone)
    }
    for (let j = 0; j < 13; j++) {
      const u = (j % 2 ? 1 : -1) * (.12 + rand() * 3.25)
      const [x, z] = point(u, v + rand())
      const vigor = fullness(u)
      // Shorter racemes above the centre keep the chase camera clear uphill.
      const h = (.48 + rand() * .48 + vigor * .54) * (.5 + .62 * T.MathUtils.smoothstep(Math.abs(u), .45, 1.98))
      const a = rand() * PI
      if (detail() + vigor < .65) continue
      const tone = detail() < .48 ? 0xefdbff : 0xffffff
      for (const rot of [a, a + PI / 2])
        flowers.add(x, base + 3.78 - h * .48, z, h * .42, h, rot, 0, .11 * Math.sin(i + j), tone)
    }
    for (const side of sides) {
      const vigor = fullness(3 * side)
      const [x, z] = point((2.76 + .72 * vigor) * side, v)
      leaves.add(x, base + 3.33 + rand() * .25, z, 1.49, .82 + rand() + vigor, PI / 2 + rand() - .5, rand() * .31)
      for (let j = 0; j < 3; j++) {
        const [a, b] = point(side * (2.65 + detail() * .47), v + detail() * .86)
        leaves.add(a, base + .084, b, .48, .19 + detail() * .34, detail() * PI, detail())
      }
    }
  }
  for (let i = 0; i < 42; i++) {
    const [x, z] = point(rand() * 6.5 - 3.25, rand() * 0.62 - 0.25)
    if (i % 2) leaves.add(x, 3.63 + rand() * 0.36, z, 1.44, 1.32, rand() - 0.5, rand() - 0.5)
    else {
      const h = (.95 + rand() * .52) * (Math.abs(x + 332.3) < 1 ? .62 : 1)
      flowers.add(x, 3.8 - h * .5, z, .4, h, rand() - .5, 0)
    }
  }
  for (const side of sides) {
    for (let i = 0; i < 120; i++) {
      const v = detail() * 124, h = .65 + detail() * .98
      const [x, z] = point(side * (3.15 + detail() * .53), v)
      flowers.add(x, galleryHeight(v) + 3.44 - .53 * h, z, .4 * h, h, PI / 2 + detail() - .5, 0, .16 * Math.cos(v))
    }
  }
  for (const [a, b] of islandBeds) {
    for (let i = 0; i < 26; i++)
      leaves.add(a + rand() * 3 - 1.5, 0.72, b + rand() * 2 - 1, 1.7, 1.56, rand() * PI, rand() * 1.5)
  }
  leaves.finish()
  flowers.finish()
}

function lakesidePlanting(kit, scene, rand) {
  const plants = ellipsoidBatch('和平岛 · 荷塘')
  for (const [x, z] of [
    [-336, -103],
    [-319, -140],
    [-48, -175],
    [-64.9, -181.8],
    [-13, -173],
    [-70, -198],
    [-193, -180],
    [-96, -68],
    [26, -143],
    [-23, -214.5],
    [-40, -211.3],
  ]) {
    for (let i = 0; i < 53; i++) {
      const a = rand() * PI * 2,
        r = Math.sqrt(rand()) * 3.28,
        X = x + Math.cos(a) * r,
        Z = z + Math.sin(a) * r
      plants.add(
        X,
        0.095 + rand() * 0.11,
        Z,
        0.42,
        0.053,
        0.35,
        rand() > 0.5 ? 0x4c853d : 0x77a34f,
        a,
        rand() * 0.28,
      )
      if (i % 7) continue
      kit.cylinder(X, 0.25, Z, 0.018, 0.022, 0.47, 0x688342, 5)
      for (let n = 0; n < 8; n++) {
        const b = n * PI * 0.25
        plants.add(
          X + 0.102 * Math.cos(b),
          0.51,
          Z - 0.102 * Math.sin(b),
          0.097,
          0.16,
          0.087,
          n % 2 ? 0xf6b7cc : 0xf291af,
          b,
          -0.62,
        )
      }
      plants.add(X, 0.54, Z, 0.095, 0.105, 0.095, 0xf5d286)
    }
  }
  for (const [x, z] of islandBeds) {
    for (let i = 0; i < 10; i++)
      plants.add(
        x + rand() * 2.6 - 1.3,
        0.36,
        z + rand() * 1.6 - 0.8,
        0.64,
        0.48 + rand() * 0.24,
        0.64,
        rand() > 0.5 ? 0x29451c : 0x45662d,
        rand() * 6,
      )
  }
  scene.add(plants.finish())
}

// The mirrored red-brick wings have open courts facing outward and taller
// four-storey entrance pavilions. Do not close the courtyards with a hull.
function teachingWings(kit) {
  const tile = new T.MeshLambertMaterial({
    color: new T.Color(3.9, 0.89, 0.42),
    map: kit.tiles,
    side: T.DoubleSide,
  })
  function tiledRoof(x, z, rot, w, d, y) {
    const vertices = [],
      uv = []
    const r = Math.min(w, d) * 0.5
    const rise = Math.min(3.2, r * 0.31)
    const at = (u, v, h) => {
      const [X, Z] = local(x, z, rot, u, v)
      vertices.push(X, y + h, Z)
      uv.push((u + v) * 0.72, h * 2)
    }
    const corners = [
      [-w / 2, d / 2],
      [w / 2, d / 2],
      [w / 2, -d / 2],
      [-w / 2, -d / 2],
    ]
    const ridge = corners.map(([u, v]) => [Math.sign(u) * (w / 2 - r), Math.sign(v) * (d / 2 - r)])
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4,
        A = corners[i],
        B = corners[j],
        C = ridge[i],
        D = ridge[j]
      at(...A, 0)
      at(...B, 0)
      at(...C, rise)
      if (C[0] !== D[0] || C[1] !== D[1]) {
        at(...C, rise)
        at(...B, 0)
        at(...D, rise)
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.computeVertexNormals()
    kit.grouped(g, tile)
    kit.box(
      x,
      y + rise,
      z,
      Math.max(0.26, w - 2 * r + 0.3),
      0.21,
      Math.max(0.26, d - 2 * r + 0.3),
      0x9b392a,
      rot,
    )
  }
  function block(x, z, w, d, n, rot, sign = '') {
    const center = !n
    const height = center ? (sign ? 27 : 23.5) : n * 4.04 + 0.6
    const floors = center ? (sign ? 7 : 6) : n
    const { block: box, solid: wall, text: label } = frame(kit, x, z, rot)
    wall(0, 0, w, d, height)
    box(0, height / 2, 0, w, height, d, center ? kit.stone : kit.brick, center ? 0xffceb4 : 0xffe3cd)
    if (center) {
      for (let j = 1; j < floors; j++) {
        box(0, (j * height) / floors, 0, w + 0.39, 0.22, d + 0.39, 0xf2e3d4)
        box(0, (j * height) / floors - 0.19, 0, w + 0.2, 0.13, d + 0.2, 0xccafa2)
      }
    }
    box(0, 0.48, 0, w + 0.13, 0.96, d + 0.13, kit.stone, 0xb5aa9e)
    box(0, height - 0.25, 0, w + 1.25, 0.46, d + 1.25, center ? 0xe4ddd2 : pale)
    box(0, height, 0, w + 1.63, 0.17, d + 1.63, center ? 0x55585e : 0x783b29)
    if (!center) tiledRoof(x, z, rot, w + 1.68, d + 1.68, height + 0.094)
    else {
      for (const s of sides) box(0, height + 0.31, (s * d) / 2, w + 0.24, 0.63, 0.22, pale)
      for (let i = -1; i <= 1; i++) box(i * (w * 0.31), height + 0.76, 0, 4.1, 1.52, 3.2, 0x8b8a83)
    }
    for (let side = 0; side < 4; side++) {
      const span = side % 2 ? d : w,
        front = (side % 2 ? w : d) / 2
      const facade = frame(kit, x, z, rot + (side * PI) / 2).block
      const count = Math.max(2, Math.floor(span / (center ? 3.4 : 3.88)))
      for (let j = 0; j < floors; j++) {
        const y = ((j + 0.55) * height) / floors
        for (let i = 0; i < count; i++) {
          const u = span * ((i + 0.5) / count - 0.5)
          if (side === 0 && sign && Math.abs(u) < 5.3 && j < 3) continue
          const width = (span / count) * (center ? 0.57 : 0.58)
          facade(u, y, front + 0.02, width + 0.2, 2.39, 0.16, center ? 0xb89080 : 0xe7c9aa)
          facade(u, y, front + 0.115, width, 2.19, 0.09, kit.glass)
          if (!center) {
            facade(u, y, front + 0.17, 0.066, 2.18, 0.058, bronze)
            facade(u, y + 0.56, front + 0.19, width, 0.063, 0.05, bronze)
          }
          facade(u, y - 1.21, front + 0.095, width + 0.32, 0.107, 0.32, pale)
        }
      }
      if (!center)
        for (const s of sides)
          facade(s * (span / 2 - 0.53), height / 2, front + 0.13, 0.1, height - 0.73, 0.13, bronze)
    }
    if (!sign) return
    const face = d / 2
    // Recessed-looking stone lintels, canopy and entrance doors.
    box(0, 6.58, face + 0.11, 10.48, 12.7, 0.39, kit.stone, 0xe6cbb2)
    for (const s of [-1, 0, 1]) {
      box(s * 3.18, 2.4, face + 0.39, 2.76, 3.65, 0.22, bronze)
      for (const t of sides) box(s * 3.18 + t * 0.67, 2.73, face + 0.53, 1.18, 2.54, 0.11, kit.glass)
      for (const j of [6.83, 10.73]) {
        box(s * 3.18, j, face + 0.38, 2.63, 2.46, 0.26, kit.glass)
        box(s * 3.18, j, face + 0.58, 0.075, 2.47, 0.09, bronze)
      }
    }
    for (const u of [-4.95, -1.6, 1.6, 4.95]) {
      box(u, 2.51, face + 1.62, 0.54, 4.23, 0.62, kit.stone, 0xdac4ab)
      box(u, 8.5, face + 0.59, 0.32, 8.33, 0.38, kit.stone, 0xe1c8ad)
    }
    box(0, 4.52, face + 1, 11.04, 0.53, 2.54, kit.stone, 0xbeb399)
    box(0, 5.09, face + 2.04, 10.77, 0.97, 0.47, 0xa09582)
    label(sign, 0, 5.08, face + 2.33, 4.5, 0.8, 'white')
    for (let i = 0; i < 4; i++)
      box(0, 0.34 - i * 0.078, face + 1.2 + i * 0.31, 11, 0.64 - i * 0.155, 2.62 + i * 0.61, 0xbfb3a5)
    wall(0, face + 1.63, 10.8, 3.28, 4.8)
  }
  block(-91.05, -265.8, 19.5, 18.6, 4, 0.024, '西大楼')
  block(-127.3, -264.7, 52.2, 18.6, 3, 0.024)
  block(-89.4, -292.2, 15.7, 34.4, 3, 0.024)
  block(-108.6, -317.4, 51.6, 17.2, 3, 0.024)
  block(44.2, -271.8, 19.4, 19.2, 4, 0.022, '东大楼')
  block(78.45, -272.5, 48.8, 19.2, 3, 0.022)
  block(42, -297.1, 16.1, 32.1, 3, 0.022)
  block(59, -322, 51.7, 17.2, 3, 0.022)
  block(-26.9, -364.6, 93.2, 22.8, 0, 0.02, '中心大楼')
  block(-99.3, -360.9, 50.8, 16.8, 0, 0.02)
  block(44.6, -365, 49.4, 16.8, 0, 0.02)
  block(-27, -418.6, 93, 18.7, 0, 0.012)
  block(-68, -392.5, 11, 33, 0, 0.01)
  block(13.3, -393.2, 12, 32.5, 0, 0.01)
}

function demonstrationPlots(kit, scene, rand) {
  const crops = ellipsoidBatch('阡陌之舞 · 试验田')
  for (const [x, z, w, d] of [
    [-302, -247, 32, 23],
    [-280, -319, 28, 19],
    [-303, -289, 27, 22],
    [-269, -274, 15, 28],
    [-241, -297, 16, 36],
    [-210, -301, 29, 30],
    [-211, -252, 19, 15],
  ]) {
    kit.box(x, 0.044, z, w, 0.08, d, 0x987552)
    for (let j = 0; j < w - 1; j += 1.31) {
      const X = x - w / 2 + 1 + j
      kit.box(X, 0.11, z, 0.96, 0.12, d - 0.6, 0x788e36)
      for (let i = 0; i < d - 1; i += 1.29) {
        const h = 0.34 + rand() * 0.48
        crops.add(X, h * 0.77, z - d / 2 + 1 + i, 0.66, h, 0.79, rand() < 0.5 ? 0xb0bb37 : 0x759937, rand())
      }
    }
  }
  const frameA = frame(kit, -277, -292, 0.14)
  frameA.block(0, 2.5, 0, 13, 0.44, 8, 0xb44c32)
  frameA.block(0, 2.9, 0, 13, 0.5, 1.65, kit.brick)
  for (const s of sides)
    for (const t of sides) {
      frameA.block(5.9 * s, 1.26, t * 3.3, 0.73, 2.56, 0.73, kit.brick)
      frameA.solid(5.9 * s, t * 3.3, 0.73, 0.73, 2.7)
    }
  frameA.block(0, 2.19, 3.85, 6, 0.87, 0.3, 0x5e3123)
  frameA.text('阡陌之舞', 0, 2.18, 4.03, 4, 0.71, 'white')
  scene.add(crops.finish())
}

function sculpture(kit, scene) {
  // The rearing horse at 奋进广场, built in local silhouette facing west.
  const horse = ellipsoidBatch('奋进广场 · 奔马', 2)
  const { block: box, text: label, solid: wall } = frame(kit, 197, -24)
  const stone = 0xb8876b
  for (let i = 0; i < 5; i++) box(0, 0.16 + i * 0.31, 0, 11 - i, 0.34, 6 - 0.5 * i, kit.stone, 0xa8937c)
  wall(0, 0, 11, 6, 6)
  box(0, 1.26, 3.65, 3.3, 2.52, 0.88, 0x8f463a)
  wall(0, 3.65, 3.3, 0.88, 2.5)
  label('求是', 0, 1.28, 4.12, 2.14, 1.09, 'gold')
  const add = (x, y, z, rx, ry, rz, tilt = 0, tint = stone) =>
    horse.add(197 + x, 1.53 + y, -24 + z, rx, ry, rz, tint, 0, tilt)
  for (const side of sides) {
    for (let i = 0; i < 20; i++) {
      const angle = (PI * i) / 20
      add(
        Math.cos(angle) * 3.8,
        0.12,
        side * Math.sin(angle) * 1.95,
        0.59,
        0.25,
        0.54,
        0.13,
        i % 2 ? 0x457837 : 0x5c8c39,
      )
    }
    for (let j = 0; j < 17; j++) {
      const x = side * (6 + Math.cos(j * 0.36) * 1.5)
      add(x, -0.72, -2.47 + Math.sin(j * 0.36) * 1.5, 0.9, 1.14, 0.88, j * 0.21, j % 2 ? 0x436e30 : 0x679449)
    }
  }
  add(0.3, 0.97, 0, 1.2, 1.5, 0.83)
  add(-0.24, 2.5, 0, 2.12, 0.92, 0.87, -0.4)
  add(1.12, 1.97, 0, 0.93, 0.94, 0.89)
  add(-1.56, 3.6, 0, 0.69, 1.29, 0.71, 0.31)
  add(-2.22, 4.4, 0, 0.49, 0.95, 0.47, -0.62)
  for (const s of sides) {
    add(-1.89, 5.03, s * 0.28, 0.15, 0.35, 0.11, -0.2)
    add(-2.31, 4.58, s * 0.396, 0.066, 0.068, 0.066, 0, ink)
    add(-1.68, 2.96, s * 0.59, 0.88, 0.27, 0.31, -0.5)
    add(-2.44, 2.74, s * 0.59, 0.21, 0.69, 0.24, -0.34)
    add(1.02, 1.32, s * 0.58, 0.44, 0.72, 0.39, 0.46)
    add(1.37, 0.61, s * 0.58, 0.24, 0.74, 0.22, 0.37)
  }
  for (let i = 0; i < 12; i++) {
    add(-1.8 + i * 0.131, 4.84 - i * 0.091, 0, 0.34, 0.24, 0.52, -0.24, 0x92654e)
    add(1.64 + i * 0.189, 2.12 + 0.34 * Math.sin(i * 0.41), 0, 0.54, 0.39, 0.29, 0.11, 0x9c6a54)
  }
  scene.add(horse.finish())
}

function forecourt(kit, scene, rand) {
  // Garden axis between East and West Hall, with a circular stone border.
  kit.box(-26, 0.017, -294, 4, 0.03, 83, 0xc1afa0, 0.018)
  kit.box(-26, 0.018, -304, 69, 0.031, 6, 0xc1afa0, 0.018)
  const flowers = ellipsoidBatch('中心大楼 · 花坛', 1)
  for (const s of sides) {
    for (let row = 0; row < 3; row++) {
      const x = -26 + s * (3.68 + row * 0.93)
      kit.box(x, 0.093, -280, 0.92, 0.18, 24, 0x5c7434)
      for (let j = 0; j < 120; j++) {
        const X = x + rand() * 0.78 - 0.39,
          z = -292 + rand() * 24
        flowers.add(X, 0.22, z, 0.245, 0.32, 0.22, rand() > 0.5 ? 0x56762d : 0x6f933c)
        flowers.add(X, 0.46 + rand() * 0.12, z, 0.129, 0.13, 0.125, [0xd54844, 0xffa648, 0xffdf90][row])
      }
    }
  }
  for (const s of sides) {
    kit.box(-26 + s * 26, 0.21, -304, 6, 0.39, 5, 0x587437)
    for (let i = 0; i < 145; i++) {
      const x = -26 + s * (23.5 + rand() * 5),
        z = -306.06 + rand() * 4
      flowers.add(x, 0.59, z, 0.26, 0.27, 0.26, i % 2 ? 0xebb665 : 0xd55943, rand() * 6)
    }
  }
  for (let j = 0; j < 64; j++) {
    const a = (PI * j) / 32
    const x = -26.04 + 8.97 * Math.cos(a),
      z = -303.9 - 8.97 * Math.sin(a)
    kit.box(x, 0.17, z, 0.48, 0.33, 0.91, kit.stone, a)
  }
  scene.add(flowers.finish())
}
