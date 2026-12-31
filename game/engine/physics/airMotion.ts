import type { FlightPlayer } from '../flight/flightSuit'

type Pilot = FlightPlayer & { clock?: number }

// Retain the start of the LAST completed tick, even on a slow render frame.
// A separate pose keeps interpolation out of collision, aiming and save data.
export class AirMotion {
  private previous?: Pilot

  reset() {
    this.previous = undefined
  }

  capture(p: Pilot) {
    if (this.previous) Object.assign(this.previous, p)
    else this.previous = { ...p }
  }

  sample<T extends Pilot>(p: T, alpha: number): T {
    const a = this.previous
    // A 300 km/h tick spans 1.39 m. Don't animate jumps to a new spawn.
    if (!a || p.grounded || Math.hypot(p.x - a.x, p.y - a.y, p.z - a.z) > 3) return p
    const pose = { ...p }
    for (const key of ['x','y','z','vx','vy','vz','speed','lean','tilt'] as const) {
      pose[key] = a[key] + (p[key] - a[key]) * alpha
    }
    const turn = p.yaw - a.yaw
    pose.yaw = a.yaw + Math.atan2(Math.sin(turn), Math.cos(turn)) * alpha
    if (a.air != null && p.air != null) pose.air = a.air + (p.air - a.air) * alpha
    if (a.clock != null && p.clock != null) pose.clock = a.clock + (p.clock - a.clock) * alpha
    return pose
  }
}
