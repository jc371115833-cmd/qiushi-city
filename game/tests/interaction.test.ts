import assert from 'node:assert/strict'
import test from 'node:test'
import { createInteraction, striking, type Participant, type Reaction } from '../gameplay/interaction'
import { reactionFrame, respond, stepReaction } from '../gameplay/reaction'
import { PaperRally } from '../gameplay/paperRally'

test('挥手可以移动，只有挥拳和飞踢需要制动', () => {
  assert.equal(striking(null), false)
  assert.equal(striking({kind: 'wave'}), false)
  assert.equal(striking({kind: 'punch'}), true)
  assert.equal(striking({kind: 'kick'}), true)
})

test('受击避开障碍，任务人物留在原地，普通行人起身归队', () => {
  const from = {x: 0, z: 0}
  for (const kind of ['hit', 'kick'] as const) {
    const target = {x: 1, z: 0}
    assert.equal(respond(kind, target, from, 0).kind, 'hit')
    assert.equal(respond(kind, target, from, 0, x => x < 1.6).kind, 'hit')
    const action = respond(kind, target, from, 0, x => x < 2.9)
    assert.ok(action.impact)
    for (let i = 0; i < 2; i++) {
      assert.ok(stepReaction(action, target, action.impact.flight / 2))
      assert.ok(target.x > 1 && target.x + .62 < 2.9)
      assert.equal(reactionFrame(action).lift > 0, kind === 'kick' && i === 0)
    }
    assert.equal(stepReaction(action, target, action.impact.duration), false)
    assert.deepEqual(target, {x: 1, z: 0})
  }
})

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

test('人像挥手保留朝向，等待快门时不触发行人或接力，退出人像立即恢复招呼', () => {
  const { actions, replies, hints } = setup()
  let lens = true
  const pose = () => actions.portraitWave(.31, () => lens)
  pose()
  for (let i = 0; i < 300; i++) {
    actions.tick(1 / 30)
    actions.resolve()
    const hand = actions.action
    assert.ok(hand && hand.time > .38 && hand.time < 1.36)
    assert.equal(hand.angle, .31)
    assert.equal(hand.target, null)
    assert.equal(hand.invite, undefined)
  }
  const freeze = actions.action?.time
  actions.tick(0)
  assert.equal(actions.action?.time, freeze)
  assert.deepEqual(replies, [])
  assert.deepEqual(hints, [])
  pose()
  assert.equal(actions.action, null)
  pose()
  lens = false
  assert.equal(actions.begin('wave', 0), true)
  actions.tick(.31)
  actions.resolve()
  assert.deepEqual(replies, ['wave'])
  assert.ok(actions.begin('punch', 0))
  lens = true
  pose()
  assert.ok(striking(actions.action))
})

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
  assert.equal(actions.action?.invite, undefined)
  assert.deepEqual(hints, [])
  actions.cancel()
  actions.begin('wave', 0)
  actions.tick(.3)
  actions.resolve()
  assert.deepEqual(replies, ['wave'])
  assert.ok(actions.action?.invite)
})

function rally(full = false) {
  const fixture = setup()
  let rewards = 0
  const game = new PaperRally(() => ++rewards === 1 && !full)
  const { actions, position } = fixture
  actions.begin('wave', 0)
  actions.tick(.3)
  actions.resolve()
  const invite = actions.action?.invite
  assert.ok(invite)
  game.update(0, position, true, invite)
  const frames = (seconds: number, hz = 60) => {
    for (let i = 0; i < Math.ceil(hz * seconds); i++) {
      actions.tick(1 / hz)
      actions.resolve()
      game.update(1 / hz, position, true, actions.action?.invite)
    }
  }
  return { ...fixture, game, frames, invite, tap: () => game.tap(position), rewards: () => rewards }
}

test('纸飞机接力连续三次接住只奖励一次，不会把自动回传当成新的邀请', () => {
  for (const hz of [20, 30, 60, 144]) {
    const { game, frames, tap, rewards } = rally()
    assert.ok(tap())
    let previous = Infinity
    for (let i = 0; i < 3; i++) {
      let ticks = 0
      while (!game.ready && ticks < 3 * hz) { frames(1 / hz, hz); ticks++ }
      assert.ok(game.ready && ticks < previous)
      previous = ticks
      assert.ok(tap())
      assert.ok(tap())
      assert.equal(game.score, i + 1)
      frames(.23, hz)
    }
    assert.equal(game.result, 'reward')
    assert.equal(tap(), false)
    frames(2.5, hz)
    assert.equal(rewards(), 1)
    assert.equal(game.stage, 'idle')
  }
})

test('接力过早、错过、走开、隔墙、上车或换场都不发奖励，恢复日常投掷', () => {
  for (const cause of ['early', 'late', 'walk', 'wall', 'leave', 'ride', 'timeout']) {
    const { game, frames, tap, position, people, block, rewards, invite } = rally()
    if (cause === 'timeout') frames(5.1)
    else {
      assert.ok(tap())
      frames(.83)
      if (cause === 'early') tap()
      if (cause === 'late') frames(2)
      if (cause === 'walk') position.x += 2
      if (cause === 'wall') block()
      if (cause === 'leave') people.pop()
      if (cause === 'ride') game.update(.02, position, false, invite)
      frames(.2)
    }
    if (cause === 'early' || cause === 'late') assert.equal(game.result, cause)
    assert.equal(game.playing, false, cause)
    assert.equal(tap(), false, cause)
    assert.equal(rewards(), 0)
  }
})

test('满包仍可完成接力，失去目标时不阻塞普通纸飞机', () => {
  const { game, tap, frames, rewards } = rally(true)
  tap()
  for (let step = 0; step < 600 && game.playing; step++) {
    frames(1 / 60)
    if (game.ready) tap()
  }
  assert.equal(game.result, 'full')
  assert.equal(game.score, 3)
  assert.equal(rewards(), 1)
  const next = rally()
  next.people.pop()
  assert.equal(next.tap(), false)
  assert.equal(next.game.stage, 'idle')
  next.game.update(.1, next.position, true, next.invite)
  assert.equal(next.game.stage, 'idle')
})

test('接力刚结束即可再次挥手，中途改成飞踢也不会被收尾打断', () => {
  const first = rally()
  first.tap()
  first.frames(.83)
  first.tap()
  assert.equal(first.game.result, 'early')
  assert.ok(first.actions.begin('wave', 0))
  first.frames(.3)
  assert.equal(first.game.stage, 'invite')
  first.tap()
  assert.ok(first.actions.begin('kick', 0))
  first.frames(.15)
  assert.equal(first.game.stage, 'idle')
  assert.equal(first.actions.action?.kind, 'kick')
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
