import type { Group, SkinnedMesh } from 'three'
import type { Profile } from '../../../platform/identity'
import type { PoseControls } from '../pose'
import { limbDeltas, physique } from '../physique'
import { applyOutfit, pleats } from './peopleIllustration'
import { clothes, fitClothes, dressArm, dressLeg, dressTorso, type Appearance, type Clothes, type Limb } from './peopleClothes'
import { makeHead } from './peopleFaces'
import { Rig, clamp, sin, cos, editFace } from './peopleMesh'

/** Use the same bind pose and facial vertices in the editor, the portable
 * game and the low-detail fallback. Only the custom mesh is actor-owned. */
export function createBody(seed: number, hero: boolean, outfit: number, appearance?: Appearance) {
  const { person, key } = clothes(seed, hero, outfit, appearance)
  const rig = new Rig()
  const hip = rig.joint('Hips', null, 0, .935)
  const spine = rig.joint('Spine', hip, 0, .993)
  const head = rig.joint('Head', spine, 0, 1.546, .003)
  const eyes = rig.joint('Eyes', head, 0, 1.672, .09)
  const harness = rig.joint('Shoulder straps', spine, 0, 1.241)
  const bag = rig.joint('Backpack', harness, 0, 1.438, -.131)
  const limbs: Limb[] = []
  const build = physique(person.profile)
  const bindShoulder = person.female ? .194 : .21
  const shoulder = build?.shoulder ?? bindShoulder
  const delta = limbDeltas(build)
  const upperArm = .313 + delta.upper, forearm = .302 + delta.lower
  const thigh = .43 + delta.thighDelta, shin = .42 + delta.shinDelta
  const chestHeight = .462 + .8 * (build?.trunk ?? 0)
  const spineHeight = .058 + .2 * (build?.trunk ?? 0)
  for (const side of [-1, 1]) {
    const id = side < 0 ? '.R' : '.L'
    const arm = rig.joint('UpperArm' + id, spine, side * bindShoulder, 1.455)
    const elbow = rig.joint('Forearm' + id, arm, side * .224, 1.142)
    const hand = rig.joint('Hand' + id, elbow, side * .232, .84)
    const fingers = hero ? rig.joint('Fingers' + id, hand, side * .232, .77, .007) : hand
    const leg = rig.joint('Thigh' + id, hip, side * .092, .935)
    const knee = rig.joint('Shin' + id, leg, side * .098, .505)
    const foot = rig.joint('Foot' + id, knee, side * .106, .085)
    limbs.push({ side, arm, elbow, hand, fingers, leg, knee, foot })
  }
  const { profile } = person
  if (profile && !profile.uniform && profile.template !== undefined) applyOutfit(person, profile.template)
  let skirtStart: number | undefined
  const root = rig.skin(key, s => {
    dressTorso(s, hip, spine, head, harness, bag, person)
    makeHead(s, head, eyes, appearance ? { ...person, female: appearance.face >= 2 } : person)
    for (const limb of limbs) {
      dressArm(s, limb, spine, person)
      dressLeg(s, limb, hip, person)
    }
    if (person.illustration === 3) {
      skirtStart = s.mark / 3
      pleats(s, hip, person.pants)
    }
  }, !person.profile)
  if (person.profile) root.userData.appearance = { ...person.profile }
  const body = rig.bones[hip].parent as SkinnedMesh
  if (!hero) {
    const height = (person.female ? .9 : .958) + .033 * sin(seed * 13.4)
    const width = height * (1.02 + .078 * cos(seed * 2.5))
    body.scale.set(width, height, width)
  }
  const bones = rig.bones
  // Length changes belong to the bones after binding: gloves, shoes, eyes
  // and props retain their dimensions and parent-relative contact points.
  if (build) {
    fitClothes(body.geometry, build, bindShoulder, limbs, spine, head, harness, bag, skirtStart)
    bones[spine].position.y = spineHeight
    bones[head].position.y += .8 * build.trunk
    bones[harness].position.y += .54 * build.trunk
    bones[bag].position.y += .26 * build.trunk
    for (const l of limbs) {
      bones[l.arm].position.set(l.side * shoulder, chestHeight, 0)
      bones[l.elbow].position.y = -upperArm
      bones[l.hand].position.y = -forearm
      bones[l.knee].position.y = -thigh
      bones[l.foot].position.y = -shin
    }
  }
  const armature = (l: Limb) => ({
    arm: bones[l.arm], elbow: bones[l.elbow], wrist: bones[l.hand], fingers: bones[l.fingers],
    thigh: bones[l.leg], knee: bones[l.knee], ankle: bones[l.foot],
  })
  const controls: PoseControls = {
    hips: bones[hip], spine: bones[spine], head: bones[head], eyes: bones[eyes],
    straps: bones[harness], bag: bones[bag], right: armature(limbs[0]), left: armature(limbs[1]),
  }
  function dispose() {
    body.skeleton.dispose()
    if (person.profile) body.geometry.dispose()
  }
  return { root, body, bones, hip, spine, head, eyes, harness, bag, limbs, shoulder, bindShoulder, build, upperArm, forearm, thigh, shin, chestHeight, spineHeight, controls, clothing: person, dispose }
}

/** Slider movements only reshape the neutral face. Accessory or colouring
 * changes rebuild the body instead of contaminating the shared crowd. */
export function updateFace(actor: { root: Group, body: SkinnedMesh, clothing: Clothes }, profile: Profile) {
  const previous = actor.clothing.profile
  if (!previous || profile.original || previous.base !== profile.base || previous.hair !== profile.hair ||
      previous.template !== profile.template || previous.build !== profile.build || previous.uniform !== profile.uniform ||
      previous.glasses !== profile.glasses || previous.skin !== profile.skin || previous.dye !== profile.dye) return false
  if (!editFace(actor.body.geometry, profile)) return false
  actor.clothing.profile = { ...profile }
  actor.root.userData.appearance = { ...profile }
  return true
}

export function blinkScale(t: number) {
  const blink = (t + .26 * sin(t * .73) + 1.42) / 4.77
  return .105 + .895 * clamp(Math.abs(blink - Math.round(blink)) * 49)
}
