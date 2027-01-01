import * as T from 'three'
import { vehicleSignal } from '../../../platform/signals.ts'
import { RecoveryTrail } from '../../../engine/physics/recovery.ts'
import { createJump } from '../../../engine/physics/jump.js'
import { portraitSpan } from '../../../engine/camera/lens.ts'
import { WALK, incline, walkStep, clipStride } from '../../../engine/physics/walking.ts'
import { resetVehicleMotion } from '../../../engine/physics/driver.js'
import { dressPlayer } from '../../../engine/avatar/appearance.js'
import { bindPlayerOutfit } from '../../../ui/session/outfit'
import { createInteraction, striking } from '../../../gameplay/interaction.ts'
import { clearPath } from '../../../gameplay/roaming/encounters.js'
import { createPatrol } from '../../../gameplay/roaming/patrol.js'
import { pinLanding } from './ground.js'
import { byId, distance, places } from './places.js'
import { localPoint, streets } from './streets.js'
import { metres } from './model.js'
import { lamps } from './light.js'
import { navigation, waypoint } from './navigation.js'
import { aerialCamera, arrival, campusCamera } from './views.js'

function turnTo(yaw, target, dt, rate) {
  const angle = target - yaw
  return yaw + Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-rate * dt))
}

const lightSites = lamps.map(lamp => byId(lamp.place))
const lakeside = byId('lakeside')

