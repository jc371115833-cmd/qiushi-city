import assert from 'node:assert/strict'
import test from 'node:test'
import { local } from '../../../engine/scene/kit.js'
import { insideEntry, relative } from '../../../engine/scene/rooms.js'
import { testNotebookScene } from '../../../tests/notebookScene.js'
import { campus } from '../src/locations.js'
import { furnish } from '../src/furniture.js'
import { branchTraffic, campusWalks } from '../src/routes.js'

const { height, walk, clear, entries } = testNotebookScene(campus, { branchTraffic, campusWalks, furnish, room: 'humanities' })

test('拾遗末站从原落点朝前走可直接穿过图书馆北楼正门', () => {
  const [name, x, z, yaw] = campus.stops[9]
  assert.deepEqual([name, x, z], ['图书馆北楼', 7, -12])
  const entry = entries.find(e => e.name === name)
  const distance = Math.hypot(entry.x - x, entry.z - z)
  const forward = d => walk(x, z, Math.sin(yaw) * d, -Math.cos(yaw) * d)
  const door = forward(distance)
  assert.ok(Math.hypot(door.x - entry.x, door.z - entry.z) < 0.02)
  const lobby = forward(distance + 1.2)
  assert.ok(insideEntry(entry, ...relative(entry, lobby.x, lobby.z)))
})

test('图书馆南楼直行经过树池和升旗台西侧，横跨环道从西廊到门前', () => {
  const [name, x, z, yaw] = campus.stops[3]
  assert.deepEqual([name, x, z], ['图书馆南楼', 34, 151])
  const at = (u, v) => local(28, 82, 0.063758, u, v)
  for (const [v, y] of [[34, 0.05], [32.57, 0.22], [31.5, 0.39], [16.53, 0.19], [16.18, 0.34], [15.81, 0.49], [15.41, 0.64]]) {
    const [a, b] = at(0.4, v)
    clear('升旗台与门廊', a, b)
    assert.ok(Math.abs(height(a, b) - y) < 1e-5)
  }
  const forward = d => walk(x, z, Math.sin(yaw) * d, -Math.cos(yaw) * d)
  const landing = forward(55.7)
  assert.ok(Math.abs(landing.z - z + 55.7 * Math.cos(yaw)) < 1e-5)
  assert.ok(Math.abs(height(landing.x, landing.z) - 0.64) < 1e-5)
  const door = forward(60)
  assert.ok(door.z > 94.8 && door.z < 95.4)

  for (const [u, v] of [[0.4, 30.5], [-7.6, 30.5], [8.4, 30.5], [-2.26, 15.02], [2.26, 15.02]]) {
    const [a, b] = at(u, v + 3), [c, d] = at(u, v)
    const end = walk(a, b, c - a, d - b)
    assert.ok(Math.hypot(end.x - c, end.z - d) > 0.45, '旗杆、绿篱及廊柱应挡住步行')
  }
})

test('图书馆南楼门廊、升旗台与绿篱让出两条车道和南北步道', () => {
  const road = campus.data.roads.find(r => r.id === 29724361)
  const north = road.points.findIndex(([x, z]) => x === 71 && z === 100.62)
  const [a, b] = road.points[north], [c, d] = road.points[north + 1]
  const check = (x, z, u, v) => {
    const end = walk(x, z, u - x, v - z)
    assert.ok(Math.hypot(end.x - u, end.z - v) < 1e-5)
  }
  // Stay on the straight. An autonomous sedan starts in the 5 m west bend.
  const gap = 5 / Math.hypot(c - a, d - b)
  for (const lane of [-2.2, 2.2]) check(a, b + lane, c + (a - c) * gap, d + (b - d) * gap + lane)
  const [[x, z], [u, v]] = campus.data.roads.find(r => r.id === -5).points
  const angle = Math.atan2(x - u, z - v)
  for (const lane of [-1.5, 0, 1.5]) {
    const start = local(u, v, angle, lane, Math.hypot(x - u, z - v) / 3)
    check(...start, ...local(u, v, angle, lane, 0))
  }
})

test('图书馆草坪中轴的灯柱和树干拦住行人，步道、铺装环与树池各有对应地面', () => {
  const [south, north] = campus.data.roads.find(r => r.id === -5).points
  const angle = Math.atan2(south[0] - north[0], south[1] - north[1])
  const at = (u, v) => local(...north, angle, u, v)
  for (const [u, v, y] of [[0, 47, 0.037], [0, 21.5, 0.053], [3.81, 21.5, 0.122]]) {
    const [x, z] = at(u, v)
    clear('步道与树池', x, z)
    assert.ok(Math.abs(height(x, z) - y) < 1e-5)
  }
  for (const [u, v] of [[-3.44, 30], [3.44, 30], [3.87, 22.3]]) {
    const [x, z] = at(u, v + 2), [a, b] = at(u, v)
    const end = walk(x, z, a - x, b - z)
    assert.ok(Math.hypot(end.x - a, end.z - b) > 0.39)
  }
})

test('天目山路南门从两侧进出不绕行，校名墙、花带与门房拦住步行', () => {
  const gate = (u, v) => local(45, 369, 0.059, u, v)
  const cross = (u, from, to) => {
    const [x, z] = gate(u, from), [a, b] = gate(u, to)
    const pos = walk(x, z, a - x, b - z)
    return local(0, 0, -0.059, pos.x - 45, pos.z - 369)[1]
  }
  for (const s of [-1, 1]) {
    // The centre of the west approach also serves as the bicycle pickup.
    for (const lane of [7.5, 11.4]) {
      const u = lane * s
      for (const v of [-8, 0, 4]) {
        clear('进校通道', ...gate(u, v))
        assert.ok(Math.abs(height(...gate(u, v)) - 0.055) < 1e-5)
      }
      assert.ok(Math.abs(cross(u, 4, -8) + 8) < 1e-5)
      assert.ok(Math.abs(cross(u, -8, 4) - 4) < 1e-5)
    }
    assert.ok(Math.abs(cross(15.5 * s, 6, -1) - 2.49) < 0.04)
  }
  assert.ok(Math.abs(cross(0, 6, 0) - 2.28) < 0.04)
  assert.ok(Math.abs(cross(0, -6, 0) + 0.8) < 0.04)
})

test('世纪之光的两级台阶承托脚底，南北豁口、两侧通道和车行环路保持畅通', () => {
  const x = 39.3, z = 294.9
  for (const s of [-1, 1]) {
    for (const [offset, y] of [[7, 0.047], [6, 0.094], [2.24, 0.19], [2.05, 0.275]]) {
      const Z = z + s * offset
      clear('步行豁口', x, Z)
      assert.ok(Math.abs(height(x, Z) - y) < 1e-5)
    }
    const base = walk(x, z + 7 * s, 0, -7 * s)
    assert.ok(Math.abs((base.z - z) * s - 1.9) < 0.03)
    const planter = walk(x + 8 * s, z, -8 * s, 0)
    assert.ok((planter.x - x) * s > 6)
    const side = walk(x + 3.31 * s, z - 2.45, 0, 4.9)
    assert.ok(Math.abs(side.z - z - 2.45) < 1e-5)
  }
  const ring = campus.data.roads.find(r => r.id === 29724359)
  for (let i = 1; i < ring.points.length; i++) {
    const [a, b] = ring.points[i - 1], [c, d] = ring.points[i]
    const pos = walk(a, b, c - a, d - b)
    assert.ok(Math.hypot(pos.x - c, pos.z - d) < 1e-5)
  }
})
