import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { bindSwitcher } from '../../../platform/switcher'
import { buildCampus } from './model.js'

const renderer = new T.WebGLRenderer({ antialias: true })
document.body.prepend(renderer.domElement)
const scene = new T.Scene()
scene.background = new T.Color(0xc7e1ee)
const camera = new T.PerspectiveCamera(54, 1, 0.12, 2200)
const controls = new OrbitControls(camera, renderer.domElement)
controls.maxPolarAngle = Math.PI * 0.489
controls.maxDistance = 900
controls.minDistance = 1
const sun = new T.DirectionalLight(0xfff4da, 2.1)
sun.position.set(-220, 460, 160)
scene.add(sun, new T.HemisphereLight(0xf4faff, 0xc6b69c, 1.65))

const textures = import.meta.glob('../assets/*.jpg', { eager: true, import: 'default', query: '?url' })
const loader = new T.TextureLoader()
async function surface(name) {
  const [map, normalMap, roughnessMap] = await Promise.all(
    ['Color', 'NormalDX', 'Roughness'].map(async (suffix) => {
      const tex = await loader.loadAsync(textures['../assets/' + name + '_' + suffix + '.jpg'])
      tex.wrapS = tex.wrapT = T.RepeatWrapping
      tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy())
      return tex
    }),
  )
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshStandardMaterial({
    map,
    normalMap,
    roughnessMap,
    normalScale: new T.Vector2(1, -1),
    side: T.DoubleSide,
  })
}

// Keep the original material IDs, batching each landmark independently for frustum culling.
function populate(materials) {
  const { vertices: v, groups, roadStart } = buildCampus()
  const color = new T.Color()
  for (const [i, group] of groups.entries()) {
    const stop = groups[i + 1]?.start ?? v.length / 5
    const buckets = [[], [], [], []]
    for (let j = group.start; j < stop; j += 3) {
      const k = j * 5
      const id =
        j < roadStart ? 0 : v[k + 4] === 2 ? 1 : v[k + 3] !== 0xccc2b1 ? 0 : group.name === 'Kerb' ? 3 : 2
      buckets[id].push(k)
    }
    buckets.forEach((starts, id) => {
      if (!starts.length) return
      const pos = new Float32Array(starts.length * 9)
      const attr = new Float32Array(starts.length * (id ? 6 : 9))
      let p = 0,
        a = 0
      for (const start of starts) {
        for (let k = start; k < start + 15; k += 5) {
          pos[p++] = v[k]
          pos[p++] = v[k + 1]
          pos[p++] = v[k + 2]
          if (id) {
            attr[a++] = (v[k] * 57) / 27.5 / 3.5
            attr[a++] = (-v[k + 2] * 57) / 27.5 / 3.5
          } else {
            color.setHex(v[k + 3])
            color.toArray(attr, a)
            a += 3
          }
        }
      }
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.BufferAttribute(pos, 3))
      geo.setAttribute(id ? 'uv' : 'color', new T.BufferAttribute(attr, id ? 2 : 3))
      geo.computeVertexNormals()
      scene.add(new T.Mesh(geo, materials[id]))
    })
  }
}

const views = [
  ['南门', [344, 595, 55], [307, 539, 0]],
  ['东路口', [453, 351, 38], [428, 316, 0]],
  ['过街', [431, 326, 1.55], [429, 322.6, 0.04]],
  ['求是桥', [340, 361, 28], [307, 322, 4]],
  ['全校', [340, 351, 610], [340, 350, 0]],
]
function render() {
  renderer.render(scene, camera)
}
function resize() {
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
  renderer.setSize(innerWidth, innerHeight)
  render()
}
async function start() {
  populate([
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    ...(await Promise.all(['Asphalt015', 'PavingStones036', 'Concrete031'].map(surface))),
  ])
  const panel = document.querySelector('#views')
  for (const [label, [x, z, h], [tx, tz, th]] of views) {
    const button = document.createElement('button')
    button.textContent = label
    button.onclick = () => {
      for (const item of panel.children) item.setAttribute('aria-pressed', String(item === button))
      camera.position.set(x, h, z)
      controls.target.set(tx, th, tz)
      controls.update()
    }
    panel.append(button)
  }
  panel.firstElementChild.click()
  controls.addEventListener('change', render)
  window.addEventListener('resize', resize)
  bindSwitcher(document.querySelector('[data-switch-area]'))
  resize()
  window.dispatchEvent(new Event('campus-ready'))
  document.querySelector('[data-boot]').hidden = true
}
start().catch((error) => {
  document.querySelector('[data-boot-status]').textContent = '未能载入校园，请重试'
  const retry = document.querySelector('[data-boot-retry]')
  retry.hidden = false
  retry.onclick = () => location.reload()
  console.error(error)
})
