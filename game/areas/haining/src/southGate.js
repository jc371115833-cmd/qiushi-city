// Front elevation traced in proportions from UAD's published south view.
// Campus11 drawing units. Keep the south approach and all five passages on
// the survey grid. The keystones, fluting and depth are pictorial estimates.
export const southGate = { x: 307, z: 548, lampX: 9.95, lampZ: 6.46, inscriptionY: 5.06, inscriptionZ: 549.97 }
const limestone = 0xe4d9c7, warm = 0xd3c3ae, edge = 0xf1e9db, joint = 0xaa9882
const brick = 0xa35840, iron = 0x273036
const spring = 1.37, wall = 1.4, lintel = 4.57
const bays = [
  { offset: 0, radius: 2.73, rise: 1.88 },
  { offset: 7.02, radius: 2.095, rise: 1.68 },
  { offset: 12.83, radius: 1.745, rise: 1.31 },
]
const columns = [3.9, 10.24, 15.85]
const { x: axis, z } = southGate

// The follow camera can rise into the curved soffit even with its feet
// clear of a pier. Use the same profiles as the stone bands in the model.
export function gateCeiling(x, y, depth) {
  const u = Math.abs(x - axis), d = Math.abs(depth - z)
  if (u > 17.2 || d > 2.28 || y < spring - 0.1 || y > 5.95) return false
  if (y >= lintel - 0.1) return true
  if (d > 1.65) return false
  for (const { offset, radius, rise } of bays) {
    const ratio = (u - offset) / radius
    if (Math.abs(ratio) < 1) return y + 0.1 >= spring + rise * Math.sqrt(1 - ratio * ratio)
  }
  return true
}

// Render the inside of each arch and its two dressed faces from the same
// ellipse. The masonry between neighbouring arches is a single solid pier.
function arch({ q, box }, x, { radius, rise }) {
  const count = 32
  function at(i, inset, depth) {
    const t = i * Math.PI / count
    return [x + (radius + inset) * Math.cos(t), spring + (rise + inset) * Math.sin(t), z + depth]
  }
  for (let i = 0; i < count; i++) {
    const j = i + 1
    const tint = [limestone, 0xddd1bf, 0xe5d9c4, 0xe8ddca][(i >> 1) % 4]
    q(at(i, 0, -wall), at(j, 0, -wall), at(j, 0, wall), at(i, 0, wall), tint)
    for (const sign of [-1, 1]) {
      const a = at(i, 0, sign * wall), b = at(j, 0, sign * wall)
      q(a, b, [b[0], lintel, b[2]], [a[0], lintel, a[2]], brick, 1)
      function band(inner, outer, from, to, color) {
        q(at(i, inner, sign * from), at(j, inner, sign * from),
          at(j, outer, sign * to), at(i, outer, sign * to), color)
      }
      band(0, 0, wall, 1.52, warm)
      band(0, 0.048, 1.52, 1.55, edge)
      band(0.048, 0.09, 1.55, 1.47, warm)
      band(0.09, 0.255, 1.47, 1.49, tint)
      band(0.255, 0.283, 1.49, 1.52, edge)
      band(0.283, 0.308, 1.52, wall, joint)
    }
  }
  for (const sign of [-1, 1]) {
    const reveal = x + sign * (radius - 0.006)
    q([reveal, 0, z - wall], [reveal, 0, z + wall], [reveal, spring, z + wall],
      [reveal, spring, z - wall], limestone)
    const y = spring + rise
    box(x, z + sign * 1.54, 0.32, 0.26, y - 0.08, 0.53, limestone, 0, 1.9, 1)
    box(x, z + sign * 1.55, 0.66, 0.31, y + 0.45, 0.064, edge)
    // Small inset lozenge on the projecting keystone.
    const p = (u, v) => [x + u, y + 0.244 + v, z + sign * 1.675]
    q(p(-0.122, 0), p(0, 0.108), p(0.122, 0), p(0, -0.108), joint)
    for (const side of [-1, 1]) {
      const jamb = x + side * (radius + 0.135)
      box(jamb, z + sign * 1.44, 0.27, 0.16, 0, spring, limestone)
      box(jamb, z + sign * 1.46, 0.31, 0.22, spring - 0.085, 0.085, edge)
    }
  }
}

