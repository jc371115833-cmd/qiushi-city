import { local } from '../../../engine/scene/kit.js'
import { createCrowd, population } from '../../../gameplay/roaming/pedestrians.js'
import { fieldPoint, runningLane } from './stadium.js'
import campus from './osm.json' with { type: 'json' }
import { islandLand } from './navigation.js'
import { inside } from './grounds.js'

const { PI } = Math

function permitted(x, z) {
  return islandLand(campus, x, z) && !inside(x, z, campus.water[0].points)
}

export function createPedestrians(scene, walker, colliders, surfaceHeight, entries) {
  const { people, rand, add, stand, welcome } = population({permitted})
  function chat(x, z, yaw = 1.13) {
    stand(x, z, yaw)
    stand(x + Math.sin(yaw) * 1.48, z + Math.cos(yaw) * 1.48, yaw + PI)
  }
  function stroll(x, z, u, v, speed = 1.08 + rand() * 0.49) {
    add(
      [
        [x, z],
        [u, v],
      ],
      speed,
    )
  }

  // Meet the first student from the starting point, leaving a clear line to the gate.
  stand(-4.1, 317.7, 0.7)
  chat(1.4, 312.4)
  chat(-12.4, 297, 2.1)
  stroll(-14, 311.1, -6, 311.1)
  stroll(5.6, 316.3, 14, 316.3)
  stroll(-12, 304.2, 8, 304.2)
  stroll(-2.5, 306.2, 11.6, 306.2)
  stand(6, 294.44, -2.84)

  // The two parallel pavements leave the vehicle lanes free.
  for (const x of [-14.04, 6.06]) {
    for (const [z, end] of [
      [62, 96],
      [99, 139],
      [143, 191],
      [198, 232],
      [235, 271],
    ]) {
      stroll(x, z, x, end)
    }
  }
  chat(-7, 209.1)
  chat(-1, 96.9, 2)
  stand(-10.38, 266.6, -PI / 2)
  stroll(-119, 272.8, -75, 272.8)
  stroll(-71.5, 272.86, -33, 272.86)
  chat(-68, 287.7)

  // Students arriving, chatting, reading the map and walking around the courtyard.
  stroll(-22, 52.6, 12, 52.6)
  stroll(13.4, 49.2, 28, 49.2)
  chat(-16.3, 42)
  stand(20.8, 48.6, PI)
  stroll(17.8, 40, 28.4, 40)
  stroll(-11.5, 6, -11.5, -9.5)
  chat(10.6, -6)
  stroll(-15.2, -53.3, 15.2, -53.3)
  stroll(48, 5, 83, 5)
  stroll(88, 4.2, 118, 4.2)
  chat(85, 11)
  for (const [x, u] of [
    [141, 177],
    [182, 222],
    [229, 264],
    [287, 331],
    [337, 386],
    [406, 438],
  ]) {
    stroll(x, 16.27, u, 16.27)
  }
  chat(429.7, 6.1)
  stroll(206, 3.6, 261, 3.6)
  stroll(306, 4.8, 358, 4.8)
  chat(23, -66.18)
  stroll(31.5, -69.6, 62.6, -69.6)
  stand(46.2, -62.5, -2.1)
  chat(254.3, 139.8)
  stroll(216, 119.6, 237, 119.6)
  stroll(259, 122, 259, 145)

  // Tower summit and waterside path. Avoid stepping across the pond on bends.
  chat(133.2, 151.22, -0.55)
  stand(122.7, 145, 1.4)
  stroll(262.4, 182, 263, 210)
  add(
    [
      [262, 215],
      [255, 229],
      [245, 233],
      [226, 235.4],
    ],
    1.24,
  )
  chat(238, 231.2, -1)
  stand(261.36, 195.7, -1.78)
  add(
    [
      [215.6, 254],
      [208, 265],
      [185, 265],
    ],
    1.4,
  )
  stroll(171.5, 231, 175.4, 216)

  // One runner per lane. The spectators stay on the apron rather than
  // standing on the football pitch or interfering with the outside lane.
  const starts = [76, 184, 47, 247, 365, 24, 130, 302]
  starts.forEach((start, i) => {
    const lane = i + 1
    add([fieldPoint(0, 0)], 2.95 + rand() * 1.17, 0, undefined, {lane, start, course: runningLane(lane)})
  })
  chat(...fieldPoint(17, 48.42), 0.764)
  stand(...fieldPoint(-15, -48.5), -0.8)
  stroll(256.5, -144, 276.5, -144, 2.42)
  stroll(258.2, -127.73, 277, -127.73, 2.55)
  stroll(24, -307.37, 51, -280.15)
  stroll(54, -343.58, 28, -319.03)
  chat(56, -277.8)
  stroll(52, -273, 66, -259)

  // Keep indoor routes off the threshold, doorways and teleport landing points.
  for (const e of entries) {
    if (e.half <= 10) continue
    const pointAt = (x, z) => local(e.x, e.z, e.rot, x, z)
    const sign = people.length % 2 ? -1 : 1
    const use = e.kind.startsWith('dorm') ? 'dorm' : e.kind === 'student' ? 'teaching' : e.kind
    if (!['lab', 'dorm', 'medical', 'history'].includes(use)) {
      const [x, z] = pointAt(-3.15, 3.84)
      stand(x, z, e.rot + 0.28)
    }
    if (
      !['library', 'teaching', 'dorm', 'medical', 'history', 'office', 'hotel', 'sport', 'canteen'].includes(
        use,
      ) ||
      e.name === '智海楼'
    )
      continue
    const here = (x, z) => pointAt(x * sign, z)
    add([here(2.1, -1.88), here(8.29, -1.88)], 0.87 + rand() * 0.41, 0, e.base + 0.007)
    const interior = (side, x, z, angle) =>
      add([pointAt(side * 6.4 + x, z - 10.125)], 0, angle + e.rot, e.base + 0.019)
    switch (e.kind) {
      case 'library':
        interior(-1, -2.25, -0.31, PI)
        interior(1, 2.21, 2.77, PI)
        break
      case 'student':
      case 'teaching':
        interior(-1, 1.24, -3.19, -0.41)
        break
      case 'canteen':
        for (const side of [-1, 1]) interior(side, -1.02, -4.1, 0)
        break
      case 'medical':
      case 'office':
      case 'hotel':
        interior(-1, 0, -3.65, 0)
        break
      case 'history':
        interior(1, 1.92, 0.46, 0.25)
        break
    }
  }
  // Append the volunteer to keep existing students, outfits and paths stable.
  welcome([-1.56, 316.93, -0.61])
  return createCrowd(scene, walker, colliders, surfaceHeight, people)
}
