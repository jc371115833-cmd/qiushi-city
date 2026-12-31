import { BrowserFrames } from '../platform/frames'

/** Simulation seconds. Audio, HUD clocks and rendering keep their own timestamps. */
export const SIM_STEP = 1 / 60
const MAX_FRAME = 0.1

export class FixedClock {
  private remainder = 0

  /** Fraction between the two most recent simulation states for rendering. */
  get alpha() {
    return this.remainder / SIM_STEP
  }

  renderTime(elapsed: number) {
    return Math.max(0, elapsed - SIM_STEP + this.remainder)
  }

  reset() {
    this.remainder = 0
  }

  /** Ignore suspended time. A scene change can stop the rest of a frame by returning false. */
  advance(seconds: number, tick: (step: number) => boolean | void) {
    if (!Number.isFinite(seconds) || seconds <= 0) return 0
    this.remainder += Math.min(seconds, MAX_FRAME)
    let count = 0
    while (this.remainder + 1e-9 >= SIM_STEP) {
      this.remainder = Math.max(0, this.remainder - SIM_STEP)
      count++
      if (tick(SIM_STEP) === false) {
        this.reset()
        break
      }
    }
    return count
  }
}

export interface SceneFrame {
  /** RAF time in milliseconds, then real and bounded deltas in seconds. */
  stamp: number
  delta: number
  dt: number
  playing: boolean
}

interface SceneHooks {
  clear(): void
  /** Local activities can count as play even when the world itself is frozen. */
  stats?: {update(stamp: number, active: boolean): void}
  active(playing: boolean): boolean
  playing(): boolean
  sample?(stamp: number): void
  /** Minimum milliseconds between draws. Infinity suspends drawing. */
  interval?(): number
  before?(frame: SceneFrame): void
  update(step: number, elapsed: number): void
  render(frame: SceneFrame, steps: number): void
  suspend?(stamp: number): void
  resume?(stamp: number): void
  restore?(): void
  blur?(): void
  failure?(): void
}

/** A scene may paint a title, photo or dialog without advancing the world.
 * Leaving any of these screens starts a fresh interval, including on high-Hz
 * displays where less than one physics step remained before the transition. */
export class GameLoop {
  /** Session effects follow the same activity boundary as playtime. */
  onActivity?: (active: boolean) => void
  private readonly browser: BrowserFrames
  private readonly clock = new FixedClock()
  get alpha() { return this.clock.alpha }
  renderTime(elapsed: number) { return this.clock.renderTime(elapsed) }
  private hooks?: SceneHooks
  private previous?: number
  private playing = false
  private elapsed = 0

  constructor(canvas: HTMLCanvasElement, failed: (error: unknown) => void) {
    this.browser = new BrowserFrames(canvas, error => {
      try {
        this.pause()
        this.hooks?.clear()
        this.hooks?.failure?.()
      } finally { failed(error) }
    })
  }

  get stopped() { return this.browser.stopped }

  reset() {
    this.clock.reset()
    this.previous = undefined
  }

  pause(stamp = this.browser.now()) {
    this.reset()
    this.onActivity?.(false)
    this.hooks?.stats?.update(stamp, false)
  }

  stop() {
    if (this.stopped) return
    this.browser.stop()
    this.pause()
    this.hooks?.clear()
  }

  start(hooks: SceneHooks) {
    if (this.hooks || this.stopped) return
    this.hooks = hooks
    this.browser.start({
      frame: stamp => this.frame(stamp, hooks),
      suspend: stamp => {
        this.pause(stamp)
        hooks.clear()
        hooks.suspend?.(stamp)
      },
      resume: stamp => {
        this.reset()
        hooks.clear()
        hooks.resume?.(stamp)
      },
      restore: () => {
        this.reset()
        hooks.restore?.()
      },
      blur: () => {
        hooks.clear()
        hooks.blur?.()
      },
    })
  }

  private sync(stamp: number, hooks: SceneHooks, playing: boolean) {
    if (playing !== this.playing) {
      if (!playing) hooks.clear()
      this.playing = playing
      this.reset()
    }
    if (hooks.stats || this.onActivity) {
      const active = hooks.active(playing)
      this.onActivity?.(active)
      hooks.stats?.update(stamp, active)
    }
  }

  private frame(stamp: number, hooks: SceneHooks) {
    if (!Number.isFinite(stamp) || (this.previous !== undefined && stamp < this.previous)) return
    hooks.sample?.(stamp)
    if (this.stopped) return
    this.sync(stamp, hooks, hooks.playing())
    const interval = hooks.interval?.() ?? 0
    if (interval === Infinity) return this.reset()
    const ms = this.previous === undefined ? 0 : stamp - this.previous
    if (this.previous !== undefined && ms < interval) return
    this.previous = stamp
    const delta = ms / 1000
    const frame = {stamp, delta, dt: Math.min(delta, MAX_FRAME), playing: this.playing}
    hooks.before?.(frame)
    if (this.stopped) return
    const steps = frame.playing ? this.clock.advance(frame.dt, step => {
      this.elapsed += step
      hooks.update(step, this.elapsed)
      // An interaction can open a dialog or finish a mission inside a tick.
      if (this.stopped) return false
      if (hooks.playing()) return true
      frame.playing = false
      this.sync(stamp, hooks, false)
      return false
    }) : 0
    if (!this.stopped) hooks.render(frame, steps)
  }
}
