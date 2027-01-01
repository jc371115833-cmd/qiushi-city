import * as T from 'three'
import { makePersonal } from '../../engine/vehicles/personal.ts'
import { ridingBank, wheelRadius } from '../../engine/vehicles/cycleFit.ts'
import { personalKind, personalName } from '../../engine/physics/wheels.ts'
import { clearPath } from './encounters.js'
import { driving } from './traffic.js'
import { createBikeImpacts } from '../../engine/vehicles/bikeImpact.js'

const PI = Math.PI

// Only falling bikes pivot about the frame centre. A ridden bike leans
// around the tyre contact line, without translating the collision body.
function pose(group, bike) {
  group.rotation.set(0, bike.body.rot, bike.roll || ridingBank(bike), 'YXZ')
  group.position.copy(bike.position)
  group.position.y += bike.lift
  const shift = 0.58 * Math.sin(bike.roll)
  group.position.x += shift * Math.cos(bike.body.rot)
  group.position.z -= shift * Math.sin(bike.body.rot)
}

function cycleModel(scene, kind, paint) {
  const { root, update } = makePersonal(kind, kind === 'bike' ? paint : undefined)
  root.name = kind === 'bike' ? '校园自行车' : personalName(kind)
  scene.add(root)
  return bike => {
    pose(root, bike)
    update(bike.spin, bike.steer, bike.phase)
  }
}

// Some areas batch parked bicycles into instance meshes. Keep a collision
// footprint for each bicycle without adding rideable markers or draw calls.
function attachParked(kit, impacts) {
  const slot = new T.Object3D()
  for (const mesh of kit.parkedBikeMeshes) {
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, slot.matrix)
      const position = new T.Vector3().setFromMatrixPosition(slot.matrix)
      const { x, y, z } = position
      const rot = Math.atan2(slot.matrix.elements[8], slot.matrix.elements[10])
      const body = { x, y, z, rot, w: 0.52, d: 1.72, h: 1.05, bike: true, vehicle: true }
      kit.colliders.push(body)
      impacts.attach({
        body,
        position,
        sync(bike) {
          pose(slot, bike)
          slot.updateMatrix()
          mesh.setMatrixAt(i, slot.matrix)
          mesh.instanceMatrix.needsUpdate = true
          mesh.boundingSphere = null
        },
      })
    }
  }
}

export function createBikes(scene, kit, data, height, bays, driver = driving) {
  const bikes = []
  const controls = driver(kit, data, height, bikes)
  const impacts = createBikeImpacts(controls, height)
  if (kit.parkedBikeMeshes?.length) attachParked(kit, impacts)
  function add(name, x, z, rot, paint, en) {
    // Use the next accessible bay. A blocked parking space must not remove
    // a type from the fleet or change the first bicycle's travel link.
    const kind = personalKind(bikes.length)
    if (kind !== 'bike') {
      name = name.replace(/(?:青蓝|明黄)?(?:单车|自行车)$/, '') + personalName(kind)
      en = (en?.replace(/(?:Teal |Yellow )?bike$/i, '') ?? '') + (kind === 'board' ? 'Longboard' : 'Scooter')
    }
    const y = height(x, z)
    const body = { x, y, z, rot, w: 0.74, d: 1.86, h: 1.124, bike: true, vehicle: true, moving: false }
    if (controls.blocked(body, null, [])) return
    kit.colliders.push(body)
    const bike = {
      name, en, kind,
      bike: true,
      position: new T.Vector3(x, y, z),
      body,
      model: { axle: 0.55, wheel: wheelRadius[kind] },
      speed: 0,
      phase: 0,
      spin: 0,
      steer: 0,
      yaw: Math.atan2(Math.sin(rot), -Math.cos(rot)),
      sync: cycleModel(scene, kind, paint),
    }
    impacts.attach(bike)
    bikes.push(bike)
    const p = controls.exit(bike)
    if (p) bike.spawn = { x: p.x, z: p.z }
    bike.sync(bike)
  }
  for (const bay of bays) add(...bay)
  function update(dt, people = []) {
    controls.people(people)
    impacts.update(dt)
    if (controls.active) controls.active.sync(controls.active)
  }
  function drive(bike, ...args) {
    controls.drive(bike, ...args)
    bike.sync(bike)
  }
  function exit(bike, force = false) {
    const p = controls.exit(bike, force)
    if (p) bike.sync(bike)
    return p
  }
  // Reuse an existing ride and its collider. Keep the first rental bay available
  // for scripted starts, and never move a bike that is sliding after an impact.
  function canTake(pos) {
    return !controls.active && controls.drivable(pos.x, pos.z) &&
      Math.abs(height(pos.x, pos.z, pos.y) - pos.y) < 0.5
  }
  function take(kind, pos, yaw, people) {
    if (!canTake(pos)) return null
    const bike = [...bikes].reverse().find(v => v.kind === kind && !v.body.fallen)
    if (!bike) return null
    const rot = Math.PI - yaw
    const probe = { ...bike.body, x: pos.x, y: height(pos.x, pos.z, pos.y), z: pos.z, rot }
    if (controls.blocked(probe, bike.body, people)) {
      // A dismount leaves the previous bike beside the rider. Search only
      // within one step of that bike, never through a wall or across a level.
      if (!bikes.some(v => v !== bike && v.position.distanceTo(pos) < 2)) return null
      let found = false
      for (const side of [1, -1, 0, 2, .5, -.5, 1.5, -1.5]) {
        const angle = yaw + side * Math.PI / 2
        probe.x = pos.x + Math.sin(angle) * 1.26
        probe.z = pos.z - Math.cos(angle) * 1.26
        probe.y = height(probe.x, probe.z, pos.y)
        if (Math.abs(probe.y - pos.y) >= .45 || !controls.drivable(probe.x, probe.z) ||
            controls.blocked(probe, bike.body, people) || !clearPath(pos, probe, kit.colliders, bike.body)) continue
        found = true
        break
      }
      if (!found) return null
    }
    if (!impacts.enter(bike)) return null
    const { x, y, z } = probe
    Object.assign(bike.body, { x, y, z, rot })
    bike.position.set(x, y, z)
    bike.yaw = yaw
    bike.sync(bike)
    return bike
  }
  return { bikes, update, drive, exit, nearest: controls.nearest, enter: impacts.enter, canTake, take }
}
