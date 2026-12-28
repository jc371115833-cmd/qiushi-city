// Shared by collision, camera, traffic and the 3D rigs. Metres in body space.
export type RideKind = 'bike' | 'scooter' | 'shuttle' | 'coupe' | 'patrol' | 'van' | 'board' | 'fork'
export interface VehicleSpec {
  /** Nominal body dimensions, excluding mirrors. */
  width: number
  length: number
  height: number
  /** Surface of the driver's saddle or the standing area of the longboard. */
  seat: [number, number, number]
}

export const vehicleSpecs: Record<RideKind, VehicleSpec> = {
  fork:    { width: 1.264, length: 3.52, height: 2.316, seat: [0, .925, -.602] },
  bike:    { width: .65, length: 1.73, height: 1.10, seat: [0, .90, -.21] },
  scooter: { width: .72, length: 1.69, height: 1.23, seat: [0, .77, -.15] },
  shuttle: { width: 1.52, length: 5.09, height: 2.09, seat: [.37, .87, 1.34] },
  coupe:   { width: 1.84, length: 4.34, height: 1.44, seat: [.39, .42, -.17] },
  patrol:  { width: 1.52, length: 3.17, height: 2.19, seat: [.36, .82, .45] },
  van:     { width: 1.66, length: 4.07, height: 1.89, seat: [.39, .77, .86] },
  board:   { width: .26, length: 1.02, height: .15, seat: [0, .105, 0] },
}
