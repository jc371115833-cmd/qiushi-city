import { foldedGlider } from '../../engine/scene/glider.js'
import { icon } from '../icons'
import { createBoost } from './boost.js'
import { createPaperRally } from './paperRally.js'

// One reusable, folded paper glider. Flight starts in camera space and then
// follows a world-space arc independently of subsequent camera movement.
export function paperGlider(scene, floor, passable = () => true) {
  const plane = foldedGlider()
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
/**
 * @param {{
 *   scene: T.Scene, floor: (x: number, z: number, y: number) => number, spots?: number[][],
 *   allowed: () => boolean, native?: boolean, free?: () => boolean,
 *   passable?: (point: T.Vector3) => boolean,
 *   invite?: () => import('../../gameplay/interaction').PaperPartner | undefined,
 *   signal?: (cue: import('../../platform/signals').PaperSound) => void,
 *   language?: { tr(zh: string, en: string): string, watch(render: () => void): void }
 * }} options
 */
export function createFootKit(options) {
  const { scene, floor, spots, language, allowed, passable, native = false, invite, signal, free = () => true } = options
  const boost = createBoost(scene, floor, spots, language, allowed)
  const glider = native ? null : paperGlider(scene, floor, passable)
  const rally = invite && createPaperRally({ scene, invite, signal, reward: boost.reward, allowed: () => allowed() && free() })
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
  const tools = document.createElement('div')
  tools.id = 'foot-kit'
  tools.append(button, boost.button)
  document.querySelector('#hud').append(tools)
  let origin, angle
  function launch() {
    return !!origin && allowed() && !!(rally?.tap() || glider?.launch(origin, angle))
  }
  if (native) button.dataset.key = 'KeyQ'
  else button.onclick = launch
  function update(dt, pos, yaw, walking, moving) {
    const available = walking && allowed()
    glider?.step(dt)
    rally?.update(dt, pos, available && !glider?.flying)
    origin = available ? pos : undefined
    angle = yaw
    if (button.hidden === available && (!native || !button.classList.contains('held'))) button.hidden = !available
    if (button.disabled !== !!glider?.flying) button.disabled = !!glider?.flying
    return boost.update(dt, pos, available, moving)
  }
  return { activate: boost.activate, launch, update, intercept: rally?.intercept }
}
