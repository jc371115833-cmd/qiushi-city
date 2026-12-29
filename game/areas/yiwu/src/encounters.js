import { language, tr, objectName } from './language.js'
import { Vector3 } from 'three'
import { contactAt, durations, kickContact, kickLift, kickTravel } from '../../../engine/avatar/gestures.js'
import { clearPath, targetFor } from '../../../gameplay/roaming/encounters.js'

export function encounters(peds, pos, walls, notify) {
  let action = null,
    phrase = '',
    impact = false,
    clock = 0,
    subject = null
  const banner = document.getElementById('callout'),
    carPin = document.getElementById('vehiclePin'),
    hostPin = document.getElementById('hostPin')
  const projection = new Vector3()
  function pin(el, p, offset, camera) {
    projection.copy(p).addScaledVector(up, offset).project(camera)
    el.hidden = Math.abs(projection.x) > 0.94 || Math.abs(projection.y) > 0.93 || Math.abs(projection.z) > 1
    if (el.hidden) return
    const x = 50 * (1 + projection.x), y = 50 * (1 - projection.y)
    if (el === hostPin) {
      el.style.setProperty('--pin-x',x + 'cqw')
      el.style.top = 'max(38px, ' + y + '%)'
    } else {
      el.style.left = x + '%'
      el.style.top = y + '%'
    }
  }
  const up = new Vector3(0, 1, 0)
  function begin(kind, yaw) {
    const kick = kind === 'kick'
    if (action && !((kind === 'punch' || kick) && action.kind === 'wave')) return
    const target = targetFor(pos, yaw, peds.people, walls)
    action = {
      kind,
      time: 0,
      target,
      angle: target ? Math.atan2(target.position.x - pos.x, pos.z - target.position.z) : yaw,
      contact: kick ? kickContact : kind === 'wave' ? 0.25 : contactAt,
    }
    if (kick) {
      const distance = target ? pos.distanceTo(target.position) : Infinity
      // Leave room for the extended leg. Close targets need very little travel.
      action.distance = Math.min(1.7, Math.max(0, distance - 0.97) / kickTravel(kickContact))
      action.lift = action.advance = 0
    }
  }
  function cancel() {
    action = subject = null
    clock = 0
    banner.hidden = carPin.hidden = true
  }
  function tick(dt) {
    clock = Math.max(0, clock - dt)
    if (!action) return
    const a = action
    const prev = a.time
    a.time += dt
    if (a.time >= durations[a.kind]) {
      action = null
      return
    }
    if (a.kind === 'kick') {
      a.advance = a.distance * (kickTravel(a.time) - kickTravel(prev))
      a.lift = kickLift(a.time)
      if (a.target && a.time < 0.19)
        a.angle = Math.atan2(a.target.position.x - pos.x, pos.z - a.target.position.z)
    }
  }
  // Called once the player displacement has been resolved against the world.
  // A blocked leap must never cause a hit at the intended landing position.
  function resolve() {
    const a = action
    if (!a || a.done || a.time < a.contact) return
    const p = a.target
    a.done = true
    const greeting = a.kind === 'wave'
    const kick = a.kind === 'kick'
    if (kick && p) {
      const dx = p.position.x - pos.x,
        dz = p.position.z - pos.z,
        forward = dx * Math.sin(a.angle) - dz * Math.cos(a.angle),
        lateral = dx * Math.cos(a.angle) + dz * Math.sin(a.angle)
      if (forward < 0.34 || Math.abs(lateral) > 0.63) return notify(tr('飞踢 · 目标已移开', 'Kick · Missed'))
    }
    if (
      p &&
      !p.airborne &&
      p.action?.kind !== 'fall' &&
      Math.abs(p.position.y - pos.y) <= 0.82 &&
      pos.distanceTo(p.position) < (greeting ? 6.24 : kick ? 1.28 : 1.13) &&
      clearPath(pos, p.position, walls)
    ) {
      if (peds.react(p, greeting ? 'wave' : kick ? 'kick' : 'hit', pos) === false) return
      impact = !greeting
      phrase = greeting
        ? p.profile?.greeting ?? tr(p.greeting,p.greetingEn)
        : kick
          ? tr('哇！', 'Whoa!')
          : tr('哎呀！', 'Ouch!')
      clock = greeting ? 1.95 : kick ? 1.05 : 0.78
      subject = p
    } else if (!greeting) notify(p ? tr('距离太远，再走近些', 'Move closer.') : kick ? tr('飞踢 · 前方无人', 'Kick · No one ahead') : tr('挥拳 · 前方无人', 'Punch · No one ahead'))
    else notify(tr('挥手 · 面向附近的同学可收到回应', 'Face a nearby student and wave to say hi.'))
  }
  function draw(camera, yaw, enabled, vehicle, friend) {
    banner.hidden = carPin.hidden = true
    if (hostPin) hostPin.hidden = true
    if (!enabled) return
    const host = friend ?? peds.guide(pos, 12)
    if (hostPin) hostPin.classList.toggle('companion',!!friend)
    if (host && hostPin && !(clock > 0 && subject === host)) {
      const en = language.english
      const name = friend ? friend.name + ' · ' + friend.companion.caption : host.profile ? host.name + ' · ' + (en ? host.profile.cityEn : host.profile.city)
        : en ? 'Xiaoyi · Welcome team' : '迎新志愿者 · 小义'
      if (hostPin.lastChild.textContent !== name) {
        hostPin.lastChild.textContent = name
        hostPin.setAttribute('aria-label',friend ? name : tr('与' + name + '交流','Talk to ' + name))
      }
      pin(hostPin, host.position, friend ? 2.55 : camera.aspect < 0.85 ? 1.89 : 2.01, camera)
    }
    const p = clock > 0 ? subject : targetFor(pos, yaw, peds.people, walls)
    if (!friend && p && (clock > 0 || (!p.volunteer && !p.profile)) && clearPath(pos, p.position, walls)) {
      const content = clock > 0 ? phrase : p.name + '  ·  ' + pos.distanceTo(p.position).toFixed(1) + ' m'
      if (banner.textContent !== content) banner.textContent = content
      banner.classList.toggle('reply', clock > 0)
      banner.classList.toggle('impact', clock > 0 && impact)
      const fall = p.action?.kind === 'fall' ? p.action : null
      pin(banner, p.position, fall ? 2.03 - 1.35 * Math.min(fall.elapsed / fall.flight, 1) : 2.03, camera)
    }
    if (vehicle) {
      carPin.textContent = vehicle.bike
          ? tr('单车', 'Bike')
          : vehicle.type === 'm4'
            ? tr('迎新蓝 M4', 'Blue M4')
            : vehicle.body.autonomous
              ? tr('可接管', 'Take over')
              : vehicle.drawExotic ? objectName(vehicle) : tr('可驾驶', 'Drive')
      pin(
        carPin,
        vehicle.position,
        vehicle.bike ? 1.42 : Math.max(2.04, vehicle.body.h + 0.38),
        camera,
      )
    }
  }
  return {
    get action() {
      return action
    },
    tick,
    resolve,
    begin,
    cancel,
    waveTo(point) {
      cancel()
      action = { kind:'wave', time:0, done:true, angle:Math.atan2(point.x-pos.x,pos.z-point.z) }
    },
    draw,
  }
}
