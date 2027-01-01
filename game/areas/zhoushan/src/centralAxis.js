import { Color, ExtrudeGeometry, Shape, ShapeGeometry } from 'three'

// South-facing elevations from the UAD campus views. Dimensions are fitted
// to the walkable model. Keep the two gatehouse entrances in their old order.
const limestone = 0xf0ebe1
const iron = 0x303f49
const coping = 0xbfbab2
const sides = [-1, 1]

// The low, walkable approach ends before the shuttle loop at z=301.
// The back edge slips under the original stone planter at z=292.6.
export function gateLawn({ grouped, surfaces, grass, curb }) {
  function outline(inset) {
    const half = 13.25 - inset
    const front = 298.1 - inset
    const r = 1.65 - inset
    const shape = new Shape()
    shape.moveTo(-half, -292.1)
    shape.lineTo(half, -292.1)
    shape.lineTo(half, r - front)
    shape.quadraticCurveTo(half, -front, half - r, -front)
    shape.lineTo(r - half, -front)
    shape.quadraticCurveTo(-half, -front, -half, r - front)
    shape.closePath()
    return shape
  }
  const edge = new ExtrudeGeometry(outline(0), { depth: 0.12, bevelEnabled: false, curveSegments: 6 })
  edge.rotateX(-Math.PI / 2).translate(-3, 0.032, 0)
  const turf = new ShapeGeometry(outline(0.17), 6).rotateX(-Math.PI / 2).translate(-3, 0.163, 0)
  for (const [surface, material] of [[edge, curb], [turf, grass]]) {
    surfaces.add(surface)
    grouped(surface, material, false)
  }
}

// Blue and white rails divide the two outer footpaths from the drives.
// Keep the same lane centres, x=-20.7 and x=14.7, clear in both directions.
function laneDivider({ box, obstacle }, x) {
  const start = 292.8, length = 5.44
  const middle = start + length / 2
  for (let i = 0; i < 5; i++) {
    const z = start + i * length / 4
    box(x, 0.121, z, 0.38, 0.16, 0.37, 0x25436c)
    box(x, 0.556, z, 0.14, 0.78, 0.14, limestone)
    for (const y of [0.31, 0.757]) box(x, y, z, 0.15, 0.172, 0.15, 0x245baf)
    box(x, 0.949, z, 0.178, 0.065, 0.178, 0x244d89)
  }
  for (const y of [0.31, 0.757]) box(x, y, middle, 0.086, 0.081, length, limestone)
  obstacle(x, middle, 0.38, length + 0.37, 0, 0.98)
}

