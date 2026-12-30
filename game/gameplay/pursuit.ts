// Shared time and distance rules. The host decides what a patrol can actually see.
export const IMPACT_SPEED = 8
export const STOP_SECONDS = 2

// A paused simulation must not shorten a stop. Round off the residue of
// fractional simulation steps so that exactly two seconds releases the rider.
export function remainingStop(seconds: number, dt: number) {
  if (!Number.isFinite(dt) || dt <= 0) return seconds
  return seconds - dt < 1e-9 ? 0 : seconds - dt
}

// Wheels can keep spinning against a wall or while a camera is detached.
export function pursuitPace(speed: number, distance: number, dt: number) {
  return dt > 0 ? Math.min(Math.abs(speed), distance / dt) : 0
}

/** Only separate incidents in free play can summon a patrol. Count simulation
 * time, so a hidden tab or paused menu cannot start or extend a chain. */
export function createIncidentWindow() {
  let elapsed = Infinity
  function reset() { elapsed = Infinity }
  function step(dt: number, eligible = true) {
    if (!eligible) reset()
    else if (Number.isFinite(dt) && dt > 0) elapsed += dt
  }
  function record(active: boolean) {
    // One crash can move a whole row of parked bikes over multiple ticks.
    if (elapsed < .45 - 1e-8) return 0
    const repeated = elapsed <= 6 + 1e-8
    elapsed = 0
    return repeated || active ? 24 : 0
  }
  return { step, record, reset }
}

export const ESCAPE_TIME = 8
export const alertLevel = (heat: number) => heat > 68 ? 3 : heat > 34 ? 2 : heat > 0 ? 1 : 0

export interface PursuitState {
  heat: number
  cooling: number
  capture: number
  seen: boolean
}
export interface Observation {
  seen: boolean
  near: boolean
  closest: number
}

export function raiseAlert(state: PursuitState, delta: number) {
  state.heat = Math.min(100, Math.max(0, state.heat + delta))
  state.cooling = 0
}

export function clearAlert(state: PursuitState) {
  state.heat = state.cooling = state.capture = 0
  state.seen = false
}

/** Advance once per simulation step. Keep the alert alive until its host awards or stops the player. */
export function advancePursuit(
  state: PursuitState, { seen, near, closest }: Observation, speed: number, dt: number,
) {
  if (state.heat <= 0) return 'idle'
  state.seen = seen
  if (!seen || closest > 27) state.cooling += dt * (closest > 55 ? 1.8 : 1)
  else if (closest > 17) state.cooling += dt * 0.31
  else state.cooling = Math.max(0, state.cooling - dt * 0.88)
  // A lead buys time, but the last part of the escape requires breaking line of sight.
  if (seen) state.cooling = Math.min(state.cooling, ESCAPE_TIME * 0.91)
  const change = near && speed < 6.77 ? dt * 0.49 : -dt * 0.72
  state.capture = Math.min(1, Math.max(0, state.capture + change))
  if (state.capture >= 0.999) return 'stopped'
  return state.cooling >= ESCAPE_TIME ? 'escaped' : 'chasing'
}
