import assert from 'node:assert/strict'
import test from 'node:test'
import { GameLoop, SIM_STEP, type SceneFrame } from '../engine/timing'
import { PlayStats } from '../platform/analytics'

// Drive actual DOM-style lifecycle events without constructing a WebGL renderer.
function scene(hidden = false) {
  let now = 0, ticket = 0
  const queue = new Map<number, FrameRequestCallback>()
  const events: string[] = []
  const failures: unknown[] = []
  const updates: number[] = []
  const draws: SceneFrame[] = []
  const host = Object.assign(new EventTarget(), {
    performance: {now: () => now},
    location: {reload() { events.push('reload') }},
    requestAnimationFrame(callback: FrameRequestCallback) {
      const id = ticket++
      queue.set(id, callback)
      return id
    },
    cancelAnimationFrame(id: number) { queue.delete(id) },
  })
  const page = Object.assign(new EventTarget(), {hidden, defaultView: host})
  const canvas = Object.assign(new EventTarget(), {ownerDocument: page})
  const loop = new GameLoop(canvas as unknown as HTMLCanvasElement, error => failures.push(error))
  const hooks: Parameters<GameLoop['start']>[0] = {
    clear() { events.push('clear') },
    playing: () => true,
    active: playing => playing,
    update(step, elapsed) { assert.equal(step, SIM_STEP); updates.push(elapsed) },
    render(frame) { draws.push(frame) },
    suspend() { events.push('suspend') },
    resume() { events.push('resume') },
    restore() { events.push('restore') },
    blur() { events.push('blur') },
    failure() { events.push('failure') },
  }
  function frame(stamp: number) {
    assert.equal(queue.size, 1, 'exactly one pending animation frame')
    now = stamp
    const [id, callback] = [...queue][0]
    queue.delete(id)
    callback(stamp)
  }
  function hide(value: boolean, stamp: number) {
    now = stamp
    page.hidden = value
    page.dispatchEvent(new Event('visibilitychange'))
  }
  function travel(type: 'pagehide' | 'pageshow', persisted = true) {
    host.dispatchEvent(Object.assign(new Event(type), {persisted}))
  }
  return {loop, hooks, frame, hide, travel, queue, host, canvas, events, updates, draws, failures}
}

test('one frame driver samples real cadence but budgets at most six fixed physics ticks', () => {
  const {loop, hooks, frame, updates, draws, queue, failures} = scene()
  loop.start(hooks)
  loop.start(hooks)
  for (let i = 0; i <= 144; i++) frame(i * 1000 / 144)
  assert.equal(updates.length, 60)
  frame(9000)
  assert.equal(updates.length, 66)
  assert.deepEqual(draws.at(-1), {stamp: 9000, delta: 8, dt: .1, playing: true})
  frame(8990)
  assert.equal(draws.at(-1)?.stamp, 9000)
  loop.stop()
  loop.start(hooks)
  assert.equal(queue.size, 0)
  assert.deepEqual(failures, [])
})

test('a pause inside the first physics tick drops the rest and no dialog time leaks on resume', () => {
  const {loop, hooks, frame, updates, draws, events} = scene()
  let playing = true
  const state: boolean[] = []
  hooks.stats = {update(_stamp, active) { state.push(active) }}
  hooks.playing = () => playing
  hooks.update = (_, elapsed) => { updates.push(elapsed); playing = false }
  loop.start(hooks)
  frame(0)
  frame(100)
  assert.deepEqual(updates, [SIM_STEP])
  assert.equal(draws.at(-1)?.playing, false)
  assert.equal(state.at(-1), false)
  frame(8500)
  playing = true
  frame(9000)
  assert.equal(draws.at(-1)?.dt, 0)
  frame(9009)
  assert.equal(updates.length, 1)
  assert.deepEqual(events, ['clear'])
})

