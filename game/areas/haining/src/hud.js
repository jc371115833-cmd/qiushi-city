import { hudShell } from '../../../ui/hud/shell'
import { icon } from '../../../ui/icons'
import { keyLabel } from '../../../engine/controls'
import { homeMarkup } from '../../../ui/menu/home'
import { lamps } from './light.js'
import { nearest } from './places.js'
import { routeLabel } from './routes.js'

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
  $('#hud').innerHTML = hudShell({
    task: `<button class="hud-task" id="missionHub" data-act="missions">
      <i>${icon('stars')}</i><div><strong><b id="taskName"></b><kbd id="taskKey"></kbd></strong><small id="taskHint"></small></div></button>`,
    timeControl: '<button id="time" aria-label="切换光照"></button>',
    scoreLabel: '书院灯影 · 最佳分数之和', photo: 'id="shot" data-act="photo"', pause: 'id="hudPause" data-act="escape"',
    map: { button: 'id="map" data-act="map"', canvas: 'locator', caption: 'id="openMap" data-act="map"' },
    scene: '<div id="tips">WASD　移动　·　Shift　奔跑　·　空格　跳跃</div>',
    interactions: '<div id="context" class="hud-context"><button id="action" data-act="interact"><kbd></kbd><span></span></button></div>',
    drive: '<output id="speed" hidden></output>',
    stick: '<div class="hud-stick" id="stick" aria-label="移动摇杆"><span></span></div>',
    actions: `<button class="touch-btn jump" id="jump">${icon('jump')}<span>跳跃</span></button>
      <button class="touch-btn sprint" id="sprint">${icon('bolt')}<span>奔跑</span></button>`,
    shortcuts: tool('travel', '跨校旅行', 'plane') + tool('character', '角色与起点', 'person') + tool('perspective', '切换镜头', 'eye'),
  })
  $('#stage').classList.toggle('touch', matchMedia('(pointer:coarse)').matches)
}

export function hud(book, player, nextAction) {
  const task = $('#taskName'), hint = $('#taskHint'), score = $('#score'), action = $('#action')
  const jump = $('#jump'), speed = $('#speed'), context = $('#context')
  const label = action.querySelector('span'), key = action.querySelector('kbd')
  const location = $('#openMap'), button = $('#taskKey')
  return () => {
    const completed = book.best.filter(Boolean).length
    const next = lamps.find((_, i) => !book.best[i])
    text(task, player.goal ? '前往' + player.goal.short : '书院灯影　' + completed + ' / 3')
    text(hint, player.goal ? routeLabel(player.route, !!player.bike) : next ? '下一盏 · ' + next.name : '收齐三盏灯 · 保存湖桥纪念卡')
    text(button, keyLabel('missions'))
    text(score, String(book.best.reduce((a, b) => a + b, 0)))
    text(location, nearest(player).short)
    const prompt = nextAction()
    context.hidden = !prompt
    if (prompt) {
      action.dataset.act = prompt.key
      text(label, prompt.label)
      text(key, keyLabel(prompt.key))
    }
    jump.disabled = !player.bike && !player.leap.ready
    text(jump.querySelector('span'), player.bike ? '刹车' : '跳跃')
    text($('#tips'), player.bike ? 'W S　加减速　·　A D　转向　·　空格　刹车' : 'WASD　移动　·　Shift　奔跑　·　空格　跳跃')
    speed.hidden = !player.bike
    if (player.bike) text(speed, Math.round(Math.abs(player.bike.speed) * 3.6) + ' km/h')
  }
}
