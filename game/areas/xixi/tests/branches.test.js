import assert from 'node:assert/strict'
import test from 'node:test'
import { testNotebookScene } from '../../../tests/notebookScene.js'
import { campus } from '../src/locations.js'
import { furnish } from '../src/furniture.js'
import { branchTraffic, campusWalks } from '../src/routes.js'

const { height, walk, clear } = testNotebookScene(campus, { branchTraffic, campusWalks, furnish, room: 'humanities' })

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
