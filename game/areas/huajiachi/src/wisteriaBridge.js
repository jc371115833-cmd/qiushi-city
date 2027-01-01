import * as T from 'three'
import { local, random, siteFrame } from '../../../engine/scene/kit.js'
import data from './huajiachi.json' with { type: 'json' }

// Local v runs from the botanical garden to the south shore, u points east.
const [[x, z], [tx, tz]] = data.roads.find(road => road.id === 338125073).points
const angle = Math.atan2(tx - x, tz - z)
const length = Math.hypot(tx - x, tz - z)
const archBay = 20
const posts = Array.from({ length: 31 }, (_, i) => .65 + 4.12 * i)
const crown = (posts[archBay] + posts[archBay + 1]) / 2
const sides = [-1, 1]

// Estimated rise, not a survey. The same triangles are rendered and indexed
// by branchGrounds for the feet, tyres, camera and old saved anchors.
const profile = [
  [0, .049], [3, .09], [11, .37], [15, .45], [67, .45], [71, .52],
  [crown - 4, 1.12], [posts[archBay], 1.18], [posts[archBay + 1], 1.18],
  [crown + 4, 1.12], [99, .52], [103, .45], [110, .45], [length - 3, .09], [length, .049],
]
export function galleryHeight(v) {
  const i = profile.findIndex(([at]) => at >= v)
  if (i < 0) return profile.at(-1)[1]
  if (i === 0) return profile[0][1]
  const [a, y] = profile[i - 1], [b, h] = profile[i]
  return y + (h - y) * (v - a) / (b - a)
}

// Above 35 cm, the vehicle controller needs an explicit driveable ramp.
// Restrict the exception to the corridor between the two rows of benches.
export function galleryRamp(X, Z) {
  const [u, v] = local(0, 0, -angle, X - x, Z - z)
  return Math.abs(u) <= 1.96 && v >= 0 && v <= length
}

// A photo halfway along the bridge is much closer to the hotel than to
// the north entrance. Label the corridor without adding new visit IDs.
export function galleryLocation({ x: X, z: Z }) {
  if (galleryRamp(X, Z)) return '紫藤长廊'
  if (Math.hypot(X + 311, Z + 75) < 7) return '华家池 · 南岸'
}

function masonry() {
  const xyz = [], colors = [], uv = []
  const tint = new T.Color()
  function quad(a, b, c, d, color, brightness = 1) {
    tint.setHex(color).multiplyScalar(brightness)
    for (const [u, y, v] of [a, b, c, a, c, d]) {
      const [X, Z] = local(x, z, angle, u, v)
      xyz.push(X, y, Z)
      colors.push(tint.r, tint.g, tint.b)
      uv.push(v + u * .37, y - u * .83)
    }
  }
  function finish() {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.computeVertexNormals()
    return geo
  }
  return { quad, finish }
}

export function galleryWalk() {
  const { quad, finish } = masonry()
  const edges = [-2.58, -1.87, -1.79, 1.79, 1.87, 2.58]
  const paving = [0xbebfae, 0x909085, 0xfff8ed, 0x909085, 0xbebfae]
  for (let i = 1; i < profile.length; i++) {
    const [a, low] = profile[i - 1], [b, high] = profile[i]
    for (const [j, tint] of paving.entries()) {
      const u = edges[j], t = edges[j + 1]
      quad([u, low, a], [u, high, b], [t, high, b], [t, low, a], tint, 1.72)
    }
  }
  return finish()
}

// The arch is cut through both banks. The soffit joins the two pink stone
// rings. A dark surface covers the street layer below the opening.
function arch(quad) {
  const steps = 17
  const stone = [0xe9b59c, 0xeab9a5, 0xd99e85, 0xe4ae95]
  const edge = (side, i, outer = false) => {
    const t = i / steps * 2 - 1
    return [side * 3.33, (outer ? 1.05 : .81) - .78 * t * t, crown + t * (outer ? 2.05 : 1.86)]
  }
  for (let i = 0; i < steps; i++) {
    quad(edge(-1, i), edge(-1, i + 1), edge(1, i + 1), edge(1, i), 0x71665d)
    for (const side of sides) {
      const a = edge(side, i, true), b = edge(side, i + 1, true)
      const top = ([u,, v]) => [u, galleryHeight(v), v]
      quad(a, b, top(b), top(a), 0x978873)
      quad(edge(side, i), a, b, edge(side, i + 1), 0x786659)
      const face = (n, outer) => {
        const [u, y, v] = edge(side, n, outer)
        return [u + .012 * side, y, v]
      }
      quad(face(i + .04), face(i + .04, true), face(i + .96, true), face(i + .96), stone[i % 4])
    }
  }
  for (const side of sides) {
    for (const i of [0, steps]) {
      const [u, h, v] = edge(side, i, true)
      const foot = edge(side, i)
      quad(foot, [u, 0, foot[2]], [u, 0, v], [u, h, v], 0x91846e)
    }
    const bank = (u, v) => [u * side, 1.18, crown + v]
    quad(bank(2.57, -2.05), bank(2.57, 2.05), bank(3.33, 2.05), bank(3.33, -2.05), 0x939574)
  }
  const water = (u, v) => [u, Math.abs(u) < 3.25 ? .119 : .01, crown + v]
  const ends = [-3.36, -3.18, 3.18, 3.36]
  for (let i = 1; i < ends.length; i++) {
    const a = ends[i - 1], b = ends[i]
    quad(water(a, -2), water(a, 2), water(b, 2), water(b, -2), 0x38726f)
  }
}