function colonnade({ box, disc }, x, side) {
  const front = z + side * 1.595
  // Two slender shafts share a stone plinth and have separate capitals.
  box(x, front, 1.68, 0.98, 0, 0.22, warm)
  box(x, front, 1.57, 0.89, 0.22, 0.56, limestone)
  box(x, front, 1.71, 1.01, 0.78, 0.12, edge)
  box(x, front, 1.6, 0.9, 0.9, 0.07, warm)
  for (const dx of [-0.328, 0.328]) {
    const X = x + dx
    const ring = (y, r, h, tint, taper = 1) => disc(X, front, r, r, y, h, tint, taper, 16)
    ring(0.97, 0.304, 0.127, edge, 0.87)
    ring(1.097, 0.25, 3.09, limestone, 0.871)
    ring(4.187, 0.228, 0.084, warm, 1.13)
    ring(4.271, 0.248, 0.137, edge, 1.16)
    box(X, front, 0.609, 0.61, 4.408, 0.162, limestone)
  }
}

function cornice({ box, q }, x, width, height, middle) {
  const depth = middle ? 3.92 : 3.69
  const course = (y, h, extra, color) => box(x, z, width + (y > lintel ? extra : 0), depth + extra, y, h, color)
  const low = lintel - 0.01, left = x - width / 2, right = x + width / 2, lip = depth / 2 + 0.049
  q([left, low, z - lip], [right, low, z - lip], [right, low, z + lip], [left, low, z + lip], warm)
  course(lintel - 0.01, 0.124, 0.099, edge)
  course(lintel + 0.114, height - lintel - 0.475, 0, limestone)
  course(height - 0.361, 0.1, 0.12, warm)
  course(height - 0.261, 0.075, 0.235, edge)
  course(height - 0.186, 0.1, 0.362, limestone)
  course(height - 0.086, 0.086, 0.47, 0xbcb1a0)
  // Recessed vertical grooves divide the pale frieze. Leave the four
  // calligraphic letters centred on an uninterrupted field.
  const n = middle ? 10 : 5
  for (let i = 1; i < n; i++) {
    const u = (i / n - 0.5) * width
    if (middle && Math.abs(u) < 2.55) continue
    for (const side of [-1, 1]) {
      const v = z + side * (depth * 0.5 + 0.004)
      for (const dx of [-0.077, 0, 0.077]) box(x + u + dx, v, 0.033, 0.019, 4.77, 0.29, joint)
    }
  }
}

export function gateLamps({ box, disc, lamps }) {
  for (const side of [-1, 1]) {
    const x = axis + side * southGate.lampX, v = z + southGate.lampZ
    disc(x, v, 0.117, 0.117, 0.055, 0.34, iron, 0.78, 10)
    disc(x, v, 0.053, 0.053, 0.395, 2.75, iron, 0.74, 10)
    box(x, v, 1.01, 0.066, 2.989, 0.065, iron)
    for (const d of [-0.426, 0.426]) {
      const X = x + d
      lamps.push([X, v, 3.303])
      disc(X, v, 0.122, 0.122, 3.05, 0.089, iron, 1.28, 6)
      disc(X, v, 0.137, 0.137, 3.139, 0.327, 0xf4ead7, 1.2, 6, 10)
      disc(X, v, 0.211, 0.211, 3.466, 0.157, iron, 0.13, 6)
      for (let k = 0; k < 6; k++) {
        const a = k * Math.PI / 3
        box(X + Math.cos(a) * 0.15, v + Math.sin(a) * 0.15, 0.019, 0.019, 3.128, 0.342, iron)
      }
    }
    // Pair of waste bins on the outside of the lamp, clear of the path.
    for (const d of [0.54, 0.87]) {
      const X = x + side * d
      box(X, v, 0.3, 0.267, 0.09, 0.41, 0x793d2c)
      box(X, v, 0.32, 0.29, 0.5, 0.072, iron)
      box(X, v + 0.136, 0.167, 0.012, 0.25, 0.133, d < 0.7 ? 0x477882 : 0xaeb5a0)
    }
  }
}

export function buildSouthGate(parts) {
  const { box } = parts
  arch(parts, axis, bays[0])
  for (const sign of [-1, 1]) {
    let left = bays[0].radius
    for (const bay of bays.slice(1)) {
      const right = bay.offset - bay.radius
      box(axis + sign * (left + right) / 2, z, right - left, 2 * wall, 0, lintel, brick, 1)
      arch(parts, axis + sign * bay.offset, bay)
      left = bay.offset + bay.radius
    }
    const end = 16.51
    box(axis + sign * (left + end) / 2, z, end - left, 2 * wall, 0, lintel, brick, 1)
    for (const u of columns) for (const side of [-1, 1]) colonnade(parts, axis + sign * u, side)
    cornice(parts, axis + sign * 14.05, 5.56, 5.66, false)
  }
  cornice(parts, axis, 22.54, 5.85, true)
}
