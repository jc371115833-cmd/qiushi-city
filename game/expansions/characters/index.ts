import { DoubleSide, Mesh, MathUtils, Matrix4, Quaternion, SkinnedMesh, Vector3, type Object3D } from 'three'
import type { CycleMount } from '../../engine/vehicles/cycleFit'
import { cycleContacts } from './cycle'
import { bindDrape, bindSleeve } from './drape'

const rotation = (m: Matrix4) => new Quaternion().setFromRotationMatrix(new Matrix4().extractRotation(m))
const position = (m: Matrix4) => new Vector3().setFromMatrixPosition(m)

// Samples at the heel, toe and edges of the outsole. Cache points in the
// local space of their strongest bone so planting does not skin a whole mesh.
function supports(model: Object3D) {
  const low = new Map<number, { y: number, bone: Object3D, point: Vector3 }>()
  const p = new Vector3()
  model.traverse(node => {
    if (!(node instanceof SkinnedMesh)) return
    const { position, skinIndex, skinWeight } = node.geometry.attributes
    // Vertex positions are in the skin bind space, including for the
    // centimetre-scale armature above the Rocketbox mesh nodes.
    for (let i = 0; i < position.count; ++i) {
      p.fromBufferAttribute(position, i).applyMatrix4(node.bindMatrix)
      if (p.y > .05) continue
      const cell = Math.round(p.x * 40) + Math.round(p.z * 40) * 100
      if ((low.get(cell)?.y ?? Infinity) <= p.y) continue
      let j = 0
      for (let k = 1; k < 4; k++) if (skinWeight.getComponent(i, k) > skinWeight.getComponent(i, j)) j = k
      const index = skinIndex.getComponent(i, j)
      const point = p.clone().applyMatrix4(node.skeleton.boneInverses[index])
      low.set(cell, { y: p.y, bone: node.skeleton.bones[index], point })
    }
  })
  const samples = [...low.values()]
  return (worldToParent: Matrix4) => {
    let ground = Infinity
    for (const { bone, point } of samples) {
      p.copy(point).applyMatrix4(bone.matrixWorld).applyMatrix4(worldToParent)
      ground = Math.min(ground, p.y)
    }
    return ground
  }
}

// Solve a two-link reach in world space. A supplied contact point (palm or
// sole) follows its moving support without stretching either bone.
function grip(arm: Object3D, elbow: Object3D, hand: Object3D, socket: Object3D) {
  const a = new Vector3(), b = new Vector3(), axis = new Vector3(), target = new Vector3()
  const from = new Vector3(), to = new Vector3(), bend = new Vector3()
  const basis = new Quaternion(), saved = new Quaternion(), swing = new Quaternion()
  function aim(node: Object3D, direction: Vector3, desired: Vector3, amount: number) {
    swing.setFromUnitVectors(direction.normalize(), desired.normalize())
    node.parent!.getWorldQuaternion(basis)
    swing.multiply(basis).premultiply(basis.invert()).multiply(node.quaternion)
    node.quaternion.slerp(swing, amount)
  }
  return (weight: number, support?: Vector3, contact?: Vector3) => {
    if (weight <= 0) return
    arm.getWorldPosition(a)
    elbow.getWorldPosition(b)
    from.subVectors(b, a)
    to.subVectors(hand.getWorldPosition(target), b)
    hand.getWorldQuaternion(saved)
    if (support && contact) {
      // Account for the articulated hand/foot's orientation and world scale.
      axis.copy(contact).applyMatrix4(hand.matrixWorld).sub(target)
      target.subVectors(support, axis)
    } else socket.getWorldPosition(target)
    axis.subVectors(target, a)
    const upper = from.length(), lower = to.length()
    const d = MathUtils.clamp(axis.length(), Math.abs(upper - lower) + .0001, upper + lower - .0001)
    axis.normalize()
    bend.copy(from).addScaledVector(axis, -from.dot(axis))
    if (bend.lengthSq() < 1e-8) return
    const along = (d * d + upper * upper - lower * lower) / (2 * d)
    bend.setLength(Math.sqrt(Math.max(0, upper * upper - along * along))).addScaledVector(axis, along)
    aim(arm, from, bend, weight)
    to.subVectors(hand.getWorldPosition(target), elbow.getWorldPosition(b))
    aim(elbow, to, axis.multiplyScalar(d).add(a).sub(b), weight)
    hand.quaternion.copy(elbow.getWorldQuaternion(basis)).invert().multiply(saved)
  }
}

