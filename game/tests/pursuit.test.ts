import assert from 'node:assert/strict'
import test from 'node:test'
import { AnimationClip, Group, Scene, Vector3 } from 'three'
import { createIncidentWindow, advancePursuit, clearAlert, ESCAPE_TIME, raiseAlert } from '../gameplay/pursuit'
import { createPursuitDisplay, pursuitMessage } from '../ui/hud/pursuit'
import { createPatrol } from '../gameplay/roaming/patrol.js'
import { launch } from '../gameplay/roaming/knockback.js'

const dt = 1 / 60
test('玉泉追逐规则保留可见距离、脱离上限与低速围堵的边界', () => {
  const state = { heat: 0, cooling: 0, capture: 0, seen: false }
  const step = (closest: number, seen = true, near = false, speed = 0) =>
    advancePursuit(state, { seen, near, closest }, speed, 1)
  assert.equal(step(1, true, true), 'idle')
  raiseAlert(state, 110)
  assert.equal(state.heat, 100)
  step(55)
  assert.equal(state.cooling, 1)
  step(56)
  assert.equal(state.cooling, 2.8)
  step(27)
  assert.equal(state.cooling, 3.11)
  step(17)
  assert.equal(state.cooling, 2.23)
  for (let i = 0; i < 10; i++) assert.equal(step(30), 'chasing')
  assert.equal(state.cooling, ESCAPE_TIME * 0.91)
  assert.equal(step(30, false), 'escaped')
  raiseAlert(state, 10)
  assert.equal(state.cooling, 0)
  step(2, true, true, 6.77)
  assert.equal(state.capture, 0)
  step(2, true, true, 6.76)
  assert.equal(state.capture, 0.49)
  step(12)
  assert.equal(state.capture, 0)
  for (let i = 0; i < 2; i++) assert.equal(step(2, true, true), 'chasing')
  assert.equal(step(2, true, true), 'stopped')
  clearAlert(state)
  assert.deepEqual(state, { heat: 0, cooling: 0, capture: 0, seen: false })
})

function fixture(permitted = () => true) {
  const scene = new Scene(), pos = new Vector3()
  const clips = { idle: new AnimationClip('idle', 1, []), run: new AnimationClip('run', 1, []) }
  const walker = { root: new Group(), clips, clone() { return this.root.clone() } }
  walker.root.visible = false // the player is in a car
  const body = { x: 0, z: 0, w: 2, d: 4.6, h: 1.5, rot: Math.PI, driven: true }
  const vehicle = { body, position: pos, speed: 0, yaw: 0, steer: 0, brake: false, bike: false }
  const bike = { x: 10, z: 0, w: 0.74, d: 1.8, h: 1, bike: true, fallen: false }
  const walls: { x: number, z: number, w: number, d: number, h: number }[] = [body, bike]
  const person = {
    index: 4, rejoin: [], permitted, position: new Vector3(0, 0, -2.56),
    action: { kind: 'wave', roll: false, elapsed: 0 },
  }
  const notices: string[] = []
  const button = { innerHTML: '', hidden: true, onclick: () => {}, replaceChildren() { this.innerHTML = '' } }
  const arrow = { hidden: true, style: {}, classList: { toggle() {} } }
  const alert = createPursuitDisplay(button as unknown as HTMLButtonElement, arrow as unknown as HTMLElement,
    message => notices.push(message))
  let releases = 0
  const patrol = createPatrol({
    scene, walker, alert, pos, people: [person], colliders: walls, surfaceHeight: () => 0, permitted,
    notify: (message: string) => notices.push(message), clear: () => { releases++ },
  })
  const advance = (frames: number, eligible = true) => {
    for (let i = 0; i < frames; i++) patrol.tick(dt, vehicle, 0, eligible)
  }
  const impact = (speed = 14, eligible = true) => {
    vehicle.speed = speed
    vehicle.brake = false
    advance(1, eligible)
    vehicle.speed = 0
    vehicle.brake = true
    advance(1, eligible)
  }
  const begin = () => { impact(); advance(35); impact() }
  return {
    scene, pos, vehicle, bike, person, walls, button, notices, patrol, advance, impact, begin,
    releases: () => releases,
  }
}

