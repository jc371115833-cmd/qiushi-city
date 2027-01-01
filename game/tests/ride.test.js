import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene, Vector3 } from 'three'
import { createDriver, resetVehicleMotion } from '../engine/physics/driver.js'

// Only the control surface is faked. Pointer sequences use the production
// transport, bicycle controller, gear and stamina readouts.
function controls(t) {
  const nodes = new Map()
  function node(key) {
    if (!nodes.has(key)) {
      const classes = new Set(), fingers = new Set()
      nodes.set(key, {
        hidden: true,
        classList: {
          add: name => classes.add(name),
          remove: name => classes.delete(name),
          toggle: (name, value) => value ? classes.add(name) : classes.delete(name),
          contains: name => classes.has(name),
        },
        querySelector: child => node(key + ' ' + child),
        querySelectorAll: () => Array.from({ length: 14 }, (_, i) => node('bar' + i)),
        setAttribute(name, value) { this[name] = value },
        removeAttribute(name) { delete this[name] },
        setPointerCapture: id => fingers.add(id),
        hasPointerCapture: id => fingers.has(id),
        releasePointerCapture: id => fingers.delete(id),
        append() {},
      })
    }
    return nodes.get(key)
  }
  const original = globalThis.document
  t.after(() => {
    if (original === undefined) delete globalThis.document
    else globalThis.document = original
  })
  globalThis.document = { querySelector: node, createElement: node, querySelectorAll: () => [] }
  t.mock.method(globalThis, 'setTimeout', () => 0)
  return node
}

test('漫游就地取车保留地图索引和碰撞体，禁骑或有人占位不搬动车辆', async t => {
  const { createBikes } = await import('../gameplay/roaming/bikes.js')
  const colliders = [], pos = new Vector3(0, 0, 0)
  const cycles = createBikes(new Scene(), { colliders }, { drivable: x => x >= 0 }, () => 0,
    [10, 20, 30].map(x => ['单车', x, 0, Math.PI, 0xcccccc]))
  controls(t)
  const { transport } = await import('../ui/roaming/ride.js')
  const rides = transport({ cars: [] }, cycles, colliders)
  const board = cycles.bikes[2]
  rides.refresh(pos, 0, null)
  assert.equal(rides.canTake(), true)
  assert.equal(rides.board('board', 0, []), false, '车身不能跨过禁骑边界')
  pos.x = 4
  rides.refresh(pos, 0, null)
  assert.equal(rides.board('board', 0, [{ position: pos }]), false)
  assert.equal(board.position.x, 30)
  assert.equal(rides.board('board', 0, []), true)
  assert.equal(rides.vehicle, board)
  assert.equal(rides.vehicles[2], board)
  assert.equal(board.body.x, pos.x)
  assert.equal(colliders.length, 3)
  assert.ok(rides.leave())
  const beside = pos.clone()
  beside.x += .7
  rides.refresh(beside, 0, null)
  assert.ok(rides.board('scooter', 0, []))
  assert.ok(rides.vehicle.position.distanceTo(beside) <= 1.27)
  assert.equal(board.position.x, pos.x, '换车不会搬走上次停下的长板')
  assert.equal(colliders.length, 3)
  assert.ok(rides.leave())
})

test('单车踩踏限速，松脚、制动和后退时轮胎仍转，脚不再倒踩', async () => {
  const { createBikes } = await import('../gameplay/roaming/bikes.js')
  for (const hz of [20, 60, 144]) {
    const cycles = createBikes(new Scene(), { colliders: [] }, { drivable: () => true }, () => 0,
      [['单车', 0, 0, Math.PI, 0x299598]])
    const bike = cycles.bikes[0]
    assert.ok(cycles.enter(bike))
    const drive = (gas, brake = false) => cycles.drive(bike, 1 / hz, gas, 0, brake)
    const delta = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a))
    bike.sprint = true
    let fastest = 0
    for (let i = 0; i < hz * 4; ++i) {
      const last = bike.phase
      drive(1)
      fastest = Math.max(fastest, delta(last, bike.phase) * hz)
    }
    assert.ok(fastest > 10 && fastest <= 10.5 + 1e-8, '助力时的踏频')
    bike.sprint = false
    const sprint = bike.phase
    drive(0)
    assert.ok(delta(sprint, bike.phase) > 0 && bike.cycle.cadence < fastest, '松脚后逐渐停下')
    for (let i = 1; i < Math.ceil(.2 * hz); ++i) drive(0)
    assert.equal(bike.cycle.cadence, 0)
    const coast = bike.phase
    for (let i = 0; i < hz; ++i) {
      const last = bike.spin
      drive(0)
      assert.equal(bike.phase, coast)
      assert.ok(delta(last, bike.spin) > 0)
    }
    drive(1)
    assert.ok(delta(coast, bike.phase) > 0)
    const held = bike.phase
    for (let i = 0; i < hz * 4; ++i) drive(1, true)
    assert.equal(bike.phase, held)
    assert.equal(bike.speed, 0)
    for (let i = 0; i < hz; ++i) {
      const last = bike.spin
      drive(-1)
      assert.ok(delta(last, bike.spin) < 0)
      assert.equal(bike.phase, held)
    }
    assert.ok(cycles.exit(bike))
    assert.ok(cycles.enter(bike))
    drive(0)
    assert.equal(bike.phase, held)
  }
})