export function southGate(kit, register) {
  const { box, obstacle, cylinder, roof, brick, stone, sign } = kit
  for (const side of sides) {
    const pier = -3 + side * 14
    box(pier, 3.25, 288, 2.25, 6.5, 2.25, brick)
    obstacle(pier, 288, 2.6, 2.6, 0, 7)
    for (const [y, width, height, finish] of [
      [0.48, 2.88, 0.96, stone],
      [0.956, 2.91, 0.066, 0x7f776c],
      [1.11, 2.94, 0.23, limestone],
      [1.27, 2.52, 0.09, coping],
      [6.18, 2.42, 0.11, 0x795144],
      [6.36, 2.68, 0.27, limestone],
      [6.53, 2.49, 0.08, 0x80756f],
      [6.75, 2.78, 0.36, limestone],
      [6.98, 2.51, 0.11, 0xdfddd5],
    ]) box(pier, y, 288, width, height, width, finish)

    // Staggered brick courses and a recessed, inverted triangular inlay.
    for (let i = 0; i < 39; i++) {
      const y = 1.35 + i * 0.124
      box(pier, y, 288, 2.265, 0.014, 2.265, 0xe0c2a5, 0, undefined, false)
      for (let j = 0; j < 5; j++)
        box(pier - 1.04 + (j + (i % 2) / 2) * 0.449, y + 0.062, 289.13, 0.013, 0.113, 0.015, 0xdcb9a2, 0, undefined, false)
    }
    for (let i = 0; i < 8; i++)
      box(pier, 5.95 - i * 0.096, 289.16, 1.02 - i * 0.125, 0.098, 0.055, 0xc99654)

    const x = -3 + side * 24.6
    register(side < 0 ? '南门西门房' : '南门东门房', x, 288, 0, 5.5, 'gate', false, 3.3)
    box(x, 3.76, 288, 7.4, 0.22, 6.1, limestone)
    box(x, 3.94, 288, 6.8, 0.25, 5.5, brick)
    roof(x, 4.26, 288, 8.45, 7.5, 1.7)
    for (const s of sides) {
      const jamb = x + s * 2.61
      box(jamb, 1.93, 290.88, 0.36, 3.82, 0.54, limestone)
      box(jamb, 0.32, 290.89, 0.51, 0.64, 0.6, stone)
      box(jamb, 0.68, 290.9, 0.54, 0.08, 0.63, coping)
      box(jamb - s * 0.137, 2.07, 291.166, 0.036, 2.74, 0.057, 0xbcb3a4)
      box(x + s * 1.47, 1.94, 290.955, 0.075, 2.03, 0.09, iron)
      for (let j = 0; j < 15; j++)
        box(x + s * (0.17 + 0.26 * j), 3.892, 291.55, 0.108, 0.113, 0.42, 0x393740)
    }
    // Keep the projecting lintel above the bilingual gatehouse plaque.
    box(x, 3.74, 291, 5.62, 0.17, 0.39, limestone)
    box(x, 3.63, 291.091, 5.23, 0.051, 0.18, coping)
    // The folded gate fits behind the lane markers. Never span the drive.
    for (let i = 0; i < 14; i++) {
      const gx = x - side * (3.53 + 0.105 * i)
      box(gx, 1, 288, 0.052, 1.88, 0.29, i % 2 ? iron : 0x879398)
    }
    for (const y of [0.2, 1.86]) box(x - side * 4.2, y, 288, 1.7, 0.08, 0.37, 0x809099)
    obstacle(x - side * 4.2, 288, 1.7, 0.37, 0, 1.94)
    laneDivider(kit, -3 + side * 20.15)
    const bx = -3 + side * 15.5
    cylinder(bx, 0.43, 292.8, 0.095, 0.107, 0.84, iron, 12)
    cylinder(bx, 0.75, 292.8, 0.105, 0.106, 0.09, 0xf1d476, 12)
    obstacle(bx, 292.8, 0.21, 0.21, 0, 0.84)
  }

  // Nine individual pale slabs on a stepped backing. The lettering plane is
  // slightly forward of both the stone and the vertical reveals.
  box(-3, 0.13, 289.35, 27, 0.26, 6.5, coping)
  obstacle(-3, 289.35, 27, 6.5, 0, 0.94)
  obstacle(-3, 288.35, 26, 1.72, 0, 2.45)
  box(-3, 0.25, 291, 26, 0.23, 2.35, 0x5a743d)
  box(-3, 0.65, 288, 26, 1.3, 1.02, stone)
  box(-3, 1.32, 288.59, 20.4, 2.06, 0.76, 0x847c73)
  for (const s of sides) {
    box(-3 + 10.49 * s, 1.1, 288.34, 0.58, 1.96, 1.11, stone)
    box(-3 + 10.49 * s, 2.095, 288.34, 0.63, 0.064, 1.18, limestone)
  }
  const slab = 20.4 / 9
  const pale = new Color(1.42, 1.54, 1.74)
  const shaded = pale.clone().multiplyScalar(0.965)
  for (let i = -4; i <= 4; i++)
    box(-3 + i * slab, 1.32, 288.993, slab - 0.026, 2.04, 0.095, stone, 0, i % 2 ? pale : shaded)
  box(-3, 2.39, 288.64, 20.6, 0.13, 0.94, limestone)
  box(-3, 0.36, 289.07, 20.55, 0.21, 0.22, coping)
  sign('浙江大学', -3, 1.36, 289.075, 15.4, 1.7)
  for (const s of sides) {
    for (let i = 0; i < 6; i++)
      box(-3 + s * (13.4 - i * 0.42), 0.57, 292.53, 0.065, 0.68, 0.07, 0x6a7779)
    box(-3 + s * 12.35, 0.91, 292.53, 2.24, 0.057, 0.077, 0x939798)
  }
}

export function memorial({ box, obstacle, sign, stone }) {
  // Four shafts flank the central opening. Caps, outer lintels and relief
  // courses are above head height, leaving the original route unchanged.
  for (const s of sides) {
    const x = -4 + s * 5.65
    for (const z of [214, 216]) {
      box(x, 4.2, z, 0.81, 8.4, 0.87, limestone)
      obstacle(x, z, 0.81, 0.87, 0, 8.4)
      for (const y of [0.51, 1.02, 5.88, 6.83, 8.54])
        box(x, y, z, 0.96, 0.145, 1.01, coping)
      box(x, 9.07, z, 0.69, 1.05, 0.75, limestone)
      box(x, 9.64, z, 0.75, 0.09, 0.82, stone)
    }
    box(x, 8.09, 215, 1, 0.86, 4, limestone)
    box(x, 4.18, 216.44, 0.55, 4.91, 0.035, 0xcbc5b8)
    box(x, 4.18, 216.461, 0.44, 4.8, 0.031, limestone)
  }
  box(-4, 8.36, 215, 15, 0.65, 3.9, limestone)
  box(-4, 7.55, 216.1, 11.2, 1.02, 0.72, stone)
  sign('求是创新', -4, 7.56, 216.5, 5.75, 0.92)
  for (const y of [6.61, 8.4]) {
    box(-4, y, 216.12, 10.6, 0.64, 0.82, 0xd5d0c5)
    for (const s of sides) box(-4, y + s * 0.36, 216.14, 10.58, 0.1, 0.99, limestone)
    for (let i = -20; i <= 20; i++) {
      const t = i * Math.PI / 5
      box(-4 + i * 0.24, y + Math.sin(t) * 0.132, 216.576, 0.23, 0.17, 0.105, limestone)
    }
  }
}
