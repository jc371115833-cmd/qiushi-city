import * as T from 'three'
import { bakeParking, Rig, lampMaterials, shadeFittings, TAU, type V } from './vehiclesGeometry'
import { bicycle, scooter, longboard } from './vehiclesCycles'
import { cart } from './vehiclesUtility'
import { coupe, van } from './vehiclesCars'
import { distant } from './vehiclesDistance'

export type RideKind = 'bike' | 'scooter' | 'shuttle' | 'coupe' | 'patrol' | 'van' | 'board'
export interface VehicleSpec {
  /** Nominal body dimensions, excluding mirrors. */
  width: number
  length: number
  height: number
  /** Surface of the driver's saddle or the standing area of the longboard. */
  seat: V
}

export const vehicleSpecs: Record<RideKind, VehicleSpec> = {
  bike:    { width: .65, length: 1.73, height: 1.10, seat: [0, .90, -.21] },
  scooter: { width: .72, length: 1.69, height: 1.23, seat: [0, .77, -.15] },
  shuttle: { width: 1.52, length: 5.09, height: 2.09, seat: [.37, .87, 1.34] },
  coupe:   { width: 1.84, length: 4.34, height: 1.44, seat: [.39, .42, -.17] },
  patrol:  { width: 1.52, length: 3.17, height: 2.19, seat: [.36, .82, .45] },
  van:     { width: 1.66, length: 4.07, height: 1.89, seat: [.39, .77, .86] },
  board:   { width: .26, length: 1.02, height: .15, seat: [0, .105, 0] },
}

const factory: Record<RideKind, (rig: Rig, paint: number) => void> = {
  bike: bicycle, scooter, board: longboard, coupe, van,
  shuttle: (rig, paint) => cart(rig, paint, false),
  patrol: (rig, paint) => cart(rig, paint, true),
}
const defaults: Record<RideKind, number> = {
  bike: 0x168ada, scooter: 0x80e1c2, board: 0xff6c28, coupe: 0xff5929,
  shuttle: 0xf8faf8, patrol: 0xf7faf9, van: 0xf1f4f6,
}
const models = new Map<string, T.Group>()
function paintColor(kind: RideKind, paint?: string) {
  return paint ? new T.Color(paint).getHex() : defaults[kind]
}
function instance(kind: RideKind, paint?: string, baked = false) {
  const color = paintColor(kind, paint)
  const key = kind + color
  let source = models.get(key)
  if (!source) {
    const rig = new Rig()
    factory[kind](rig, color)
    source = rig.finish()
    source.name = kind
    shadeFittings(source)
    models.set(key, source)
  }
  if (baked) {
    const parked = 'parked-' + key
    let folded = models.get(parked)
    if (!folded) {
      folded = bakeParking(source)
      folded.name = kind
      models.set(parked, folded)
    }
    source = folded
  }
  return source.clone()
}

/** A rigid counterpart for background racks and parked scenery. */
export function createParkedVehicle(kind: RideKind, paint?: string) {
  return instance(kind, paint, true)
}

/** Single mesh under a group, also usable for instanced racks beyond the detailed range. */
export function createDistantVehicle(kind: RideKind, paint?: string) {
  const color = paintColor(kind, paint)
  const key = 'far-' + kind + color
  let source = models.get(key)
  if (!source) {
    source = distant(kind, color)
    models.set(key, source)
  }
  return source.clone()
}

export interface Vehicle {
  root: T.Group
  /** Continuous pedalling phase in radians; shared with the rider's leg IK. */
  readonly pedalAngle: number
  /** Elapsed seconds, metres/second, steering from −1 (left) to +1 (right). */
  update(time: number, speed: number, steer: number, brake: boolean, lights: boolean): void
}

export function createVehicle(kind: RideKind, paint?: string): Vehicle {
  const root = new T.Group()
  root.name = kind
  const near = instance(kind, paint)
  const far = createDistantVehicle(kind, paint)
  const lod = new T.LOD()
  far.visible = false
  const range = vehicleSpecs[kind].length * 7 + 19
  lod.addLevel(near, 0).addLevel(far, range, .13)
  root.add(lod)
  const named = (name: string) => near.getObjectsByProperty('name', name)
  const axles = named('axle'), knuckles = named('steer'), pedals = named('pedal')
  const wheel = named('wheel')[0], crank = named('crank')[0]
  const bulbs = (name: string) => named(name) as T.Mesh[]
  const front = bulbs('head'), tail = bulbs('tail'), left = bulbs('amberA'), right = bulbs('amberB')
  const lamp = lampMaterials
  let previous = NaN, distance = 0, angle = 0
  return {
    root,
    get pedalAngle() { return angle },
    update(time, speed, steer, brake, lights) {
      const dt = Number.isFinite(previous) ? Math.min(.12, Math.max(0, time - previous)) : 0
      previous = time
      // At cruising speed a full input causes only a small steering angle.
      const turn = T.MathUtils.clamp(steer, -1, 1) / (1 + Math.abs(speed) * (crank || kind === 'scooter' ? .155 : .059))
      distance += speed * dt
      for (const axle of axles) axle.rotation.x = (distance / axle.userData.factor) % TAU
      for (const knuckle of knuckles) knuckle.rotation.y = -turn * knuckle.userData.factor
      if (wheel) wheel.rotation.z = -turn * 2.75
      if (crank) {
        angle += Math.min(10.5, Math.max(0, speed) / crank.userData.factor) * dt
        crank.rotation.x = angle
        for (const pedal of pedals) pedal.rotation.x = -angle
      }
      // These are shared immutable materials. One vehicle braking must not light up every clone.
      for (const m of front) m.material = lights ? lamp.front : lamp.off
      for (const m of tail) m.material = brake ? lamp.brake : lights ? lamp.tail : lamp.off
      const flash = Math.floor(time * 5) % 2 === 0
      for (const m of left) m.material = flash ? lamp.beacon : lamp.beaconDim
      for (const m of right) m.material = flash ? lamp.beaconDim : lamp.beacon
    },
  }
}
