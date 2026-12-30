import assert from 'node:assert/strict'
import test from 'node:test'
import { createInteraction, type Participant, type Reaction } from '../gameplay/interaction'

function setup() {
  let visible = true
  const position = {x: 0, y: 0, z: 0}
  const people: Participant[] = [{ position: {x: 0, y: .02, z: -.92} }]
  const replies: Reaction[] = [], hints: string[] = []
  const actions = createInteraction({
    position: () => position, people: () => people, clear: () => visible,
    react: (_, reaction) => { replies.push(reaction) },
    notify: message => hints.push(message),
  })
  return { actions, position, people, replies, hints, block() { visible = false } }
}

test('挥拳沿用同一命中时刻，取消或切换活动时不补发击中', () => {
  for (const hz of [20, 30, 60, 144]) {
    const {actions, replies} = setup()
    actions.begin('wave', 0)
    assert.ok(actions.begin('punch', 0))
    assert.ok(!actions.begin('kick', 0))
    for (let i = 1; i <= hz; i++) {
      actions.tick(1 / hz)
      actions.resolve()
      actions.resolve()
      assert.equal(replies.length, Number(i / hz >= .245))
    }
    assert.equal(actions.action, null)
    assert.deepEqual(replies, ['hit'])
    actions.begin('kick', 0)
    actions.tick(.46)
    actions.cancel()
    actions.resolve()
    assert.deepEqual(replies, ['hit'])
  }
})

test('接触时再检查人行通道、楼层与活动，移走的角色不会触发反应', () => {
  for (const scenario of ['wall','floor','fall','leave','behind','jump']) {
    const {actions, people, replies, hints, block} = setup()
    actions.begin('punch', 0)
    const person = people[0]
    if (scenario === 'wall') block()
    if (scenario === 'floor') person.position.y = 1
    if (scenario === 'fall') person.action = {kind:'fall'}
    if (scenario === 'leave') people.pop()
    if (scenario === 'behind') person.position.z = .91
    if (scenario === 'jump') person.airborne = true
    actions.tick(.25)
    actions.resolve()
    assert.equal(replies.length, 0, scenario)
    assert.equal(hints.length, 1, scenario)
  }
})

test('剧情招手不误触普通行人，手动挥手只触发一次', () => {
  const {actions, replies, hints} = setup()
  actions.waveTo({x: 1, z: 0})
  assert.equal(actions.action?.angle, Math.PI / 2)
  actions.tick(.3)
  actions.resolve()
  assert.deepEqual(replies, [])
  assert.deepEqual(hints, [])
  actions.cancel()
  actions.begin('wave', 0)
  actions.tick(.3)
  actions.resolve()
  assert.deepEqual(replies, ['wave'])
})

test('只有被校区接收的真实命中触发一次巡逻报告', () => {
  let hits = 0, accepted = false
  const target = { position: { x:0, y:0, z:-1 } }
  const actions = createInteraction({
    position: () => ({x:0, y:0, z:0}), people: () => [target], clear: () => true,
    react: () => accepted, onStrike: () => { hits++ }, notify: () => {},
  })
  function play(kind: 'wave' | 'punch') {
    assert.ok(actions.begin(kind, 0))
    for (let i = 0; i < 160; i++) {
      actions.tick(1/60)
      actions.resolve()
      actions.resolve()
    }
  }
  play('punch')
  accepted = true
  play('wave')
  assert.equal(hits, 0)
  play('punch')
  assert.equal(hits, 1)
})
