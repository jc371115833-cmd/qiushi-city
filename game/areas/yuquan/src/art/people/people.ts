import type { PoseControls } from '../../../../../engine/avatar/pose'
import { limbDeltas, physique } from '../../../../../engine/avatar/physique'
import {palms} from '../../activities/study/highFive'
import {trayItem} from '../dining/mealTray'
import {holdItem} from './handheld'
import {openUmbrella} from './umbrella'
import { makeHead } from './peopleFaces'
import { applyOutfit, pleats } from './peopleIllustration'
import { clothes, dressArm, dressLeg, dressTorso, fitClothes, type Appearance, type Clothes, type Limb } from './peopleClothes'
import { Rig, TAU, PI, clamp, sin, cos, max, editFace } from './peopleMesh'
import { Euler, type Group, type SkinnedMesh } from 'three'
import { complexions, dyes, type Profile } from '../../../../../platform/identity'

export { createCat } from './peopleCat'

export type PersonMode = 'idle' | 'walk' | 'run' | 'jump' | 'ride' | 'sit' | 'wave' | 'petal' | 'five' | 'panic' |
  'dance' | 'cheer' | 'hoop' | 'glide' | 'throw' | 'present' | 'bench' | 'dine' | 'ask' | 'listen' | 'read' | 'scooter' | 'board' | 'drive'

export interface Person {
  root: Group
  body: SkinnedMesh
  controls: PoseControls
  clothing: Clothes
  /** The procedural skin also supplies the first-person legs and prop anchors. */
  setCockpit?(inside: boolean): void
  syncModel?(): void
  rightHand: import('three').Bone
  /** Seconds on a continuous clock. Supply a bicycle's crank angle in radians for exact foot contact. */
  pose(mode: PersonMode, time: number, amount?: number, pedalAngle?: number, umbrella?: boolean, carried?:number): void
  /** Release the skeleton and any custom geometry. Shared bodies and fabric stay pooled. */
  dispose(): void
}

// Metres. Each stride track is periodic, starting at heel strike.
const walkZ = [.325, .256, .182, .109, .036, -.038, -.112, -.185, -.257, -.32, -.338, -.276, -.14, .041, .201, .301]
const walkY = [.1, .085, .085, .085, .085, .085, .085, .087, .097, .136, .181, .201, .177, .13, .111, .109]
const walkToe = [-.17, 0, 0, 0, 0, 0, 0, .012, .067, .29, .58, .69, .46, .11, -.08, -.18]
const runZ = [.353, .237, .103, -.035, -.175, -.312, -.447, -.533, -.548, -.455, -.294, -.063, .158, .345, .44, .431]
const runY = [.093, .085, .085, .085, .09, .133, .242, .351, .464, .521, .503, .421, .315, .246, .195, .138]
const runToe = [-.08, 0, 0, 0, .03, .273, .628, .965, 1.21, 1.34, 1.18, .85, .48, .14, -.058, -.1]
const walkHip = [.865, .888, .914, .929, .931, .924, .904, .884]
const runHip = [.845, .81, .794, .804, .835, .874, .902, .891]

function sample(track: number[], phase: number) {
  const t = phase * 16
  const f = Math.floor(t), v = t - f, mask = track.length - 1
  const a = track[(f - 1) & mask], b = track[f & mask], c = track[(f + 1) & mask], d = track[(f + 2) & mask]
  return b + v * .5 * (c - a + v * (2 * a - 5 * b + 4 * c - d + v * (3 * (b - c) + d - a)))
}

function jointAngle(a: number, b: number, opposite: number) {
  return Math.acos(clamp((a * a + b * b - opposite * opposite) / (2 * a * b), -1, 1))
}

function seated(mode: PersonMode) {
  return mode === 'ride' || mode === 'sit' || mode === 'read' || mode === 'ask' || mode === 'listen' || mode === 'bench' || mode === 'dine' || mode === 'scooter' || mode === 'drive'
}

