// Campus vehicle controller by sadlywo. The host supplies road access, levels and body contacts.
import * as T from 'three'
import { PERSONAL_RANGE, parkPersonal, ridePersonal, gradeSpeed, stopWheels } from './wheels.ts'
import { incline } from './walking.ts'

const PI = Math.PI

// Four separating axes of the two oriented footprints. Use a cheap spatial
// rejection first because most of the static scenery is hundreds of metres away.
export function hit(a, b, pad = 0) {
  const x = b.x - a.x,
    z = b.z - a.z
  const reach = (a.w + a.d + b.w + b.d) * 0.5 + pad
  if (Math.abs(x) > reach || Math.abs(z) > reach) return false
  const A = a.rot || 0,
    B = b.rot || 0,
    c = Math.abs(Math.cos(A - B)),
    s = Math.abs(Math.sin(A - B))
  return (
    Math.abs(x * Math.cos(A) - z * Math.sin(A)) < (a.w + c * b.w + s * b.d) * 0.5 + pad &&
    Math.abs(x * Math.sin(A) + z * Math.cos(A)) < (a.d + c * b.d + s * b.w) * 0.5 + pad &&
    Math.abs(x * Math.cos(B) - z * Math.sin(B)) < (b.w + c * a.w + s * a.d) * 0.5 + pad &&
    Math.abs(x * Math.sin(B) + z * Math.cos(B)) < (b.d + c * a.d + s * a.w) * 0.5 + pad
  )
}

const contactGap = 0.35,
  stoppingGap = 0.59

// Signed clearance to the same oriented rectangle used for both thresholds.
function personGap(b, p) {
  const x = p.x - b.x,
    z = p.z - b.z
  if (Math.abs(x) > 5 || Math.abs(z) > 5) return Infinity
  const c = Math.cos(b.rot),
    s = Math.sin(b.rot)
  return Math.max(Math.abs(x * c - z * s) - b.w * 0.5, Math.abs(z * c + x * s) - b.d * 0.5)
}

export function containsPerson(b, p, r = stoppingGap) {
  return personGap(b, p) < r
}

// Cars yield before reaching a pedestrian. Include that stopping gap in the
// boarding distance so a player in front of a stopped bus can still board.
export function boardingRange(v) {
  return v.bike ? PERSONAL_RANGE : v.body.autonomous ? v.body.d * 0.5 + 2.85 : v.type === 'bus' ? 5 : 4.5
}

/** Stop the actual vehicle, including the bicycle's cached world velocity.
 * Keep the course, checkpoint, pedal pose and remaining sprint energy. */
export function resetVehicleMotion(car) {
  car.speed = car.steer = 0
  car.brake = false
  if (car.kayak) {
    car.effort = 0
    return
  }
  car.signal = 0
  car.sprint = false
  car.lift = 0
  car.bump = null
  if (car.cycle) {
    // The last frame baked deck height into the world position. An aerial
    // camera freezes simulation, so undo it before clearing the jump state.
    if (car.cycle.lift) car.position.y -= car.cycle.lift
    parkPersonal(car.cycle)
    car.cycle.turn = 0
  }
}

// Local vehicle meshes face +Z, so their rotation decreases as the player's yaw increases.
function pedal(car, dt, throttle, steer, brake, height) {
  const b = car.body
  const yaw = Math.PI - b.rot
  const state = car.cycle ??= {
    vx: Math.sin(yaw) * car.speed, vz: -Math.cos(yaw) * car.speed, steer: 0,
    speed: car.speed, yaw, boost: 100, lean: 0, grounded: true,
  }
  if (car.speed !== state.speed) {
    // A collision or external halt can change longitudinal speed between
    // ticks. Do not reapply old lateral drift or steering on the next one.
    stopWheels(state)
    state.vx = Math.sin(yaw) * car.speed
    state.vz = -Math.cos(yaw) * car.speed
  }
  const kind = car.kind ?? 'bike'
  state.yaw = yaw
  ridePersonal(state, { forward: throttle, x: steer, brake, fast: !!car.sprint },
    dt, kind, angle => incline(b, angle, height, 0.86), !!car.wet)
  car.speed = state.speed
  car.brake = state.braking
  car.steer = -state.steer * 0.4
  state.turn = yaw - state.yaw
  return state
}

