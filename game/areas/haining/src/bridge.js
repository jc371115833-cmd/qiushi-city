// Local coordinates. Keep the walking surface, handrails and lanterns on
// the same profile as the pedestrian solver and the cross-lake sightline.
export const bridgeHeight = (offset) => 0.29 + 5.1 * Math.max(0, 1 - (offset / 50) ** 2)
// Nine flat panels at each end guard the raised approaches up to the
// dry cross-paths. Keep the camera and the pedestrian grid in agreement.
export const railLimit = 61.25
export const archCentres = Array.from({ length: 15 }, (_, i) => 322 + (i - 7) * 5.4)
export const lakeFinish = { deck: 11, vault: 12, dial: 13, indices: 14, lantern: 15, trim: 16 }

const stone = 0xc4bdb7, light = 0xe2dbd1, shade = 0xa69e97
const height = (z) => bridgeHeight(z - 322)

// The light strand and its reflection follow the same stones, including
// the two smaller openings at the ends of the bridge.
export function archProfile(z) {
  const h = 5.16 - 0.00209 * (z - 322) ** 2
  return { radius: h * 0.49, spring: h * 0.46, half: 1.95 }
}

function span(q, z) {
  const { radius, spring, half } = archProfile(z)
  // Follow the longitudinal curve at the top of each spandrel. Flat-topped
  // piers at the steeper end spans would poke up through the sloping deck.
  const edge = (x, u) => [x, height(u) - 0.075, u]
  const point = (x, k, r = radius) => {
    const angle = Math.PI * k / 18
    return [x, spring + r * Math.sin(angle), z + r * Math.cos(angle)]
  }
  for (let k = 0; k < 18; k++) {
    const a = 307 - half, b = 307 + half
    q(point(a, k), point(b, k), point(b, k + 1), point(a, k + 1), stone, lakeFinish.vault)
    for (const side of [-1, 1]) {
      const x = 307 + side * half
      const p = point(x, k), t = point(x, k + 1)
      q(p, t, edge(x, t[2]), edge(x, p[2]), stone)
      const band = x + side * 0.014
      q(point(band, k), point(band, k + 1), point(band, k + 1, radius + 0.13),
        point(band, k, radius + 0.13), k % 2 ? 0xd5cec5 : light, lakeFinish.trim)
    }
  }
  for (const end of [-1, 1]) {
    const inner = z + end * radius, outer = z + end * 2.7
    const foot = (x) => [x, 0, inner], shoulder = (x) => [x, spring, inner]
    q(foot(305.05), foot(308.95), shoulder(308.95), shoulder(305.05), stone, lakeFinish.vault)
    for (const side of [-1, 1]) {
      const x = 307 + side * half
      q(foot(x), [x, 0, outer], edge(x, outer), edge(x, inner), stone)
      const trim = x + side * 0.014, jamb = inner + end * 0.13
      q(foot(trim), [trim, 0, jamb], [trim, spring, jamb], shoulder(trim), light, lakeFinish.trim)
      // Small recessed warm lights under each opening, batched with the
      // lamp bulbs. No per-pier point lights or extra shadow passes.
      const lamp = (d, y) => [x - side * d, y, inner - end * 0.012]
      q(lamp(0.06, 0.09), lamp(0.28, 0.09), lamp(0.28, 0.21), lamp(0.06, 0.21), light, 10)
    }
  }
}

function parapet(q, box, side) {
  const x = 307 + side * 2
  const p = (t, h, dx) => [x + side * dx, bridgeHeight(t) + h, 322 + t]
  function rail(t, base, top, width, colour) {
    const end = t + 1.25
    for (const w of [-width, width]) q(p(t, base, w), p(t, top, w), p(end, top, w), p(end, base, w), colour)
    q(p(t, top, -width), p(t, top, width), p(end, top, width), p(end, top, -width), light)
  }
  for (let t = -railLimit; t <= railLimit; t += 1.25) {
    const z = 322 + t, y = bridgeHeight(t)
    box(x, z, 0.175, 0.175, y - 0.025, 0.712, stone)
    box(x, z, 0.197, 0.197, y + 0.675, 0.036, shade)
    box(x, z, 0.211, 0.211, y + 0.711, 0.144, light, 0, 0.94)
    if (t === railLimit) break
    rail(t, 0, 0.092, 0.105, stone)
    rail(t, 0.092, 0.38, 0.06, stone)
    rail(t, 0.533, 0.632, 0.073, light)
    box(x, z + 0.625, 0.079, 0.079, bridgeHeight(t + 0.625) + 0.374, 0.165, light)
    // Recessed rectangular stone panels, inset on both sides.
    for (const sign of [-1, 1]) for (const d of [0.118, 0.655]) {
      const a = t + d, b = a + 0.479
      const r = (u, h, inset) => p(u, h, sign * inset)
      q(r(a, 0.137, 0.065), r(a, 0.332, 0.065), r(b, 0.332, 0.065), r(b, 0.137, 0.065), shade)
      q(r(a + 0.017, 0.154, 0.071), r(a + 0.017, 0.316, 0.071),
        r(b - 0.017, 0.316, 0.071), r(b - 0.017, 0.154, 0.071), 0xcfc8c2)
    }
  }
}

export function buildBridge(q, box) {
  for (const z of archCentres) span(q, z)
  const p = (x, t, h) => [307 + x, bridgeHeight(t) + h, 322 + t]
  for (let i = -50; i < 50; i++) {
    q(p(-2.2, i, 0), p(2.2, i, 0), p(2.2, i + 1, 0), p(-2.2, i + 1, 0), stone, lakeFinish.deck)
    for (const side of [-1, 1]) {
      const x = side * 2.2
      const apron = i < -40 || i >= 40
      const bottom = (t) => apron ? [307 + side * 1.95, 0, 322 + t] : p(x, t, -0.17)
      q(p(x, i, 0), p(x, i + 1, 0), bottom(i + 1), bottom(i), stone)
      if (!apron) q(bottom(i), bottom(i + 1), p(side * 1.95, i + 1, -0.17), p(side * 1.95, i, -0.17), shade)
      const strip = (t, y) => p(x + side * 0.012, t, y)
      q(strip(i, -0.02), strip(i, -0.126), strip(i + 1, -0.126), strip(i + 1, -0.02), light, 10)
    }
    // Inlaid bronze strips alternate across the path. They are flush
    // decorations, not steps or new obstacles.
    if (i % 2 === 0) {
      const x = i % 4 ? 0.75 : -0.75
      const inset = (w, l, y, colour) =>
        q(p(x - w, i + 0.5 - l, y), p(x - w, i + 0.5 + l, y),
          p(x + w, i + 0.5 + l, y), p(x + w, i + 0.5 - l, y), colour)
      inset(0.42, 0.066, 0.006, 0x604c36)
      inset(0.403, 0.05, 0.009, 0xb29872)
    }
  }
  for (const side of [-1, 1]) parapet(q, box, side)
}
