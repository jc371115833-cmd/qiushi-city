import * as T from 'three'
import { createJump } from '../../../engine/physics/jump.js'
import { WALK, strideBlend, walkSpeed } from '../../../engine/physics/walking.ts'
import { dress } from '../../../engine/avatar/appearance.js'
import { byId, distance, places } from './places.js'
import { localPoint, streets } from './streets.js'
import { metres } from './model.js'
import { lamps } from './light.js'

export function visitor(scene, kit, ground, walker, profile, route, onVisit, notify) {
  const { social, cycles } = streets(scene, walker, kit, ground)
  const pos = walker.root.position, leap = createJump()
  let vx = 0, vz = 0, facing = 0, speed = 0, signature = '', refresh = 0
  const p = {
    x: 0, z: 0, yaw: 0, pitch: 0, view: 0, bike: null, goal: null, route: [], leap, social,
    avatar() {
      const { look, face, portrait } = profile
      const next = JSON.stringify([look, face, portrait])
      if (signature === next) return
      dress(walker.root, look, { face, portrait })
      signature = next
    },
    freeze() {
      speed = vx = vz = 0
      if (p.bike) p.bike.speed = 0
    },
    stop() {
      if (p.bike) cycles.exit(p.bike, true)
      p.bike = null
      p.goal = null
      p.route = []
      leap.reset()
      p.freeze()
    },
    guide(target) {
      p.goal = target
      p.route = target ? route(p, target, !!p.bike) : []
    },
    travel(target) {
      p.stop()
      if (!ground.can(target.x, target.z)) target = places[0]
      p.x = target.x
      p.z = target.z
      p.yaw = facing = target.yaw
      p.pitch = target.id === 'clock' ? 0.519 : target.id === 'gate' ? 0.086 : -0.055
      pos.set(p.x * metres, ground.height(p.x, p.z) * metres, p.z * metres)
      if (target.id) onVisit(target.id)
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
      const bike = cycles.nearest(pos)
      return bike && ground.clear(p, localPoint(bike.position)) ? bike : null
    },
    mount() {
      if (p.bike) {
        const foot = cycles.exit(p.bike)
        if (!foot) { notify('请在开阔处停稳再下车'); return }
        p.bike = null
        pos.copy(foot)
        Object.assign(p, localPoint(foot))
        p.freeze()
        p.guide(p.goal)
        return
      }
      const bike = p.nearBike()
      if (!bike || !cycles.enter(bike)) { notify('靠近单车，或在地图中选择「单车」'); return }
      const destination = p.goal?.bike === bike ? null : p.goal
      p.stop()
      p.bike = bike
      p.yaw = facing = bike.yaw
      p.pitch = -0.13
      pos.copy(bike.position)
      Object.assign(p, localPoint(pos))
      p.guide(destination)
      profile.ride('bike')
      notify('前后骑行 · 左右转向 · 空格刹车 · 桥面请步行')
    },
    lamp() {
      if (p.bike || leap.airborne) return -1
      return lamps.findIndex((lamp) => {
        const spot = byId(lamp.place)
        return distance(spot, p) < 2.4 && ground.clear(p, spot)
      })
    },
    tick(dt, axes) {
      const { forward, x, fast, brake } = axes
      if (p.bike) {
        p.bike.sprint = fast
        cycles.drive(p.bike, dt, forward, x, brake, social.people)
        pos.copy(p.bike.position)
        Object.assign(p, localPoint(pos))
        facing = p.bike.yaw
        const diff = facing - p.yaw
        if (Math.abs(p.bike.speed) > 0.3) p.yaw += Math.atan2(Math.sin(diff), Math.cos(diff)) * (1 - Math.exp(-dt * 4))
        speed = 0
      } else {
        const power = Math.hypot(forward, x)
        const angle = p.yaw + Math.atan2(x, forward)
        const dx = Math.sin(angle), dz = -Math.cos(angle)
        const grade = ground.height(p.x + dx * 0.5, p.z + dz * 0.5) - ground.height(p.x - dx * 0.5, p.z - dz * 0.5)
        const pace = walkSpeed(fast, grade) * Math.min(1, power)
        const blend = strideBlend(power, leap.airborne, dt)
        vx += (dx * pace - vx) * blend
        vz += (dz * pace - vz) * blend
        const beforeX = p.x, beforeZ = p.z
        ground.move(p, vx * dt / metres, vz * dt / metres)
        const floor = ground.height(p.x, p.z) * metres
        leap.step(dt, floor, false)
        pos.set(p.x * metres, floor, p.z * metres)
        speed = Math.hypot(p.x - beforeX, p.z - beforeZ) * metres / dt
        if (power > 0.02) {
          const diff = angle - facing
          facing += Math.atan2(Math.sin(diff), Math.cos(diff)) * (1 - Math.exp(-dt * WALK.turn))
        }
      }
      cycles.update(dt, pos, null, social.people)
      refresh -= dt
      if (refresh > 0) return
      refresh = 0.32
      if (p.goal && !leap.airborne && !p.route.some((step) => step.dismount) && distance(p, p.goal) < 1.7 && ground.clear(p, p.goal)) {
        notify('已到达 · ' + p.goal.short)
        p.goal = null
        p.route = []
      }
      if (p.goal && (!p.route.length || distance(p.route[0], p) > 1.7)) p.guide(p.goal)
      if (!leap.airborne) {
        for (const stop of places) if (distance(p, stop) < 1.9 && ground.clear(p, stop)) onVisit(stop.id)
      }
    },
    draw(dt, camera) {
      const horizontal = Math.cos(p.pitch)
      const dir = { x: Math.sin(p.yaw) * horizontal, y: Math.sin(p.pitch), z: -Math.cos(p.yaw) * horizontal }
      const eye = { x: p.x, z: p.z, y: (pos.y + 1.52 + leap.lift) / metres }
      let first = p.view === 1
      if (p.view === 2) {
        const r = 24
        camera.position.set(pos.x - dir.x * r, pos.y + 52, pos.z - dir.z * r)
        camera.lookAt(pos.x, pos.y, pos.z)
      } else {
        const goal = { x: p.x - dir.x * 3, z: p.z - dir.z * 3, y: eye.y + 0.75 - dir.y * 3 }
        const scale = first ? 0 : ground.tether(eye, goal)
        if (scale < 0.19) first = true
        const t = first ? 0 : scale
        camera.position.set((p.x + (goal.x - p.x) * t) * metres,
          (eye.y + (goal.y - eye.y) * t) * metres, (p.z + (goal.z - p.z) * t) * metres)
        camera.lookAt((eye.x + dir.x * 2.35) * metres, (eye.y + dir.y * 2.35) * metres, (eye.z + dir.z * 2.35) * metres)
      }
      walker.update(dt, speed, facing, first, null, p.bike, null, null, leap)
      camera.updateMatrixWorld()
      social.update(dt, camera)
    },
    jump() { if (!p.bike) leap.launch(pos.y, false) },
    greet() {
      if (!social.canTalk(pos)) return false
      social.react(social.volunteer, 'wave', pos)
      return true
    },
    canTalk() { return !p.bike && social.canTalk(pos) },
  }
  p.avatar()
  return p
}
