import assert from 'node:assert/strict'
import test from 'node:test'
import { getControlScheme, setControlScheme } from '../engine/controls'
import { openProfile, PROFILE_KEY } from '../gameplay/profile'
import { depart } from '../gameplay/travel'
import { PlayStats } from '../platform/analytics'
import type { SaveStatus } from '../platform/storage'
import { createPlay } from '../ui/session/play'

function fixture(old: Record<string, unknown> = {}, titleCheckpoint?: () => SaveStatus) {
  const data = new Map(Object.entries(old).map(([key, value]) => [key, JSON.stringify(value)]))
  const state = {denied: false, local: 'ok' as SaveStatus, hour: 9, avatar: [-1, -1]}
  const events: string[] = []
  const stats: string[] = []
  const reports: Record<string,string|number>[] = []
  let seq = 0
  const analytics = new PlayStats(event => {
    reports.push(event)
    stats.push(String(event.event))
  }, () => 'play-' + ++seq)
  const store = (area: string) => openProfile(area,
    key => state.denied ? undefined : data.get(key) ?? null,
    (key, raw) => {
      if (state.denied) return false
      data.set(key, raw)
      return true
    })
  const profile = store('yuquan')
  const play = createPlay({
    profile, titleCheckpoint,
    stats: analytics,
    loop: {pause() { events.push('pause') }, reset() { events.push('reset') }},
    display: {
      mobile: true,
      enter(wide) { assert.ok(wide); events.push('landscape') },
      leave() { events.push('portrait') },
    },
    clear() { events.push('clear') },
    resize() { events.push('resize') },
    stage() { events.push('stage'); profile.stage({clock: state.hour}) },
    checkpoint() { events.push('local'); return state.local },
    report(status) { events.push(status) },
    apply() {
      state.hour = profile.state.clock
      state.avatar = [profile.look, profile.face]
    },
    release(travelling) { events.push(travelling ? 'travel' : 'home') },
  })
  const travel = (navigate: () => void = () => events.push('navigate')) => depart({
    save: play.checkpoint,
    leave: () => play.leave(true),
  }, profile.save, undefined, navigate)
  return {play, travel, profile, store, events, data, state, stats, analytics, reports}
}

test('title, restore and cancelled menus neither start plays nor persist an unplayed campus', () => {
  const {play, events, data, stats} = fixture()
  play.stage()
  play.suspend()
  play.pause()
  play.pause(false)
  play.restore()
  play.confirmExit()
  play.leave(true)
  assert.equal(play.playing(), false)
  assert.equal(data.size, 0)
  assert.deepEqual(stats, [])
  assert.deepEqual(events, ['clear', 'pause', 'clear', 'reset', 'clear', 'reset', 'resize'])
})

test('outfit changes and respawns keep the clock and one play ID until a confirmed exit', () => {
  const {play, events, state, profile, stats} = fixture()
  assert.equal(play.enter(), true)
  state.hour = 16.25
  assert.equal(profile.choose(3, 2), 'ok')
  assert.equal(play.enter(false), false)
  assert.deepEqual(state.avatar, [3, 2])
  assert.equal(state.hour, 16.25)
  assert.deepEqual(events.filter(e => e === 'landscape' || e === 'portrait'), ['landscape', 'portrait'])
  assert.deepEqual(stats, ['enter'])
  assert.equal(play.confirmExit(), undefined)
  play.confirmExit()
  assert.equal(events.filter(e => e === 'home').length, 1)
  assert.equal(play.enter(), true)
  assert.equal(state.hour, 16.25)
  assert.deepEqual(stats, ['enter', 'exit', 'enter'])
  assert.deepEqual(profile.state.journey.visited, ['yuquan'])
})

test('a denied cross-campus save keeps the rider and statistics intact until a successful retry', () => {
  const {play, travel, state, events, stats, data} = fixture()
  play.enter()
  state.local = 'blocked'
  assert.equal(travel(), 'blocked')
  state.local = 'ok'
  state.denied = true
  assert.equal(travel(), 'blocked')
  assert.ok(play.playing())
  assert.deepEqual(stats, ['enter'])
  assert.ok(!events.includes('travel') && !events.includes('navigate'))
  state.denied = false
  state.hour = 18.75
  assert.equal(travel(), 'ok')
  assert.equal(JSON.parse(data.get(PROFILE_KEY)!).clock, 18.75)
  assert.deepEqual(events.filter(e => e === 'travel' || e === 'navigate'), ['navigate', 'travel'])
  assert.equal(play.playing(), false)
  play.restore()
  play.suspend()
  assert.deepEqual(stats, ['enter', 'exit'])
})

test('a blocked journal still protects title departures until a successful retry', () => {
  const {play, travel, state, events, stats} = fixture()
  play.enter()
  state.local = 'blocked'
  assert.equal(play.confirmExit(), undefined)
  assert.equal(play.playing(), false)
  assert.equal(travel(), 'blocked')
  state.local = 'changed'
  assert.equal(play.checkpointTitle(), 'changed')
  assert.ok(!events.includes('navigate'))
  state.local = 'ok'
  assert.equal(travel(), 'ok')
  assert.equal(events.filter(e => e === 'local').length, 4)
  assert.equal(events.filter(e => e === 'navigate').length, 1)
  assert.deepEqual(stats, ['enter', 'exit'])
})

