import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene } from 'three'
import { afterStart, islandStart } from '../src/arrivals.js'
import { createGlowRun, glowCourse, glowRadius, glowRecord, glowSeconds, stepGlow } from '../src/glowRun.js'
import { createGlowWater } from '../src/glowWater.js'
import { createPaddling, onWater } from '../src/kayak.js'
import { createLookout } from '../src/lookout.js'

test('直达追光沿用码头站号，交给活动上艇一次，活动结束立即还原昼夜控制', () => {
  assert.equal(islandStart('glow'), islandStart('kayak'))
  const missions = { glowActive: false, startGlow() { this.glowActive = true } }
  const lookout = createLookout({}, {}).bind({ missions, $: () => ({}) })
  assert(!lookout.night)
  afterStart('glow', { missions, board: () => assert.fail('重复上艇') })
  assert(lookout.night)
  missions.glowActive = false
  assert(!lookout.night)
  missions.beaconActive = true
  assert(lookout.night)
})

test('追光与六门计时互斥，候场不计时，退出后能继续自由划行、重新计时和返岸', () => {
  const p = createPaddling(), b = p.boats[1]
  assert(!p.startGlow())
  p.enter(b)
  p.challenge()
  assert(!p.startGlow())
  assert.equal(p.race.next, 0)
  p.challenge()
  assert(p.startGlow())
  p.challenge()
  assert.equal(p.race.next, -1)
  const first = p.glow
  assert(!p.startGlow())
  p.drive(b, 4, 0, 0, false)
  p.drive(b, 4, 1, 0, true)
  assert.equal(first.elapsed, 0)
  p.drive(b, 3, 1, 0, false)
  assert(first.score > 0)
  p.stopGlow()
  assert.equal(p.glow, null)
  const previous = b.distance
  p.drive(b, .3, 1, 0, false)
  assert(b.distance > previous)
  p.challenge()
  assert.equal(p.race.next, 0)
  p.challenge()
  assert(p.startGlow())
  assert.equal(p.exit(b).x, b.berth)
  assert.equal(p.current, null)
  assert.equal(p.glow, null)
  assert.equal(b.distance, 0)
})

test('相邻光圈互不重叠，沿弧线全程留在可划水域，三艇都能依靠正常转向完成', () => {
  for (const [i, g] of glowCourse.entries()) {
    assert(onWater(g.x, g.z))
    if (i) {
      const h = glowCourse[i - 1]
      assert(Math.hypot(g.x - h.x, g.z - h.z) > 2 * glowRadius)
      for (let f = 0; f < 1; f += .05)
        assert(onWater(h.x + (g.x - h.x) * f, h.z + (g.z - h.z) * f))
    }
  }
  const p = createPaddling()
  for (const [index, b] of p.boats.entries()) {
    p.enter(b)
    p.startGlow()
    const run = p.glow
    const hz = [60, 30, 15][index]
    for (let i = 0; i < hz * glowSeconds && !run.done; i++) {
      const { x, z } = run.gates[run.next]
      const d = Math.atan2(x - b.position.x, b.position.z - z) - b.yaw
      p.drive(b, 1 / hz, 1, 4 * Math.atan2(Math.sin(d), Math.cos(d)), false)
      assert(onWater(b.position.x, b.position.z))
    }
    assert(run.done)
    assert.equal(run.next, glowCourse.length)
    assert(run.elapsed < glowSeconds - 2)
    assert.equal(run.peak, 5)
    assert.equal(run.score, 600 + (glowSeconds - Number(run.elapsed.toFixed(1))) * 10)
    assert.deepEqual(run.track.at(-1), [b.position.x, b.position.z])
    assert(p.startGlow())
    assert.equal(p.glow.score, 0)
    assert.deepEqual(p.glow.track, [run.track[0]])
    p.exit(b)
  }
})

