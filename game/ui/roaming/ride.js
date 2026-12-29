import * as T from 'three'
import { keyLabel } from '../../engine/controls.ts'
import { clearPath } from '../../gameplay/roaming/encounters.js'
import { boardingRange } from '../../engine/physics/driver.js'
import { gearFor, grandTourers } from '../../engine/vehicles/drivetrain.js'
import { $, notify } from './widgets.js'

export function transport(traffic, cycles, walls, paddling, gateHint, language) {
  const tr = language?.tr ?? ((zh) => zh)
  let mount = null,
    nearby = null,
    brake = false,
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
    if (!mount) return
    vehicleName.textContent = tr(mount.name, mount.en ?? mount.name)
    stop.querySelector('span').textContent = mount.kayak ? tr('停艇', 'Stop') : tr('刹车', 'Brake')
  }
  language?.watch(updateLabels)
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
  stop.onpointerdown = (e) => {
    stop.setPointerCapture(e.pointerId)
    brake = true
  }
  function releaseBrake() {
    brake = false
  }
  stop.onlostpointercapture = releaseBrake
  function refresh(pos, mode, indoor) {
    const driving = !!mount && mode !== 2
    if (status.hidden === driving) {
      status.hidden = !driving
      hud.classList.toggle('driving', driving)
    }
    const hideSocial = !!mount || mode === 2
    if (social.hidden !== hideSocial) social.hidden = hideSocial
    if (run.hidden !== !!mount) run.hidden = !!mount
    nearby = null
    if (mount) {
      const hideGear = !!(mount.bike || mount.kayak)
      if (gear.hidden !== hideGear) gear.hidden = hideGear
      const text = ((gear.hidden ? mount.speed : Math.abs(mount.speed)) * 3.6).toFixed(mount.kayak ? 1 : 0)
      if (!gear.hidden && gear.textContent !== gearFor(mount)) gear.textContent = gearFor(mount)
      if (speed.textContent !== text) speed.textContent = text
      stop.classList.toggle('applied', mount.brake === true)
    } else if (!indoor && mode !== 2) {
      if (
        preferred &&
        pos.distanceTo(preferred.position) <= boardingRange(preferred) &&
        clearPath(pos, preferred.position, walls, preferred.body)
      ) {
        nearby = preferred
        return
      }
      preferred = null
      for (const v of boardable) {
        const d = pos.distanceTo(v.position)
        if (
          d < 12 &&
          Math.abs(v.position.y - pos.y) < 1.7 &&
          (!nearby || d < pos.distanceTo(nearby.position)) &&
          clearPath(pos, v.position, walls, v.body)
        )
          nearby = v
      }
    }
  }
  function canEnter() {
    return nearby && nearby.position.distanceToSquared(current) <= range(nearby) ** 2
  }
  const current = new T.Vector3()
  return {
    vehicles,
    releaseBrake,
    get vehicle() {
      return mount
    },
    get nearby() {
      return nearby
    },
    get label() {
      if (mount) return mount.kayak ? tr('返岸下艇', 'Return to shore') : tr('下车', 'Get off')
      if (!canEnter()) return ''
      if (nearby.kayak) return tr('上艇 · 0', 'Kayak · 0') + nearby.number
      if (nearby.bike) return nearby.body.fallen ? tr('扶起骑行', 'Lift and ride') : tr('骑单车', 'Ride bike')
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
    board() {
      if (!canEnter() || !clearPath(current, nearby.position, walls, nearby.body)) return false
      const takeover = nearby.body?.autonomous
      if (!controls(nearby).enter(nearby)) {
        if (nearby.body?.fallen) notify(tr('请等单车停稳、周围腾出空间再扶起', 'Wait for the bike to stop and leave room to lift it.'))
        return false
      }
      preferred = null
      mount = nearby
      nearby = null
      updateLabels()
      const nearGate = gateHint?.(mount)
      if (!mount.kayak) notify((takeover ? tr('已接管 ', 'Driving ') : '') + tr(mount.name, mount.en ?? mount.name) +
        (nearGate ? tr(' · 先向左转，从石墙左侧入校', ' · Turn left to enter beside the stone wall')
          : tr(' · 前后移动，左右转向', ' · Up/down to move, left/right to steer')))
      return true
    },
    leave(force = false) {
      if (!mount) return null
      const p = controls(mount).exit(mount, force)
      if (!p) {
        notify(tr('旁边空间不足，请移到空旷处再下车', 'Move to an open space to get off.'))
        return null
      }
      releaseBrake()
      mount = null
      return p
    },
    drive(dt, v, u, space, people) {
      controls(mount).drive(mount, dt, v, u, space || brake, people)
    },
  }
}