export function createDriver({
  available, colliders, roadside, surfaceHeight, chassisHeight, clearPath, blocked,
  accelerate, steeringLimit, restricted = () => false, below = () => false,
}) {
  let active = null, lastPeople = []
  function nearest(p, reachable = () => true) {
    let best = null,
      dist = Infinity
    if (active) return null
    for (const car of available) {
      if (p.y !== undefined && Math.abs(p.y - car.position.y) > 1.65) continue
      const d = Math.hypot(car.body.x - p.x, car.body.z - p.z)
      if (d <= dist && d <= boardingRange(car) && reachable(car)) {
        dist = d
        best = car
      }
    }
    return best
  }
  function enter(car) {
    if (active || !available.includes(car)) return false
    active = car
    car.brake = false
    car.sprint = false
    car.wet = false
    car.body.driven = car.body.moving = true
    return true
  }
  function exit(car, force = false) {
    if (!available.includes(car) || (!force && car.cycle?.lift)) return null
    const b = car.body,
      c = Math.cos(b.rot),
      s = Math.sin(b.rot)
    let result = null
    function safe(u, v) {
      const x = b.x + u * c + v * s,
        z = b.z - u * s + v * c
      const p = { x, z, w: 0.94, d: 0.94, rot: 0 }
      if (blocked(p, b, lastPeople)) return null
      const point = new T.Vector3(x, surfaceHeight(x, z, b.y) + 0.005, z)
      if (Math.abs(point.y - (b.y ?? 0)) > 1.25) return null
      return clearPath(point, b, colliders, b) ? point : null
    }
    for (const v of car.bike ? [0, 0.44, -0.44] : [0, -0.82, 0.91, -1.46, 1.46]) {
      for (const side of [-1, 1]) {
        const u = side * (b.w * 0.5 + 1.07)
        result = safe(u, v)
        if (result) break
      }
      if (result) break
    }
    if (!result) result = safe(0, b.d * 0.5 + 1.19) || safe(0, -b.d * 0.5 - 1.19)
    if (!result && !force) return null
    if (active === car) {
      car.body.driven = car.body.moving = false
      resetVehicleMotion(car)
      if (car.bike) {
        car.cycle = null
        car.position.y = surfaceHeight(b.x, b.z, b.y)
      }
      active = null
    }
    return result || car.position.clone()
  }
  function drive(car, dt, throttle, steer, brake, people = lastPeople) {
    if (active !== car || !car) return
    const b = car.body,
      m = car.model
    const bike = car.bike
    const cycle = bike ? pedal(car, dt, throttle, steer, brake, surfaceHeight) : null
    if (!bike) {
      const limited = restricted(b)
      accelerate(car, dt, throttle, brake, limited)
      // Retain the area's gearbox, braking curve and garage speed limit.
      // Only the component of gravity along the travel axis is shared.
      if (car.speed && !car.brake) {
        const slope = incline(b, Math.PI - b.rot, surfaceHeight, Math.max(0.86, m.axle))
        const speed = gradeSpeed(car.speed, throttle, slope, dt)
        car.speed = limited ? Math.min(speed, 12) : speed
      }
    }
    const limit = bike ? 0.4 : steeringLimit(car.speed, m.axle)
    if (!bike) car.steer = T.MathUtils.damp(car.steer, -T.MathUtils.clamp(steer, -1, 1) * limit, 9, dt)
    car.signal = Math.abs(car.steer) > limit * 0.37 ? Math.sign(car.steer) : 0
    const speed = cycle ? Math.hypot(cycle.vx, cycle.vz) : Math.abs(car.speed)
    const n = Math.max(1, Math.ceil((speed * dt) / 0.16))
    const probe = { w: b.w, d: b.d }
    const step = { driver: car, contacts: [] }
    for (let i = 0; i < n; i++) {
      // Contacts can change the speed within this frame.
      const ds = (car.speed * dt) / n
      const turn = cycle ? cycle.turn / n : (ds * Math.tan(car.steer)) / (2 * m.axle)
      step.contacts.length = 0
      probe.rot = b.rot + turn
      probe.x = b.x + (cycle ? cycle.vx * dt / n : Math.sin(b.rot + turn * 0.5) * ds)
      probe.z = b.z + (cycle ? cycle.vz * dt / n : Math.cos(b.rot + turn * 0.5) * ds)
      if (
        blocked(probe, b, [], step) ||
        people.some((person) => {
          if (below(b)) return false
          if (person.airborne) return false
          const canLaunch = Math.abs(car.speed) >= 3.2 && person.carImpact
          const gap = personGap(probe, person.position)
          if (gap >= (canLaunch ? contactGap : stoppingGap)) return false
          // Braking can expand the stopping buffer around a pedestrian already
          // beside the car. Allow a parallel exit or a retreat, never a closer
          // approach. Inside the contact footprint require actual separation.
          const previous = personGap(b, person.position)
          if (gap > previous || (gap >= contactGap && gap >= previous - 1e-8)) return false
          return !canLaunch || !person.carImpact(car, probe)
        })
      ) {
        if (step.blocker) roadside?.impact(car, probe, step.blocker, false)
        if (bike) {
          resetVehicleMotion(car)
          cycle.heldJump = brake
        } else {
          car.speed = 0
          if (car.bump) roadside?.rollOver(car, (dt * (n - i)) / n)
        }
        car.brake = true
        break
      }
      // Wait until the step is accepted. A post or wall can block a whole
      // row even when the first bike was encountered earlier in the list.
      for (const contact of step.contacts) {
        if (contact.roadside) roadside.impact(car, probe, contact, true)
        else contact.carImpact(car, probe)
      }
      Object.assign(b, probe)
      b.y = chassisHeight(surfaceHeight, b)
      roadside?.rollOver(car, dt / n)
      car.spin = (car.spin + ds / m.wheel) % (2 * PI)
      if (bike) car.phase = (car.phase + ds * 1.28) % (2 * PI)
    }
    car.position.set(b.x, chassisHeight(surfaceHeight, b) + (car.lift || 0) + (cycle?.lift ?? 0), b.z)
    car.yaw = Math.atan2(Math.sin(b.rot), -Math.cos(b.rot))
  }
  return {
    nearest,
    enter,
    exit,
    drive,
    blocked,
    people(list) {
      lastPeople = list
    },
    get active() {
      return active
    },
  }
}
