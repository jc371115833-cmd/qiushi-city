import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Vector3 } from 'three'
import { createJournal, missions, openMissionJournal, missionKey } from '../src/missionJournal.js'
import { createPaddling, gates } from '../src/kayak.js'
import { stops } from '../src/locations.js'
import { architecture } from '../src/architecture.js'
import { ground } from '../src/grounds.js'
import { driving } from '../src/traffic.js'
import { moveWithCollisions } from '../../../engine/avatar/walker.js'
import { trailStart, trailPath, trailCheckpoints } from '../src/towerTrail.js'
import data from '../src/osm.json' with { type: 'json' }

const blank = () => createJournal(() => null, () => {})
const dt = 0.05
const active = { active: true, mode: 0 }
const [survey, courier] = missions
const yellowBike = { x: 4.05, z: 315 }

// Trace straight segments at game speeds and pass every frame to the check.
function travel(start, end, step) {
  const dx = end.x - start.x, dz = end.z - start.z
  const frames = Math.ceil(Math.hypot(dx, dz) / (5 * dt))
  for (let i = 1; i <= frames; i++) step({ x: start.x + dx * i / frames, z: start.z + dz * i / frames })
}

test('东海步行和单车目标连线不穿建筑、校名墙和水面', () => {
  const noop = () => {}
  const walls = []
  const kit = {
    colliders: walls, mesh: noop, box: noop, cylinder: noop, roof: noop, sign: noop, poster: noop,
    obstacle(x, z, w, d, rot = 0, h = 20) { walls.push({ x, z, w, d, rot, h }) },
  }
  architecture(kit, data, ground)
  const [, x, z] = stops[12]
  const walker = new Vector3(x, 0, z)
  for (const target of survey.route) {
    travel(walker.clone(), target, (p) => {
      moveWithCollisions(walker, p.x - walker.x, p.z - walker.z, walls)
      assert(Math.hypot(walker.x - p.x, walker.z - p.z) < 1e-6, target.label)
    })
  }
  const bikes = driving(kit, data, ground, [])
  let from = yellowBike
  for (const target of courier.route) {
    const rot = Math.atan2(target.x - from.x, target.z - from.z)
    travel(from, target, (p) => {
      assert.equal(bikes.blocked({ ...p, rot, w: 0.74, d: 1.86 }, null, []), false, JSON.stringify(p))
    })
    from = target
  }
})

test('东海观测只在圈内停稳时采样，腾空和离开会打断，菜单及航拍暂停', () => {
  const journal = blank()
  assert(journal.start('survey'))
  assert(!journal.start('courier'))
  const a = survey.route[0]
  const sample = (props = {}) => journal.step(dt, { ...active, pos: a, ...props })
  for (let i = 0; i < 23; i++) sample()
  assert.equal(journal.run.next, 0)
  const time = journal.run.elapsed
  sample({ active: false })
  sample({ mode: 2 })
  assert.equal(journal.run.elapsed, time)
  sample({ airborne: true })
  assert.equal(journal.run.hold, 0)
  sample()
  sample({ pos: { x: a.x, z: a.z + 0.5 } })
  assert.equal(journal.run.hold, 0)
  sample()
  for (let i = 0; i < 23; i++) sample()
  assert.equal(sample().kind, 'checkpoint')
  assert.equal(journal.run.next, 1)
  assert.equal(sample({ pos: survey.route[1] }).kind, 'cancel')
  assert.equal(journal.run, null)
  assert.equal(journal.score, 0)
})

test('从东海实验室入口实走三站，重新开局不保留未完成委托', () => {
  let raw
  const open = () => createJournal(() => raw, (s) => { raw = s })
  const journal = open()
  journal.start('survey')
  let pos = { x: stops[12][1], z: stops[12][2] }
  const walk = (p) => journal.step(dt, { ...active, pos: p })
  walk(pos)
  for (const target of survey.route) {
    travel(pos, target, walk)
    pos = target
    for (let i = 0; i < Math.round(target.hold / dt); i++) walk(pos)
  }
  assert.equal(journal.run, null)
  assert.equal(journal.score, survey.reward)
  assert(journal.best.survey > 20)
  journal.start('courier')
  const restored = open()
  assert.equal(restored.run, null)
  assert.deepEqual(restored.best, journal.best)
  assert.equal(restored.score, survey.reward)
})

