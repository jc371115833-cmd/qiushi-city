// Yuquan owns its mixer. The other campuses create a sound graph only on
// the first audible signal, inside the player's key gesture.
let local: AudioContext | undefined

export function vehicleSignal(bell: boolean, volume: number, mixer?: AudioNode) {
  if (!(volume > 0)) return
  if (!mixer) {
    if (!globalThis.AudioContext) return
    if (!local) {
      try { local = new AudioContext() } catch { return }
      window.addEventListener('pagehide', () => {
        void local?.close().catch(() => {})
        local = undefined
      }, { once: true })
    }
    if (local.state === 'suspended') void local.resume().catch(() => {})
    mixer = local.destination
  }
  const output = mixer, ctx = output.context
  function tone(hz: number, end: number, duration: number, gain: number, type: OscillatorType = 'sine', delay = 0) {
    const osc = ctx.createOscillator(), level = ctx.createGain(), at = ctx.currentTime + delay
    osc.type = type
    osc.frequency.setValueAtTime(hz, at)
    osc.frequency.exponentialRampToValueAtTime(end, at + duration * .87)
    level.gain.setValueAtTime(.0001, at)
    level.gain.exponentialRampToValueAtTime(Math.max(.0002, gain * volume), at + .011)
    level.gain.exponentialRampToValueAtTime(.0001, at + duration)
    osc.connect(level).connect(output)
    osc.start(at)
    osc.stop(at + duration + .05)
    osc.onended = () => { osc.disconnect(); level.disconnect() }
  }
  if (bell) {
    tone(1342, 1340, .9, .24)
    tone(2699, 2694, .76, .117, 'sine', .014)
    tone(1314, 1312, 1.2, .161, 'sine', .172)
  } else {
    tone(381, 386, .412, .157, 'square')
    tone(509, 498, .403, .106, 'triangle')
  }
}
