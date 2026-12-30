import type { Object3D } from 'three'
import type { Profile } from '../../platform/identity'
import { studentMeasurements } from '../../platform/studentMeasurements'

/** Differences from the bind rig, in metres. Girth values are garment ratios.
 * Contour controls the waist and spine curves. Support is the weight-bearing leg.
 * Templates keep a stable order across saved portraits. The classic outfits
 * and NPCs use the original rig and mesh without any additional fitting. */
export const builds = [
  { legs: .014, trunk: -.018, arm: -.008, shoulder: .200, chest: .99, waist: .89, hip: .89, thigh: .88, calf: .76, sleeve: .87, hem: .063, contour: .22, support: 1 },
  { legs: -.048, trunk: -.071, arm: -.039, shoulder: .170, chest: .86, waist: .74, hip: .91, thigh: .82, calf: .65, sleeve: .75, hem: .092, contour: .94, support: -1 },
  { legs: -.013, trunk: -.039, arm: -.026, shoulder: .183, chest: .89, waist: .82, hip: .84, thigh: .79, calf: .69, sleeve: .79, hem: .058, contour: .38, support: -1 },
  { legs: -.070, trunk: -.089, arm: -.050, shoulder: .163, chest: .81, waist: .72, hip: .85, thigh: .77, calf: .63, sleeve: .72, hem: .084, contour: .78, support: 1 },
  { legs: .034, trunk: .005, arm: .004, shoulder: .214, chest: 1.06, waist: .92, hip: .95, thigh: .95, calf: .82, sleeve: .94, hem: .065, contour: .1, support: -1 },
  { legs: .001, trunk: -.066, arm: -.023, shoulder: .173, chest: .86, waist: .72, hip: .89, thigh: .77, calf: .64, sleeve: .73, hem: .098, contour: 1, support: 1 },
] as const
// The two illustrated outfits have different shoulder seams and waistband
// measurements. Keep the earlier silhouettes when reading a legacy save.
const campusBuilds = [
  {...builds[0], shoulder:.193, waist:.925},
  {...builds[1], shoulder:.177, chest:.875, waist:.76},
] as const
// Retarget the downloaded students in their rest pose. Apply one common
// scale per source, preserving the crown, jaw, shoulder, hip and limb ratios.
// The walk rig and the procedural rig share these same deltas. The latter
// has small offsets from the actual skin pivots (see bindStudentPose).
const students = studentMeasurements.map((ref, id) => {
  const scale = (id === 0 ? 1.81 : 1.65) / ref.height
  const legs = ref.hip * scale - .886
  const arm = (ref.upper + ref.lower) * scale - .590
  const upper = ref.upper * scale - .300
  // Distribute the ankle height difference across both leg segments. Keep
  // total leg reach constant for foot contact and the bicycle pedals.
  const thighLength = (.813 + legs) * ref.thigh / (ref.thigh + ref.shin)
  const thighDelta = thighLength - .390
  // Crown to chin and pivot to chin in the sculpt's native millimetres.
  const headScale = (ref.height - ref.chin) * scale / (id === 0 ? 233.86 : 214)
  const headOffset = (ref.chin - ref.shoulder) * scale - .1804 + headScale * (id === 0 ? 51.4 : 41.6)
  return {
    ...campusBuilds[id], id, legs, arm, headScale, headOffset,
    trunk: (ref.shoulder - ref.hip) * scale - .5477,
    shoulder: ref.width * scale / 2 + .012,
    upper, lower: arm - upper, thighDelta, shinDelta: legs - thighDelta,
  }
})

export function studentFrame(profile?: Profile | null) {
  if (!profile?.natural || profile.template === undefined ||
    (profile.build !== undefined && profile.build !== profile.template)) return undefined
  return students[profile.template]
}

export type Build = typeof builds[number] | typeof campusBuilds[number] | typeof students[number]

export function limbDeltas(frame?: Build) {
  if (frame && 'thighDelta' in frame) return frame
  const arm = (frame?.arm ?? 0) / 2, leg = (frame?.legs ?? 0) / 2
  return { upper: arm, lower: arm, thighDelta: leg, shinDelta: leg }
}

function bodyFrame(id:number|undefined, campusFit=false) {
  if (id === undefined) return undefined
  return (campusFit ? campusBuilds[id] : undefined) ?? builds[id]
}

export function physique(profile?: Profile | null) {
  const id = profile?.build ?? profile?.template
  return studentFrame(profile) ?? bodyFrame(id,profile?.anime || profile?.natural)
}

