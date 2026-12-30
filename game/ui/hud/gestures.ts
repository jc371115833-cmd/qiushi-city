import { keyLabel, onControlChange } from '../../engine/controls'
import type { Gesture } from '../../gameplay/interaction'
import { icon } from '../icons'

const gestures = { wave: '招呼', kick: '飞踢', punch: '挥拳' } as const

export function gestureButton(kind: Gesture) {
  const label = gestures[kind], key = keyLabel(kind)
  return `<button type="button" id="${kind}" data-gesture="${kind}" aria-label="${label}"
    title="${label}（${key}）" data-binding="${kind}" data-binding-title="${label}">
    ${icon(kind === 'punch' ? 'fist' : kind)}<span>${label}</span><kbd data-binding="${kind}">${key}</kbd>
  </button>`
}

export function mountGestures(parent: HTMLElement, perform: (kind: Gesture) => void) {
  const kinds = Object.keys(gestures) as Gesture[]
  const buttons = kinds.map(kind => {
    parent.insertAdjacentHTML(kind === 'wave' ? 'afterbegin' : 'beforeend', gestureButton(kind))
    const button = parent.querySelector<HTMLButtonElement>(`[data-gesture="${kind}"]`)!
    button.onclick = () => perform(kind)
    return { button, kind, key: button.querySelector('kbd')! }
  })
  onControlChange(() => {
    for (const {button, kind, key} of buttons) {
      key.textContent = keyLabel(kind)
      button.title = gestures[kind] + '（' + key.textContent + '）'
    }
  })
  return (visible: boolean) => {
    for (const {button} of buttons) if (button.hidden === visible) button.hidden = !visible
  }
}
