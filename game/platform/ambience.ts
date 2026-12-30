/** Yuquan also mixes local fountains, sheltered spaces and a recorded breeze. */
export function ambienceMix(weather: string, sheltered = false, paused = false) {
  const shower = weather === 'rain'
  return {
    rain: shower ? (paused ? .018 : sheltered ? .043 : .115) : 0,
    wind: sheltered ? .194 : shower ? .31 : .81,
  }
}

function noise(ctx: AudioContext) {
  const source = ctx.createBufferSource()
  source.buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const samples = source.buffer.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  function channel(hz: number) {
    const filter = ctx.createBiquadFilter(), level = ctx.createGain()
    filter.type = 'lowpass'
    filter.frequency.value = hz
    level.gain.value = 0
    source.connect(filter)
    filter.connect(level)
    level.connect(ctx.destination)
    return level.gain
  }
  const wind = channel(410), rain = channel(3250)
  source.loop = true
  source.start()
  return {source, wind, rain}
}

/** One graph per visit. No timers or page listeners: the simulation owns pause
 * and resume, including cached pages and local dialogs. */
export function createAmbience(open = () => new AudioContext()) {
  let ctx: AudioContext | undefined, bus: ReturnType<typeof noise> | undefined
  let volume = 0, weather = '', unavailable = false

  function close() {
    bus?.source.stop()
    void ctx?.close().catch(() => {})
    ctx = bus = undefined
    volume = 0
    unavailable = false
  }

  function update(active: boolean, settings: {weather: string, volume: number}) {
    const next = active ? settings.volume : 0
    if (unavailable || (next === volume && (!next || weather === settings.weather))) return
    if (!next) {
      volume = 0
      void ctx?.suspend().catch(() => {})
      return
    }
    if (!ctx || !bus) {
      // A travel URL may enter automatically before the first local gesture.
      if (globalThis.navigator?.userActivation?.hasBeenActive === false) return
      try {
        ctx = open()
        bus = noise(ctx)
      } catch {
        close()
        unavailable = true
        return
      }
    }
    if (!volume) void ctx.resume().catch(() => {})
    volume = next
    weather = settings.weather
    const mix = ambienceMix(weather)
    // Filtered white noise needs less gain than the recorded breeze.
    bus.wind.setTargetAtTime(volume * mix.wind * .16, ctx.currentTime, .081)
    bus.rain.setTargetAtTime(volume * mix.rain, ctx.currentTime, .081)
  }
  return {update, close}
}
