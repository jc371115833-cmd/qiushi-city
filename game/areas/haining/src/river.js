// Survey units. Keep the wildlife, banks and collision mesh on the same
// southeast reach. Positive offsets point away from the campus.
export const bend = [439, 554, 480, 493]
export const poses = { still: '静候', dip: '探水', fly: '展翼' }
const dx = bend[2] - bend[0], dz = bend[3] - bend[1]
const length = Math.hypot(dx, dz)
export function riverside(along, across) {
  return {
    x: bend[0] + (dx * along - dz * across) / length,
    z: bend[1] + (dz * along + dx * across) / length,
  }
}

// These are clumps, not a continuous hedge. Keep sightlines through to
// the far bank, and leave the approach from the south gate open.
export function plantBanks(saplings, random) {
  for (const [from, to, bank, spacing] of [[5, 63, 7.1, 2.8], [0, 69, 12.5, 2.6],
    [-5, 76, 20, 3.9], [1, 6, -7.3, 2.3], [22, 52, -8.2, 3.2]]) {
    for (let s = from; s < to; s += spacing * (0.66 + random())) {
      const { x, z } = riverside(s, bank + random() * (bank < 0 ? -3.3 : 3.2))
      const h = (bank > 10 ? 4.9 : 3.25) * (0.7 + random() * 0.84)
      const tint = [0x405e39, 0x688242, 0x455739, 0x849547, 0x315538, 0x688453][Math.floor(random() * 6)]
      saplings.push([x, z, h * (0.27 + 0.19 * random()), h, tint])
    }
  }
}
