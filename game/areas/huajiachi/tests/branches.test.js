import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { resolveAnchor } from '../../../gameplay/explorer.js'
import { lengthOf } from '../../../gameplay/navigation/guidance.ts'
import { testNotebookScene } from '../../../tests/notebookScene.js'
import { landScene, withScene } from '../../../tests/navigationScene.js'
import { buildDistrict } from '../../../engine/scene/district.js'
import { insideEntry, relative } from '../../../engine/scene/rooms.js'
import { local, PI } from '../../../engine/scene/kit.js'
import { lanternPoint } from '../src/island.js'
import { campus } from '../src/locations.js'
import { furnish } from '../src/furniture.js'
import { branchTraffic, campusWalks } from '../src/routes.js'

const { height, clear, walk, entries } = testNotebookScene(campus, { branchTraffic, campusWalks, furnish, room: 'agriculture' })
const [north, south] = campus.data.roads.find(r => r.id === 338125073).points
const span = Math.hypot(south[0] - north[0], south[1] - north[1])
const angle = Math.atan2(south[0] - north[0], south[1] - north[1])
const onGallery = (u, v) => local(...north, angle, u, v)

test('定制图书馆只换外壳，保留旧门位、随机序列和无门回退', () => {
  const { exterior, ...standard } = campus.architecture
  const library = campus.data.buildings.find(b => b.id === 338125057)
  assert.equal(exterior(null, library, undefined), false)
  assert.equal(exterior(null, library, { x: 0, z: 0 }), false)
  function district(options) {
    const draws = []
    const architecture = { ...options, oldFacade(residential, rand) {
      const n = rand()
      draws.push(n)
      return standard.oldFacade(residential, () => n)
    } }
    return withScene((scene, kit) => ({
      entries: buildDistrict(kit, scene, { ...campus, architecture, build() {} }), draws,
    }))
  }
  assert.deepEqual(district(campus.architecture), district(standard))
})

test('07 面向北侧阅览室门心，按住前进可入馆，原取景锚点仍可落地', () => {
  const [, x, z, yaw, , , slug] = campus.stops[6]
  const room = entries.find(e => e.id === 338125057)
  assert.equal(slug, 'library')
  const distance = Math.hypot(room.x - x, room.z - z)
  const p = walk(x, z, Math.sin(yaw) * (distance + 2.35), -Math.cos(yaw) * (distance + 2.35))
  const [u, v] = relative(room, p.x, p.z)
  assert.ok(insideEntry(room, u, v) && Math.abs(u) < .01 && Math.abs(v + 2.35) < .01)
  const saved = Object.freeze({ x: 68, z: -259, y: -.003, yaw: 2.68, name: '图书馆' })
  clear('旧 07', saved.x, saved.z)
  assert.equal(resolveAnchor(saved, campus, q => walk(q.x, q.z, 0, 0)), saved)
})

test('11 临湖取景点可步行往返两侧台阶，平台栏板挡人，车不能上楼', () => {
  const [, x, z, yaw, , , slug] = campus.stops[10]
  assert.equal(slug, 'library-lake')
  const at = (u, v) => local(x, z, -yaw, u, v - 43)
  const path = (from, to) => {
    const p = walk(...from, to[0] - from[0], to[1] - from[1])
    assert.ok(Math.hypot(p.x - to[0], p.z - to[1]) < 1e-4)
  }
  const terrace = at(0, 4.8)
  const top = { x: terrace[0], z: terrace[1] }
  const { network } = landScene(campus, branchTraffic, furnish)
  assert.equal(campus.location(top), '图书馆 · 临湖门廊')
  for (const side of [-1, 1]) {
    const u = 8.5 * side
    const route = [[x, z], at(u, 16.2), at(u, 4.8), terrace]
    for (let i = 1; i < route.length; i++) {
      path(route[i - 1], route[i])
      path(route[i], route[i - 1])
    }
    let y = height(...at(u, 16))
    for (let v = 15.99; v > 7.5; v -= .03) {
      const next = height(...at(u, v))
      assert.ok(next + 1e-6 >= y && next - y < .16)
      y = next
    }
    assert.ok(Math.abs(y - 3.24) < .001)
    assert.equal(network.clear({ x: route[1][0], z: route[1][1] }, { x: route[2][0], z: route[2][1] }, 1.07), false)
  }
  const blocked = walk(...terrace, ...local(0, 0, -yaw, 0, 7))
  assert.ok(Math.hypot(blocked.x - top.x, blocked.z - top.z) < 3)
  for (const [a, b] of [[{ x, z }, top], [top, { x, z }]]) {
    const trip = network.itinerary(a, b)
    assert.ok(trip.complete && trip.path.every((p, i) => !i || network.clear(trip.path[i - 1], p)))
  }
})

