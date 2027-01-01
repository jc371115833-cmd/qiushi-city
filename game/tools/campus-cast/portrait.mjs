// Render the actual installed skin on the same walker and in the same
// A-to-idle retarget as gameplay. A card never loads its model in the game.
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { bindGuestRig } from '../../expansions/characters/index.ts'
import { createGesture } from '../../engine/avatar/gestures.js'

const loader = new GLTFLoader()
export async function renderCards(ids) {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
  renderer.setSize(1080, 1080)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 540
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  const output = []
  for (const id of ids) {
    const { scene: driver, animations } = await loader.loadAsync('/assets/character/student.glb')
    const { scene: model } = await loader.loadAsync('/expansions/' + id + '/' + id + '.glb')
    const scene = new T.Scene()
    scene.add(model, driver)
    driver.visible = false
    const rig = bindGuestRig(model, driver)
    const mixer = new T.AnimationMixer(driver)
    mixer.clipAction(animations.find(clip => clip.name === 'idle')).play()
    mixer.setTime(.37)
    const mini = id.endsWith('-mini')
    const brand = id.replace('-mini', '')
    const [angle, color] = { deepseek: [.285, '#a4cffb'], chatgpt: [-.245, '#81d9bc'], claude: [-.285, '#ffb787'] }[brand]
    if (mini) createGesture(driver).apply('wave', .77, false)
    rig.sync()
    const sky = new T.HemisphereLight(0xfffaf6, 0xffe8dc, 1.92)
    const key = new T.DirectionalLight(0xfff9f4, 1.87)
    const rim = new T.DirectionalLight(0xd7f1ff, 2.54)
    key.position.set(-3, 6, 5)
    rim.position.set(2, 4, -4)
    scene.add(sky, key, rim)
    const camera = new T.PerspectiveCamera(23, 1, .06, 8)
    const point = rig.head.getWorldPosition(new T.Vector3())
    point.y -= mini ? .109 : .078
    const distance = mini ? 2.164 : 1.534
    const turn = mini ? -.35 : angle
    camera.position.set(distance * Math.sin(turn), point.y + .137, distance * Math.cos(turn))
    camera.lookAt(point)
    renderer.render(scene, camera)
    const background = ctx.createRadialGradient(205, 267, 10, 205, 267, 371)
    background.addColorStop(0, '#fffef7')
    background.addColorStop(1, color)
    ctx.fillStyle = background
    ctx.fillRect(0, 0, 540, 540)
    ctx.drawImage(renderer.domElement, 0, 0, 540, 540)
    output.push(canvas.toDataURL('image/webp', .91).split(',')[1])
  }
  renderer.dispose()
  return output
}
