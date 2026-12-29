import { test } from 'node:test'
import assert from 'node:assert/strict'
import { stopView, roomView } from '../../../engine/scene/arrival.ts'
import { stops, STONE } from '../src/locations.js'
import { views, afterStart, islandStart } from '../src/arrivals.js'
import { createLookout } from '../src/lookout.js'

test('旧链接保留南门、大学精神石、码头、智海楼和灯塔挑战的出发方式', () => {
  assert.equal(islandStart('south'), 0)
  assert.equal(islandStart('beacon'), 0)
  assert.equal(islandStart('kayak'), 3)
  assert.equal(islandStart('zhihai'), 1)
  assert.equal(islandStart(null), -1)
  const stone = islandStart('stone')
  const point = stopView(stops, stone, .5)
  views.stop(point, stone, .5)
  assert.equal(point.name, STONE.name)
  assert.equal(point.mode, 1)
  assert.equal(point.fov, 88)
  const calls = []
  const entry = {
    board: () => calls.push('kayak'), setPosition: p => calls.push(p.name),
    missions: { startBeacon: () => calls.push('beacon') },
  }
  for (const key of ['kayak', 'zhihai', 'beacon']) afterStart(key, entry)
  assert.deepEqual(calls, ['kayak', '智海楼·图书馆侧门', 'beacon'])
})

test('启真塔观景台保存、绕塔和镜头限位共用同一环形边界', () => {
  const tower = { kind: 'tower', x: 10, z: 4, base: 20, rot: 0 }
  const lookout = createLookout(tower, {})
  const point = roomView(tower, 'deck', 0)
  views.room(point, tower, 'deck')
  const position = {x: tower.x + point.u, z: tower.z + point.z}
  assert.equal(point.mode, 1)
  assert.equal(lookout.height, 44.54)
  assert.equal(lookout.valid(position), true)
  assert.equal(lookout.valid({x: 10, z: 4}), false)
  lookout.move(position, 10 - position.x, -position.z)
  assert.ok(Math.hypot(position.x - 10, position.z) >= 1.61 - 1e-6)
  for (const dx of [-7, 7, -3, 0]) {
    lookout.move(position, dx, -.25)
    const r = Math.hypot(position.x - 10, position.z)
    assert.ok(r >= 1.61 - 1e-6 && r <= 3.45 + 1e-6)
    const length = lookout.cameraLength(position, 1, 0, 0)
    assert.ok(length >= 0 && length <= 2.6)
  }
})
