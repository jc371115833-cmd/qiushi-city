import * as T from 'three'
import { canvasMap, masonry } from '../../../engine/scene/kit.js'
import { buildingPanel } from './wayfinding.js'

const dark = 0x27363b, sand = 0xf4eee1
const spring = 1.28, pitch = 7.3, radius = 3.17

// Long and short elevations have six and four arches. The game keeps
// the existing dining room and automatic doors in a fifth, central bay.
function bays(long, door) {
  const count = long ? 6 : 4, gap = door ? 5.8 : 0
  return Array.from({ length: count }, (_, i) => {
    const n = i + .5 - count / 2
    return n * pitch + Math.sign(n) * gap / 2
  })
}

// Red paving and pale cross-bands return round the corners. Derive the
// joints and doorway from the façade so they stay lined up on every face.
export function diningPaving({ x, z, angle, w, d }, paving) {
  for (let i = 0; i < 4; i++) {
    const along = i % 2, v = (along ? w : d) / 2
    const half = (along ? d : w) / 2 + (along ? 4.25 : 0)
    const slab = paving(x, z, angle + Math.PI * i / 2)
    slab(-half, half, v, v + 4.25, 0xc67d64)
    slab(-half, half, v + 4.02, v + 4.25, 0xfbecd2, .036)
    for (const u of bays(along, i === 0)) {
      const j = u + Math.sign(u) * pitch / 2
      slab(j - .14, j + .14, v, v + 4.02, 0xffedd4, .036)
    }
    if (!i) slab(-2.89, 2.89, v, v + 4.28, 0xf7e5ca, .04)
    else slab(-.14, .14, v, v + 4.02, 0xffedd4, .036)
  }
}

// Build each profile once, including the flat returns down to the paving.
// Unlike a half torus this has a continuous stone reveal in oblique views.
function surround(inner, outer, depth) {
  const shape = new T.Shape()
  shape.moveTo(-outer, 0)
  shape.lineTo(-outer, spring)
  shape.absarc(0, spring, outer, Math.PI, 0, true)
  shape.lineTo(outer, 0)
  shape.lineTo(inner, 0)
  shape.lineTo(inner, spring)
  shape.absarc(0, spring, inner, 0, Math.PI, false)
  shape.lineTo(-inner, 0)
  shape.closePath()
  return new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 12 })
}

