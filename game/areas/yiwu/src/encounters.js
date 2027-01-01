import { language, tr, objectName } from './language.js'
import { Vector3 } from 'three'
import { createInteraction } from '../../../gameplay/interaction.ts'
import { clearPath, targetFor } from '../../../gameplay/roaming/encounters.js'

export function encounters(peds, pos, walls, notify, strike = () => {}) {
  let phrase = '',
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
  const interaction = createInteraction({
    position: () => pos,
    people: () => peds.people,
    clear: (from, to) => clearPath(from, to, walls),
    notify,
    translate: tr,
    onStrike: strike,
    react(p, reaction, origin, returningPaper) {
      const greeting = reaction === 'wave', kick = reaction === 'kick'
      if (peds.react(p, reaction, origin) === false) return false
      if (returningPaper) return
      impact = !greeting
      phrase = greeting
        ? p.profile?.greeting ?? tr(p.greeting,p.greetingEn)
        : kick
          ? tr('哇！', 'Whoa!')
          : tr('哎呀！', 'Ouch!')
      clock = greeting ? 1.95 : kick ? 1.05 : 0.78
      subject = p
    },
  })
  function cancel() {
    interaction.cancel()
    subject = null
    clock = 0
    banner.hidden = carPin.hidden = true
    if (hostPin) hostPin.hidden = true
  }
  function tick(dt) {
    clock = Math.max(0, clock - dt)
    interaction.tick(dt)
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
          ? vehicle.kind === 'board' ? tr('长板', 'Longboard')
            : vehicle.kind === 'scooter' ? tr('小电驴', 'Scooter') : tr('单车', 'Bike')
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
      return interaction.action
    },
    tick,
    resolve: interaction.resolve,
    begin: interaction.begin,
    portraitWave: interaction.portraitWave,
    cancel,
    waveTo(point) {
      cancel()
      interaction.waveTo(point)
    },
    draw,
  }
}
