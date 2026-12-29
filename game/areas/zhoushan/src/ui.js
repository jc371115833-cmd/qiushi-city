import { donghaiFootprints } from './donghai.js'
import { zhihaiDoor } from './libraryBase.js'
import { programs, roomName } from './rooms.js'
import { trailPath } from './towerTrail.js'
import { setupRoamingMap } from '../../../ui/map/roaming.js'
import { stops, STONE } from './locations.js'
const buildingName = (s) => s === '医务楼' ? '校医院' : s.replace('舟山校区', '')

// These overlays are tied to local scene geometry and kayaking state.
const island = {
  name: '舟山校区',
  stops,
  frame: { x: 72, z: 0, size: 1056 },
  programs, roomName, buildingName,
  footprints: donghaiFootprints,
  labels: [zhihaiDoor, STONE],
  roads(path) {
    path(trailPath, '#ae7442', 4)
    path(trailPath, '#ffdf96', 2.2)
    path(
      [
        [-70, 352],
        [118, 352],
        [118, 491],
        [-70, 491],
      ],
      '#294842',
    )
    for (const x of [-18, 12])
      path(
        [
          [x, 324],
          [x, 387],
        ],
        '#82999c',
        10,
      )
    path(
      [
        [-65, 387],
        [101, 387],
        [101, 477],
        [-65, 477],
        [-65, 387],
      ],
      '#82999c',
      9,
    )
    path(
      [
        [33, 387],
        [33, 477],
      ],
      '#82999c',
      9,
    )
  },
  landmarks(g, path) {
    g.fillStyle = '#82999c'
    g.fillRect(-31, 282, 57, 36)
    g.fillStyle = '#9aaba2'
    g.fillRect(-17, 286, 28, 6)
    g.save()
    g.translate(151.185, -302.195)
    g.rotate(0.797)
    g.fillRect(-19, -2.5, 38, 5)
    g.restore()
    for (const s of [-1, 1]) {
      g.fillStyle = '#e3daca'
      g.fillRect(-10.25, s * 34, 20.5, s * 17.4)
      g.fillStyle = '#948a7c'
      for (const z of [39, 41, 43, 47, 49, 51]) g.fillRect(-10.25, s * z, 20.5, 0.7)
    }
    g.fillStyle = '#c5b697'
    g.fillRect(STONE.x - 1, STONE.z - 3, 2, 6)
    path(
      [
        [160, 279],
        [160, 243],
      ],
      '#6c7889',
      11,
    )
  },
  overlay(g, path, { course, under }) {
    if (under) {
      g.fillStyle = '#536773'
      g.fillRect(112, 213, 60, 30)
      for (const z of [217, 239])
        for (let i = 0; i < (z === 217 ? 19 : 13); i++) {
          g.fillStyle = '#96c6cd'
          g.fillRect(114 + 3 * i, z - 2, 2.4, 4)
        }
    }
    if (course && course.gates[course.next]) {
      path(
        course.gates.map((g) => [g.x, g.z]),
        '#d9f5f6',
        1.4,
      )
      course.gates.forEach((gate, i) => {
        const d = i === course.next ? 3.5 : 2.2
        g.fillStyle = i === course.next ? '#ff7d16' : i < course.next ? '#20865c' : '#285985'
        g.beginPath()
        g.arc(gate.x, gate.z, d, 0, Math.PI * 2)
        g.fill()
      })
    }
  },
  location({ x, z, under, course }) {
    if (under) return 'B1 · 地下停车场'
    if (course) return '湖上训练'
    if (Math.abs(x - zhihaiDoor.x) < zhihaiDoor.half && z >= zhihaiDoor.z && z < 51.4) return zhihaiDoor.name
    if (Math.hypot(x - STONE.x, z - STONE.z) < 10) return innerWidth < 650 ? STONE.name : '竺可桢 · ' + STONE.name
    if (Math.abs(x + 4) < 32 && z > 110 && z < 263) return '校园中轴'
  },
}

export function setupMap(data, jump, entries, visit, vehicles, locateVehicle) {
  return setupRoamingMap({ data, jump, entries, visit, vehicles, locateVehicle }, island)
}
