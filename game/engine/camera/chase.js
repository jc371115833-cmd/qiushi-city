import * as T from 'three'
import { solidAt } from '../physics/levels.js'
import { grandTourers } from '../vehicles/drivetrain.js'
import { riderEyes } from './views.ts'
import { portraitFov } from './lens.ts'
import { ridingBank } from '../vehicles/cycleFit.ts'

// First-person, portrait, drone and chase views use the same colliders as walking.
// A campus may supply a sloped floor, an enclosed deck or a low ceiling.
export function createChaseCamera(camera, walls, surfaceHeight, landscape) {
  const driverEye = new T.Vector3()
  const vertical = new T.Vector3(0, 1, 0)
  const focus = new T.Vector3()
  let portraitHeight = 0
  // Shorten the camera boom before a wall, gatepost or slope hides the player.
  function boomLength(pos, room, distance, tight, sz, co, tilt) {
    const dx = -sz * Math.cos(tilt),
      dz = co * Math.cos(tilt),
      dy = -Math.sin(tilt)
    let max = Math.min(distance, distance + ((room?.e.hall ? 4.78 : 3.36) - distance) * tight)
    const visible = solidAt(walls, pos)
    for (const b of walls) {
      if (!visible(b)) continue
      const x = pos.x - b.x,
        z = pos.z - b.z
      if (
        b.driven ||
        (b.w < 0.48 && b.d < 0.48) ||
        b.h < 1 ||
        Math.abs(x) + Math.abs(z) > b.w + b.d + distance * 1.5
      )
        continue
      const c = Math.cos(b.rot || 0),
        s = Math.sin(b.rot || 0)
      const px = c * x - s * z,
        pz = s * x + c * z,
        vx = c * dx - s * dz,
        vz = s * dx + c * dz
      const slab = (p, v, w) =>
        Math.abs(v) < 1e-7
          ? Math.abs(p) < w
            ? [-Infinity, Infinity]
            : [Infinity, -Infinity]
          : [(-Math.sign(v) * w - p) / v, (Math.sign(v) * w - p) / v]
      const xx = slab(px, vx, b.w / 2 + 0.19),
        zz = slab(pz, vz, b.d / 2 + 0.19)
      const start = Math.max(0, xx[0], zz[0])
      if (start < Math.min(max, xx[1], zz[1]) && focus.y + dy * start < b.h + 0.26) max = start
    }
    return Math.max(0.1, max)
  }

  function aim({
    pos, yaw, pitch, bodyAngle, mode, room, deck, basement, tight, vehicle, cramped,
    distance, fly, drone, selfie, kick, leap, s, c,
  }) {
    portraitHeight = 0
    const slope = vehicle && mode !== 2 ? (landscape.grade?.(pos.x, pos.z) ?? 0) * -Math.cos(yaw) : 0
    if (mode === 2) {
      const altitude = Math.max(86, -drone * Math.sin(pitch))
      camera.near = altitude * 0.15
      camera.updateProjectionMatrix()
      camera.position.set(fly.x - s * drone * Math.cos(pitch), altitude, fly.z + c * drone * Math.cos(pitch))
    } else if (mode === 1) {
      if (vehicle?.kayak) {
        camera.position.set(
          pos.x + Math.sin(bodyAngle) * 0.11,
          pos.y + 0.94,
          pos.z - Math.cos(bodyAngle) * 0.11,
        )
      } else if (vehicle?.bike || grandTourers[vehicle?.type]) {
        const rear = Math.cos(yaw - bodyAngle) < -.44
        if (vehicle.bike) {
          const seat = riderEyes[vehicle.kind] ?? riderEyes.bike
          if (rear) driverEye.set(0, Math.max(1.47, seat.y), -.47 * seat.length)
          else {
            // The seated walker reaches forward over the bars. Keep the eye
            // ahead of the shoulder seam without losing sight of the grips.
            const reach = vehicle.kind === 'bike' ? .135 : vehicle.kind === 'scooter' ? .11 : 0
            driverEye.set(seat.x, seat.y, seat.z + reach)
          }
          driverEye.y += .072
          // Stay between the shoulders without rolling the horizon or bobbing.
          // Keep the eye inside the collision footprint even at full steering.
          const lean = ridingBank(vehicle)
          if (lean) {
            const limit = Math.max(0, (vehicle.body?.w ?? .74) / 2 - .08)
            driverEye.x -= T.MathUtils.clamp(driverEye.y * Math.sin(lean), -limit, limit)
          }
        } else if (rear) {
          driverEye.set(0, Math.max(1.47, vehicle.model.h), -.47 * vehicle.model.d)
        } else driverEye.fromArray(grandTourers[vehicle.type].eye)
        driverEye.applyAxisAngle(vertical, Math.PI - bodyAngle)
        camera.position.copy(pos).add(driverEye)
      } else
        camera.position.set(
          pos.x,
          pos.y +
            (vehicle ? Math.max(2.04, vehicle.body.h + 0.35) : 1.62 + (kick?.lift ?? leap.lift)),
          pos.z,
        )
    } else if (selfie) {
      // Orbit in front of the head without changing the player's movement heading.
      focus.copy(pos)
      focus.y += 1.6
      const angle = bodyAngle + Math.PI + selfie.orbit
      const tilt = selfie.tilt
      const len = Math.min(1.36, boomLength(pos, room, distance, tight, Math.sin(angle), Math.cos(angle), tilt))
      if (len < 0.49) {
        camera.position.set(pos.x, pos.y + 1.62, pos.z)
        return false
      } else {
        portraitHeight = selfie.height
        camera.position.set(
          -Math.sin(angle) * len * Math.cos(tilt),
          -len * Math.sin(tilt),
          Math.cos(angle) * len * Math.cos(tilt),
        )
      }
    } else {
      focus.copy(pos)
      const focusHeight = T.MathUtils.lerp(1.025, 2.12, T.MathUtils.smoothstep(distance, 2.9, 5.65))
      focus.y += vehicle
        ? vehicle.kayak
          ? 0.89
          : vehicle.bike
            ? 1.51
            : vehicle.type === 'bus'
              ? 1.95
              : grandTourers[vehicle.type]
                ? vehicle.model.h * 0.82
                : 1.36
        : room?.e.hall
          ? 2.04
          : T.MathUtils.lerp(focusHeight, 1.59, tight)
      let len = boomLength(pos, room, distance, tight, s, c, pitch + slope)
      if (deck) len = landscape.lookout.cameraLength(pos, s, c, pitch)
      if (pitch > 0.04) len = Math.min(len, (1.59 - 0.54 * tight) / Math.sin(pitch))
      if (cramped && !room?.e.hall && pitch < -0.02) len = Math.min(len, 1.02 / -Math.sin(pitch))
      if (vehicle && !vehicle.bike && !vehicle.kayak && len < (vehicle.type === 'bus' ? 4.5 : 3.85)) {
        len = 0.01
        focus.y = pos.y + Math.max(2.04, vehicle.body.h + 0.35)
      } else if (len < 1.75) {
        len = 0.01
        focus.y = pos.y + 1.62
      } else if (!room?.e.hall) {
        // Frame the full stride even when a doorway shortens the follow camera.
        const eyeLimit = len * Math.tan(T.MathUtils.degToRad(camera.fov / 2)) * 0.76
        focus.y = Math.min(focus.y, pos.y + Math.max(0.94, eyeLimit))
      }
      // Follow part of the rise so the jump remains visible against the ground.
      focus.y += leap.lift * (len < 0.94 ? 1 : cramped ? 0.24 : 0.46)
      camera.position.set(
        pos.x - s * len * Math.cos(pitch),
        focus.y - len * Math.sin(pitch + slope),
        pos.z + c * len * Math.cos(pitch),
      )
      camera.position.y = Math.max(
        surfaceHeight(camera.position.x, camera.position.z, pos.y) + 0.48,
        camera.position.y,
      )
    }
    if (mode === 0 && basement) landscape.limitCamera?.(camera)
    camera.rotation.set(pitch + slope, -yaw, 0, 'YXZ')
    if (mode === 2) camera.lookAt(fly)
    if (mode === 0 && (basement || camera.position.y > focus.y - Math.sin(pitch + slope) * distance + 0.01)) {
      camera.lookAt(focus)
    }
    return true
  }

  function portrait(head, fill, evening, guest) {
    // The rig is known after the walker's pose is sampled. The larger head
    // needs more room above the eyes; keep the player's own zoom untouched.
    if (portraitHeight) {
      camera.fov = portraitFov(camera.position.length(), camera.aspect, guest, portraitHeight)
      camera.updateProjectionMatrix()
    }
    if (guest) guest.faceCenter(focus)
    else {
      head.getWorldPosition(focus)
      focus.y += 0.046
    }
    camera.position.add(focus)
    camera.lookAt(focus)
    // Local soft fill keeps the eyes legible against backlit campus scenery.
    fill.position.copy(camera.position)
    fill.position.y += 0.28
    fill.intensity = (evening ? 0.89 : 1.42) * fill.position.distanceToSquared(focus)
    return focus
  }
  return { aim, portrait }
}
