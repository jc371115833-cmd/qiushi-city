import { local, random } from '../../../engine/scene/kit.js'
import { partners, story } from './gameRules.js'
import { clearPath } from '../../../gameplay/roaming/encounters.js'
import { inside } from '../../../engine/scene/grounds.js'

const tourers = [
  ['迎新蓝 · M4', 'Blue · M4', 'm4', 0x1268d9],
  ['绯红 · Veloce GT', 'Red · Veloce GT', 'veloce', 0xe81424],
  ['流金 · Fulmine R', 'Gold · Fulmine R', 'fulmine', 0xffb600],
  ['冰蓝 · Brezza S', 'Ice · Brezza S', 'brezza', 0x37d7ff],
  ['紫曜 · Ombra X', 'Violet · Ombra X', 'ombra', 0x8034ed],
  ['珠白 · Lunga LT', 'Pearl · Lunga LT', 'lunga', 0xf3f1eb],
]

// Player vehicles face along the adjacent road. Bike meshes, unlike cars,
// take their chassis rotation directly, measured from local +Z.
export function branchTraffic({ data }) {
  const bays = [
    [374, -50, 0],
    [374, -43, 0],
    [-187, 72, Math.PI],
    [72, 335, Math.PI],
    [276, 215, 0],
    [362, -189, 0],
  ]
  const parking = bays.map((bay, i) => {
    const [name, en, type, paint] = tourers[i]
    return [name, type, paint, ...bay, en]
  })
  const bikes = [
    ['迎新广场', 'Plaza', 361, -58, 0],
    ['湖心桥东', 'East Bridge', 267, -12, Math.PI],
    ['图书馆', 'Library', 18, -50, 0],
    ['学生街', 'Student Square', -133, 8.2, Math.PI / 2],
    ['科研楼 C', 'Research Lab C', 207, 72, 0],
    ['田径场', 'Track', 57, 186, Math.PI],
  ]
  const path = data.roads.find((r) => r.id === 'ring').points.slice(0, -1)
  const boosts = []
  for (const road of data.roads) {
    if (road.role !== 'main') continue
    for (let i = 1; i < road.points.length; i++) {
      const [x, z] = road.points[i - 1],
        [u, v] = road.points[i]
      if (Math.hypot(x - u, z - v) < 45) continue
      const p = [(u + x) / 2, (z + v) / 2]
      if (data.drivable(...p)) boosts.push(p)
    }
  }
  const fleet = [
    [0.02, 'sedan', 0xefecea],
    [0.29, 'suv', 0x215575],
    [0.58, 'sedan', 0xb0b8bc],
    [0.81, 'sedan', 0xa03438],
  ]
  return {
    parking,
    featured: { campusLabel: 'YIWU', plateLabel: 'ZJU · M4' },
    boosts,
    bikes: bikes.map(([name, en, x, z, yaw], i) => [
      name + (i ? ' · 青蓝单车' : ' · 明黄单车'),
      x,
      z,
      Math.PI - yaw,
      i ? 0x13acba : 0xf3b21a,
      en + (i ? ' · Teal bike' : ' · Yellow bike'),
    ]),
    lines: [{ name: '科教园环线', en: 'Loop', speed: 4.2, radius: 5, path, fleet }],
  }
}

// The shared vehicle controllers keep stable model and line IDs. Attach
// both language labels without changing the controllers or vehicle order.
export function labelFleet(routes, traffic, cycles) {
  const cars = new Map(routes.parking.map(([,type,,,,,en]) => [type,en]))
  const bikes = new Map(routes.bikes.map(([name,,,,,en]) => [name,en]))
  for (const car of traffic.cars) {
    if (car.body.autonomous) {
      const type = car.type === 'suv' ? 'SUV' : 'Sedan'
      car.en = car.line.en + ' · ' + type + ' ' + (car.convoy.indexOf(car) + 1)
    } else car.en = cars.get(car.type)
  }
  for (const bike of cycles.bikes) bike.en ??= bikes.get(bike.name)
}

export function campusWalks({ stops, data, permitted }, walls) {
  const rng = random(104)
  const paths = []
  const [, gx, gz, heading] = stops[0]
  const [hx, hz] = local(gx, gz, -heading, 1.9, -2.36)
  const host = [hx, hz, Math.atan2(gx - hx, gz - hz)]
  const ambassadors = story.route.map((slug, i) => {
    const [, x, z, yaw] = stops.find(s => s[6] === slug)
    const [u, v] = local(x, z, -yaw, i === 0 ? -2.08 : 2.08, -2.61)
    return { station: i, profile: partners[i], pose: [u, v, Math.atan2(x - u, z - v)] }
  })
  const point = ([x, z]) => ({ x, y: 0, z })
  const allowed = ([x, z]) => permitted(x, z) && !data.buildings.some((b) => inside(x, z, b.points))
  for (const r of data.roads) {
    if (r.role === 'city') continue
    for (let i = 1; i < r.points.length; i++) {
      const [x, z] = r.points[i - 1],
        [u, v] = r.points[i]
      const length = Math.hypot(x - u, z - v)
      if (length < 18) continue
      const rot = Math.atan2(u - x, v - z)
      const side = (rng() < 0.5 ? 1 : -1) * (r.width * 0.5 - 0.6)
      for (let start = 3; start + 10 < length; start += 58) {
        const a = local(x, z, rot, side, start),
          b = local(x, z, rot, side, Math.min(length - 3, start + 53))
        if (allowed(a) && allowed(b) && clearPath(point(a), point(b), walls))
          paths.push({ points: [a, b], speed: 1.08 + rng() * 0.52 })
      }
    }
  }
  return { host, ambassadors, paths, permitted }
}
