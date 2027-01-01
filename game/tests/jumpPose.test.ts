import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { createPerson } from '../areas/yuquan/src/art/people/people'
import { createJump } from '../engine/physics/jump.js'
import { WALK } from '../engine/physics/walking'

test('玉泉跳跃按腾空时间收腿，跑跳落地前保持前后脚，踏地后屈膝缓冲', () => {
  for (const rate of [.57, 1, 1.56]) {
    const actor = createPerson(0, true)
    const { left, right, hips } = actor.controls
    const jump = (air: number) => {
      actor.pose('jump', 1 + rate * air, 1, undefined, false, -1,
        { air, vy: WALK.jumpImpulse - WALK.gravity * air, speed: WALK.speed })
      return Math.max(left.knee.rotation.x, right.knee.rotation.x)
    }
    actor.pose('run', 1)
    const rising = jump(.16)
    const peak = jump(.37)
    const extending = jump(.62)
    assert(peak > rising && peak > extending && peak < 1.3)
    assert(jump(.75) < .4)
    const spread = () => left.ankle.getWorldPosition(new Vector3()).z - right.ankle.getWorldPosition(new Vector3()).z
    const before = spread()
    assert(Math.abs(before) > .25)
    actor.pose('run', 1 + .75 * rate + .064)
    assert(before * spread() > 0)
    actor.pose('idle', 3)
    actor.pose('jump', 3.75, 1, undefined, false, -1, { air: .75, vy: -5.89, speed: 0 })
    const height = hips.position.y
    actor.pose('idle', 3.77)
    actor.pose('idle', 3.88)
    assert(hips.position.y < height - .04)
    actor.pose('idle', 4.1)
    assert(Math.abs(hips.position.y - height) < .005)
    actor.dispose()
  }
})

test('漫游在腾空期间保持独立跳姿，着地后仅恢复一次步态', () => {
  for (const indoors of [true, false]) {
    const leap = createJump()
    leap.launch(0, indoors)
    let blend = 0
    while (leap.airborne) {
      leap.step(1 / 60, 0, indoors)
      assert(leap.airborneBlend >= blend)
      blend = leap.airborneBlend
    }
    assert.equal(blend, 1)
    assert.equal(leap.tuck, 0)
    while (!leap.ready) {
      leap.step(1 / 60, 0, indoors)
      assert(leap.airborneBlend <= blend)
      blend = leap.airborneBlend
    }
    assert.equal(blend, 0)
    assert.equal(leap.compression, 0)
  }
})
