import { STONE, stops, starts } from './locations.js'
import { zhihaiDoor } from './libraryBase.js'
import { hallViews } from './halls.js'
import { trailStart } from './towerTrail.js'

// Keep historical stop IDs, share links and the camera compositions by the
// stone inscription, the pier, the library basement and the top of the tower.
const pitches = [
  -0.145, 0.068, -0.025, -0.255, 0.027, -0.267, 0, 0.04, 0.02, -0.048, -0.112, 0.025, 0.09, -0.09, -0.126,
  0.023, 0.023, -0.09,
]

export const views = {
  aerial: { x: 64, z: 0, left: -280, right: 452, top: -500, bottom: 503, max: 945, shadow: 530, yaw: .11, pitch: -1.22 },
  stop(point, index, aspect) {
    point.pitch = pitches[index] ?? point.pitch
    // Keep the volunteer and classmate labels below the inscription on phones.
    if (index === 0 && aspect >= 2) point.pitch = -0.195
    if (point.name === STONE.name) {
      point.mode = 1
      if (aspect < 1) {
        point.x -= 2.15
        point.fov = 88
      }
    }
    if (index === 3 && aspect < .85) {
      point.pitch = -.23
      point.fov = 67
    }
  },
  room(point, entry, side) {
    if (side === 'deck') {
      const yaw = -.76
      Object.assign(point, {
        u: Math.sin(yaw) * 2.89, z: -4 - Math.cos(yaw) * 2.89,
        mode: 1, yaw, pitch: -.19, message: '启真塔 · 观景台',
      })
    } else if (entry.hall && side !== 'outside') {
      const [u, z, heading] = hallViews[entry.kind][Number(side === 'right')]
      Object.assign(point, { u, z, yaw: heading - entry.rot, pitch: -.29, distance: 4.08 })
    } else if (entry.kind === 'tower') point.z = side === 'outside' ? 2.38 : -2.6
  },
  anchor(point, link) {
    if (link === trailStart) Object.assign(point, { pitch: .16, fov: 64 })
    else if (link.name === stops[3][0] && !link.deck) point.pitch = -.29
  },
}

export function islandStart(key) {
  if (key === 'south' || key === 'beacon') return 0
  if (key === 'glow') key = 'kayak'
  return stops.findIndex(([name]) => name === starts[key === 'zhihai' ? 'library' : key])
}

export function afterStart(key, { missions, setPosition, board }) {
  if (key === 'glow') missions.startGlow()
  if (key === 'beacon') missions.startBeacon()
  if (key === 'zhihai') {
    const { x, z, name } = zhihaiDoor
    setPosition({ x, z: z + 12, yaw: 0, name })
  }
  if (key === 'kayak') board()
}
