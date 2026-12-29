import { Rig, type Sculpt, type Tint, type Loop, type V, TAU, sin, cos, max, clamp, tone, blend } from '../../../../../engine/avatar/sculpt/peopleMesh'
import type { SkinnedMesh } from 'three'

const coats = [
  [0x68665b, 0x3b3733, 0xe9e3cf],
  [0xd68439, 0x9a5528, 0xfff1d7],
  [0x677791, 0x424b6a, 0xf6f5eb],
  [0xe8e1cc, 0x877b66, 0xfffaed],
  [0xba723d, 0x382e2b, 0xf5e8dd],
  [0xf1c99a, 0xc79063, 0xfff4e5],
  [0x32353c, 0x242529, 0xf6f5eb],
  [0xf2eee9, 0xa8a4a0, 0xfffafa],
]

function catHead(s: Sculpt, h: number, lids: number, coat: Tint, stripe: Tint, bib: Tint, eyes: number) {
  s.loft(h, coat, [
    [.231, .028, .033, .257, 0, bib], [.245, .051, .053, .255, 0, bib],
    [.261, .067, .065, .246], [.282, .07, .067, .241],
    [.313, .063, .062, .239], [.332, .052, .053, .235],
    [.346, .036, .031, .23], [.35, .012, .016, .231],
  ], 14, .88)
  s.oval(h, bib, [0, .25, .295], [.031, .017, .025], 9, 5)
  for (const k of [-1, 1]) {
    const ear = (c: Tint, a: V, b: V, d: V) => s.patch(h, c, [a, b, d], k < 0)
    const inner: V = [k * .019, .327, .277]
    const outer: V = [k * .067, .303, .241]
    const tip: V = [k * .064, .377, .242]
    const back: V = [k * .044, .307, .193]
    const fold: V = [k * .044, .34, .212]
    ear(coat, inner, outer, tip)
    ear(tone(coat, .75), back, inner, fold)
    ear(coat, fold, inner, tip)
    ear(stripe, outer, back, fold)
    ear(stripe, outer, fold, tip)
    ear(0xe79b82, [k * .028, .329, .272], [k * .06, .315, .251], [k * .062, .369, .249])
    s.strand(h, coat, [[k * .019, .327, .277, .005], [k * .047, .357, .255, .004], [k * .064, .377, .242, .0017]], 5)
    s.strand(h, stripe, [[k * .066, .303, .241, .005], [k * .068, .342, .241, .004], [k * .064, .377, .242, .0017]], 5)
    const yaw = k * .41
    s.oval(lids, stripe, [k * .028, .295, .297], [.016, .0127, .007], 10, 5, [0, yaw, k * .22])
    s.oval(lids, eyes, [k * .029, .295, .3], [.014, .0106, .007], 9, 5, [0, yaw, k * .22])
    s.oval(lids, 0x161714, [k * .028, .295, .305], [.005, .0096, .003], 8, 5, [0, yaw, 0])
    s.oval(lids, 0xffffff, [k * .028 - .002, .3, .308], [.002, .002, .0015], 6, 3)
    s.oval(h, bib, [k * .014, .264, .307], [.02, .015, .017], 9, 5)
    s.strand(h, tone(stripe, .68), [
      [0, .264, .322, .0013], [k * .008, .257, .32, .001], [k * .016, .258, .319, .0007],
    ], 4)
    for (let j = -1; j <= 1; ++j) {
      s.strand(h, 0xe9decd, [
        [k * .023, .263 + j * .002, .317, .0009],
        [k * .066, .265 + j * .011, .333, .00065],
        [k * .099, .258 + j * .023, .327, .0002],
      ], 3)
    }
    s.strand(h, stripe, [
      [k * .018, .313, .293, .001], [k * .024, .332, .284, .005],
      [k * .026, .343, .259, .007], [k * .028, .345, .226, .003],
    ], 5)
    s.strand(h, stripe, [
      [k * .042, .281, .298, .001], [k * .059, .28, .279, .004],
      [k * .069, .29, .248, .003],
    ], 5)
  }
  s.oval(h, 0xd67f75, [0, .274, .321], [.01, .006, .006], 8, 4)
  s.patch(h, 0xa95454, [[-.007, .274, .327], [0, .265, .325], [.007, .274, .327]])
}

