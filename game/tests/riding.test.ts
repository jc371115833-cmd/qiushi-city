import {test} from 'node:test'
import assert from 'node:assert/strict'
import {boardLift, driveWheels, personalKind, personalSpec} from '../engine/physics/wheels'

test('固定车位轮换三种载具，驱动参数独立，长板按下只跳一次', () => {
  const kinds = Array.from({length: 4}, (_, i) => personalKind(i))
  assert.deepEqual(kinds, ['bike', 'scooter', 'board', 'bike'])
  for (const hz of [20, 60, 144]) {
    const state = {}
    let peak = 0
    for (let i = 0; i < hz * 2; i++) {
      const lift = boardLift(state, true, 1 / hz)
      peak = Math.max(lift, peak)
      if (i >= hz) assert.equal(lift, 0)
    }
    assert.ok(peak > .99 && peak < 1.02)
    assert.equal(boardLift(state, false, 1 / hz), 0)
    assert.ok(boardLift(state, true, 1 / hz) > 0)
  }
  const velocities = kinds.slice(0, 3).map(kind => {
    const p = {speed:0, vx:0, vz:0, yaw:0, steer:0, lean:0, grounded:true,
      boost:100, braking:false, boosting:false, sliding:false}
    const controls = {forward:1, x:0, fast:false, brake:false}
    for (let i=0; i<300; i++) driveWheels(p, controls, 1/60, personalSpec(kind), kind, true, ()=>0, 1)
    return p.speed
  })
  assert.ok(velocities[1] > velocities[2] && velocities[2] > velocities[0])
})
