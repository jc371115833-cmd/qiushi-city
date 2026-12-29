import { Mesh, SkinnedMesh } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { asset } from '../../assets/catalog.js'

async function prepareStudent() {
  const { scene, animations } = await new GLTFLoader().loadAsync(asset('character/student.glb'))
  scene.traverse(obj => {
    if (obj instanceof Mesh) obj.castShadow = obj.receiveShadow = true
    // The jacket tint is stored relative to the neutral 101/255 vertex color.
    if (obj instanceof SkinnedMesh) obj.material.color.setScalar(255 / 101)
  })
  return { animations, create: () => clone(scene) }
}

// The walker, studio and photo cast can request the same GLB concurrently.
// Share only its neutral art and clips. Each actor gets an independent rig.
let student: ReturnType<typeof prepareStudent> | undefined
export function loadStudentModel() {
  return student ??= prepareStudent().catch(error => {
    student = undefined
    throw error
  })
}
