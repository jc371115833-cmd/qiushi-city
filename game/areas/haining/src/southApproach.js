import { southGate } from './southGate.js'
import { lakeFinish } from './bridge.js'

// Campus11 units. The UAD overhead puts the north edge of Haizhou East
// Road about 1.25 gate widths south of the arches. Outside the walkable
// area only the broad layout is surveyed. Details are scenic estimates.
const { x: axis } = southGate
const iron = 0x384047, granite = 0xb3ab9e, pale = 0xe1d8c6
const lawn = 0x7a914f, water = 0x428492, light = 0xffedbe

export function laneOffset(z) {
  return 7.02 + 9 * ((z - 555) / 50) ** 2 + 2.8 * (Math.max(0, z - 567) / 24) ** 2
}

function causeway({ box, q, flat, strip, stone }, lamps) {
  // Widen the narrow channel beside the central crossing. Keep the
  // existing mouths and the southeast birdwatching bank upstream.
  const bank = [[234, 566.5], [249, 570], [272, 568], [292, 566.6], [338, 566.6]]
  for (let i = 1; i < bank.length; i++) {
    const [a, b] = bank[i - 1], [x, z] = bank[i]
    q([a, 0.007, b], [x, 0.007, z], [x, 0.007, 584.6], [a, 0.007, 584.6], water, 4)
  }
  const edge = (side, z) => [axis + side * (laneOffset(z) + 4.6), 0.026, z]
  for (let z = 566; z < 585; z++) q(edge(-1, z), edge(1, z), edge(1, z + 1), edge(-1, z + 1), lawn, 3)
  flat(axis, 584, 18.1, 2.35, 0.055, stone, 9)
  flat(axis, 583.18, 17.8, 0.15, 0.06, pale)
  for (const s of [-1, 1]) {
    const row = Array.from({ length: 13 }, (_, i) => {
      const z = 566.4 + i * 1.52
      return [axis + s * (laneOffset(z) + 4.43), z]
    })
    strip(row, 0.28, 0.17, granite)
    strip(row, 0.18, 0.57, pale)
    for (const [i, [x, z]] of row.entries()) {
      box(x, z, 0.21, 0.21, 0, 0.65, granite)
      box(x, z, 0.25, 0.25, 0.65, 0.06, pale)
      if (!i) continue
      const [a, b] = row[i - 1]
      for (const [y, h, tint] of [[0, 0.17, granite], [0.33, 0.05, iron], [0.48, 0.09, pale]])
        q([a, y, b], [x, y, z], [x, y + h, z], [a, y + h, b], tint)
    }
    // Paired lanterns echo the black fixtures at the entrance, with a
    // simpler silhouette for the more distant span.
    for (const z of [572, 581.5]) {
      const x = axis + s * (laneOffset(z) + 2.68)
      box(x, z, 0.17, 0.17, 0, 0.43, iron, 0, 0.72)
      box(x, z, 0.08, 0.08, 0.43, 2.63, iron)
      box(x, z, 1.01, 0.075, 2.99, 0.075, iron)
      for (const d of [-0.426, 0.426]) {
        lamps.push([x + d, z, 3.24])
        box(x + d, z, 0.26, 0.26, 3.06, 0.36, light, 10, 1.17)
        box(x + d, z, 0.41, 0.41, 3.42, 0.18, iron, 0, 0.14)
        for (const u of [-0.13, 0.13]) box(x + d + u, z - 0.15, 0.031, 0.038, 3.05, 0.37, iron)
      }
    }
  }
}

function junction({ box, flat, strip, road, stone, white }, lamps) {
  // Both embankments sit above the original channel at the eastern end.
  flat(axis, 603, 964, 37, 0.023, lawn, 3)
  flat(axis, 600, 964, 22.8, 0.032, stone)
  flat(axis, 600, 964, 18, 0.058, road, 2)
  flat(axis, 588.5, 27.8, 7, 0.053, road, 2)
  // Let the far end disappear behind the park's tree line.
  const avenue = [[axis, 608], [axis, 765], [305, 783], [299, 801], [287, 823], [264, 855], [228, 900]]
  const lane = [[axis, 613], ...avenue.slice(1)]
  strip(avenue, 16.8, 0.028, stone)
  strip(avenue, 12.8, 0.045, road, 2)
  // Leave an opening opposite the existing western road ending at (172,593).
  flat(172, 596, 11, 11.5, 0.118, road, 2)
  for (const s of [-1, 1]) {
    const x = axis + s * 251
    flat(x, 600, 462, 1.7, 0.09, pale)
    flat(x, 600, 462, 1.43, 0.102, lawn, 3)
    for (const h of [-8.68, -6.66, -1.03, 1.03, 6.66, 8.68]) flat(x, 600 + h, 462, 0.09, 0.074, white)
    for (let d = 21; d < 275; d += 4.1)
      for (const h of [-4.77, -2.89, 2.89, 4.77]) flat(axis + s * d, 600 + h, 1.8, 0.088, 0.074, white)
    for (let z = 617; z < 765; z += 3.72) flat(axis + 3.14 * s, z, 0.085, 1.65, 0.062, white)
    // The four arms have different widths. Keep the median open at the
    // zebra crossings and leave a straight view down Langsheng Road.
    for (let i = -15; i <= 15; i++) flat(axis + 17.7 * s, 600 + i * 0.56, 2, 0.23, 0.076, white)
    for (let i = 0; i < 22; i++) flat(axis + s * (0.3 + i * 0.59), 588.6, 0.235, 1.68, 0.076, white)
    for (let i = 0; i < 11; i++) flat(axis + s * (0.3 + i * 0.56), 611, 0.235, 1.68, 0.076, white)
    strip(lane, 0.089, 0.061, 0xe9bb69, 0, s * 0.1)
    strip(lane, 0.089, 0.061, white, 0, s * 6.1)
    const pole = axis + 15.5 * s, z = 600 + 10.5 * s
    box(pole, z, 0.17, 0.17, 0, 3.63, iron, 0, 0.68)
    box(pole - s * 3.47, z, 7.08, 0.105, 3.45, 0.12, iron)
    box(pole - s * 6.45, z, 1.14, 0.24, 3.03, 0.43, 0x25272d)
    box(pole - s * 6.8, z - 0.13, 0.23, 0.04, 3.14, 0.23, 0xe94839)
    for (const u of [6.45, 6.1]) box(pole - s * u, z - 0.13, 0.23, 0.04, 3.14, 0.23, 0x444751)
    for (let i = 0; i < 8; i++) {
      const lamp = axis + s * (23 + 20 * i)
      box(lamp, 600, 0.145, 0.145, 0, 4.28, iron, 0, 0.46)
      box(lamp, 600, 0.09, 3.96, 4.19, 0.077, iron)
      for (const d of [-1.91, 1.91]) {
        box(lamp, 600 + d, 0.35, 0.68, 4.14, 0.11, light, 10)
        lamps.push([lamp, 600 + d, 4.17])
      }
    }
  }
}

