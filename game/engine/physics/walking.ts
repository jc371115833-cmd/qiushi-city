export const WALK = {
  speed: 4.84, sprint: 8.24, turn: 14.2, slopeSpan: 1.24,
  jumpImpulse: 5.96, gravity: 15.8, jumpLock: 0.23,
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
