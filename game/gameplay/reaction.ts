import { durations } from '../engine/avatar/gestures.js'
import type { Reaction } from './interaction'

type Position = { x: number, z: number }

// Keep evasive movement on each campus's walkable route. In particular do
// not send a runner off their track, or a volunteer away from a quest marker.
export const EVASION = { seconds: .92, speed: 5.2, clearance: .68 } as const

export function shouldYield(from: Position, next: Position, player: Position, clearance: number = EVASION.clearance) {
  const dx = next.x - player.x, dz = next.z - player.z
  const d2 = dx * dx + dz * dz
  return d2 < clearance * clearance && d2 < (from.x - player.x) ** 2 + (from.z - player.z) ** 2
}

/** Common landing and recovery timing for unarmed hits. Vehicle impacts
 * remain speed-dependent and scripted characters stay on their markers. */
export function strikeProfile(kick: boolean, index: number) {
  const apex = kick ? .54 : 0
  const flight = kick ? Math.sqrt(8 * apex / 9.81) : .58
  const riseAt = flight + 2.28 + .08 * (index % 3)
  return { reach: kick ? 1.85 : .97, apex, flight, riseAt, duration: riseAt + 1.24 }
}

export type Response = {
  kind: 'wave' | 'hit' | 'fall', time: number,
  impact?: ReturnType<typeof strikeProfile> & { start: Position, dx: number, dz: number }
}

// Actors driven by path clocks have no separate ragdoll or route planner.
// Sweep the path once and reverse the same displacement as they get up.
export function respond(kind: Reaction, target: Position, from: Position, index: number,
  safe?: (x: number, z: number) => boolean): Response {
  if (kind === 'wave') return { kind, time: 0 }
  const dx = target.x - from.x, dz = target.z - from.z, length = Math.hypot(dx, dz)
  if (!safe || length < .01) return { kind: 'hit', time: 0 }
  const profile = strikeProfile(kind === 'kick', index)
  let reach = 0
  const steps = Math.ceil((profile.reach + .62) / .12)
  for (let i = 1; i <= steps; i++) {
    const d = (profile.reach + .62) * i / steps
    if (!safe(target.x + dx * d / length, target.z + dz * d / length)) break
    reach = d - .62
  }
  if (reach < .28) return { kind: 'hit', time: 0 }
  return { kind: 'fall', time: 0, impact: {
    ...profile, start: { x: target.x, z: target.z }, dx: dx * reach / length, dz: dz * reach / length,
  } }
}

const smooth = (t: number) => t * t * (3 - 2 * t)
export function reactionFrame(action: Response) {
  const { impact, time } = action
  if (!impact) return { down: 0, lift: 0, fraction: 0 }
  const u = Math.min(1, time / impact.flight)
  const up = smooth(Math.min(1, Math.max(0, (time - impact.riseAt) / (impact.duration - impact.riseAt))))
  return { down: smooth(u) * (1 - up), lift: 4 * impact.apex * u * (1 - u),
    fraction: (impact.apex ? u : smooth(u)) * (1 - up) }
}

export function stepReaction(action: Response, actor: Position, dt: number) {
  action.time += dt
  const { impact, kind, time } = action
  if (!impact) return time < (kind === 'wave' ? durations.wave : durations.hit)
  const { fraction } = reactionFrame(action)
  actor.x = impact.start.x + impact.dx * fraction
  actor.z = impact.start.z + impact.dz * fraction
  return time < impact.duration
}
