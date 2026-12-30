import { equipGuest, removeGuest, syncGuest } from './guests'
import { Group, Mesh, SkinnedMesh } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { asset } from '../../assets/catalog.js'
import { dress } from './appearance.js'
import { loadPortraits, releasePortrait, updatePortrait } from './faces.js'
import { bindStudentPose, type PoseControls } from './pose'
import { equipHazumi, removeHazumi, syncHazumi } from './hazumi'
import { fitSpine } from './physique'
import type { Profile } from '../../platform/identity'

/** Load the shared art once. The live player and a photo cast need independent skeletons. */
export async function loadStudent() {
  const [{ scene }] = await Promise.all([
    new GLTFLoader().loadAsync(asset('character/student.glb')),
    loadPortraits(),
  ])
  scene.traverse((obj) => {
    if (obj instanceof Mesh) obj.castShadow = obj.receiveShadow = true
  })
  return (controls: PoseControls, look: number, face: number, portrait: Profile | null = null) => {
    const model = clone(scene)
    const body = model.getObjectByName('casual-walker')
    if (!(body instanceof SkinnedMesh)) throw new Error('角色模型缺少蒙皮')
    dress(model, look, { face, portrait })
    fitSpine(model, portrait)
    const driver = bindStudentPose(model, controls)
    driver.sync()
    if (portrait?.hazumi) equipHazumi(model, portrait)
    const host = portrait?.natural ? new Group().add(model) : model
    if (portrait?.natural) equipGuest(host, model, portrait)
    const rig = portrait?.natural ? {
      ...driver,
      sync() { driver.sync(); syncGuest(host, 1 - controls.eyes.scale.y) },
    } : portrait?.hazumi ? {
      ...driver,
      sync() { driver.sync(); syncHazumi(model) },
    } : driver
    // Poses range from tucked jumps to outstretched gliding. Avoid computing
    // a bound from just the first rendered pose (or all vertices every frame).
    body.frustumCulled = false
    let last = 0
    return {
      model: host,
      rig,
      animate(time: number, greeting: boolean) {
        rig.sync()
        if (!portrait?.hazumi && !portrait?.natural) updatePortrait(model, Math.max(0, Math.min(.1, time - last)), greeting)
        last = time
      },
      dispose() {
        host.removeFromParent()
        removeGuest(host)
        removeHazumi(model)
        releasePortrait(model)
        body.skeleton.dispose()
        // dress() allocates the colour attribute per body. The decal, atlas,
        // hair, backpack, materials and textures stay in the shared caches.
        body.geometry.dispose()
      },
    }
  }
}

export type StudentFactory = Awaited<ReturnType<typeof loadStudent>>
