import { MathUtils, Quaternion, Vector3, type Object3D } from 'three'

const { clamp, smoothstep } = MathUtils

/** Keep a relaxed hand outside a flared skirt. Only adjust a hanging
 * arm. Reaching, waving and the IK used by the handlebar take priority. */
export function bindSleeve(room: unknown, side: number, arm: Object3D, elbow: Object3D, hand: Object3D) {
  if (typeof room !== 'number' || !(room > 0 && room < .5)) return
  const reach = elbow.position.length() + hand.position.length()
  const toHand = new Vector3(), rotation = new Quaternion(), axis = new Vector3(0, 0, side)
  return (weight: number) => {
    if (weight <= 0) return
    toHand.copy(hand.position).applyQuaternion(elbow.quaternion).add(elbow.position).applyQuaternion(arm.quaternion)
    const hanging = smoothstep(-toHand.y / reach, .38, .83)
    const swing = 1 - smoothstep(Math.abs(toHand.z) / reach, .24, .67)
    if (!hanging || !swing) return
    const width = room - side * (arm.position.x + arm.parent!.position.x)
    const angle = Math.asin(clamp(width / Math.hypot(toHand.x, toHand.y), 0, .84))
    const current = Math.atan2(side * toHand.x, -toHand.y)
    const lift = clamp(angle - current, 0, .94) * hanging * swing * weight
    arm.quaternion.premultiply(rotation.setFromAxisAngle(axis, lift))
  }
}

// These authored helpers belong to the six campus outfits only. Deriving
// each pose from the current legs keeps pauses, previews and retakes stable.
export function bindDrape(hips: Object3D, leftThigh: Object3D, rightThigh: Object3D) {
  const frontL = hips.getObjectByName('pleat_front_l')
  const frontR = hips.getObjectByName('pleat_front_r')
  const backL = hips.getObjectByName('pleat_back_l')
  const backR = hips.getObjectByName('pleat_back_r')
  if (!frontL || !frontR || !backL || !backR) return
  const tail = hips.getObjectByName('ribbon')
  const charm = hips.getObjectByName('charm')
  const lowerFL = frontL.getObjectByName('hem_front_l'), lowerFR = frontR.getObjectByName('hem_front_r')
  const lowerBL = backL.getObjectByName('hem_back_l'), lowerBR = backR.getObjectByName('hem_back_r')
  const calfL = leftThigh.getObjectByName('calf_l'), calfR = rightThigh.getObjectByName('calf_r')
  const train = hips.userData.hemStyle === 'train' && lowerFL && lowerFR && lowerBL && lowerBR
    ? [lowerFL, lowerFR, lowerBL, lowerBR] : undefined
  const down = new Vector3()
  function lift(joint: Object3D) {
    down.set(0, -1, 0).applyQuaternion(joint.quaternion)
    return clamp(Math.atan2(down.z, -down.y), -.86, 1.93)
  }
  // A full-length skirt bends again at the knee. Keep its lower panels
  // hanging during a high step instead of pitching the whole dress forward.
  function shin(thigh: Object3D, calf: Object3D) {
    down.set(0, -1, 0).applyQuaternion(calf.quaternion).applyQuaternion(thigh.quaternion)
    return clamp(Math.atan2(down.z, -down.y), -1.56, 1.42)
  }
  return () => {
    const l = lift(leftThigh), r = lift(rightThigh)
    const high = Math.max(l, r), low = Math.min(l, r)
    // Clear the higher knee, sharing some movement across the other
    // pleats. The back stays low unless both legs fold onto a seat.
    const front = Math.max(high * .57, high - .196)
    const trail = Math.min(front, .47 * front + .44 * Math.max(0, low))
    const settle = smoothstep(high - low, .075, .56)
    const rear = Math.min(.22, low * .71) + .69 * Math.max(0, low - .34)
    frontL.rotation.x = -(front - (l < r ? settle * (front - trail) : 0))
    frontR.rotation.x = -(front - (r < l ? settle * (front - trail) : 0))
    backL.rotation.x = -(rear + .11 * (l - low))
    backR.rotation.x = -(rear + .11 * (r - low))
    if (lowerFL && lowerFR && lowerBL && lowerBR && calfL && calfR) {
      const a = shin(leftThigh, calfL), b = shin(rightThigh, calfR)
      const drag = clamp(Math.min(a, b) * .35, -.5, .2)
      lowerFL.rotation.x = -frontL.rotation.x * .71 - a * .39
      lowerFR.rotation.x = -frontR.rotation.x * .71 - b * .39
      lowerBL.rotation.x = -backL.rotation.x * .87 - drag
      lowerBR.rotation.x = -backR.rotation.x * .87 - drag
      // Gather a floor-length train over the lap. Derive every fold from
      // this frame, so stepping off the bike restores the original length.
      if (train) {
        const fold = smoothstep((l + r) * .5, .38, .98)
        frontL.rotation.x -= .275 * fold
        frontR.rotation.x -= .275 * fold
        frontL.rotation.z = .049 * fold
        frontR.rotation.z = -.049 * fold
        lowerFL.rotation.x += .215 * fold
        lowerFR.rotation.x += .215 * fold
        backL.rotation.x *= 1 - .24 * fold
        backR.rotation.x *= 1 - .24 * fold
        lowerBL.rotation.x *= 1 - .24 * fold
        lowerBR.rotation.x *= 1 - .24 * fold
        for (const panel of train) panel.scale.set(1, 1 - .39 * fold, 1 - .42 * fold)
      }
    }
    const step = clamp(l - r, -1.3, 1.3)
    if (tail) tail.rotation.set(.18 * Math.abs(step), .11 * step, -.103 * step)
    if (charm) charm.rotation.set(.27 * Math.abs(step), .09 * step, .36 * step)
  }
}
