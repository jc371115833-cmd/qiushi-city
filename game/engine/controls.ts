export type ControlScheme = 'unified' | 'legacy'

// The two columns are mutually exclusive layouts. Blank cells denote button-only commands.
// Legacy E resolves to a single action at dispatch time, using the current interaction target.
const bindings = {
  interact: ['KeyE', 'KeyE', '互动'],
  mount: ['KeyF', 'KeyE', '上下车或船'],
  missions: ['KeyJ', 'KeyN', '任务与手记'],
  perspective: ['KeyC', 'KeyV', '切换镜头'],
  character: ['KeyK', 'KeyC', '角色与起点'],
  map: ['KeyM', 'KeyM', '校园地图'],
  travel: ['KeyY', 'KeyY', '跨校区旅行'],
  garage: ['KeyB', 'KeyI', '车库'],
  how: ['KeyH', 'Slash', '操作指南'],
  weather: ['KeyT', 'KeyT', '时间与天气'],
  photo: ['KeyP', 'KeyP', '拍照'],
  reset: ['KeyR', 'KeyR', '就近复位'],
  escape: ['Escape', 'Escape', '返回或暂停'],
  hideHud: ['KeyU', 'KeyH', '显示或隐藏界面'],
  full: ['F8', 'KeyF', '全屏'],
  buildings: ['KeyI', 'KeyB', '楼宇入口'],
  pin: ['KeyO', 'KeyK', '保存锚点'],
  wave: ['KeyG', 'KeyG', '招呼'],
  punch: ['KeyZ', 'KeyJ', '挥拳'],
  kick: ['KeyL', 'KeyL', '飞踢'],
  boost: ['KeyX', 'KeyX', '步行加速包'],
  item: ['KeyQ', 'KeyQ', '步行投纸飞机'],
  selfie: ['Digit6', 'Digit6', '人像'],
  life: ['Digit9', 'Digit9', '校园生活'],
  view0: ['Digit1', 'Digit1', '跟随'],
  view1: ['Digit2', 'Digit2', '第一人称'],
  view2: ['Digit3', 'Digit3', '远景或航拍'],
  jump: ['Space', 'Space', '跳跃、制动或活动操作'],
  sprint: ['ShiftLeft', 'ShiftLeft', '奔跑'],
} as const
export type GameAction = keyof typeof bindings

let preferred: ControlScheme = 'unified'
const listeners = new Set<() => void>()

export function getControlScheme() {
  return preferred
}
export function setControlScheme(scheme: ControlScheme) {
  if (preferred === scheme) return
  preferred = scheme
  for (const apply of listeners) apply()
}
export function onControlChange(apply: () => void) {
  listeners.add(apply)
  return () => listeners.delete(apply)
}

export function keyCode(action: GameAction, scheme = preferred) {
  return bindings[action][scheme === 'legacy' ? 1 : 0]
}

const display: Record<string, string> = {
  Slash: '/', Escape: 'Esc', Space: '空格', ShiftLeft: 'Shift',
}
export function keyLabel(action: GameAction, scheme = preferred) {
  const code = keyCode(action, scheme)
  return display[code] ?? code.replace(/^(Key|Digit)/, '')
}

const actions = Object.keys(bindings) as GameAction[]
const byCode = (scheme: ControlScheme) => {
  const result = new Map<string, GameAction>()
  for (const action of actions) {
    const code = keyCode(action, scheme)
    if (code && !(scheme === 'legacy' && action === 'mount')) result.set(code, action)
  }
  result.set('Numpad6', 'selfie')
  result.set('Numpad9', 'life')
  result.set('ShiftRight', 'sprint')
  return result
}
const layouts = { unified: byCode('unified'), legacy: byCode('legacy') }

export function keyAction(code: string, mountTarget = false, scheme = preferred): GameAction | undefined {
  const action = layouts[scheme].get(code)
  if (action === 'interact' && scheme === 'legacy' && mountTarget) return 'mount'
  return action
}

// Use only during normal play. Minigames and numeric menus own their digits.
export const mountShortcut = (code: string) => code === 'Digit0' || code === 'Numpad0'

// Call after the current activity and suit have had first refusal.
// A saved spot and a nearby reset are intentionally different operations.
export function playAction(code: string, shift: boolean, driving: boolean, scheme = preferred) {
  if (mountShortcut(code)) return 'mount'
  const action = keyAction(code, false, scheme)
  if (action === 'reset' && shift) return 'recall'
  if (driving && action === 'boost') return 'rear'
  if (driving && action === 'item') return 'horn'
  return action
}

const globalActions: GameAction[] = [
  'sprint', 'jump', 'interact', 'mount', 'missions', 'perspective', 'character', 'map',
  'travel', 'garage', 'how', 'weather', 'selfie', 'photo', 'life', 'boost', 'item', 'reset', 'escape', 'hideHud', 'full',
]
export function controlHelp(scheme = preferred) {
  return globalActions.map(action => ({
    action, key: keyLabel(action, scheme), label: bindings[action][2],
  })).filter(row => row.key)
}

export function editableTarget(target: EventTarget | null) {
  return target instanceof HTMLElement && (
    target.isContentEditable || target.matches('input, textarea, select, [role=textbox]')
  )
}

/** Keep menu navigation, IME composition and browser shortcuts out of the game loop. */
export function skipShortcut(event: KeyboardEvent) {
  return event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey ||
    event.isComposing || editableTarget(event.target)
}

export function moveAxes(keys: ReadonlySet<string>, x: number, forward: number, driving: boolean, arrows = driving) {
  const held = (key: string, arrow: string) => keys.has(key) || (arrows && keys.has(arrow))
  const right = held('KeyD', 'ArrowRight'), left = held('KeyA', 'ArrowLeft')
  const up = held('KeyW', 'ArrowUp'), down = held('KeyS', 'ArrowDown')
  // Opposite keys explicitly cancel that axis, even if a finger is still on
  // the stick. The other axis stays independent for mixed input devices.
  const side = axis(x), advance = axis(forward)
  return {
    x: right || left ? Number(right) - Number(left) : driving ? Math.sign(side) * Math.abs(side) ** 1.52 : side,
    forward: up || down ? Number(up) - Number(down) : driving ? axis(advance * 1.28) : advance,
    fast: keys.has('ShiftLeft') || keys.has('ShiftRight'),
  }
}

function axis(value: number) {
  return Number.isFinite(value) ? Math.max(-1, Math.min(1, value)) : 0
}
