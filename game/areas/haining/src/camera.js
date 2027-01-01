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
  ['entrance', [[307, 574, 1.48], [307, 548, 0.38]]],
  ['south', [[307, 558, 1.07], [307, 584, 0.08]]],
  ['south-aerial', [[307, 552, 74], [307, 588, 0]]],
  ['shore', [[251, 341, 12.8], [351, 290, 5]]],
  ['college', [[468, 298, 6.8], [455, 286, 2.35]]],
  ['lake', [[249, 318, 9], [340, 323, 5]]],
  ['hall', [[307, 426, 5.2], [307, 397, 4.1]]],
  ['hall-bridge', [[307, 364, 4.7], [307, 397, 3.3]]],
  ['hall-side', [[289, 417, 4.7], [307, 397, 3.6]]],
  ['hall-roof', [[307, 354, 24], [307, 397, 3]]],
  ['bay', [[435.3, 541, 1.15], [442, 540.3, 0.39]]],
  ['bay-bank', [[438, 540, 0.66], [441.4, 541.1, 0.18]]],
  ['bay-south', [[430.4, 540.2, 1.15], [429.3, 545, 0.36]]],
  ['bay-aerial', [[443, 572, 22], [434, 531, 0.3]]],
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
