import { gameKey, focusGame, bindPlayKeys } from '../../../platform/gameKeys.ts'
import { bindGameMouse } from '../../../platform/gameScreen.ts'
import { viewport } from '../../../platform/viewport.ts'
import { skipShortcut, moveAxes, keyAction, mountShortcut } from '../../../engine/controls.ts'
import { $, notify } from './hud.js'

export function controls(player, active, title, act, sensitivity) {
  const keys = new Set(), stick = $('#stick'), thumb = $('#stick span'), canvas = $('#world')
  let x = 0, forward = 0, steer = -1, look = -1, start, dash = false, brake = false
  function clear() {
    keys.clear()
    x = forward = 0
    steer = look = -1
    dash = brake = false
    stick.classList.remove('active')
    thumb.style.transform = ''
  }
  function turn(dx, dy) {
    const scale = 0.0035 * sensitivity()
    player.yaw += dx * scale
    player.pitch = Math.max(-1.15, Math.min(0.83, player.pitch - dy * scale))
  }
  bindGameMouse(canvas, active, turn, notify)
  bindPlayKeys(active, (e) => {
    if (skipShortcut(e) || document.querySelector('dialog[open]')) return
    const code = gameKey(e)
    if (e.target instanceof HTMLButtonElement && ['Enter', 'Space'].includes(code) && e.target.matches(':focus-visible')) return
    if (title()) {
      if (!e.repeat && code === 'Enter') act('start')
      return
    }
    if (!active()) return
    // On foot, E tries the lamp, shore and volunteer before a nearby bike.
    const id = mountShortcut(code) ? 'mount' : keyAction(code, !!player.bike)
    if (id || code.startsWith('Arrow')) e.preventDefault()
    keys.add(code)
    if (id && !e.repeat) act(id)
  })
  window.addEventListener('keyup', (e) => keys.delete(gameKey(e)))
  window.addEventListener('blur', clear)
  window.addEventListener('resize', clear)
  document.addEventListener('visibilitychange', clear)
  function drive(e) {
    const r = viewport.box(stick), pos = viewport.point(e)
    const u = pos.x - r.left - r.width / 2, v = pos.y - r.top - r.height / 2
    const unit = r.width * 0.31, radius = Math.max(unit, Math.hypot(u, v))
    x = u / radius
    forward = -v / radius
    thumb.style.transform = 'translate(' + (unit * x) + 'px,' + (-unit * forward) + 'px)'
  }
  stick.onpointerdown = (e) => {
    if (steer >= 0 || !active()) return
    steer = e.pointerId
    stick.setPointerCapture(steer)
    stick.classList.add('active')
    drive(e)
  }
  stick.onpointermove = (e) => { if (steer === e.pointerId) drive(e) }
  stick.onlostpointercapture = (e) => {
    if (steer !== e.pointerId) return
    steer = -1
    x = forward = 0
    thumb.style.transform = ''
    stick.classList.remove('active')
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (look >= 0 || !active()) return
    focusGame(canvas)
    look = e.pointerId
    canvas.setPointerCapture(look)
    start = viewport.point(e)
  })
  canvas.addEventListener('pointermove', (e) => {
    if (look !== e.pointerId || !active() || document.pointerLockElement === canvas) return
    const p = viewport.point(e)
    turn(p.x - start.x, p.y - start.y)
    start = p
  })
  canvas.addEventListener('lostpointercapture', (e) => { if (look === e.pointerId) look = -1 })
  for (const id of ['jump', 'sprint']) {
    const b = $('#' + id)
    b.onpointerdown = (e) => {
      if (!active()) return
      e.preventDefault()
      b.setPointerCapture(e.pointerId)
      if (id === 'sprint') dash = true
      else {
        brake = true
        act('jump')
      }
      b.classList.add('held')
    }
    b.onlostpointercapture = () => {
      if (id === 'sprint') dash = false
      else brake = false
      b.classList.remove('held')
    }
  }
  for (const root of [$('#hud'), $('#home')]) root.addEventListener('click', (e) => {
    const command = e.target.closest('button[data-act]')?.dataset.act
    if (!command || document.querySelector('dialog[open]')) return
    if (!title()) focusGame(canvas)
    act(command)
  })
  return {
    clear,
    read(dt) {
      const held = (k) => Number(keys.has(k))
      turn(550 * dt * (held('ArrowRight') - held('ArrowLeft')), 350 * dt * (held('ArrowDown') - held('ArrowUp')))
      const axes = moveAxes(keys, x, forward, !!player.bike, false)
      axes.fast ||= dash
      axes.brake = brake || keys.has('Space')
      return axes
    },
  }
}
