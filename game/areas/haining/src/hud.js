import { cycleGauge, cycleGear } from '../../../ui/hud/cycle'
import { getControlScheme, onControlChange } from '../../../engine/controls.ts'
import { bindToolbar } from '../../../ui/hud/toolbar'
import { gauge, hudShell, movementTip } from '../../../ui/hud/shell'
import { bindTouchHud, roamingHudSlots } from '../../../ui/hud/roaming'
import { createTracker } from '../../../ui/hud/directions'
import { interactionMarkup } from '../../../ui/hud/interaction'
import { mountGestures, selfieButton } from '../../../ui/hud/gestures'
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

export function shell(area) {
  $('#home').innerHTML = homeMarkup(area)
  $('#title [data-act=start]').id = 'begin'
  $('.home-foot').insertAdjacentHTML('beforeend', '<button data-act="survey">五景取景台</button>')
  const hud = $('#hud')
  hud.innerHTML = hudShell({
    ...roamingHudSlots(''),
    scoreLabel: '书院灯影 · 最佳分数之和', scene: '',
    interactions: `<div id="indoor" class="hud-context" hidden></div>
      <div class="tip" id="prompt"><div class="prompt-card"></div>
        <div class="prompt-card gesture">${movementTip(true)}</div></div>
      <div id="social">
        ${selfieButton()}
      </div>`,
    drive: `<div id="rideStatus" hidden>
      <div id="drive">${gauge(0, '', '<b id="gear" hidden></b>')}</div>
      <button id="brake" class="touch-btn">${icon('brake')}<span>刹车</span><kbd>空格</kbd></button>
    </div>`,
  })
  $('#openMap').innerHTML = '<span id="place"></span>'
  $('#missionHub').dataset.bindingTitle = '书院灯影'
  for (const [id, command] of Object.entries({
    missionHub: 'missions', map: 'map', openMap: 'map', shot: 'photo', hudPause: 'escape',
  })) $('#' + id).dataset.act = command
  const toolbar = bindToolbar(hud)
  const prompt = $('#prompt .prompt-card'), reset = hud.querySelector('[data-hud-action=reset]')
  function hint() {
    const legacy = getControlScheme() === 'legacy'
    prompt.innerHTML = movementTip(false, { arrowWalk: !legacy })
    if (legacy) {
      reset.title = '就近复位'
      reset.ariaKeyShortcuts = null
    }
  }
  hint()
  onControlChange(hint)
  bindTouchHud($('#stage'))
  return toolbar
}

export function hud(book, player, nextAction, toolbar, action) {
  const track = createTracker($('#missionHub')), score = $('#score')
  const jump = $('#jump'), context = $('#indoor'), selfie = $('#selfie'), status = $('#rideStatus')
  const hud = $('#hud'), run = $('#run'), brake = $('#brake'), gear = $('#gear')
  const speed = status.querySelector('.speed strong'), name = status.querySelector('.vehicle-name')
  speed.id = 'speed'
  const gauge = cycleGauge(hud, run, status)
  const prompt = $('#prompt'), social = $('#social')
  const gestures = mountGestures(social, action)
  let previous = '', learnedMovement = false
  return () => {
    const completed = book.best.filter(Boolean).length
    const next = lamps.find((_, i) => !book.best[i])
    track({
      title: '书院灯影　' + completed + ' / 3',
      hint: next ? '下一盏 · ' + next.name : '看湖桥映灯 · 保存纪念卡',
    })
    text(score, String(book.best.reduce((a, b) => a + b, 0)))
    text($('#place'), nearest(player).short)
    const { dialogue, vehicle, board } = nextAction()
    const html = interactionMarkup(dialogue, vehicle, 'check', board ? 'board' : 'bike')
    if (html !== previous) {
      previous = html
      context.hidden = !html
      context.innerHTML = html
      if (html) context.firstElementChild.id = 'action'
    }
    toolbar.selectView(player.view)
    hud.dataset.view = String(player.view + 1)
    selfie.setAttribute('aria-pressed', String(!!player.portrait))
    selfie.disabled = !!player.bike || player.leap.airborne || player.attacking
    const aerial = player.view === 2
    const bike = aerial ? null : player.bike
    const stopped = player.patrol.stopped
    jump.hidden = !!bike || aerial
    jump.disabled = stopped || !player.leap.ready || player.attacking
    run.disabled = brake.disabled = stopped
    status.hidden = !bike
    hud.classList.toggle('driving', !!bike)
    gauge.show(bike)
    if (bike) {
      text(name, bike.name)
      text(speed, Math.round(Math.abs(bike.speed) * 3.6).toString())
      text(gear, cycleGear(bike))
      gear.hidden = !gear.textContent
      const label = board ? '起跳' : '刹车'
      if (brake.dataset.label !== label) {
        brake.dataset.label = label
        brake.innerHTML = icon(board ? 'jump' : 'brake') + '<span>' + label + '</span><kbd>空格</kbd>'
        brake.title = label + '（空格）'
      }
      brake.classList.toggle('applied', board ? !!bike.cycle?.lift : !!bike.brake)
    }
    social.hidden = stopped || !!player.bike || aerial
    gestures(!social.hidden)
    learnedMovement ||= !aerial && !bike && player.speed > 0.32
    prompt.hidden = learnedMovement || !!bike || !!player.portrait || aerial
  }
}
