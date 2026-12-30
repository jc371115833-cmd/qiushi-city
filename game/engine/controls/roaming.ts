import { bindPlayKeys, gameKey } from '../../platform/gameKeys'
import { keyAction, keyLabel, playAction, onControlChange, skipShortcut, type ControlScheme, type GameAction } from '../controls'

type Command = GameAction | 'recall' | 'challenge' | 'leftRoom' | 'rightRoom'
type Handlers = Partial<Record<Command, () => unknown>>

const special: Partial<Record<string, Command>> = {
  Digit4: 'leftRoom', Digit5: 'rightRoom',
}

function syncLabels() {
  for (const element of document.querySelectorAll<HTMLElement>('[data-binding]')) {
    const key = keyLabel(element.dataset.binding as GameAction)
    if (element.dataset.bindingTitle !== undefined) {
      element.title = element.dataset.bindingTitle + (key ? '（' + key + '）' : '')
    } else {
      element.textContent = key
    }
  }
}

interface RoamingInput {
  active: () => boolean
  keys: Set<string>
  clear: () => void
  mountTarget: () => boolean
  driving?: () => boolean
  horn?: () => void
  intercept?: (command: Command | undefined) => boolean
  release: () => void
  commands: Handlers
  shortcuts: Handlers
}

/** Shared keyboard router for campuses with native dialogs and a free-roaming camera. */
export function roamingControls(input: RoamingInput) {
  const { active, keys, commands, shortcuts, clear } = input
  const apply = (command: Command) => (shortcuts[command] ?? commands[command])?.()
  syncLabels()
  onControlChange(() => {
    clear()
    syncLabels()
  })
  bindPlayKeys(active, event => {
    if (skipShortcut(event)) return
    const code = gameKey(event)
    if (!active()) {
      const command = keyAction(code) ?? special[code]
      // Native Escape and dialog-owned shortcuts (including game controls) take priority.
      const dialog = event.target instanceof Element ? event.target.closest('dialog[open]') : null
      if (!event.repeat && command && dialog instanceof HTMLDialogElement &&
          dialog.dataset.dismissAction?.split(' ').includes(command)) {
        event.preventDefault()
        dialog.close()
      }
      return
    }
    if (event.composedPath().some(node => node instanceof HTMLDialogElement)) return
    if (code === 'Space' || code.startsWith('Arrow')) event.preventDefault()
    if (event.repeat) return
    const action = playAction(code, event.shiftKey, !!input.driving?.())
    if (action === 'rear' || action === 'horn') {
      event.preventDefault()
      if (action === 'rear') keys.add(code)
      else input.horn?.()
      return
    }
    let command = action ?? special[code]
    if (input.intercept?.(command)) return
    if (command === 'interact') command = keyAction(code, input.mountTarget())
    if (/^(Key[WASD]|Arrow(Up|Down|Left|Right)|Shift(Left|Right)|Space)$/.test(code)) keys.add(code)
    if (!command) return
    event.preventDefault()
    apply(command)
  })
  window.addEventListener('keyup', event => {
    const code = gameKey(event)
    if (!keys.delete(code)) return
    if (code === 'Space') {
      if (active()) input.release()
      else clear()
    }
  }, true)
  window.addEventListener('blur', clear)
  document.addEventListener('focusin', event => {
    if (event.target instanceof Element && event.target.closest('dialog[open]')) clear()
  })
  return (command: Command) => {
    // The handbook can open mid-flight. Its return button must respect
    // the same movement restriction as Shift+R without blocking menu actions.
    if (command === 'recall' && input.intercept?.(command)) return
    return apply(command)
  }
}

export interface InteractionChoice {
  action: 'interact' | 'mount'
  label: string
  key: string
}

/** In the legacy layout E belongs to the NPC when both targets are near.
 * The second target stays clickable without falsely advertising another E. */
export function interactionChoices(dialogue: string, vehicle: string, scheme?: ControlScheme) {
  const choices: InteractionChoice[] = []
  const interact = keyLabel('interact', scheme)
  const mount = keyLabel('mount', scheme)
  if (dialogue) choices.push({action: 'interact', label: dialogue, key: interact})
  if (vehicle) choices.push({action: 'mount', label: vehicle, key: dialogue && mount === interact ? '点按' : mount})
  return choices
}