test('骑行按顺序通过两段，最后必须刹停交付，换车或弃单不计分', () => {
  const journal = blank()
  const vehicle = { bike: true, speed: 5 }
  const ride = (pos) => journal.step(dt, { ...active, pos, vehicle })
  journal.start('courier')
  const [gate, road, library] = courier.route
  ride(road)
  assert.equal(journal.run.next, 0)
  journal.abandon()
  assert.equal(journal.score, 0)
  journal.start('courier')
  assert.equal(journal.step(dt, { ...active, vehicle: { type: 'm4' } }).kind, 'cancel')
  journal.start('courier')
  journal.step(dt, active)
  assert.equal(journal.run.elapsed, 0)
  travel(yellowBike, gate, ride)
  assert.equal(journal.run.next, 1)
  travel(gate, road, ride)
  travel(road, library, ride)
  assert.equal(journal.run.next, 2)
  for (let i = 0; i < 20; i++) ride(library)
  assert.equal(journal.score, 0)
  vehicle.speed = 0
  for (let i = 0; i < 15; i++) ride(library)
  assert.equal(ride(library).reward, courier.reward)
  assert.equal(journal.run, null)
})

test('六门挑战跟随真实划艇计时，退出重置进度，冲线只发放一次', () => {
  const journal = blank()
  const game = createPaddling()
  const boat = game.boats[0]
  const sync = () => journal.step(dt, { ...active, vehicle: game.current, race: game.race })
  journal.start('regatta')
  game.enter(boat)
  game.challenge()
  game.drive(boat, 8, 1, 0, false)
  sync()
  assert.equal(journal.run.next, 1)
  game.challenge()
  sync()
  assert.equal(journal.run.next, 0)
  game.challenge()
  for (let i = 0; i < 1800 && journal.run; i++) {
    const g = gates[game.race.next]
    const error = Math.atan2(g.x - boat.position.x, boat.position.z - g.z) - boat.yaw
    const turn = Math.atan2(Math.sin(error), Math.cos(error))
    game.drive(boat, dt, Math.abs(turn) > 0.7 ? 0.5 : 1, Math.max(-1, Math.min(1, 2 * turn)), false)
    sync()
  }
  assert.equal(game.race.next, gates.length)
  assert.equal(journal.best.regatta, game.race.elapsed)
  assert.equal(journal.run, null)
  assert.equal(sync(), undefined)
  assert.equal(journal.score, 100)
})

test('重玩只更新最佳用时，重载保留积分，损坏或禁用存储仍可完成', () => {
  let raw = '{'
  const open = () => createJournal(() => raw, (value) => { raw = value })
  const finish = (journal, seconds) => {
    journal.start('regatta')
    return journal.step(dt, {
      ...active, vehicle: { kayak: true }, race: { started: true, next: gates.length, elapsed: seconds },
    })
  }
  const first = open()
  assert.equal(finish(first, 72).reward, 100)
  const retry = open()
  assert.equal(retry.score, 100)
  assert(!finish(retry, 80).record)
  assert.equal(open().best.regatta, 72)
  assert.equal(finish(retry, 61).reward, 0)
  assert.equal(open().best.regatta, 61)
  assert.equal(open().score, 100)
  raw = '{"survey":-10,"courier":"1","regatta":0,"other":1}'
  assert.equal(open().score, 0)
  const fail = () => { throw new Error('disabled') }
  const blocked = createJournal(fail, fail)
  assert.equal(finish(blocked, 64).saved, false)
  assert.equal(blocked.score, 100)
})

const [x, z] = trailPath.at(-1)
const room = { e: { kind: 'tower', x, z } }
const night = { ...active, isNight: true, deck: false }
const lobby = { ...night, room, pos: { x, z: z - 2.6 } }
const deck = { ...night, room, deck: true, pos: { x: x - 2, z: z - 6.1 } }

function climb(journal) {
  assert(journal.start('beacon'))
  let pos = trailStart
  const passed = []
  for (const [x, z] of trailPath) {
    if (x < trailStart.x) continue
    const end = { x, z }
    travel(pos, end, (p) => {
      const result = journal.step(dt, { ...night, pos: p })
      if (result) passed.push(result.label)
    })
    pos = end
    // The visible enter button can take us inside before the last ring.
    if (Math.hypot(x - room.e.x, z - room.e.z) < 8 && Math.abs(x - room.e.x) < 5.4) break
  }
  assert.deepEqual(passed, trailCheckpoints.slice(0, -1).map((p) => p.label))
  assert(!journal.beaconReady)
  assert.equal(journal.step(dt, lobby).label, trailCheckpoints.at(-1).label)
  assert(journal.beaconReady)
  assert.equal(journal.ignite(), undefined)
  journal.step(dt, deck)
}

