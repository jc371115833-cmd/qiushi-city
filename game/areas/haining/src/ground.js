import { bridgeHeight, railLimit } from './bridge.js'
import { gateCeiling, southGate } from './southGate.js'
import { auditorium, hallAirspace, hallBlocked, hallCeiling, hallFloor } from './auditorium.js'

// One sample every quarter drawing unit, approximately half a real metre.
// A zero cell means water. The visible paving, grass, crossings and bridge
// are also the walking surface, including bridges over the tributaries.
export const limits = { left: 113, right: 576, north: 120, south: 565 }
const { left, right, north, south } = limits
const density = 4
const cols = (right - left) * density + 1, rows = (south - north) * density + 1
const bin = (x, z) => (x >> 3) + (z >> 3) * 100

export function surfaceSamples(vertices) {
  const cells = new Uint8Array(rows * cols).fill(3)
  for (let i = 0; i < vertices.length; i += 15) {
    const y = vertices[i + 1]
    if (y < -0.11 || y > 0.38 || y !== vertices[i + 6] || y !== vertices[i + 11]) continue
    const x0 = (vertices[i] - left) * density, z0 = (vertices[i + 2] - north) * density
    const x1 = (vertices[i + 5] - left) * density, z1 = (vertices[i + 7] - north) * density
    const x2 = (vertices[i + 10] - left) * density, z2 = (vertices[i + 12] - north) * density
    const a = x1 - x0, b = z1 - z0, c = x2 - x0, d = z2 - z0
    const det = a * d - b * c
    if (Math.abs(det) < 1e-7) continue
    const xMin = Math.max(0, Math.ceil(Math.min(x0, x1, x2)))
    const xMax = Math.min(cols - 1, Math.floor(Math.max(x0, x1, x2)))
    const zMin = Math.max(0, Math.ceil(Math.min(z0, z1, z2)))
    const zMax = Math.min(rows - 1, Math.floor(Math.max(z0, z1, z2)))
    // At equal elevation prefer dry paving at the water's edge.
    const height = vertices[i + 4] === 4 ? 14 : 15 + Math.round(y * 100)
    for (let z = zMin; z <= zMax; z++) {
      const start = z * cols
      for (let x = xMin; x <= xMax; x++) {
        const index = start + x
        if (cells[index] >= height) continue
        const u = ((x - x0) * d - (z - z0) * c) / det
        if (u < -1e-6 || u > 1.000001) continue
        const v = ((z - z0) * a - (x - x0) * b) / det
        if (v >= -1e-6 && u + v <= 1.000001) cells[index] = height
      }
    }
  }
  for (let i = 0; i < cells.length; i++) if (cells[i] === 14) cells[i] = 0
  return cells
}

function deck(x, z) {
  const dx = Math.abs(x - 307)
  if (dx <= 2.2 && z >= 244.35 && z <= 388) {
    if (z <= 260) return 0.064 + 0.225 * (z - 244.35) / 15.65
    return bridgeHeight(z - 322)
  }
  if (dx > 2.2 && dx < 6.79 && Math.abs(z - 385) < 1.25) return 0.29 - (dx - 2.19) * 0.2 / 4.6
}

// Older pins may touch the wider south gate, its two forecourt lamps, the
// hall's rails or a riverside tree. Never persist the temporary projection.
export function pinLanding(pin, ground) {
  if (!pin || ![pin.x, pin.z, pin.yaw].every(Number.isFinite)) return
  if (ground.can(pin.x, pin.z)) return pin
  const x = Math.abs(pin.x - southGate.x), z = pin.z - southGate.z
  const pier = x < 17.1 && Math.abs(z) < 2.4
  const lamp = x > southGate.lampX - 0.45 && x < southGate.lampX + 1.35 && Math.abs(z - southGate.lampZ) < 0.5
  if (!pier && !lamp && !ground.riverTreeAt?.(pin.x, pin.z) && !hallBlocked(pin.x, pin.z, 0.2)) return
  for (let n = 1; n <= 32; n++) {
    const d = n / 20
    for (const [dx, dz] of [[d, 0], [-d, 0], [0, d], [0, -d]]) {
      if (ground.can(pin.x + dx, pin.z + dz)) return { ...pin, x: pin.x + dx, z: pin.z + dz }
    }
  }
}

