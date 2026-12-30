import { stickAxes } from '../engine/controls/pointer'
import assert from 'node:assert/strict'
import test from 'node:test'
import {
  controlHelp, getControlScheme, keyAction, keyCode, keyLabel, moveAxes, playAction, onControlChange, setControlScheme,
  type GameAction,
} from '../engine/controls'
import { FixedClock, SIM_STEP } from '../engine/timing'
import { RecoveryTrail } from '../engine/physics/recovery'

test('步行和驾驶的操作互斥，存点与脱困不因切换键位而混淆', () => {
  for (const scheme of ['unified','legacy'] as const) {
    for (const [key,foot,ride] of [['KeyQ','item','horn'],['KeyX','boost','rear'],['Numpad0','mount','mount']] as const) {
      assert.equal(playAction(key,false,false,scheme),foot)
      assert.equal(playAction(key,false,true,scheme),ride)
    }
    assert.equal(playAction('KeyR',true,false,scheme),'recall')
    assert.equal(playAction('KeyR',false,false,scheme),'reset')
  }
})

test('同一键位只发一个指令，旧方案的 E 由当前互动目标决定', () => {
  const expected: Record<string, GameAction> = {
    E: 'interact', F: 'mount', J: 'missions', C: 'perspective', K: 'character', M: 'map', Y: 'travel',
    B: 'garage', H: 'how', T: 'weather', P: 'photo', R: 'reset', Z: 'punch', G: 'wave', L: 'kick', U: 'hideHud',
  }
  for (const [letter, action] of Object.entries(expected)) {
    assert.equal(keyAction('Key' + letter, false, 'unified'), action)
    assert.equal(keyLabel(action, 'unified'), letter)
  }
  assert.equal(keyAction('KeyE', true, 'unified'), 'interact')
  assert.equal(keyAction('KeyE', false, 'legacy'), 'interact')
  assert.equal(keyAction('KeyE', true, 'legacy'), 'mount')
  assert.equal(keyAction('KeyN', false, 'unified'), undefined)
  assert.equal(keyAction('KeyN', false, 'legacy'), 'missions')
  assert.equal(keyAction('KeyJ', false, 'legacy'), 'punch')
  assert.equal(keyAction('F8', false, 'unified'), 'full')
  assert.equal(keyAction('KeyF', false, 'legacy'), 'full')
  assert.equal(keyAction('KeyC', false, 'legacy'), 'character')
  assert.equal(keyAction('Slash', false, 'legacy'), 'how')
  for (const scheme of ['legacy', 'unified'] as const) {
    for (const [digit, action] of [['6', 'selfie'], ['9', 'life']] as const) {
      assert.equal(keyAction('Digit' + digit, false, scheme), action)
      assert.equal(keyAction('Numpad' + digit, false, scheme), action)
      assert.ok(controlHelp(scheme).some(row => row.action === action && row.key === digit))
    }
    for (const { action, key } of controlHelp(scheme)) {
      assert.equal(keyAction(keyCode(action, scheme), action === 'mount', scheme), action)
      assert.equal(keyLabel(action, scheme), key)
    }
  }
})

test('切换键位同步刷新帮助并清掉旧状态，同一方案重复应用无副作用', () => {
  let changed = 0
  const off = onControlChange(() => { changed++ })
  try {
    setControlScheme('legacy')
    setControlScheme('legacy')
    assert.equal(changed, 1)
    assert.equal(getControlScheme(), 'legacy')
    assert.equal(keyLabel('mount'), 'E')
    assert.equal(keyLabel('perspective'), 'V')
    assert.equal(keyLabel('how'), '/')
  } finally {
    off()
    setControlScheme('unified')
  }
  assert.equal(changed, 1)
  assert.equal(keyLabel('mount'), 'F')
})

test('驾驶方向键与摇杆不会叠加，步行时可保留方向键看镜头', () => {
  const keys = new Set(['KeyW', 'ArrowRight', 'ShiftRight'])
  assert.deepEqual(moveAxes(keys, 0.4, 0.9, true), { x: 1, forward: 1, fast: true })
  assert.deepEqual(moveAxes(keys, 0.4, 0.9, false), { x: 0.4, forward: 1, fast: true })
  keys.clear()
  const reverse = moveAxes(keys, -0.5, -0.95, true)
  assert(reverse.x < 0 && reverse.x > -0.5 && reverse.forward === -1)
})

test('四校摇杆共享圆形死区，斜向推到底仍是单位速度，前进与屏幕上方一致', () => {
  for (const radius of [28, 50, 68]) {
    const input = (dx: number, dy: number) => stickAxes(radius * dx, radius * dy, radius)
    assert.deepEqual(input(0, 0), { x: 0, forward: 0 })
    assert.deepEqual(input(-0.05, 0.05), { x: 0, forward: 0 })
    assert.deepEqual(input(0, -1), { x: 0, forward: 1 })
    const diagonal = input(-3, 4)
    assert.ok(Math.abs(Math.hypot(diagonal.x, diagonal.forward) - 1) < 1e-10)
    assert.ok(diagonal.x < 0 && diagonal.forward < 0)
    assert.ok(input(0, -0.1).forward > 0 && input(0, -0.1).forward < input(0, -0.6).forward)
  }
})

test('固定步长在 30、60、120 和 144 帧下等速，暂停不补跑，界面切换截停当前帧', () => {
  for (const fps of [30, 60, 120, 144]) {
    const clock = new FixedClock()
    let count = 0
    for (let i = 0; i < fps * 3; i++) {
      clock.advance(1 / fps, step => { assert.equal(step, 1 / 60); count++ })
    }
    assert.equal(count, 180)
    assert.equal(clock.advance(0.1, () => false), 1)
    assert.equal(clock.advance(SIM_STEP / 2, () => {}), 0)
    clock.reset()
    assert.equal(clock.advance(SIM_STEP / 2, () => {}), 0)
    assert.equal(clock.advance(3600, () => {}), 6)
    assert.equal(clock.advance(NaN, () => {}), 0)
  }
})

test('就近复位不跨楼层，不回到传送前的落脚点', () => {
  const track = new RecoveryTrail()
  const origin = { x: 5, y: 0, z: 1 }
  const next = { ...origin, z: 1.4 }
  track.record(origin)
  track.record(next)
  assert.deepEqual(track.target(next), origin)
  assert.equal(track.target({ ...next, y: -5.24 }), undefined)
  track.record({ ...next, z: 200 })
  assert.equal(track.target(next), undefined)
  track.record(next)
  track.clear()
  assert.equal(track.target(next), undefined)
})

test('方向相反的按键抵消该轴的触控输入，同时保留另一轴与步行镜头', () => {
  const keys = new Set(['KeyW', 'ArrowDown', 'ShiftLeft'])
  assert.deepEqual(moveAxes(keys, .5, .8, true), { x: .5 ** 1.52, forward: 0, fast: true })
  keys.add('KeyA')
  keys.add('ArrowRight')
  assert.deepEqual(moveAxes(keys, .5, .8, true), { x: 0, forward: 0, fast: true })
  assert.deepEqual(moveAxes(keys, .5, .8, false), { x: -1, forward: 1, fast: true })
  assert.deepEqual(moveAxes(keys, .5, .8, false, true), { x: 0, forward: 0, fast: true })
  keys.clear()
  assert.deepEqual(moveAxes(keys, Infinity, NaN, false), { x: 0, forward: 0, fast: false })
  assert.deepEqual(moveAxes(keys, -2, 3, true), { x: -1, forward: 1, fast: false })
})
