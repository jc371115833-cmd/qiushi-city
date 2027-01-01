import * as T from 'three'
import { PI, canvasMap, local, random, roadSurfaces } from '../../../engine/scene/kit.js'

// Follow footway -5 from the ring road towards Century Light. The grove sits
// east of the centreline so walkers keep one continuous lane along its west.
const angle = Math.atan2(12, 183), length = Math.hypot(12, 183)
const at = (u, v) => local(27, 103, angle, u, v)
const court = { radius: 6.47, segments: 48, y: 0.053 }
const grove = { center: at(3.81, 21.5), radius: 2.21, segments: 32, y: 0.122, steps: [court] }
const path = { center: at(0, (length + 21.5) / 2), angle, w: 5, d: length - 21.5, y: 0.037 }
export const walkDecks = [path, grove]

// One seamless five-metre repeat: broad running bond down the centre,
// three courses of narrow pavers and a pale kerb along either edge.
function paving(g, w, h) {
  const rand = random(824), middle = 326
  g.fillStyle = '#6c6d6c'
  g.fillRect(0, 0, w, h)
  function stone(x, y, width, height, value) {
    const c = value + Math.floor(rand() * 20)
    g.fillStyle = 'rgb(' + c + ',' + (c + 1) + ',' + (c + 3) + ')'
    g.fillRect(x + 0.5, y + 0.5, width - 1, height - 1)
  }
  for (let row = 0; row < 12; row++) {
    const y = row * h / 12, t = h / 12
    for (const x of [0, w - 30]) stone(x, y, 30, t, 169)
    for (const x of [30, w - 93]) {
      for (let i = 0; i < 3; i++) {
        stone(x + i * 21, y, 21, t / 2, 111)
        stone(x + i * 21, y + t / 2, 21, t / 2, 111)
      }
    }
    const pitch = middle / 4
    for (let i = 0; i < 4 + row % 2; i++) {
      const cut = row % 2 && (i === 0 || i === 4)
      stone(93 + Math.max(0, i - (row % 2) / 2) * pitch, y, cut ? pitch / 2 : pitch, t, 153)
    }
  }
  for (let i = 0; i < 11000; i++) {
    g.fillStyle = i % 2 ? '#ffffff25' : '#34241e20'
    g.fillRect(rand() * w, rand() * h, 1.4, 1.1)
  }
}

export function libraryWalk(kit) {
  const map = canvasMap(512, 512, paving)
  map.wrapT = T.RepeatWrapping
  const material = new T.MeshLambertMaterial({ map })
  roadSurfaces(kit, material)
  const lane = new T.PlaneGeometry(path.w, path.d)
  const uv = lane.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * path.d / path.w)
  const [a, b] = path.center
  kit.grouped(lane.rotateX(-PI / 2).rotateY(angle).translate(a, path.y, b), material, false)

  const [x, z] = grove.center
  const ring = new T.RingGeometry(grove.radius - 0.03, court.radius, court.segments, 1, -PI / 2)
  const polar = ring.attributes.uv
  for (let i = 0; i <= court.segments; i++) {
    polar.setXY(i, 0.06, i * 6 / court.segments)
    polar.setXY(i + court.segments + 1, 0.94, i * 6 / court.segments)
  }
  kit.grouped(ring.rotateX(-PI / 2).translate(x, court.y, z), material, false)
  kit.cylinder(x, grove.y / 2, z, grove.radius, grove.radius, grove.y, 0x516635, grove.segments)

  const lights = kit.trailLights ??= []
  const opal = new T.MeshLambertMaterial({ color: 0xf3efde })
  for (const v of [30, 54, 66, 75]) {
    for (const s of [-1, 1]) {
      const [x, z] = at(s * 3.44, v)
      kit.cylinder(x, 0.19, z, 0.081, 0.086, 0.38, 0x34383a, 8)
      kit.cylinder(x, 0.532, z, 0.081, 0.081, 0.044, 0x34383a, 8)
      kit.grouped(new T.CylinderGeometry(0.079, 0.079, 0.13, 8, 1, true).translate(x, 0.445, z), opal, false)
      kit.obstacle(x, z, 0.16, 0.16, angle, 0.554)
      lights.push({ x, z, y: 0.445, base: 0.043, size: 1.48, diameter: 3.6 })
    }
  }
}

export function groveTrees(garden, tree) {
  const [x, z] = grove.center
  tree(x - 0.71, z - 0.35, 4.7, 'camphor')
  tree(x + 0.79, z - 0.36, 5.45, 'camphor')
  tree(x + 0.11, z + 0.79, 4.15, 'camphor')
  for (let i = 0; i < 13; i++) {
    const a = i * 2 * PI / 13
    garden.shrub(x + Math.cos(a) * 1.62, z + Math.sin(a) * 1.62, 0.56, grove.y)
  }
}
