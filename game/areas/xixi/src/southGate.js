import * as T from 'three'
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js'
import { inscription } from '../../../engine/scene/inscription.ts'
import { canvasMap, ellipsoidBatch, local, random, roadSurfaces, siteFrame, texture } from '../../../engine/scene/kit.js'
import { stories } from './gameRules.js'

// Looking north from Tianmushan Road. Position and proportions in docs/map/xixi.md.
const x = 45, z = 369, angle = 0.059
const sides = [-1, 1], ink = 0x34383a
const point = (u, v) => local(x, z, angle, u, v)
export const southDeck = { center: point(0, 2.06), w: 41.5, d: 29.9, y: 0.055, angle }

function forecourt(kit, { block }) {
  // The same edge and top surface drive the visible apron and the walking height.
  const { w, d, y, center: [a, b] } = southDeck
  const map = texture('pavement_01')
  map.repeat.set(w / 9.8, d / 5.1)
  const paving = new T.MeshLambertMaterial({ map, color: new T.Color(1.29, 1.35, 1.44) })
  roadSurfaces(kit, paving)
  block(0, 0, 2.06, w, 2 * y - 0.012, d, 0x807a72, undefined, false)
  kit.mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2).rotateY(angle).translate(a, y, b), paving, false)
  for (const side of sides) {
    block(side * 14.3, y, -7.66, 4.6, 0.017, 2.82, 0x776e61, undefined, false)
    block(side * 14.3, y, -7.66, 4.3, 0.029, 2.52, 0x524337, undefined, false)
    const u = side * 9.44
    block(u, 0.061, 0.28, 6.55, 0.012, 0.1, ink, undefined, false)
    for (let i = -7; i <= 7; i++)
      block(u + i * 0.365, 0.069, 3.1, 0.36, 0.063, 0.36, i % 2 ? ink : 0xedbe45, undefined, false)
  }
}

// Narrow bevels pick up the sun at grazing angles. All four faces and their
// edges share a material so the two-tone relief takes a single draw.
function gilding(kit, { text }) {
  if (typeof DOMParser === 'undefined') {
    text('浙江大学', 0, 1.99, 0.45, 8.65, 1.76)
    return
  }
  const gold = new T.MeshPhongMaterial({ vertexColors: true, specular: 0xeccd88, shininess: 36, emissive: 0x916327 })
  const low = new T.Color(0xc48735), high = new T.Color(0xffecaa)
  const paths = inscription.map(({ d }) => `<path d="${d}"/>`).join('')
  const letters = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg">${paths}</svg>`)
  letters.paths.forEach((path, i) => {
    const { cx, cy, span } = inscription[i]
    const scale = 1.64 / span
    const relief = new T.ExtrudeGeometry(SVGLoader.createShapes(path), {
      depth: 46, bevelSize: 6, bevelThickness: 7, bevelSegments: 1, curveSegments: 2,
    })
    const { normal, position } = relief.attributes
    const tint = new T.Color(), colors = []
    for (let j = 0; j < normal.count; j++) {
      if (normal.getZ(j) < 0.1) tint.setHex(0x79502c)
      else if (normal.getY(j) > 0.3) tint.setHex(0xffefbb)
      else tint.lerpColors(low, high, 0.5 + (position.getY(j) - cy) / span)
      colors.push(tint.r, tint.g, tint.b)
    }
    relief.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    relief.translate(-cx, -cy, 0).scale(scale, scale, scale)
      .translate((i - 1.5) * 2.3, 1.99, 0.432).rotateY(angle).translate(x, 0, z)
    kit.grouped(relief, gold)
  })
}

function wall(kit, frame) {
  const { block, text, solid } = frame
  const stone = canvasMap(128, 256, (g, w, h) => {
    const rand = random(1997)
    const pixels = g.createImageData(w, h)
    for (let i = 0; i < w; i++) {
      const seam = Math.sin(i / 12) * 2.2 + 3 * rand()
      for (let j = 0; j < h; j++) {
        const k = (i + j * w) * 4
        const grain = (rand() + rand() - 1) * 14 + seam - (j / h) ** 3 * 20
        pixels.data[k] = 126 + grain
        pixels.data[k + 1] = 113 + grain
        pixels.data[k + 2] = 103 + grain
        pixels.data[k + 3] = 255
      }
    }
    g.putImageData(pixels, 0, 0)
  })
  const polished = new T.MeshPhongMaterial({
    map: stone, shininess: 26, specular: 0x34302a, emissiveMap: stone, emissive: 0x56391f,
  })
  block(0, 1.61, 0, 12.45, 3.2, 0.79, 0x504742)
  for (let i = -4; i <= 4; i++)
    block(1.38 * i, 1.63, 0, 1.37, 3.22, 0.84, polished, i % 2 ? 0xf2f3f5 : 0xfdfdfd)
  block(0, 3.255, 0, 12.5, 0.055, 0.89, 0xa59887)
  gilding(kit, frame)
  text('求是创新', 0, 1.72, -0.45, 6.4, 1.4, 'gold', true)
  solid(0, 0, 12.45, 0.84, 3.28)
  solid(0, 1.17, 12.3, 1.46, 1.12)
}