test('紫藤长廊北岸不穿过步道，拱顶两侧缓升，步行可双向过桥', () => {
  assert.ok(campus.wet(-215, -144))
  assert.equal(campus.permitted(-215, -144), false)
  assert.equal(campus.stops[2][6], 'wisteria')
  clear('紫藤长廊北端旧堤岸', ...onGallery(.8, 4.79))
  clear('东南岸拍摄石拱', -311, -75)
  assert.equal(campus.location({ x: -311, z: -75 }), '华家池 · 南岸')
  assert.equal(campus.location({ x: -427, z: -165 }), undefined)
  for (const u of [-1.36, 0, 1.36]) {
    const a = onGallery(u, -.5), b = onGallery(u, span + .5)
    for (const [from, to] of [[a, b], [b, a]]) {
      const p = walk(...from, to[0] - from[0], to[1] - from[1])
      assert.ok(Math.hypot(p.x - to[0], p.z - to[1]) < 1e-4, '桥上步行受阻')
    }
    let prev = height(...onGallery(u, .05))
    for (let v = .1; v < span; v += .05) {
      const point = onGallery(u, v), y = height(...point)
      assert.ok(campus.permitted(...point))
      assert.ok(Math.abs(y - prev) < .004, '桥面不应出现台阶')
      prev = y
    }
  }
  for (const side of [-1, 1]) {
    const [x, z] = onGallery(0, 85.11)
    const p = walk(x, z, ...local(0, 0, angle, 5 * side, 0))
    assert.ok(Math.hypot(p.x - x, p.z - z) < 1.65)
    assert.ok(campus.wet(...onGallery(4 * side, 85.11)))
    assert.equal(campus.data.onRamp(...onGallery(2.4 * side, 85.11)), false)
  }
  const [x, z] = onGallery(0, 85.11)
  assert.equal(campus.location({ x, z }), '紫藤长廊')
  const old = Object.freeze({ x, z, y: .064, yaw: PI - angle, name: '紫藤长廊' })
  const restored = resolveAnchor(old, campus, p => walk(p.x, p.z, 0, 0))
  assert.equal(restored, old)
  assert.ok(Math.abs(height(restored.x, restored.z) - 1.18) < 1e-5)
})

test('紫藤长廊导航与实走路线一致，单车可从两岸骑上拱顶', () => {
  const { surfaceHeight, cycles, network } = landScene(campus, branchTraffic, furnish)
  const [, ax, az] = campus.stops[2]
  const a = { x: ax, z: az }, b = { x: south[0], z: south[1] }
  for (const [start, end] of [[a, b], [b, a]]) {
    const trip = network.itinerary(start, end)
    assert.ok(trip.complete && lengthOf(trip.path) < 131, '不要绕到东岸')
    assert.ok(trip.path.some(p => p.y > 1.17))
    assert.ok(trip.path.every((p, i) => !i || network.clear(trip.path[i - 1], p)))
  }
  for (const [from, to, yaw] of [[-.5, span + .5, PI - angle], [span + .5, -.5, -angle]]) {
    const [x, z] = onGallery(0, from)
    const bike = cycles.take('bike', new Vector3(x, surfaceHeight(x, z) + .005, z), yaw, [])
    assert.ok(bike)
    const [tx, tz] = onGallery(0, to)
    const p = bike.position
    let peak = 0
    for (let i = 0; i < 600 && Math.hypot(tx - p.x, tz - p.z) > .24; i++) {
      cycles.drive(bike, 1 / 30, 1, 0, false, [])
      assert.ok(Math.abs(surfaceHeight(p.x, p.z) - p.y) < .001)
      peak = Math.max(peak, p.y)
    }
    assert.ok(peak > 1.17 && Math.hypot(tx - p.x, tz - p.z) <= .24)
    assert.ok(cycles.exit(bike))
  }
})

