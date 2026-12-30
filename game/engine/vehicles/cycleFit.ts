// Metres in the vehicle frame. The handlebars turn about the steering stem,
// so their grip centres are relative to that pivot, not to the front axle.
export const wheelRadius = { bike: .331, scooter: .23, board: .036 } as const
export const crank = { y: .297, z: -.065, radius: .166, pedalX: .163 } as const
export const handlebar = {
  bike: { pivot: .438, gripX: .253, gripY: 1.078, gripZ: -.147 },
  scooter: { pivot: .462, gripX: .262, gripY: 1.019, gripZ: -.118 },
} as const
