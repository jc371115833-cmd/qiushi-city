import { lakeFinish } from './bridge.js'

// Keep the Campus11 centre and inner door line. Local angles start at the
// lawn (+Z), so the bridge and the lower gallery are on the far half.
export const auditorium = { x: 307, z: 397, top: 10.78, stair: 17.85 }
export const glazing = { hallGlass: 17, hallUnlit: 18 }
const { x, z } = auditorium
// Leave a bicycle turning circle around the existing stop at (307, 416).
const pi = Math.PI, front = auditorium.stair, tread = 0.275, count = 20, landing = front - count * tread
const rails = [-0.72, -0.23, 0.23, 0.72].map(a => ({ a, u: Math.sin(a), v: Math.cos(a) }))
const point = (a, r, h) => [x + Math.sin(a) * r, h, z + Math.cos(a) * r]
const metal = 0x34373a, stone = 0xded6c7, shade = 0xb5ac9d, bronze = 0x55473b

// The stair fans out into the low shoreline steps on either side. Use the
// same profile at the vertices and under the player, including at the top.
function level(n, south) {
  const rise = Math.max(0, Math.min(1, (south - 0.07) / 0.49))
  return 0.1 + n * (0.014 + 0.091 * rise)
}

export function hallFloor(X, Z) {
  const dx = X - x, dz = Z - z
  if (dz <= 0 || dz > front || Math.abs(dx) > front) return -0.12
  const r = Math.hypot(dx, dz)
  if (r > front || r < 10) return -0.12
  return level(Math.min(count, Math.ceil((front - r) / tread)), dz / r)
}

// Keep the lawn entrance clear. The inclined supports are recessed below
// the drum but project far enough to meet a walker's head.
const support = i => i % 2 === 0 && i >= 4 && i <= 76
export function hallBlocked(X, Z, radius, cameraY = null) {
  const dx = X - x, dz = Z - z
  if (dz >= 0 && dz <= 12 && Math.abs(dx) <= 12) {
    const r = Math.hypot(dx, dz)
    if (r < 10.72 + radius) {
      const angle = Math.atan2(dx, dz), i = Math.round(angle * 20 / pi) * 2
      if (support(Math.abs(i)) && Math.abs(r * Math.sin(angle - i * pi / 40)) < radius + 0.085) {
        const y = cameraY ?? hallFloor(X, Z) + 0.94
        if (y >= 2.1 && y <= 3.61 && r <= 10.06 + (y - 2.2) * 0.64 / 1.3 + radius) return true
      }
    }
  }
  if (dz < 8 || dz > 19 || Math.abs(dx) > 13) return false
  for (const { u, v } of rails) {
    const along = Math.max(landing, Math.min(front, dx * u + dz * v))
    if ((dx - along * u) ** 2 + (dz - along * v) ** 2 > (radius + 0.025) ** 2) continue
    if (cameraY === null || cameraY < level((front - along) / tread, 1) + 0.62) return true
  }
  return false
}

export function hallCeiling(X, Y, Z) {
  if (Y < 1.8 || Y > auditorium.top || Math.abs(X - x) > 12.5 || Math.abs(Z - z) > 12.5) return false
  const r = Math.hypot(X - x, Z - z)
  if (Z <= z && Y < 2.31 && r < landing + 0.1) return true
  if (Y < 3.4) return r < 10.1
  return r < (Y > 9.55 ? 10.25 : 11.06 + (Y - 3.4) * 0.2)
}

// The flight solver uses oriented boxes. Crossing diameters approximate
// each floor without leaving invisible square corners in the colonnade.
export function hallAirspace(metres) {
  const boxes = []
  function tier(r, base, top) {
    const w = 2 * r * metres * Math.tan(pi / 32)
    for (let i = 0; i < 16; i++) {
      boxes.push({ x: x * metres, z: z * metres, rot: i * pi / 16, w, d: 2 * r * metres,
        base: base * metres, top: top * metres })
    }
  }
  tier(10, 0, 3.5)
  tier(11.47, 3.5, 6.25)
  tier(12.13, 6.25, 9.4)
  tier(10.2, 9.4, auditorium.top)
  // Chords of the north half only. A player on the south stair should
  // never hit a phantom canopy at the level of their own feet.
  for (let i = 0; i < 16; i++) {
    const angle = i * pi / 32, next = (i + 1) * pi / 32
    const a = landing * Math.sin(angle), b = landing * Math.sin(next)
    boxes.push({ x: x * metres, z: (z - (a + b) / 2) * metres,
      w: 2 * landing * Math.cos(angle) * metres, d: (b - a) * metres,
      base: 1.91 * metres, top: 2.2 * metres })
  }
  return boxes
}