// A wooded, open eastern skyline at Juan Lake contrasts with the stepped
// silhouettes west of the avenue. These blocks have no address or entrance.
function skyline({ q, box, strip, stone }) {
  const shore = [[338, 627], [367, 623], [421, 624], [478, 632], [527, 663], [544, 763],
    [496, 798], [388, 810], [334, 768], [325, 706], [323, 658], [326, 640], [338, 627]]
  const p = ([x, z]) => [x, 0.009, z]
  for (let i = 2; i < shore.length - 1; i += 2)
    q(p(shore[0]), p(shore[i - 1]), p(shore[i]), p(shore[i + 1]), water, 4)
  strip(shore, 1.65, 0.04, stone, 0, 1.63)
  for (const [x, z, w, floors] of [
    [152, 701, 19, 13], [178, 688, 14, 19], [196, 708, 14, 20], [218, 669, 12, 12],
    [234, 687, 13, 16], [253, 704, 11, 15], [269, 739, 13, 14], [283, 768, 12, 10],
  ]) {
    const h = floors * 1.51, wall = floors % 2 ? 0xc2bcb3 : 0xb4bcca
    box(x, z, w, 7, -0.12, h + 0.12, wall)
    box(x, z, w + 0.38, 7.3, h, 0.36, 0xe0d9c9)
    box(x + w * 0.22, z, w * 0.39, 4.25, h, 1.55, wall)
    for (let i = 1; i < floors; i++) {
      const y = 0.41 + i * 1.51
      const a = x - w * 0.46, b = x + w * 0.46, front = z - 3.54, side = x + w * 0.5 + 0.04
      q([a, y, front], [b, y, front], [b, y + 0.74, front], [a, y + 0.74, front], 0x748392)
      q([side, y, z - 2.6], [side, y, z + 2.6], [side, y + 0.74, z + 2.6], [side, y + 0.74, z - 2.6], 0x7d8791)
      for (const d of [-0.37, -0.11, 0.16, 0.39]) {
        if (Math.sin(x + i * 17 + d * z) < 0.48) continue
        const u = x + d * w, v = front - 0.052
        q([u - 0.49, y, v], [u + 0.49, y, v], [u + 0.49, y + 0.67, v], [u - 0.49, y + 0.67, v], light, lakeFinish.lantern)
      }
    }
    for (const d of [-0.26, 0.025, 0.28]) box(x + d * w, z - 3.75, w * 0.09, 0.9, 0, h + 0.7, wall)
  }
}

// Append only when instancing the existing outer-belt crowns. Separate
// these from the 1:1 on-campus tree/map/collision list and its random seed.
function plantStreet() {
  const trees = []
  const palette = [0x34563e, 0x627a46, 0x516a39, 0x7c893d, 0x486436, 0x3f6744]
  let seed = 718
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  function tree(x, z, size) {
    const height = size * (0.76 + rand() * 0.51)
    trees.push([x, z, height * (0.33 + rand() * 0.15), height, palette[Math.floor(rand() * palette.length)]])
  }
  for (const s of [-1, 1]) {
    for (let d = 20; d < 167; d += 2.85 + rand() * 2.2) {
      if (Math.abs(axis + d * s - 172) > 6) tree(axis + d * s, 586.5 + rand(), 3.72)
      tree(axis + d * s, 612.5 + rand(), 4.3)
      tree(axis + d * s, 618 + rand() * 2.1, 4.6)
    }
    for (let d = 0; d < 157; d += 3.47 + rand() * 2) {
      tree(axis + s * (9.2 + rand()), 616 + d, 4.58)
      tree(axis + s * (11.4 + 3.2 * rand()), 618 + d, 2.45)
    }
    for (let d = 0; d < 166; d += 5 + rand() * 1.6) {
      const x = axis + s * d
      if (x > 297 || x < 274) tree(x, 822 + rand() * 4, 7.2)
    }
    for (let d = 20; d < 66; d += 1.2 + rand() * 1.1) tree(axis + s * d, 585.3 + rand() * 0.66, 1.02)
  }
  for (let x = 302; x < 350; x += 1.5 + rand()) tree(x, 814 + rand() * 3.8, 3.6)
  return trees
}

export function buildSouthApproach(parts) {
  const lamps = []
  causeway(parts, lamps)
  junction(parts, lamps)
  skyline(parts)
  return { trees: plantStreet(), lamps }
}
