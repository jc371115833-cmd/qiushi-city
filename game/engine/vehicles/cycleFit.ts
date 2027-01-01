// Metres in the vehicle frame. The handlebars turn about the steering stem,
// so their grip centres are relative to that pivot, not to the front axle.
export const wheelRadius = { bike: .331, scooter: .23, board: .036 } as const
export const crank = { y: .297, z: -.065, radius: .166, pedalX: .163 } as const
export const handlebar = {
  bike: { pivot: .438, gripX: .253, gripY: 1.078, gripZ: -.147 },
  scooter: { pivot: .462, gripX: .262, gripY: 1.019, gripZ: -.118 },
} as const

// The same rider can be rooted at the ground or the saddle. Phase 0 means
// left pedal down. The optional offsets put a saddle-mounted rig in this frame.
export interface CycleMount {
  kind: string
  phase: number
  steer: number
  offsetY?: number
  offsetZ?: number
}

// Apply the same local rotation at the tyre contact line to both rider and frame.
// Parked bikes fall around a different pivot. Longboards retain their own stance.
export function ridingBank(vehicle?: {
  kind?: string, body?: { driven?: boolean, fallen?: boolean }, cycle?: { lean?: number }
} | null) {
  if (vehicle?.kind !== 'bike' && vehicle?.kind !== 'scooter') return 0
  // A camera may receive only the active wheel state, without a parking body.
  if (vehicle.body && (!vehicle.body.driven || vehicle.body.fallen)) return 0
  return vehicle.cycle?.lean ?? 0
}