function pathLights(kit, { point, block, pole, solid }) {
  // Globe lamps along the tree-lined path, set back from the vehicle loop.
  const opal = new T.MeshPhongMaterial({ color: 0xfff7e4, emissive: 0x725530, shininess: 72 })
  const lights = kit.trailLights ??= []
  for (const s of sides) {
    for (const v of [-22, -36, -50, -63]) {
      const u = 7.35 * s
      pole(u, 2.54, v, 0.076, 0.106, 5.04, ink)
      pole(u, 0.42, v, 0.143, 0.261, 0.84, ink)
      block(u, 4.52, v, 1.41, 0.09, 0.09, ink)
      solid(u, v, 0.31, 0.31, 5.5)
      for (const arm of [-1, 0, 1]) {
        const tip = u + arm * 0.65,
          y = arm ? 4.82 : 5.32
        const [x, z] = point(tip, v)
        pole(tip, y - 0.16, v, 0.16, 0.045, 0.24, ink)
        kit.grouped(new T.SphereGeometry(0.227, 10, 8).translate(x, y + 0.086, z), opal)
        // Only the centre globe casts a broad pool under the three arms.
        lights.push({ x, z, y: y + 0.086, base: 0.078, size: arm ? 3.4 : 4.2, diameter: arm ? 1.8 : 10 })
      }
    }
  }
}