test('a timed panel can sample every RAF while drawing a slowed or suspended background', () => {
  const {loop, hooks, frame, draws, updates} = scene()
  let interval = 110, samples = 0
  hooks.playing = () => false
  hooks.interval = () => interval
  hooks.sample = () => samples++
  loop.start(hooks)
  for (const t of [0, 25, 70, 112, 200]) frame(t)
  assert.equal(samples, 5)
  assert.equal(draws.length, 2)
  assert.equal(draws[1].delta, .112)
  interval = Infinity
  frame(1000)
  interval = 0
  frame(5000)
  assert.equal(draws.at(-1)?.dt, 0)
  assert.equal(updates.length, 0)
})

test('hidden tabs and BFCache release controls once, cancel stale frames and resume without catch-up', () => {
  for (const first of ['pageshow', 'visibilitychange']) {
    const {loop, hooks, frame, queue, hide, travel, events, updates, host} = scene()
    loop.start(hooks)
    host.dispatchEvent(new Event('blur'))
    assert.deepEqual(events.splice(0), ['clear', 'blur'])
    frame(0)
    frame(10)
    const stale = [...queue.values()][0]
    hide(true, 15)
    travel('pagehide')
    hide(true, 20)
    assert.equal(queue.size, 0)
    assert.deepEqual(events, ['clear', 'suspend'])
    if (first === 'pageshow') travel('pageshow')
    else hide(false, 30000)
    assert.equal(queue.size, 0)
    if (first === 'pageshow') hide(false, 30000)
    else travel('pageshow')
    stale(29990)
    frame(30000)
    frame(30010)
    assert.equal(updates.length, 0)
    frame(30020)
    assert.deepEqual(updates, [SIM_STEP])
    assert.deepEqual(events, ['clear', 'suspend', 'restore', 'clear', 'resume'])
    travel('pagehide', false)
    travel('pageshow')
    assert.equal(loop.stopped, true)
    assert.equal(queue.size, 0)
  }
})

test('playtime includes foreground activities but excludes photos, menus and tab suspension', () => {
  const {loop, hooks, frame, hide} = scene(true)
  const reports: Record<string, string | number>[] = []
  const stats = new PlayStats(event => reports.push(event), () => 'session')
  let mode = 'walk'
  hooks.playing = () => mode === 'walk'
  hooks.active = playing => playing || mode === 'arcade'
  hooks.stats = stats
  loop.start(hooks)
  hide(false, 1000)
  stats.enter(1000)
  frame(1000)
  mode = 'photo'
  frame(3000)
  mode = 'arcade'
  frame(8000)
  hide(true, 11000)
  hide(false, 61000)
  frame(61000)
  mode = 'menu'
  frame(62000)
  stats.exit(90000)
  assert.deepEqual(reports.map(x => [x.event, x.seconds]), [
    ['enter', 0], ['pause', 2], ['beat', 2], ['pause', 5], ['beat', 5], ['pause', 6], ['exit', 6],
  ])
})

test('context loss halts boot or active frames and device restoration reloads once', () => {
  for (const started of [false, true]) {
    const {loop, hooks, queue, canvas, failures, events} = scene()
    if (started) loop.start(hooks)
    const lost = new Event('webglcontextlost', {cancelable: true})
    canvas.dispatchEvent(lost)
    assert.ok(lost.defaultPrevented)
    loop.start(hooks)
    assert.ok(loop.stopped)
    assert.equal(queue.size, 0)
    assert.match(String(failures[0]), /WebGL context lost/)
    canvas.dispatchEvent(new Event('webglcontextrestored'))
    canvas.dispatchEvent(new Event('webglcontextrestored'))
    assert.deepEqual(events, started ? ['clear', 'failure', 'reload'] : ['reload'])
  }
})

test('stopping or failing inside a tick schedules no more simulation or rendering', () => {
  for (const crash of [false, true]) {
    const {loop, hooks, frame, queue, failures, draws} = scene()
    hooks.update = () => {
      if (crash) throw new Error('renderer disconnected')
      loop.stop()
    }
    loop.start(hooks)
    frame(0)
    frame(100)
    assert.equal(loop.stopped, true)
    assert.equal(failures.length, Number(crash))
    assert.equal(draws.length, 1)
    assert.equal(queue.size, 0)
  }
})
