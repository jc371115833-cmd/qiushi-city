import assert from 'node:assert/strict'
import test from 'node:test'
import campus from '../src/osm.json' with { type: 'json' }
import { architecture } from '../src/architecture.js'
import { ground, inside } from '../src/grounds.js'
import { stops } from '../src/locations.js'
import { fitRoom, furnishedRoom, insideEntry, pointAt, relative, roomName } from '../src/rooms.js'
import { moveWithCollisions } from '../../../engine/avatar/walker.js'

const walls = []
const noop = () => {}
const kit = {
  box: noop,
  mesh: noop,
  roof: noop,
  sign: noop,
  poster: noop,
  cylinder: noop,
  grouped: noop,
  obstacle(x, z, w, d, rot = 0, h = 20) {
    walls.push({ x, z, w, d, rot, h })
  },
}
const entries = architecture(kit, campus, ground)
for (const e of entries.filter((e) =>
  ['market', 'engineering', 'engineeringSide', 'dorm', 'link'].includes(e.kind),
)) {
  function local(dx = 0, dz = 0) {
    return {
      ...kit,
      obstacle(x, z, w, d, rot = 0, h = 20) {
        kit.obstacle(...pointAt(e, x + dx, z + dz), w, d, e.rot + rot, h)
      },
    }
  }
  fitRoom(local(), e, {})
  if (e.half > 10) for (const s of [-1, 1]) furnishedRoom(local(s * 6.4, -10.125), e.kind, s)
}
function start(e) {
  const [x, z] = pointAt(e, 0, 5)
  const p = { x, z }
  assert(inside(x, z, campus.boundary))
  return (entry, x, z) => {
    const [a, b] = pointAt(entry, x, z)
    moveWithCollisions(p, a - p.x, b - p.z, walls)
    assert(
      Math.hypot(p.x - a, p.z - b) < 0.001,
      entry.name + ' ' + [x, z] + ' reached ' + relative(entry, p.x, p.z),
    )
    return insideEntry(entry, x, z)
  }
}
test('学生宿舍站正对龙泉楼连廊近端开口，穿廊时保留两侧座椅和门墙', () => {
  const [name, x, z, yaw] = stops[6]
  assert.deepEqual([name, x, z], ['学生宿舍', 52, -280])
  const link = entries.find(e => e.name === '龙泉楼连廊')
  const [a, b] = pointAt(link, 0, -link.d)
  const distance = Math.hypot(a - x, b - z)
  const p = { x, z }
  moveWithCollisions(p, Math.sin(yaw) * distance, -Math.cos(yaw) * distance, walls)
  assert.ok(Math.hypot(p.x - a, p.z - b) < 0.02)
  moveWithCollisions(p, Math.sin(yaw) * 1.2, -Math.cos(yaw) * 1.2, walls)
  assert.ok(insideEntry(link, ...relative(link, p.x, p.z)))
  const [u, v] = pointAt(link, 0, 2)
  moveWithCollisions(p, u - p.x, v - p.z, walls)
  assert.ok(Math.hypot(p.x - u, p.z - v) < 0.01)
  for (const side of [-1, 1]) {
    const [sx, sz] = pointAt(link, side * 3.37, -link.d - 2)
    const [tx, tz] = pointAt(link, side * 3.37, -link.d + 1)
    const blocked = moveWithCollisions({ x: sx, z: sz }, tx - sx, tz - sz, walls)
    assert.ok(relative(link, blocked.x, blocked.z)[1] < -link.d)
  }
})
test('海工楼从原站位直行穿过正门，避开两侧落地窗', () => {
  const [name, x, z, yaw] = stops[8]
  assert.deepEqual([name, x, z], ['海工楼', -72, 291])
  const main = entries.find(e => e.kind === 'engineering')
  const distance = Math.hypot(main.x - x, main.z - z)
  const p = { x, z }
  const forward = d => moveWithCollisions(p, Math.sin(yaw) * d, -Math.cos(yaw) * d, walls)
  forward(distance)
  assert.ok(Math.hypot(p.x - main.x, p.z - main.z) < 0.02)
  forward(1.2)
  assert.ok(insideEntry(main, ...relative(main, p.x, p.z)))
})
test('海工楼两侧门与庭院、正门实验室连通，可绕过正门进入并从另一侧离开', () => {
  const main = entries.find((e) => e.kind === 'engineering')
  const [west, east] = entries.filter((e) => e.kind === 'engineeringSide').sort((a, b) => a.x - b.x)
  for (const [from, to] of [
    [west, east],
    [east, west],
  ]) {
    const walk = start(from)
    assert(walk(from, 0, -5))
    assert(!walk(from, 0, -from.d - 2))
    const z = campus.buildings.find((b) => b.name === main.name).d / 2
    walk(main, 0, -z)
    assert(walk(main, 0, -2.35))
    walk(main, -6.4, -2.35)
    assert(walk(main, -6.4, -8.54))
    walk(main, -6.4, -2.35)
    walk(main, 0, -2.35)
    walk(main, 0, -z)
    assert(walk(to, 0, -8))
    assert(!walk(to, 0, 5))
  }
})
test('教育超市入口、各货架通道、冷柜与收银区可往返，保留龙泉南楼原入口', () => {
  const e = entries.find((e) => e.kind === 'market')
  assert(Math.abs(2 * e.half * e.d - 269) < 0.1)
  const walk = start(e)
  assert(walk(e, 0, -2.74))
  for (const x of [-7.2, -3.74, 0, 3.74, 7.2]) {
    walk(e, 0, -4.36)
    walk(e, x, -4.36)
    assert(walk(e, x, -12.4))
    assert.equal(roomName(e, x, -12.4), '冷藏饮品')
    walk(e, 0, -12.4)
  }
  walk(e, 0, -4.36)
  walk(e, -4.79, -4.36)
  assert.equal(roomName(e, -4.79, -4.36), '收银区')
  walk(e, 0, -4.36)
  assert(!walk(e, 0, 5))
  const dorm = entries.find((e) => e.kind === 'dorm')
  assert(start(dorm)(dorm, 0, -2.74))
})