test('正常刹车、低速接触、非玩家驾驶和专项任务不触发追逐', () => {
  const { vehicle, patrol, impact, advance, scene, notices } = fixture()
  for (let i = 0; i < 3; i++) {
    vehicle.brake = true
    for (let k = 40; k >= 0; k--) {
      vehicle.speed = k * 0.4
      advance(1)
    }
    impact(7.99)
    advance(36)
  }
  vehicle.body.driven = false
  for (let i = 0; i < 3; i++) { impact(); advance(36) }
  vehicle.body.driven = true
  for (let i = 0; i < 3; i++) { impact(15, false); advance(36, false) }
  assert.equal(patrol.active, false)
  assert.equal(patrol.blocked(), undefined)
  assert.equal(scene.children.length, 0)
  assert.deepEqual(notices, [])
})

test('同帧撞倒多人或车棚只记一次，超过六秒的第二次碰撞重新计数', () => {
  const { vehicle, person, bike, advance, impact, patrol, walls } = fixture()
  vehicle.speed = 11
  assert.ok(launch(person, vehicle.body, vehicle, walls, () => 0))
  bike.fallen = true
  advance(1)
  impact()
  advance(368)
  assert.equal(patrol.active, false)
  impact()
  assert.equal(patrol.active, false)
  advance(36)
  vehicle.speed = 9
  person.action = { kind: 'fall', roll: true, elapsed: 0 }
  advance(1)
  assert.equal(patrol.active, true)
})

test('加速拉开距离的首帧立即解除拦停提示，重新减速可以再拦停', () => {
  const { button, vehicle, pos, begin, advance } = fixture()
  begin()
  for (let i = 0; i < 240 && !button.innerHTML.includes('正在拦停'); i++) advance(1)
  assert.match(button.innerHTML, /正在拦停/)
  advance(18)
  vehicle.speed = 12
  vehicle.brake = false
  pos.z -= vehicle.speed * dt
  advance(1)
  assert.match(button.innerHTML, /被发现/)
  vehicle.speed = 0
  advance(1)
  assert.match(button.innerHTML, /正在拦停/)
})

test('巡逻员接近后拦停两秒，暂停不计时，劝导结束才放行，重复出动复用骨架', () => {
  const { scene, patrol, button, vehicle, notices, advance, begin, releases } = fixture()
  begin()
  const guard = scene.getObjectByName('校园巡逻员')!
  assert.ok(guard.visible && guard.position.z > 10)
  assert.equal(button.hidden, false)
  assert.match(button.innerHTML, /被发现/)
  button.onclick()
  assert.match(notices.at(-1)!, /转弯/)
  assert.match(patrol.blocked()!, /追逐/)
  // Entering aerial view freezes the vehicle, even if the old speed is still displayed.
  vehicle.speed = 11
  advance(155)
  assert.ok(guard.position.z > vehicle.body.d / 2 && guard.position.z < 3.5)
  assert.equal(patrol.stopped, false)
  for (let i = 0; i < 90 && !patrol.stopped; i++) advance(1)
  assert.ok(patrol.stopped && patrol.active)
  assert.match(patrol.blocked()!, /劝导/)
  assert.equal(releases(), 1)
  for (let i = 0; i < 200; i++) patrol.tick(0, vehicle, 0)
  vehicle.speed = 12
  advance(119)
  assert.equal(vehicle.speed, 0)
  assert.ok(vehicle.brake && patrol.stopped)
  advance(3)
  assert.equal(releases(), 2)
  assert.equal(patrol.active, false)
  assert.equal(patrol.blocked(), undefined)
  assert.ok(!guard.visible && button.hidden)
  begin()
  assert.equal(scene.children.length, 1)
  assert.ok(guard.visible && patrol.active)
})

