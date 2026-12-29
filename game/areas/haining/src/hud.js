import { cycleGauge, cycleGear } from '../../../ui/hud/cycle'
import { gauge, hudShell } from '../../../ui/hud/shell'
import { bindTouchHud } from '../../../ui/hud/roaming'
import { createTracker, taskContent } from '../../../ui/hud/directions'
import { interactionMarkup } from '../../../ui/hud/interaction'
import { icon } from '../../../ui/icons'
import { homeMarkup } from '../../../ui/menu/home'
import { lamps } from './light.js'
import { nearest } from './places.js'

export const $ = (selector) => document.querySelector(selector)
export const text = (el, value) => { if (el.textContent !== value) el.textContent = value }
let timer = 0
export function notify(message) {
  clearTimeout(timer)
  const toast = $('#toast')
  toast.textContent = message
  toast.hidden = false
  timer = setTimeout(() => { toast.hidden = true }, 3300)
}

const tool = (id, title, symbol) => `<button class="tool" data-act="${id}" title="${title}" aria-label="${title}">${icon(symbol)}</button>`
export function shell() {
  $('#home').innerHTML = homeMarkup('haining', '海宁国际', '嘉兴')
  $('#title [data-act=start]').id = 'begin'
  $('.home-foot').insertAdjacentHTML('beforeend', '<button data-act="survey">五景取景台</button>')
  const modes = ['跟随', '第一人称', '航拍'].map((label, i) =>
    `<button class="tool" data-act="view${i}" data-mode="${i}" aria-pressed="${i === 0}"
      title="${label}（${i + 1}）" aria-label="${label}">${icon(['walk', 'eye', 'bird'][i])}</button>`)
  $('#hud').innerHTML = hudShell({
    task: `<button class="hud-task" id="missionHub" data-act="missions" aria-haspopup="dialog">
      ${taskContent('', '<b id="taskName"></b><time></time><kbd data-binding="missions"></kbd>',
        '<em id="taskHint"></em>', '<span class="hud-progress" hidden></span>')}</button>`,
    timeControl: '<button id="time" aria-label="切换光照"></button>',
    scoreLabel: '书院灯影 · 最佳分数之和', photo: 'id="shot" data-act="photo"', pause: 'id="hudPause" data-act="escape"',
    map: { button: 'id="map" data-act="map"', canvas: 'locator', caption: 'id="openMap" data-act="map"' },
    scene: '<div id="tips"></div>',
    interactions: '<div id="indoor" class="hud-context" hidden></div>',
    drive: `<div id="rideStatus" hidden>
      <div id="drive">${gauge(0, '', '<b id="gear" hidden></b>')}</div>
      <button id="brake" class="touch-btn">${icon('brake')}<span>刹车</span><kbd>空格</kbd></button>
    </div>`,
    stick: '<div class="hud-stick" id="joystick" aria-label="移动摇杆"><div></div></div>',
    actions: `<button class="touch-btn jump" id="jump">${icon('jump')}<span>跳跃</span></button>
      <button class="touch-btn sprint" id="run">${icon('bolt')}<span>奔跑</span></button>`,
    shortcuts: '<div id="modes" role="group" aria-label="视角">' + modes.join('') + '</div>' +
      tool('travel', '跨校旅行', 'plane') + tool('character', '角色与起点', 'person') +
      `<button class="tool" id="selfie" data-act="selfie" title="人像（6）" aria-label="人像" aria-pressed="false">${icon('profile')}</button>`,
  })
  $('#openMap').innerHTML = '<span id="place"></span>'
  bindTouchHud($('#stage'))
}

export function hud(book, player, nextAction) {
  const track = createTracker($('#missionHub')), score = $('#score')
  const jump = $('#jump'), context = $('#indoor'), selfie = $('#selfie'), status = $('#rideStatus')
  const hud = $('#hud'), run = $('#run'), brake = $('#brake'), gear = $('#gear')
  const speed = status.querySelector('.speed strong'), name = status.querySelector('.vehicle-name')
  speed.id = 'speed'
  const gauge = cycleGauge(hud, run, status, { holdToRun: true })
  const modes = document.querySelectorAll('#modes [data-mode]')
  let previous = ''
  return () => {
    const completed = book.best.filter(Boolean).length
    const next = lamps.find((_, i) => !book.best[i])
    track({
      title: '书院灯影　' + completed + ' / 3',
      hint: next ? '下一盏 · ' + next.name : '看湖桥映灯 · 保存纪念卡',
    })
    text(score, String(book.best.reduce((a, b) => a + b, 0)))
    text($('#place'), nearest(player).short)
    const { dialogue, vehicle } = nextAction()
    const html = interactionMarkup(dialogue, vehicle)
    if (html !== previous) {
      previous = html
      context.hidden = !html
      context.innerHTML = html
      if (html) context.firstElementChild.id = 'action'
    }
    for (const button of modes) button.setAttribute('aria-pressed', String(Number(button.dataset.mode) === player.view))
    selfie.setAttribute('aria-pressed', String(!!player.portrait))
    selfie.disabled = !!player.bike || player.leap.airborne
    const aerial = player.view === 2
    const bike = aerial ? null : player.bike
    jump.hidden = !!bike || aerial
    jump.disabled = !player.leap.ready
    status.hidden = !bike
    hud.classList.toggle('driving', !!bike)
    gauge.show(bike)
    if (bike) {
      text(name, bike.name)
      text(speed, Math.round(Math.abs(bike.speed) * 3.6).toString())
      text(gear, cycleGear(bike))
      gear.hidden = !gear.textContent
      brake.classList.toggle('applied', !!bike.brake)
    }
    text($('#tips'), aerial ? 'WASD　航拍移动　·　1 / 2　返回' : player.portrait
      ? '拖动调整角度　·　P 拍照　·　6 返回' : 'WASD　移动　·　Shift　奔跑　·　空格　跳跃')
  }
}