// Flying may cross the lake and rooftops. Keep the surveyed land/bridge
// check for walking and auto-landing, in the original drawing units.
export function campusAirspace({ solids }, ground, metres, vehicles) {
  const colliders = []
  for (const { x, z, a, b, top, radial } of solids) {
    if (radial && x === auditorium.x && z === auditorium.z) continue
    colliders.push({ x: x * metres, z: z * metres, w: 2 * a * metres, d: 2 * b * metres, h: top * metres })
  }
  colliders.push(...vehicles)
  const overhangs = [...hallAirspace(metres), {
    x: southGate.x * metres, z: southGate.z * metres,
    w: 34.4 * metres, d: 4.56 * metres, base: 2.3 * metres, top: 5.95 * metres,
  }]
  return {
    colliders, overhangs,
    surfaceHeight: (x, z) => ground.height(x / metres, z / metres) * metres,
    permitted: (x, z) => ground.can(x / metres, z / metres),
    airspace: (x, z) => x >= left * metres && x <= right * metres && z >= north * metres && z <= south * metres,
  }
}

export function buildGround({ solids, vertices, cells = surfaceSamples(vertices) }) {
  const bins = new Map()
  for (const b of solids) {
    const first = Math.floor((b.x - b.a - 1) / 8), last = Math.floor((b.x + b.a + 1) / 8)
    for (let i = first; i <= last; i++) {
      for (let k = Math.floor((b.z - b.b - 1) / 8); k <= Math.floor((b.z + b.b + 1) / 8); k++) {
        const key = i + k * 100
        if (!bins.has(key)) bins.set(key, [])
        bins.get(key).push(b)
      }
    }
  }
  function sample(x, z) {
    if (!(x >= left && x <= right && z >= north && z <= south)) return 0
    return cells[Math.round((z - north) * density) * cols + Math.round((x - left) * density)]
  }
  function height(x, z) {
    const floor = (sample(x, z) - 15) / 100
    return Math.max(deck(x, z) ?? -0.12, floor, hallFloor(x, z))
  }
  function obstructed(x, z, radius, cameraY = null) {
    if (hallBlocked(x, z, radius, cameraY)) return true
    const group = bins.get(bin(x, z))
    if (!group) return false
    for (const b of group) {
      const dx = x - b.x, dz = z - b.z
      if (Math.abs(dx) > b.a + radius || Math.abs(dz) > b.b + radius) continue
      if (cameraY !== null && (cameraY > b.top + 0.1 || cameraY < b.y - 0.1)) continue
      if (b.radial && (dx / (b.a + radius)) ** 2 + (dz / (b.b + radius)) ** 2 > 1) continue
      return true
    }
    return false
  }
  function dry(x, z) {
    return sample(x, z) || deck(x, z) !== undefined
  }
  function can(x, z, r = 0.2) {
    if (!dry(x, z)) return false
    const dx = Math.abs(x - 307)
    if (Math.abs(z - 322) <= railLimit + r && dx >= 1.82 - r && dx <= 2.23 + r) return false
    if (obstructed(x, z, r)) return false
    return !!(dry(x - r, z) && dry(x + r, z) && dry(x, z - r) && dry(x, z + r))
  }
  function clear(a, b, r, test = can) {
    const dx = b.x - a.x, dz = b.z - a.z
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.18))
    for (let i = 0; i <= steps; i++) if (!test(a.x + i * dx / steps, a.z + i * dz / steps, r)) return false
    return true
  }
  // Side sliding is handled independently on each axis. A long frame never
  // jumps over a curb, a tree trunk or a narrow strip of lake.
  function move(p, dx, dz, r) {
    const count = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.12))
    for (let i = 0; i < count; i++) {
      if (can(p.x + dx / count, p.z, r)) p.x += dx / count
      if (can(p.x, p.z + dz / count, r)) p.z += dz / count
    }
  }
  // Check a third-person push-in in local units. Low walls and bridge rails
  // only shorten the view when the eye is below the top of the obstruction.
  function tether(from, to) {
    const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z
    const n = Math.ceil(Math.hypot(dx, dy, dz) / 0.09)
    for (let i = 1; i <= n; i++) {
      const t = i / n, x = from.x + dx * t, y = from.y + dy * t, z = from.z + dz * t
      const rail = Math.abs(z - 322) <= railLimit && Math.abs(Math.abs(x - 307) - 2) < 0.17
      if (gateCeiling(x, y, z) || hallCeiling(x, y, z) ||
        obstructed(x, z, 0.11, y) || y < height(x, z) + (rail ? 0.91 : 0.11)) return (i - 1) / n
    }
    return 1
  }
  const riverTreeAt = (x, z) => bins.get(bin(x, z))?.some(b =>
    b.riverTree && Math.abs(x - b.x) <= b.a + 0.2 && Math.abs(z - b.z) <= b.b + 0.2)
  return { height, dry, can, clear, move, tether, riverTreeAt }
}
