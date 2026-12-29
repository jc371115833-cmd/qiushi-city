import { createPedestrians } from '../../../gameplay/roaming/pedestrians.js'
import { createBikes } from '../../../gameplay/roaming/bikes.js'
import { metres } from './model.js'
import { bikeSurface } from './routes.js'

export const walks = [
  [1.32, [306.3, 555], [306.3, 531], [306.3, 493]],
  [1.46, [307.8, 552], [307.8, 507]],
  [1.2, [307.6, 496], [307.6, 451]],
  [1.5, [306.3, 462], [306.3, 416]],
  [1.3, [306.32, 376], [306.32, 262]],
  [1.5, [307.6, 265], [307.6, 377]],
  [1.28, [377.3, 321.4], [406, 321.4], [406, 316.2]],
  [1.4, [387, 316.2], [426, 316.2]],
  [1.1, [457.56, 310], [457.56, 251]],
  [1.26, [458.6, 254], [458.6, 310]],
  [1.35, [515.6, 314], [515.6, 251]],
  [1.38, [499.4, 316], [499.4, 385]],
  [1.15, [457, 316], [513, 316]],
  [3.5, [397, 178], [397, 214]],
  [3.1, [427, 177], [427, 214]],
  [1.24, [424, 317], [433, 317]],
  [1.1, [294, 454], [294, 527]],
  [1.24, [319, 467], [319, 528]],
]

export const stands = [
  ['南门', 305.42, 557.4],
  ['草坪', 309, 491],
  ['学术大讲堂', 305.7, 416.7],
  ['启尔桥北', 311, 250],
  ['求真湖南岸', 286, 388],
  ['钟楼', 387.4, 331],
  ['惟学书院', 459.5, 315],
  ['来同书院', 512, 316],
  ['书院路口', 424, 317.1],
  ['体育场', 419, 232],
]

export const localPoint = (p) => ({ x: p.x / metres, z: p.z / metres })

export function fleet(scene, kit, ground) {
  const floor = (x, z) => ground.height(x / metres, z / metres) * metres
  const allowed = (x, z) => bikeSurface(ground, x / metres, z / metres)
  const bays = stands.map(([label, x, z], i) =>
    [label + '单车', x * metres, z * metres, Math.PI, [0x299598, 0xd7773e, 0xf6b024][i % 3]])
  const cycles = createBikes(scene, kit, { drivable: allowed }, floor, bays)
  return { cycles, floor }
}

export function streets(scene, walker, kit, ground) {
  const { cycles, floor } = fleet(scene, kit, ground)
  const paths = walks.map(([speed, ...list]) => ({
    speed, points: list.map(([x, z]) => [x * metres, z * metres]),
  }))
  const social = createPedestrians(scene, walker, kit.colliders, floor, [], {
    paths, host: [309.2 * metres, 540 * metres, -0.4], permitted: (x, z) => ground.can(x / metres, z / metres),
  })
  social.volunteer.name = '灯影社志愿者'
  return { cycles, social, floor }
}
