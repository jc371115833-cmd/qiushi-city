// Yuquan owns its mixer. The other campuses create a sound graph only on
// the first audible signal, inside the player's key gesture.
let local: AudioContext | undefined

function destination(volume: number, mixer?: AudioNode) {
  if (!(volume > 0)) return
  if (!mixer) {
    if (!globalThis.AudioContext) return
    if (!local) {
      try { local = new AudioContext() } catch { return }
      window.addEventListener('pagehide', async () => {
        const closing = local
        local = undefined
        try { await closing?.close() } catch { /* already unavailable */ }
      }, { once: true })
    }
    if (local.state === 'suspended') void local.resume().catch(() => {})
    mixer = local.destination
  }
  return mixer
}

// Some browsers expose AudioContext but deny buffer or node creation.
// A missing cue must never abort a game tick.
function optionalSignal<T>(play: (event: T, volume: number, output: AudioNode) => void) {
  return (event: T, volume: number, mixer?: AudioNode) => {
    try {
      const output = destination(volume, mixer)
      if (output && output.context.state !== 'closed') play(event, volume, output)
    } catch { /* audio unavailable */ }
  }
}

function schedule(source: AudioScheduledSourceNode, effects: AudioNode[], output: AudioNode, start: () => void) {
  const release = () => {
    source.disconnect()
    for (const node of effects) node.disconnect()
  }
  source.onended = release
  try {
    let input: AudioNode = source
    for (const node of effects) { input.connect(node); input = node }
    input.connect(output)
    start()
  } catch { release() }
}

// One short noise sample per mixer. A pass whistles past, the ready cue is
// a rustle, and a catch gives a dry, low tap. None needs a fetched audio file.
export type PaperSound = 'out' | 'ready' | 'caught'
const paperNoise = new WeakMap<BaseAudioContext, AudioBuffer>()

export const paperSignal = optionalSignal<PaperSound>((cue, volume, output) => {
  const ctx = output.context
  let noise = paperNoise.get(ctx)
  if (!noise) {
    noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .26), ctx.sampleRate)
    const samples = noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    paperNoise.set(ctx, noise)
  }
  const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain()
  const at = ctx.currentTime, duration = cue === 'out' ? .23 : cue === 'ready' ? .14 : .087
  source.buffer = noise
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(cue === 'caught' ? 980 : 2700, at)
  filter.frequency.exponentialRampToValueAtTime(cue === 'caught' ? 206 : cue === 'ready' ? 5200 : 750, at + duration)
  gain.gain.setValueAtTime(0, at)
  gain.gain.linearRampToValueAtTime((cue === 'caught' ? .71 : .33) * volume, at + (cue === 'out' ? .06 : .008))
  gain.gain.exponentialRampToValueAtTime(.0001, at + duration)
  schedule(source, [filter, gain], output, () => source.start(at, 0, duration))
})

export const vehicleSignal = optionalSignal<boolean>((bell, volume, output) => {
  const ctx = output.context
  const tone = (hz: number, end: number, duration: number, gain: number, type: OscillatorType = 'sine', delay = 0) => {
    const osc = ctx.createOscillator(), level = ctx.createGain(), at = ctx.currentTime + delay
    osc.type = type
    osc.frequency.setValueAtTime(hz, at)
    osc.frequency.exponentialRampToValueAtTime(end, at + duration * .87)
    level.gain.setValueAtTime(.0001, at)
    level.gain.exponentialRampToValueAtTime(Math.max(.0002, gain * volume), at + .011)
    level.gain.exponentialRampToValueAtTime(.0001, at + duration)
    schedule(osc, [level], output, () => {
      osc.start(at)
      osc.stop(at + duration + .05)
    })
  }
  if (bell) {
    tone(1342, 1340, .9, .24)
    tone(2699, 2694, .76, .117, 'sine', .014)
    tone(1314, 1312, 1.2, .161, 'sine', .172)
  } else {
    tone(381, 386, .412, .157, 'square')
    tone(509, 498, .403, .106, 'triangle')
  }
})
