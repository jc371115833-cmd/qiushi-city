import { MathUtils } from 'three'
import { WALK, jumpRise } from './walking.ts'

// Yuquan's on-foot impulse and gravity (metres, seconds). The walker root
// stays on the walkable surface for wall, ramp and basement collision tests.
const { gravity, jumpImpulse: impulse, settle } = WALK
const clearance = 0.63

// Driven by physical time and vertical velocity, independent of stride cadence.
// Extend before contact and keep the legs extended throughout a long fall.
export function jumpTuck(air, vy) {
  return MathUtils.smoothstep(air, 0, 0.32) * (1 - MathUtils.smoothstep(-vy, 0, impulse * 0.95))
}

export function createJump() {
  let y, vy, air, recovery, lift
  function reset() {
    y = null
    vy = air = recovery = lift = 0
  }
  reset()
  // The landing animation still blocks a second jump. Keep the touch
  // control in sync even when opening a dialog pauses the recovery timer.
  const ready = () => y === null && recovery === 0
  function launch(floor, indoors) {
    if (!ready()) return false
    y = floor
    vy = indoors ? Math.sqrt(2 * gravity * clearance) : impulse
    return true
  }
  function step(dt, floor, indoors) {
    if (y === null) {
      recovery = recovery > dt + 1e-9 ? recovery - dt : 0
      return
    }
    // Keep the trajectory in world space, even on stairs. A low lintel
    // stops ascent when running in from a higher outdoor jump.
    air += dt
    y += jumpRise(vy, dt)
    vy -= gravity * dt
    if (indoors && y > floor + clearance) {
      y = floor + clearance
      vy = Math.min(0, vy)
    }
    lift = Math.max(0, y - floor)
    if (lift === 0) {
      reset()
      recovery = settle
    }
  }
  return {
    launch,
    step,
    reset,
    get ready() {
      return ready()
    },
    get airborne() {
      return y !== null
    },
    get lift() {
      return lift
    },
    get tuck() {
      return jumpTuck(air, vy) * MathUtils.smoothstep(lift, 0, 0.48)
    },
    get airborneBlend() {
      return y === null ? MathUtils.smoothstep(recovery, 0, settle) : MathUtils.smoothstep(air, 0, 0.16)
    },
    get compression() {
      return recovery === settle ? 0 : Math.sin((recovery / settle) * Math.PI) ** 2
    },
  }
}

// Blend the actual student rig from the active stride into a split-leg jump.
// Flex the hips and knees together on landing, preserving the ankle angle.
export function createJumpPose(model) {
  const bones = {}
  const saved = new Map()
  const limbs = ['thigh', 'calf', 'foot', 'upperarm', 'forearm']
  for (const name of ['hips', 'spine', 'neck', ...limbs.flatMap((part) => [part + '_L', part + '_R'])]) {
    const bone = model.getObjectByName(name)
    saved.set(bone, bone.quaternion.clone())
    bones[name] = bone
  }
  let height
  function reset() {
    if (height === undefined) return
    for (const [bone, q] of saved) bone.quaternion.copy(q)
    bones.hips.position.y = height
    height = undefined
  }
  function apply(lift, tuck, compression, stride = 0, airborneBlend = 0) {
    // Keep a forward foot and the opposite arm ready to resume the stride.
    const reach = stride * airborneBlend * (1 - tuck)
    if (!lift && !compression && !reach) return
    for (const [bone, q] of saved) q.copy(bone.quaternion)
    height = bones.hips.position.y
    const bend = 0.32 * compression
    const drop = 0.81 * (Math.cos(0.16) - Math.cos(0.16 + bend))
    bones.hips.position.y += lift / model.scale.y - drop
    bones.spine.rotateX(0.13 * tuck + 0.15 * compression + 0.1 * reach)
    bones.neck.rotateX(-0.1 * tuck - 0.1 * compression - 0.07 * reach)
    bones.thigh_R.rotateX((0.8 + 0.1 * stride) * tuck + bend + 0.16 * reach)
    bones.calf_R.rotateX(-(1.09 + 0.13 * stride) * tuck - 2 * bend)
    bones.foot_R.rotateX((0.16 - 0.13 * stride) * tuck + bend - 0.16 * reach)
    bones.thigh_L.rotateX((0.02 - 0.17 * stride) * tuck + bend - 0.23 * reach)
    bones.calf_L.rotateX(-0.82 * tuck - 2 * bend - 0.12 * reach)
    bones.foot_L.rotateX((0.17 + 0.15 * stride) * tuck + bend + 0.05 * reach)
    // Counter-swing the arm opposite the raised knee to balance the torso.
    bones.upperarm_L.rotateZ(0.15 * tuck).rotateX((0.69 + 0.09 * stride) * tuck + 0.24 * compression + 0.28 * reach)
    bones.forearm_L.rotateX(0.52 * tuck + 0.22 * reach)
    bones.upperarm_R.rotateZ(-0.19 * tuck).rotateX((-0.4 - 0.12 * stride) * tuck + 0.24 * compression - 0.24 * reach)
    bones.forearm_R.rotateX(0.38 * tuck + 0.22 * reach)
  }
  return { reset, apply }
}
