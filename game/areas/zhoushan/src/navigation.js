import { RouteNetwork } from '../../../engine/navigation/network'
import { bounds } from '../../../gameplay/navigation/campus'
import { B1, below, garageHeight, onRamp, sameLevel } from './garage.js'
import { inDonghai } from './donghai.js'
import { inNorthPlaza } from './northGate.js'
import { inside } from './grounds.js'
import { insideStadium } from './stadium.js'
import { trailPath } from './towerTrail.js'

export const islandFrame = { x: 72, z: 0, size: 1056 }

export function islandLand(data, x, z) {
  return inside(x, z, data.boundary) || inDonghai(x, z) || inNorthPlaza(x, z) ||
    (z >= 290 && z < 331 && x > -42 && x < 36)
}

// This southern extension also appears on the baked chart. Use the same
// approaches for guidance so the two sides of the gate remain distinct.
export const southRoads = [
  ...[-18, 12].map(x => ({ points: [[x, 324], [x, 387]], width: 10 })),
  { points: [[-65, 387], [101, 387], [101, 477], [-65, 477], [-65, 387]], width: 9 },
  { points: [[33, 387], [33, 477]], width: 9 },
]

const garage = (x, z) => x > 112 && x < 172 && z > 213 && z < 243

export function islandPinHeight(x, z, under) {
  if (onRamp(x, z)) return garageHeight(x, z)
  return under && garage(x, z) ? B1 : undefined
}

export function createIslandNetwork({ data, surfaceHeight, colliders, permitted }) {
  const above = (x, z) => permitted(x, z) && !onRamp(x, z) && !inside(x, z, data.water[0].points)
  return new RouteNetwork({
    ground: {
      bounds: bounds(islandFrame), walls: colliders, height: surfaceHeight,
      permitted: above, drivable: (x, z) => above(x, z) && !insideStadium(x, z, 0.16),
      solid: wall => sameLevel(wall, false),
      roads: [...data.roads, ...southRoads, { points: trailPath, width: 2.72, role: 'walk' }],
    },
    footway: trailPath,
    ramp: {
      below, contains: onRamp,
      upper: { x: 160, z: 275 }, lower: { x: 160, z: 241 },
      height: (x, z) => garageHeight(x, z, z < 243 ? B1 : 0) ?? surfaceHeight(x, z),
      underground: {
        bounds: { left: 110, right: 174, back: 211, front: 245 }, step: 1.25,
        underground: true, walls: colliders, height: () => B1, solid: wall => sameLevel(wall, true),
        permitted: garage, drivable: garage,
        roads: [{ points: [[160, 241], [160, 228], [114, 228]], width: 6 }],
      },
    },
  })
}
