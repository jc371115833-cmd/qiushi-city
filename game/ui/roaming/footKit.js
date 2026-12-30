import * as T from 'three'
import { icon } from '../icons'
import { createBoost } from './boost.js'

// One reusable, folded paper glider. Flight starts in camera space and then
// follows a world-space arc independently of subsequent camera movement.
export function paperGlider(scene, floor, passable = () => true) {
  const geometry = new T.BufferGeometry()
  const nose = [0, .04, -.54], keel = [0, -.09, .34]
  const vertices = []
  for (const side of [-1, 1]) {
    const fold = [side * .064, .02, .32]
    vertices.push(...nose, ...fold, side * .42, .085, .39, ...nose, ...keel, ...fold)
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geometry.computeVertexNormals()
  const plane = new T.Mesh(geometry, new T.MeshLambertMaterial({ color: 0xfff3bd, side: T.DoubleSide }))
  plane.name = '纸飞机'
  plane.visible = false
  scene.add(plane)
  let t = 0, yaw = 0, vy = 0
  function launch(pos, angle) {
    if (plane.visible) return false
    plane.visible = true
    t = 0
    yaw = angle
    vy = 3.2
    plane.position.set(pos.x + .32 * Math.cos(yaw), pos.y + 1.48, pos.z + .32 * Math.sin(yaw))
    return true
  }
  function step(dt) {
    if (!plane.visible) return
    t += dt
    yaw += Math.sin(t * 3) * dt * .22
    const speed = 14 * Math.exp(-.33 * t)
    const next = plane.position
    next.x += Math.sin(yaw) * speed * dt
    next.z -= Math.cos(yaw) * speed * dt
    next.y += vy * dt
    vy -= (3.6 + vy * .85) * dt
    plane.rotation.set(Math.atan2(vy, speed), -yaw, -.35 * Math.sin(t * 3), 'YXZ')
    if (t > 4 || !passable(next) || next.y <= floor(next.x, next.z, next.y) + .09) plane.visible = false
  }
  return { launch, step, get flying() { return plane.visible } }
}

// Yuquan's Q already has charged throws, football and contextual minigames.
// Share its desktop button, leaving the native touch arc and release logic intact.
export function createFootKit({ scene, floor, spots, language = undefined, allowed, passable = (_point) => true, native = false }) {
  const boost = createBoost(scene, floor, spots, language, allowed)
  const glider = native ? null : paperGlider(scene, floor, passable)
  const button = document.createElement('button')
  button.id = 'paper'
  button.className = 'glass'
  button.hidden = true
  button.setAttribute('aria-keyshortcuts', 'Q')
  const label = () => {
    const name = language?.tr('纸飞机', 'Glider') ?? '纸飞机'
    button.title = native ? '按住 Q 蓄力，松开投掷纸飞机或射门' : name + ' (Q)'
    button.innerHTML = icon('plane') + '<span>' + name + '</span><kbd>Q</kbd>'
  }
  if (language?.watch) language.watch(label)
  else label()
  document.querySelector('#hud').append(button)
  let origin, angle
  function launch() {
    return !!origin && allowed() && !!glider?.launch(origin, angle)
  }
  if (native) button.dataset.key = 'KeyQ'
  else button.onclick = launch
  function update(dt, pos, yaw, walking, moving) {
    const available = walking && allowed()
    glider?.step(dt)
    origin = available ? pos : undefined
    angle = yaw
    if (button.hidden === available && (!native || !button.classList.contains('held'))) button.hidden = !available
    if (button.disabled !== !!glider?.flying) button.disabled = !!glider?.flying
    return boost.update(dt, pos, available, moving)
  }
  return { activate: boost.activate, launch, update }
}
