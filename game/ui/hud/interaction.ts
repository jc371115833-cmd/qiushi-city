import { interactionChoices, type InteractionChoice } from '../../engine/controls/roaming'
import { icon } from '../icons'

function contents(choice: InteractionChoice, symbol: string, mountIcon: string) {
  const label = choice.label.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  const glyph = choice.action === 'mount' ? mountIcon : symbol
  return `<kbd>${choice.key}</kbd>${icon(glyph, 19)}<span>${label}</span>`
}

/** For an area that delegates button clicks through its scene's data-act router. */
export function interactionMarkup(dialogue: string, vehicle: string, symbol = 'check', mountIcon = 'car') {
  return interactionChoices(dialogue, vehicle).map(choice =>
    `<button class="hud-interaction" data-act="${choice.action}">${contents(choice, symbol, mountIcon)}</button>`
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
        button.onclick = null
        return
      }
      button.classList.add('hud-interaction')
      button.onclick = choice.action === 'mount' ? mount : interact
      button.innerHTML = contents(choice, 'check', mountIcon)
    })
  }
}
