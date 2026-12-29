import { icon } from '../icons'

/** Read-only presentation data. IDs, prerequisites, rewards, restart rules
 * and side effects remain in the area that owns the mission or journal. */
export interface TaskItem {
  id: string
  title: string
  subtitle: string
  icon: string
  color: string
  active?: boolean
  complete?: boolean
  locked?: boolean
  select?: string
  quick?: { label: string; disabled: boolean }
  badge?: string
}

export interface TaskStep {
  label: string
  note?: string
  complete?: boolean
}

interface TaskAction {
  action: string
  label: string
  icon?: string
  disabled?: boolean
  id?: string
}

interface Detail {
  item: TaskItem
  category: string
  byline: string
  quote?: string
  instructions: string
  steps: TaskStep[]
  current?: number
  warning?: string
  actions: TaskAction[]
  // These optional slots contain only area-authored artwork and components.
  art?: string
  intro?: string
  facts?: string
  extra?: string
}

interface Board {
  english?: boolean
  label: string
  completed: number
  total: number
  items: TaskItem[]
  detail: Detail
}

const text = (value: string) => value.replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;')

function row(item: TaskItem, index: number, selected: boolean, english = false) {
  const symbol = item.locked ? 'lock' : item.icon
  const state = item.active ? (english ? 'Active' : '进行中') :
    item.locked ? (english ? 'Locked' : '待解锁') : item.complete ? (english ? 'Done' : '已完成') : ''
  return `<div class="tb-row" style="--task-color:${text(item.color)}">
    <button type="button" title="${text(item.title + ' · ' + item.subtitle)}" class="list-job${selected ? ' selected' : ''}" aria-pressed="${selected}"
      data-task-pick="${text(item.id)}"${item.select ? ` data-act="${text(item.select)}"` : ''}>
      <i>${icon(symbol, 20)}</i>
      <span><b>${text(item.title)}</b><span>${state ? state + ' · ' : ''}${text(item.subtitle)}</span></span>
      ${item.badge ?? (item.quick ? '' : `<em>${String(index + 1).padStart(2, '0')}</em>`)}
    </button>
    ${item.quick ? `<button type="button" class="tb-quick" data-mission="${text(item.id)}"
      aria-label="${text(item.quick.label + ' · ' + item.title)}" ${item.quick.disabled ? 'disabled' : ''}>${text(item.quick.label)}</button>` : ''}
  </div>`
}

export function taskSteps(steps: TaskStep[], current?: number, english = false) {
  if (!steps.length) return ''
  const index = current ?? -1
  const active = Number.isInteger(index) && index >= 0 && index < steps.length
  const step = english ? `Step ${index + 1} / ${steps.length}` : `第 ${index + 1} / ${steps.length} 步`
  const lead = active ? step + ' · ' + text(steps[index].label) : (english ? 'Steps' : '任务步骤') + ' · ' + steps.length
  const rows = steps.map(({label, note, complete}, i) => {
    const done = complete ?? (active && i < index)
    return `<div role="listitem" class="tb-step${done ? ' done' : ''}"${active && i === index ? ' aria-current="step"' : ''}>
      <i${done ? ` role="img" aria-label="${english ? 'Done' : '已完成'}"` : ''}>${done ? icon('check', 14) : i + 1}</i>
      <span>${text(label)}${note ? `<span>${text(note)}</span>` : ''}</span>
    </div>`
  }).join('')
  return `<details class="tb-route"${steps.length <= 6 ? ' open' : ''}>
    <summary>${lead}</summary><div role="list">${rows}</div>
  </details>`
}

export function taskDetail(detail: Detail, english = false) {
  const { item } = detail
  return `<article class="tb-detail" data-qs-ui data-job="${text(item.id)}" style="--task-color:${text(item.color)}">
    <div class="tb-scroll">
      <div class="tb-cover">
        ${detail.art ?? ''}
        <div>
          <span class="tb-category">${icon(item.icon, 16)}${text(detail.category)}</span>
          <h3>${text(item.title)}</h3>
          <span class="tb-byline">${text(detail.byline)}</span>
        </div>
      </div>
      <div class="tb-body">
        ${detail.intro ?? ''}
        ${detail.quote ? `<p class="tb-quote">“${text(detail.quote)}”</p>` : ''}
        <p>${text(detail.instructions)}</p>
        ${detail.facts ? `<div class="tb-facts">${detail.facts}</div>` : ''}
        ${detail.warning ? `<p class="tb-warning">${text(detail.warning)}</p>` : ''}
        ${taskSteps(detail.steps, detail.current, english)}
        ${detail.extra ?? ''}
      </div>
    </div>
    <div class="tb-actions">${detail.actions.map((button, i) =>
      `<button type="button" data-act="${text(button.action)}"${button.id ? ` id="${text(button.id)}"` : ''}
        class="${i === 0 ? 'tb-primary' : 'tb-secondary'}"${button.disabled ? ' disabled' : ''}>
        ${button.icon ? icon(button.icon, 17) : ''}${text(button.label)}
      </button>`
    ).join('')}</div>
  </article>`
}

export function taskBoard(board: Board) {
  const completed = Math.max(0, Math.min(board.completed, board.total))
  const percent = board.total > 0 ? completed * 100 / board.total : 0
  return `<div class="task-board" data-qs-ui>
    <div class="tb-layout">
      <div class="tb-column">
        <div class="tb-overview">
          <div><b>${text(board.label)}</b><span>${completed} / ${board.total}</span></div>
          <div class="tb-meter"><i style="width:${percent}%"></i></div>
        </div>
        <div class="tb-list" role="group" aria-label="${text(board.label)}">
          ${board.items.map((item, i) => row(item, i, board.detail.item.id === item.id, board.english)).join('')}
        </div>
      </div>
      ${taskDetail(board.detail, board.english)}
    </div>
  </div>`
}

/** Change the preview without jumping back to the start of a long list,
 * losing keyboard focus, or moving the surrounding book or dialog. */
export function replaceBoard(page: HTMLElement, html: string, focus = true) {
  const previous = page.querySelector('.tb-list')
  const x = previous?.scrollLeft || 0, y = previous?.scrollTop || 0
  page.innerHTML = html
  page.querySelector('.tb-list')!.scrollTo(x, y)
  const selected = page.querySelector<HTMLButtonElement>('.list-job.selected')
  if (focus) selected?.focus({preventScroll: true})
  selected?.scrollIntoView({block: 'nearest', inline: 'nearest'})
}
