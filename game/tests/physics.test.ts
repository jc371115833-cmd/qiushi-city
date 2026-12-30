import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { drive, stopPlayer } from '../areas/yuquan/src/simulation/motion'
import { neutral, spawnPlayer } from '../areas/yuquan/src/state'
import { Campus } from '../areas/yuquan/src/world/campus'
import { groundY } from '../areas/yuquan/src/world/relief'
import { accelerate, campusCars, steeringLimit } from '../engine/vehicles/drivetrain.js'
import { FixedClock } from '../engine/timing'
import { createDriver, resetVehicleMotion } from '../engine/physics/driver.js'
import { createJump } from '../engine/physics/jump.js'
import { BICYCLE, driveChassis, driveWheels, ridePersonal, type WheelState } from '../engine/physics/wheels'
import { rideYaw } from '../engine/camera/views'
import { clipStride, incline, strideBlend, WALK, walkSpeed, walkStep } from '../engine/physics/walking'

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

const dt = 1 / 60
function fixture(bike: boolean, surface = (_x: number, _z: number) => 0, limited = false) {
  const x = 24.2, z = -344, y = surface(x, z)
  const vehicle = {
    bike, type: bike ? 'bike' : 'sedan', model: { wheel: .345, axle: bike ? .55 : 1.41 },
    position: new Vector3(x, y, z), speed: 0, steer: 0, spin: 0, phase: 0, yaw: 0,
    sprint: false, brake: false, signal: 0, wet: false,
    body: { x, y, z, rot: Math.PI, w: .74, d: 1.86 },
  }
  let wall = false
  const driver = createDriver({
    available: [vehicle], colliders: [], roadside: null, surfaceHeight: surface,
    chassisHeight: (_: unknown, b: typeof vehicle.body) => surface(b.x, b.z),
    clearPath: () => true, blocked: () => wall,
    restricted: () => limited,
  })
  assert(driver.enter(vehicle))
  return { vehicle, driver, block(value: boolean) { wall = value } }
}

const world = new Campus()
test('玉泉实装步行与三区行走器同坡同轨，落地后同步恢复下一跳', () => {
  const pos = { x: 24.2, y: groundY(24.2, -344), z: -344 }
  const p = Object.assign(spawnPlayer(), pos)
  const leap = createJump()
  let vx = 0, vz = 0, jumps = 0
  for (let i = 0; i < 155; i++) {
    const c = neutral()
    c.forward = i < 110 ? 1 : 0
    c.fast = i > 20 && i < 100
    c.jump = i === 25 || i >= 65 && i <= 90
    if (c.jump && leap.launch(pos.y)) jumps++
    const step = walkStep(vx, vz, c.x, c.forward, c.yaw, c.fast, leap.airborne, dt, dir => incline(pos, dir, groundY))
    vx = step.vx
    vz = step.vz
    pos.x += vx * dt
    pos.z += vz * dt
    pos.y = groundY(pos.x, pos.z)
    leap.step(dt, pos.y)
    drive(p, c, dt, world, () => {}, false, false)
    assert.equal(!p.grounded, leap.airborne, '跳跃帧 ' + i)
    assert(Math.abs(p.y - pos.y - leap.lift) < 1e-8, '高度帧 ' + i)
    assert(Math.hypot(pos.x - p.x, pos.z - p.z) < 1e-8, '位置帧 ' + i)
    assert(Math.abs(p.speed - step.speed) < 1e-8)
  }
  assert.equal(jumps, 2)
  assert.equal(p.speed, 0)
})

for (const kind of ['bike','scooter','board','coupe','van','patrol','shuttle'] as const)
test(`玉泉与漫游路面同车逐帧对照：${kind} 雨地坡道、转向、加速、能量和制动`, () => {
  const personal = kind === 'bike' || kind === 'scooter' || kind === 'board'
  const { vehicle, driver } = fixture(personal, groundY)
  const car = Object.assign(vehicle, { type: kind, kind, boost: 100, cycle: null as WheelState | null })
  if (!personal) car.model.axle = campusCars[kind].axle
  const { x, y, z } = vehicle.position
  const p = spawnPlayer()
  Object.assign(p, { x, y, z, ride: { kind, x, z, yaw: 0 } })
  vehicle.wet = true
  for (let i = 0; i < 260; i++) {
    const c = neutral()
    c.forward = i < (kind === 'board' ? 62 : 100) ? 1 : i > 212 ? -1 : 0
    c.x = i > 49 && i < 66 ? .12 : 0
    c.fast = vehicle.sprint = i < 100
    c.brake = kind !== 'board' && i >= 96 && i <= 205
    const result = drive(p, c, dt, world, () => {}, false, false, true)
    driver.drive(vehicle, dt, c.forward, c.x, c.brake)
    assert.equal(result.impact, 0)
    assert(Math.hypot(vehicle.position.x - p.x, vehicle.position.z - p.z) < 1e-8, '分离帧 ' + i)
    assert(Math.abs(vehicle.speed - p.speed) < 1e-8)
    assert(Math.abs(vehicle.yaw - p.yaw) < 1e-8)
    assert.equal(vehicle.brake, p.braking)
    assert.equal(car.cycle?.boost ?? car.boost, p.boost)
    if (i === 205 && kind !== 'board') assert.equal(vehicle.speed, 0)
  }
  assert(vehicle.speed < 0)
})

