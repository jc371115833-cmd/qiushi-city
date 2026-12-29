import { undergroundStop } from '../../../engine/scene/stopLevel.js'
import { below, garageSpawn } from './garage.js'
export const PIER = { x: 234.6, z: 229.82, yaw: 0, name: '皮划艇码头' }
// Approximate site on the western lawn at the foot of the tower hill.
export const STONE = { x: 30.8, z: 150.8, name: '大学精神石' }

// Display name, horizontal position in metres and heading in radians.
export const stops = [
  ['南门广场', -3, 319, 0],
  ['图书馆', 0, 74, 0],
  ['启真塔', 131, 153, -0.57],
  [PIER.name, PIER.x, PIER.z, PIER.yaw],
  ['教学楼', 257, 141, -0.63],
  ['体育场', 154.261, -104.783, 0.80685],
  ['学生宿舍', 52, -280, 0.49],
  ['知味馆', 43, -64, -0.18],
  ['海工楼', -72, 291, -0.57],
  ['东门', 433, 8, -1.57],
  ['篮球场', 260.591, -107.775, 0.00455],
  ['北门', 163.15, -321.43, -2.344],
  ['东海实验室', -3, 377, Math.PI],
  ['教育超市', 113.66, -298.04, -0.78598],
  garageSpawn,
  ['遵义北楼', -14.887, -399.482, 2.371394],
  ['校医院', -10.966, -407.334, -0.794871],
  [STONE.name, STONE.x - 5.45, STONE.z, Math.PI / 2],
]

// The hospital and Zunyi North are closer than the visit radius. A single
// position should only count toward its nearest destination.
export function nearbyStop(x, z, y) {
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

// Keep saved numeric spawn IDs stable as new destinations are appended.
export const starts = { tower: '启真塔', kayak: PIER.name, stone: STONE.name, hospital: '校医院', zunyi: '遵义北楼', library: '图书馆' }
