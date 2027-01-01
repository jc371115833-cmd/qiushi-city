import { readLocal, writeLocal } from '../../../platform/storage.ts'

// One course for everyone, including retries and shared links. It starts
// down the middle of the buoy lane before bending across the north basin.
export const glowSeconds = 30
export const glowRadius = 3.15
export const glowCourse = [
  [234.6, 214.8], [234.6, 206], [234.6, 197], [232, 190], [228.5, 183],
  [232, 175], [234.6, 166], [232, 157.5], [226, 152], [218, 153],
  [212.5, 158], [212, 166], [214.5, 175], [212, 184],
].map(([x, z]) => ({ x, z }))

const maxChain = 5, gatePoints = 10
const timeBonus = elapsed => glowSeconds * 10 - Math.round(elapsed * 10)
// Even a perfect run earns only 1×, 2×, 3×, 4× on its first four gates.
// Use the full time bonus so rounding never excludes a legitimate best.
const scoreLimit = glowCourse.reduce((sum, _, i) => sum + Math.min(i + 1, maxChain) * gatePoints, timeBonus(0))

export function createGlowRun(position) {
  return {
    glow: true, gates: glowCourse, next: 0, score: 0, chain: 0, peak: 0,
    started: false, done: false, elapsed: 0, last: -Infinity,
    track: [[position.x, position.z]],
  }
}

// Called by the same fixed substep as the paddle physics. The clock starts
// with the first stroke, never while the player is reading the controls.
export function stepGlow(run, dt, position, stroke) {
  if (!run || run.done || dt <= 0) return
  if (!run.started && !stroke) return
  run.started = true
  run.elapsed += dt
  if (run.elapsed - run.last > 3.6) run.chain = 0
  const target = run.gates[run.next]
  if (Math.hypot(position.x - target.x, position.z - target.z) <= glowRadius) {
    run.next++
    run.chain = Math.min(maxChain, run.chain + 1)
    run.peak = Math.max(run.peak, run.chain)
    run.score += run.chain * gatePoints
    run.last = run.elapsed
  }
  if (run.elapsed + 1e-8 >= glowSeconds || run.next === run.gates.length) {
    run.elapsed = Math.min(run.elapsed, glowSeconds)
    // Score the same tenths the player sees on the card. Subtracting
    // doubles before flooring could lose a point at e.g. 26.8 seconds.
    if (run.next === run.gates.length) run.score += timeBonus(run.elapsed)
    run.done = true
  }
  // Only the current run keeps a line for the souvenir. Never persist it.
  if (run.done || run.elapsed * 10 >= run.track.length)
    run.track.push([position.x, position.z])
}

const bestKey = 'zhoushan.glow.1'
export function glowRecord(score, previous = 0, get = readLocal, set = writeLocal) {
  const value = get(bestKey)
  const raw = Number(value)
  const saved = Number.isInteger(raw) && raw > 0 && raw <= scoreLimit ? raw : 0
  const best = Math.max(previous, score, saved)
  const pending = best > saved && (value === undefined || !set(bestKey, String(best)))
  return { best, record: score > Math.max(previous, saved), pending }
}
