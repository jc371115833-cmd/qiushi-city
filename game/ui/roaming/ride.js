import * as T from 'three'
import { heldButton } from '../../engine/controls/pointer.ts'
import { keyLabel } from '../../engine/controls.ts'
import { clearPath } from '../../gameplay/roaming/encounters.js'
import { boardingRange, resetVehicleMotion } from '../../engine/physics/driver.js'
import { gearFor, grandTourers } from '../../engine/vehicles/drivetrain.js'
import { cycleGauge, cycleGear } from '../hud/cycle.ts'
import { icons } from '../icons.ts'
import { $, notify } from './widgets.js'

// Older campus fixtures only identify a bicycle with the bike flag.
export const rideId = v => v.kayak ? 'kayak' : v.bike ? v.kind ?? 'bike' : v.type
export const rideSymbol = v => v?.kayak ? 'kayak' : !v?.bike ? 'car'
  : v.kind === 'board' ? 'board' : v.kind === 'scooter' ? 'bolt' : 'bike'

export function transport(traffic, cycles, walls, paddling, gateHint, language) {
  const tr = language?.tr ?? ((zh) => zh)
  let mount = null,
    nearby = null,
    preferred = null
  const hud = $('#hud'),
    social = $('#social'),
    run = $('#run'),
    status = $('#rideStatus'),
    speed = status.querySelector('.speed strong'),
    vehicleName = status.querySelector('.vehicle-name'),
    gear = $('#gear'),
    stop = $('#brake')
  function updateLabels() {
    gauge.labels()
    if (!mount) return
    vehicleName.textContent = tr(mount.name, mount.en ?? mount.name)
    const board = mount.kind === 'board'
    const label = board ? tr('起跳', 'Jump') : mount.kayak ? tr('停艇', 'Stop') : tr('刹车', 'Brake')
    stop.querySelector('svg').innerHTML = icons[board ? 'jump' : 'brake']
    stop.querySelector('span').textContent = label
    stop.setAttribute('aria-label', label)
    stop.title = label + tr('（空格）', ' (Space)')
  }
  const controls = (v) => (v.kayak ? paddling : v.bike ? cycles : traffic)
  const range = (v) => (v.kayak ? 5.34 : boardingRange(v))
  // Keep the original parking and cycle numbers stable. A takeover changes
  // the car's state, never its position in the map's list or its marker ID.
  const vehicles = [
    ...traffic.cars.filter((v) => !v.body.autonomous),
    ...cycles.bikes,
    ...traffic.cars.filter((v) => v.body.autonomous),
  ]
  const boardable = [...vehicles, ...(paddling?.boats ?? [])]
  const brake = heldButton(stop, () => !!mount)
  const sprint = heldButton(run, () => !mount?.kayak)
  const gauge = cycleGauge(hud, run, status, { tr })
  language?.watch(updateLabels)
  function releaseButtons() {
    brake.clear()
    sprint.clear()
    if (mount && !mount.kayak) mount.sprint = false
  }
  function resetMotion() {
    releaseButtons()
    if (mount) resetVehicleMotion(mount)
    stop.classList.remove('applied')
  }
  let aerial = false
  function refresh(pos, mode, indoor) {
    // Vehicle physics pauses while the camera flies. Park once on entry,
    // keeping the rider, sprint energy and any kayak course in place.
    if (mode === 2 && !aerial && mount) resetMotion()
    aerial = mode === 2
    const driving = !!mount && !aerial
    if (status.hidden === driving) {
      status.hidden = !driving
      hud.classList.toggle('driving', driving)
    }
    const hideSocial = !!mount || mode === 2
    if (social.hidden !== hideSocial) social.hidden = hideSocial
    const cycling = driving && !mount.kayak
    gauge.show(cycling ? mount : null)
    const hideRun = !!mount && !cycling
    if (run.hidden !== hideRun) run.hidden = hideRun
    nearby = null
    if (mount) {
      const modeLabel = mount.kayak ? '' : !mount.bike ? gearFor(mount)
        : cycleGear(mount)
      if (gear.hidden === !!modeLabel) gear.hidden = !modeLabel
      if (gear.textContent !== modeLabel) gear.textContent = modeLabel
      const text = ((mount.kayak ? mount.speed : Math.abs(mount.speed)) * 3.6).toFixed(mount.kayak ? 1 : 0)
      if (speed.textContent !== text) speed.textContent = text
      stop.classList.toggle('applied', mount.kind === 'board' ? mount.cycle?.lift > 0 : mount.brake === true)
    } else if (!indoor && mode !== 2) {
      if (
        preferred &&
        Math.abs(preferred.position.y - pos.y) < 1.7 &&
        pos.distanceTo(preferred.position) <= range(preferred) &&
        clearPath(pos, preferred.position, walls, preferred.body)
      ) {
        nearby = preferred
        return
      }
      preferred = null
      // A stopped bus has a larger boarding radius than a parked bike.
      // A closer out-of-reach target must not hide an available action.
      let best = 12, reachable = false
      for (const v of boardable) {
        const d = pos.distanceTo(v.position)
        if (d >= 12 || Math.abs(v.position.y - pos.y) >= 1.7) continue
        const within = d <= range(v)
        if (within === reachable ? d >= best : !within) continue
        if (!clearPath(pos, v.position, walls, v.body)) continue
        nearby = v
        best = d
        reachable = within
      }
    }
  }
  function canEnter() {
    return nearby && nearby.position.distanceToSquared(current) <= range(nearby) ** 2
  }
  const current = new T.Vector3()
  return {
    vehicles,
    cycle: kind => cycles.bikes.find(v => rideId(v) === kind),
    releaseButtons,
    get running() {
      return !mount && sprint.pressed
    },
    resetMotion,
    get vehicle() {
      return mount
    },
    get nearby() {
      return nearby
    },
    get label() {
      if (mount) return mount.kayak ? tr('返岸下艇', 'Return to shore')
        : mount.kind === 'board' ? tr('下板', 'Step off') : tr('下车', 'Get off')
      if (!canEnter()) return ''
      if (nearby.kayak) return tr('上艇 · 0', 'Kayak · 0') + nearby.number
      if (nearby.bike) {
        if (nearby.kind === 'board') return nearby.body.fallen ? tr('扶起长板', 'Lift board') : tr('滑长板', 'Ride board')
        if (nearby.kind === 'scooter') return nearby.body.fallen ? tr('扶起小电驴', 'Lift scooter') : tr('骑小电驴', 'Ride scooter')
        return nearby.body.fallen ? tr('扶起骑行', 'Lift and ride') : tr('骑单车', 'Ride bike')
      }
      if (nearby.body.autonomous) return nearby.type === 'bus' ? tr('接管巴士', 'Take over bus') : tr('接管车辆', 'Take over car')
      if (nearby.drawExotic) return tr('驾驶 ', 'Drive ') + grandTourers[nearby.type].label
      return nearby.type === 'm4' ? tr('驾驶 M4', 'Drive M4')
        : nearby.type === 'bus' ? tr('驾驶巴士', 'Drive bus') : tr('驾驶汽车', 'Drive car')
    },
    refresh(pos, ...args) {
      current.copy(pos)
      refresh(pos, ...args)
    },
    getPoint(bike, car = null) {
      const v = car || (bike ? cycles.bikes[0] : traffic.cars[0])
      if (!v) return null
      const p = controls(v).exit(v)
      if (!p) return null
      preferred = v
      if (v.body.autonomous) traffic.requestStop(v)
      return {
        x: p.x,
        y: p.y,
        z: p.z,
        yaw: Math.atan2(v.position.x - p.x, p.z - v.position.z),
        name: tr(v.name, v.en ?? v.name) + (v.body.autonomous
          ? tr(' · 临停 10 秒，可接管', ' · Stopped for 10 seconds. Press ' + keyLabel('mount') + ' to board.')
          : ''),
      }
    },
    canTake: () => cycles.canTake(current),
    board(kind, yaw, people) {
      if (mount) return false
      let ride = nearby
      const takeover = !kind && ride?.body?.autonomous
      if (kind) {
        ride = cycles.take(kind, current, yaw, people)
        if (!ride) {
          notify(tr('请到可骑行的开阔处取车', 'Find a clear spot on a rideable path.'))
          return false
        }
      } else {
        if (!canEnter() || !clearPath(current, ride.position, walls, ride.body)) return false
        if (!controls(ride).enter(ride)) {
          if (ride.body?.fallen) notify(tr('请等载具停稳、周围腾出空间再扶起', 'Wait for the ride to stop and leave room to lift it.'))
          return false
        }
      }
      releaseButtons()
      preferred = null
      mount = ride
      nearby = null
      hud.classList.toggle('paddling', !!mount.kayak)
      updateLabels()
      const nearGate = gateHint?.(mount)
      if (!mount.kayak) notify((takeover ? tr('已接管 ', 'Driving ') : '') + tr(mount.name, mount.en ?? mount.name) +
        (mount.kind === 'board' ? tr(' · 空格或点「起跳」腾空', ' · Press Space or tap Jump to ollie')
          : nearGate ? tr(' · 先向左转，从石墙左侧入校', ' · Turn left to enter beside the stone wall')
          : tr(' · 前后移动，左右转向', ' · Up/down to move, left/right to steer')))
      return true
    },
    leave(force = false) {
      if (!mount) return null
      if (!force && mount.cycle?.lift > 0) {
        notify(tr('落地后再下板', 'Land before stepping off.'))
        return null
      }
      const p = controls(mount).exit(mount, force)
      if (!p) {
        notify(tr('旁边空间不足，请移到空旷处再下车', 'Move to an open space to get off.'))
        return null
      }
      releaseButtons()
      stop.classList.remove('applied')
      hud.classList.remove('paddling')
      mount = null
      return p
    },
    drive(dt, v, u, space, people, fast = false, wet = false) {
      if (!mount) return
      if (!mount.kayak) {
        mount.sprint = fast || sprint.pressed
        mount.wet = wet
      }
      controls(mount).drive(mount, dt, v, u, space || brake.pressed, people)
    },
  }
}