function surfaces(kit) {
  const map = canvasMap(256, 256, c => {
    c.fillStyle = '#bc6950'
    c.fillRect(0, 0, 256, 256)
    for (let y = 0; y < 256; y += 64) {
      c.fillStyle = '#783b32'
      c.fillRect(0, y, 256, 2)
      c.fillStyle = '#dc906f'
      c.fillRect(0, y + 2, 256, 1)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(.33, .33)
  // Shared windows pick up the current sky, blinds and individual room
  // lights. A separate material here would reflect noon even at dusk.
  const pane = kit.glass
  const reveal = new T.MeshLambertMaterial({color: 0xcbbda8})
  const rim = new T.MeshLambertMaterial({color: 0xfff4dc})
  return { clay: masonry(map, 0xffffff), pane,
    trims: [[surround(2.51, radius, .58), reveal], [surround(2.68, radius, .145), rim]] }
}

function arcade(f, u, v, { trims, pane, clay }) {
  const { kit, block } = f
  const [x, z] = f.point(u, v + .08)
  for (const [i, [ring, material]] of trims.entries()) {
    const g = ring.clone().translate(0, 0, i * .58)
    kit.grouped(g.rotateY(f.angle).translate(x, .02, z), material)
  }
  block(u, 2.03, v + .065, 5.11, 4.04, .11, pane, 0xbacbd4)
  for (let j = -2; j <= 2; j++) {
    const offset = j * 1.1
    const height = spring + Math.sqrt(2.51 ** 2 - offset ** 2)
    block(u + offset, height / 2, v + .17, .085, height, .1, dark, undefined, false)
  }
  block(u, 2.43, v + .153, 4.52, .13, .09, dark)
  block(u, .14, v + .153, 5.1, .28, .1, dark)
  block(u, 1.18, v + .175, 5.1, .065, .031, 0x94a4a1)
  for (const s of [-1, 1]) block(u + s * .125, 1.1, v + .2, .035, .52, .094, 0xcec5b4)
  for (const sign of [-1, 1]) {
    const dx = sign * (pitch / 2 + radius) / 2
    block(u + dx, spring / 2, v + .23, pitch / 2 - radius, spring, .58, kit.stone, sand)
    block(u + dx, 2.95, v + .2, pitch / 2 - radius, 3.36, .5, clay)
  }
}

// Glazed corners turn the full height of the building. The reveals, window
// piers and stacked cornice above them remain visible from Hushan Road.
function corner(f, sign, half, start, v, { clay, pane }) {
  const { block, kit } = f
  const band = (a, b, y, height, depth, material, tint) => {
    block(sign * (half - (a + b) / 2), y, v + depth / 2 - .06, b - a, height, depth, material, tint)
  }
  const edge = half - start
  band(-.28, edge, .618, 1.236, .42, kit.stone, sand)
  band(-.38, edge, 1.24, .14, .54, sand)
  band(0, edge, 1.99, 1.42, .38, clay, 0xe1b29e)
  for (const [a,b] of [[-.44,2.19], [4,6.49]]) {
    const bottom = a < 0 ? 1.31 : 2.7
    band(a,b, (bottom + 11.97) / 2,11.97 - bottom, a < 0 ? .49 : .21, pane, 0x8396a2)
    for (let i = 1; i < 9; i++) {
      const y = 1.29 + i * 1.18
      if (y > bottom) band(a,b,y,.065,a < 0 ? .58 : .3, dark)
    }
  }
  band(2.18,4,7.31,9.29,.93,clay)
  band(-.45,-.365,6.63,10.7,.55,dark)
  band(6.48,edge,7.31,9.29,.85,clay)
  band(2.15,edge,2.72,.145,1.02,0xc77a58)
}

function elevation(f, width, v, centres, materials) {
  const { block, solid } = f
  const { clay, pane } = materials
  const half = width / 2, field = centres.at(-1) + pitch / 2
  for (const sign of [-1,1]) corner(f, sign, half, field, v, materials)
  for (const u of centres) {
    arcade(f, u, v, materials)
    block(u, 8, v + .038, 5.19, 7.93, .05, pane, 0x96b0ba)
    // Each blade ends on the arch extrados, leaving a real dark recess.
    for (let i = -3; i < 3; i++) {
      const x = (i + .5) * pitch / 6
      const foot = spring + Math.sqrt(radius ** 2 - x ** 2) - .09
      block(u + x, (foot + 11.77) / 2, v + .192, .29, 11.77 - foot, .395, clay)
    }
    block(u, 11.45, v + .28, pitch, .8, .57, clay)
    block(u, 4.56, v + .116, pitch, .32, .13, 0x753d2d)
  }
  // Keep collisions flush with the deepest trim, never across the vestibule.
  const gap = centres[centres.length / 2] - pitch / 2
  if (gap === 0) solid(0, v + .31, width, .86, 12)
  else for (const s of [-1, 1]) solid(s * (half + gap) / 2, v + .31, half - gap, .86, 12)
}

export function buildDiningHall(b, side) {
  const front = side(0), { block, kit } = front
  const m = surfaces(kit)
  const { w, d } = b
  block(0, 7.98, 0, w, 8, d, m.pane, 0x8394a1)
  block(0, 11.92, 0, w + 1.77, .35, d + 1.77, m.clay)
  block(0, 12.11, 0, w + 1.32, .11, d + 1.32, 0x743a2e)
  for (let i = 0; i < 4; i++) {
    block(0, 12.27 + i * .208, 0, w - i * .42, .21, d - i * .42, 0xb7664b)
    elevation(side(i), i % 2 ? d : w, (i % 2 ? w : d) / 2, bays(i % 2, i === 0), m)
  }
  block(0, 13, 0, w - 2.1, .06, d - 2.1, 0x65443d)
  for (const s of [-1,1]) {
    block(s * 2.71, 6.02, d / 2 + .34, .39, 12, .72, m.clay)
    front.solid(s * 2.71, d / 2 + .34, .39, .72, 12)
  }
  block(0, 4.14, d / 2 + .91, 6.16, .19, 2.01, dark)
  block(0, 11.45, d / 2 + .28, 5.8, .8, .57, m.clay)
  for (let i = -2; i <= 2; i++) {
    block(i * 1.078, 8, d / 2 + .192, .29, 7.52, .395, m.clay)
  }
  // Keep the map number on the broad end pier facing the student square.
  // The automatic door already carries its own bilingual entrance sign.
  const end = side(3)
  const corner = d / 2 - 9.05
  end.block(-corner, 4.16, w / 2 + .89, 4.63, 1.31, .12, dark)
  end.poster(-corner, 4.16, w / 2 + .957, 4.55, 1.23, buildingPanel(b))
}
