import { Euler, MathUtils, Matrix4, Quaternion, Vector3 } from 'three'
import { crank, handlebar } from '../vehicles/cycleFit.ts'

// Bike and kayak targets are expressed in the rider's frame (+Z forward).
// Both overlays run after the walk mixer and restore the original pose.
export function createRiderRig(root) {
  const bones = new Map()
  root.traverse((o) => {
    // The kayak is bound lazily. A costume mounted after the driver can
    // have its own "head" bone, which must never replace the driver's.
    if (o.isBone && !bones.has(o.name)) bones.set(o.name, o)
  })
  const hips = bones.get('hips')
  const bag = root.getObjectByName('Daypack')
  let previousBagHeight, bagVisible
  let scale = 1
  for (let p = hips.parent; p && p !== root; p = p.parent) scale *= p.scale.y
  const saved = new Map(),
    base = new Vector3()
  const x = new Vector3(),
    y = new Vector3(),
    z = new Vector3(),
    matrix = new Matrix4()
  const rotation = new Quaternion(),
    frame = new Quaternion(),
    euler = new Euler()
  const from = new Vector3(),
    axis = new Vector3(),
    bend = new Vector3()
  let active = false
  function reset() {
    if (!active) return
    for (const [bone, q] of saved) bone.quaternion.copy(q)
    hips.position.copy(base)
    if (bag) {
      bag.position.y = previousBagHeight
      bag.visible = bagVisible
    }
    active = false
  }
  function start(x, y, z) {
    if (active) reset()
    active = true
    for (const [bone, q] of saved) q.copy(bone.quaternion)
    base.copy(hips.position)
    hips.position.set(x, y, z).divideScalar(scale)
    if (bag) {
      previousBagHeight = bag.position.y
      bagVisible = bag.visible
    }
  }
  function save(bone) {
    if (!saved.has(bone)) saved.set(bone, bone.quaternion.clone())
  }
  function orient(bone, q) {
    save(bone)
    frame.identity()
    for (let p = bone.parent; p && p !== root; p = p.parent) frame.premultiply(p.quaternion)
    bone.quaternion.copy(frame.invert().multiply(q))
  }
  function aim(bone, direction, xHint) {
    y.copy(direction).normalize()
    z.crossVectors(xHint, y).normalize()
    x.crossVectors(y, z)
    orient(bone, rotation.setFromRotationMatrix(matrix.makeBasis(x, y, z)))
  }
  function torso(name, pitch, yaw, roll) {
    orient(bones.get(name), rotation.setFromEuler(euler.set(pitch, yaw, roll, 'YXZ')))
  }

  // In the student rig each upper and lower segment extends along local Y.
  // Intersect the two reachable spheres in the plane specified by the bend hint.
  function reach(upper, lower, end, goal, pole, xHint) {
    from.copy(upper.position)
    for (let p = upper.parent; p && p !== root; p = p.parent)
      from.multiply(p.scale).applyQuaternion(p.quaternion).add(p.position)
    axis.subVectors(goal, from)
    const a = lower.position.length() * scale,
      b = end.position.length() * scale
    const d = Math.min(axis.length(), a + b - 0.00001)
    axis.normalize()
    bend.copy(pole).addScaledVector(axis, -pole.dot(axis)).normalize()
    const along = (a * a - b * b + d * d) / (2 * d)
    bend.multiplyScalar(Math.sqrt(Math.max(0, a * a - along * along))).addScaledVector(axis, along)
    aim(upper, bend, xHint)
    aim(lower, axis.multiplyScalar(d).sub(bend), xHint)
  }

  function grasp(s, suffix) {
    for (const finger of ['index', 'middle', 'ring', 'pinky', 'thumb']) {
      for (let j = 1; j <= 3; j++) {
        const bone = bones.get(finger + '_0' + j + suffix)
        save(bone)
        if (finger === 'thumb') {
          bone.rotateX(-0.22)
          if (j === 1) bone.rotateZ(s * 0.6)
        } else bone.rotateX(j === 1 ? -0.97 : j === 2 ? -1.02 : -0.53)
      }
    }
  }
  return { bones, bag, start, reset, torso, reach, aim, grasp }
}

