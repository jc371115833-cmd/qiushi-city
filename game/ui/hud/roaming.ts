import { isMousePointer } from '../../platform/gameScreen'
import { taskContent } from './directions'
import { icon } from '../icons'
import { gauge, hudShell } from './shell'
import './roaming.css'

const tool = (id: string, name: string, label: string, binding = '') =>
  `<button class="tool" id="${id}" title="${label}" aria-label="${label}"
    ${binding ? `data-binding="${binding}" data-binding-title="${label}"` : ''}>${icon(name)}</button>`

const social = (id: string, name: string, label: string, key: string, attributes = '') =>
  `<button id="${id}" title="${label}（${key}）" aria-label="${label}" ${attributes}>
    ${icon(name)}<span>${label}</span><kbd${id === 'punch' ? ' data-binding="punch"' : ''}>${key}</kbd>
  </button>`

// The mountain campus uses a different activity and indoor model, but its
// minimap, camera controls, mission card and thumb targets are the same.
export function roamingHudSlots(credit?: string) {
  return {
    task: `<button id="missionHub" class="hud-task" data-binding="missions" data-binding-title="本校任务" aria-haspopup="dialog">
      ${taskContent('', '<b></b><time></time><kbd data-binding="missions">J</kbd>', '<em></em>', '<span class="hud-progress" hidden></span>')}
    </button>`,
    timeControl: '<button id="time" aria-label="切换光照"><i data-icon="sun"></i><span>晴昼</span></button>',
    photo: 'id="shot"',
    pause: 'id="hudPause"',
    map: {
      button: 'id="map"',
      canvas: 'locator',
      caption: 'id="openMap"',
      credit: credit ?? '<a id="osm" target="_blank" rel="noopener noreferrer" href="https://www.openstreetmap.org/copyright" aria-label="© OpenStreetMap contributors">© OpenStreetMap<span> contributors</span></a>',
    },
    stick: '<div class="hud-stick" id="joystick"><div></div></div>',
    actions: `
      <button id="jump" class="touch-btn jump" title="跳跃（空格）" aria-label="跳跃" hidden>${icon('jump')}<span>跳跃</span></button>
      <button id="run" class="touch-btn sprint" aria-pressed="false">${icon('bolt')}<span>跑</span></button>`,
    shortcuts: `
      <div id="modes" role="group" aria-label="视角">
        <button class="tool" data-mode="0" aria-pressed="true" title="跟随（1）" aria-label="跟随">${icon('walk')}</button>
        <button class="tool" data-mode="1" aria-pressed="false" title="第一人称（2）" aria-label="第一人称">${icon('eye')}</button>
        <button class="tool" data-mode="2" aria-pressed="false" title="航拍（3）" aria-label="航拍">${icon('bird')}</button>
      </div>
      ${tool('buildings', 'door', '楼宇入口', 'buildings')}
      ${tool('personal', 'wardrobe', '角色与出生点', 'character')}
      ${tool('full', 'full', '全屏', 'full')}
      ${tool('help', 'help', '操作指南', 'how')}`,
  }
}

// A laptop may have both a precise primary pointer and a touchscreen.
// Switch before the first touch measures the floating stick.
export function bindTouchHud(stage: HTMLElement, coarse = matchMedia('(pointer:coarse)').matches) {
  stage.classList.toggle('touch', coarse)
  if (coarse) return
  window.addEventListener('pointerdown', event => {
    if (isMousePointer(event) || event.pointerType === 'touch') {
      stage.classList.toggle('touch', event.pointerType === 'touch')
    }
  }, true)
}

function roamingHud(hud: HTMLElement) {
  // Existing area markup contains only local activities and optional room actions.
  const room = hud.querySelector('template[data-room]') as HTMLTemplateElement | null
  const credit = hud.querySelector('a[data-map-credit]')
  const activities = [...hud.children].filter(el => el !== room && el !== credit)
  bindTouchHud(hud.parentElement!)
  hud.innerHTML = hudShell({
    ...roamingHudSlots(credit?.outerHTML),
    scoreLabel: '校区积分',
    scene: `
      <div id="callout" hidden></div>
      <div id="vehiclePin" hidden></div>
      <button id="hostPin" hidden><b>!</b>迎新志愿者 · 小潮</button>
      <div id="courtHUD" hidden>
        <div id="scoreboard" class="glass">
          ${icon('basketball')}
          <div><small>篮球练习</small><div id="accuracy"></div></div>
          <strong><span id="points">0</span> 分</strong>
        </div>
        <div id="shotPanel" class="glass">
          <div id="aimPanel">
            <span id="courtHint" role="status"></span>
            <div id="power"><i id="sweet"></i><b></b></div>
          </div>
          <button id="shoot">${icon('basketball')}投篮<kbd>空格</kbd></button>
          <button id="putBall">放球<kbd>E</kbd></button>
        </div>
      </div>
      <div id="ballCue" hidden></div>`,
    interactions: `
      <div id="indoor" class="hud-context" hidden>
        <button id="leftRoom" hidden><kbd>4</kbd><span></span></button>
        <button id="rightRoom" hidden><kbd>5</kbd><span></span></button>
        <button id="action" hidden></button>
      </div>
      <div class="tip" id="prompt">
        <div class="prompt-card"><kbd>W A S D</kbd> 移动 · 拖动转视角</div>
        <div class="prompt-card gesture">左手摇杆移动 · 右手拖动转视角</div>
      </div>
      <div id="social">
        ${social('wave', 'wave', '招呼', 'G')}
        ${social('selfie', 'profile', '人像', '6', 'aria-pressed="false"')}
        ${social('kick', 'kick', '飞踢', 'L')}
        ${social('punch', 'fist', '挥拳', 'Z', 'data-binding="punch" data-binding-title="挥拳"')}
      </div>`,
    drive: `<div id="rideStatus" hidden>
      <div id="drive">${gauge(0, '', '<b id="gear" hidden></b>')}</div>
      <button id="brake" class="touch-btn">${icon('brake')}<span>刹车</span><kbd>空格</kbd></button>
    </div>`,
  })
  const place = document.createElement('span')
  place.id = 'place'
  place.textContent = hud.dataset.place ?? ''
  hud.querySelector('#openMap')!.append(place)
  if (room) hud.querySelector('#indoor')!.append(room.content)
  hud.append(...activities)
}

const root = document.querySelector<HTMLElement>('#hud[data-roaming]')
if (root) roamingHud(root)
