import { huajiachi } from './huajiachi.js'
import { prepareCampus } from '../../../engine/scene/campus.js'

export const campus = prepareCampus(huajiachi)
export const { stops } = campus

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
