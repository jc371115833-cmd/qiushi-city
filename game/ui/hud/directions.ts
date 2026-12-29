import type { DirectionInfo } from '../../gameplay/navigation/guidance'
import { icon } from '../icons'

interface Tracking {
  title: string
  hint: string
  step?: number
  total?: number
  time?: string
  bearing?: number
  local?: boolean
}

/** Directions may enrich a mission but must never replace local instructions
 * such as brake, collect, board a boat, or light the beacon. */
export function trackingText(task: Tracking, route: DirectionInfo | null) {
  if (task.local || !route?.mission || route.kind === 'arrive' || route.kind === 'bearing') return task.hint
  return route.label + ' · ' + route.text
}

export function progressWidth(step: number, total: number) {
  if (!Number.isFinite(step) || !Number.isFinite(total) || total <= 0) return '0%'
  return Math.min(100, Math.max(0, Math.round(step * 1000 / total) / 10)) + '%'
}

export function taskProgress(step: number, total: number, color?: string) {
  return `<span class="hud-progress" style="width:${progressWidth(step, total)}${color ? ';background:' + color : ''}"></span>`
}

/** These fragments are generated locally. Both HUD adapters share one shape
 * for the icon, keyboard shortcut or timer, objective and progress meter. */
export function taskContent(symbol: string, heading: string, summary: string, extra = '') {
  return `<i>${symbol}</i><div><strong>${heading}</strong><small>${summary}</small>${extra}</div>`
}

/** Some areas reuse the live task card for route or local guidance.
 * Leave a dedicated task button beside it for touch and mouse input. */
export function taskShortcut(card: HTMLElement, action: string) {
  if (card.dataset.act === action) return
  card.dataset.act = action
  card.classList.toggle('hud-route', action === 'map')
  const shortcut = card.parentElement?.querySelector('.hud-book')
  if (action === 'missions') {
    shortcut?.remove()
  } else if (!shortcut) {
    card.insertAdjacentHTML('beforebegin', `<button class="hud-task hud-book" data-act="missions"
      aria-label="校园委托" title="校园委托"><i>${icon('book', 28)}</i></button>`)
  }
}

const set = (node: HTMLElement, text: string) => {
  if (node.textContent !== text) node.textContent = text
}

let updateRoute: ((info: DirectionInfo | null) => void) | undefined

/** The map publishes its most recent instruction. Route planning remains in
 * the area adapter. A menu or a new session can clear it with null. */
export function showDirections(info: DirectionInfo | null) {
  updateRoute?.(info)
}

export function createTracker(hub: HTMLButtonElement, english = () => false) {
  const routeCard = document.createElement('button')
  routeCard.className = 'hud-task hud-route'
  routeCard.hidden = true
  routeCard.innerHTML = taskContent(icon('navigation', 28), '', '')
  routeCard.onclick = () => document.getElementById('map')?.click()
  hub.after(routeCard)
  const compass = routeCard.querySelector('i')!
  const maneuver = routeCard.querySelector('strong')!
  const destination = routeCard.querySelector('small')!
  const arrow = hub.querySelector('i')!
  const title = hub.querySelector('b')!
  const hint = hub.querySelector('em')!
  const timer = hub.querySelector('time')!
  const progress = hub.querySelector<HTMLElement>('.hud-progress')!
  let task: Tracking | undefined
  let route: DirectionInfo | null = null
  let tracking: boolean | undefined

  function draw() {
    if (!task) return
    const total = task.total ?? 0
    const active = total > 0
    const navigating = !active && route && !route.mission ? route : null
    const hideRoute = !navigating
    if (routeCard.hidden !== hideRoute) {
      routeCard.hidden = hideRoute
      hub.classList.toggle('hud-book', !hideRoute)
      if (hideRoute) hub.removeAttribute('aria-label')
    }
    if (tracking !== active) {
      tracking = active
      hub.classList.toggle('tracking', active)
      arrow.innerHTML = icon(active ? 'navigation' : 'book', 28)
      if (!active) arrow.style.transform = ''
      progress.hidden = !active
    }
    if (navigating) {
      if (hub.getAttribute('aria-label') !== task.title) hub.setAttribute('aria-label', task.title)
      const mapLabel = english() ? 'View campus map' : '查看校园地图'
      if (routeCard.title !== mapLabel) routeCard.title = mapLabel
      set(maneuver, navigating.text)
      set(destination, navigating.label + ' · ' + Math.round(navigating.remaining) + ' m')
      compass.style.transform = 'rotate(' + navigating.angle + 'rad)'
      return
    }
    set(title, task.title)
    set(hint, trackingText(task, route))
    set(timer, task.time ?? '')
    if (active) {
      const angle = !task.local && route?.mission ? route.angle : task.bearing ?? 0
      const rotate = 'rotate(' + angle + 'rad)'
      if (arrow.style.transform !== rotate) arrow.style.transform = rotate
      const width = progressWidth(task.step ?? 0, total)
      if (progress.style.width !== width) progress.style.width = width
    }
  }

  updateRoute = info => {
    if (!info && !route) return
    route = info
    draw()
  }
  return (state: Tracking) => {
    task = state
    draw()
  }
}