/** Reuse the rig on slider edits. A different haircut, colour or accessory needs a new mesh. */
export function updateFace(actor: Person, profile: Profile) {
  const previous = actor.root.userData.appearance as Profile | undefined
  if (!previous || previous.base !== profile.base || previous.template !== profile.template ||
      previous.build !== profile.build || previous.hair !== profile.hair || previous.uniform !== profile.uniform ||
      previous.glasses !== profile.glasses || previous.skin !== profile.skin || previous.dye !== profile.dye) return false
  if (!editFace(actor.body.geometry, profile)) return false
  actor.root.userData.appearance = {...profile}
  actor.clothing.profile = profile
  return true
}

/** Seated modes register the cushion at y=.78, z=0. Faces +Z. */
export function createPerson(seed: number, hero = false, outfit = 0, appearance?: Appearance | Profile | null): Person {
  const selection = hero && appearance && 'look' in appearance ? appearance : undefined
  const profile = hero && appearance && 'base' in appearance ? appearance :
    selection?.portrait?.base === selection?.face ? selection?.portrait : null
  const { person, key } = clothes(seed, hero, outfit, selection)
  if (profile) {
    person.profile = profile
    person.female = profile.base >= 2
    person.skin = Number.parseInt(complexions[profile.skin].slice(1), 16)
    person.hair = Number.parseInt(dyes[profile.dye].slice(1), 16)
    person.style = profile.hair
    person.glasses = profile.glasses
    if (!profile.uniform && profile.template !== undefined) applyOutfit(person, profile.template)
  }
  const rig = new Rig()
  const hip = rig.joint('Hips', null, 0, .935)
  const spine = rig.joint('Spine', hip, 0, .993)
  const head = rig.joint('Head', spine, 0, 1.546, .003)
  const eyes = rig.joint('Eyes', head, 0, 1.672, .09)
  const harness = rig.joint('Shoulder straps', spine, 0, 1.241)
  const bag = rig.joint('Backpack', harness, 0, 1.438, -.131)
  const limbs: Limb[] = []
  const build = physique(profile)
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
  let skirtStart: number | undefined
  const root = rig.skin(key, s => {
    dressTorso(s, hip, spine, head, harness, bag, person)
    makeHead(s, head, eyes, selection ? { ...person, female: selection.face >= 2 } : person)
    for (const limb of limbs) {
      dressArm(s, limb, spine, person)
      dressLeg(s, limb, hip, person)
    }
    if (person.illustration === 3) {
      skirtStart = s.mark / 3
      pleats(s, hip, person.pants)
    }
  }, !profile)
  if (profile) root.userData.appearance = {...profile}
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
  const count = bones.length
  const offset = hero ? 0 : sin(seed * 149.1) * 4
  const target = new Float32Array(count * 3 + 3)
  const previous = new Float32Array(target.length)
  const last = new Float32Array(target.length)
  let state: PersonMode | undefined
  let change = -1000
  let lastTime = 0
  let entered = 0

  function rotate(i: number, x: number, y = 0, z = 0) {
    target[i * 3] = x
    target[i * 3 + 1] = y
    target[i * 3 + 2] = z
  }

  // Two-link IK in the actor's sagittal plane, with a lateral tilt towards the foot.
  function plant(l: Limb, dy: number, z: number, toe: number, dx: number, yaw: number) {
    const down = Math.sqrt(dy * dy + dx * dx)
    const d = clamp(Math.sqrt(down * down + z * z), .04, thigh + shin - .00001)
    const pitch = Math.atan2(-z, down) - jointAngle(thigh, d, shin)
    const bend = PI - jointAngle(thigh, shin, d)
    const roll = Math.atan2(dx, max(.03, dy))
    rotate(l.leg, pitch, 0, roll)
    rotate(l.knee, bend)
    rotate(l.foot, toe - pitch - bend, yaw, -roll)
  }

  const aim = build && new Euler()
  function grab(l: Limb, lean: number, y: number, x: number, grip: number, z: number) {
    // Solve in the rider's chest frame. A reclined driver and a cyclist reach very differently.
    const dx = l.side * (x - shoulder)
    const dy = y + spineHeight + chestHeight * cos(lean) - grip
    const dz = z - chestHeight * sin(lean)
    const height = dy * cos(lean) - dz * sin(lean)
    const reach = dy * sin(lean) + dz * cos(lean)
    const steering = grip > 1.1
    const offset = l.side * ((steering ? .218 : .226) - bindShoulder)
    // A shorter upper body can put the desk at shoulder height. Aim
    // horizontally toward the grip first to keep the elbow pointing down.
    const down = aim ? height : Math.sqrt(max(.001, height * height + dx * dx - offset * offset))
    const depth = aim ? Math.sqrt(max(.001, reach * reach + dx * dx - offset * offset)) : reach
    const d = clamp(Math.sqrt(down * down + depth * depth), .065, upperArm + forearm + .052)
    const pitch = Math.atan2(-depth, down) + jointAngle(upperArm, d, forearm + .053)
    const bend = jointAngle(upperArm, forearm + .053, d) - PI
    if (aim) {
      aim.set(pitch, Math.atan2(dx, reach) - Math.atan2(offset, depth), 0, 'YXZ').reorder('ZXY')
      rotate(l.arm, aim.x, aim.y, aim.z)
    } else rotate(l.arm, pitch, 0, Math.atan2(dx, height) - Math.atan2(offset, down))
    rotate(l.elbow, bend - (steering ? .002 : .026))
    rotate(l.hand, -.07, -l.side * (steering ? .42 : 1.33))
  }

  let item:ReturnType<typeof holdItem>|undefined
  let canopy:ReturnType<typeof openUmbrella>|undefined
  function pose(mode: PersonMode, time: number, amount = 1, pedalAngle?: number, umbrella = false, carried = -1) {
    if (state !== mode || time < lastTime) entered = time
    const age = time - entered
    const t = time + offset
    const intensity = clamp(amount)
    const boardAir = mode === 'board' ? clamp(pedalAngle ?? 0) : 0
    const tick = sin(t * 2.61)
    const running = mode === 'run' || mode === 'panic'
    const moving = mode === 'walk' || running
    const relaxed = !!build && mode === 'idle' && carried < 0 && !umbrella
    const contour = build?.contour ?? 0
    const support = build?.support ?? 1
    const breath = relaxed ? sin(t * 1.68) : 0
    const panic = mode === 'panic'
    const sitting = seated(mode)
    const bite=mode==='dine'?clamp(1.44*sin(2.23*t)-.386):0
    const pedalling = mode === 'ride'
    const dance = mode === 'dance'
    const stride = t * (running ? 1.67 : 1.02)
    const swing = cos(TAU * stride - .32)
    const step = moving ? .56 + .44 * intensity : 0
    const beat = t * 6.282
    const extend=mode==='hoop'?(pedalAngle??0):0
    const pedal = pedalAngle ?? 6 * t
    const tuck = mode === 'jump' ? .36 + .64 * Math.exp(-((age - .172) ** 2) / .077) : 0
    const follow = mode === 'throw' ? clamp((age - .065) * 3.65) : 0
    let lean = .014 + .009 * tick
    let turn = .018 * sin(t * 1.58)
    let tilt = .008 * cos(t * 1.08)
    let y = .93 + .0015 * tick
    let x = .01 * sin(t * 1.29)
    let z = .002
    let hipsYaw = -.014
    let neck = -.45 * lean
    let look = .073 * sin(.75 * t) + .019 * cos(2.34 * t)
    let headRoll = .018 * sin(1.523 * t)
    let bounce = .005 * tick

    if (relaxed) {
      // Rest on the forward leg. Counter-rotate the shoulders and let
      // the head stay level instead of leaning with the rib cage.
      x = support * (.031 + .006 * sin(t * 1.1))
      y = .925 + .001 * tick
      z = .012
      hipsYaw = -support * (.119 + .043 * contour)
      lean = -.012 - .01 * breath
      turn = .036 * support - hipsYaw + .016 * sin(t * 1.58)
      tilt = support * (.036 + .005 * tick)
      neck = .022 + .008 * breath
      headRoll -= .81 * tilt
      bounce = .004 * breath
    } else if (moving) {
      y += (sample(running ? runHip : walkHip, stride) - y) * step
      x = -.016 * sin(TAU * stride) * step
      hipsYaw = -(running ? .109 : .077) * swing * step
      lean = (running ? .266 : .062) * step + .014 * sin(TAU * stride * 2)
      turn = (running ? .345 : .2) * swing * step
      tilt = (running ? .054 : .036) * sin(TAU * stride)
      neck = -.68 * lean
      look = -(turn + hipsYaw) * .76
      headRoll = -.76 * tilt
      bounce = (running ? .084 : .033) * sin(2 * TAU * stride - 1.45)
      if (build && !running) {
        const weight = sin(TAU * stride)
        x = -(.014 + .008 * contour) * weight * step
        hipsYaw = -(.068 + .024 * contour) * swing * step
        lean = (.046 - .021 * contour) * step + .009 * sin(TAU * stride * 2)
        turn = (.158 + .009 * contour) * swing * step
        tilt = .026 * weight * step
        neck = -.72 * lean
        look = -.84 * (turn + hipsYaw)
        headRoll = -.83 * tilt
        bounce *= .68
      }
    } else if (sitting) {
      y = (mode === 'drive' ? .868 : .88) + (pedalling ? .005 * cos(pedal * 2) * intensity : 0)
      z = 0
      lean = pedalling ? .383 : mode === 'scooter' ? .158 : mode === 'read' ? .251 + tick * .013 : mode === 'ask' ? .056 : mode === 'listen' ? .124 + tick*.016 : mode === 'bench' ? .142 : mode === 'drive' ? -.228 : .03
      x = pedalling ? .009 * sin(pedal) * intensity : 0
      turn = 0
      hipsYaw = 0
      tilt = -x
      look *= .48
      neck = mode === 'read' ? .319 + .026 * cos(.9 * t) : -.84 * lean
      if(mode==='dine'){
        lean=.214+.044*bite;neck=.204+.069*cos(t*2.23)
        look=.064*sin(1.077*t)
      }
      if(mode === 'read') look = sin(1.84*t)*.104
    } else if (mode === 'board') {
      y = .855 - .083 * intensity + .013 * tick - .159 * boardAir
      hipsYaw = -1.42
      x = .011 * tick
      lean = .138 + .211 * intensity + .122 * boardAir
      turn = .554 + .076 * cos(t * 1.23)
      tilt = -.096 - .067 * sin(t * 2.61)
      look = .833
      neck = -.219 - .052 * boardAir
      headRoll = -.086
      bounce = .045 * tick
    } else if (mode === 'jump') {
      lean = .088 + .142 * tuck
      turn = .14 * tuck
      y = .936
      hipsYaw = -.085 * tuck
      neck = -.153 * tuck
      bounce = .12 * cos(age * 9.4)
    } else if (mode === 'glide') {
      lean = .29 + .033 * tick
      tilt = .076 * sin(1.85 * t)
      neck = -.13
      look = .087 * sin(2 * t)
      bounce = .07
    } else if (dance) {
      y = .863 + .034 * sin(2 * beat)
      x = .082 * sin(beat)
      hipsYaw = .13 * cos(beat)
      turn = -.28 * cos(beat)
      lean = .07 + .07 * sin(2 * beat - .6)
      tilt = .19 * sin(beat + .4)
      neck = .137 * sin(2 * beat - .9) - .07
      headRoll = -.28 * sin(beat)
      look = .19 * cos(beat)
      bounce = .056 * cos(2 * beat)
    } else if (mode === 'cheer') {
      lean = -.044
      turn = -.109
      y = .94
      tilt = -.074
      headRoll = .092
      look = .061
    } else if (mode==='hoop') {
      lean=.086+.092*intensity-.122*extend
      y=.911-.083*intensity+.023*extend
      turn=.096;hipsYaw=-.074;neck=-.217-.089*extend;look=-.038
    } else if (mode === 'present') {
      turn=-.118;lean=.019;neck=-.114
    } else if (mode === 'petal') {
      lean = .037
      turn = -.117
      neck = .186 + .054 * sin(t * 2)
      look = -.173
      headRoll = .112
    } else if (mode === 'five') {
      // Align both shoulders to the same plane, leaving the head free to look up/down.
      lean = turn = tilt = hipsYaw = x = z = 0
      y = .935 - .039*(1-intensity)
      neck = (hero?.123:-.155) + .046*(1-intensity)
      look = hero?-.101:.1
    } else if (mode === 'wave') {
      turn = -.09
      tilt = -.056
      headRoll = .169
      look = .11
    } else if (mode === 'throw') {
      lean = .246 - .12 * follow
      turn = .31 + .13 * sin(follow * PI)
      hipsYaw = .15 + .04 * follow
      y = .868 + .023 * follow
      look = -.41 - .08 * sin(follow * PI)
      neck = -.16 + .064 * follow
    }
    if (build && !sitting) y += build.legs
    rotate(hip, 0, hipsYaw)
    rotate(spine, lean, turn, tilt)
    rotate(head, neck, look, headRoll)
    rotate(bag, bounce, tilt * -.38, turn * .116)
    target[count * 3] = x
    target[count * 3 + 1] = y
    target[count * 3 + 2] = z

    for (const l of limbs) {
      const k = l.side
      const a = stride + (k < 0 ? .5 : 0)
      const armCycle = k * swing
      if (hero) {
        const relaxedGrip = relaxed || (build && mode === 'walk') ? .30 + .034 * tick - .053 * contour + .048 * k * support : .04
        const curl = sitting && mode !== 'bench' ? 1.15 : mode === 'run' ? .88 : mode === 'jump' ? .57 : relaxedGrip
        rotate(l.fingers, 0, 0, -k * curl)
      }
      if (sitting) {
        if (pedalling) {
          const toe = .09 - .095 * sin(pedal) * k + max(0, .794 - thigh - shin) * max(0, -k * cos(pedal)) ** 4 / .063
          plant(l, y - .78 + .603 - k * .166 * cos(pedal) - .085 - .063 * sin(toe),
            .084 + k * .166 * sin(pedal), toe, k * .057 - x, k * .043)
          grab(l, lean, y, .25 - k * x, .96, .5)
        } else if (mode === 'scooter') {
          plant(l, y - .78 + .456 - .085, .311, 0, k * .039, k * .117)
          grab(l, lean, y, .26, 1.03, .49)
        } else if (mode === 'read') {
          const writing = k < 0 ? sin(2.5*t) : 0
          plant(l, y - .78 + .457 - .085, .416 + k * .037, 0, k * .024, k * .118)
          grab(l, lean, y, .119 + .048 * writing, 1.164, .586 + .018 * writing)
        } else if (mode === 'ask' || mode === 'listen') {
          plant(l,y-.78+.457-.085,.378+k*.026,0,k*.042,k*.115)
          if(mode==='ask'&&k<0){
            rotate(l.arm,-2.778,.04,-.199)
            rotate(l.elbow,-.503,0,.152*sin(t*5.6))
            rotate(l.hand,-.176,-1.516,.306*cos(t*5.6))
          }else grab(l,lean,y,.128,.984,.351)
        } else if (mode === 'dine') {
          plant(l,y-.78+.457-.085,.374+k*.041,0,k*.044,k*.126)
          if(k<0){
            // A forked elbow path keeps the wrist between bowl and lips
            // without flipping the elbow when it passes shoulder height.
            rotate(l.arm,-.191-.241*bite-.095*bite*bite,.309-.068*bite,-.436-.042*bite)
            rotate(l.elbow,-2.03-.365*bite)
            rotate(l.hand,-.121+.133*bite,.42,.05-.075*bite)
          }else grab(l,lean,y,.183,1.147,.324)
        } else if (mode === 'bench') {
          plant(l, y - .78 + .457 - .085, .409 + k * .04, 0, k * .094, k * .17)
          grab(l, lean, y, .143, .943, .379)
        } else if (mode === 'drive') {
          plant(l, y - .78 + .16 - .085, .76, -.46, k * .055, k * .073)
          grab(l, lean, y, .159, 1.203, .5)
        } else {
          plant(l, y - .78 + .46 - .085, .475, -.08, k * .057, k * .08)
          grab(l, lean, y, .159, 1.168, .502)
        }
        continue
      }
      if (moving) {
        const ankle = .085 + (sample(running ? runY : walkY, a) - .085) * step
        const reach = sample(running ? runZ : walkZ, a) * step
        const track = build && !running ? .024 + .016 * contour : .021
        plant(l, y - ankle, reach, sample(running ? runToe : walkToe, a) * step, -track * k - x, k * .063 - hipsYaw)
      } else if (mode === 'board') {
        plant(l, y - .085, -.029 * k + x, 0, .082 * k, k > 0 ? .594 : -.053)
      } else if (dance) {
        const lift = max(0, -.93 * k * sin(beat) - .34) * .24
        plant(l, y - .085 - lift, lift + k * .039, lift * .8, k * .073 - x, k * .268)
      } else if (mode === 'cheer') {
        const power = clamp(amount)
        rotate(l.leg, (k < 0 ? -.78 : .13)*power, 0, k*(.074+.075*power))
        rotate(l.knee, (k < 0 ? .95 : 1.21)*power)
        rotate(l.foot, k < 0 ? .28 : .12, k*.18)
      } else if (mode === 'jump') {
        rotate(l.leg, k < 0 ? -1.22 * tuck : .082, 0, k * .121)
        rotate(l.knee, k < 0 ? 1.376 * tuck : .18 + .775 * tuck)
        rotate(l.foot, k < 0 ? .149 : -.187, k * .142)
      } else if (mode === 'glide') {
        rotate(l.leg, .23 + k * .16 * sin(t * 3.15), 0, k * .23)
        rotate(l.knee, .413 + k * .164 * sin(t * 3.15 + .8))
        rotate(l.foot, .087, k * .16)
      } else if (relaxed) {
        const stance = .027 - .040 * contour
        plant(l, y - .085, k * support * (.081 + .014 * contour), 0, k * stance - x, k * (.144 - .068 * contour) - hipsYaw)
      } else {
        const wind = mode === 'throw'
        const stance = build ? .008 + (build.shoulder - .17) * .3 : .033
        plant(l, y - .085, k * (wind ? .208 : .042), 0, k * (wind ? .089 : stance) - x, k * .159 - hipsYaw)
      }

      if(mode==='hoop'){
        const lift=extend
        rotate(l.arm,-.413-.185*intensity-2.05*lift,-k*(.205+.14*lift),k*(.095-.234*lift))
        rotate(l.elbow,-1.645-.424*intensity+1.36*lift,-k*.095,-k*.031)
        rotate(l.hand,-.197+.906*lift,-k*.66,k*.224)
        continue
      }
      if(hero&&carried>=trayItem){
        grab(l,lean,y,.214,1.103+.005*tick,.411)
        rotate(l.fingers,0,0,-k*.718)
        continue
      }
      if(hero&&carried===12){
        grab(l,lean,y,.114,1.144+.009*tick,.318)
        rotate(l.fingers,0,0,-k*.96)
        continue
      }
      if(mode==='petal'&&k<0){
        // Supinate the right hand and keep the palm level through the breathing cycle.
        const bend=-1.562-.071*tick
        rotate(l.arm,-.385,-.08,-.131)
        rotate(l.elbow,bend)
        rotate(l.hand,-PI*.5+.34-bend,-1.572)
        rotate(l.fingers,0,0,.219)
        continue
      }
      if(mode==='five'&&k===(hero?-1:1)){
        // Solve the wrist in unscaled rig space. Turn the palm towards
        // the other person, fingers up, as the elbow extends.
        const scale=body.scale
        const down=y+spineHeight+chestHeight-(.977+(palms.height/scale.y-.977)*intensity)
        const reach=.211+((hero?palms.hero:palms.friend)/scale.z-.211)*intensity
        const d=Math.hypot(down,reach)
        const pitch=Math.atan2(-reach,down)+jointAngle(upperArm,d,forearm)
        const bend=jointAngle(upperArm,forearm,d)-PI
        rotate(l.arm,pitch)
        rotate(l.elbow,bend)
        rotate(l.hand,(-PI-pitch-bend)*intensity,-k*PI*.5*intensity)
        continue
      }
      if(hero && carried>=0&&(carried>2&&carried<6||k<0)){
        const stack=carried>2&&carried<6
        grab(l,lean,y,stack?.154:.236,(stack?1.02:1.181)+.014*tick,stack?.356:.341)
        rotate(l.fingers,0,0,-k*.94)
        continue
      }
      if (umbrella && k > 0) {
        grab(l,lean,y,.235,1.266+.014*tick,.296)
        if (hero) rotate(l.fingers, 0, 0, -1.15)
        continue
      }
      let upper = .094 + .03 * k * sin(1.71 * t)
      let spread = (build ? .055 : .1) + .01 * tick
      let twist = -.065 * k
      let lower = -.248 + .024 * k * sin(1.71 * t)
      let out = 0, hand = -.042
      if (relaxed) {
        upper = .118 + k * support * (.055 + .017 * sin(1.71 * t))
        lower = -.312 + k * support * .079 + .014 * tick
        spread = .044 + .016 * contour - .024 * k * support + .006 * tick
        out = -.043 * k
        twist = -.126 * k
        hand = .053
      } else if (moving) {
        upper = (running ? .045 + armCycle * .91 : .109 + armCycle * .46) * step
        spread = (running ? .176 : .106) + .038 * armCycle
        lower = (running ? -1.24 + .25 * armCycle : -.416 + .123 * armCycle) * step
        twist = (running ? -.34 : -.128) * k
        hand = running ? .216 : .039
        if (build && !running) {
          upper = (.15 + armCycle * (.356 - .057 * contour)) * step
          lower = (-.358 + .098 * armCycle - .042 * sin(TAU * a)) * step
          spread = .069 + .018 * armCycle
          twist = -.193 * k
          out = -.034 * k
        }
      }
      if (panic) {
        upper = -.274 + .14 * armCycle
        spread = 1.524 + .328 * armCycle
        lower = -.31
        out = k * (1.25 - .167 * armCycle)
      } else if (mode === 'cheer') {
        upper = -.196
        twist = -.092
        spread = k < 0 ? 2.432 : 2.242
        lower = -.362
        out = k*(.39+.162*cos(t*4.6))
        hand = .17
      } else if (mode === 'present' && k < 0) {
        upper=-.523;lower=-1.387;spread=.173;hand=.095
      } else if (mode === 'wave' && k < 0) {
        upper = -.14
        twist = -.065
        spread = 1.32 + .069 * sin(t * 8)
        lower = -.172
        out = k * (1.594 + .302 * sin(t * 8.27))
        hand = .19 * cos(t * 8.27)
      } else if (mode === 'jump') {
        upper = (k < 0 ? .85 : -1.35) * tuck
        lower = k < 0 ? -.39 : -.941 * tuck
        spread = (k < 0 ? .62 : .46) + .55 * (1 - tuck)
      } else if (mode === 'glide') {
        upper = .084
        lower = -.24
        spread = 1.723 + .098 * k * cos(t * 1.85)
        out = k * .22
      } else if (mode === 'board') {
        upper = -.146 - .48 * k
        spread = .786 + .131 * tick * k + (.691 + .245 * k) * boardAir
        lower = -.329 + .086 * k - .123 * boardAir
        out = k * .133
        hand = .222
      } else if (mode === 'throw') {
        upper = k < 0 ? -1.814 + 1.295 * follow : .41 - .14 * follow
        lower = k < 0 ? -.235 - .243 * follow : -.55
        spread = k < 0 ? .07 + .194 * follow : .782 - .497 * follow
        hand = k < 0 ? .294 + .19 * sin(follow * PI) : .055
      } else if (dance) {
        upper = -.45 + .44 * k * sin(beat)
        spread = 1.204 + .721 * k * sin(beat)
        lower = -.489 + .197 * k * sin(beat)
        out = k * (.537 + .865 * k * sin(beat + .345))
        hand = .34 * sin(2 * beat)
      }
      rotate(l.arm, upper, twist, k * spread)
      rotate(l.elbow, lower, 0, out)
      const wrist = relaxed || build && mode === 'walk' ? .206 : .096
      rotate(l.hand, hand, mode === 'wave' && k < 0 ? k * 1.35 : k * wrist, .06 * k)
    }

    // Blend only continuous on-foot transitions. Seating must align immediately with the vehicle.
    if (mode !== state) {
      previous.set(last)
      change = state && !sitting && !seated(state) && mode !== 'board' && state !== 'board' && time > lastTime && time - lastTime < .17
        ? lastTime : time - 1
      state = mode
    }
    if (time < lastTime) change = time - 1
    lastTime = time
    const f = clamp((time - change) / (mode === 'jump' || mode === 'throw' ? .077 : .128))
    const mix = f * f * (3 - 2 * f)
    for (let i = 0; i < last.length; i++) {
      last[i] = previous[i] + (target[i] - previous[i]) * mix
    }
    for (let i = 0; i < count; ++i) {
      const j = i * 3
      bones[i].rotation.set(last[j], last[j + 1], last[j + 2], 'ZXY')
    }
    bones[hip].position.fromArray(last, count * 3)
    // Move the chest rather than translating the soles during inhalation.
    if (build) bones[spine].position.y = spineHeight + .0035 * breath
    if(umbrella&&!canopy)canopy=openUmbrella(body,bones[limbs[1].hand],seed)
    if(canopy)canopy(time,umbrella)
    if((carried>=0||mode==='dine')&&!item)item=holdItem(body,bones[limbs[0].hand],bones[limbs[1].hand])
    if(item)item(carried,mode==='dine'?bite:-1)
    // Stow the bag in motor vehicles with a backrest, keeping the single skinned mesh.
    bones[harness].scale.setScalar(mode === 'read' || mode === 'ask' || mode === 'listen' || mode === 'sit' || mode === 'drive' ? .001 : 1)
    const blink = (t + .26 * sin(t * .73) + 1.42) / 4.77
    bones[eyes].scale.y = .105 + .895 * clamp(Math.abs(blink - Math.round(blink)) * 49)
  }
  pose('idle', 0)
  state = undefined
  const armature = (l: Limb) => ({
    arm: bones[l.arm], elbow: bones[l.elbow], wrist: bones[l.hand], fingers: bones[l.fingers],
    thigh: bones[l.leg], knee: bones[l.knee], ankle: bones[l.foot],
  })
  const controls = {
    hips: bones[hip], spine: bones[spine], head: bones[head], eyes: bones[eyes],
    straps: bones[harness], bag: bones[bag], right: armature(limbs[0]), left: armature(limbs[1]),
  }
  function dispose() {
    body.skeleton.dispose()
    if (profile) body.geometry.dispose()
  }
  return { root, body, controls, clothing: person, rightHand: controls.right.wrist, pose, dispose }
}
