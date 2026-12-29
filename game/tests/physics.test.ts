import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { FixedClock } from '../engine/timing'
import { createDriver } from '../engine/physics/driver.js'
import { createJump } from '../engine/physics/jump.js'
import { BICYCLE, driveWheels, type WheelState } from '../engine/physics/wheels'
import { incline, strideBlend, WALK, walkSpeed } from '../engine/physics/walking'

const fresh = (): WheelState => ({
  vx: 0, vz: 0, speed: 0, yaw: 0, steer: 0, lean: 0, boost: 100, grounded: true,
  braking: false, boosting: false, sliding: false,
})
const flat = () => 0

function ride(fps: number) {
  const clock = new FixedClock()
  const state = fresh()
  const bike = {
    bike: true, model: { wheel: 0.33 }, position: new Vector3(), speed: 0, steer: 0,
    spin: 0, phase: 0, yaw: 0, sprint: false,
    body: { x: 0, y: 0, z: 0, rot: Math.PI, w: 0.74, d: 1.86 },
  }
  const traffic = createDriver({
    available: [bike], colliders: [], roadside: null, surfaceHeight: flat,
    chassisHeight: flat, clearPath: () => true, blocked: () => false,
    accelerate: assert.fail, steeringLimit: assert.fail,
  })
  assert(traffic.enter(bike))
  const path: number[][] = []
  let x = 0, z = 0, count = 0, stoppingDistance = 0
  for (let i = 0; i < fps * 6; i++) {
    clock.advance(1 / fps, step => {
      const forward = count < 150 ? 1 : count < 300 ? 0 : -1
      const steer = count >= 90 && count < 120 ? 0.45 : 0
      const brake = count >= 150 && count < 300
      const fast = bike.sprint = count < 60
      driveWheels(state, { forward, x: steer, brake, fast }, step, BICYCLE, 'bike', true, flat)
      traffic.drive(bike, step, forward, steer, brake, [])
      x += state.vx * step
      z += state.vz * step
      if (brake) stoppingDistance += Math.hypot(state.vx, state.vz) * step
      assert(Math.hypot(x - bike.position.x, z - bike.position.z) < 1e-8)
      assert(Math.abs(state.speed - bike.speed) < 1e-8)
      assert(Math.abs(state.yaw - bike.yaw) < 1e-8)
      if (++count % 30 === 0) path.push([x, z, state.speed, state.yaw])
    })
  }
  assert.equal(count, 360)
  assert(path[3][0] > 0 && path[3][1] < 0 && path[3][3] > 0)
  assert(path[4][2] > 8 && path[9][2] === 0)
  assert.equal(state.speed, -BICYCLE.reverse)
  assert(stoppingDistance > 3 && stoppingDistance < 10)
  return { path, stoppingDistance }
}

test('两种车身坐标下的单车逐步同轨，30、60、120 帧的加速、转向、制动与倒车一致', () => {
  const reference = ride(60)
  assert.deepEqual(ride(30), reference)
  assert.deepEqual(ride(120), reference)
})

test('步行、奔跑、跳跃的速度和触地时间与帧率无关', () => {
  const walk = (fps: number) => {
    const clock = new FixedClock()
    const jump = createJump()
    let x = 0, velocity = 0, apex = 0, landed = 0, count = 0
    jump.launch(0)
    for (let i = 0; i < fps * 3; i++) {
      clock.advance(1 / fps, dt => {
        const input = count < 120 ? 1 : 0
        const target = input * walkSpeed(count >= 60, 0)
        velocity += (target - velocity) * strideBlend(input, jump.airborne, dt)
        x += velocity * dt
        jump.step(dt, 0)
        count++
        if (!jump.airborne && !landed) landed = count
        apex = Math.max(apex, jump.lift)
      })
    }
    assert.equal(landed, 46)
    assert(Math.abs(apex - WALK.jumpImpulse ** 2 / (2 * WALK.gravity)) < 0.001)
    assert(velocity < 0.00001)
    return x
  }
  assert.equal(walk(30), walk(60))
  assert.equal(walk(60), walk(120))
  assert.equal(walkSpeed(false, 0), 4.84)
  assert.equal(walkSpeed(true, 0), 8.24)
})

test('上坡减速，下坡顺势滑行，静止单车不沿坡倒滑，取样不会误把相邻楼层当斜坡', () => {
  const p = { x: 0, y: 0, z: 0 }
  const hill = incline(p, 0, (_, z) => -z * 0.15)
  assert(hill > 0)
  assert(walkSpeed(true, hill) < walkSpeed(true, 0))
  assert(walkSpeed(true, -hill) > walkSpeed(true, 0))
  assert.equal(incline(p, 0, (_, z) => z > 0 ? 0 : -5.2), 0)
  const state = fresh()
  const coast = { forward: 0, x: 0, fast: false, brake: false }
  driveWheels(state, coast, 1 / 60, BICYCLE, 'bike', true, () => hill)
  assert.equal(state.speed, 0)
  state.vz = -5
  driveWheels(state, coast, 1 / 60, BICYCLE, 'bike', true, () => -hill)
  assert(state.speed > 5)
})