test('视线被薄墙阻断时守在墙外，不跟踪墙后玩家，八秒后结束追逐', () => {
  const { scene, pos, walls, patrol, advance, begin, notices } = fixture()
  begin()
  const guard = scene.getObjectByName('校园巡逻员')!
  walls.push({ x: 0, z: 6, w: 26, d: 0.05, h: 3 })
  pos.x = 6
  advance(479)
  assert.ok(patrol.active && !patrol.stopped)
  assert.ok(guard.position.z > 6 && Math.abs(guard.position.x) < 0.01)
  advance(2)
  assert.equal(patrol.active, false)
  assert.match(notices.at(-1)!, /脱离/)
})

test('驶出可见范围或无安全出动位置时自然脱离，不会永久锁住旅行', () => {
  for (const allowed of [true, false]) {
    const { scene, pos, patrol, begin, advance } = fixture(() => allowed)
    begin()
    assert.equal(scene.children.length, Number(allowed))
    assert.ok(patrol.active)
    pos.z -= 86
    advance(260)
    assert.ok(patrol.active)
    advance(10)
    assert.equal(patrol.blocked(), undefined)
  }
})

test('确认回标题时结束本局追逐，重开游戏不被旧巡逻状态锁住', () => {
  const { scene, patrol, button, begin, advance } = fixture()
  patrol.reset()
  begin()
  assert.ok(patrol.active)
  patrol.reset()
  assert.equal(patrol.blocked(), undefined)
  assert.ok(button.hidden && !scene.getObjectByName('校园巡逻员')!.visible)
  begin()
  advance(220)
  assert.ok(patrol.stopped)
  patrol.reset()
  assert.ok(!patrol.stopped && !patrol.active)
  assert.equal(patrol.blocked(), undefined)
})

test('四校巡逻提示统一等级、计时优先级和脱离视线百分比', () => {
  const visible = { heat: 24, cooling: 0, distance: 12, capture: 0, bearing: .3 }
  assert.equal(pursuitMessage(visible).level, 1)
  assert.equal(pursuitMessage({ ...visible, heat: 40 }).level, 2)
  assert.equal(pursuitMessage({ ...visible, heat: 72 }).level, 3)
  const near = { ...visible, distance: 2, capture: .52, closing: true }
  assert.equal(pursuitMessage(near).urgent, true)
  assert.equal(pursuitMessage(near).percent, 52)
  assert.equal(pursuitMessage({ ...near, stopped: 1.6 }).tally, '2 s')
  assert.equal(pursuitMessage({ ...near, yielding: 2 }).urgent, false)
  const escaped = pursuitMessage({ ...visible, bearing: undefined, cooling: 4 })
  assert.equal(escaped.label, '脱离视线')
  assert.equal(escaped.tally, '50%')
})

test('相隔六秒也能接续，暂停不计时，进入任务和复位都清除前一次报告', () => {
  for (const hz of [20, 30, 60, 144]) {
    const incidents = createIncidentWindow()
    assert.equal(incidents.record(false), 0)
    for (let i = 0; i < hz * 6; i++) incidents.step(1 / hz)
    assert.equal(incidents.record(false), 24)
    assert.equal(incidents.record(true), 0)
    incidents.step(1, false)
    assert.equal(incidents.record(false), 0)
    incidents.step(6.1)
    assert.equal(incidents.record(false), 0)
    incidents.reset()
    assert.equal(incidents.record(false), 0)
  }
})

test('近身命中与高速骑行撞停可合并触发，复位后重新计算', () => {
  const { vehicle, patrol, impact, advance, button } = fixture()
  patrol.strike()
  advance(40)
  patrol.reset()
  vehicle.bike = true
  impact()
  assert.ok(!patrol.active)
  advance(40)
  patrol.strike()
  assert.ok(patrol.active)
  advance(1)
  assert.ok(!button.hidden)
  for (let i = 0; i < 2; i++) { advance(32); patrol.strike() }
  advance(1)
  assert.equal((button.innerHTML.match(/class="off"/g) ?? []).length, 0)
  patrol.reset()
  assert.equal(patrol.blocked(), undefined)
})
