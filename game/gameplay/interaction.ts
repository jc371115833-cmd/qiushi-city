import { contactAt, durations, kickContact, kickLift, kickTravel } from '../engine/avatar/gestures.js'

export type Gesture = 'wave' | 'punch' | 'kick'
export type Reaction = 'wave' | 'hit' | 'kick'
export type Point = { x: number; y: number; z: number }
export type Participant = { position: Point; airborne?: boolean; action?: { kind: string } | null }
type Clear = (from: Point, to: Point) => boolean
type World<T extends Participant> = {
  position: () => Point
  people: () => readonly T[]
  clear: Clear
  react: (person: T, reaction: Reaction, origin: Point) => boolean | void
  /** Called once per accepted punch or kick, after the local reaction. */
  onStrike?: () => void
  notify: (message: string) => void
  translate?: (zh: string, en: string) => string
}
export type Action<T extends Participant = Participant> = {
  kind: Gesture
  angle: number
  time: number
  target: T | null
  contact: number
  done: boolean
  distance: number
  advance: number
  lift: number
}

/** Attacks own the horizontal motion until recovery. A wave is an upper-body
 * gesture: keep steering, and let a jump interrupt it. */
export function striking(action: Pick<Action, 'kind'> | null | undefined) {
  return !!action && action.kind !== 'wave'
}

const available = (p: Participant, pos: Point) =>
  !p.airborne && p.action?.kind !== 'fall' && Math.abs(p.position.y - pos.y) <= .82

/** World coordinates are metres, with yaw zero along -Z. Pass live actors, not copied positions. */
export function selectTarget<T extends Participant>(pos: Point, yaw: number, people: readonly T[], clear: Clear, range = 5.8) {
  let result: T | null = null, best = -Infinity
  for (const p of people) {
    if (!available(p, pos)) continue
    const dx = p.position.x - pos.x, dz = p.position.z - pos.z
    const d = Math.hypot(dx, dz)
    if (d > range || d < .01) continue
    const facing = (dx * Math.sin(yaw) - dz * Math.cos(yaw)) / d
    if (facing < .2) continue
    const score = facing - .24 * d + (d <= 1.14 ? 1 : 0)
    if (score > best && clear(pos, p.position)) {
      result = p
      best = score
    }
  }
  return result
}

function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
}
const bearing = (a: Point, b: Point) => Math.atan2(b.x - a.x, a.z - b.z)

/** First tick the gesture, then move through local terrain, then test contact at the actual position. */
export function createInteraction<T extends Participant>(world: World<T>) {
  const { position, people, clear, notify, translate: tr = (zh: string) => zh } = world
  let action: Action<T> | null = null

  function begin(kind: Gesture, yaw: number) {
    if (action && (kind === 'wave' || action.kind !== 'wave')) return false
    const pos = position(), target = selectTarget(pos, yaw, people(), clear)
    const reach = target ? distance(pos, target.position) : Infinity
    action = {
      kind, time: 0, target, angle: target ? bearing(pos, target.position) : yaw,
      contact: kind === 'kick' ? kickContact : kind === 'wave' ? .25 : contactAt,
      done: false, advance: 0, lift: 0,
      distance: kind === 'kick' ? Math.min(1.7, Math.max(0, reach - .97) / kickTravel(kickContact)) : 0,
    }
    return true
  }
  function tick(dt: number) {
    if (!action) return
    const a = action
    const previous = a.time
    a.time += dt
    if (a.time >= durations[a.kind]) {
      action = null
      return
    }
    if (a.kind === 'kick') {
      a.advance = a.distance * (kickTravel(a.time) - kickTravel(previous))
      a.lift = kickLift(a.time)
      if (a.target && a.time < .19) a.angle = bearing(position(), a.target.position)
    }
  }
  function resolve() {
    const a = action
    if (!a || a.done || a.time < a.contact) return
    a.done = true
    const p = a.target, pos = position()
    const wave = a.kind === 'wave', kick = a.kind === 'kick'
    if (p && !wave) {
      const dx = p.position.x - pos.x, dz = p.position.z - pos.z
      const forward = dx * Math.sin(a.angle) - dz * Math.cos(a.angle)
      const lateral = dx * Math.cos(a.angle) + dz * Math.sin(a.angle)
      if (forward < .34 || Math.abs(lateral) > .63) {
        return notify(kick ? tr('飞踢 · 目标已移开', 'Kick · Missed') : tr('挥拳 · 目标已移开', 'Punch · Missed'))
      }
    }
    if (p && available(p, pos) && distance(pos, p.position) < (wave ? 6.24 : kick ? 1.28 : 1.13)
      && clear(pos, p.position) && people().includes(p)) {
      const accepted = world.react(p, wave ? 'wave' : kick ? 'kick' : 'hit', pos)
      if (!wave && accepted !== false) world.onStrike?.()
    } else if (wave) notify(tr('挥手 · 面向附近的同学可收到回应', 'Face a nearby student and wave to say hi.'))
    else notify(p ? tr('距离太远，再走近些', 'Move closer.')
      : kick ? tr('飞踢 · 前方无人', 'Kick · No one ahead') : tr('挥拳 · 前方无人', 'Punch · No one ahead'))
  }
  return {
    get action(): Action<T> | null { return action },
    begin, tick, resolve,
    cancel() { action = null },
    // A scripted wave animates without choosing a second passerby or triggering a reply.
    waveTo(point: Pick<Point, 'x' | 'z'>) {
      const pos = position()
      action = { kind: 'wave', time: 0, target: null, angle: Math.atan2(point.x - pos.x, pos.z - point.z),
        contact: 0, done: true, advance: 0, lift: 0, distance: 0 }
    },
  }
}
