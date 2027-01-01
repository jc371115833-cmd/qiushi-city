import { solidAt } from '../physics/levels.js'
import * as THREE from 'three'
import { animateGuest, guestRigOf } from './guests.ts'
import { syncHazumi } from './hazumi.ts'
import { updatePortrait } from './faces.js'
import { createShootingPose } from './shooting.js'
import { createCyclist } from './cycling.js'
import { ridingBank } from '../vehicles/cycleFit.ts'
import { walkingBuild } from './physique.ts'
import { createGesture } from './gestures.js'
import { createJumpPose } from '../physics/jump.js'
import { loadStudentModel } from './studentModel.ts'

// Test a circular footprint in the obstacle's local XZ plane. The nearest-point
// normal rounds off corners and keeps the tangential part of each step.
function separate(p, box, radius) {
  const dx = p.x - box.x,
    dz = p.z - box.z
  const hw = box.w * 0.5,
    hd = box.d * 0.5
  const reach = hw + hd + radius
  if (Math.abs(dx) >= reach || Math.abs(dz) >= reach) return false

  const c = box.rot ? Math.cos(box.rot) : 1
  const s = box.rot ? Math.sin(box.rot) : 0
  const x = dx * c - dz * s,
    z = dz * c + dx * s
  const ox = Math.abs(x) - hw,
    oz = Math.abs(z) - hd
  if (ox >= radius || oz >= radius) return false

  let pushX = 0,
    pushZ = 0
  if (ox > 0 && oz > 0) {
    const distance = Math.hypot(ox, oz)
    if (distance >= radius) return false
    const scale = (radius - distance) / distance
    pushX = Math.sign(x) * ox * scale
    pushZ = Math.sign(z) * oz * scale
  } else if (ox > oz) {
    pushX = (x < 0 ? -1 : 1) * (radius - ox)
  } else {
    pushZ = (z < 0 ? -1 : 1) * (radius - oz)
  }
  p.x += c * pushX + s * pushZ
  p.z += c * pushZ - s * pushX
  return Math.abs(pushX) + Math.abs(pushZ) > 1e-7
}

export function moveWithCollisions(position, dx, dz, colliders, radius = 0.38) {
  // Even a thin fence must not be crossed during a dropped frame.
  const solid = solidAt(colliders, position)
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / Math.max(0.01, radius * 0.6)))
  for (let i = 0; i < steps; i++) {
    position.x += dx / steps
    position.z += dz / steps
    for (let pass = 0; pass < 4; pass++) {
      let corrected = false
      for (const box of colliders) {
        if (solid(box) && separate(position, box, radius)) corrected = true
      }
      if (!corrected) break
    }
  }
  return position
}

function contactShadow() {
  const geometry = new THREE.PlaneGeometry(0.94, 0.88, 14, 14)
  const uv = geometry.attributes.uv
  const colors = []
  for (let i = 0; i < uv.count; i++) {
    const r = Math.hypot(uv.getX(i) - 0.5, uv.getY(i) - 0.5)
    colors.push(0.012, 0.016, 0.021, 0.39 * Math.max(0, 1 - 4 * r * r) ** 3)
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4))
  geometry.rotateX(-Math.PI / 2)
  const material = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
  })
  const shadow = new THREE.Mesh(geometry, material)
  shadow.position.set(0, 0.012, 0.04)
  return shadow
}

// Distances travelled during the full left-to-left cycles in student.glb.
// The shared model scale is applied before the per-person proportions.
export const MODEL_SCALE = 0.98
export function strideLength(running) {
  return MODEL_SCALE * THREE.MathUtils.lerp(1.58, 3.32, running)
}