// One section of a frustum. Equal radii give a wall, equal heights a ledge.
function band(q, a, b, r, y, R, Y, color, material = 0) {
  q(point(a, r, y), point(b, r, y), point(b, R, Y), point(a, R, Y), color, material)
}

function stairs(q) {
  const pieces = 64
  for (let i = 0; i < pieces; i++) {
    const a = pi * (i / pieces - 0.5), b = a + pi / pieces
    const edge = (angle, n, r) => point(angle, r, level(n, Math.cos(angle)))
    for (let n = 1; n <= count; n++) {
      const r = front - (n - 1) * tread, R = n === count ? 9.98 : r - tread
      const A = edge(a, n, r), B = edge(b, n, r)
      q(A, B, edge(b, n, R), edge(a, n, R), stone, lakeFinish.deck)
      q(A, B, edge(b, n - 1, r), edge(a, n - 1, r), n % 5 ? shade : 0x978d81)
    }
    band(q, a, b, front, 0, front, 0.1, shade)
  }
  for (const { a } of rails) {
    // Anchor each upright to the tread below it. The palm rail slopes
    // continuously across the flight, instead of following each riser.
    for (let n = 0; n <= count; n += 4) {
      const r = front - n * tread, h = level(n, 1)
      band(q, a - 0.0014, a + 0.0014, r, h, r, h + 0.51, metal)
      q(point(a, r - 0.02, h), point(a, r + 0.02, h),
        point(a, r + 0.02, h + 0.51), point(a, r - 0.02, h + 0.51), metal)
    }
    const at = (angle, n, h) => point(angle, front - n * tread, level(n, 1) + h)
    for (const h of [0.27, 0.51]) {
      band(q, a - 0.0016, a + 0.0016, front, 0.1 + h, landing, 2.2 + h, metal)
      q(at(a, 0, h), at(a, 0, h - 0.045), at(a, count, h - 0.045), at(a, count, h), metal)
    }
  }
}

function portico(box, disc, q) {
  for (const [r, y] of [[15.2, 0.025], [14.72, 0.142], [14.27, 0.258], [13.8, 0.37]])
    disc(x, z, r, r, 0, y, stone, 1, 80, lakeFinish.deck)
  disc(x, z, 10, 10, 0.37, 3.13, 0x344c59, 1, 80, glazing.hallGlass)
  for (let i = 0; i < 80; i++) {
    const a = i * pi / 40, b = a + pi / 40
    band(q, a - 0.003, a + 0.003, 10.015, 0.37, 10.015, 3.5, metal)
    band(q, a, b, 10.02, 3.12, 10.02, 3.17, metal)
    if (i % 40 < 3 || i % 40 >= 37) {
      const y = i > 20 && i < 60 ? 0.37 : 2.2
      const mid = (a + b) / 2
      band(q, mid - 0.0018, mid + 0.0018, 10.026, y, 10.026, y + 0.95, metal)
      band(q, a, b, 10.025, y, 10.025, y + 0.06, bronze)
      for (const t of [mid - 0.006, mid + 0.006]) {
        band(q, t - 0.0015, t + 0.0015, 10.055, y + 0.37, 10.055, y + 0.78, 0xc3a371)
      }
    }
    band(q, a, b, 10, 3.5, 10.92, 3.5, bronze)
    if (support(i)) band(q, a - 0.008, a + 0.008, 10.06, 2.2, 10.7, 3.5, metal)
    if (i < 20 || i >= 60) continue
    band(q, a, b, 10, 1.91, landing, 1.91, shade)
    band(q, a, b, landing, 1.91, landing, 2.2, stone)
    band(q, a, b, 10, 2.2, landing, 2.2, stone, lakeFinish.deck)
    band(q, a, b, 10.02, 1.51, 10.02, 1.56, metal)
    if (i % 2 === 0) band(q, a + 0.01, b - 0.01, 11.47, 1.901, 11.56, 1.901, stone, 10)
  }
  for (let i = 0; i <= 20; i++) {
    if (i === 10) continue // central double doors on the bridge axis
    const [X, , Z] = point(pi / 2 + i * pi / 20, 11, 0)
    box(X, Z, 0.53, 0.53, 0.35, 1.56, stone)
    box(X, Z, 0.57, 0.57, 1.81, 0.1, shade)
  }
  for (const a of [pi / 2, 3 * pi / 2])
    q(point(a, 10, 1.91), point(a, landing, 1.91), point(a, landing, 2.2), point(a, 10, 2.2), shade)
}

