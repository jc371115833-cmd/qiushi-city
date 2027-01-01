import assert from 'node:assert/strict'
import test from 'node:test'
import { GameLoop } from '../engine/timing'
import { openProfile } from '../gameplay/profile'
import { ambienceMix, createAmbience } from '../platform/ambience'
import { paperSignal, vehicleSignal } from '../platform/signals'
import { createPlay } from '../ui/session/play'

test('rain, shelter and paused levels preserve the Yuquan mix', () => {
  assert.deepEqual(ambienceMix('sun'), {wind: .81, rain: 0})
  assert.deepEqual(ambienceMix('rain'), {wind: .31, rain: .115})
  assert.deepEqual(ambienceMix('rain', true), {wind: .194, rain: .043})
  assert.equal(ambienceMix('rain', false, true).rain, .018)
  assert.equal(ambienceMix('mist').rain, 0)
})

test('one looping source mixes two filters, updates only on changes and stops on exit', () => {
  const calls: string[] = [], targets: number[] = []
  const audio = createAmbience(() => ({
    sampleRate: 4,
    createBuffer: () => ({getChannelData: () => new Float32Array(8)}),
    createBufferSource: () => ({connect() {}, start() { calls.push('start') }, stop() { calls.push('stop') }}),
    createBiquadFilter: () => ({frequency: {}, connect() {}}),
    createGain: () => ({gain: {setTargetAtTime(value: number) { targets.push(value) }}, connect() {}}),
    async suspend() { calls.push('pause') },
    async resume() { calls.push('resume') },
    async close() { calls.push('close') },
  } as unknown as AudioContext))
  const state = {weather: 'sun', volume: 0}
  audio.update(true, state)
  assert.deepEqual(calls, [])
  state.volume = .5
  audio.update(true, state)
  audio.update(true, state)
  state.weather = 'rain'
  audio.update(true, state)
  assert.deepEqual(targets, [.5 * .81 * .16, 0, .5 * .31 * .16, .5 * .115])
  audio.update(false, state)
  audio.update(false, state)
  audio.update(true, state)
  audio.update(true, {...state, volume: 0})
  audio.close()
  audio.close()
  assert.deepEqual(calls, ['start', 'resume', 'pause', 'resume', 'pause', 'stop', 'close'])
})

test('audio is optional when the browser refuses context creation', () => {
  let attempts = 0
  const audio = createAmbience(() => { attempts++; throw Error('denied') })
  for (let i = 0; i < 3; i++) audio.update(true, {volume: 1, weather: 'rain'})
  assert.equal(attempts, 1)
  audio.close()
})

test('纸飞机和车铃音效被拒时不打断玩法，失败或播放结束后断开所有节点', () => {
  let blocked = true, buffers = 0, connected = 0
  const fail = () => { throw new DOMException('denied', 'NotSupportedError') }
  const unavailable = {context: {createBuffer: fail, createOscillator: fail}} as unknown as AudioNode
  paperSignal('out', 1, unavailable)
  vehicleSignal(true, 1, unavailable)
  const ended: (() => void)[] = []
  const node = () => ({
    connect() { connected++ }, disconnect() { connected-- },
    onended() {}, stop() {},
    start() { if (blocked) fail(); ended.push(this.onended) },
  })
  const param = {setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}}
  const output = {context: {
    currentTime: 0, sampleRate: 48000,
    createBuffer() { buffers++; return {getChannelData: () => new Float32Array(8)} },
    createBufferSource: node,
    createOscillator: () => ({...node(), frequency: param}),
    createBiquadFilter: () => ({...node(), frequency: param}),
    createGain: () => ({...node(), gain: param}),
  }} as unknown as AudioNode
  paperSignal('ready', 0, output)
  assert.equal(buffers, 0)
  paperSignal('ready', 1, output)
  vehicleSignal(false, 1, output)
  assert.equal(connected, 0)
  blocked = false
  paperSignal('caught', 1, output)
  vehicleSignal(true, 1, output)
  assert.equal(buffers, 1)
  assert.equal(ended.length, 4)
  assert.equal(connected, 9)
  for (const finish of ended) finish()
  assert.equal(connected, 0)
})

test('session follows activity and visibility without analytics or extra page listeners', () => {
  let frame!: FrameRequestCallback
  const host = Object.assign(new EventTarget(), {
    performance, requestAnimationFrame(fn: FrameRequestCallback) { frame = fn; return 1 },
    cancelAnimationFrame() {},
  })
  const page = Object.assign(new EventTarget(), {hidden: false, defaultView: host})
  const canvas = Object.assign(new EventTarget(), {ownerDocument: page})
  const loop = new GameLoop(canvas as unknown as HTMLCanvasElement, error => { throw error })
  const profile = openProfile('haining', () => null, () => true)
  let active = false, closed = 0, running = true
  const play = createPlay({
    loop, profile, display: {mobile: false, enter() {}, leave() {}},
    resize() {}, clear() {}, stage() {}, checkpoint: () => true,
    report() {}, apply() {}, release() {},
  }, {update(value) { active = value }, close() { closed++; active = false }})
  loop.start({active: playing => playing, playing: () => running, clear() {}, update() {}, render() {}})
  frame(0)
  assert.equal(active, false)
  play.enter()
  assert.equal(active, true)
  play.pause()
  assert.equal(active, false)
  running = false
  frame(10)
  assert.equal(active, false)
  running = true
  frame(20)
  assert.equal(active, true)
  page.hidden = true
  page.dispatchEvent(new Event('visibilitychange'))
  assert.equal(active, false)
  page.hidden = false
  page.dispatchEvent(new Event('visibilitychange'))
  frame(30)
  assert.equal(active, true)
  play.leave(true)
  frame(40)
  assert.equal(active, false)
  assert.equal(closed, 1)
  loop.stop()
})
