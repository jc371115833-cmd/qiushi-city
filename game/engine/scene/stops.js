import { undergroundStop } from './stopLevel.js'

// Keep sadlywo's original 12 m visit radius. Overlapping stops award only
// the nearest destination, with array order breaking ties as in old saves.
export function stopLookup(stops, below = (_x, _z, y) => undergroundStop(y)) {
  return function nearbyStop(x, z, y) {
    let nearest = -1, distance = 12 ** 2
    for (let i = 0; i < stops.length; i++) {
      const [, u, v, , height] = stops[i]
      if (y !== undefined && undergroundStop(height) && !below(x, z, y)) continue
      const d = (x - u) ** 2 + (z - v) ** 2
      if (d < distance) {
        nearest = i
        distance = d
      }
    }
    return nearest
  }
}
