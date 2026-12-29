import { SkinnedMesh } from 'three'
import { loadStudentModel } from './studentModel'
import { dress } from './appearance.js'
import type { Profile } from '../../platform/identity'
import { loadPortraits, updatePortrait, releaseFace } from './faces.js'
import { bindStudentPose, type PoseControls } from './pose'

/** Load the shared art once. The live player and a photo cast need independent skeletons. */
export async function loadStudent() {
  const [{ create }] = await Promise.all([loadStudentModel(), loadPortraits()])
  return (controls: PoseControls, look: number, face: number, portrait: Profile | null = null) => {
    const model = create()
    const body = model.getObjectByName('casual-walker')
    if (!(body instanceof SkinnedMesh)) throw new Error('角色模型缺少蒙皮')
    dress(model, look, { face, portrait })
    const rig = bindStudentPose(model, controls)
    rig.sync()
    // Poses range from tucked jumps to outstretched gliding. Avoid computing
    // a bound from just the first rendered pose (or all vertices every frame).
    body.frustumCulled = false
    let last = 0
    return {
      model,
      rig,
      animate(time: number, greeting: boolean) {
        rig.sync()
        updatePortrait(model, Math.max(0, Math.min(.1, time - last)), greeting)
        last = time
      },
      dispose() {
        model.removeFromParent()
        releaseFace(model)
        body.skeleton.dispose()
        // dress() allocates the colour attribute per body. The decal, base head,
        // hair, backpack, materials and textures stay in the shared caches.
        body.geometry.dispose()
      },
    }
  }
}

export type StudentFactory = Awaited<ReturnType<typeof loadStudent>>