// Each rig owns its phase. Feed actual ground speed in metres per second.
export function createGait() {
  const { damp, smoothstep } = THREE.MathUtils
  const state = { motion: 0, running: 0, phase: 0, still: 0 }
  function step(speed, dt) {
    state.motion = damp(state.motion, smoothstep(speed, 0.04, 1.05), 15, dt)
    state.running = damp(state.running, smoothstep(speed, 2.05, 3.8), 12, dt)
    state.still = speed > 0.04 ? 0 : (state.still + dt) % 18
    let { motion, running, phase, still } = state
    // Both gaits start at the same heel strike. Speed controls the distance
    // travelled, even when a wall or a tight turn interrupts the movement.
    if (still > 0.4 && motion < 0.003) phase = (Math.round(phase * 2) * 0.5) % 1
    // Lengthen the stride before increasing cadence at sprint speeds. The
    // boost is intentionally faster than human running, so cap the animation.
    const cadence = 1.76 + 0.34 * smoothstep(speed, 5.3, 8.2) + 0.28 * smoothstep(speed, 8.2, 15.5)
    phase = (phase + dt * Math.min(cadence, speed / strideLength(running))) % 1
    state.phase = phase
    return state
  }
  return { step }
}

// Blending two valid poses can straighten the knee enough to put the sole
// underground. Re-bend that leg while preserving the foot angle and hip height.
export function footPlant(model, side) {
  const skin = model.getObjectByName('casual-walker')
  const sole = skin.userData.soles?.[side] ?? []
  const bones = ['thigh', 'calf', 'foot'].map((name) => model.getObjectByName(name + side))
  const saved = bones.map(() => new THREE.Quaternion())
  const [hip, knee, ankle] = bones
  const [upper, lower, axis, bend, target] = Array.from({ length: 5 }, () => new THREE.Vector3())
  const [parentQ, upperQ, lowerQ, footQ, delta] = Array.from({ length: 5 }, () => new THREE.Quaternion())
  let applied = false

  function restore() {
    if (applied) bones.forEach((bone, i) => bone.quaternion.copy(saved[i]))
    applied = false
  }
  function solve() {
    let low = 0
    for (const i of sole) low = Math.min(low, skin.getVertexPosition(i, target).y)
    if (low >= -0.001) return
    applied = true
    bones.forEach((bone, i) => saved[i].copy(bone.quaternion))
    upper.setFromMatrixPosition(knee.matrixWorld).sub(target.setFromMatrixPosition(hip.matrixWorld))
    lower.setFromMatrixPosition(ankle.matrixWorld).sub(target.setFromMatrixPosition(knee.matrixWorld))
    axis.addVectors(upper, lower)
    axis.y -= MODEL_SCALE * low
    const distance = axis.length()
    axis.normalize()
    bend.copy(upper).addScaledVector(axis, -upper.dot(axis)).normalize()
    const along = (upper.lengthSq() - lower.lengthSq() + distance ** 2) / (2 * distance)
    const rise = Math.sqrt(Math.max(0, upper.lengthSq() - along ** 2))

    hip.parent.getWorldQuaternion(parentQ)
    hip.getWorldQuaternion(upperQ)
    knee.getWorldQuaternion(lowerQ)
    ankle.getWorldQuaternion(footQ)
    target.copy(axis).multiplyScalar(along).addScaledVector(bend, rise)
    upperQ.premultiply(delta.setFromUnitVectors(upper.normalize(), target.normalize()))
    target
      .copy(axis)
      .multiplyScalar(distance - along)
      .addScaledVector(bend, -rise)
    lowerQ.premultiply(delta.setFromUnitVectors(lower.normalize(), target.normalize()))
    hip.quaternion.copy(parentQ.invert().multiply(upperQ))
    knee.quaternion.copy(upperQ.invert().multiply(lowerQ))
    ankle.quaternion.copy(lowerQ.invert().multiply(footQ))
  }
  return { restore, solve }
}