test('30 秒超时按物理子步结算，末帧不多走，赛后不能再得分或改变航迹', () => {
  const p = createPaddling(), b = p.boats[0]
  p.enter(b)
  p.startGlow()
  p.drive(b, 29.99, 1, 0, false)
  assert(!p.glow.done)
  p.drive(b, .83, 1, 0, false)
  assert(p.glow.done)
  assert.equal(p.glow.elapsed, glowSeconds)
  assert(p.glow.next > 0 && p.glow.next < glowCourse.length)
  assert(p.glow.track.length <= 302)
  assert.equal(b.speed, 0)
  const before = structuredClone(p.glow)
  p.drive(b, 3.2, -1, -1, false)
  assert.deepEqual(p.glow, before)
})

test('跳过光圈不计分，3.6 秒内连击，过期回到一倍', () => {
  const run = createGlowRun({ x: 0, z: 0 })
  stepGlow(run, 1, glowCourse[1], true)
  assert.equal(run.score, 0)
  stepGlow(run, 1, glowCourse[0], true)
  stepGlow(run, 3.5, glowCourse[1], true)
  assert.equal(run.score, 30)
  stepGlow(run, 3.7, glowCourse[2], true)
  assert.equal(run.score, 40)
  assert.equal(run.chain, 1)
  assert.equal(run.peak, 2)
})

test('仅写追光单独的最高分，拒绝坏档，失败可重试且不覆盖更高成绩', () => {
  const data = new Map([['zhoushan.paddle.six.1', '48.2'], ['zhoushan.glow.1', 'Infinity']])
  const read = key => data.get(key)
  const write = (key, value) => !!data.set(key, value)
  const r = glowRecord(140, 0, read, () => false)
  assert.deepEqual(r, { best: 140, record: true, pending: true })
  assert(glowRecord(140, 0, () => undefined, () => assert.fail('读取被拒时不覆盖本机纪录')).pending)
  assert.deepEqual(glowRecord(0, r.best, read, write), { best: 140, record: false, pending: false })
  assert.equal(data.get('zhoushan.glow.1'), '140')
  assert.equal(glowRecord(90, 20, read, () => assert.fail('覆盖更高成绩')).best, 140)
  assert.equal(data.get('zhoushan.paddle.six.1'), '48.2')
  assert.equal(data.size, 2)
})

test('追光旧纪录按实际连击上限校验，保留合法极值和按十分之一秒取整的奖励', () => {
  // Advance the gates directly to isolate score arithmetic from boat speed.
  for (const [seconds, expected] of [[.049, 900], [.051, 899], [26.8, 632]]) {
    const run = createGlowRun(glowCourse[0])
    for (const gate of glowCourse) stepGlow(run, seconds / glowCourse.length, gate, true)
    assert.equal(run.score, expected)
    const prior = glowRecord(140, 0, () => String(expected), () => assert.fail('不能覆盖有效的旧纪录'))
    assert.deepEqual(prior, { best: expected, record: false, pending: false })
  }
  for (const invalid of ['901', '999', '1000']) {
    let value = invalid
    const result = glowRecord(632, 0, () => value, (_, score) => { value = score; return true })
    assert.deepEqual(result, { best: 632, record: true, pending: false })
    assert.equal(value, '632')
  }
})

test('光圈、拾取水花和尾流共用固定缓冲区，退赛后隐藏，再玩不累加对象', () => {
  for (const calm of [false, true]) {
    const scene = new Scene()
    const animate = createGlowWater(scene, calm)
    const batch = scene.children[0]
    const buffer = batch.geometry.attributes.site
    assert(!batch.visible)
    const p = createPaddling(), b = p.boats[0]
    p.enter(b)
    p.startGlow()
    for (let i = 0; i < 200; i++) {
      p.drive(b, .08, 1, 0, false)
      animate(p.glow, b, i * .08)
      assert(batch.visible)
      assert(batch.geometry.instanceCount > 0)
      assert(batch.geometry.instanceCount < buffer.count)
    }
    assert(buffer.array.every(Number.isFinite))
    animate(null)
    assert(!batch.visible)
    p.stopGlow()
    p.startGlow()
    animate(p.glow, b, 20)
    assert.equal(scene.children.length, 1)
    assert.equal(batch.geometry.attributes.site, buffer)
  }
})
