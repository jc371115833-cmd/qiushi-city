import { Bone, Float32BufferAttribute, MathUtils, Matrix4, Mesh, Quaternion, Skeleton, SkinnedMesh, Uint16BufferAttribute, Vector3 } from 'three'

const v = (x, y, z) => new Vector3(x, y, z)
const forwardAxis = v(0, 0, 1)
const turnPalm = new Quaternion(0, 0, 1, 0)
const { smoothstep, clamp } = MathUtils

// Hazumi.glb has one common bind space (metres, facing +Z), but only
// facial shape keys. Keep rigid pieces and their morph targets intact.
// Bind the bending clothing and limbs to a shared, actor-local skeleton.
export function bindHazumi(root, source) {
  const bones = [], rigid = [], geometry = []
  const tmp = v(), axis = v(), q = new Quaternion()
  const stretch = new Matrix4()
  const joint = () => {
    const node = new Bone()
    node.matrixAutoUpdate = false
    node.name = 'HazumiJoint' + bones.length
    root.add(node)
    return bones.push(node) - 1
  }
  // Sample only the relevant local transforms, including any intermediate
  // vertebrae. The actor's parent scale, position and yaw cancel exactly.
  const tracks = new Map()
  function track(node) {
    if (node === source) return null
    if (tracks.has(node)) return tracks.get(node)
    const parent = track(node.parent)
    const sample = { node, parent, p: v(), q: new Quaternion() }
    tracks.set(node, sample)
    return sample
  }
  const from = name => track(source.getObjectByName(name))
  const hips = from('hips'), chest = from('chest'), head = from('head')
  const torso = joint(), face = joint()
  const hipOrigin = v(0, .875, 0), chin = v(0, 1.409, 0)
  const limbs = [-1, 1].map(sign => {
    const suffix = sign < 0 ? '_R' : '_L'
    const read = name => from(name + suffix)
    const ankle = v(sign * .108, .083, -.055)
    const sole = ['BootSole', 'BootHeel'].map(name => root.getObjectByName(name + suffix))
    // Use the actual sole profile as a support polygon for inclined feet.
    const profile = new Map()
    for (const piece of sole) piece.traverse(obj => {
      if (!obj.isMesh) return
      const a = obj.geometry.attributes.position
      for (let i = 0; i < a.count; ++i) {
        const z = a.getZ(i)
        const slot = Math.round(z * 2000)
        if (!profile.has(slot) || profile.get(slot).y > a.getY(i)) profile.set(slot, v(0, a.getY(i), z))
      }
    })
    return {
      sign, upper: read('upperarm'), lower: read('forearm'), hand: read('hand'),
      finger: read('middle_01'), knee: read('calf'), foot: read('foot'), toe: read('toe'),
      shoulder: v(sign * .115, 1.271, -.015), elbow: v(sign * .151, 1.08, -.018),
      wrist: v(sign * .215, .892, -.005), knuckle: v(sign * .226, .805, 0),
      hip: v(sign * .075, .87, .005), patella: v(sign * .088, .539, -.022),
      ankle, sole: Array.from(profile.values(), p => p.sub(ankle)),
      sleeve: joint(), forearm: joint(), palm: joint(), fingers: joint(),
      thigh: joint(), shin: joint(), boot: joint(), front: joint(), rear: joint(),
      start: v(), middle: v(), end: v(),
    }
  })
  for (const side of limbs) side.mantle = joint()
  const skeleton = new Skeleton(bones, bones.map(() => new Matrix4()))
  // The GLTF loader uses a Group for a multi-material part, a Mesh for
  // single-material parts. Preserve the hierarchy and primitive names.
  function skin(part, weights) {
    const meshes = []
    part.traverse(obj => { if (obj.isMesh) meshes.push(obj) })
    for (const obj of meshes) {
      const geo = obj.geometry.clone()
      const pos = geo.attributes.position
      const indices = [], values = []
      for (let i = 0; i < pos.count; ++i) {
        const [a, b, t, c = 0, u = 0] = weights(pos.getX(i), pos.getY(i), pos.getZ(i))
        indices.push(a, b, c, 0)
        values.push(1 - t - u, t, u, 0)
      }
      geo.setAttribute('skinIndex', new Uint16BufferAttribute(indices, 4))
      geo.setAttribute('skinWeight', new Float32BufferAttribute(values, 4))
      geometry.push(geo)
      const mesh = new SkinnedMesh(geo, obj.material)
      Mesh.prototype.copy.call(mesh, obj, false)
      mesh.geometry = geo
      mesh.bind(skeleton, new Matrix4())
      mesh.frustumCulled = false
      const parent = obj.parent
      parent.remove(obj)
      parent.add(mesh)
    }
  }
  function sleeve(x, y) {
    const arm = limbs[x > 0 ? 1 : 0]
    if (y < 1.16) return [arm.forearm, arm.sleeve, smoothstep(y, 1.018, 1.146)]
    const t = smoothstep(y, 1.222, 1.305) * (1 - smoothstep(Math.abs(x), .085, .145))
    return [arm.sleeve, torso, t]
  }
  for (const part of [...root.children]) {
    if (part.isBone) continue
    const name = part.name
    const side = limbs[name.endsWith('_L') ? 1 : 0]
    if (name.includes('Boot')) {
      // Only the shaft must follow the shin. The heel stays rigid.
      if (/^Boot(Heel|Sole)/.test(name)) rigid.push([part, side.boot])
      else skin(part, (_, y) => [side.boot, side.shin, smoothstep(y, .08, .214)])
    } else if (name.startsWith('Leg_')) {
      skin(part, (_, y) => [side.shin, side.thigh, smoothstep(y, .46, .603)])
    } else if (name.includes('Skirt')) {
      // One continuous skirt across both knees. Blend opposite panels
      // through the centre pleats, tapering to zero at the belt.
      skin(part, (x, y, z) => {
        const panel = z > 0 ? 'front' : 'rear'
        const w = (1 - smoothstep(y, .80, 1.019)) * smoothstep(Math.abs(z), .01, .142)
        const left = smoothstep(x, -.072, .072)
        return [torso, limbs[0][panel], w * (1 - left), limbs[1][panel], w * left]
      })
    } else if (/^(Cape|TrimCapeLetters|TrimWaxSeals|ArtMantleCreases|ArtEnvelopeSeam)$/.test(name)) {
      skin(part, (x, y) => {
        const sleeve = limbs[x > 0 ? 1 : 0]
        const weight = smoothstep(Math.abs(x), .035, .135) * (1 - smoothstep(y, 1.215, 1.32))
        return [torso, sleeve.mantle, weight]
      })
    } else if (name.includes('Sleeve')) skin(part, sleeve)
    else if (name === 'ArtUniformGlints') {
      skin(part, (x, y) => Math.abs(x) > .163 ? sleeve(x, y) : [torso, torso, 0])
    } else if (name.includes('Cuff')) rigid.push([part, side.forearm])
    else if (name.startsWith('Hand_')) {
      skin(part, (_, y) => [side.palm, side.fingers, 1 - smoothstep(y, .772, .827)])
    } else if (name === 'Neck') {
      skin(part, (_, y) => [torso, face, smoothstep(y, 1.36, 1.418)])
    } else if (/Hair|^Head|^Eye|^Lash|^Brow|^Iris|Ear|^Art(Blush|Nose|Lips|Oral|Glow|Mouth)/.test(name)) {
      rigid.push([part, face])
    } else rigid.push([part, torso])
  }
  for (const [part] of rigid) part.matrixAutoUpdate = false

  // A displacement maps a point in Hazumi's bind mesh to its animated
  // position. Segment length corrections act only along the bone, so
  // narrow wrists, boot width and the thickness of each knee are retained.
  function place(index, pivot, target, rotation) {
    const mat = bones[index].matrix
    mat.makeRotationFromQuaternion(rotation)
    mat.setPosition(tmp.copy(pivot).applyMatrix4(mat).negate().add(target))
  }
  const dir = v(), diff = v()
  function segment(index, a, b, start, end) {
    const ratio = dir.subVectors(end, start).length() / diff.subVectors(b, a).length()
    q.setFromUnitVectors(diff.normalize(), dir.normalize())
    const { x, y, z } = diff, k = ratio - 1
    stretch.set(
      1 + k*x*x, k*x*y, k*x*z, 0,
      k*y*x, 1 + k*y*y, k*y*z, 0,
      k*z*x, k*z*y, 1 + k*z*z, 0,
      0, 0, 0, 1
    )
    const mat = bones[index].matrix
    mat.makeRotationFromQuaternion(q).multiply(stretch)
    mat.setPosition(tmp.copy(a).applyMatrix4(mat).negate().add(start))
  }
  const pitch = new Quaternion(), up = v(0, 1, 0), right = v(1, 0, 0)
  function leg(side) {
    const { start, middle, end, ankle, hip, patella } = side
    // Toe axes include a small rest tilt in student.glb.
    axis.copy(up).applyQuaternion(side.toe.q)
    const tilt = Math.asin(clamp(-axis.y, -1, 1)) - .05
    const yaw = Math.atan2(axis.x, axis.z)
    q.setFromAxisAngle(up, yaw).multiply(pitch.setFromAxisAngle(right, tilt))
    end.copy(side.foot.p)
    let base = Infinity
    for (const p of side.sole) base = Math.min(base, tmp.copy(p).applyQuaternion(q).y)
    end.y = Math.max(end.y, -base + .00035)
    place(side.boot, ankle, end, q)
    middle.copy(side.knee.p)
    start.copy(hip).applyMatrix4(bones[torso].matrix)
    segment(side.thigh, hip, patella, start, middle)
    segment(side.shin, patella, ankle, middle, end)

    // Raise the hem over a bent thigh without rotating the belt or bag.
    const dx = middle.z - start.z
    const forward = Math.atan2(dx, start.y - middle.y)
    const lean = tmp.copy(up).applyQuaternion(chest.q).z
    for (const s of [-1, 1]) {
      // Riders lean forward at the waist. Counter-rotate the back pleats
      // so that they hang over the seat rather than sticking up behind it.
      const drape = s < 0 ? .82 * Math.max(0, lean) : 0
      const angle = clamp(s * (forward + lean - drape), 0, 1.9)
      q.copy(chest.q).multiply(pitch.setFromAxisAngle(right, -drape - s * angle * .58))
      place(s === 1 ? side.front : side.rear, hip, start, q)
    }
  }
  function arm(side) {
    const { start, middle, end, shoulder, elbow, wrist, sign } = side
    // Preserve this character's relaxed arm length. Reaching out for a
    // handlebar gradually gives priority to the actual prop socket.
    const sweep = Math.abs(side.hand.p.z - side.upper.p.z)
    const flex = Math.abs(side.finger.node.quaternion.x)
    const grip = smoothstep(flex, .31, .38) * smoothstep(sweep, .12, .21)
    start.copy(shoulder).applyMatrix4(bones[torso].matrix)
    middle.subVectors(side.lower.p, side.upper.p).setLength(.206).add(start)
    middle.x += sign * .029
    end.subVectors(side.hand.p, side.lower.p).setLength(.205).add(middle)
    end.x += sign * .042
    middle.lerp(side.lower.p, grip * .77)
    end.lerp(side.hand.p, grip)
    segment(side.sleeve, shoulder, elbow, start, middle)
    q.slerp(chest.q, .27)
    place(side.mantle, shoulder, start, q)
    segment(side.forearm, elbow, wrist, middle, end)
    q.copy(side.hand.q).multiply(turnPalm)
    place(side.palm, wrist, end, q)
    start.copy(side.knuckle).applyMatrix4(bones[side.palm].matrix)
    const curl = smoothstep(flex, .095, .39)
    pitch.setFromAxisAngle(forwardAxis, -sign * (1.5 * curl))
    q.multiply(pitch)
    place(side.fingers, side.knuckle, start, q)
  }
  function sync() {
    for (const { node, parent, p, q } of tracks.values()) {
      p.copy(node.position)
      q.copy(node.quaternion)
      if (parent) {
        p.applyQuaternion(parent.q).add(parent.p)
        q.premultiply(parent.q)
      }
    }
    place(torso, hipOrigin, hips.p, chest.q)
    const pivot = axis.copy(chin).applyMatrix4(bones[torso].matrix)
    place(face, chin, pivot, head.q)
    for (const side of limbs) {
      leg(side)
      arm(side)
    }
    for (const bone of bones) bone.matrixWorldNeedsUpdate = true
    for (const [part, index] of rigid) {
      part.matrix.copy(bones[index].matrix)
      part.matrixWorldNeedsUpdate = true
    }
  }
  sync.dispose = () => {
    skeleton.dispose()
    for (const geo of geometry) geo.dispose()
  }
  sync()
  return sync
}