// Two white faceted pots above the dark hedge. Their feet sit on stone
// pedestals, so the arrangement also reads correctly from the side.
function flowerBed(kit, scene, { block, pole }) {
  const rand = random(20190709)
  const plants = ellipsoidBatch('西溪南门 · 花带')
  // Small leaves break up the silhouettes without another instanced shrub per leaf.
  const leaves = new T.BufferGeometry(), positions = [], colors = [], indices = []
  const tint = new T.Color()
  function spray(u, y, v, count, color) {
    for (let i = 0; i < count; i++) {
      const a = u + (rand() - 0.5) * 0.31, b = v + (rand() - 0.5) * 0.27
      const h = y + (rand() - 0.5) * 0.12
      const du = (rand() - 0.5) * 0.25, dv = rand() * 0.136 - 0.037, dy = rand() * 0.156 - 0.033
      const k = positions.length / 3
      positions.push(
        a, h, b,
        a + du * 0.45 - dv * 0.32, h + dy * 0.52, b + dv * 0.45 + du * 0.32,
        a + du, h + dy, b + dv,
        a + du * 0.45 + dv * 0.32, h + dy * 0.52, b + dv * 0.45 - du * 0.32,
      )
      indices.push(k, k + 1, k + 2, k + 2, k + 3, k)
      tint.setHex(color).multiplyScalar(0.55 + rand() * 0.79)
      for (const shade of [0.52, 0.78, 1.18, 0.9]) colors.push(tint.r * shade, tint.g * shade, tint.b * shade)
    }
  }
  function plant(u, y, v, w, h, d, color) {
    const [a, b] = point(u, v)
    plants.add(a, y, b, w, h, d, color, angle + rand() * 0.38, 0.45 * (rand() - 0.5))
  }
  const ceramic = new T.MeshPhongMaterial({ color: 0xfff8ec, flatShading: true, shininess: 22 })
  for (const s of sides) {
    const u = s * 4.59
    const [a, b] = point(u, 0.73)
    block(u, 0.46, 0.73, 0.34, 0.84, 0.34, 0x74645a)
    const pot = new T.CylinderGeometry(0.238, 0.155, 0.66, 10, 8)
    const pos = pot.attributes.position
    // Offset alternate rings to break the specular reflection into facets.
    for (let j = 1; j < 8; j += 2) {
      for (let i = 0; i <= 10; i++) {
        const k = 11 * j + i, theta = (2 * i + 1) * Math.PI / 10
        const r = Math.hypot(pos.getX(k), pos.getZ(k)) + 0.012
        pos.setXYZ(k, Math.sin(theta) * r, pos.getY(k), Math.cos(theta) * r)
      }
    }
    kit.grouped(pot.translate(a, 1.19, b), ceramic)
    pole(u, 1.52, 0.73, 0.248, 0.248, 0.032, 0xede6d9)
    spray(u, 1.607, 0.81, 25, 0x69824d)
    for (let j = 0; j < 9; j++) {
      const t = j * 2.4, offset = 0.175 * Math.sin(t), v = 0.73 + 0.16 * Math.cos(t)
      const y = 1.54 + rand() * 0.09
      plant(u + offset, y, v, 0.141, 0.118, 0.127, j % 2 ? 0x506128 : 0x54703a)
      plant(u + offset * 1.35, y + 0.12, v, 0.036, 0.031, 0.035, j % 4 ? 0xfff2cc : 0xe37362)
    }
  }
  block(0, 0.242, 0.93, 12.28, 0.39, 0.81, 0x59453a)
  const boxes = [0x91bbbf, 0xb2c79a, 0xe3d7bf, 0xe0ac9d, 0xb4a5bc]
  for (let i = -10; i <= 10; i++) {
    const u = 0.586 * i, tint = boxes[Math.floor(rand() * boxes.length)]
    block(u, 0.145, 1.68, 0.534, 0.18, 0.375, tint)
    block(u, 0.225, 1.68, 0.567, 0.053, 0.405, tint)
    for (let j = -1; j <= 1; j++) {
      const p = u + j * 0.193
      const h = 0.637 + 0.135 * rand() + 0.035 * Math.cos(p * 3.6)
      plant(p, h, 0.93, 0.33, 0.32, 0.392, rand() < 0.43 ? 0x364e31 : 0x303d2e)
      plant(p, h + 0.197, 0.92 + rand() * 0.24, 0.213, 0.158, 0.177, rand() < 0.4 ? 0x4b5f39 : 0x384d2f)
      spray(p, h + 0.294, 1.035, 11, 0x71834c)
      spray(p, h + 0.095, 1.267, 9, 0x586d3c)
      plant(p, 0.443 + rand() * 0.065, 1.353, 0.201, 0.143, 0.162, j ? 0x833f45 : 0x70303d)
      spray(p, 0.547, 1.405, 6, 0xb26164)
      plant(p, 0.288, 1.668, 0.201, 0.146, 0.22, rand() < 0.5 ? 0x467038 : 0x38532d)
      spray(p, 0.343, 1.724, 6, 0x54823e)
      if (rand() < 0.24) continue
      const y = 0.4 + 0.084 * rand(), v = 1.6 + rand() * 0.186, q = p + rand() * 0.14 - 0.07
      plant(q, y, v, 0.071, 0.057, 0.069, rand() < 0.4 ? 0xffb536 : 0xf27e33)
      plant(q + 0.006, y + 0.04, v, 0.038, 0.029, 0.04, 0xffca55)
    }
  }
  scene.add(plants.finish())
  leaves.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  leaves.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  leaves.setIndex(indices)
  leaves.computeVertexNormals()
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  kit.mesh(leaves.rotateY(angle).translate(x, 0, z), material, false)
}

// A game notice in place of the unreadable papers in the photograph.
// Use the notebook's actual route and stop names, including the north library.
function routeCard(stops) {
  const { name, route, title } = stories.xixi
  const map = canvasMap(256, 336, (g, w, h) => {
    g.fillStyle = '#fff5db'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#883c38'
    g.fillRect(0, 0, w, 91)
    g.textAlign = 'center'
    g.fillStyle = '#fff4da'
    g.font = 'bold 46px KaiTi, serif'
    g.fillText(name, w / 2, 54)
    g.font = 'bold 16px sans-serif'
    g.fillText('XIXI   •   CAMPUS JOURNAL', w / 2, 79)
    g.fillStyle = '#883c38'
    g.font = 'bold 26px serif'
    g.fillText(title, w / 2, 132)
    g.textAlign = 'left'
    route.forEach((stop, i) => {
      const y = 182 + i * 56
      g.fillStyle = '#883c38'
      g.font = 'bold 23px sans-serif'
      g.fillText(String(i + 1).padStart(2, '0'), 22, y)
      g.fillStyle = '#273d41'
      g.font = 'bold 31px sans-serif'
      g.fillText(stops[stop][0], 65, y, 170)
    })
  })
  return new T.MeshLambertMaterial({ map, emissiveMap: map, emissive: 0x686460 })
}

