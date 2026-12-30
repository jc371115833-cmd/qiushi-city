import { interactionChoices, type InteractionChoice } from '../../engine/controls/roaming'
import { icon } from '../icons'

// Keep the descriptive target in the accessible name. A short label fits
// the same thumb target before boarding and after changing vehicles.
function mountCaption(label: string, icon: string) {
  const en = /^[a-z]/i.test(label)
  if (/^(下车|下板|下艇|离艇|dismount|leave|exit|get off|step off)/i.test(label)) return en ? 'Exit' : '下车'
  if (icon === 'board' || /长板|board/i.test(label)) return en ? 'Ride' : '长板'
  return en ? 'Ride' : '上车'
}

function contents(choice: InteractionChoice, symbol: string, mountIcon: string) {
  const label = choice.label.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  const glyph = choice.action === 'mount' ? mountIcon : symbol
  return `<kbd>${choice.key}</kbd>${icon(glyph, 19)}<span>${label}</span>`
}

/** For an area that delegates button clicks through its scene's data-act router. */
export function interactionMarkup(dialogue: string, vehicle: string, symbol = 'check', mountIcon = 'car') {
  return interactionChoices(dialogue, vehicle).map(choice =>
    `<button class="hud-interaction" ${choice.action === 'mount' ? 'data-mount="' + mountCaption(choice.label, mountIcon) + '"' : ''} data-act="${choice.action}">${contents(choice, symbol, mountIcon)}</button>`
  ).join('')
}

/** Native-dialog scenes retain the same primary button while changing the
 * current target. Never replace the neighbouring room or observation controls. */
export function interactionButtons(primary: HTMLButtonElement, interact: () => void, mount: () => void) {
  const secondary = document.createElement('button')
  const buttons = [primary, secondary]
  secondary.hidden = true
  primary.after(secondary)
  return (dialogue: string, vehicle: string, mountIcon = 'car') => {
    const choices = interactionChoices(dialogue, vehicle)
    buttons.forEach((button, i) => {
      const choice = choices[i]
      button.hidden = !choice
      if (!choice) {
        delete button.dataset.mount
        button.onclick = null
        return
      }
      button.classList.add('hud-interaction')
      if (choice.action === 'mount') button.dataset.mount = mountCaption(choice.label, mountIcon)
      else delete button.dataset.mount
      button.onclick = choice.action === 'mount' ? mount : interact
      button.innerHTML = contents(choice, 'check', mountIcon)
    })
  }
}
