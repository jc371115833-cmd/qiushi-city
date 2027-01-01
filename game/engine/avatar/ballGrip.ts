import { MathUtils, Vector3, type Object3D } from 'three'
import { guestRigOf } from './guests'

type Dribble = { bounce: number, raise: number }

// Neither court's trajectory, scoring or net collisions depend on the
// selected skin. Only move the display mesh, easing back to the simulated
// shot during the upward part of the arc.
export function createBallGrip(radius: number) {
  const offset = new Vector3(), lifted = new Vector3()
  const x = new Vector3(), front = new Vector3()
  const left = new Vector3(), right = new Vector3(), target = new Vector3()
  const shoulder = new Vector3(), elbow = new Vector3(), wrist = new Vector3()
  let following = false

  function reset() {
    following = false
    return offset.set(0, 0, 0)
  }
  function hold(actor: Object3D, ball: Vector3, pose?: Dribble) {
    const rig = actor.visible && guestRigOf(actor)
    if (!rig || !rig.illustrated) return reset()
    // The court already eases the gather; applying it twice makes a tap
    // lift the ball from the floor in just a couple of frames.
    const contact = pose?.raise ?? 1
    following = contact === 1
    rig.right.hand.localToWorld(right.copy(rig.right.palm!))
    // The bouncing ball touches the floor at the same point in the stride
    // and the underside of the right hand at the top of the bounce.
    actor.getWorldPosition(offset)
    const floor = offset.y + radius
    offset.copy(right)
    offset.y = MathUtils.lerp(floor, right.y - radius, pose?.bounce ?? 1)
    if (contact > 0) {
      x.setFromMatrixColumn(actor.matrixWorld, 0).normalize()
      front.setFromMatrixColumn(actor.matrixWorld, 2).normalize()
      rig.left.hand.localToWorld(left.copy(rig.left.palm!))
      lifted.lerpVectors(right, left, .5).addScaledVector(front, .53 * radius)
      lifted.y += .52 * radius
      // Keep the forehead clear as the short arms pass eye height.
      const eye = rig.faceCenter(target)
      const gap = 1.25 * radius * (1 - MathUtils.smoothstep(Math.abs(lifted.y - eye.y), .21, .39))
      const depth = target.sub(lifted).dot(front)
      lifted.addScaledVector(front, Math.max(0, gap + depth))
      // At full extension, limit the centre by the reach of the shorter
      // arm. Both contact points stay on the ball without scaling bones.
      for (let side = -1; side <= 1; side += 2) {
        const limb = side < 0 ? rig.right : rig.left
        const point = side < 0 ? right : left
        // localToWorld on each palm already refreshed its parent matrices.
        shoulder.setFromMatrixPosition(limb.arm.matrixWorld)
        elbow.setFromMatrixPosition(limb.elbow.matrixWorld)
        wrist.setFromMatrixPosition(limb.hand.matrixWorld)
        const length = shoulder.distanceTo(elbow) + elbow.distanceTo(wrist) - .001
        target.copy(wrist).sub(shoulder).sub(point).add(lifted)
        point.copy(x).multiplyScalar(side * .74 * radius).addScaledVector(front, -.45 * radius)
        point.y -= .5 * radius
        target.add(point)
        const rise = Math.sqrt(Math.max(0, length * length - target.x ** 2 - target.z ** 2))
        lifted.y -= Math.max(0, target.y - rise)
      }
      offset.lerp(lifted, contact)
      rig.left.reach(contact, left.add(lifted), rig.left.palm)
      rig.right.reach(contact, right.add(lifted), rig.right.palm)
      if (following) {
        actor.worldToLocal(left)
        actor.worldToLocal(right)
      }
    }
    return offset.sub(ball)
  }
  function release(age: number, actor?: Object3D) {
    if (following && age < .16 && actor?.visible) {
      const rig = guestRigOf(actor)
      if (rig?.illustrated) {
        const through = 1 - MathUtils.smoothstep(age, 0, .16)
        rig.left.reach(through, actor.localToWorld(target.copy(left)), rig.left.palm)
        rig.right.reach(through, actor.localToWorld(target.copy(right)), rig.right.palm)
      }
    }
    return lifted.copy(offset).multiplyScalar(1 - MathUtils.smoothstep(age, 0, .36))
  }
  return { hold, release, reset }
}
