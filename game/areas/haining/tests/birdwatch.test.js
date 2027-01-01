import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { frameCamera } from '../../../engine/camera/roaming.ts'
import { egretFlock } from '../../../engine/scene/egret.js'
import { openBook, readBook } from '../src/book.js'
import { framedEgret } from '../src/birdwatch.js'
import { reedGeometry } from '../src/reeds.js'
import { lampBoard } from '../src/tasks.js'

test('浅滩植物共用一次绘制，白鹭折翼、收颈、展翼时顶点和包围球一致', () => {
  for (const mobile of [false, true]) {
    const reeds = reedGeometry(mobile)
    assert.ok(reeds.attributes.position.count / 3 < (mobile ? 7500 : 14000))
    assert.equal(reeds.groups.length, 0)
    assert.ok(Number.isFinite(reeds.boundingSphere.radius))
  }
  const make = egretFlock(), { bird, pose } = make(), second = make()
  assert.equal(second.bird.geometry, bird.geometry)
  assert.notEqual(second.bird.skeleton, bird.skeleton)
  const point = new T.Vector3()
  function box(t, dip, spread) {
    pose(t, dip, spread)
    bird.updateMatrixWorld(true)
    bird.skeleton.update()
    const bounds = new T.Box3()
    for (let i = 0; i < bird.geometry.attributes.position.count; i++) {
      const p = bird.getVertexPosition(i, point)
      assert.ok(bird.boundingSphere.containsPoint(p))
      bounds.expandByPoint(p)
    }
    return bounds
  }
  const waiting = box(0, 0, 0), dipping = box(2.5, 1, 0), flying = box(2.5, 0, 1)
  assert.ok(waiting.max.y > .48 && dipping.max.y < .4)
  assert.ok(waiting.max.z < .1)
  assert.ok(flying.max.z - flying.min.z > .87 && flying.max.z - flying.min.z < 1.04)
  assert.ok(flying.min.y > 0)
  for (let i = 0; i < 12; i++) box(i / 30, 0, i / 11)
})

test('长焦跟拍保留手动构图，拒绝画框外、身后和过远的鸟，退出恢复镜头', () => {
  for (const aspect of [16 / 9, 844 / 390, 390 / 844]) {
    const hero = new T.Group(), camera = new T.PerspectiveCamera(57, aspect, .1, 450)
    camera.position.set(848, 1.8, 1002)
    camera.lookAt(853, 2, 995)
    const original = camera.quaternion.clone(), eye = camera.position.clone()
    const shot = frameCamera(camera, hero, true)
    const near = { focus: new T.Vector3(848, .28, 989) }
    const behind = { focus: new T.Vector3(848, .28, 1008) }
    const distant = { focus: new T.Vector3(848, -10, 897) }
    const side = { focus: new T.Vector3(843, .28, 990) }
    shot.follow(near.focus, 170)
    assert.equal(framedEgret([behind, distant, side], camera), undefined)
    assert.equal(framedEgret([behind, near, side], camera), near)
    const degree = camera.fov
    shot.zoom(-1)
    assert.ok(camera.fov < degree)
    shot.turn(1200, 0, 1)
    shot.follow(near.focus)
    assert.equal(framedEgret([near], camera), undefined)
    shot.follow(near.focus, 170)
    assert.equal(framedEgret([near], camera), near)
    shot.toggle()
    shot.restore()
    assert.equal(hero.visible, true)
    assert.ok(camera.position.equals(eye) && camera.quaternion.equals(original))
    assert.equal(camera.fov, 57)
  }
})

test('观鸟只存三种姿态，不改灯影、原编号、书签或跨版本写入规则', () => {
  const old = { version: 1, best: [100, 0, 72], anchor: 'east', visited: ['gate', 'east'], pin: { x: 307, z: 322, yaw: 0 } }
  const ground = { can: () => true }
  let initial = JSON.stringify(old)
  const journal = openBook(ground, { initial, save(record) { initial = JSON.stringify(record) } })
  assert.deepEqual(journal.book, old)
  for (const pose of ['fly', 'still', 'dip']) {
    assert.equal(journal.observe(pose), true)
    assert.equal(journal.observe(pose), false)
  }
  assert.equal(journal.observe('unknown'), false)
  journal.save()
  const { book } = readBook(initial, ground)
  assert.deepEqual(book, { ...old, egrets: ['still', 'dip', 'fly'] })
  assert.deepEqual(readBook('{"egrets":["dip",3,"dip","fake"]}', ground).book.egrets, ['dip'])
  const tasks = lampBoard(book, 1, null, false)
  assert.deepEqual([tasks.completed, tasks.total], [2, 3])
  assert.match(tasks.detail.extra, /河湾观鸟 3\/3/)
  const future = openBook(ground, { initial: '{"version":9}', save: assert.fail })
  future.observe('fly')
  assert.equal(future.save(), 'changed')
})