export function createCyclist(root) {
  const { bones, bag, start, reset, torso, reach, aim, grasp } = createRiderRig(root)
  const target = new Vector3(),
    hint = new Vector3(),
    side = new Vector3()
  // Aim the ball of the shoe at the support point. A board rider's feet
  // turn across the deck while the cyclist flexes an ankle on each stroke.
  function foot(s, suffix, x, y, z, yaw, tilt) {
    const c = Math.cos(yaw), t = Math.sin(yaw)
    const ankle = bones.get('foot' + suffix)
    const offset = 0.128 - 0.072 * tilt
    target.set(x - offset * t, y + 0.093 + 0.161 * tilt, z - offset * c)
    reach(
      bones.get('thigh' + suffix),
      bones.get('calf' + suffix),
      ankle,
      target,
      hint.set(t + 0.165 * s * c, 0, c - 0.165 * s * t),
      side.set(-c, 0, t),
    )
    const toe = Math.cos(0.42 + tilt)
    aim(
      ankle,
      hint.set(0.028 * s * c + toe * t, -Math.sin(0.42 + tilt), toe * c - 0.028 * s * t),
      side.set(-0.96 * c - 0.08 * s * t, -0.263 * s, 0.96 * t - 0.08 * s * c),
    )
    aim(bones.get('toe' + suffix), hint.set(t + 0.03 * s * c, -0.05 - tilt, c - 0.03 * s * t),
      side.set(-0.364 * c, -0.931 * s, 0.364 * t))
  }

  function grip(s, suffix, steer, bar) {
    const c = Math.cos(steer),
      t = Math.sin(steer)
    const hand = bones.get('hand' + suffix)
    const x = s * bar.gripX, z = bar.gripZ - 0.072
    target.set(x * c + z * t, bar.gripY + 0.04, bar.pivot + z * c - x * t)
    reach(
      bones.get('upperarm' + suffix),
      bones.get('forearm' + suffix),
      hand,
      target,
      hint.set(0.57 * s, -0.61, -1),
      side.set(-1, 0, 0),
    )
    aim(hand, hint.set(t, -0.12, c), side.set(0, -s, 0))
    grasp(s, suffix)
  }

  function pedal(s, suffix, phase) {
    const c = Math.cos(phase) * s, t = Math.sin(phase) * s
    // Shorter legs pivot on the pedal toward the end of the downstroke.
    const length = bones.get('calf' + suffix).position.length() + bones.get('foot' + suffix).position.length()
    const extension = Math.max(0, .783 - length) / .128
    const tilt = .155 * c + .085 * t + extension * MathUtils.smoothstep(c, .54, .93)
    foot(s, suffix, crank.pedalX * s, crank.y - crank.radius * c, crank.z - crank.radius * t, 0, tilt)
  }

  function scooter(steer) {
    start(0, 0.898, -0.195)
    torso('hips', 0.1, 0, 0)
    torso('spine', 0.19, 0.15 * steer, 0)
    torso('spine1', 0.25, 0.25 * steer, 0)
    torso('chest', 0.32, 0.44 * steer, 0.06 * steer)
    torso('neck', 0.2, 0.63 * steer, 0)
    torso('head', 0.05, 0.8 * steer, 0)
    foot(1, '_L', 0.106, 0.306, 0.215, 0.06, 0)
    foot(-1, '_R', -0.106, 0.306, 0.215, -0.06, 0)
    grip(1, '_L', steer, handlebar.scooter)
    grip(-1, '_R', steer, handlebar.scooter)
  }

  function board(steer) {
    // Regular stance, left foot toward the nose. Turn the shoulders back
    // toward the road and use the arms to balance through the carve.
    const bank = -0.34 * steer
    start(0.045 * steer, 0.937 - 0.045 * Math.abs(steer), -0.008)
    torso('hips', 0.18, -1.22, bank)
    torso('spine', 0.21, -1.02, bank)
    torso('spine1', 0.23, -0.88, bank)
    torso('chest', 0.21, -0.76, bank)
    torso('neck', 0.13, -0.36, 0.5 * bank)
    torso('head', 0.07, 0.55 * steer, 0.24 * bank)
    foot(1, '_L', -0.036, 0.097, 0.238, -0.95, 0)
    foot(-1, '_R', -0.045, 0.097, -0.23, -1.52, 0)
    for (const s of [-1, 1]) {
      const suffix = s > 0 ? '_L' : '_R'
      aim(bones.get('upperarm' + suffix), hint.set(0.58 * s, -0.72 + s * bank, 0.56 * s), side.set(-1, 0, 0))
      aim(bones.get('forearm' + suffix), hint.set(0.5 * s - 0.21, -0.62 + s * bank, 0.53 * s + 0.2), side.set(-1, 0, 0))
      aim(bones.get('hand' + suffix), hint.set(0.39 * s - 0.14, -0.46, 0.48 * s), side.set(0, 1, 0))
    }
  }

  function apply(phase, steer, kind = 'bike') {
    if (kind === 'scooter') return scooter(steer)
    if (kind === 'board') return board(steer)
    const sway = Math.sin(phase) * 0.023
    start(sway * 0.22, 1.004 - 0.003 * Math.cos(2 * phase), -0.242)
    if (bag) bag.position.y -= 0.012
    torso('hips', 0.2, sway, 0.5 * sway)
    const lean = 0.38 * Math.abs(steer)
    torso('spine', 0.48 + lean, 0.11 * steer, 0.5 * sway)
    torso('spine1', 0.54 + lean, 0.21 * steer, 0.95 * sway)
    torso('chest', 0.58 + lean, 0.41 * steer, 1.25 * sway + 0.09 * steer)
    torso('neck', 0.33 + lean * 0.4, 0.63 * steer, 0.78 * sway)
    torso('head', 0.094, 0.8 * steer, 0.3 * sway)
    pedal(1, '_L', phase)
    pedal(-1, '_R', phase)
    grip(1, '_L', steer, handlebar.bike)
    grip(-1, '_R', steer, handlebar.bike)
  }
  return { reset, apply }
}