function embankment(quad, rand, side) {
  const shades = [0xada18b, 0xc8b5a4, 0xa19682, 0xb6b2a7, 0x9d998f]
  const point = (v, t, out = 0) => [side * (3.33 + out), galleryHeight(v) * t, v]
  for (const [a, b] of [[0, crown - 2.05], [crown + 2.05, length]]) {
    for (let row = 0; row < 3; row++) {
      for (let start = a; start < b;) {
        const end = Math.min(b, start + .39 + rand() * .53)
        const bottom = (row + .04) / 3, top = (row + .97) / 3
        const offset = .02 + rand() * .045
        const face = (v, t) => point(v, t, offset)
        if (row === 0) {
          quad(point(start, 0), point(end, 0), point(end, 1), point(start, 1), 0x6e675a)
          quad(point(start, 1, -.76), point(end, 1, -.76), point(end, 1), point(start, 1), 0x77923f)
        }
        if (end - start > .03) {
          quad(face(start, bottom), face(end - .016, bottom), face(end - .016, top), face(start, top),
            shades[Math.floor(rand() * shades.length)], .56 + row * .22)
        }
        start = end
      }
    }
  }
}

function archBench(box, side, y) {
  for (const dz of [-1.22, 0, 1.22]) {
    const v = crown + dz
    box(side * 2.22, y + .42, v, .6, .076, .073, 0x434441)
    for (const s of sides) box(side * (2.22 + s * .21), y + .21, v, .058, .42, .07, 0x323233)
    box(side * 2.48, y + .69, v, .068, .63, .067, 0x393939)
  }
  for (let i = 0; i < 5; i++) {
    const tone = i % 2 ? 0x784531 : 0x92583b
    box(side * (2 + .095 * i), y + .48, crown, .08, .064, 3.25, tone)
    box(side * 2.426, y + .594 + i * .094, crown, .058, .078, 3.25, tone)
  }
}

function petals(quad, rand) {
  for (let i = 0; i < 240; i++) {
    const side = i % 2 ? 1 : -1
    const u = side * (1.68 - rand() ** 3 * 1.75)
    const v = .6 + rand() * (length - 1.2)
    for (let j = 0; j < 5; j++) {
      const a = u + (rand() - .5) * .47, b = v + (rand() - .5) * .82
      const rot = rand() * Math.PI, r = .014 + rand() * .026
      const corner = (dx, dz) => {
        const [U, V] = local(a, b, rot, r * dx, r * dz)
        return [U, galleryHeight(V) + .006, V]
      }
      quad(corner(0, -1), corner(-.64, .2), corner(0, 1), corner(.66, .15),
        rand() < .62 ? 0xce98e4 : 0xf8d8ff, 1.28)
    }
  }
}

export function buildGallery(kit) {
  const frame = siteFrame(kit, x, z, angle)
  const { block: box, solid } = frame
  const { quad, finish } = masonry()
  const rand = random(7346)
  arch(quad)
  // Pipe and brackets along one face, visible in the university's side view.
  box(3.387, 1.098, crown, .075, .068, 5.12, 0x7394a1)
  for (const d of [-2.39, 0, 2.39]) box(3.368, 1.098, crown + d, .14, .093, .055, 0x474c50)
  for (const side of sides) {
    embankment(quad, rand, side)
    solid(side * 2.27, length / 2, .63, length, 4.7)
    const u = side * 2.27
    for (const [i, a] of posts.entries()) {
      const y = galleryHeight(a)
      box(u, y + 1.64, a, .305, 3.3, .31, kit.stone, i % 3 ? 0xe3e2db : 0xdeddd3)
      box(u, y + .12, a, .337, .244, .34, kit.stone, 0x898875)
      if (i === posts.length - 1) break
      const b = posts[i + 1], v = (a + b) * .5, h = galleryHeight(v)
      // Beam ends follow the column heights on either side of each incline.
      const beam = (s, t, high) => [u + s * .18, galleryHeight(t) + (high ? 3.46 : 3.16), t]
      for (const s of sides) {
        quad(beam(s, a), beam(s, b), beam(s, b, true), beam(s, a, true), 0xd2d1c5)
        const high = s > 0
        quad(beam(-1, a, high), beam(-1, b, high), beam(1, b, high), beam(1, a, high), 0xcac7ba)
      }
      if (i === archBay) archBench(box, side, h)
      else {
        box(u, h + .492, v, .59, .135, 3.08, kit.stone, 0xdedaca)
        for (const s of sides) {
          const at = v + s * 1.12, base = galleryHeight(at)
          box(u, (base + h + .407) / 2, at, .46, h + .46 - base, .23, kit.stone, 0xbab8ac)
        }
      }
    }
  }
  petals(quad, rand)
  kit.grouped(finish(), new T.MeshLambertMaterial({ map: kit.stone.map, color: new T.Color(1.75, 1.77, 1.76),
    vertexColors: true, side: T.DoubleSide }))
  return { ...frame, posts }
}
