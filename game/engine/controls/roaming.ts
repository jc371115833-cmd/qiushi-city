import { bindPlayKeys, gameKey } from '../../platform/gameKeys'
import { keyAction, keyLabel, onControlChange, skipShortcut, type GameAction } from '../controls'

type Command = GameAction | 'boost' | 'challenge' | 'wave' | 'kick' | 'leftRoom' | 'rightRoom' | 'selfie'
type Handlers = Partial<Record<Command, () => unknown>>

const special: Partial<Record<string, Command>> = {
  KeyX: 'boost', KeyQ: 'challenge', KeyG: 'wave', KeyL: 'kick',
  Digit4: 'leftRoom', Digit5: 'rightRoom', Digit6: 'selfie',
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
    let command = keyAction(code) ?? special[code]
    if (!active()) {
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
    if (code === 'Digit0' || code === 'Numpad0') command = 'mount'
    if (code === 'Space' || code.startsWith('Arrow')) event.preventDefault()
    if (event.repeat || input.intercept?.(command)) return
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
  return apply
}

/** Keep the existing primary button for one target, and show both when parked beside an NPC. */
export function interactionButtons(primary: HTMLButtonElement, interact: () => void, mount: () => void) {
  const secondary = primary.cloneNode(true) as HTMLButtonElement
  secondary.removeAttribute('id')
  secondary.hidden = true
  secondary.onclick = mount
  primary.after(secondary)
  return (dialogue: string, vehicle: string) => {
    const board = !dialogue && !!vehicle
    primary.onclick = board ? mount : interact
    primary.querySelector('kbd')!.textContent = keyLabel(board ? 'mount' : 'interact')
    primary.querySelector('span')!.textContent = dialogue || vehicle
    secondary.hidden = !dialogue || !vehicle
    if (!secondary.hidden) {
      secondary.querySelector('kbd')!.textContent = keyLabel('mount') === keyLabel('interact') ? '点按' : keyLabel('mount')
      secondary.querySelector('span')!.textContent = vehicle
    }
  }
}
