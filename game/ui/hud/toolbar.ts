import { keyLabel, onControlChange, type GameAction } from '../../engine/controls'
import { icon } from '../icons'

/** Camera indices follow the shared profile, independent of the scene's rig. */
export interface ToolbarOptions {
  thirdView: '远景' | '航拍'
  local: 'progress' | 'anchor'
}

type Action = GameAction | ToolbarOptions['local']
type Tool = [action: Action, label: string, english: string, symbol: string, id?: string]

const primary: Tool[] = [
  ['perspective', '切换镜头', 'Change view', 'eye'],
  ['garage', '车库', 'Garage', 'bag'],
  ['reset', '脱困', 'Recover', 'retry'],
]

function binding(action: Action) {
  return action === 'anchor' || action === 'progress' ? '' : keyLabel(action)
}

function tooltip(label: string, key: string) {
  return key ? label + '（' + key + '）' : label
}

function button([action, label, english, symbol, id]: Tool, compact = false, mode?: number) {
  const key = binding(action)
  const view = mode === undefined ? '' : ` data-mode="${mode}" aria-pressed="${mode === 0}"`
  return `<button type="button"${id ? ` id="${id}"` : ''} class="${compact ? 'tool' : 'hud-choice'}"
    data-hud-action="${action}"${view} title="${tooltip(label, key)}" aria-label="${label}" data-en-label="${english}">
    ${icon(symbol)}${compact ? '' : `<span data-en="${english}">${label}</span><kbd${key ? '' : ' hidden'}>${key}</kbd>`}
  </button>`
}

export function toolbarMarkup({ thirdView, local }: ToolbarOptions) {
  const views: Tool[] = [
    ['view0', '跟随', 'Follow', 'walk'], ['view1', '第一人称', 'First person', 'eye'], ['view2', thirdView, thirdView === '航拍' ? 'Aerial' : 'Wide view', 'bird'],
  ]
  const secondary: Tool[] = [
    ['character', '角色与穿搭', 'Character', 'wardrobe'],
    ['buildings', '楼宇入口', 'Buildings', 'door', 'buildings'],
    local === 'anchor' ? ['anchor', '本校起点', 'Starting point', 'pin', 'personal'] : ['progress', '本校足迹', 'Campus log', 'medal'],
    ['weather', '时间天气', 'Time and weather', 'sun'], ['full', '全屏', 'Full screen', 'full', 'full'], ['how', '操作指南', 'Controls', 'help', 'help'],
  ]
  return `<nav id="touch-bar" class="tools" aria-label="快捷操作" data-en-label="Shortcuts">
    ${primary.map(item => button(item, true)).join('')}
    <button type="button" id="hudMore" class="tool" aria-label="更多操作" title="更多操作" data-en-label="More actions" data-en-title="More actions"
      aria-expanded="false" aria-controls="hudShortcuts">${icon('menu')}${icon('close')}</button>
    <div id="hudShortcuts" hidden>
      <div id="modes" role="group" aria-label="镜头" data-en-label="Camera views">
        ${views.map((item, i) => button(item, false, i)).join('')}
      </div>
      ${secondary.map(item => button(item)).join('')}
    </div>
  </nav>`
}

/** Language and control scheme can both change while a drawer is open. */
export function refreshToolbarTitles(root: ParentNode) {
  for (const item of root.querySelectorAll<HTMLButtonElement>('[data-hud-action]')) {
    const key = binding(item.dataset.hudAction as Action)
    const label = item.getAttribute('aria-label')!
    item.title = key && item.dataset.enLabel === label ? label + ' (' + key + ')' : tooltip(label, key)
    item.ariaKeyShortcuts = key || null
    const hint = item.querySelector('kbd')
    if (hint) {
      hint.hidden = !key
      hint.textContent = key
    }
  }
}

/** A non-modal disclosure. Existing scene handlers still own each real button;
 * the drawer only manages visibility, keyboard focus and the key labels. */
export function bindToolbar(hud: HTMLElement) {
  const bar = hud.querySelector<HTMLElement>('#touch-bar')!
  const trigger = bar.querySelector<HTMLButtonElement>('#hudMore')!
  const drawer = bar.querySelector<HTMLElement>('#hudShortcuts')!
  const modes = drawer.querySelectorAll<HTMLButtonElement>('[data-mode]')
  const labels = () => refreshToolbarTitles(bar)
  labels()
  onControlChange(labels)

  let listeners: AbortController | undefined
  let fromKeyboard = false
  function close() {
    if (drawer.hidden) return
    listeners?.abort()
    drawer.hidden = true
    trigger.setAttribute('aria-expanded', 'false')
  }
  function outside(event: Event) {
    if (!event.composedPath().includes(bar)) close()
  }
  function keydown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      close()
      if (fromKeyboard) trigger.focus({ preventScroll: true })
    } else if (!['Tab', 'Shift', 'Control', 'Alt', 'Meta'].includes(event.key)
      && !(event.composedPath().includes(bar) && (event.key === 'Enter' || event.key === ' '))) {
      // Number keys and shortcuts are handled by the game, not a second router.
      close()
    }
  }
  trigger.onclick = event => {
    if (!drawer.hidden) return close()
    trigger.setAttribute('aria-expanded', 'true')
    drawer.hidden = false
    listeners = new AbortController()
    const options = { capture: true, signal: listeners.signal }
    window.addEventListener('pointerdown', outside, options)
    window.addEventListener('focusin', outside, options)
    window.addEventListener('keydown', keydown, options)
    window.addEventListener('blur', close, { signal: listeners.signal })
    fromKeyboard = !event.detail
    if (fromKeyboard) drawer.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus({ preventScroll: true })
  }
  bar.addEventListener('click', event => {
    if (!(event.target instanceof Element)) return
    const choice = event.target.closest('button')
    if (!choice) return
    if (choice !== trigger) close()
    if (event.detail) choice.blur()
  }, true)
  bar.addEventListener('keydown', event => {
    // Leave native keyboard activation intact, even when Space usually jumps.
    if ((event.key === ' ' || event.key === 'Enter' || (event.key === 'Tab' && !drawer.hidden))
      && event.target instanceof HTMLButtonElement) {
      event.stopPropagation()
    }
  })
  return {
    close,
    selectView(mode: number) {
      if (modes[mode]?.getAttribute('aria-pressed') === 'true') return
      modes.forEach((button, i) => button.setAttribute('aria-pressed', String(i === mode)))
    },
  }
}
