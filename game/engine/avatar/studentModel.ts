import { DefaultLoadingManager, LoadingManager, Mesh, SkinnedMesh } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { asset } from '../../assets/catalog.js'

// Keep both attempts inside the 90 s page watchdog, leaving time for the
// campus scripts and scene. An explicit signal also works in WebViews where
// Three's LoadingManager cannot merge signals to abort its FileLoader.
async function download(url: string, cache: RequestCache) {
  const controller = new AbortController()
  const abort = () => controller.abort()
  const limit = setTimeout(abort, 22000)
  const stalled = () => setTimeout(abort, 6500)
  let idle = stalled()
  try {
    let response = await fetch(url, { cache, signal: controller.signal, priority: 'high' })
    if (!response.ok) {
      abort()
      throw Error('Student model HTTP ' + response.status)
    }
    // Let slow connections keep making progress. If the server stops sending
    // data, retry much earlier. Older WebViews still get the overall deadline.
    if (response.body?.pipeThrough && typeof TransformStream === 'function') {
      response = new Response(response.body.pipeThrough(new TransformStream({
        transform(chunk, sink) {
          clearTimeout(idle)
          idle = stalled()
          sink.enqueue(chunk)
        },
      })))
    } else clearTimeout(idle)
    const bytes = await response.arrayBuffer()
    // Static hosts can return an HTML error page with 200, or a truncated GLB.
    const header = new DataView(bytes)
    if (bytes.byteLength < 12 || header.getUint32(0, true) !== 0x46546c67 ||
        header.getUint32(8, true) !== bytes.byteLength) throw Error('Incomplete student model')
    return bytes
  } finally {
    clearTimeout(idle)
    clearTimeout(limit)
  }
}

async function studentAsset() {
  const source = asset('character/student.glb')
  const url = DefaultLoadingManager.resolveURL(source)
  if (typeof location === 'undefined' || !/^https?:$/.test(new URL(url, location.href).protocol)) {
    return new GLTFLoader().loadAsync(source)
  }
  // A single logical progress item spans both attempts. A transient network
  // failure must not reject loadCampus before walker.ready can recover.
  DefaultLoadingManager.itemStart(url)
  try {
    const bytes = await download(url, 'default').catch(() => download(url, 'reload'))
    // The student GLB embeds all three textures. Decode only once and keep
    // texture events out of the scene's required-resource manager.
    return await new GLTFLoader(new LoadingManager()).parseAsync(bytes, '')
  } finally {
    DefaultLoadingManager.itemEnd(url)
  }
}

async function prepareStudent() {
  const { scene, animations } = await studentAsset()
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