export function createCat(seed: number) {
  const which = Math.abs(Math.floor(seed)) % coats.length
  const [coat, stripe, bib] = coats[which]
  const rig = new Rig()
  const body = rig.joint('Body', null, 0, .211)
  const head = rig.joint('Head', body, 0, .25, .179)
  const lids = rig.joint('Eyes', head, 0, .295, .299)
  const base = rig.joint('Tail.1', body, 0, .247, -.206)
  const mid = rig.joint('Tail.2', base, 0, .314, -.347)
  const end = rig.joint('Tail.3', mid, 0, .444, -.375)
  const limbs = [-1, 1].flatMap(k => [-1, 1].map(f => {
    const x = k * .049
    const z = f * .142
    const joint = rig.joint('Upper paw', body, x, .223, z)
    const knee = rig.joint('Lower paw', joint, x, .107, z)
    return { k, f, x, z, joint, knee }
  }))
  const root = rig.skin('Campus cat • ' + which, s => {
    // Build bands into the surface so the markings stay flush from every viewing angle.
    const shape: Loop[] = [
      [-.228, .024, .029], [-.212, .054, .059], [-.194, .073, .077],
    ]
    for (let i = 0; i < 25; i++) {
      const z = -.176 + .01325 * i
      const shoulder = .5 + .5 * cos((z + .16) * 21)
      shape.push([z, .068 + .015 * shoulder, .08 + .008 * shoulder])
    }
    shape.push([.161, .072, .083], [.181, .06, .068], [.197, .042, .052])
    const warm = blend(bib, coat, .44)
    const fleck = blend(stripe, coat, .23)
    s.loft(body, coat, shape, 16, 1, (p, a, j) => {
      const z = p.y
      p.y = .212 + .029 * clamp((z - .102) * 10) - p.z
      p.z = z + clamp(1 - (z * 4.3) ** 4) * (.011 * cos(3 * a + 5 * z) + .004 * sin(4 * a + j * .46))
      return .91 - .14 * cos(a)
    }, true, (a, j) => {
      if (cos(a) > .63 - clamp((j - 22) * .073)) return bib
      if (cos(a) > .38) return warm
      if (which === 2) return coat
      if (which === 4) return sin(a * 2 + j * .38) > .53 ? stripe : coat
      if (cos(a) < -.97) return fleck
      if (j % 4 === 1 && cos(a) < .14 + .18 * sin(j)) return stripe
      if (j % 4 === 2 && cos(a) < -.27 + .27 * sin(j + 4)) return fleck
      return coat
    })
    s.oval(body, bib, [0, .209, .165], [.061, .073, .054], 9, 5, [.33, 0, 0])
    s.strand(body, coat, [
      [0, .236, .146, .069], [0, .265, .195, .058], [0, .271, .228, .05],
    ], 10)
    catHead(s, head, lids, coat, stripe, bib, which % 2 ? 0x9cbd7d : 0xd6bd62)

    const tip = which === 2 ? bib : stripe
    s.strand(base, coat, [
      [0, .247, -.185, .029], [0, .251, -.273, .023],
      [0, .281, -.32, .022, .022, 1, [base, mid, .25]],
      [0, .314, -.347, .021, .021, 1, [base, mid, .5]],
      [0, .342, -.359, .021, .021, 1, [base, mid, .85]],
      [0, .354, -.364, .021, .021, 1, mid],
      [0, .377, -.369, .021, .021, 1, mid],
      [0, .389, -.371, .021, .021, 1, mid],
      [0, .412, -.373, .02, .02, 1, mid],
      [0, .425, -.374, .02, .02, 1, [mid, end, .19]],
      [0, .447, -.375, .02, .02, 1, [mid, end, .59]],
      [0, .461, -.373, .02, .02, 1, [mid, end, .88]],
      [0, .482, -.37, .019, .019, 1, end],
      [0, .496, -.363, .019, .019, 1, end],
      [0, .51, -.352, .018, .018, 1, end],
      [0, .518, -.337, .016, .016, 1, end],
      [0, .52, -.31, .01, .01, 1, end],
      [0, .515, -.303, .004, .004, 1, end],
    ], 9, [1, 0, 0], [
      coat, coat, coat, coat, coat, stripe, stripe, coat, coat, stripe, stripe, coat, coat, tip, tip, tip, tip, tip,
    ])
    for (const { x, z, f, joint, knee } of limbs) {
      const rear = f < 0
      const ankle = rear ? z - .02 : z + .005
      s.loft(joint, coat, [
        [.018, .015, .018, ankle, x, bib, knee],
        [.06, .016, .017, ankle, x, bib, knee],
        [.067, .017, .018, ankle, x, blend(bib, coat, .78), knee],
        [.105, .019, .022, rear ? z - .034 : z, x, coat, [joint, knee, .57]],
        [.145, .026, rear ? .041 : .025, z, x],
        [.194, .038, rear ? .056 : .043, z, x],
        [.242, .036, .049, z, x, coat, [joint, body, .28]],
        [.271, .026, .029, z, x, coat, body],
      ], 8)
      s.oval(knee, bib, [x, .017, ankle + .012], [.022, .017, .031], 8, 4)
    }
  })
  const bones = rig.bones
  function pose(time: number, running: boolean) {
    const t = time + which * .79
    const cycle = t * TAU * 2.67
    const breathe = sin(t * 3.08)
    bones[body].position.y = running ? .207 + .014 * sin(2 * cycle) : .211 + .0017 * breathe
    bones[body].rotation.x = running ? .085 * sin(cycle) : .009 * breathe
    bones[head].rotation.set(
      running ? .094 - .084 * sin(cycle) : -.093 + .063 * sin(t * 1.53),
      (running ? .12 : .46) * sin(t * .94), .072 * cos(t * 1.72),
    )
    const blink = (t + .3 * breathe + 1.84) / 5.22
    bones[lids].scale.y = running ? 1 : .079 + .921 * clamp(Math.abs(blink - Math.round(blink)) * 19)
    bones[base].rotation.set(running ? -.73 : .06 * breathe, (running ? .17 : .32) * sin(t * 1.83), 0)
    bones[mid].rotation.set(running ? -.18 : -.072 * cos(t * 2.41), .086 * sin(t * 2.52), .32 * sin(t * 1.83 - .8))
    bones[end].rotation.set(.26 * sin(t * 2.15), 0, .55 * sin(t * 1.83 - 1.7))
    for (const { k, f, joint, knee } of limbs) {
      const stride = cycle + (k * f < 0 ? Math.PI : 0)
      const fold = max(0, sin(stride))
      bones[joint].rotation.x = running ? .69 * cos(stride) + .28 * fold : 0
      bones[knee].rotation.x = running ? -.69 * fold : 0
    }
  }
  pose(0, false)
  return { root, pose, dispose: () => (root.children[0] as SkinnedMesh).skeleton.dispose() }
}