function drum(q, a, b, i) {
  const brick = 0x9f533e, inside = 0x764338, left = a + 0.018, right = b - 0.018
  const radius = h => 10.92 + (h - 3.5) * 0.2
  const wall = (s, t, y, Y) => band(q, s, t, radius(y), y, radius(Y), Y, brick, 1)
  wall(a, left, 3.5, 9.32)
  wall(right, b, 3.5, 9.32)
  for (let row = 0; row < 4; row++) {
    const base = 3.5 + row * 1.4, sill = base + 0.31, lintel = base + 1.39
    wall(left, right, base, sill)
    wall(left, right, lintel, base + 1.4)
    const r = radius(sill), R = radius(lintel), glass = r - 0.21
    // The glazing is plumb while the brick drum flares out. The deeper
    // shaded lintel stays readable even on mobile without shadow maps.
    for (const t of [left, right]) {
      q(point(t, r, sill), point(t, R, lintel), point(t, glass, lintel), point(t, glass, sill), inside)
    }
    band(q, left, right, r, sill, glass, sill, 0xa56a51)
    band(q, left, right, R, lintel, glass, lintel, 0x543c36)
    const lit = (i * 23 + row * 7 + i * row) % 9 < 5
    band(q, left, right, glass, sill, glass, lintel, 0x33434e, lit ? glazing.hallGlass : glazing.hallUnlit)
    band(q, left, right, glass + 0.01, sill + 0.77, glass + 0.01, sill + 0.81, metal)
  }
  wall(left, right, 9.1, 9.32)
  band(q, a, b, 10.8, 3.497, 10.89, 3.497, stone, 10)
  band(q, a, b, radius(9.32), 9.32, 12.13, 9.4, bronze)
}

function roof(q, a, b, i) {
  // Recessed screened plant deck and the slender outer railing.
  band(q, a, b, 12.13, 9.4, 11.9, 9.4, shade)
  band(q, a, b, 11.9, 9.4, 11.9, 9.26, bronze)
  band(q, a, a + 0.004, 11.92, 9.4, 11.92, 9.71, metal)
  band(q, a, b, 11.92, 9.68, 11.92, 9.72, metal)
  band(q, a, b, 10.14, 9.26, 10.14, 10.78, 0x303036)
  band(q, a, b, 10.14, 10.78, 9.5, 10.78, 0x696968)
  band(q, a, b, 9.5, 10.78, 9.5, 9.26, 0x3f4040)
  for (let j = 1; j <= 4; j++) {
    const h = 9.27 + j * 0.29
    band(q, a, b, 10.16, h, 10.19, h + 0.048, 0x626364)
  }
  if (i % 3 === 0) band(q, a, a + 0.008, 10.22, 9.26, 10.22, 10.78, metal)
}

export function buildAuditorium(box, disc, q) {
  portico(box, disc, q)
  stairs(q)
  const bays = 72
  for (let i = 0; i < bays; i++) {
    const a = i * 2 * pi / bays, b = (i + 1) * 2 * pi / bays
    drum(q, a, b, i)
    roof(q, a, b, i)
  }
  disc(x, z, 12, 12, 9.21, 0.05, 0x888783, 1, bays)
  for (const side of [-1, 1]) {
    for (let i = -2; i <= 2; i++) {
      const X = x + 2.35 * i, Z = z + side * 4.9
      box(X, Z, 2.1, 1.85, 9.26, 0.64, 0xbab5a9)
      disc(X, Z, 0.69, 0.69, 9.9, 0.06, metal, 1, 12)
    }
  }
}