test('骑行优先可上车目标，双指按住、失焦、复位和下车不残留加速或刹车', async t => {
  const node = controls(t)
  const { transport } = await import('../ui/roaming/ride.js')
  const bike = {
    bike: true, name: '单车', en: 'Bicycle', position: new Vector3(0, 0, -4.8),
    body: { x: 0, y: 0, z: -4.8, rot: Math.PI, d: 1.86, w: .74 },
    model: { axle: .55, wheel: .345 }, speed: 0, spin: 0, phase: 0,
  }
  const bus = { type: 'bus', position: new Vector3(0, 0, -5.5), body: { autonomous: true, d: 8 } }
  const driver = createDriver({
    available: [bike], colliders: [], surfaceHeight: () => 0, chassisHeight: () => 0,
    blocked: () => false, clearPath: () => true,
  })
  let english = false, translate
  const language = {
    tr: (zh, en) => english ? en : zh,
    watch(update) { translate = update; update() },
  }
  const rides = transport({ cars: [bus] }, { ...driver, bikes: [bike] }, [], undefined, undefined, language)
  const run = node('#run'), brake = node('#brake')
  const press = (button, pointerId) => button.onpointerdown({ button: 0, pointerId, preventDefault() {} })
  const pos = new Vector3()
  const refresh = () => rides.refresh(pos, 0, null)
  const step = () => rides.drive(1 / 60, 1, 0, false, [], false, true)
  refresh()
  press(run, 10)
  press(run, 11)
  run.onpointerup({ pointerId: 10 })
  assert(rides.running && run.classList.contains('held'))
  run.onpointercancel({ pointerId: 11 })
  assert(!rides.running && !run.classList.contains('held'))
  press(run, 12)
  rides.releaseButtons()
  assert(!rides.running && !run.hasPointerCapture(12))
  assert.equal(rides.label, '接管巴士')
  pos.set(0, -5.2, -3)
  refresh()
  assert.equal(rides.label, '')
  pos.y = 0
  refresh()
  assert.equal(rides.label, '骑单车')
  press(run, 13)
  assert(rides.board())
  assert(!rides.running && !run.hasPointerCapture(13))
  refresh()
  assert(node('#hud').classList.contains('riding-bike'))
  assert.equal(node('#run span').textContent, '加速')
  press(run, 1)
  press(run, 2)
  run.onpointerup({ pointerId: 1 })
  for (let i = 0; i < 30; i++) step()
  refresh()
  assert(bike.sprint && bike.wet && bike.speed > 0)
  assert.equal(node('#gear').textContent, 'BOOST')
  assert(node('bar0').classList.contains('on') && !node('bar13').classList.contains('on'))
  english = true
  translate()
  assert.equal(node('#run span').textContent, 'Boost')
  assert.equal(node('#brake span').textContent, 'Brake')
  assert.equal(node('#rideStatus .vehicle-name').textContent, 'Bicycle')
  assert.equal(rides.label, 'Get off')
  assert.ok(run.hasPointerCapture(2))
  press(brake, 3)
  step()
  assert(bike.brake && !bike.cycle.boosting)
  run.onlostpointercapture({ pointerId: 2 })
  brake.onpointercancel({ pointerId: 3 })
  step()
  assert(!bike.sprint && !bike.brake)
  press(run, 4)
  press(brake, 5)
  const point = bike.position.clone(), boost = bike.cycle.boost
  assert(bike.speed > 0 && boost < 100)
  rides.refresh(pos, 2, null)
  assert(!run.hasPointerCapture(4) && !brake.hasPointerCapture(5))
  assert(!bike.speed && !bike.brake && !bike.sprint)
  assert.equal(bike.cycle.boost, boost)
  assert.equal(bike.cycle.cadence, 0)
  const stoppedPhase = bike.phase
  refresh()
  for (let i = 0; i < 60; i++) rides.drive(1 / 60, 0, 0, false, [])
  assert.equal(rides.vehicle, bike)
  assert.equal(bike.phase, stoppedPhase)
  assert(bike.position.equals(point))
  press(run, 6)
  step()
  assert(bike.speed > 0)
  rides.resetMotion()
  assert(!bike.speed && !bike.sprint)
  assert(rides.leave(true))
  refresh()
  run.onpointerup({ pointerId: 6 })
  assert(!rides.running)
  assert.equal(run['aria-pressed'], 'false')
  assert.equal(node('#run span').textContent, 'Run')
  assert.match(run.title, /Hold to run/)
  english = false
  translate()
  assert.equal(node('#run span').textContent, '奔跑')
  assert.match(run.title, /按住奔跑/)
  assert(!node('#hud').classList.contains('riding-bike'))
  press(run, 7)
  assert(rides.running && run['aria-pressed'] === 'true')
  run.onpointerup({ pointerId: 7 })
  assert(!rides.running && run['aria-pressed'] === 'false')
})