test('和平岛曲桥两个方向都能走到亭内，桥面、台阶、护栏和水域边界吻合', () => {
  const road = campus.data.roads.find(r => r.id === -43)
  const { points, bridge: [start, end] } = road
  assert.deepEqual(campus.stops[5].slice(1, 3), points[start - 1])
  assert.equal(campus.stops[5][6], 'island')
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1], [u, v] = points[i]
    const dx = u - x, dz = v - z
    for (const [a, b, tx, tz] of [[x, z, u, v], [u, v, x, z]]) {
      const pos = walk(a, b, tx - a, tz - b)
      assert.ok(Math.hypot(pos.x - tx, pos.z - tz) < 1e-4, '受阻路段 ' + i)
    }
    const onBridge = i > start && i <= end
    const count = Math.ceil(Math.hypot(dx, dz) / 0.25)
    for (let j = 0; j <= count; j++) {
      const px = x + dx * j / count, pz = z + dz * j / count
      clear('和平岛步道 ' + i, px, pz)
      if (onBridge) assert.ok(Math.abs(height(px, pz) - 0.135) < 1e-5)
    }
    if (!onBridge) continue
    const angle = Math.atan2(dx, dz)
    const mid = [(x + u) / 2, (z + v) / 2]
    for (const side of [-1, 1]) {
      const [a, b] = local(...mid, angle, side * 1.1, 0)
      clear('桥面两侧', a, b)
      assert.ok(Math.abs(height(a, b) - 0.135) < 1e-5)
      assert.ok(campus.wet(...local(...mid, angle, side * 2.8, 0)))
      const pos = walk(...mid, ...local(0, 0, angle, side * 4, 0))
      const gap = Math.hypot(pos.x - mid[0], pos.z - mid[1])
      assert.ok(gap > 1.3 && gap < 1.4, '护栏应挡住玩家')
    }
  }
  assert.equal(campus.wet(...lanternPoint), true)
  const [x, z] = points.at(-1)
  const [u, v] = local(x, z, PI * 5 / 6, 0, 3.08)
  assert.ok(Math.abs(height(u, v) - 0.13) < 1e-5)
  assert.ok(Math.abs(height(x, z) - 0.26) < 1e-5)
  const seat = walk(x, z, 0, 5)
  assert.ok(seat.z - z < 2.31 && campus.permitted(seat.x, seat.z))
})

test('旧桥与北岸锚点落到新桥或步道，非法水面存档不认作旧桥', () => {
  const resolve = p => resolveAnchor(p, campus, point => walk(point.x, point.z, 0, 0))
  const old = (x, z) => Object.freeze({ x, z, y: 0.079, yaw: -2.897, name: '和平岛' })
  for (let step = -18; step <= 18; step++) {
    for (const side of [-1.2, 0, 1.2]) {
      const point = old(...local(-34.5, -205, Math.atan2(-4, 16), side, step * 0.25))
      const restored = resolve(point)
      if (restored === point) continue
      assert.deepEqual(restored, { ...point, x: restored.x, z: restored.z })
      clear('旧桥读档', restored.x, restored.z)
      assert.ok(Math.abs(height(restored.x, restored.z) - 0.135) < 1e-5)
    }
  }
  const approach = resolve(old(-31.73, -216))
  assert.deepEqual([approach.x, approach.z], campus.stops[5].slice(1, 3))
  assert.equal(resolve(old(-215, -144)), null)
  assert.equal(resolve(old(-27, -208)), null)
  const shore = old(-26.85, -223.1)
  assert.ok(campus.permitted(shore.x, shore.z))
  const pushed = walk(shore.x, shore.z, 0, 0)
  assert.equal(campus.permitted(pushed.x, pushed.z), false)
  assert.deepEqual(resolve(shore), approach)
  const untouched = old(-40, -190)
  assert.equal(resolve(untouched), untouched)
  assert.equal(resolve({ ...shore, yaw: null }), null)
  assert.equal(resolve({ ...shore, deck: true }), null)
})
