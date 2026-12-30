import { heldButton } from '../../engine/controls/pointer'
import { icon } from '../icons'

/** Keep the scene buttons separate from Yuquan's context-dependent action slots. */
export function drivingButtons(active: () => boolean, horn?: () => void) {
  const pad = document.createElement('div')
  pad.className = 'drive-tools'
  pad.hidden = true
  pad.innerHTML = (horn ? `<button type="button" class="touch-btn drive-horn">${icon('speaker')}<span data-en="Horn">鸣笛</span></button>` : '') +
    `<button type="button" class="touch-btn drive-rear" aria-pressed="false">${icon('eye')}<span data-en="Look back">回望</span></button>`
  document.getElementById('touch')!.append(pad)
  if (horn) pad.querySelector<HTMLButtonElement>('.drive-horn')!.onclick = () => { if (active()) horn() }
  const rear = heldButton(pad.querySelector<HTMLButtonElement>('.drive-rear')!, active)
  return {
    get pressed() {
      const visible = active()
      if (pad.hidden === visible) pad.hidden = !visible
      if (!visible) rear.clear()
      return rear.pressed
    },
    clear: rear.clear,
  }
}
