import assert from 'node:assert/strict'
import test from 'node:test'
import { buildCampus } from '../src/model.js'

const { vertices, groups, routes, roadStart } = buildCampus()

test('道路替换组保留完整三角形和有效坐标', () => {
  assert.equal(vertices.length % 15, 0)
  assert.ok(vertices.every(Number.isFinite))
  const roads = groups.filter((g) => g.start >= roadStart)
  assert.deepEqual(
    roads.map((g) => g.name),
    ['Walk', 'Asphalt', 'Kerb', 'Crossings', 'SouthGate', 'Paths'],
  )
  for (const [i, g] of groups.entries()) {
    assert.equal(g.start % 3, 0)
    assert.ok(g.start < (groups[i + 1]?.start ?? vertices.length / 5), g.name)
  }
})

test('南环路闭合，东路口连接书院支路', () => {
  const loop = routes.find((r) => r.width === 4.7)
  assert.deepEqual(loop.p[0], loop.p.at(-1))
  assert.deepEqual(loop.p[0], [307, 534.7])
  assert.ok(routes.some(({ p }) => p[0][0] === 428 && p[0][1] === 316 && p.at(-1)[0] === 548))
  for (const { p, width } of routes) {
    assert.ok(width > 0)
    for (let i = 1; i < p.length; i++) assert.notDeepEqual(p[i - 1], p[i])
  }
})