test('M4 在正向与反向车身坐标系下逐帧共享轴距、湿路转向、坡地制动和倒车', () => {
  const { vehicle, driver } = fixture(false, (_, z) => -.085 * z)
  const car = Object.assign(vehicle, { type: 'm4', wet: true, boost: 100 })
  const axle = car.model.axle = 1.4285
  const state = fresh()
  for (let i = 0; i < 300; i++) {
    const c = { forward: i < 160 ? 1 : -1, fast: i < 90, brake: i >= 130 && i < 250, x: i < 72 ? .4 : -.14 }
    car.sprint = c.fast
    const hill = incline(car.body, state.yaw, (_, z) => -.085 * z, axle)
    driveChassis(state, c, dt, car.type, axle, hill, true)
    driver.drive(car, dt, c.forward, c.x, c.brake)
    assert(Math.abs(car.speed - state.speed) < 1e-8)
    assert(Math.abs(car.yaw - state.yaw) < 1e-8)
    assert.equal(car.boost, state.boost)
    assert.equal(car.brake, state.braking)
  }
  assert(car.speed < 0)
})

test('正面碰墙在玉泉与漫游内都立刻停止，并解除方向和助力', () => {
  const { vehicle, driver, block } = fixture(false, groundY)
  Object.assign(vehicle, { type: 'coupe', speed: 21, sprint: true })
  vehicle.model.axle = campusCars.coupe.axle
  const { x, y, z } = vehicle.position
  const p = Object.assign(spawnPlayer(), { x, y, z, speed: 21, vz: -21, ride: { kind: 'coupe' as const, x, z, yaw: 0 } })
  const wall = Object.create(world)
  wall.hit = () => ({ h: y + 5, d: .01, tag: 'wall', nx: 0, nz: 1 })
  block(true)
  driver.drive(vehicle, dt, 1, .5, false)
  const contact = drive(p, { ...neutral(), forward: 1, x: .5, fast: true }, dt, wall, () => {}, false, false)
  assert(contact.impact > 20 && p.braking && vehicle.brake)
  assert(!p.boosting && !p.steer && !vehicle.steer && !p.speed && !vehicle.speed)
})

test('长轴距接驳车能低速转过院落弯角，高速仍限制横向加速度', () => {
  for (const axle of [campusCars.shuttle.axle, 1.98]) {
    const radius = (speed: number) => 2 * axle / Math.tan(steeringLimit(speed, axle))
    assert(steeringLimit(0, axle) <= Math.PI / 4)
    assert(radius(3.7) < 4.6)
    assert.equal(radius(-3.7), radius(3.7))
    assert(65 ** 2 / radius(65) < 24)
  }
})

test('手刹优先于持续的油门和冲刺，坡上停稳后不会反向滑走', () => {
  for (const initial of [0, 8, -2]) {
    const state = fresh()
    state.vz = -initial
    const pressed = { x: 0, forward: 1, brake: true, fast: true }
    let previous = Math.abs(initial)
    for (let i = 0; i < 180; i++) {
      driveWheels(state, pressed, dt, BICYCLE, 'bike', true, () => -.17)
      assert(Math.abs(state.speed) <= previous)
      assert(!state.boosting && state.braking)
      previous = Math.abs(state.speed)
    }
    assert.equal(state.speed, 0)
  }
  const reverse = fresh()
  driveWheels(reverse, { x: 1, forward: -1, brake: false, fast: false }, dt, BICYCLE, 'bike', true, flat)
  assert(reverse.speed < 0 && reverse.yaw < 0)
})

