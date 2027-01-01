import { bindScopedKeys, gameKey, focusGame } from '../../../platform/gameKeys.ts'
import { heldButton, scenePointers } from '../../../engine/controls/pointer.ts'
import { drivingButtons } from '../../../ui/hud/driving'
import { roamingControls } from '../../../engine/controls/roaming.ts'
import { getControlScheme, keyAction, skipShortcut, moveAxes } from '../../../engine/controls.ts'
import { clearOnTurn } from '../../../ui/rotation'
import { $, notify } from './hud.js'

export function controls(player, active, title, act, sensitivity, prompt) {
  const keys = new Set(), canvas = $('#world')
  const sprint = heldButton($('#run'), active)
  const driving = () => !!player.bike && player.view !== 2 && !player.patrol.stopped
  const drivePad = drivingButtons(() => driving() && active(), player.horn)
  const brake = heldButton($('#brake'), () => active() && !!player.bike && player.view !== 2)
  const turn = (dx, dy) => {
    const scale = 0.0043 * sensitivity()
    player.turn(dx * scale, dy * scale)
  }
  const pointers = scenePointers({
    canvas, stick: $('#joystick'), active, walk: () => true,
    mouse: { enabled: () => !player.portrait, notify },
    turn, zoom: player.zoom,
  })
  function clear() {
    keys.clear()
    player.rear = false
    drivePad.clear()
    pointers.clear()
    sprint.clear()
    brake.clear()
  }
  // Legacy R recalls the bookmark. The HUD's reset button always stays nearby.
  const commands = { reset: () => act(getControlScheme() === 'legacy' ? 'recall' : 'reset') }
  for (const id of ['interact', 'mount', 'jump', 'missions', 'perspective', 'character', 'map', 'travel',
    'garage', 'buildings', 'weather', 'how', 'photo', 'recall', 'escape', 'hideHud', 'full', 'pin',
    'view0', 'view1', 'view2', 'selfie', 'life', 'boost', 'item', 'wave', 'punch', 'kick']) commands[id] = () => act(id)
  roamingControls({
    active, keys, clear, commands, shortcuts: {}, release() {},
    driving,
    horn: player.horn,
    // Legacy E follows the first visible choice. Either zero still mounts.
    mountTarget() {
      const { dialogue, vehicle } = prompt()
      return !dialogue && !!vehicle
    },
  })
  bindScopedKeys(title, (e) => {
    if (e.repeat || skipShortcut(e) || document.querySelector('dialog[open]')) return
    const code = gameKey(e)
    const start = ['Enter', 'NumpadEnter', 'Space'].includes(code) && !(e.target instanceof HTMLButtonElement)
    const command = start ? 'start' : keyAction(code)
    if (!['start', 'character', 'travel', 'how', 'weather', 'full'].includes(command)) return
    e.preventDefault()
    act(command)
  })
  clearOnTurn(clear)
  $('#jump').onclick = () => { if (active() && !player.bike) act('jump') }
  for (const root of [$('#hud'), $('#home')]) root.addEventListener('click', (e) => {
    const button = e.target.closest('button')
    const command = button?.dataset.hudAction ?? button?.dataset.act
    if (!command || document.querySelector('dialog[open]')) return
    if (!title()) focusGame(canvas)
    act(command)
  })
  return {
    clear, enter: pointers.enter,
    read(dt) {
      const down = (k) => Number(keys.has(k))
      const legacy = getControlScheme() === 'legacy'
      if (legacy) turn(550 * dt * (down('ArrowRight') - down('ArrowLeft')), 350 * dt * (down('ArrowDown') - down('ArrowUp')))
      const axes = moveAxes(keys, pointers.x, pointers.forward, !!player.bike && player.view !== 2, !legacy)
      axes.fast ||= sprint.pressed
      axes.brake = brake.pressed || keys.has('Space')
      player.rear = drivePad.pressed || driving() && keys.has('KeyX')
      axes.dragging = pointers.dragging
      return axes
    },
  }
}
