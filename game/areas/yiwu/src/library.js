import { buildingPanel } from './wayfinding.js'

const porcelain = 0xf2efe8, frame = 0x283739, sill = 0x475b5e

// The college's lake rendering shows light fins spanning the lower floors.
// Keep the walkable lobby's original grid and line the high windows up with it.
function elevation({ block, solid, kit }, width, v, door) {
  const bays = 12
  const span = (width - .58) / bays
  const blind = [0xc1d0d2, 0x9eb1bb, 0x95b3be, 0x8aa6aa, 0xc0c4bd]
  for (let i = 0; i <= bays; i++) {
    const x = (i - bays / 2) * span
    const opening = door && i === bays / 2
    if (!opening) {
      block(x, 2.04, v + .09, .56, 4.08, .65, kit.stone, porcelain)
      block(x, .21, v + .105, .6, .42, .68, sill)
      solid(x, v + .09, .56, .65, 4.06)
    }
    const base = door && Math.abs(x) < 13 ? 4.48 : 4.04
    block(x, (base + 19.4) / 2, v + .16, .56, 19.4 - base, 1.22, porcelain)
    const top = (i / bays - .5) * (width - 3.52)
    block(top, 21.04, v - 1.7, .23, 2.34, .46, frame)
    if (i === bays) break
    const middle = x + span / 2
    // Each storey gets its own blinds and sky reflection from the shared atlas.
    for (let j = 0; j < 3; j++) {
      const y = 6.9 + j * 5
      block(middle, y, v - .21, span - .38, 4.86, .24, kit.glass, blind[(i * 3 + j) % blind.length])
    }
    block(middle, 11.85, v + .002, .105, 14.99, .2, frame)
    if (!door || Math.abs(middle) > 10.6) {
      block(middle, 2.03, v + .05, .105, 4.06, .13, frame)
      block(middle, .29, v + .09, span, .58, .21, sill)
      block(middle, 3.08, v + .04, span, .088, .15, frame)
    }
  }
  for (let j = 0; j < 3; j++) {
    const y = 4.29 + j * 5
    block(0, y, v - .03, width, .47, .43, sill)
    block(0, y + 3.94, v + .005, width, .107, .17, frame)
  }
}

function portico({ block, solid, poster, kit }, building, lamps) {
  const v = building.d / 2
  block(0, 4.26, v + 1.36, 26, .43, 3.54, porcelain)
  block(0, 4.46, v + 1.38, 26.12, .11, 3.62, frame)
  for (const s of [-1, 1]) {
    const x = s * 12.29
    block(x, 2.03, v + 2.26, .44, 4.06, .44, kit.stone, porcelain)
    block(x, .21, v + 2.26, .46, .42, .46, sill)
    solid(x, v + 2.26, .44, .44, 4.26)
  }
  for (let i = -2; i <= 2; i++) {
    block(i * 4.75, 4.022, v + 1.75, 3.68, .07, .205, frame)
    block(i * 4.75, 3.987, v + 1.75, 3.61, .04, .134, lamps)
  }
  // The bilingual marker is game signage. Seat its return on the canopy fascia.
  block(0, 4.93, v + 3.075, 8.92, 1.69, .33, frame)
  poster(0, 4.93, v + 3.255, 8.74, 1.52, buildingPanel(building))
}

export function buildLibrary(b, side, lamps) {
  const front = side(0)
  const { block, kit } = front
  const { w, d } = b
  block(0, 11.68, 0, w - .7, 15.36, d - .7, frame)
  block(0, 19.62, 0, w + 1.77, .68, d + 1.77, porcelain)
  block(0, 20.99, 0, w - 3.55, 2.3, d - 3.55, kit.glass, 0x98acb4)
  // Leave the passport's lit ribbon at y=22.52 (commons.js) in a dark reveal.
  block(0, 22.28, 0, w - .84, .39, d - 1.42, frame)
  block(0, 22.64, 0, w - .74, .135, d - 1.32, frame)
  block(0, 22.74, 0, 24.4, .3, 24.4, porcelain)
  block(0, 22.99, 0, 22.9, .28, 22.9, kit.glass)
  for (let i = -5; i <= 5; i++) block(i * 2.01, 23.21, 0, .17, .26, 22.6, sill)
  for (let i = 0; i < 4; i++)
    elevation(side(i), i % 2 ? d : w, (i % 2 ? w : d) / 2, i === 0)
  portico(front, b, lamps)
}
