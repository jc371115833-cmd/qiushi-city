import { Color, CylinderGeometry, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, Vector3, type Object3D } from 'three'
import { guestRigOf } from '../../../../../engine/avatar/guests'
import type { Person } from '../people/people'

// Both wings use the same attachment points. Read this frame's palms and
// hips instead of parenting straps to a skin that may be replaced in flight.
export function createGliderHarness() {
  const wire = new Color(0x435267), nylon = new Color(0x24344a), amber = new Color(0xffa326)
  const mesh = new InstancedMesh(new CylinderGeometry(1, 1, 1, 8), new MeshStandardMaterial({ roughness: .75 }), 16)
  mesh.name = '纸翼 · 悬带与操纵环'
  mesh.frustumCulled = false
  const up = new Vector3(0, 1, 0), axis = new Vector3(), midpoint = new Vector3(), scale = new Vector3()
  const turn = new Quaternion(), matrix = new Matrix4()
  const hip = new Vector3(), shoulder = new Vector3(), palm = new Vector3(), anchor = new Vector3()
  const ring = new Vector3(), a = new Vector3(), b = new Vector3()
  let i = 0, painted = false

  function cord(start: Vector3, end: Vector3, r: number, tint: Color) {
    midpoint.lerpVectors(start, end, .5)
    axis.subVectors(end, start)
    scale.set(r, axis.length(), r)
    turn.setFromUnitVectors(up, axis.normalize())
    mesh.setMatrixAt(i, matrix.compose(midpoint, turn, scale))
    if (!painted) mesh.setColorAt(i, tint)
    i++
  }
  function fit(hero: Person, wing: Object3D) {
    const { root, controls } = hero
    const rig = guestRigOf(root)
    mesh.position.copy(root.position)
    mesh.quaternion.copy(root.quaternion)
    mesh.scale.copy(root.scale)
    i = 0
    for (const side of [-1, 1]) {
      const key = side < 0 ? 'right' : 'left'
      const limb = rig?.[key], driver = controls[key]
      const size = rig?.mini ? .79 : 1
      root.worldToLocal((limb ?? driver).thigh.getWorldPosition(hip))
      root.worldToLocal((limb ?? driver).arm.getWorldPosition(shoulder))
      hip.x += side * .07 * size
      hip.z -= .048 * size
      shoulder.x += side * .015 * size
      shoulder.z -= .08 * size
      // Rear spar to the shoulder riser and the two side buckles.
      root.worldToLocal(wing.localToWorld(anchor.set(side * 1.16, .134, -.298)))
      cord(anchor, shoulder, .0085, wire)
      cord(shoulder, hip, .021 * size, nylon)
      cord(a.lerpVectors(shoulder, hip, .14), b.lerpVectors(shoulder, hip, .25), .024 * size, amber)

      // A short brake toggle crosses the palm. The light line above it
      // terminates on the wing cloth, away from the pilot's face.
      if (limb) limb.hand.localToWorld(palm.copy(limb.palm))
      else driver.wrist.localToWorld(palm.set(0, -.074, .012))
      root.worldToLocal(palm)
      root.worldToLocal(wing.localToWorld(anchor.set(side * 2.061, .269, -.168)))
      ring.copy(palm).lerp(anchor, .102 * size / Math.max(.102, palm.distanceTo(anchor)))
      a.copy(palm).z -= .064 * size
      b.copy(palm).z += .064 * size
      cord(anchor, ring, .006, wire)
      cord(ring, a, .008, amber)
      cord(ring, b, .008, amber)
      cord(a, b, .017, nylon)
      cord(a.lerp(palm, .21), b.lerp(palm, .21), .0185, amber)
    }
    painted = true
    mesh.instanceMatrix.needsUpdate = true
  }
  return { mesh, fit }
}
