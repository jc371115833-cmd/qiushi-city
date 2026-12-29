import { AnimationMixer, Color, Mesh, MeshBasicMaterial, OctahedronGeometry, Vector3 } from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { dress } from '../../engine/avatar/appearance.js'
import { moveWithCollisions, strideLength } from '../../engine/avatar/walker.js'
import { clearPath } from './encounters.js'
import { advancePursuit, clearAlert, ESCAPE_TIME, raiseAlert } from '../pursuit.ts'

const impactSpeed = 8
const stopSeconds = 2

// Reuse the loaded student skeleton, without changing a pedestrian's route or the player mesh.
function makeGuard(scene, walker) {
  const root = clone(walker.root)
  root.name = '校园巡逻员'
  dress(root, 0, { npc: true, face: 0, gear: 'cap', shirt: new Color(0xffb537) })
  const marker = new Mesh(new OctahedronGeometry(0.14), new MeshBasicMaterial({ color: 0xffb537 }))
  marker.scale.y = 1.55
  root.add(marker)
  scene.add(root)
  const mixer = new AnimationMixer(root)
  const idle = mixer.clipAction(walker.clips.idle).play()
  const run = mixer.clipAction(walker.clips.run).play()
  let phase = 0
  return {
    root,
    pose(dt, distance, aim) {
      const p = root.position
      root.rotation.set(0, Math.atan2(aim.x - p.x, aim.z - p.z), 0)
      const weight = Math.min(1, distance / (3 * dt))
      idle.setEffectiveWeight(1 - weight)
      run.setEffectiveWeight(weight)
      phase = (phase + distance / strideLength(1)) % 1
      run.time = phase * run.getClip().duration
      idle.time = (idle.time + dt) % idle.getClip().duration
      mixer.update(0)
      marker.position.y = 2.28 + Math.sin(marker.rotation.y * 2) * 0.07
      marker.rotation.y += dt * 2.6
    },
  }
}

function makeIndicator(hud, notify, tr) {
  const button = hud.ownerDocument.createElement('button')
  button.type = 'button'
  button.className = 'glass'
  button.dataset.patrol = ''
  button.title = tr('查看巡逻提示', 'Patrol tips')
  Object.assign(button.style, {
    position: 'absolute', left: '50%', top: 'clamp(86px, 24%, 166px)', transform: 'translateX(-50%)',
    zIndex: '2', padding: '8px 12px', background: '#163247ed', color: '#fff',
    borderBottom: '3px solid #ffbd47', borderRadius: '10px', fontVariantNumeric: 'tabular-nums',
  })
  button.onclick = () => notify(tr('停车等巡逻员上前劝导，或转弯避开视线。追逐结束后可继续旅行。', 'Stop for the patrol or turn out of sight. You can travel again once the pursuit ends.'))
  hud.append(button)
  return button
}