// The procedural rig drives hips, spine, arms, head and legs directly.
// Replicate the intermediate vertebrae on both rigs to keep the collar,
// backpack and yoke at the same height as the shoulders.
function torso(model: Object3D) {
  return ['spine1','chest','neck','shoulder_L','shoulder_R'].map(name => model.getObjectByName(name)!)
}

function lengthen(joints: Object3D[], frame: Build) {
  for (let i = 0; i < joints.length; i++) joints[i].position.y += frame.trunk * (i < 2 ? .27 : .26)
}

export function fitSpine(model: Object3D, profile: Profile | null) {
  const shape = physique(profile)
  if (!shape) return
  lengthen(torso(model), shape)
  // Relative to the walk clips, the procedural upper spine is straighter.
  // Take up the excess strap length in front without moving the shoulders.
  const bag = model.getObjectByName('Daypack')!
  bag.position.y = -.020 - .004 * shape.contour
  bag.position.z = .04 * (1 - shape.chest) + .007 * shape.contour - .006
}

// In the other campuses, the clip mixer owns the joint translations. Undo
// the previous adjustments before sampling the next pose: paused tracks
// don't necessarily rewrite their pose, even for a different costume.
export function walkingBuild(model: Object3D) {
  const get = (name: string) => model.getObjectByName(name)!
  const body = get('casual-walker'), hips = get('hips'), spine = get('spine')
  const bag = get('Daypack'), packPosition = bag.position.clone()
  const sides = ['_L','_R'].map(s => ({
    upper: get('upperarm' + s), forearm: get('forearm' + s), hand: get('hand' + s),
    calf: get('calf' + s), foot: get('foot' + s),
  }))
  const back = torso(model)
  const [, chest, neck] = back
  const freeJoints = [chest, neck, ...sides.flatMap(s => [s.upper, s.forearm, s.hand])]
  const rotations = freeJoints.map(node => node.quaternion.clone())
  const joints = [hips, spine, ...back, ...sides.flatMap(side => Object.values(side))]
  const saved = new Float64Array(joints.length)
  let changed = false, relaxed = false
  return {
    restore() {
      if (!changed) return
      for (let i = 0; i < joints.length; ++i) joints[i].position.y = saved[i]
      bag.position.copy(packPosition)
      if (relaxed) {
        for (let i = 0; i < freeJoints.length; ++i) freeJoints[i].quaternion.copy(rotations[i])
        relaxed = false
      }
      changed = false
    },
    apply(motion = 0, running = 0, phase = 0, free = true) {
      const frame = students[body.userData.studentIndex] ?? bodyFrame(body.userData.bodyTemplate,body.userData.campusFit)
      if (!frame) return
      for (let i = 0; i < joints.length; ++i) saved[i] = joints[i].position.y
      changed = true
      // Daypack.position is animated. Fit it after sampling the clip,
      // keeping the bob in the original walk and run cycles.
      packPosition.copy(bag.position)
      bag.position.y -= .014 + .002 * frame.contour
      bag.position.z += .005 + .017 * frame.contour
      hips.position.y += frame.legs
      spine.position.y += .2 * frame.trunk
      lengthen(back, frame)
      const delta = limbDeltas(frame)
      for (const side of sides) {
        side.upper.position.y += frame.shoulder - .21
        side.forearm.position.y += delta.upper
        side.hand.position.y += delta.lower
        side.calf.position.y += delta.thighDelta
        side.foot.position.y += delta.shinDelta
      }
      // Only bend free arms. Actions, first-person gestures and vehicles
      // keep their original wrist targets. Never rotate a planted foot.
      const amount = 1 - running
      if (!free || amount < .001) return
      for (let i = 0; i < freeJoints.length; ++i) rotations[i].copy(freeJoints[i].quaternion)
      relaxed = true
      const swing = Math.cos(2 * Math.PI * phase - .18) * motion
      const lift = .013 + .011 * frame.contour
      chest.rotateX(-lift * amount)
      neck.rotateX(.72 * lift * amount)
      for (let i = 0; i < sides.length; ++i) {
        const sign = i ? -1 : 1
        const { upper, forearm, hand } = sides[i]
        upper.rotateZ(sign * (.013 + .018 * frame.contour) * amount)
        upper.rotateX(sign * swing * (.023 + .058 * frame.contour) * amount)
        forearm.rotateX(-.04 * amount)
        forearm.rotateZ(sign * .016 * amount)
        hand.rotateY(sign * .105 * amount)
      }
    },
  }
}
