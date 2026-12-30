import assert from 'node:assert/strict'
import test from 'node:test'
import { resolveAnchor } from '../../../gameplay/explorer.js'
import { testNotebookScene } from '../../../tests/notebookScene.js'
import { local, PI } from '../../../engine/scene/kit.js'
import { lanternPoint } from '../src/island.js'
import { campus } from '../src/locations.js'
import { furnish } from '../src/furniture.js'
import { branchTraffic, campusWalks } from '../src/routes.js'

const { height, clear, walk } = testNotebookScene(campus, { branchTraffic, campusWalks, furnish, room: 'agriculture' })

test('华家池水面禁止通行，紫藤长廊桥面从南到北连续可走', () => {
  assert.ok(campus.wet(-215, -144))
  assert.equal(campus.permitted(-215, -144), false)
  const [a, b] = campus.data.roads.find((r) => r.id === 338125073).points
  for (let i = 0; i <= 100; i++) {
    assert.ok(campus.permitted(a[0] + ((b[0] - a[0]) * i) / 100, a[1] + ((b[1] - a[1]) * i) / 100))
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
