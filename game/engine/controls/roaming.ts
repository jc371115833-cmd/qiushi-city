import { editableTarget, keyAction, keyLabel, onControlChange, type GameAction } from '../controls'
import { focusGame, gameKey } from '../../platform/gameKeys'
import { bindGameMouse, exitGameFullscreen } from '../../platform/gameScreen'
import { viewport } from '../../platform/viewport'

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
  window.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || editableTarget(event.target)) return
    if (event.target instanceof Element && event.target.closest('[data-boot], [data-area-picker]')) return
    // Some IMEs mark even physical movement keys as composing outside an
    // editor. Keep composition in native dialogs, prefer physical keys in play.
    const code = gameKey(event)
    if (!code) return
    let command = keyAction(code) ?? special[code]
    if (!active()) {
      // Native Escape and dialog-owned shortcuts (including game controls) take priority.
      const dialog = event.target instanceof Element ? event.target.closest('dialog[open]') : null
      if (!event.repeat && !event.isComposing && command && dialog instanceof HTMLDialogElement &&
          dialog.dataset.dismissAction?.split(' ').includes(command)) {
        event.preventDefault()
        dialog.close()
      }
      return
    }
    if (event.composedPath().some(node => node instanceof HTMLDialogElement)) return
    if (code === 'Escape' && !event.repeat && exitGameFullscreen()) {
      event.preventDefault()
      return
    }
    if (/^Key[WASDEF]$/.test(code)) {
      event.preventDefault()
      event.stopPropagation()
    } else if (code === 'Space' || code.startsWith('Arrow')) event.preventDefault()
    if (event.repeat || input.intercept?.(command)) return
    if (command === 'interact') command = keyAction(code, input.mountTarget())
    if (/^(Key[WASD]|Arrow(Up|Down|Left|Right)|Shift(Left|Right)|Space)$/.test(code)) keys.add(code)
    if (!command) return
    event.preventDefault()
    apply(command)
  }, { capture: true })
  window.addEventListener('keyup', event => {
    const code = gameKey(event)
    if (!keys.delete(code)) return
    if (code === 'Space') {
      if (active()) input.release()
      else clear()
    }
  }, { capture: true })
  window.addEventListener('blur', clear)
  document.addEventListener('focusin', event => {
    if (event.target instanceof Element && event.target.closest('dialog[open]')) clear()
  })
  return apply
}

interface RoamingView {
  active: () => boolean
  selfie: () => { orbit: number, tilt: number } | null
  turn: (dx: number, dy: number) => void
  zoom: (change: number) => void
  notify: (message: string) => void
}

/** Desktop hover and pointer lock share the same camera sensitivity as drag.
 * Only captured gestures can reframe a portrait or pinch to zoom. */
export function roamingView(canvas: HTMLCanvasElement, { active, selfie, turn, zoom, notify }: RoamingView) {
  const touches = new Map<number, { x: number, y: number }>()
  bindGameMouse(canvas, () => active() && !selfie(), turn, notify, () => touches.size === 0)
  canvas.addEventListener('wheel', event => {
    if (!active()) return
    event.preventDefault()
    zoom(event.deltaY * .00125)
  }, { passive: false })
  canvas.onpointerdown = event => {
    if (!active() || document.pointerLockElement === canvas) return
    if (event.pointerType === 'mouse') focusGame(canvas)
    canvas.setPointerCapture(event.pointerId)
    touches.set(event.pointerId, viewport.point(event))
  }
  canvas.onlostpointercapture = event => touches.delete(event.pointerId)
  canvas.onpointermove = event => {
    const point = touches.get(event.pointerId)
    if (!point || !active()) return
    const { x, y } = viewport.point(event)
    const dx = x - point.x, dy = y - point.y
    const portrait = selfie()
    if (touches.size > 1) {
      const other = Array.from(touches.values()).find(item => item !== point)!
      const previous = Math.hypot(other.x - point.x, other.y - point.y)
      zoom((previous - Math.hypot(other.x - x, other.y - y)) * .006)
    } else if (portrait) {
      portrait.orbit += dx * .007
      portrait.tilt = Math.max(-.65, Math.min(.36, portrait.tilt - dy * .004))
    } else turn(dx, dy)
    point.x = x
    point.y = y
  }
  return touches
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