test('点亮灯塔需沿小径进塔、登台且在夜间主动点灯，重玩不重复发分', () => {
  let raw = '{"survey":30}'
  const open = () => createJournal(() => raw, (value) => { raw = value })
  const first = open()
  climb(first)
  assert.equal(first.score, survey.reward)
  for (const props of [{ isNight: false }, { mode: 2 }, { active: false }, { airborne: true }]) {
    first.step(dt, { ...deck, ...props })
    assert.equal(first.ignite(), undefined)
    first.step(dt, deck)
  }
  first.step(dt, lobby)
  assert.equal(first.ignite(), undefined)
  first.step(dt, deck)
  assert.equal(first.ignite().reward, 120)
  assert.equal(first.ignite(), undefined)
  assert.equal(first.beaconReady, false)
  const retry = open()
  assert.equal(retry.score, survey.reward + 120)
  assert.equal(retry.best.survey, 30)
  climb(retry)
  assert.equal(retry.ignite().reward, 0)
  assert(retry.best.beacon < first.best.beacon)
  assert.equal(open().score, survey.reward + 120)
})

test('从山脚传送、上车、跳过门厅或登台后放弃均不能点灯领分', () => {
  const journal = blank()
  for (const frame of [lobby, deck, { ...night, pos: trailCheckpoints[0] },
    { ...night, pos: trailStart, vehicle: { bike: true } }]) {
    journal.start('beacon')
    assert.equal(journal.step(dt, frame).kind, 'cancel')
    assert.equal(journal.ignite(), undefined)
  }
  journal.start('beacon')
  let from = trailStart
  for (const point of trailCheckpoints) {
    travel(from, point, (pos) => journal.step(dt, { ...night, pos }))
    from = point
  }
  assert.equal(journal.step(dt, deck).kind, 'cancel')
  climb(journal)
  journal.abandon()
  assert.equal(journal.ignite(), undefined)
  assert.equal(journal.score, 0)
})

test('另一窗口先完成点灯和骑行，本次结算保留更好成绩且不重复发分', () => {
  let raw = '{"survey":30}'
  const journal = createJournal(() => raw, (value) => { raw = value })
  climb(journal)
  raw = '{"survey":30,"courier":80,"beacon":20}'
  const result = journal.ignite()
  assert.equal(result.reward, 0)
  assert.equal(result.record, false)
  assert.deepEqual(JSON.parse(raw), { survey: 30, courier: 80, beacon: 20 })
  assert.equal(journal.score, survey.reward + courier.reward + 120)
})

test('开发版点灯迁移后，v1.5 再结算旧委托不会清掉灯塔或重复给分', () => {
  const data = new Map([[missionKey, '{"survey":32,"beacon":48}']])
  const open = (set = (key, value) => !!data.set(key, value)) =>
    openMissionJournal(key => data.get(key) ?? null, set)
  assert.equal(open().score, 180)
  // The old client reconstructs the three fields it knows on every finish.
  data.set(missionKey, '{"survey":32,"regatta":54}')
  const first = open()
  assert.deepEqual(first.best, { survey: 32, regatta: 54, beacon: 48 })
  assert.equal(first.score, 280)
  climb(first)
  assert.equal(first.ignite().reward, 0)
  assert.equal(open().best.beacon, Math.min(48, first.best.beacon))
  data.set(missionKey, '{"beacon":19,"survey":32,"regatta":54}')
  assert.equal(open().best.beacon, 19)
  data.set(missionKey, '{')
  assert.equal(open().best.beacon, 19)
  data.set(missionKey, '{"beacon":18,"courier":76}')
  const full = open((key, raw) => key === missionKey && !!data.set(key, raw))
  full.start('regatta')
  full.step(dt, { ...active, vehicle: { kayak: true }, race: { started: true, next: gates.length, elapsed: 60 } })
  assert.equal(JSON.parse(data.get(missionKey)).beacon, 18)
  data.clear()
  const blocked = open(() => false)
  climb(blocked)
  assert.equal(blocked.ignite().saved, false)
  assert.equal(blocked.score, 120)
  assert.equal(open().score, 0)
})

