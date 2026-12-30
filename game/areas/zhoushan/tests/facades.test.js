import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import campus from '../src/osm.json' with { type: 'json' }
import { makeKit } from '../../../engine/scene/kit.js'
import { ground } from '../src/grounds.js'
import { architecture } from '../src/architecture.js'
import { lakeScreen, terrace } from '../src/facades.js'

// Exercise the real merge and instance paths without WebGL or a DOM.
function fixture() {
  const scene = new T.Scene()
  const kit = makeKit(scene, null, {
    brick: new T.MeshLambertMaterial(),
    stone: new T.MeshLambertMaterial(),
    glass: new T.MeshPhongMaterial(),
    tiles: new T.Texture(),
  })
  kit.sign = kit.poster = () => {}
  return { scene, kit }
}

test('灰瓦山花按区域复用材料，图书馆和南门仍沿用原入口', () => {
  const { scene, kit } = fixture()
  const entries = architecture(kit, campus, ground)
  kit.finish()
  for (const [name, x, z] of [
    ['南门西门房', -27.6, 290.75],
    ['南门东门房', 21.6, 290.75],
    ['图书馆', 0, 34],
  ]) {
    const door = entries.find((entry) => entry.name === name)
    assert.deepEqual([door.x, door.z], [x, z])
  }
  const slopes = scene.children.filter((m) => m.material.map === kit.tiles)
  assert.equal(slopes.length, 1)
  for (const attr of ['position', 'normal', 'uv'])
    assert(slopes[0].geometry.attributes[attr].array.every(Number.isFinite))
  const panels = scene.children.filter((m) => m.material.vertexColors)
  assert.equal(panels.length, 1)
  const geo = panels[0].geometry
  assert(geo.attributes.position.count > 30)
  assert.equal(geo.attributes.position.count, geo.attributes.color.count)
  for (let i = 0; i < geo.attributes.normal.count; i++)
    assert(Math.abs(geo.attributes.normal.getY(i)) < 1e-4)
  // A new mesh per brick or mullion would overwhelm the renderer.
  assert(scene.children.length < 160)
  assert(scene.children.reduce((n, m) => n + (m.isInstancedMesh ? m.count : 0), 0) < 56000)
})

test('远景只略去亚像素窗棂，长焦、高清或靠近时原位还原，不重写实例', () => {
  const { scene, kit } = fixture()
  for (let n = 0; n < 100; n++) {
    const x = n % 10, y = 3 * Math.floor(n / 10)
    kit.box(x, y, 0, 0.068, 1.8, 0.038, 0x536268, 0, undefined, false)
    kit.box(x, y, 1, 1.9, 1.8, 0.077, kit.glass, 0, undefined, false)
    kit.box(x, y, 2, 0.05, 1.8, 0.04, 0x536268)
  }
  kit.box(5, 15, 0, 18, 0.07, 0.02, 0x123456, 0, undefined, false)
  kit.box(5, 16, 0, 2, 0.4, 0.4, 0xcbcacf, 0, undefined, false)
  const adjust = kit.finish()
  assert.equal(scene.children.length, 3)
  const strips = scene.children.find(m => !m.castShadow && m.material !== kit.glass)
  const matrix = strips.instanceMatrix.array.slice()
  const colors = strips.instanceColor.array.slice()
  const camera = new T.PerspectiveCamera(60)
  function frame(distance, height = 400, zoom = 1) {
    camera.position.set(5, 15, distance)
    camera.zoom = zoom
    camera.updateProjectionMatrix()
    adjust(camera, height)
    assert.equal(scene.children.find(m => m.castShadow).count, 100)
    assert.equal(scene.children.find(m => m.material === kit.glass).count, 100)
    return strips.count
  }
  assert.equal(frame(200), 2)
  assert.equal(frame(200, 1200), 102)
  assert.equal(frame(200), 2)
  assert.equal(frame(200, 400, 3), 102)
  assert.equal(frame(200), 2)
  assert.equal(frame(140), 2)
  assert.equal(frame(100), 102)
  assert.equal(frame(140), 102)
  assert.deepEqual(strips.instanceMatrix.array, matrix)
  assert.deepEqual(strips.instanceColor.array, colors)
})

test('教学楼湖面石屏在门楣以上，台阶线脚不侵入划艇区', () => {
  const hall = campus.buildings.find((b) => b.name === '教学楼')
  lakeScreen({
    box(x, y, z, w, h, d) {
      assert(y - h / 2 > 5.28)
      assert(Math.abs(x - hall.x) + w / 2 < hall.w / 2)
      assert(z + d / 2 < hall.z + hall.d / 2 + 3)
    },
  }, hall.x, hall.z + hall.d / 2)
  terrace({
    box(x, y, z, w, h, d) {
      assert(x - w / 2 > 212 && x + w / 2 < 240)
      assert(z + d / 2 < 127)
      assert(y + h / 2 <= 0.71)
    },
  })
})
