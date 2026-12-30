import { createTraffic as createFleet, driving as sharedDriving } from '../../../gameplay/roaming/traffic.js'
import { B1, garageBays, below, sameLevel, onRamp, grade } from './garage.js'
import { inDonghai } from './donghai.js'
import { inside } from './grounds.js'
import { insideStadium } from './stadium.js'
import { inNorthPlaza } from './northGate.js'

const PI = Math.PI
const white = 0xf6f6f3,
  silver = 0xb9c5c8,
  navy = 0x315575,
  red = 0xa63330,
  grey = 0x5b6972
const shuttle = ['bus', white]
const sedan = (paint) => ['sedan', paint]
const suv = (paint) => ['suv', paint]

// Lane centres are in the same XZ grid as the road strips. The plaza shuttle
// circulates outside the retractable gate, leaving both access lanes open.
const lines = [
  {
    name: '南门接驳',
    speed: 4.7,
    radius: 9,
    path: [
      [18, 301],
      [-24, 301],
      [-24, 326.55],
      [18, 326.55],
    ],
    fleet: [
      // Start past the bend so a direct launch cannot box in the shuttle.
      [0.425, ...shuttle],
      [0.615, ...sedan(navy)],
    ],
  },
  {
    name: '图书馆',
    speed: 5.1,
    radius: 7.9,
    path: [
      [15.9, 281.25],
      [14.95, 194],
      [14.6, 55.7],
      [-17.6, 55],
      [-17.45, 281.25],
    ],
    fleet: [
      [0.17, ...sedan(white)],
      [0.27, ...shuttle],
      [0.48, ...suv(grey)],
      [0.67, ...sedan(red)],
      [0.89, ...suv(white)],
    ],
  },
  {
    name: '海工楼',
    speed: 4.6,
    radius: 7.5,
    path: [
      [-22.05, 195.6],
      [-163.5, 197.5],
      [-164.5, 276.7],
      [-22.05, 276.9],
    ],
    fleet: [
      [0.13, ...suv(navy)],
      [0.53, ...sedan(silver)],
      [0.76, ...sedan(white)],
    ],
  },
  {
    name: '东门',
    speed: 5.4,
    radius: 8,
    path: [
      [128.5, -10.8],
      [278, -10.3],
      [391, -6.75],
      [400.4, -1],
      [399, 19],
      [127.8, 19.55],
    ],
    fleet: [
      [0.05, ...sedan(white)],
      [0.24, ...suv(navy)],
      [0.46, ...sedan(grey)],
      [0.56, ...shuttle],
      [0.72, ...sedan(red)],
      [0.88, ...suv(silver)],
    ],
  },
  {
    name: '教学楼',
    speed: 4.7,
    radius: 6.6,
    path: [
      [184.6, 24],
      [278.6, 24],
      [278.65, 112.8],
      [199.5, 111.5],
      [187.4, 105.35],
      [181.5, 92],
    ],
    fleet: [
      [0.13, ...suv(white)],
      [0.42, ...sedan(grey)],
      [0.72, ...sedan(navy)],
    ],
  },
  {
    name: '体育馆',
    speed: 4.8,
    radius: 7.2,
    path: [
      [123.7, -75.8],
      [280, -76.65],
      [277, -14.8],
      [126, -14.9],
    ],
    fleet: [
      [0.04, ...sedan(red)],
      [0.43, ...sedan(white)],
      [0.8, ...suv(silver)],
    ],
  },
]

const parking = [
  ['郭少的宝马 · M4', 'm4', 0x1268d9, -9.2, 316.2, 0],
  ['绯红 · Veloce GT', 'veloce', 0xe81424, -20.55, 309.7, 0],
  ['流金 · Fulmine R', 'fulmine', 0xffb600, 14.1, 309.7, -0.015],
  ['冰蓝 · Brezza S', 'brezza', 0x37d7ff, -23.15, 63, PI],
  ['紫曜 · Ombra X', 'ombra', 0x8034ed, 374, 22.9, -PI / 2],
  ['珠白 · Lunga LT', 'lunga', 0xf3f1eb, -148, 280, PI / 2],
  ['图书馆 · 白色 SUV', 'suv', white, -33.5, 48.5, PI],
  ['教学楼 · 银灰轿车', 'sedan', silver, 212.1, 119.5, PI / 2],
  ['宿舍 · 红色轿车', 'sedan', red, 45, -269, PI * 0.75],
  ['圆池馆 · 蓝色 SUV', 'suv', navy, -248, 130.54, PI / 2],
]

function chassisHeight(surfaceHeight, body) {
  const h = surfaceHeight(body.x, body.z, body.y)
  if (onRamp(body.x, body.z) || below(body.x, body.z, h)) return h
  // The south return strip is an extra mesh above the indexed plaza surface.
  return body.bike ? h : Math.max(body.z > 325 && body.z < 329 ? 0.039 : 0, h)
}

function roads(data) {
  function drivable(x, z) {
    const plaza = z >= 290 && z < 331 && x > -42 && x < 36
    return (
      (plaza || inNorthPlaza(x, z) || inDonghai(x, z) || inside(x, z, data.boundary)) &&
      !inside(x, z, data.water[0].points) &&
      !insideStadium(x, z, 0.16)
    )
  }
  return { drivable, onRamp, below, sameLevel, grade, chassisHeight }
}

// The sheltered bicycles use the same road and floor rules with their own height sampler.
export function driving(kit, data, surfaceHeight, available, roadside) {
  return sharedDriving(kit, roads(data), surfaceHeight, available, roadside)
}

// Test vacant surface spaces after the initial traffic has taken its lane positions.
// The seven reserved underground spaces overlap the ground level in plan view.
function fillParking(kit, park, reserve) {
  const paint = [silver, red, white, navy, grey]
  const bays = []
  for (let i = 0; i < 10; i++) {
    for (const side of [-1, 1]) {
      const x = 114.8 + i * 2.8,
        z = 257.52 + side * 8
      if (kit.colliders.some((b) => Math.abs(b.x - x) < 1.11 + b.w / 2 && Math.abs(b.z - z) < 2.5 + b.d / 2))
        continue
      bays.push({ x, z, i, side })
    }
  }
  let remaining = 6
  for (const { x, z, i, side } of bays) {
    const car = park(
      '行政楼停车场 ' + (i + 1) + (side > 0 ? ' 南' : ' 北'),
      i % 2 ? 'sedan' : 'suv',
      paint[(i + 2) % 5],
      x,
      z,
      side < 0 ? PI : 0,
    )
    if (car) remaining--
    if (!remaining) break
  }
  for (const [i, x] of garageBays.entries()) {
    const name = '地下停车场 · A' + String(i + 1).padStart(2, '0')
    const car = reserve(name, i % 3 === 0 ? 'suv' : 'sedan', paint[i % paint.length], x, 216.95, 0)
    car.body.y = car.position.y = B1
  }
}

export function createTraffic(scene, kit, data, surfaceHeight) {
  // Short paved return lane just behind the south approach's zebra crossing.
  kit.box(-3, 0.021, 326.5, 51, 0.036, 2.75, 0x65686a, 0, 0xffffff, false)
  const fleet = createFleet(scene, kit, roads(data), surfaceHeight, {
    parking, lines, parkExtra: (park, reserve) => fillParking(kit, park, reserve),
  })
  const first = fleet.cars[0]
  if (first?.body.x === -9.2) first.spawn = { x: -7.15, z: 316.1 }
  return fleet
}
