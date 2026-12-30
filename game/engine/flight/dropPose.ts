import { MathUtils, Quaternion, type Object3D } from 'three'
import { syncHazumi } from '../avatar/hazumi'
import type { PoseControls } from '../avatar/pose'

/** Additive free fall. Restore before sampling the next idle or flight pose. */
export class DropPose {
  private readonly saved = new Map<Object3D, Quaternion>()
  private courier?: Object3D

  restore() {
    for (const [bone, rotation] of this.saved) bone.quaternion.copy(rotation)
    this.saved.clear()
    if (this.courier) syncHazumi(this.courier)
    this.courier = undefined
  }

  update(root: Object3D, time: number, amount: number, controls?: PoseControls) {
    this.restore()
    const weight = MathUtils.clamp(amount, 0, 1)
    if (!weight) return
    const turn = (bone: Object3D | undefined, pitch: number, roll = 0) => {
      if (!bone) return
      this.saved.set(bone, bone.quaternion.clone())
      bone.rotateZ(roll * weight).rotateX(pitch * weight)
    }

    turn(controls?.spine ?? root.getObjectByName('spine'), .12, .034 * Math.sin(2.6 * time))
    // The walker's GLB limbs point along +Y, the Yuquan controls along -Y.
    const pitch = controls ? 1 : -1
    for (const side of [-1, 1]) {
      const right = side < 0
      const limb = right ? controls?.right : controls?.left
      const joint = (name: string) => root.getObjectByName(name + (right ? '_R' : '_L'))
      const gust = Math.sin(4.6 * time + side)
      const swing = Math.sin(3.3 * time) * side
      // Let the forearms trail upwards and stagger the knees to break symmetry.
      turn(limb?.arm ?? joint('upperarm'), pitch * (.12 - .13 * side), side * (1.61 + .08 * gust))
      turn(limb?.elbow ?? joint('forearm'), pitch * (-.23 + .06 * gust), side * (.29 + .05 * swing))
      turn(limb?.wrist ?? joint('hand'), pitch * .11, side * .08 * gust)
      turn(limb?.thigh ?? joint('thigh'), pitch * ((right ? -.61 : .07) + .09 * swing), side * .105)
      turn(limb?.knee ?? joint('calf'), pitch * ((right ? .91 : .42) - .08 * swing))
    }
    if (!controls) {
      this.courier = root.getObjectByName('HazumiJoint0')?.parent?.parent ?? undefined
      if (this.courier) syncHazumi(this.courier)
    }
  }
}
