import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { anchorView, aerialView, roomView, stopView } from '../engine/scene/arrival'
import { createChaseCamera } from '../engine/camera/chase.js'
import { chooseView, preferredView } from '../engine/camera/views'
import { keyAction } from '../engine/controls'
import { registerLevels } from '../engine/physics/levels.js'

test('普通镜头只在跟随与第一人称间轮换，旧档航拍不随旅行恢复', () => {
  assert.equal(keyAction('KeyC', false, 'unified'), 'perspective')
  assert.equal(keyAction('KeyV', false, 'legacy'), 'perspective')
  assert.equal(preferredView(2), 0)
  for (const saved of [0, 1, 2]) {
    const normal = preferredView(saved)
    assert.equal(chooseView(normal, saved, 'perspective'), 1 - normal)
    assert.equal(chooseView(1 - normal, saved, 'perspective'), normal)
    assert.equal(chooseView(normal, saved, 'view2'), 2)
    assert.equal(chooseView(2, saved, 'view2'), normal)
    assert.equal(chooseView(2, saved, 'perspective'), normal)
    for (const current of [0, 1, 2]) {
      assert.equal(chooseView(current, saved, 'view0'), 0)
      assert.equal(chooseView(current, saved, 'view1'), 1)
    }
  }
})

test('普通起点、楼内侧室、锚点及航拍使用同一视角约定', () => {
  const stops = [['门', 1, 2, 3], ['车库', 6, 7, 8, -5, 0]] as const
  const mobile = stopView(stops, 0, .62)
  assert.equal(mobile.fov, 68)
  assert.equal(mobile.distance, 5.3)
  assert.equal(stopView(stops, 0, 1.5).fov, undefined)
  assert.equal(stopView(stops, 1, .5).pitch, 0)
  assert.equal(stopView(stops, 1, .5).y, -5)
  const room = { base: 12, rot: 1 }
  assert.equal(roomView(room, 'left', 1).u, -6.4)
  assert.equal(roomView(room, 'right', 1).mode, 1)
  assert.equal(roomView(room, 'outside', 1).mode, 0)
  assert.equal(roomView(room, 'inside', 2).yaw, -1)
  assert.equal(anchorView({yaw: 2, deck: true}).mode, 1)
  assert.equal(aerialView({ x: 0, z: 0, left: -1, right: 1, top: 2, bottom: 3, size: 2000 }).max, 1600)
})

test('跟随相机只受同层障碍约束，切换人像、骑行和航拍时重建构图', () => {
  const camera = new PerspectiveCamera(52, 1.6)
  const walls = [{x: 0, z: 2, w: 6, d: 1, h: 8, low: true}]
  registerLevels(walls, (_x: number, _z: number, y: number) => y < -1,
    (wall: {low: boolean}, lower: boolean) => wall.low === lower)
  const view = createChaseCamera(camera, walls, () => -5, {})
  const frame = {
    pos: new Vector3(), yaw: 0, pitch: 0, bodyAngle: 0, mode: 0, room: null, deck: false,
    basement: false, tight: 0, vehicle: null, cramped: false, distance: 5.5,
    fly: new Vector3(13, 0, 25), drone: 500, selfie: null, kick: null, leap: {lift: 0}, s: 0, c: 1,
  }
  assert.ok(view.aim(frame))
  assert.equal(camera.position.z, 5.5)
  walls[0].low = false
  view.aim(frame)
  assert.ok(camera.position.z < 1)
  for (const [kind, expected] of [
    ['bike', [0, 1.636, .137]], ['scooter', [0, 1.531, .102]], ['board', [.09, 1.723, -.244]],
  ] as const) {
    const vehicle = { bike: true, kind }
    view.aim({ ...frame, vehicle, mode: 1 })
    assert(camera.position.distanceTo(new Vector3(...expected)) < 1e-8)
    view.aim({ ...frame, vehicle, mode: 1, yaw: Math.PI, c: -1 })
    assert(camera.position.z > .47 && camera.getWorldDirection(new Vector3()).z > .99)
    for (const lean of [-.3, .3]) for (const mode of [0, 1]) {
      const body = lean > 0 ? { driven: true, w: .74 } : undefined
      const turning = { ...vehicle, body, cycle: { lean } }
      const yaw = .4, heading = .45
      view.aim({ ...frame, vehicle: turning, mode, pitch: -.21, yaw, bodyAngle: heading, s: Math.sin(yaw), c: Math.cos(yaw) })
      const right = new Vector3(1, 0, 0).applyQuaternion(camera.quaternion)
      assert.ok(Math.abs(right.y) < 1e-6, '压弯时地平线保持水平')
      if (mode === 1) {
        const eye = camera.position.clone().applyAxisAngle(new Vector3(0, 1, 0), heading - Math.PI)
        assert.ok(Math.abs(eye.y - expected[1]) < 1e-6, '眼高不随车身起伏')
        if (kind === 'board') assert.ok(Math.abs(eye.x + .09) < 1e-6)
        else assert.ok(eye.x * lean < 0 && Math.abs(eye.x) <= .290001, '眼位跟随肩膀侧移且不越过车体边缘')
      }
    }
  }
  view.aim({ ...frame, vehicle: { type: 'm4', model: { h: 1.397, d: 4.801 } }, mode: 1, yaw: Math.PI, c: -1 })
  assert(camera.position.z > 2 && camera.position.y > 1.397)
  view.aim({ ...frame, mode: 2, pitch: -Math.PI / 2 })
  assert.ok(camera.position.distanceTo(new Vector3(13, 500, 25)) < .0001)
  const portrait = { ...frame, selfie: {orbit: 0, tilt: 0, height: .5} }
  assert.equal(view.aim(portrait), true)
  const fill = { position: new Vector3(), intensity: 0 }
  const faceCenter = (v: Vector3) => v.set(0, .98, 0)
  view.portrait(null, fill, false, { faceCenter })
  const normal = camera.fov
  view.aim(portrait)
  view.portrait(null, fill, false, { faceCenter, mini: true })
  assert.ok(camera.fov > normal * 1.35)
  assert.ok(faceCenter(new Vector3()).sub(camera.position).normalize().distanceTo(camera.getWorldDirection(new Vector3())) < .0001)
  assert.equal(portrait.selfie.height,.5)
  view.aim(portrait)
  view.portrait(null, fill, false, { faceCenter })
  assert.equal(camera.fov, normal)
  walls[0].z = -.9
  assert.equal(view.aim(portrait), false)
})
