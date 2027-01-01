import * as T from 'three'
import { aerialView, anchorView, stopView } from '../../../engine/scene/arrival.ts'
import { createChaseCamera } from '../../../engine/camera/chase.js'
import { guestRigOf } from '../../../engine/avatar/guests'
import { driverFov, rideYaw } from '../../../engine/camera/views.ts'
import { limits } from './ground.js'
import { metres } from './model.js'
import { places } from './places.js'
import { southGate } from './southGate.js'
import { photoStops } from './navigation.js'

const { clamp, damp } = T.MathUtils
const stops = photoStops.map((point, i) => [...point, undefined,
  places[i].id === 'clock' ? 0.519 : places[i].id === 'gate' ? 0.086 : places[i].id === 'bay' ? -0.172 : -0.055])
const gateDistance = stopView(stops, 0, 1).distance
const forecourt = places[0].z - southGate.inscriptionZ
const bounds = aerialView({
  x: (limits.left + limits.right) * metres / 2, z: (limits.north + limits.south) * metres / 2,
  size: (limits.right - limits.left) * metres,
  left: limits.left * metres, right: limits.right * metres,
  top: limits.north * metres, bottom: limits.south * metres,
})

export function arrival(site, aspect) {
  return places[site.index] === site ? stopView(stops, site.index, aspect) : anchorView(site)
}

// Start directly above the current stop. Exploring the lake from the air
// must not move the walker, turn a parked bicycle or change a route.
export function aerialCamera() {
  const target = new T.Vector3()
  let vx = 0, vz = 0
  return {
    target, yaw: bounds.yaw, pitch: bounds.pitch, distance: 106,
    reset(pos) {
      target.copy(pos)
      this.yaw = bounds.yaw
      this.pitch = bounds.pitch
      this.stop()
    },
    stop() { vx = vz = 0 },
    zoom(factor) { this.distance = clamp(this.distance * factor, 86, bounds.max) },
    turn(dx, dy) {
      this.yaw += dx
      this.pitch = clamp(this.pitch - dy, -1.54, -0.31)
    },
    step(dt, x, forward, fast) {
      const speed = (fast ? 175 : 78) / Math.max(1, Math.hypot(x, forward))
      const s = Math.sin(this.yaw), c = Math.cos(this.yaw)
      vx = damp(vx, (x * c + forward * s) * speed, 25, dt)
      vz = damp(vz, (x * s - forward * c) * speed, 25, dt)
      target.x = clamp(target.x + vx * dt, bounds.left, bounds.right)
      target.z = clamp(target.z + vz * dt, bounds.top, bounds.bottom)
    },
  }
}

const local = (v) => ({ x: v.x / metres, y: v.y / metres, z: v.z / metres })

export function campusCamera(scene, kit, ground, floor, walker) {
  const fill = new T.PointLight(0xfff4e9, 0, 2.8)
  const pos = walker.root.position, head = walker.root.getObjectByName('head')
  const eye = new T.Vector3()
  let current, chase, near
  scene.add(fill)
  function clear() { fill.intensity = 0 }

  function draw(camera, p, facing, speed, dt, evening) {
    if (current !== camera) {
      current = camera
      near = camera.near
      chase = createChaseCamera(camera, kit.colliders, floor, {})
    }
    clear()
    const { leap, bike, portrait, fly, gesture } = p
    const kick = gesture?.kind === 'kick' ? gesture : null
    const mode = portrait ? 0 : p.view
    const yaw = mode === 2 ? fly.yaw : rideYaw(p.yaw, !!bike && p.rear)
    // Frame the full landmark on arrival and blend only the render camera
    // so a wheel zoom or manual turn remains the player's.
    let pitch = mode === 2 ? fly.pitch : p.pitch
    let distance = p.distance, angle = p.fov
    const wide = !mode && !portrait ? T.MathUtils.smootherstep(p.overview, 0, 1) : 0
    if (wide && p.overviewSite === 'hall') {
      pitch += 0.16 * wide
      distance = Math.min(12, distance + 5 * wide)
      angle = T.MathUtils.lerp(p.fov, 76, wide)
    } else if (wide) {
      // Step back further on 4:3 tablets. Allow space for the floating
      // radar and touch buttons outside the lamps on wider phones.
      const boom = T.MathUtils.lerp(12, 10.15, T.MathUtils.smoothstep(camera.aspect, 1.33, 1.6))
      const halfWidth = kit.mobile ? 21.6 : 17.8
      const fov = T.MathUtils.radToDeg(2 * Math.atan(halfWidth / ((forecourt + boom / metres) * camera.aspect)))
      distance = Math.min(12, distance + (boom - gateDistance) * wide)
      angle = T.MathUtils.lerp(p.fov, clamp(fov, 52, 90), wide)
    }
    const fov = mode === 2 ? 56 : mode === 1 && bike ? driverFov(bike.kind, camera.aspect, bike.speed, bike.cycle?.boosting) : (mode === 1 ? 69 : angle) +
      10 * T.MathUtils.smoothstep(Math.abs(bike?.speed ?? 0), 9, 45)
    if ((mode !== 2 && camera.near !== near) || (!portrait && Math.abs(camera.fov - fov) > 0.015)) {
      if (mode !== 2) camera.near = near
      if (!portrait) camera.fov = fov
      camera.updateProjectionMatrix()
    }
    if (!chase.aim({
      pos, yaw, pitch, mode, bodyAngle: facing, vehicle: bike, leap, tight: 0,
      distance: portrait?.distance ?? distance, fly: fly.target, drone: fly.distance,
      selfie: portrait, kick, s: Math.sin(yaw), c: Math.cos(yaw),
    })) return false

    // The shared boom tests vehicle bodies. The survey grid additionally
    // knows the bridge rail heights, canals, trees and courtyard archways.
    let first = mode === 1
    eye.copy(pos)
    eye.y += 1.62 + (kick?.lift ?? leap.lift)
    if (mode === 0 && !portrait) {
      const scale = ground.tether(local(eye), local(camera.position))
      if (scale < 1) camera.position.lerp(eye, 1 - scale)
      if (Math.hypot(camera.position.x - pos.x, camera.position.z - pos.z) < 0.94) {
        first = true
        camera.position.copy(eye)
      }
    }
    walker.update(dt, speed, facing, first, gesture,
      bike && (!first || Math.cos(facing - yaw) > 0.78) ? bike : null, null, null, leap)
    if (portrait) {
      eye.copy(chase.portrait(head, fill, evening, guestRigOf(walker.root)))
      const scale = ground.tether(local(eye), local(camera.position))
      if (scale * eye.distanceTo(camera.position) < 0.49) return false
      if (scale < 1) {
        camera.position.lerp(eye, 1 - scale)
        fill.position.copy(camera.position)
        fill.position.y += 0.28
        fill.intensity *= scale * scale
      }
    }
    return true
  }
  return { clear, draw }
}