// The pale slanted fascia runs over both lanes. Windows are recessed
// under the soffit, with a small counter and a glazed door on the road side.
function gatehouses(kit, { block, solid, text }, stops) {
  const trim = 0xb1ada3
  const notice = routeCard(stops)
  for (const s of sides) {
    const u = 15.5 * s
    solid(u, -0.92, 5.6, 6.06, 4.75)
    block(u, 1.66, -1, 5.43, 3.18, 5.72, kit.glass, 0x8f8984)
    block(u, 0.49, -1, 5.59, 0.93, 5.89, kit.stone, 0xb8ac9e)
    block(u, 1.032, -1, 5.66, 0.13, 5.99, 0x615b53)
    block(u, 3.27, -1, 9.25, 0.23, 8.46, 0x504b44)
    block(u, 4.01, -1, 8.74, 1.25, 8.09, 0x877f73)
    for (let j = -5; j <= 5; j++) {
      const panel = new T.BoxGeometry(0.84, 1.38, 8.54)
      const { position: pos, normal, uv } = panel.attributes
      for (let i = 0; i < pos.count; i++) {
        uv.setXY(i, uv.getX(i) * (normal.getX(i) ? 8.54 : 0.84) + 0.84 * j, uv.getY(i) * 1.38)
        if (pos.getY(i) < 0) continue
        pos.setZ(i, pos.getZ(i) * 0.951)
        pos.setX(i, pos.getX(i) * 0.96 - j * 0.034)
      }
      panel.computeVertexNormals()
      const [a, b] = point(u + j * 0.85, -1)
      kit.grouped(panel.rotateY(angle).translate(a, 4.06, b), kit.stone)
    }
    for (const n of sides) {
      block(u + 2.57 * n, 1.68, 1.71, 0.45, 3.34, 0.48, kit.stone, 0xbcb2a6)
      block(u + 2.57 * n, 1.68, -3.71, 0.45, 3.34, 0.48, kit.stone, 0xbcb2a6)
      block(u + 2.72 * n, 2.7, -1, 0.1, 0.084, 5.5, ink)
      block(u, 2.7, -1 + 2.88 * n, 5.5, 0.084, 0.1, ink)
      for (let i = -2; i <= 2; i++) {
        block(u + 2.72 * n, 2.11, i - 1, 0.097, 2.11, 0.068, ink)
        block(u + i, 2.11, -1 + 2.88 * n, 0.068, 2.11, 0.097, ink)
      }
      block(u + n * 1.47, 1.096, 1.956, 1.58, 0.069, 0.26, trim)
    }
    const [a, b] = point(u - s * 1.5, 1.887)
    kit.grouped(new T.PlaneGeometry(0.66, 0.866).rotateY(angle).translate(a, 1.83, b), notice, false)
    block(u, 1.52, 1.969, 1.42, 2.87, 0.087, ink)
    block(u, 1.56, 2.02, 1.26, 2.6, 0.047, kit.glass, 0x727271)
    block(u, 0.17, 2.04, 1.39, 0.18, 0.076, trim)
    block(u + s * 0.465, 1.26, 2.087, 0.047, 0.59, 0.094, trim)
    block(u, 2.496, 2.056, 1.33, 0.072, 0.057, ink)
    block(u, 2.737, 2.037, 1.27, 0.328, 0.052, s < 0 ? 0x25445f : 0x4a4035)
    text(s < 0 ? '天目山路148号' : '西溪校区', u, 2.737, 2.077, 1.12, 0.216, s < 0 ? 'white' : 'gold')
  }
}

export function southGarden(garden, tree) {
  for (const s of sides) {
    const u = 14.3 * s
    tree(...point(u, -7.66), 14.7 + 0.68 * s, 'camphor')
    for (let j = -2; j <= 2; j++) garden.shrub(...point(u + 0.74 * j, -7.14), 1.08)
  }
}

export function southGate(kit, scene, stops) {
  const frame = siteFrame(kit, x, z, angle)
  forecourt(kit, frame)
  wall(kit, frame)
  flowerBed(kit, scene, frame)
  pathLights(kit, frame)
  gatehouses(kit, frame, stops)
}
