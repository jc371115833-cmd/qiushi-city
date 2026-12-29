import { gameKey, focusGame } from '../../../platform/gameKeys.ts'
import { heldButton, scenePointers } from '../../../engine/controls/pointer.ts'
import { roamingControls } from '../../../engine/controls/roaming.ts'
import { skipShortcut, moveAxes } from '../../../engine/controls.ts'
import { clearOnTurn } from '../../../ui/rotation'
import { $, notify } from './hud.js'

export function controls(player, active, title, act, sensitivity, prompt) {
  const keys = new Set(), canvas = $('#world')
  const sprint = heldButton($('#run'), active)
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
    pointers.clear()
    sprint.clear()
    brake.clear()
  }
  const commands = {}
  for (const id of ['interact', 'mount', 'jump', 'missions', 'perspective', 'character', 'map', 'travel',
    'garage', 'buildings', 'weather', 'how', 'photo', 'reset', 'escape', 'hideHud', 'full', 'pin',
    'view0', 'view1', 'view2', 'selfie']) commands[id] = () => act(id)
  roamingControls({
    active, keys, clear, commands, shortcuts: {}, release() {},
    // Legacy E follows the first visible choice. Either zero still mounts.
    mountTarget() {
      const { dialogue, vehicle } = prompt()
      return !dialogue && !!vehicle
    },
  })
  window.addEventListener('keydown', (e) => {
    if (!title() || e.repeat || skipShortcut(e) || document.querySelector('dialog[open]')) return
    if (gameKey(e) !== 'Enter' || e.target instanceof HTMLButtonElement) return
    e.preventDefault()
    act('start')
  })
  clearOnTurn(clear)
  $('#jump').onclick = () => { if (active() && !player.bike) act('jump') }
  for (const root of [$('#hud'), $('#home')]) root.addEventListener('click', (e) => {
    const command = e.target.closest('button[data-act]')?.dataset.act
    if (!command || document.querySelector('dialog[open]')) return
    if (!title()) focusGame(canvas)
    act(command)
  })
  return {
    clear, enter: pointers.enter,
    read(dt) {
      const down = (k) => Number(keys.has(k))
      turn(550 * dt * (down('ArrowRight') - down('ArrowLeft')), 350 * dt * (down('ArrowDown') - down('ArrowUp')))
      const axes = moveAxes(keys, pointers.x, pointers.forward, !!player.bike && player.view !== 2, false)
      axes.fast ||= sprint.pressed
      axes.brake = brake.pressed || keys.has('Space')
      axes.dragging = pointers.dragging
      return axes
    },
  }
}
