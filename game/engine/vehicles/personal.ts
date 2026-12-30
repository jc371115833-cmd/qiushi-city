import type { Group } from 'three'
import { Rig, shadeFittings } from './vehiclesGeometry'
import { bicycle, scooter, longboard, cyclePaint } from './vehiclesCycles'

const build = { bike: bicycle, scooter, board: longboard }
export type PersonalKind = keyof typeof build
const models = new Map<PersonalKind, Group>()

/** +Z is forward, +X is left. Each clone has independent joints and shares
 * geometry, markings and materials with the parked vehicles of its kind. */
export function makePersonal(kind: PersonalKind) {
  let source = models.get(kind)
  if (!source) {
    const rig = new Rig()
    build[kind](rig, cyclePaint[kind])
    source = rig.finish()
    source.name = kind
    shadeFittings(source)
    models.set(kind, source)
  }
  const root = source.clone()
  const wheels = root.getObjectsByProperty('name', 'axle')
  const fork = root.getObjectByName('steer')
  const crank = root.getObjectByName('crank')
  const pedals = root.getObjectsByProperty('name', 'pedal')
  // All three angles are radians. The shared rider starts with the left
  // foot down, while the crank is modelled with its left pedal up.
  function update(spin: number, steer: number, phase: number) {
    for (const wheel of wheels) wheel.rotation.x = spin
    if (fork) fork.rotation.y = steer
    if (crank) {
      crank.rotation.x = phase + Math.PI
      for (const pedal of pedals) pedal.rotation.x = -crank.rotation.x
    }
  }
  update(0, 0, 0)
  return { root, update }
}
