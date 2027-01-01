import { contactAt, durations, kickContact, kickLift, kickTravel } from '../engine/avatar/gestures.js'

export type Gesture = 'wave' | 'punch' | 'kick'
export type Reaction = 'wave' | 'hit' | 'kick'
export type Point = { x: number; y: number; z: number }
export type Participant = { position: Point; airborne?: boolean; action?: { kind: string } | null }
/** Only a returned greeting can start a rally. Recheck the live people and
 * sight line before each pass, even if the original greeting has ended. */
export type PaperPartner = {
  readonly position: Point
  reachable: () => boolean
  pass: () => boolean
  release: () => void
}
type Clear = (from: Point, to: Point) => boolean
type World<T extends Participant> = {
  position: () => Point
  people: () => readonly T[]
  clear: Clear
  react: (person: T, reaction: Reaction, origin: Point, returningPaper?: boolean) => boolean | void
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
  invite?: PaperPartner
  /** A portrait is a pose for the lens. It has no NPC or paper partner. */
  posing?: () => boolean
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

  function raisedHand(angle: number): Action<T> {
    return { kind: 'wave', time: 0, target: null, angle,
      contact: 0, done: true, advance: 0, lift: 0, distance: 0 }
  }
  function waveTo(point: Pick<Point, 'x' | 'z'>) {
    const pos = position()
    action = raisedHand(Math.atan2(point.x - pos.x, pos.z - point.z))
  }
  function current() {
    // Exiting the lens and pressing G can happen before the next simulation tick.
    if (action?.posing && !action.posing()) action = null
    return action
  }
  let poseAge = 0
  function portraitWave(angle: number, inFrame: () => boolean) {
    if (striking(current()) || !inFrame()) return
    poseAge = 0
    action = action?.posing ? null : { ...raisedHand(angle), posing: inFrame, time: .77 }
  }

  function partner(person: T): PaperPartner {
    let throwing: Action<T> | null = null
    function reachable() {
      const pos = position()
      return !striking(action) && available(person, pos) && distance(pos, person.position) < 6.24 &&
        people().includes(person) && clear(pos, person.position)
    }
    return {
      get position() { return person.position },
      reachable,
      pass() {
        if (!reachable() || world.react(person, 'wave', position(), true) === false) return false
        waveTo(person.position)
        throwing = action
        return true
      },
      release() {
        // A quick catch can finish before the default 1.8 s wave. Only
        // release our own throw, never a kick or a newer scripted gesture.
        if (throwing && action === throwing) action = null
      },
    }
  }

  function begin(kind: Gesture, yaw: number) {
    const previous = current()
    if (previous && (kind === 'wave' || previous.kind !== 'wave')) return false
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
    const a = current()
    if (!a) return
    if (a.posing) {
      poseAge += dt
      a.time = .77 + .109 * Math.sin(5.4 * poseAge)
      return
    }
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
      if (wave && accepted !== false) a.invite = partner(p)
      if (!wave && accepted !== false) world.onStrike?.()
    } else if (wave) notify(tr('挥手 · 面向附近的同学可收到回应', 'Face a nearby student and wave to say hi.'))
    else notify(p ? tr('距离太远，再走近些', 'Move closer.')
      : kick ? tr('飞踢 · 前方无人', 'Kick · No one ahead') : tr('挥拳 · 前方无人', 'Punch · No one ahead'))
  }
  return {
    get action(): Action<T> | null { return current() },
    begin, tick, resolve, portraitWave,
    cancel() { action = null },
    // A scripted wave animates without choosing a second passerby or triggering a reply.
    waveTo,
  }
}