// First-person gestures use the same skinned arms as the full character.
// Keep the head and backpack out of the camera, including when looking down.
export function firstPersonLimbs(root, scene, pattern) {
  const body = root.getObjectByName('casual-walker')
  const limbs = body.skeleton.bones.map(b => pattern.test(b.name))
  // The illustrated outfits and the original suit have different index sets.
  // Keep only the limbs in both submeshes, retaining the fabric/skin groups.
  function mirror() {
    let mesh, sourceIndex
    return source => {
      if (!source) {
        if (mesh) mesh.visible = false
        return
      }
      if (!mesh) {
        mesh = new THREE.SkinnedMesh(new THREE.BufferGeometry(), source.material)
        mesh.bind(body.skeleton, body.bindMatrix)
        mesh.matrixAutoUpdate = false
        mesh.frustumCulled = false
        scene.add(mesh)
      }
      const { index, attributes, groups } = source.geometry
      const geo = mesh.geometry
      if (sourceIndex !== index) {
        const { skinIndex, skinWeight } = attributes
        const mask = new Uint8Array(skinIndex.count)
        for (let i = 0; i < mask.length; ++i) {
          let joint = 0
          for (let j = 1; j < 4; ++j)
            if (skinWeight.getComponent(i, j) > skinWeight.getComponent(i, joint)) joint = j
          if (limbs[skinIndex.getComponent(i, joint)]) mask[i] = 1
        }
        const indices = []
        geo.clearGroups()
        for (const { start, count, materialIndex } of groups.length ? groups : [{ start: 0, count: index.count }]) {
          const begin = indices.length
          for (let i = start; i < start + count; i += 3) {
            const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2)
            if (mask[a] && mask[b] && mask[c]) indices.push(a, b, c)
          }
          if (groups.length && begin < indices.length) geo.addGroup(begin, indices.length - begin, materialIndex)
        }
        geo.setIndex(indices)
        sourceIndex = index
      }
      Object.assign(geo.attributes, attributes)
      mesh.visible = true
      mesh.material = source.material
      mesh.matrix.copy(source.matrixWorld)
      mesh.matrixWorldNeedsUpdate = true
    }
  }
  const base = mirror(), wardrobe = mirror()
  return enabled => {
    if (enabled) root.updateMatrixWorld(true)
    const layer = enabled && body.getObjectByName('Campus wardrobe')
    base(enabled && body)
    wardrobe(layer?.visible && layer)
  }
}

// Upper arms would expose a cut shoulder in front of the seated camera.
// Both masks reuse the same skeleton and attributes. Only one draws.
export function firstPersonArms(root, scene) {
  let sleeves, grips
  return (hands, kind) => {
    const riding = hands && (kind === 'bike' || kind === 'scooter')
    if (riding && !grips)
      grips = firstPersonLimbs(root, scene, /^(forearm|hand|thumb|index|middle|ring|pinky)/)
    if (hands && !riding && !sleeves)
      sleeves = firstPersonLimbs(root, scene, /^(upperarm|forearm|hand|thumb|index|middle|ring|pinky)/)
    grips?.(riding)
    sleeves?.(hands && !riding)
  }
}