test('a clean title switch creates no progress and a pending language or outfit is retried', () => {
  let language: SaveStatus = 'ok'
  const {play, travel, state, events, profile, data, stats} = fixture({}, () => language)
  assert.equal(play.checkpointTitle(), 'ok')
  assert.equal(data.size, 0)
  language = 'blocked'
  assert.equal(play.checkpointTitle(), 'blocked')
  assert.equal(travel(), 'blocked')
  language = 'ok'
  state.denied = true
  assert.equal(profile.choose(2, 1), 'blocked')
  assert.equal(play.checkpointTitle(), 'blocked')
  state.denied = false
  assert.equal(profile.refresh(), 'ok')
  assert.equal(play.checkpointTitle(), 'ok')
  assert.equal(JSON.parse(data.get(PROFILE_KEY)!).look, profile.state.look)
  assert.equal(profile.look, 2)
  assert.equal(profile.face, 1)
  assert.ok(!events.includes('local') && !events.includes('navigate') && !events.includes('stage'))
  assert.deepEqual(stats, [])
})

test('a rejected navigation leaves the live play intact and retry exits exactly once', () => {
  const {play, travel, events, stats} = fixture()
  play.enter()
  const denied = travel(() => { throw new DOMException('Denied', 'SecurityError') })
  assert.equal(denied, 'unavailable')
  assert.equal(play.playing(), true)
  assert.deepEqual(stats, ['enter'])
  assert.ok(!events.includes('travel') && !events.includes('portrait'))
  assert.equal(travel(), 'ok')
  assert.equal(play.playing(), false)
  assert.deepEqual(stats, ['enter', 'exit'])
  assert.equal(events.filter(e => e === 'travel').length, 1)
})

test('storage sync preserves live time on unrelated edits but accepts another window freezing it', () => {
  const {play, profile, store, state, data} = fixture()
  play.enter()
  profile.onChange(() => play.apply(true))
  const other = store('xixi')
  state.hour = 15.25
  assert.equal(other.update({volume: 0}), 'ok')
  const saved = data.get(PROFILE_KEY)
  assert.equal(play.refreshFromStorage(), 'ok')
  assert.equal(profile.state.volume, 0)
  assert.equal(state.hour, 15.25)
  assert.equal(data.get(PROFILE_KEY), saved)
  state.hour = 15.5
  assert.equal(other.update({autoTime: false, clock: 18}), 'ok')
  assert.equal(play.refreshFromStorage(), 'ok')
  assert.equal(state.hour, 18)
  assert.equal(profile.state.autoTime, false)
})

test('storage events never stage a title preview or replace a manually frozen clock', () => {
  const {play, profile, store, events, state, data} = fixture()
  const other = store('zhoushan')
  profile.onChange(() => play.apply(true))
  state.hour = 23
  assert.equal(other.update({autoTime: false, clock: 14}), 'ok')
  assert.equal(play.refreshFromStorage(), 'ok')
  assert.equal(state.hour, 14)
  assert.equal(play.playing(), false)
  play.enter()
  state.hour = 5
  assert.equal(other.update({music: false}), 'ok')
  const saved = data.get(PROFILE_KEY)
  assert.equal(play.refreshFromStorage(), 'ok')
  assert.equal(state.hour, 14)
  assert.equal(data.get(PROFILE_KEY), saved)
  assert.ok(!events.includes('stage'))
})

test('conflicting local or shared progress stays in the confirmation sheet, transient play can exit', () => {
  const {play, state, events, data, stats} = fixture()
  play.enter()
  state.local = 'changed'
  assert.match(play.confirmExit()!, /另一页面/)
  state.local = 'ok'
  data.delete(PROFILE_KEY)
  assert.match(play.confirmExit()!, /另一页面/)
  assert.equal(data.has(PROFILE_KEY), false)
  assert.equal(play.playing(), true)
  assert.deepEqual(stats, ['enter'])
  const transient = fixture()
  transient.state.denied = true
  transient.play.enter()
  assert.equal(transient.play.confirmExit(), undefined)
  assert.deepEqual(transient.stats, ['enter', 'exit'])
  assert.ok(transient.events.includes('blocked'))
  assert.ok(!events.includes('home'))
})

test('legacy outfits survive skipping, then a restored tab applies shared keys, time and face', () => {
  const {play, profile, store, data, state, stats} = fixture({
    'yuquan.v1.journal': {outfit: 2},
    'zhoushan.explorer.3': {look: 1, face: 3, anchor: '3'},
  })
  const old = new Map(data)
  try {
    play.enter()
    assert.equal(profile.needsChoice, true)
    assert.deepEqual(state.avatar, [5, 0])
    assert.equal(profile.skip(), 'ok')
    play.suspend()
    const other = store('zhoushan')
    assert.deepEqual([other.look, other.face], [1, 3])
    assert.equal(other.choose(1, 2), 'ok')
    assert.equal(other.update({keys: 'legacy', clock: 12.5, autoTime: false}), 'ok')
    play.restore()
    assert.deepEqual(state.avatar, [1, 2])
    assert.equal(state.hour, 12.5)
    assert.equal(getControlScheme(), 'legacy')
    assert.deepEqual(stats, ['enter'])
    for (const [key, value] of old) assert.equal(data.get(key), value)
  } finally {
    setControlScheme('unified')
  }
})

test('匿名统计关闭后丢弃旧局，再开启并选择起点只产生一个新编号', () => {
  const {play, analytics, reports, stats} = fixture()
  assert.equal(play.enter(), true)
  analytics.discard()
  assert.equal(play.enter(), false)
  assert.equal(play.enter(), false)
  play.confirmExit()
  assert.deepEqual(stats, ['enter','enter','exit'])
  assert.notEqual(reports[0].play, reports[1].play)
  assert.equal(reports[1].play, reports[2].play)
  assert.equal(reports[1].seq, 1)
})
