import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { buildCampus, metres } from '../src/model.js'
import { limits } from '../src/ground.js'
import { southGate } from '../src/southGate.js'
import { laneOffset } from '../src/southApproach.js'
import { passingCars, seesSouth } from '../src/southTraffic.js'

const model = buildCampus()
const { vertices, groups, routes, roadStart } = model

test('道路替换组保留完整三角形和有效坐标', () => {
  assert.equal(vertices.length % 15, 0)
  assert.ok(vertices.every(Number.isFinite))
  const roads = groups.filter((g) => g.start >= roadStart)
  assert.deepEqual(
    roads.map((g) => g.name),
    ['Walk', 'Asphalt', 'Kerb', 'Crossings', 'SouthGate', 'Haizhou', 'Paths'],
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

const index = groups.findIndex(group => group.name === 'Haizhou')
const begin = groups[index].start * 5, end = groups[index + 1].start * 5

test('南门外的路景在可玩区域以外，不增加校内树位或碰撞，不阻挡南门中线', () => {
  assert.ok((end - begin) / 15 < 6000)
  for (let i = begin; i < end; i += 5) {
    const x = vertices[i], y = vertices[i + 1], z = vertices[i + 2]
    assert.ok(Number.isFinite(x + y + z) && z > limits.south)
    if (z < 612 && Math.abs(x - southGate.x) < 5) assert.ok(y < 0.3)
  }
  assert.ok(model.solids.every(s => s.z <= limits.south))
  assert.ok(model.trees.every(([, z]) => z <= limits.south))
  assert.ok(model.backdrop.lamps.every(([, z]) => z > limits.south))
  assert.ok(model.backdrop.trees.length > 0 && model.backdrop.trees.length < 500)
  for (const [x, z, r, h] of model.backdrop.trees) {
    assert.ok(z > limits.south && Number.isFinite(x + z + r + h) && h > r && r > 0)
    assert.ok(z < 590 || z > 610)
    if (z >= 610 && z < 780) assert.ok(Math.abs(x - southGate.x) > 8)
  }
})

// Inspect the rendered triangles. There are deliberately no route edges
// or contact samples for the roads beyond the playable boundary.
function covers(material) {
  const patches = []
  for (let i = groups[index - 1].start * 5; i < end; i += 15) {
    if (vertices[i + 4] !== material) continue
    const x = vertices[i], z = vertices[i + 2]
    const a = vertices[i + 5] - x, b = vertices[i + 7] - z, c = vertices[i + 10] - x, d = vertices[i + 12] - z
    const det = a * d - b * c
    patches.push((X, Z) => {
      const u = ((X - x) * d - (Z - z) * c) / det, w = ((Z - z) * a - (X - x) * b) / det
      return u >= -1e-5 && w >= -1e-5 && u + w <= 1.00001
    })
  }
  return (x, z) => assert.ok(patches.some(has => has(x, z)), 'missing surface ' + material + ' at ' + [x, z])
}

test('南门双弧车道衔接分隔式海州东路，过路口后保留南北轴和东西岸水面', () => {
  const road = covers(2), water = covers(4)
  for (const s of [-1, 1]) {
    for (let z = 558; z <= 591; z += 0.25)
      for (const dx of [-1.6, 0, 1.6]) road(southGate.x + s * laneOffset(z) + dx, z)
    for (let x = 167; x < 447; x += 0.5) road(x, 600 + s * 4)
    for (let z = 600; z < 766; z += 0.5) road(southGate.x + s * 3, z)
    water(southGate.x + s * 22, 574)
  }
  water(398, 670)
})

test('朝校内不画门外远景，转身、人像宽视角和低角度灯影可立即恢复', () => {
  const camera = new T.PerspectiveCamera(56, 844 / 390, 0.19, 3500)
  const sun = new T.DirectionalLight()
  sun.position.set(0, 1, 0.54)
  camera.position.set(307 * metres, 1.4, 563 * metres)
  assert.equal(seesSouth(camera, sun, metres), false)
  camera.rotation.y = Math.PI
  assert.equal(seesSouth(camera, sun, metres), true)
  camera.rotation.y = Math.PI / 4
  assert.equal(seesSouth(camera, sun, metres), true)
  camera.aspect = 1
  camera.updateProjectionMatrix()
  assert.equal(seesSouth(camera, sun, metres), false)
  camera.rotation.y = 0
  sun.position.y = 0.18
  assert.equal(seesSouth(camera, sun, metres), true)
})

test('校外车流合批，往返车辆靠右行驶且不会驶入校内', () => {
  const group = new T.Group()
  const update = passingCars(group, new T.MeshLambertMaterial())
  assert.equal(group.children.length, 1)
  const [cars] = group.children
  assert.ok(cars.isInstancedMesh && cars.count > 1)
  const m = new T.Matrix4()
  for (let time = 0; time <= 180; time++) {
    update(time)
    for (let i = 0; i < cars.count; i++) {
      cars.getMatrixAt(i, m)
      const [x, y, z] = m.elements.slice(12)
      assert.ok(z > 591 && z < 609 && z > limits.south)
      assert.ok((z - 600) * m.elements[0] > 0)
      assert.ok(cars.boundingSphere.containsPoint(new T.Vector3(x, y, z)))
      assert.ok(m.determinant() > 0)
    }
  }
})