test('两个点灯窗口选择较快的成绩，旧委托仍写入原键', () => {
  const data = new Map()
  const open = () => openMissionJournal(k => data.get(k) ?? null, (k, v) => !!data.set(k, v))
  const a = open(), b = open()
  climb(a)
  climb(b)
  assert.equal(a.ignite().reward, 120)
  assert.equal(b.ignite().reward, 0)
  assert.equal(data.has(missionKey), false)
  const c = open()
  c.start('regatta')
  c.step(dt, { ...active, vehicle: { kayak: true }, race: { started: true, next: gates.length, elapsed: 43 } })
  assert.deepEqual(JSON.parse(data.get(missionKey)), { regatta: 43 })
  assert.equal(open().score, 220)
})

test('同一艘艇的委托、自由挑战与追光成绩分开，菜单暂停追光', async t => {
  const data = new Map(), elements = new Map()
  function find(selector) {
    if (!elements.has(selector)) elements.set(selector, {
      querySelector: find, classList: { add() {}, remove() {}, toggle() {} }, style: { setProperty() {} },
    })
    return elements.get(selector)
  }
  const globals = {
    document: { querySelector: key => key === 'dialog[open]' ? null : find(key), querySelectorAll: () => [] },
    matchMedia: () => ({ matches: false }),
    localStorage: { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) },
  }
  for (const [key, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { value, configurable: true })
    t.after(() => previous ? Object.defineProperty(globalThis, key, previous) : Reflect.deleteProperty(globalThis, key))
  }
  const { createKayaking } = await import('../src/kayakHud.js')
  const water = createKayaking(new Group())
  const boat = water.boats[0]
  const journal = openMissionJournal()
  journal.start('regatta')
  water.bindActivities(() => {}, () => !!journal.run)
  assert(water.enter(boat))
  assert(!water.startGlow())
  for (const assigned of [true, false]) {
    water.challenge()
    water.update(dt, 1, 0, assigned)
    for (let i = 0; i < 1800 && water.race.next < gates.length; i++) {
      const g = gates[water.race.next]
      const error = Math.atan2(g.x - boat.position.x, boat.position.z - g.z) - boat.yaw
      const turn = Math.atan2(Math.sin(error), Math.cos(error))
      water.drive(boat, dt, Math.abs(turn) > 0.7 ? 0.5 : 1, Math.max(-1, Math.min(1, 2 * turn)), false)
    }
    assert.equal(water.race.next, gates.length)
    water.update(dt, 2, 0, assigned)
    journal.step(dt, { ...active, vehicle: boat, race: water.race })
    assert.equal(openMissionJournal().score, 100)
    assert.equal(data.get('zhoushan.paddle.six.1'), assigned ? undefined : String(water.race.elapsed))
    assert.match(find('#waterHint').textContent, assigned ? /委托成绩/ : /自由计时最佳/)
  }
  const time = data.get('zhoushan.paddle.six.1')
  assert(water.startGlow())
  water.drive(boat, 3, 1, 0, false)
  find('#hud').inert = true
  water.drive(boat, 28, 1, 0, true)
  assert(water.route.elapsed < 3.01)
  find('#hud').inert = false
  water.drive(boat, 28, 1, 0, false)
  water.update(dt, 31, 0, false)
  assert(water.route.done)
  assert.equal(find('#glowFinish').hidden, false)
  assert.equal(data.get('zhoushan.glow.1'), String(water.route.score))
  assert.equal(data.get('zhoushan.paddle.six.1'), time)
  assert.equal(openMissionJournal().score, 100)
  water.challenge()
  assert.equal(water.route.next, 0)
  assert.equal(find('#glowFinish').hidden, true)
  water.challenge()
  assert(!water.glowing)
  assert(!water.timing)
  assert.equal(water.race.next, -1)
})

test('旅行前重试未保存的点灯成绩，合并较快成绩且不重复发放积分', () => {
  const data = new Map()
  let blocked = true
  const open = () => openMissionJournal(key => data.get(key) ?? null,
    (key, value) => !blocked && !!data.set(key, value))
  const first = open()
  climb(first)
  assert.equal(first.ignite().saved, false)
  assert.equal(first.checkpoint(), false)
  blocked = false
  data.set('zhoushan.tower.1', '2')
  assert.equal(first.checkpoint(), true)
  assert.equal(open().best.beacon, 2)
  assert.equal(first.checkpoint(), true)
  assert.equal(first.score, 120)
  assert.equal(open().score, 120)
})
