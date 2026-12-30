import { Bone, Matrix4, Quaternion, Vector3, type Object3D } from 'three'

/** Controls are in metres, facing +Z. The palm extends along local −Y. */
export interface LimbControls {
  arm: Bone
  elbow: Bone
  wrist: Bone
  fingers: Bone
  thigh: Bone
  knee: Bone
  ankle: Bone
}

export interface PoseControls {
  hips: Bone
  spine: Bone
  head: Bone
  eyes: Bone
  straps: Bone
  bag: Bone
  right: LimbControls
  left: LimbControls
}

const down = new Vector3(0, -1, 0)
const flip = new Quaternion(0, 0, 1, 0)
const unit = new Vector3(1, 1, 1)

/**
 * Convert a procedural pose into the student GLB's bind axes once per joint.
 * All frames are local to the actor. Turning a vehicle, changing the camera or
 * moving a parent group cannot feed a world transform back into the pose.
 */
export function bindStudentPose(model: Object3D, controls: PoseControls) {
  const bone = (name: string) => {
    const node = model.getObjectByName(name)
    if (!(node instanceof Bone)) throw new Error('角色模型缺少骨骼 ' + name)
    return node
  }
  const updates: (() => void)[] = []
  const corrections = new Map<Object3D, Matrix4>()
  model.updateMatrixWorld(true)

  // For each pair, target = inverse(parent correction) × control × correction.
  // Collapse any extra vertebrae and clavicles between pairs at bind time.
  function link(name: string, source: Bone, offset: Vector3, correction?: Quaternion) {
    const node = bone(name)
    const basis = correction ?? node.getWorldQuaternion(new Quaternion())
    const bridge = new Matrix4()
    if (node !== bone('hips')) {
      let parent = node.parent
      while (parent && !corrections.has(parent)) {
        bridge.premultiply(parent.matrix)
        parent = parent.parent
      }
      if (!parent) throw new Error('角色骨骼层级不匹配 ' + name)
      bridge.premultiply(corrections.get(parent)!).invert()
    }
    const rotation = new Quaternion().setFromRotationMatrix(bridge)
    const translation = new Vector3().setFromMatrixPosition(bridge)
    corrections.set(node, new Matrix4().compose(offset, basis, unit))
    updates.push(() => {
      node.quaternion.copy(source.quaternion).multiply(basis).premultiply(rotation)
      node.position.copy(offset).applyQuaternion(source.quaternion).add(source.position)
        .applyQuaternion(rotation).add(translation)
    })
    return node
  }

  link('hips', controls.hips, new Vector3())
  link('spine', controls.spine, new Vector3(0, .042, -.006))
  // The GLB pivots at the jaw. Preserve the eye height of the control rig.
  const head = link('head', controls.head, new Vector3(0, .075, 0))
  const bag = model.getObjectByName('Daypack')!
  const segment = (end: Bone) => new Quaternion()
    .setFromUnitVectors(down, end.position.clone().normalize()).multiply(flip)
  function limb(source: LimbControls, side: number) {
    const suffix = side < 0 ? '_R' : '_L'
    link('upperarm' + suffix, source.arm, new Vector3(-.012 * side, -.014, 0), segment(source.elbow))
    link('forearm' + suffix, source.elbow, new Vector3(), segment(source.wrist))
    // The GLB's palm is longer. Its centre must still meet the prop grip.
    const hand = link('hand' + suffix, source.wrist, new Vector3(0, .012, 0), flip)
    link('thigh' + suffix, source.thigh, new Vector3(0, -.04, 0), segment(source.knee))
    link('calf' + suffix, source.knee, new Vector3(), segment(source.ankle))
    const foot = link('foot' + suffix, source.ankle, new Vector3(0, -.003, 0))
    for (const finger of ['index', 'middle', 'ring', 'pinky', 'thumb']) {
      for (let i = 1; i <= 3; i++) {
        const joint = bone(finger + '_0' + i + suffix)
        const neutral = joint.quaternion.clone()
        const thumb = finger === 'thumb'
        const weight = thumb ? .22 : i === 1 ? .88 : i === 2 ? .93 : .48
        updates.push(() => {
          const curl = -side * source.fingers.rotation.z
          joint.quaternion.copy(neutral)
          joint.rotateX(-weight * curl)
          if (thumb && i === 1) joint.rotateZ(.55 * side * curl)
        })
      }
    }
    return { hand, foot }
  }
  const right = limb(controls.right, -1)
  const left = limb(controls.left, 1)
  return {
    head, left, right, bag,
    sync() {
      for (const update of updates) update()
      bag.visible = !bag.userData.stowed && controls.straps.scale.y > .01
      bag.quaternion.copy(controls.bag.quaternion)
    },
  }
}