// A foot patrol is dispatched only for separate, high-speed impacts in free play.
// Advance after the player vehicle and position have been updated, never while a dialog is open.
export function createPatrol({
  scene, walker, hud, pos, people, colliders, surfaceHeight, permitted, notify, clear, english = () => false,
}) {
  const tr = (zh, en) => english?.() ? en : zh
  const state = { heat: 0, cooling: 0, capture: 0, seen: false }
  const target = new Vector3(), step = new Vector3(), lastPosition = new Vector3()
  const reported = new WeakSet()
  const bikes = colliders.filter(body => body.bike)
  const fallen = new Set(bikes.filter(body => body.fallen))
  let guard, indicator, previousCar, previousSpeed = 0
  let sinceImpact = Infinity, stop = 0, stalled = 0

  function sight(from, vehicle) {
    if (Math.abs(from.y - pos.y) > 2.4 || !clearPath(from, pos, colliders, vehicle?.body)) return false
    // Shorelines and abrupt changes of floor can separate two points with no wall between them.
    const n = Math.ceil(from.distanceTo(pos))
    for (let i = 1; i < n; i++) {
      const t = i / n, x = from.x + (pos.x - from.x) * t, z = from.z + (pos.z - from.z) * t
      const y = from.y + (pos.y - from.y) * t
      if (!permitted(x, z) || Math.abs(surfaceHeight(x, z, y) - y) > 1.1) return false
    }
    return true
  }

  function dispatch(vehicle) {
    // Try the approach behind the car first, then either side. Never place a guard inside a wall.
    for (const radius of [12, 8, 5]) {
      for (let i = 0; i < 12; i++) {
        const angle = (vehicle?.yaw ?? 0) + Math.ceil(i / 2) * (i % 2 ? -1 : 1) * Math.PI / 6
        const x = pos.x - Math.sin(angle) * radius, z = pos.z + Math.cos(angle) * radius
        if (!permitted(x, z)) continue
        step.set(x, surfaceHeight(x, z, pos.y) + 0.005, z)
        if (!sight(step, vehicle) || people.some(p => p.position.distanceToSquared(step) < 1.44)) continue
        moveWithCollisions(step, 0, 0, colliders)
        if (step.x !== x || step.z !== z) continue
        guard ??= makeGuard(scene, walker)
        guard.root.position.copy(step)
        guard.root.visible = true
        return
      }
    }
    // No safe approach exists. Keep the report until the ordinary escape timer expires.
  }

  function report(speed) {
    // A single impact may hit several parked bicycles and a wall in consecutive substeps.
    if (!Number.isFinite(speed) || Math.abs(speed) < impactSpeed || sinceImpact < 0.45 || stop > 0) return
    const repeat = sinceImpact <= 6
    sinceImpact = 0
    if (!repeat && !state.heat) return
    target.copy(pos)
    if (!guard?.root.visible) dispatch(previousCar)
    if (!state.heat) {
      lastPosition.copy(pos)
      indicator ??= makeIndicator(hud, notify, tr)
      indicator.hidden = false
      if (!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
        indicator.animate?.([{ opacity: 0 }, { opacity: 1 }], 240)
      notify(tr('连续高速碰撞 · 巡逻员出动', 'Repeated impacts · Campus patrol alerted'))
    }
    raiseAlert(state, 24)
  }

  function observe(vehicle, eligible) {
    const speed = Math.abs(vehicle?.speed ?? 0)
    const last = vehicle === previousCar ? previousSpeed : 0
    previousCar = vehicle
    previousSpeed = speed
    if (!eligible) sinceImpact = Infinity
    if (!vehicle?.body?.driven || vehicle.kayak || vehicle.bike) return
    // A wall stops the vehicle in a single physics step. Normal braking takes multiple steps.
    let hit = !speed && vehicle.brake && last >= impactSpeed
    for (const bike of bikes) {
      if (!bike.fallen) fallen.delete(bike)
      else if (!fallen.has(bike)) {
        fallen.add(bike)
        hit = true
      }
    }
    for (const person of people) {
      const a = person.action
      // Only an actual car impact starts this roll. Gestures and ordinary stumbles do not.
      if (a?.kind !== 'fall' || !a.roll || reported.has(a)) continue
      reported.add(a)
      if (a.elapsed < 0.05) hit = true
    }
    if (hit && eligible) report(Math.max(speed, last))
  }

  function follow(dt, vehicle) {
    if (!guard?.root.visible) return { seen: false, near: false, closest: Infinity }
    const p = guard.root.position
    const closest = p.distanceTo(pos)
    const reach = Math.max(3.5, (vehicle?.body?.d ?? 0) * 0.5 + 1.15)
    const seen = closest < 18 && (stalled < 1 || closest < reach) && sight(p, vehicle)
    if (seen) target.copy(pos)
    const gap = p.distanceTo(target)
    // Escalation still leaves a sprinting player room to outrun the patrol.
    const pace = 5.62 + state.heat * 0.02
    const stride = Math.min(dt * pace, Math.max(0, gap - (seen ? 1.95 : 0.2)))
    step.copy(p)
    if (stride > 0) {
      moveWithCollisions(step, (target.x - p.x) * stride / gap, (target.z - p.z) * stride / gap, colliders)
      step.y = surfaceHeight(step.x, step.z, p.y) + 0.005
      if (!permitted(step.x, step.z) || Math.abs(step.y - p.y) > 0.38) step.copy(p)
    }
    const distance = step.distanceTo(p)
    stalled = stride && distance < dt * 0.15 ? stalled + dt : 0
    p.copy(step)
    guard.pose(dt, distance, target)
    return { seen, near: seen && closest < reach, closest }
  }

  function reset() {
    stop = stalled = 0
    sinceImpact = Infinity
    clearAlert(state)
    if (guard) guard.root.visible = false
    if (indicator) indicator.hidden = true
    previousCar = undefined
    previousSpeed = 0
  }

  function finish(message) {
    reset()
    notify(message)
  }

  function halt(vehicle) {
    if (vehicle) {
      vehicle.speed = vehicle.steer = previousSpeed = 0
      vehicle.brake = true
    }
  }

  function tick(dt, vehicle, speed, eligible = true) {
    if (!Number.isFinite(dt) || dt <= 0) return
    sinceImpact += dt
    if (stop > 0) {
      halt(vehicle)
      stop = stop - dt < 1e-9 ? 0 : stop - dt
      if (!stop) {
        clear()
        finish(tr('劝导结束 · 请减速礼让', 'You can continue. Slow down and yield.'))
        return
      }
    } else {
      observe(vehicle, eligible)
      if (!state.heat) return
      const observation = follow(dt, vehicle)
      // A parked car can retain a high speedometer reading while the camera flies overhead.
      const pace = Math.min(Math.abs(vehicle?.speed ?? speed), lastPosition.distanceTo(pos) / dt)
      lastPosition.copy(pos)
      const outcome = advancePursuit(state, observation, pace, dt)
      if (outcome === 'escaped') return finish(tr('已脱离追逐 · 可以继续旅行', 'Pursuit over · Travel available'))
      if (outcome === 'stopped') {
        stop = stopSeconds
        clear()
        halt(vehicle)
        notify(tr('巡逻员已拦停 · 请注意行人', 'Stopped by patrol · Watch for pedestrians'))
      }
    }
    const text = stop ? tr('停车劝导 · ', 'Stopped · ') + Math.ceil(stop) + tr(' 秒', ' s')
      : state.capture > 0 ? tr('即将拦停 · ', 'Closing in · ') + Math.round(state.capture * 100) + '%'
        : state.seen ? tr('巡逻追逐 · ', 'Patrol · ') + Math.round(guard.root.position.distanceTo(pos)) + tr(' 米', ' m')
          : tr('脱离视线 · ', 'Out of sight · ') + Math.floor(state.cooling / ESCAPE_TIME * 100) + '%'
    if (indicator.textContent !== text) indicator.textContent = text
  }

  return {
    tick, report, reset,
    get active() { return state.heat > 0 },
    get stopped() { return stop > 0 },
    blocked: () => stop ? tr('请等待停车劝导结束。', 'Wait for the patrol stop to finish.') : state.heat ? tr('请先摆脱追逐，再旅行。', 'Travel is unavailable during a pursuit.') : undefined,
  }
}
