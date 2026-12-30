export const WALK = {
  speed: 4.84, sprint: 8.24, dash: 15.5, indoor: 3, turn: 14.2, slopeSpan: 1.24,
  jumpImpulse: 5.96, gravity: 15.8, jumpLock: 0.23, settle: 0.2,
} as const

interface Point { x: number, y: number, z: number }
type Height = (x: number, z: number, previousY: number) => number

/** Sine of the grade under the footprint. Do not sample a different floor at a crossing. */
export function incline(p: Point, yaw: number, height: Height, halfSpan: number = WALK.slopeSpan) {
  const dx = Math.sin(yaw) * halfSpan, dz = -Math.cos(yaw) * halfSpan
  const rise = height(p.x + dx, p.z + dz, p.y) - height(p.x - dx, p.z - dz, p.y)
  return Math.abs(rise) < halfSpan * 1.3 ? rise / Math.hypot(2 * halfSpan, rise) : 0
}

/** Metres per second. A map can cap indoor speed or override it for a sprint activity. */
export function walkSpeed(fast: boolean, grade: number, base: number = fast ? WALK.sprint : WALK.speed) {
  return base * Math.max(0.56, Math.min(1.118, 1 - grade * (grade > 0 ? 1.41 : 0.83)))
}

export function strideBlend(input: number, airborne: boolean, dt: number) {
  return 1 - Math.exp(-(airborne ? 3.8 : input > 0.01 ? 13 : 16.5) * dt)
}

export function jumpRise(velocity: number, dt: number) {
  return (velocity - 0.5 * WALK.gravity * dt) * dt
}

/** Resolve a ground-relative stride from the camera yaw. Campuses still own
 * surfaces, indoor speed limits, animation and collision geometry. */
export function walkStep(
  vx: number, vz: number, x: number, forward: number, yaw: number,
  fast: boolean, airborne: boolean, dt: number,
  slope?: (dir: number) => number, scale = 1, dash = false,
) {
  const input = Math.min(1, Math.hypot(x, forward))
  const dir = yaw + Math.atan2(x, forward)
  const hill = !dash && slope && !airborne && input > .01 ? slope(dir) : 0
  const maxSpeed = dash ? WALK.dash : walkSpeed(fast, hill) * scale
  const speed = input * maxSpeed
  const blend = strideBlend(input, airborne, dt)
  vx += (Math.sin(dir) * speed - vx) * blend
  vz += (-Math.cos(dir) * speed - vz) * blend
  if (vx * vx + vz * vz < .04 ** 2) vx = vz = 0
  return { vx, vz, dir, speed: Math.hypot(vx, vz), maxSpeed }
}

/** A wall removes the blocked component. Separation from other bodies must
 * not accelerate the walker or pull them backwards after releasing input. */
export function clipStride(vx: number, vz: number, dx: number, dz: number, dt: number) {
  if (dt <= 0) return { vx, vz }
  return { vx: clip(vx, dx / dt), vz: clip(vz, dz / dt) }
}

function clip(speed: number, actual: number) {
  if (Math.abs(speed - actual) < 1e-8) return speed
  if (speed * actual <= 0) return 0
  return Math.abs(actual) < Math.abs(speed) ? actual : speed
}