test('撞墙、复位、下车再上车都清除转向与轮速，水上复位保留赛道', () => {
  const { vehicle, driver, block } = fixture(true)
  for (const collision of [true, false]) {
    for (let i = 0; i < 30; i++) driver.drive(vehicle, dt, 1, .6, false)
    assert(vehicle.speed > 0 && vehicle.steer !== 0)
    if (collision) {
      block(true)
      driver.drive(vehicle, dt, 1, .6, false)
      block(false)
      assert(vehicle.brake)
    } else resetVehicleMotion(vehicle)
    const point = vehicle.position.clone(), heading = vehicle.yaw
    for (let i = 0; i < 20; i++) driver.drive(vehicle, dt, 0, 0, false)
    assert(vehicle.position.equals(point))
    assert.equal(vehicle.yaw, heading)
    assert.equal(vehicle.speed, 0)
    assert.equal(Math.abs(vehicle.steer), 0)
    assert.equal(vehicle.signal, 0)
  }
  vehicle.sprint = true
  driver.drive(vehicle, dt, 1, 1, false)
  assert(driver.exit(vehicle))
  assert(!vehicle.sprint && !vehicle.brake)
  assert(driver.enter(vehicle))
  const position = vehicle.position.clone()
  driver.drive(vehicle, dt, 0, 0, false)
  assert(vehicle.position.equals(position))
  const boat = { kayak: true, speed: 3, steer: 1, effort: 1, brake: true, distance: 17 }
  resetVehicleMotion(boat)
  assert.deepEqual(boat, { kayak: true, speed: 0, steer: 0, effort: 0, brake: false, distance: 17 })
  const p = Object.assign(spawnPlayer(), { jumpLock: .18, padLock: .48, braking: true, sliding: true, vz: -5 })
  stopPlayer(p)
  assert(!p.braking && !p.sliding && !p.vz && !p.jumpLock && !p.padLock)
})

test('长板按住空格只起跳一次，落地后不触发手刹；回望不更改行驶方向', () => {
  const board = { ...fresh(), lift: 0, speed: 6, vz: -6 }
  const controls = { forward: 1, x: 0, fast: false, brake: true }
  ridePersonal(board, controls, dt, 'board', flat, false)
  assert(board.lift > 0 && !board.grounded)
  assert.equal(rideYaw(board.yaw, true), Math.PI)
  for (let i = 0; i < 120; i++) ridePersonal(board, controls, dt, 'board', flat, false)
  assert(board.grounded && !board.braking && board.speed > 6)
  assert.equal(rideYaw(board.yaw, false), 0)
})

test('汽车 Shift 与骑行共享加速消耗，湿路制动距离较长，油门不会抵消手刹', () => {
  const car = { speed: 0, type: 'sedan', sprint: true, boost: 100, boosting: false, wet: false }
  const plain = { ...car, sprint: false }, bike = fresh()
  accelerate(car, dt, 1, false, false)
  accelerate(plain, dt, 1, false, false)
  ridePersonal(bike, { forward: 1, x: 0, fast: true, brake: false }, dt, 'bike', flat, false)
  assert(car.speed > plain.speed && car.boosting && car.boost < 100)
  assert.equal(car.boost, bike.boost)
  car.speed = 10
  const wet = { ...car, wet: true }
  accelerate(car, dt, 1, true, false)
  accelerate(wet, dt, 1, true, false)
  assert(!wet.boosting && wet.speed < 10 && wet.speed > car.speed)
})

test('汽车保留型号加速与地下限速，上坡更慢，下坡更快', () => {
  const speed = (grade: number, limited = false) => {
    const { vehicle, driver } = fixture(false, (_, z) => -z * grade, limited)
    for (let i = 0; i < 10; i++) driver.drive(vehicle, dt, 0, 0, false)
    assert.equal(vehicle.speed, 0)
    for (let i = 0; i < 180; i++) driver.drive(vehicle, dt, 1, 0, false)
    return vehicle.speed
  }
  const level = speed(0)
  assert(speed(.12) < level && speed(-.12) > level)
  assert.equal(speed(-.12, true), 12)
})

test('斜推、跳跃与冲刺共享速度上限，墙只卸掉受阻方向上的速度', () => {
  const stride = (x: number, forward: number, fast: boolean, airborne: boolean) =>
    walkStep(0, 0, x, forward, .33, fast, airborne, dt, () => .11)
  const straight = stride(0, 1, true, false), diagonal = stride(1, 1, true, false)
  assert(Math.abs(diagonal.speed - straight.speed) < 1e-12)
  assert.equal(diagonal.maxSpeed, walkSpeed(true, .11))
  assert.equal(stride(1, 1, true, true).maxSpeed, WALK.sprint)
  assert(stride(0, 1, false, false).speed < straight.speed)
  assert.deepEqual(clipStride(4, -5, 0, -5 * dt, dt), { vx: 0, vz: -5 })
  assert.deepEqual(clipStride(4, -5, -dt, -6 * dt, dt), { vx: 0, vz: -5 })
  assert.deepEqual(clipStride(4, -5, 2 * dt, 0, dt), { vx: 2, vz: 0 })
})
