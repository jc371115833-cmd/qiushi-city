import { BoxGeometry, Color, DynamicDrawUsage, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, Vector3, type Object3D } from 'three'
import { crank, handlebar, type CycleMount } from '../../engine/vehicles/cycleFit'

// Riders with shorter limbs use clip-on grips and raised footrests. Keep both the original
// bike geometry and its physics intact. The kit is attached to the guest, so
// it disappears with the rider, including in the dedicated first-person rig.
function fittings() {
  // Each side uses three boxes at the grip and three at the footrest.
  const mesh = new InstancedMesh(new BoxGeometry(), new MeshStandardMaterial({ roughness: .52, metalness: .24 }), 12)
  mesh.name = 'CampusGuestFootrests'
  mesh.frustumCulled = false
  mesh.castShadow = mesh.receiveShadow = true
  mesh.instanceMatrix.setUsage(DynamicDrawUsage)
  const steel = new Color(0x9eb7c0), rubber = new Color(0x233140), signal = new Color(0xffbf3b)
  const matrix = new Matrix4(), turn = new Quaternion()
  const up = new Vector3(0, 1, 0), length = new Vector3(), center = new Vector3(), size = new Vector3()
  let slot = 0
  function box(at: Vector3, x: number, y: number, z: number, color: Color) {
    mesh.setMatrixAt(slot, matrix.compose(at, turn, size.set(x, y, z)))
    mesh.setColorAt(slot++, color)
  }
  function rod(a: Vector3, b: Vector3, width: number, color: Color) {
    length.subVectors(b, a)
    const height = length.length()
    turn.setFromUnitVectors(up, length.normalize())
    box(center.lerpVectors(a, b, .5), width, height, width, color)
  }
  return {
    mesh,
    start() { slot = 0 },
    grip(base: Vector3, grip: Vector3, bar: Vector3) {
      rod(base, grip, .019, steel)
      center.copy(grip).addScaledVector(bar, -.047)
      turn.setFromUnitVectors(up, bar)
      box(grip, .033, .117, .033, rubber)
      box(center, .035, .012, .035, signal)
    },
    step(base: Vector3, top: Vector3) {
      rod(base, top, .026, steel)
      turn.identity()
      center.copy(top)
      center.y -= .013
      box(center, .115, .026, .124, rubber)
      center.z -= .063
      box(center, .074, .012, .004, signal)
    },
    done() {
      mesh.count = slot
      mesh.instanceMatrix.needsUpdate = true
      mesh.instanceColor!.needsUpdate = true
    },
    dispose() {
      mesh.removeFromParent()
      mesh.dispose()
      mesh.geometry.dispose()
      mesh.material.dispose()
    },
  }
}

// Adaptive rigs use the inseam, not the height of hats or horns. The grip
// has a shorter steering arc than the outside bar. All offsets are from the
// vehicle origin, in metres, and include clearance for a bent elbow at lock.
function fittingFor(inseam: number) {
  if (inseam < .4) return {
    bike: { x: .14, y: 1.123, z: .022 }, scooter: { x: .136, y: 1.05, z: .044 }, arc: .36,
    pedal: { x: .147, y: .73, z: -.085, radius: .043 }, deck: { y: .655, z: .066 },
  }
  if (inseam < .7) return {
    bike: { x: .17, y: 1.14, z: .107 }, scooter: { x: .16, y: 1.074, z: .135 }, arc: .65,
    pedal: { x: .16, y: .49, z: -.078, radius: .12 }, deck: { y: .373, z: .2 },
  }
  return {
    bike: { x: .22, y: 1.135, z: .22 }, scooter: { x: .228, y: 1.084, z: .25 }, arc: .8,
  }
}

export function cycleContacts(model: Object3D, mini: boolean, inseam?: number) {
  const fit = inseam === undefined ? undefined : fittingFor(inseam)
  const base = new Vector3(), axis = new Vector3()
  const left = { palm: new Vector3(), sole: new Vector3() }
  const right = { palm: new Vector3(), sole: new Vector3() }
  const targets = { left, right }
  let adapter: ReturnType<typeof fittings> | undefined
  function apply(mount?: CycleMount) {
    if (!mount || (mount.kind !== 'bike' && mount.kind !== 'scooter') || !model.parent) {
      adapter?.mesh.removeFromParent()
      return
    }
    const { kind, steer, phase, offsetY = 0, offsetZ = 0 } = mount
    if (mini || fit) {
      adapter ??= fittings()
      if (!adapter.mesh.parent) model.add(adapter.mesh)
      adapter.mesh.position.copy(model.position).negate()
      adapter.start()
    }
    const bar = handlebar[kind], c = Math.cos(steer), s = Math.sin(steer)
    const down = Math.cos(phase), back = Math.sin(phase)
    model.parent.updateWorldMatrix(true, false)
    for (let side = 1; side >= -1; side -= 2) {
      const { palm, sole } = side > 0 ? left : right
      const x = bar.gripX * side, z = bar.gripZ
      palm.set(x * c + z * s, bar.gripY - offsetY, bar.pivot + z * c - x * s - offsetZ)
      if (adapter) {
        base.copy(palm)
        // Pivot the inner grip over the original one, with less lateral
        // swing so the outside elbow still bends during tight turns.
        if (fit) {
          const grip = fit[kind]
          palm.set(side * grip.x + (palm.x - x) * fit.arc, grip.y - offsetY,
            grip.z + ((c - 1) * z - x * s) * fit.arc - offsetZ)
        } else palm.set(palm.x * .8, palm.y + .032, palm.z - .19)
        adapter.grip(base, palm, axis.set(side * c, 0, -side * s))
      }
      if (kind === 'bike') {
        sole.set(side * crank.pedalX, crank.y - side * down * crank.radius + .013 - offsetY,
          crank.z - side * back * crank.radius - offsetZ)
        if (adapter && mini) {
          base.copy(sole)
          // Shorten the arc of the raised platform while the original
          // cranks complete each stroke.
          const pedal = fit?.pedal
          const radius = pedal?.radius ?? .095
          sole.set(side * (pedal?.x ?? crank.pedalX), (pedal?.y ?? .63) - side * down * radius - offsetY,
            (pedal?.z ?? crank.z) - side * back * radius - offsetZ)
          adapter.step(base, sole)
        }
      } else {
        sole.set(side * .112, .317 - offsetY, .215 - offsetZ)
        if (adapter && mini) {
          sole.z = (fit?.deck?.z ?? .116) - offsetZ
          base.copy(sole)
          sole.y = (fit?.deck?.y ?? .492) - offsetY
          adapter.step(base, sole)
        }
      }
      palm.applyMatrix4(model.parent.matrixWorld)
      sole.applyMatrix4(model.parent.matrixWorld)
    }
    adapter?.done()
    return targets
  }
  return { apply, dispose: () => adapter?.dispose() }
}
