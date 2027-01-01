import * as T from 'three'
import { Rig, lampMaterials, shadeFittings, TAU } from '../../../../../engine/vehicles/vehiclesGeometry'
import { bicycle, scooter, longboard, cyclePaint } from '../../../../../engine/vehicles/vehiclesCycles'
import { forklift } from './forklift'
import { cart } from './vehiclesUtility'
import { coupe, van } from './vehiclesCars'
import { bladeAngle } from './wipers'
import { distant } from './vehiclesDistance'

import {vehicleSpecs, type RideKind} from '../../simulation/vehicleSpecs'
import {pedalCadence} from '../../../../../engine/physics/wheels'

const factory: Record<RideKind, (rig: Rig, paint: number) => void> = {
  fork: forklift, bike: bicycle, scooter, board: longboard, coupe, van,
  shuttle: (rig, paint) => cart(rig, paint, false),
  patrol: (rig, paint) => cart(rig, paint, true),
}
const defaults: Record<RideKind, number> = {
  fork: 0xf3a723, ...cyclePaint, coupe: 0xff5929,
  shuttle: 0xf8faf8, patrol: 0xf7faf9, van: 0xf1f4f6,
}
const models = new Map<string, T.Group>()
const signs = { plate: '玉泉  038', line: '玉泉  ·  紫金港', basket: '玉 泉' }
function paintColor(kind: RideKind, paint?: string) {
  return paint ? new T.Color(paint).getHex() : defaults[kind]
}
function instance(kind: RideKind, paint?: string) {
  const color = paintColor(kind, paint)
  const key = kind + color
  let source = models.get(key)
  if (!source) {
    const rig = new Rig()
    factory[kind](rig, color)
    source = rig.finish(signs)
    source.name = kind
    shadeFittings(source)
    models.set(key, source)
  }
  return source.clone()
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
  /** Turn the deck and its wheels independently of the rider and camera. */
  readonly boardMesh?: T.LOD
  /** Continuous pedalling phase in radians; shared with the rider's leg IK. */
  readonly pedalAngle: number
  /** Actual handlebar rotation after steering limits, in the vehicle's frame. */
  readonly barAngle: number
  /** Elapsed seconds, metres/second, steering from −1 (left) to +1 (right).
   * A player supplies crank rad/s, including zero when coasting. NPCs omit it. */
  update(time: number, speed: number, steer: number, brake: boolean, lights: boolean, raining?: boolean, lift?: number, cadence?: number): void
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
  const blades = named('wiper'), carriage = named('carriage')[0], rails = named('rails')[0]
  const wheel = named('wheel')[0], crank = named('crank')[0]
  const bulbs = (name: string) => named(name) as T.Mesh[]
  const front = bulbs('head'), tail = bulbs('tail'), left = bulbs('amberA'), right = bulbs('amberB')
  const lamp = lampMaterials
  let previous = NaN, distance = 0, angle = 0, pedalSpeed = 0
  return {
    root,
    boardMesh: kind === 'board' ? lod : undefined,
    get pedalAngle() { return angle },
    get barAngle() { return knuckles[0]?.rotation.y ?? 0 },
    update(time, speed, steer, brake, lights, raining = false, lift = 0, cadence) {
      if (carriage) {
        carriage.position.y = lift
        rails.position.y = lift * .5
      }
      if (blades.length) {
        const blade = -bladeAngle(time, raining)
        for (const b of blades) b.rotation.z = blade
      }
      const dt = Number.isFinite(previous) ? Math.min(.12, Math.max(0, time - previous)) : 0
      previous = time
      // At cruising speed a full input causes only a small steering angle.
      const turn = T.MathUtils.clamp(steer, -1, 1) / (1 + Math.abs(speed) * (crank || kind === 'scooter' ? .155 : .059))
      distance += speed * dt
      for (const axle of axles) axle.rotation.x = (distance / axle.userData.factor) % TAU
      for (const knuckle of knuckles) knuckle.rotation.y = -turn * knuckle.userData.factor
      if (wheel) wheel.rotation.z = turn * 2.75
      if (crank) {
        pedalSpeed = cadence ?? pedalCadence(pedalSpeed, speed, 1, brake, dt)
        angle += pedalSpeed * dt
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
