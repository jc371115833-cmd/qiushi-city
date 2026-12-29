import * as T from 'three'
import { viewport } from '../../../platform/viewport.ts'
import { gameKey } from '../../../platform/gameKeys.ts'
import { metres } from './model.js'
import { archCentres } from './bridge.js'
import { Festival, archCount, duration, viewOf } from './festival.js'
import { $, text } from './hud.js'

// Separate scene controls keep the tour from changing the visitor's
// heading, camera preference, destination, vehicle or local progress.
export function showcase({ stage, camera, book, enter, leave, photograph }) {
  const show = new Festival(), focus = new T.Vector3()
  const panel = document.createElement('dialog')
  panel.id = 'lakeShow'
  panel.className = 'hn-sheet'
  panel.dataset.qsUi = ''
  panel.setAttribute('aria-label', '湖桥映灯')
  panel.innerHTML = `<header>
      <div><strong>湖桥映灯</strong><b id="lakeBank"></b><div id="lakeGoal"></div></div>
      <button id="lakePhoto" aria-keyshortcuts="P">拍照<kbd>P</kbd></button>
      <button id="lakeLeave" aria-keyshortcuts="Escape">返回<kbd>Esc</kbd></button>
    </header>
    <div class="hn-deck">
      <div class="hn-reading"><output id="lakeHint" aria-live="polite"></output><b id="lakeMark"></b></div>
      <div class="hn-ruler">
        <button id="lakePrev" aria-label="向左" aria-keyshortcuts="ArrowLeft"></button>
        <input id="lakeDial" type="range" min="0" step="1" autofocus>
        <button id="lakeNext" aria-label="向右" aria-keyshortcuts="ArrowRight"></button>
      </div>
      <div class="hn-controls">
        <button id="lakeSwitch" aria-keyshortcuts="Q">换岸<kbd>Q</kbd></button>
        <button id="lakeCast" class="primary" aria-keyshortcuts="E"><span></span><kbd>E</kbd></button>
        <button id="lakeCut" aria-keyshortcuts="R"><span></span><kbd>R</kbd></button>
      </div>
    </div>`
  stage.append(panel)
  const bank = $('#lakeBank'), goal = $('#lakeGoal'), hint = $('#lakeHint'), mark = $('#lakeMark')
  const swap = $('#lakeSwitch'), prev = $('#lakePrev'), next = $('#lakeNext'), dial = $('#lakeDial')
  const cast = $('#lakeCast span'), cut = $('#lakeCut span')
  const ray = new T.Raycaster(), hit = new T.Vector3(), mouse = new T.Vector2()
  const bridge = new T.Plane(new T.Vector3(1, 0, 0), -307 * metres)
  let message = '', timer, lastPanel = ''
  const side = () => show.bank < 0 ? '西岸' : '东岸'
  function sync() {
    const pan = show.phase === 'pan', wave = show.phase === 'wave'
    const value = pan ? show.time.toFixed(1) : String(show.slot)
    const settled = Math.abs(show.aim - show.cursor) < 0.01
    const key = [show.phase, show.step, show.bank, show.paused, value, settled, message].join('/')
    if (key === lastPanel) return
    lastPanel = key
    const west = show.bank < 0, done = show.time >= duration
    const name = pan ? '十五孔同辉' : (show.step + 1) + '/3　' + show.cue.place
    panel.dataset.phase = show.phase
    panel.dataset.bank = west ? 'west' : 'east'
    panel.dataset.step = String(show.step)
    panel.dataset.aligned = String(show.aligned)
    panel.dataset.settled = String(settled)
    panel.dataset.paused = String(show.paused)
    text(bank, side() + ' · ' + name)
    text(goal, pan ? '拖动取景，换岸看另一面' : show.cue.clue)
    text(hint, message || (pan ? done ? '全景已定格，可换岸拍照' : show.paused ? '已定格，左右微调取景' : '全景运镜中，可随时暂停'
      : wave ? '灯影连成五孔，照亮对岸' : show.hint()))
    text(prev, pan ? '− 0.5' : west ? '← 北' : '← 南')
    text(next, pan ? '+ 0.5' : west ? '南 →' : '北 →')
    text(cast, pan ? done ? '再看' : show.paused ? '继续' : '暂停' : wave ? '跳过' : '放灯')
    text(cut, pan ? '重新放灯' : '直接看全景')
    text(mark, pan ? value + ' s' : (show.slot + 1) + ' / ' + archCount)
    dial.max = String(pan ? duration : archCount - 1)
    dial.step = pan ? '0.1' : '1'
    dial.value = value
    dial.setAttribute('aria-label', pan ? '全景取景时间' : '选择桥孔')
    dial.setAttribute('aria-valuetext', pan ? value + ' 秒' : (west ? '从北' : '从南') + '数第 ' + (show.slot + 1) + ' 孔')
    // Move focus before disabling the range. Chromium can defer the blur
    // until after this handler and leave the next Q/E outside the dialog.
    if (wave && (!panel.contains(document.activeElement) ||
        [dial, swap, prev, next].includes(document.activeElement))) {
      $('#lakeCast').focus({ preventScroll: true })
    }
    dial.disabled = swap.disabled = prev.disabled = next.disabled = wave
  }

  function start() {
    if (show.active || !show.begin(book.best)) return
    show.still = matchMedia('(prefers-reduced-motion: reduce)').matches
    lastPanel = message = ''
    enter()
    sync()
    panel.showModal()
  }
  function close() {
    if (!show.active) return
    clearTimeout(timer)
    show.end()
    panel.close()
    leave()
  }
  function draw(dt) {
    show.advance(dt)
    const { eye, target } = viewOf(show, camera.aspect)
    camera.position.set(...eye).multiplyScalar(metres)
    focus.set(...target).multiplyScalar(metres)
    camera.lookAt(focus)
    camera.updateMatrixWorld()
    sync()
  }
  function select(value) {
    message = ''
    show.select(value)
    sync()
  }
  function command(id) {
    clearTimeout(timer)
    message = ''
    switch (id) {
      case 'lakeLeave': return close()
      case 'lakePhoto':
        if (show.phase === 'aim') show.aim = show.cursor
        message = photograph('湖桥映灯-' + side()) ? '已生成无界面照片' : '照片生成失败，请重试'
        timer = setTimeout(() => { message = '' }, 2500)
        break
      case 'lakeSwitch': show.switchBank(); break
      case 'lakePrev': show.shift(-1); break
      case 'lakeNext': show.shift(1); break
      case 'lakeCast':
        if (show.phase === 'aim' && !show.aligned) message = '还没对上，' + show.hint()
        else show.action()
        break
      case 'lakeCut':
        if (show.phase === 'pan') show.begin(book.best)
        else show.panorama()
        break
    }
    sync()
  }

  dial.oninput = () => select(dial.valueAsNumber)
  panel.oncancel = (e) => { e.preventDefault(); close() }
  panel.onclose = () => { if (!panel.open) close() }
  panel.onclick = (e) => {
    const button = e.target.closest('button')
    if (button) return command(button.id)
    if (e.target !== panel || show.phase !== 'aim') return
    const point = viewport.point(e)
    mouse.set(2 * point.x / viewport.width - 1, 1 - 2 * point.y / viewport.height)
    ray.setFromCamera(mouse, camera)
    if (!ray.ray.intersectPlane(bridge, hit)) return
    const index = Math.round((hit.z / metres - archCentres[0]) / (archCentres[1] - archCentres[0]))
    if (index >= 0 && index < archCount) select(show.bank < 0 ? index : archCount - 1 - index)
  }
  const shortcuts = {
    ArrowLeft: 'lakePrev', KeyA: 'lakePrev', ArrowRight: 'lakeNext', KeyD: 'lakeNext',
    KeyQ: 'lakeSwitch', KeyE: 'lakeCast', KeyR: 'lakeCut', KeyP: 'lakePhoto', Escape: 'lakeLeave',
  }
  panel.onkeydown = (e) => {
    e.stopPropagation()
    if (e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return
    const key = gameKey(e)
    const id = key === 'Space' && !(e.target instanceof HTMLButtonElement) ? 'lakeCast' : shortcuts[key]
    if (!id) return
    e.preventDefault()
    if (!e.repeat || id === 'lakePrev' || id === 'lakeNext') command(id)
  }
  return { show, focus, start, close, draw }
}
