import { Vector3 } from 'three'
import { createCyclist, createRiderRig } from '../../../engine/avatar/cycling.js'

// The shuttle has its own seat, wheel and pedals. The bicycle and the
// shuttle share the same skeleton but never apply two poses in one frame.
export function rider(root) {
  const cycle = createCyclist(root)
  const { bones, bag, start, reset, torso, reach, aim, grasp } = createRiderRig(root)
  const target = new Vector3(), hint = new Vector3(), side = new Vector3()
  function drive(steering) {
    start(.32,1.012,.235)
    if (bag) bag.visible = false
    torso('hips', .03, 0, 0)
    torso('spine', .04, 0, 0)
    torso('spine1', .09, 0, 0)
    torso('chest', .15, 0, 0)
    torso('neck', .08, .15 * steering, 0)
    torso('head', .03, .43 * steering, 0)
    for (const s of [-1,1]) {
      const suffix = s > 0 ? '_L' : '_R'
      const hand = bones.get('hand' + suffix), ankle = bones.get('foot' + suffix)
      target.set(.32 + .16 * s,.676,.694)
      reach(bones.get('thigh' + suffix),bones.get('calf' + suffix),ankle,target,
        hint.set(.12*s, .89, 1),side.set(-1,0,0))
      aim(ankle,hint.set(0,-.4,1),side.set(-1,-.27*s,0))
      aim(bones.get('toe' + suffix),hint.set(0,-.05,1),side.set(-.36,-.93*s,0))
      target.set(.32 + .18*s*Math.cos(steering),1.19 + s*.14*Math.sin(steering),.766)
      reach(bones.get('upperarm' + suffix),bones.get('forearm' + suffix),hand,target,
        hint.set(.48*s,-1,-.56),side.set(-1,0,0))
      aim(hand,hint.set(0,.17,1),side.set(0,-s,0))
      grasp(s,suffix)
    }
  }
  return {
    reset() { reset(); cycle.reset() },
    apply: cycle.apply,
    drive,
  }
}