/**
 * Retarget student poses to either Open Characters or Rocketbox. These
 * imports have different joint axes, bind poses, units and spine hierarchies.
 * Only rotate joints. Keep the imported proportions and skin bind matrices.
 */
export function bindGuestRig(model: Object3D, driver: Object3D) {
  const skin = driver.getObjectByName('casual-walker')
  if (!(skin instanceof SkinnedMesh)) throw new Error('缺少学生动作骨架')
  const { bones, boneInverses } = skin.skeleton
  const source = new Map(bones.map((joint, i) => [joint.name, {
    joint, bind: boneInverses[i].clone().invert(), q: new Quaternion(),
  }]))
  const rocket = !!model.getObjectByName('Bip01_Pelvis')
  model.updateWorldMatrix(true, true)
  const inverse = model.matrixWorld.clone().invert()
  const ground = supports(model)
  const bind = (node: Object3D) => new Matrix4().multiplyMatrices(inverse, node.matrixWorld)
  const target = (open: string, rb: string) => {
    const name = rocket ? 'Bip01_' + rb : open
    const joint = model.getObjectByName(name)
    if (!joint) throw new Error('角色骨架缺少 ' + name)
    return joint
  }
  const steps: (() => void)[] = []
  // Work in character space. Neither a moving vehicle nor turning the
  // preview carousel should feed its transform into the next pose.
  for (const { joint, q } of source.values()) {
    const parent = source.get(joint.parent!.name)
    steps.push(parent ? () => q.multiplyQuaternions(parent.q, joint.quaternion)
      : () => q.copy(joint.quaternion))
  }
  const rotations = new Map<Object3D, Quaternion>()
  function map(name: string, node: Object3D, align = new Quaternion()) {
    const src = source.get(name)!
    const parent = rotations.get(node.parent!) ?? rotation(bind(node.parent!))
    const correction = rotation(src.bind).invert().multiply(align).multiply(rotation(bind(node)))
    const current = new Quaternion()
    rotations.set(node, current)
    steps.push(() => {
      current.multiplyQuaternions(src.q, correction)
      node.quaternion.copy(parent).invert().multiply(current).normalize()
    })
    return node
  }

  const hips = map('hips', target('pelvis', 'Pelvis'))
  const variant = hips.userData.qiushiAvatar
  const mini = variant === 'mini'
  // A mascot may have a half-metre crown above eye level, including horns.
  // Keep these bounds in metres and let the view decide the framing.
  const { figureHeight, eyeHeight } = hips.userData
  const frame = Number.isFinite(figureHeight) && Number.isFinite(eyeHeight)
    && eyeHeight > .3 && figureHeight > eyeHeight && figureHeight < 2.5
    ? { height: figureHeight, crown: figureHeight - eyeHeight } : undefined
  const illustrated = mini || variant === 'anime'
  const spine = map('spine', target('spine_01', 'Spine'))
  map('spine1', target('spine_02', 'Spine1'))
  map('chest', target('spine_03', 'Spine2'))
  const neck = map('neck', target('neck_01', 'Neck'))
  const head = map('head', target('head', 'Head'))
  const eye = position(bind(target('eye_l', 'LEye')))
    .lerp(position(bind(target('eye_r', 'REye'))), .5).applyMatrix4(bind(head).invert())

  function limb(side: 'L' | 'R') {
    const suffix = '_' + side
    const joint = (open: string, rb: string) => target(open + suffix.toLowerCase(), side + '_' + rb)
    const arm = joint('upperarm', 'UpperArm')
    const elbow = joint('lowerarm', 'Forearm')
    const hand = joint('hand', 'Hand')
    // The imported students start in a T pose. Aim the real bone segments
    // along the driver's A pose before applying its animated rotations.
    const aim = (a: Object3D, b: Object3D, from: string, to: string) => new Quaternion().setFromUnitVectors(
      position(bind(b)).sub(position(bind(a))).normalize(),
      position(source.get(to + suffix)!.bind).sub(position(source.get(from + suffix)!.bind)).normalize(),
    )
    const forearm = aim(elbow, hand, 'forearm', 'hand')
    map('shoulder' + suffix, joint('clavicle', 'Clavicle'))
    map('upperarm' + suffix, arm, aim(arm, elbow, 'upperarm', 'forearm'))
    map('forearm' + suffix, elbow, forearm)
    map('hand' + suffix, hand, forearm)
    for (const [index, finger] of ['thumb', 'index', 'middle', 'ring', 'pinky'].entries()) {
      for (let i = 0; i < 3; i++) {
        const name = finger + '_0' + (i + 1)
        map(name + suffix, joint(name, 'Finger' + index + (i || '')), forearm)
      }
    }
    const thigh = map('thigh' + suffix, joint('thigh', 'Thigh'))
    const knee = map('calf' + suffix, joint('calf', 'Calf'))
    const foot = map('foot' + suffix, joint('foot', 'Foot'))
    map('toe' + suffix, joint('ball', 'Toe0'))
    const reach = grip(arm, elbow, hand, source.get('hand' + suffix)!.joint)
    const plant = illustrated ? grip(thigh, knee, foot, source.get('foot' + suffix)!.joint) : undefined
    const palm = joint('middle_01', 'Finger2').position.clone().multiplyScalar(.8)
    // The contact lies under the ball of the foot. A tall heel and a
    // chibi boot have different sole heights even with the same base pose.
    const sole = !illustrated ? undefined : frame
      ? new Vector3(0, -position(bind(foot)).y, joint('ball', 'Toe0').position.z * .77)
      : new Vector3(side === 'L' ? .006 : -.006, mini ? -.069 : -.078, .084)
    const sleeve = bindSleeve(hips.userData.sleeveRoom, side === 'L' ? 1 : -1, arm, elbow, hand)
    return { arm, elbow, hand, thigh, knee, foot, reach, plant, palm, sole, sleeve }
  }
  const left = limb('L'), right = limb('R')
  const inseam = frame ? position(bind(left.thigh)).distanceTo(position(bind(left.knee)))
    + position(bind(left.knee)).distanceTo(position(bind(left.foot))) : undefined
  const cycling = illustrated ? cycleContacts(model, mini, inseam) : undefined
  const drape = bindDrape(hips, left.thigh, right.thigh)
  const morphs: ((blink: number, seated: number, both: number) => void)[] = []
  model.traverse(node => {
    if (!(node instanceof SkinnedMesh)) return
    node.frustumCulled = false
    const weights = node.morphTargetInfluences
    if (!weights) return
    for (const [key, i] of Object.entries(node.morphTargetDictionary ?? {})) {
      if (/blink/i.test(key)) morphs.push(blink => { weights[i] = blink })
      if (key === 'seat') morphs.push((_, seat, both) => { weights[i] = seat * (.36 + .49 * both) })
    }
  })

  // The two skirts have front, side and rear cloth bones in addition
  // to a 'seat' shape key. Carry over the hem offsets from their Sit pose
  // without transferring any body translations or an animation clip.
  for (const sign of [-1, 1]) {
    const suffix = sign < 0 ? 'r' : 'l'
    for (const [part, x, y, z, turn] of [
      ['b', -.0525, -.0136, -.1048, -.005],
      ['e', -.0383, 0, -.0603, -.79],
      ['f', -.0053, -.0014, -.0107, -.005],
    ] as const) {
      const panel = model.getObjectByName('skirt_' + part + '_' + suffix)
      if (!panel) continue
      const offset = new Vector3(sign * x, y, z)
      const start = panel.position.clone()
      const rotation = panel.quaternion.clone()
      const folded = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), sign * turn)
      const axis = new Vector3(.89, 0, -sign * .45).normalize()
      const lift = new Quaternion()
      // A pedal stroke raises one knee at a time. Lift only its front
      // panel and let the rear hem fall instead of flipping over the seat.
      morphs.push((_, seat, both) => {
        const knee = bend(sign > 0 ? 'L' : 'R')
        const other = bend(sign > 0 ? 'R' : 'L')
        const raised = MathUtils.smoothstep(knee, .3, .85)
        const stride = raised * MathUtils.smoothstep(knee - other, 0, .72)
        panel.position.lerpVectors(start, offset, seat)
        panel.quaternion.slerpQuaternions(rotation, folded, part === 'e' ? seat * (.6 + .4 * both) : seat)
        if (part === 'b') panel.position.z += .026 * both
        if (part === 'e') panel.position.x += .028 * sign * raised * (1 - both)
        const angle = part === 'b' ? .4 * seat * (1 - both)
          : part === 'f' ? -.21 * stride - .05 * raised * both : -.11 * stride
        panel.quaternion.premultiply(lift.setFromAxisAngle(axis, angle))
      })
    }
  }

  const sourceHips = source.get('hips')!
  // The GLB inverse binds are in its pre-normalized design space. The
  // student.glb reference clip places the driver pelvis at 0.9381 metres.
  const rest = new Vector3(0, .9381, 0)
  const seatHeight = position(bind(hips)).y
  const origin = model.position.clone()
  const forward = new Vector3()
  const bend = (side: 'L' | 'R') => {
    const q = source.get('thigh_' + side)!.q
    return forward.set(0, 1, 0).applyQuaternion(q).z
  }
  function sync(blink = 0, mount?: CycleMount) {
    for (const step of steps) step()
    const l = bend('L'), r = bend('R')
    const riding = cycling && (mount?.kind === 'bike' || mount?.kind === 'scooter')
    // The run clip briefly raises both knees. Treating that as a chair
    // moves the short pelvis up by almost a quarter metre every stride.
    const bendMean = (l + r) * .5
    const seated = riding ? 1 : cycling ? MathUtils.smoothstep(bendMean, .61, .78)
      : MathUtils.smoothstep(bendMean, .4, .61)
    const both = MathUtils.smoothstep(Math.min(l, r), .25, .95)
    for (const morph of morphs) morph(blink, seated, both)
    model.position.copy(sourceHips.joint.position).sub(rest).multiply(driver.scale).add(origin)
    // Preserve the seat pivot on bikes and chairs; plant the soles only
    // near the ground to leave the knees free to tuck in airborne poses.
    model.position.y += seated * (rest.y * driver.scale.y - seatHeight * model.scale.y)
    if (riding) {
      // Keep a little movement in the outside elbow at full lock. The
      // free-roaming bike driver already includes this forward lean.
      if (mount.kind === 'scooter' || mount.offsetY !== undefined) {
        const lean = .48 * Math.abs(mount.steer)
        spine.rotateX(lean)
        neck.rotateX(-lean)
      }
      model.position.y -= .011
    }
    const contacts = cycling?.apply(mount)
    left.sleeve?.(1 - seated)
    right.sleeve?.(1 - seated)
    left.reach(seated, contacts?.left.palm, left.palm)
    right.reach(seated, contacts?.right.palm, right.palm)
    if (contacts) {
      left.plant!(1, contacts.left.sole, left.sole)
      right.plant!(1, contacts.right.sole, right.sole)
    }
    drape?.()
    model.updateWorldMatrix(true, true)
    if (model.parent) inverse.copy(model.parent.matrixWorld).invert()
    else inverse.identity()
    const floor = ground(inverse) - origin.y
    if (floor < .16) {
      model.position.y -= floor * (1 - MathUtils.smoothstep(floor, .07, .16)) * (1 - seated)
    }
  }
  // Walking clips lack an eyelid track. Only the live animation advances this
  // clock. Paused scenes and stills never depend on wall time or a random seed.
  let time = 0
  function animate(dt: number, mount?: CycleMount) {
    if (!cycling) return sync(0, mount)
    time += Math.max(0, dt)
    const t = (time + .26 * Math.sin(time * .73) + 1.42) % 4.77
    const blink = MathUtils.smoothstep(t, 4.52, 4.61) * (1 - MathUtils.smoothstep(t, 4.64, 4.77))
    sync(blink, mount)
  }
  return { sync, animate, head, left, right, mini, frame, illustrated: !!cycling, dispose: () => cycling?.dispose(),
    faceCenter: (out: Vector3) => head.localToWorld(out.copy(eye)) }
}

export function fitGuest(scene:Object3D) {
  scene.traverse(node=>{
    if (node instanceof Mesh) {
      node.castShadow = node.receiveShadow = true
      node.frustumCulled = false
      // Thin hair cards need both sides and a soft highlight under studio lights.
      for (const m of [node.material].flat()) {
        if (m.name !== 'Hair' || !m.alphaTest) continue
        m.side = DoubleSide
        m.alphaToCoverage = true
        m.alphaTest = .23
        m.metalness = .02
        m.roughness = .76
        m.specularIntensity = .24
        m.normalScale?.setScalar(.18)
      }
    }
  })
  return {scene,bindGuestRig}
}
