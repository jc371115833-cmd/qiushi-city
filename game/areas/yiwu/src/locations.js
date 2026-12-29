import { yiwu } from './yiwu.js'
import { prepareCampus } from '../../../engine/scene/campus.js'

export const campus = prepareCampus(yiwu)
export const { stops } = campus

// Travel IDs and legacy links have different names for the same safe arrival.
export const anchors = { gate: 0, hall: 1, library: 2, tower: 3 }

export function nearbyStop(x, z) {
  let nearest = -1,
    distance = 12 ** 2
  for (let i = 0; i < stops.length; i++) {
    const [, u, v] = stops[i]
    const d = (x - u) ** 2 + (z - v) ** 2
    if (d < distance) {
      nearest = i
      distance = d
    }
  }
  return nearest
}