export function visitor(scene, kit, ground, walker, profile, route, onVisit, notify, { alert = () => {}, release } = {}) {
  const { social, cycles, floor } = streets(scene, walker, kit, ground)
  const views = campusCamera(scene, kit, ground, floor, walker)
  const pos = walker.root.position, leap = createJump()
  const recovery = new RecoveryTrail()
  const navigator = navigation(route, (name) => notify('已到达 · ' + name))
  const visible = (a, b) => ground.clear(localPoint(a), localPoint(b))
  const near = (spot, radius) => distance(spot, p) < radius && ground.clear(p, spot)
  const lampIndex = () => lightSites.findIndex(spot => near(spot, 2.4))
  // Keep new incidents out of the three light puzzles and the lantern landing.
  // Arriving there during a pursuit must not dismiss an existing patrol.
  const freePlay = () => mode !== 2 && lampIndex() < 0 && !near(lakeside, 2.8)
  const patrol = createPatrol({
    scene, walker, pos, people: social.people, colliders: kit.colliders, surfaceHeight: floor, notify,
    permitted: (x, z) => ground.can(x / metres, z / metres),
    sightClear: visible,
    clear() { release?.(); p.freeze(); leap.reset() },
    alert(reading) {
      if (reading?.bearing !== undefined) reading.bearing -= mode === 2 ? p.fly.yaw : p.yaw
      alert(reading)
    },
  })
  const interaction = createInteraction({
    position: () => pos,
    people: () => social.people,
    // Bridge rails and gate piers use survey units. Parked bicycles use metres.
    clear: (a, b) => visible(a, b) && clearPath(a, b, kit.colliders),
    onStrike() { if (freePlay()) patrol.strike() },
    react(person, kind, origin, returningPaper) {
      if (!social.react(person, kind, origin)) return false
      if (returningPaper) return
      const reply = kind === 'wave' ? '一起去求真湖看灯吧！' : kind === 'kick' ? '哇！' : '哎呀！'
      notify(person.name + ' · ' + reply)
    },
    notify,
  })
  let vx = 0, vz = 0, facing = 0, speed = 0, refresh = 0
  let mode = 0, lookAround = 0
  const p = {
    x: 0, z: 0, yaw: 0, pitch: 0, bike: null, leap, social, navigator, patrol,
    portrait: null, overview: 0, distance: 6.15, fov: 52, fly: aerialCamera(),
    get view() { return mode },
    set view(next) {
      if (next === mode) return
      p.overview = 0
      p.portrait = null
      if (next === 2 || mode === 2) p.freeze()
      if (next === 2) p.fly.reset(pos)
      else {
        p.pitch = p.bike ? (next === 1 ? -0.23 : -0.145) : next === 1 ? 0 : -0.096
        if (p.bike) p.yaw = p.bike.yaw
      }
      mode = next
    },
    get bikes() { return cycles.bikes },
    rear: false,
    horn() {
      if (p.bike) vehicleSignal(p.bike.kind === 'bike', profile.state.volume * .61)
    },
    get facing() { return mode === 2 ? p.fly.yaw : facing },
    get speed() { return p.bike?.speed ?? speed },
    get goal() { return navigator.personal?.site ?? null },
    get gesture() { return interaction.action },
    get attacking() { return striking(p.gesture) },
    perform(kind) {
      if (patrol.stopped || p.bike || mode === 2 || leap.airborne) return false
      if (p.portrait && kind === 'wave') {
        const shot = p.portrait
        interaction.portraitWave(facing, () => p.portrait === shot)
        return true
      }
      if (!interaction.begin(kind, p.yaw)) return false
      p.portrait = null
      p.overview = 0
      if (p.attacking) vx = vz = speed = 0
      return true
    },
    selfie() {
      if (p.portrait) { p.portrait = null; return }
      if (p.bike || leap.airborne || p.attacking) return notify('下车站稳后再拍人像')
      interaction.cancel()
      p.overview = 0
      p.portrait = { orbit: 0.14, tilt: -0.045, height: portraitSpan, distance: 1.25 }
    },
    turn(dx, dy) {
      if (!dx && !dy) return
      if (p.portrait) {
        p.portrait.orbit += dx
        p.portrait.tilt = T.MathUtils.clamp(p.portrait.tilt - dy, -0.65, 0.36)
      } else if (mode === 2) p.fly.turn(dx, dy)
      else {
        lookAround = 1.2
        p.yaw += dx
        p.pitch = T.MathUtils.clamp(p.pitch - dy, -1.21, mode === 0 ? 0.52 : 1.31)
      }
    },
    zoom(delta) {
      const factor = Math.exp(T.MathUtils.clamp(delta * 0.00125, -0.45, 0.45))
      if (p.portrait) p.portrait.height = T.MathUtils.clamp(p.portrait.height * factor, 0.36, 1.28)
      else if (mode === 2) p.fly.zoom(factor)
      else if (mode === 0) {
        p.distance = T.MathUtils.clamp(p.distance * factor, 2.9, 12)
        if (delta < 0) p.overview *= factor
      }
    },
    avatar: bindPlayerOutfit(profile, (look, face, portrait) => dressPlayer(walker.root, look, face, portrait)),
    hide() {
      views.clear()
      walker.root.visible = false
    },
    freeze() {
      speed = vx = vz = lookAround = 0
      interaction.cancel()
      p.fly.stop()
      if (p.bike) resetVehicleMotion(p.bike)
    },
    recover() {
      if (patrol.active) return notify(patrol.blocked())
      release?.()
      // The trail is in metres. The bridge and its guardrails use survey units.
      const target = recovery.target(pos)
      if (!p.bike && !leap.airborne && target && ground.clear(p, localPoint(target))) {
        pos.copy(target)
        Object.assign(p, localPoint(target))
      }
      recovery.clear()
      leap.reset()
      p.freeze()
      if (p.bike) pos.copy(p.bike.position)
      p.view = 0
      p.overview = 0
      p.portrait = null
      p.yaw = p.bike?.yaw ?? facing
      p.pitch = p.bike ? -0.145 : -0.096
      notify('已就近复位')
    },
    stop() {
      recovery.clear()
      patrol.reset()
      if (p.bike) cycles.exit(p.bike, true)
      p.bike = null
      p.guide(null)
      p.portrait = null
      leap.reset()
      p.freeze()
    },
    guide(target) {
      navigator.set(target ? waypoint(target) : null)
    },
    travel(target, aspect = 1) {
      if (patrol.active) { notify(patrol.blocked()); return false }
      p.stop()
      target = pinLanding(target, ground) ?? places[0]
      p.x = target.x
      p.z = target.z
      const view = arrival(target, aspect)
      p.yaw = facing = view.yaw
      p.pitch = view.pitch
      p.distance = view.distance
      p.fov = view.fov ?? 52
      p.overviewSite = target.id
      p.overview = mode === 0 && (target === places[0] || target.id === 'hall') && aspect >= 1.3 &&
        !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 1 : 0
      pos.set(p.x * metres, ground.height(p.x, p.z) * metres, p.z * metres)
      p.fly.reset(pos)
      if (target.id) onVisit(target.id)
      return true
    },
    racks() {
      return cycles.bikes.flatMap((bike, index) => {
        if (p.bike === bike) return []
        const drop = cycles.exit(bike)
        if (!drop || !ground.can(drop.x / metres, drop.z / metres)) return []
        return [{
          id: 'bike-' + index, bike, index, name: bike.name, short: bike.name, note: '到车旁上车，桥面请下车步行。',
          ...localPoint(drop), yaw: Math.atan2(bike.position.x - drop.x, drop.z - bike.position.z),
        }]
      })
    },
    nearBike() {
      if (p.bike || leap.airborne) return null
      return cycles.nearest(pos, bike => ground.clear(p, localPoint(bike.position)))
    },
    canTake() {
      return !p.bike && !leap.airborne && mode !== 2 && cycles.canTake(pos)
    },
    mount(kind) {
      if (patrol.stopped) return
      if (leap.airborne || mode === 2) return notify('请先回到地面再取车')
      if (p.bike) {
        if (kind) return notify('请先下车')
        if (p.bike.cycle?.lift) return notify('请等长板落地再下板')
        const foot = cycles.exit(p.bike)
        if (!foot) { notify('请在开阔处停稳再下车'); return }
        p.bike = null
        pos.copy(foot)
        Object.assign(p, localPoint(foot))
        p.freeze()
        p.guide(p.goal)
        return
      }
      const nearby = kind ? null : p.nearBike()
      const bike = nearby ?? cycles.take(kind ?? 'board', pos, p.yaw, social.people)
      if (!bike) return notify('请到可骑行的开阔处取车，启尔桥只允许步行')
      if (nearby && !cycles.enter(bike)) return notify('请等载具停稳、周围腾出空间再扶起')
      const destination = p.goal?.bike === bike ? null : p.goal
      p.freeze()
      leap.reset()
      p.portrait = null
      recovery.clear()
      p.bike = bike
      p.yaw = facing = bike.yaw
      p.pitch = mode === 1 ? -0.23 : -0.145
      pos.copy(bike.position)
      Object.assign(p, localPoint(pos))
      p.guide(destination)
      profile.ride(bike.kind)
      notify(bike.kind === 'board' ? '前后滑行 · 左右转向 · 空格起跳 · 桥面请步行'
        : '前后骑行 · 左右转向 · 空格刹车 · 桥面请步行')
    },
    lamp() {
      return p.bike || leap.airborne || patrol.active ? -1 : lampIndex()
    },
    atLake() { return !p.bike && !leap.airborne && !patrol.active && near(lakeside, 2.8) },
    tick(dt, axes) {
      if (patrol.stopped) {
        patrol.tick(dt, p.bike, 0, false)
        cycles.update(dt, social.people)
        return
      }
      const { forward, x, fast, brake } = axes
      if (p.overview && (p.overview < 1 || p.bike || lookAround || leap.airborne || Math.hypot(x, forward) > 0.04)) {
        p.overview = Math.max(0, p.overview - dt / 1.4)
      }
      if (mode === 2) {
        p.fly.step(dt, x, forward, fast)
        leap.step(dt, pos.y, false)
      } else if (p.bike) {
        p.bike.sprint = fast
        p.bike.wet = profile.state?.weather === 'rain'
        cycles.drive(p.bike, dt, forward, x, brake, social.people)
        pos.copy(p.bike.position)
        Object.assign(p, localPoint(pos))
        facing = p.bike.yaw
        lookAround = Math.max(0, lookAround - dt)
        if (!lookAround && !axes.dragging) p.yaw = turnTo(p.yaw, facing, dt, 8)
        speed = 0
      } else {
        interaction.tick(dt)
        const kick = p.gesture?.kind === 'kick' ? p.gesture : null
        if (Math.hypot(forward, x) > 0.04) p.portrait = null
        const stride = walkStep(vx, vz, p.attacking ? 0 : x, p.attacking ? 0 : forward, p.yaw, fast, leap.airborne, dt,
          dir => incline(pos, dir, floor), 1, axes.dash)
        const stepX = kick ? Math.sin(kick.angle) * kick.advance : stride.vx * dt
        const stepZ = kick ? -Math.cos(kick.angle) * kick.advance : stride.vz * dt
        ground.move(p, stepX / metres, stepZ / metres)
        const dx = p.x * metres - pos.x, dz = p.z * metres - pos.z
        const clipped = clipStride(stride.vx, stride.vz, dx, dz, dt)
        vx = clipped.vx
        vz = clipped.vz
        speed = Math.hypot(vx, vz)
        if (p.gesture && speed < 0.32) facing = turnTo(facing, p.gesture.angle, dt, 26)
        else if (stride.speed) {
          const dir = speed > 0.1 ? Math.atan2(dx, -dz) : Math.atan2(stride.vx, -stride.vz)
          facing = turnTo(facing, dir, dt, WALK.turn)
        }
        if (mode === 1 && p.gesture) p.yaw = turnTo(p.yaw, p.gesture.angle, dt, 12)
        pos.set(p.x * metres, ground.height(p.x, p.z) * metres, p.z * metres)
        leap.step(dt, pos.y, false)
        if (!leap.airborne) recovery.record(pos)
        interaction.resolve()
      }
      patrol.tick(dt, p.bike, speed, freePlay())
      cycles.update(dt, social.people)
      refresh -= dt
      if (refresh > 0) return
      refresh = 0.32
      if (!leap.airborne) {
        for (const stop of places) if (distance(p, stop) < 1.9 && ground.clear(p, stop)) onVisit(stop.id)
      }
    },
    pilot(dt, yaw) {
      recovery.clear()
      p.x = pos.x / metres
      p.z = pos.z / metres
      facing = yaw
      cycles.update(dt, social.people)
    },
    draw(dt, camera, evening) {
      if (!views.draw(camera, p, facing, speed, dt, evening)) {
        p.portrait = null
        notify('面前空间不足，请走到开阔处再拍人像')
        views.draw(camera, p, facing, speed, 0, evening)
      }
      camera.updateMatrixWorld()
      social.update(dt, camera)
    },
    jump() {
      if (patrol.stopped || p.bike || mode === 2 || p.attacking || !leap.launch(pos.y, false)) return
      p.portrait = null
      interaction.cancel()
    },
    greet() {
      return p.canTalk() && social.react(social.volunteer, 'wave', pos)
    },
    canTalk() {
      return !patrol.stopped && !p.bike && !p.attacking && !leap.airborne && social.canTalk(pos) &&
        ground.clear(p, localPoint(social.volunteer.position))
    },
  }
  p.avatar()
  return p
}
