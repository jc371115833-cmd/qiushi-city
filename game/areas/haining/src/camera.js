import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { metres } from './model.js'
import { $ } from './hud.js'

const views = [
  ['南门', [344, 595, 55], [307, 539, 0]],
  ['东路口', [453, 351, 38], [428, 316, 0]],
  ['过街', [431, 326, 1.55], [429, 322.6, 0.04]],
  ['启尔桥', [340, 361, 28], [307, 322, 4]],
  ['全校', [340, 351, 610], [340, 350, 0]],
]

const slots = ['gate', 'east', 'crossing', 'bridge', 'campus']
// Keep the five survey buttons unchanged. Named compositions also allow
// the title and courtyard framing to be recorded again for the gallery.
const gallery = new Map([
  ['shore', [[251, 341, 12.8], [351, 290, 5]]],
  ['college', [[468, 298, 6.8], [455, 286, 2.35]]],
  ['lake', [[249, 318, 9], [340, 323, 5]]],
])
const position = ([x, z, h]) => new T.Vector3(x, h, z).multiplyScalar(metres)
export function survey(camera, canvas, done) {
  let controls, touchAction
  const nav = $('#camera-nav')
  function look(eye, target) {
    camera.position.copy(position(eye))
    if (controls) {
      controls.target.copy(position(target))
      controls.update()
    } else camera.lookAt(position(target))
  }
  for (const [name, eye, target] of views) {
    const button = document.createElement('button')
    button.textContent = name
    button.onclick = () => {
      for (const b of $('#views').children) b.setAttribute('aria-pressed', String(b === button))
      look(eye, target)
    }
    $('#views').append(button)
  }
  function close() {
    if (!controls) return
    controls.dispose()
    // OrbitControls leaves an inline 'auto' that defeats the touch
    // look controls. Restore the value from before entering the survey.
    canvas.style.touchAction = touchAction
    controls = null
    nav.hidden = true
    done()
  }
  $('#close-views').onclick = close
  return {
    close,
    home(t) {
      const portrait = T.MathUtils.clamp((0.95 - camera.aspect) / 0.55, 0, 1)
      look([251, 341 + 4 * Math.sin(t * 0.08), 12.8], [351, 290 + 30 * portrait, 5])
    },
    open(view) {
      touchAction = canvas.style.touchAction
      controls = new OrbitControls(camera, canvas)
      controls.maxPolarAngle = Math.PI * 0.489
      controls.minDistance = metres
      controls.maxDistance = metres * 900
      nav.hidden = false
      const composition = gallery.get(view)
      if (composition) {
        for (const button of $('#views').children) button.setAttribute('aria-pressed', 'false')
        look(composition[0], composition[1])
      } else $('#views').children[Math.max(0, slots.indexOf(view))].click()
    },
    get focus() { return controls?.target },
    get active() { return !!controls },
  }
}

export function trail(scene, ground) {
  const dots = new T.InstancedMesh(new T.SphereGeometry(0.1, 7, 5),
    new T.MeshBasicMaterial({ toneMapped: false }), 72)
  dots.frustumCulled = false
  scene.add(dots)
  const matrix = new T.Matrix4(), walk = new T.Color(0xffcf53), ride = new T.Color(0x71e4ff)
  let path, cycling
  return (line, visible, riding = false) => {
    dots.visible = visible && !!line.length
    if (!dots.visible || line === path && cycling === riding) return
    path = line
    cycling = riding
    let n = 0, step = 1, colour = riding ? ride : walk
    for (let i = 1; i < line.length && n < 72; i++) {
      const a = line[i - 1], b = line[i], dx = b.x - a.x, dz = b.z - a.z
      if (a.dismount) colour = walk
      const distance = Math.hypot(dx, dz)
      while (step < distance && n < 72) {
        const x = a.x + dx * step / distance, z = a.z + dz * step / distance
        dots.setColorAt(n, colour)
        dots.setMatrixAt(n++, matrix.makeTranslation(x * metres, ground.height(x, z) * metres + 0.19, z * metres))
        step += 0.9
      }
      step -= distance
    }
    dots.count = n
    dots.instanceMatrix.needsUpdate = true
    if (dots.instanceColor) dots.instanceColor.needsUpdate = true
  }
}
