import { alertLevel, ESCAPE_TIME } from '../../gameplay/pursuit'
import { icon } from '../icons'

export interface PatrolReading {
  heat: number
  capture: number
  cooling: number
  distance: number
  /** Bearing relative to the current view. Omitted when the pursuer cannot be seen. */
  bearing?: number
  yielding?: number
  stopped?: number
  closing?: boolean
  intercept?: boolean
  searching?: boolean
}

const clamp = (value: number) => Math.min(1, Math.max(0, value))

const englishLabels = {
  停车劝导: 'Stopped', 巡逻车让行: 'Yielding', 正在拦停: 'Closing in', 脱离视线: 'Out of sight',
  搜寻中: 'Searching', 拉开距离: 'Pulling away', 前方拦截: 'Intercepting', 被发现: 'Spotted',
}

export function pursuitMessage(s: PatrolReading, english = false) {
  const level = alertLevel(s.heat)
  const visible = s.bearing !== undefined
  const clear = !visible && !s.searching
  const urgent = !s.yielding && !s.stopped && !!s.closing
  const opening = s.distance > 17 && !s.yielding
  const value = s.stopped ? 1 : urgent ? s.capture : s.cooling / ESCAPE_TIME
  const percent = Math.floor(clamp(value) * 100)
  const label = s.stopped ? '停车劝导' : s.yielding ? '巡逻车让行' : urgent ? '正在拦停'
    : clear ? '脱离视线' : !visible ? '搜寻中' : opening ? '拉开距离' : s.intercept ? '前方拦截' : '被发现'
  const tally = s.stopped ? Math.ceil(s.stopped) + ' s' : s.yielding ? s.yielding.toFixed(1) + ' s'
    : urgent || !visible ? percent + '%' : Math.round(s.distance) + ' m'
  const tone = s.stopped || urgent ? 'danger' : clear || s.yielding ? 'escape' : opening ? 'searching' : 'visible'
  return { level, label: english ? englishLabels[label] : label, tally, percent, tone, urgent }
}

const lights = [1, 2, 3].map(level => [1, 2, 3].map(i =>
  `<span aria-hidden="true" class="${i > level ? 'off' : ''}">${icon('siren', 20)}</span>`).join(''))

/** Patrol cars and foot patrols share presentation. The scene supplies the
 * sight test so a wall, an upper floor or a lake can break contact. */
export function createPursuitDisplay(
  card: HTMLButtonElement, arrow: HTMLElement, hint: (message: string) => void, english = () => false,
) {
  let previous = ''
  card.onclick = () => hint(english()
    ? 'Turn out of sight and pull away. Travel is available once the pursuit ends.'
    : '转弯避开视线，拉开距离。追逐结束后可继续旅行。')
  return (s?: PatrolReading) => {
    if (!s?.heat) {
      if (!card.hidden) {
        card.hidden = arrow.hidden = true
        card.replaceChildren()
        previous = ''
      }
      return
    }
    const { level, label, tally, percent, tone, urgent } = pursuitMessage(s, english())
    const key = [level, label, tally, percent, tone].join('/')
    if (key !== previous) {
      previous = key
      card.title = english() ? 'Patrol tips' : '查看巡逻提示'
      card.hidden = false
      card.className = tone
      card.innerHTML = lights[level - 1] + `<span class="reading">${label} <b>${tally}</b>
        <span class="patrol-progress"><i style="width:${percent}%"></i></span></span>`
    }
    arrow.hidden = s.bearing === undefined || s.distance > 23 || !!s.yielding || !!s.stopped
    if (!arrow.hidden) {
      arrow.style.transform = `translate(-50%,-50%) rotate(${s.bearing}rad)`
      arrow.style.opacity = String(Math.min(.964, Math.max(.1, (24 - s.distance) * .071)))
      arrow.classList.toggle('urgent', urgent)
    }
  }
}
