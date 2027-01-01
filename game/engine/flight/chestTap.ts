import { MathUtils, Matrix4, Quaternion, Vector3, type Object3D } from 'three'
import { guestRigOf } from '../avatar/guests'
import { syncHazumi } from '../avatar/hazumi'
import type { PoseControls } from '../avatar/pose'

const { smoothstep, clamp } = MathUtils
const flip = new Quaternion(0, 0, 1, 0)
const down = new Vector3(0, -1, 0)

/** A temporary pose on top of the procedural rig or the walker's clip mixer.
 * Restore before sampling the next base pose, including on interrupted fits. */
export class ChestTap {
  private readonly saved = new Map<Object3D, Quaternion>()

  restore() {
    for (const [bone, q] of this.saved) bone.quaternion.copy(q)
    this.saved.clear()
  }

  /** Return the point on the garment in the actor's local, +Z facing frame. */
  update(root: Object3D, fit: number, controls?: PoseControls): Vector3 {
    this.restore()
    const arm = controls?.right.arm ?? root.getObjectByName('upperarm_R')
    const elbow = controls?.right.elbow ?? root.getObjectByName('forearm_R')
    const hand = controls?.right.wrist ?? root.getObjectByName('hand_R')
    const other = controls?.left.arm ?? root.getObjectByName('upperarm_L')
    if (!arm || !elbow || !hand || !other) return new Vector3(0, 1.31, .155)

    const point = (bone: Object3D) => root.worldToLocal(bone.getWorldPosition(new Vector3()))
    const guest = guestRigOf(root)
    let origin = point(guest?.right.arm ?? arm)
    const opposite = point(guest?.left.arm ?? other)
    const forward = opposite.clone().sub(origin).cross(new Vector3(0, 1, 0)).normalize()
    const id = root.userData.appearance?.guest
    // The illustrated jackets have their own shoulder-to-fastener depths.
    // A workshop guest in the preview may not carry the profile index.
    const thickness = guest?.illustrated ? (guest.mini ? .164 : .194)
      : guest ? (id === 5 || id === 6 ? .205 : id >= 7 ? .185 : .148) : controls ? .16 : .142
    let chest = origin.clone().lerp(opposite, .5).addScaledVector(forward, thickness)
    chest.y -= .079
    const hinge = point(guest?.right.elbow ?? elbow)
    let upper = origin.distanceTo(hinge), lower = hinge.distanceTo(point(guest?.right.hand ?? hand))
    const torso = root.getObjectByName('HazumiJoint0')
    let correction = 0
    if (torso) {
      // Match hazumiRig's shorter sleeves and lateral offsets in its own bind
      // space. The hidden student rig drives directions, not distances.
      const local = (x: number, y: number, z: number) =>
        root.worldToLocal(torso.localToWorld(new Vector3(x, y, z)))
      origin = local(-.115, 1.271, -.015)
      chest = local(0, 1.192, .146)
      const scale = origin.distanceTo(local(.115, 1.271, -.015)) / .23
      upper = .206 * scale
      lower = .205 * scale
      correction = .071 * scale
    }

    const lift = smoothstep(fit, 0, .103) * (1 - smoothstep(fit, .163, .245))
    if (!lift || upper < .01 || lower < .01) return chest
    const touch = smoothstep(fit, .084, .125) * (1 - smoothstep(fit, .145, .18))
    // Include the raised metal rim and the thickness of the open palm.
    const clearance = torso ? (controls ? .014 : .021) : (controls ? .032 : .039)
    const reach = chest.clone().sub(origin).addScaledVector(forward, clearance + .105 * (1 - touch))
    reach.x += correction - .058
    reach.y -= .03

    // Two-link IK with a low, slightly flared elbow. Neither the mixer nor
    // the prop anchors ever receive translations or changes in limb length.
    const distance = clamp(reach.length(), Math.abs(upper - lower) + .001, upper + lower - .001)
    const axis = reach.normalize()
    const along = (upper * upper - lower * lower + distance * distance) / (2 * distance)
    const bend = new Vector3(-.4, -1, .57)
    bend.addScaledVector(axis, -bend.dot(axis)).normalize()
    const a = axis.clone().multiplyScalar(along)
      .addScaledVector(bend, Math.sqrt(Math.max(0, upper * upper - along * along)))
    const b = axis.multiplyScalar(distance).sub(a).normalize()
    a.normalize()
    const normal = a.clone().cross(b).normalize()
    const basis = (direction: Vector3, side: Vector3) => {
      const z = side.clone().cross(direction).normalize()
      const x = direction.clone().cross(z)
      const q = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, direction, z))
      return controls ? q.multiply(flip) : q
    }
    const palm = new Vector3(.89, .456, 0).normalize()
    const armQ = basis(a, normal)
    const elbowQ = basis(b, normal.clone().lerp(forward, .5))
    // The control elbows and wrists have small sideways offsets. Aim the
    // actual segments, keeping the GLB correction in bindStudentPose intact.
    if (controls) {
      armQ.multiply(new Quaternion().setFromUnitVectors(elbow.position.clone().normalize(), down))
      elbowQ.multiply(new Quaternion().setFromUnitVectors(hand.position.clone().normalize(), down))
    }
    const wristQ = basis(palm, forward)
    const parentQ = new Quaternion()
    for (let p = arm.parent; p && p !== root; p = p.parent) parentQ.premultiply(p.quaternion)
    const pose = (bone: Object3D, parent: Quaternion, target: Quaternion) => {
      this.saved.set(bone, bone.quaternion.clone())
      bone.quaternion.slerp(parent.clone().invert().multiply(target), lift)
    }
    pose(arm, parentQ, armQ)
    pose(elbow, armQ, elbowQ)
    pose(hand, elbowQ, wristQ)
    if (controls) {
      this.saved.set(controls.right.fingers, controls.right.fingers.quaternion.clone())
      controls.right.fingers.rotation.z *= 1 - lift
    } else {
      // The walk cycle curls the fingers even when idle.
      for (const finger of hand.children) {
        if (!/^(index|middle|ring|pinky|thumb)_01_R$/.test(finger.name)) continue
        this.saved.set(finger, finger.quaternion.clone())
        finger.rotateX(.15 * lift)
        if (finger.name === 'thumb_01_R') finger.rotateZ(.17 * lift)
      }
      if (torso?.parent?.parent) syncHazumi(torso.parent.parent)
    }
    return chest
  }
}
