import assert from 'node:assert/strict'
import { buildCampus } from '../src/model.js'
import { buildGround } from '../src/ground.js'
import { createRoutes } from '../src/routes.js'
import { places } from '../src/places.js'

const model = buildCampus()
const ground = buildGround(model)
const route = createRoutes(ground)
let count = 0
for (const a of places) {
  for (const b of places) {
    const name = a.name + ' → ' + b.name
    const points = route(a, b)
    assert.ok(points.length >= 2, name + ' 路径缺失')
    assert.deepEqual(points[0], { x: a.x, z: a.z }, name)
    assert.deepEqual(points.at(-1), { x: b.x, z: b.z }, name)
    for (let i = 1; i < points.length; i++) {
      assert.ok(ground.clear(points[i - 1], points[i]), name + ' 行走受阻')
    }
    count++
  }
}
console.log('海宁通过 | 快旅 ' + places.length + ' · 站间步行 ' + count + ' · 路线 ' + model.routes.length + ' · 步道 ' + model.walks.length)