test('皮划艇返岸和汽车下车使用对应提示，切换时释放旧刹车状态', async t => {
  const node = controls(t)
  const { transport } = await import('../ui/roaming/ride.js')
  const vehicle = x => ({ speed: 0, body: {}, position: new Vector3(x, 0, 0) })
  const car = { ...vehicle(30), type: 'm4', name: 'M4' }
  const boat = { ...vehicle(0), kayak: true, name: '皮划艇', number: 1 }
  const controller = { enter: () => true, exit: v => v.position }
  const rides = transport({ ...controller, cars: [car] }, { bikes: [] }, [], { ...controller, boats: [boat] })
  const classes = node('#hud').classList
  for (const v of [boat, car]) {
    rides.refresh(v.position, 0, null)
    assert(rides.board())
    v.brake = true
    rides.refresh(v.position, 0, null)
    assert(classes.contains('driving'))
    assert.equal(classes.contains('paddling'), v === boat)
    assert.equal(rides.label, v === boat ? '返岸下艇' : '下车')
    assert.equal(node('#brake span').textContent, v === boat ? '停艇' : '刹车')
    assert(node('#brake').classList.contains('applied'))
    assert(rides.leave())
    assert(!node('#brake').classList.contains('applied'))
    assert(!classes.contains('paddling'))
    rides.refresh(v.position, 0, null)
    assert(!classes.contains('driving'))
  }
})

test('航拍停艇保留六门挑战的计时、已过浮标与艇位', async t => {
  controls(t)
  const { transport } = await import('../ui/roaming/ride.js')
  const { createPaddling } = await import('../areas/zhoushan/src/kayak.js')
  const course = createPaddling(), boat = course.boats[0]
  const rides = transport({ cars: [] }, { bikes: [] }, [], course)
  rides.refresh(boat.position, 0, null)
  assert(rides.board())
  course.challenge()
  for (let i = 0; i < 390; i++) rides.drive(1 / 60, 1, 0, false, [])
  assert(boat.speed > 0 && course.race.next === 1)
  const point = boat.position.clone(), race = { ...course.race }
  rides.refresh(boat.position, 2, null)
  assert.equal(boat.speed, 0)
  assert.equal(rides.vehicle, boat)
  assert.deepEqual(course.race, race)
  rides.refresh(boat.position, 1, null)
  rides.drive(1 / 60, 0, 0, false, [])
  assert(boat.position.equals(point))
  assert(course.race.next === 1 && course.race.elapsed > race.elapsed)
})

test('长板腾空切换航拍立即落回当前楼层，二次复位不重复扣除离地高度', () => {
  const car = {
    bike: true, kind: 'board', speed: 7, position: new Vector3(17, 3.95, -2),
    cycle: {lift: .95, vertical: 1, grounded: false, heldJump: true, boost: 61},
  }
  resetVehicleMotion(car)
  resetVehicleMotion(car)
  assert.equal(car.position.y, 3)
  assert.equal(car.cycle.lift, 0)
  assert.equal(car.cycle.vertical, 0)
  assert.equal(car.cycle.heldJump, false)
  assert.equal(car.cycle.boost, 61)
  assert.equal(car.cycle.grounded, true)
})
