/** Simulation seconds. Audio, HUD clocks and rendering keep their own timestamps. */
export const SIM_STEP = 1 / 60

export class FixedClock {
  private remainder = 0

  reset() {
    this.remainder = 0
  }

  /** Ignore suspended time. A scene change can stop the rest of a frame by returning false. */
  advance(seconds: number, tick: (step: number) => boolean | void) {
    if (!Number.isFinite(seconds) || seconds <= 0) return 0
    this.remainder += Math.min(seconds, 0.1)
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