export function createWalker(scene, createPaddler) {
  const root = new THREE.Group()
  root.name = '校园访客'
  const contact = contactShadow()
  const clips = {}
  scene.add(root)
  let driver, build, createStudent, mixer, idle, walk, run, look, spine, left, right, gesture, cyclist, legs, shooter, paddler, jumper
  const arms = firstPersonArms(root, scene)
  const steps = createGait()
  let glance = 0,
    bank = 0,
    lastHeading
  const ready = loadStudentModel().then(({ create, animations }) => {
    createStudent = create
    const model = create()
    for (const clip of animations) clips[clip.name] = clip
    driver = model
    model.scale.setScalar(MODEL_SCALE)
    spine = model.getObjectByName('spine')
    build = walkingBuild(model)
    left = footPlant(model, '_L')
    right = footPlant(model, '_R')
    root.add(model, contact)
    gesture = createGesture(root)
    jumper = createJumpPose(model)
    cyclist = createCyclist(root)
    shooter = createShootingPose(root)
    mixer = new THREE.AnimationMixer(model)
    const clip = (name) =>
      mixer.clipAction(THREE.AnimationClip.findByName(animations, name)).setEffectiveWeight(0).play()
    idle = clip('idle').setEffectiveWeight(1)
    walk = clip('walk')
    run = clip('run')
    look = clip('look_around')
    idle.paused = walk.paused = run.paused = look.paused = true
    mixer.update(0)
  })

  function update(dt, speed, heading, firstPerson, action, bike, ball, kayak, leap) {
    root.visible = !firstPerson
    const lean = ridingBank(bike)
    root.rotation.set(0, Math.PI - heading, lean, 'YXZ')
    if (!mixer) return
    contact.visible = !kayak
    contact.rotation.z = -lean

    const { damp, smoothstep, clamp } = THREE.MathUtils
    const tuck = leap?.tuck ?? 0
    const compression = action || bike || ball || kayak ? 0 : leap?.compression ?? 0
    const gait = 1 - Math.max(smoothstep(tuck, 0, 0.68), compression)
    const deckHeight = bike?.cycle?.lift ?? 0
    contact.position.y = 0.012 - deckHeight
    contact.material.opacity = 1 - 0.72 * smoothstep(deckHeight || leap?.lift || 0, 0, 1.15)
    const { motion, running, phase, still } = steps.step(speed, dt)
    contact.scale.z = 1 + 0.4 * motion
    const attention = smoothstep(still, 4, 5.5) * (1 - smoothstep(still, 11, 13))
    glance = damp(glance, attention, 6, dt)
    look.time = idle.time = (idle.time + dt) % idle.getClip().duration
    idle.setEffectiveWeight(1 - gait + gait * (1 - motion) * (1 - glance))
    look.setEffectiveWeight(gait * (1 - motion) * glance)
    walk.setEffectiveWeight(gait * motion * (1 - running))
    run.setEffectiveWeight(gait * motion * running)

    walk.time = phase * walk.getClip().duration
    run.time = phase * run.getClip().duration
    // Bank only the torso, so a turn doesn't tilt the supporting foot.
    const delta = heading - (lastHeading ?? heading)
    const turn = Math.atan2(Math.sin(delta), Math.cos(delta)) / Math.max(dt, 0.001)
    lastHeading = heading
    paddler?.reset()
    shooter.reset()
    cyclist.reset()
    gesture.reset()
    left.restore()
    right.restore()
    jumper.reset()
    build.restore()
    spine.rotateZ(-bank)
    mixer.update(dt)
    build.apply(motion, running, phase, !(action || bike || ball || kayak || leap?.airborne))
    bank = damp(bank, clamp(turn, -5, 5) * motion * (0.008 + 0.019 * running), 10, dt)
    spine.rotateZ(bank)
    jumper.apply(leap?.lift ?? 0, tuck, compression)
    if (!firstPerson && (compression || (motion > 0.005 && motion < 0.995) || (running > 0.005 && running < 0.995))) {
      root.updateMatrixWorld(true)
      left.solve()
      right.solve()
    }
    updatePortrait(root, dt, action?.kind === 'wave')
    if (action) gesture.apply(action.kind, action.time, firstPerson, !!action.posing)
    if (bike) cyclist.apply(bike.phase, bike.steer, bike.kind)
    if (ball) shooter.apply(ball)
    const paddlingRig = kayak && !firstPerson && guestRigOf(root)
    if (kayak) {
      paddler ??= createPaddler(root, scene)
      paddler.apply(kayak, firstPerson, paddlingRig?.mini)
    }
    if (root.visible) {
      syncHazumi(driver)
      animateGuest(root, dt, bike)
      if (paddlingRig?.illustrated) paddler.fitGuest(paddlingRig)
    }
    const hands = !!(firstPerson && (action || bike || ball || kayak || leap?.airborne))
    arms(hands, bike?.kind)
    const showLegs = !!(firstPerson && (action?.kind === 'kick' || bike?.kind === 'board' || kayak || leap?.airborne))
    if (showLegs && !legs) legs = firstPersonLimbs(root, scene, /^(thigh|calf|foot|toe)/)
    legs?.(showLegs)
  }
  // Spawn bystanders from the neutral GLB. A live player may already be
  // wearing a second rig or have a hidden costume during armour assembly.
  function clone() {
    const model = createStudent()
    model.scale.setScalar(MODEL_SCALE)
    const shadow = contact.clone()
    shadow.visible = true
    shadow.rotation.z = 0
    shadow.material = contact.material.clone()
    shadow.material.opacity = 1
    shadow.position.y = 0.012
    return new THREE.Group().add(model, shadow)
  }
  return { root, update, ready, clips, clone }
}
