import { phaseAt, phaseIcon } from '../../engine/daylight'
import { keyLabel } from '../../engine/controls'
import { icon } from '../icons'
import { toolbarMarkup, type ToolbarOptions } from './toolbar'
import './shell.css'
import './touch.css'

/** Areas supply trusted template fragments. Game logic keeps its references
 * to the same elements across viewport rotations and vehicle changes. */
interface HudSlots {
  task: string
  campusTools?: string
  timeControl?: string
  scoreLabel: string
  photo: string
  pause: string
  map: { button: string; canvas: string; caption: string; credit?: string }
  scene: string
  interactions: string
  drive: string
  stick: string
  actions: string
  toolbar: ToolbarOptions
}

export function hudShell(slots: HudSlots) {
  const { map } = slots
  const life = keyLabel('life')
  return `
    <div class="top-left">
      <div class="hud-objectives">${slots.task}</div>
      <div class="hud-shortcuts">
        <button type="button" id="life-tracker" data-act="life" aria-label="校园生活" aria-keyshortcuts="${life}" title="校园生活 ${life}"
          data-en-label="Campus life" data-en-title="Campus life ${life}">${icon('plane',16)}<span data-en="Campus life">校园生活</span><kbd>${life}</kbd></button>
        ${slots.campusTools ?? ''}
      </div>
      <button type="button" id="heat" data-patrol title="查看巡逻提示" hidden></button>
    </div>
    <header class="hud-tools">
      <div class="top-readout">
        ${slots.timeControl ?? ''}
        <button id="clock" data-act="world.settings" title="时间与天气" aria-haspopup="dialog"></button><i></i>
        <span class="points" title="${slots.scoreLabel}">${icon('stars',16)}<b id="score">0</b></span>
      </div>
      <div class="tools">
        <div id="hud-suit" hidden></div>
        <button class="tool" ${slots.photo} title="拍照 P" aria-label="拍照 P">${icon('camera')}</button>
        <button class="tool" ${slots.pause} title="暂停 Esc" aria-label="暂停 Esc">${icon('pause')}</button>
      </div>
      ${toolbarMarkup(slots.toolbar)}
    </header>
    <div id="approach" aria-hidden="true" hidden></div>
    ${slots.scene}
    <div id="lower-left">
      <button class="hud-radar" ${map.button} title="校园地图 M" aria-label="校园地图 M">
        <canvas id="${map.canvas}" width="430" height="430"></canvas>
        <span class="map-key">M</span>
      </button>
      <button class="hud-place" ${map.caption} title="打开校园地图"></button>
      ${map.credit ?? ''}
    </div>
    ${slots.interactions}
    ${slots.drive}
    <div id="touch">
      ${slots.stick}
      <div id="actions">${slots.actions}</div>
    </div>`
}

/** Give first-time players the same gestures on physical and CSS-rotated screens. */
export function movementTip(touch: boolean, options?: {arrowWalk?: boolean; mouseLook?: boolean}) {
  if (touch) return '<span class="hud-gesture">左手摇杆移动 · 右手拖动转视角</span>'
  const keyboard = options?.arrowWalk !== false ? ' 或方向键' : ''
  const pointer = options?.mouseLook !== false ? '移动鼠标' : '拖动'
  return '<kbd>W A S D</kbd>' + keyboard + ' 移动 · ' + pointer + '转视角'
}

/** Keep the speed value and gear as individual nodes for live updates. */
export function gauge(speed: number, label: string, mode: string, extra = '', meter = '') {
  return `<div class="gauge">
    ${extra}<span class="vehicle-name">${label}</span>
    <span class="speed"><strong>${speed}</strong><i>${mode} KM/H</i></span>
    ${meter}
  </div>`
}

// Render only when a minute changes. A separate sky switch can own the icon.
export function updateClock(clock: HTMLElement, hour: number, showSky = false) {
  const minute = Math.floor(hour * 60)
  if (Number(clock.dataset.minute) === minute) return
  clock.dataset.minute = String(minute)
  const label = String(Math.floor(minute / 60) % 24).padStart(2, '0') + ':' + String(minute % 60).padStart(2, '0')
  const sky = phaseIcon[phaseAt(hour)]
  clock.innerHTML = (showSky ? icon(sky, 16) : '') + label
  clock.setAttribute('aria-label', clock.title + ' · ' + label)
}
