import {flightGuide} from '../../../ui/roaming/guide'
import { getControlScheme, keyAction, keyLabel, onControlChange, skipShortcut } from '../../../engine/controls.ts'
import { notice, version } from '../../../platform/distribution'
import { viewport } from '../../../platform/viewport.ts'
import { focusGame, gameKey } from '../../../platform/gameKeys.ts'
import { guideIntro, guideControls, guideTable } from '../../../ui/guide'
import { icon } from '../../../ui/icons'
import { openHomeSheet } from '../../../ui/menu/home'
import { createTaskDialog } from '../../../ui/tasks/dialog'
import { lampBoard } from './tasks.js'
import { lamps } from './light.js'
import { desk, savePrint } from './lightDesk.js'
import { byId, places, number } from './places.js'
import { $ } from './hud.js'

export const recallKey = (scheme = getControlScheme()) => (scheme === 'legacy' ? '' : 'Shift+') + keyLabel('reset', scheme)

export function panels({ player, book, pause, action, go, finish, choose, preview }) {
  const panel = $('#activity'), map = $('#atlas'), help = $('#guide')
  const tasks = createTaskDialog('missionBoard', 'mission-title')
  const { board } = tasks
  function close() {
    panel.close()
    board.close()
    map.close()
    help.close()
    if ($('#home').hidden) focusGame($('#world'))
  }
  function open(el) {
    pause()
    if (!el.open) el.showModal()
    el.scrollTop = 0
  }
  board.querySelector('.close').onclick = close
  // Native Escape and the shared dialog shortcuts must work on both layouts.
  for (const el of [board, map, panel, help]) {
    el.oncancel = (e) => { e.preventDefault(); close() }
    el.addEventListener('close', () => {
      if ($('#home').hidden && !document.querySelector('dialog[open]')) focusGame($('#world'))
    })
  }
  for (const el of [panel, map, help]) {
    el.onclick = (e) => { if (e.target === el || e.target.closest('[data-close]')) close() }
  }
  function show(title, body, style = '') {
    panel.innerHTML = `<section class="hn-panel ${style}"><header><h2 id="panel-label">${title}</h2>
      <button data-close aria-label="关闭">×</button></header>${body}</section>`
    open(panel)
  }
  function watch() { close(); action('show') }
  function play(index) {
    desk(index, show, (points) => finish(index, points), (next) => {
      if (next < 0) return savePrint(book)
      close()
      go(byId(lamps[next].place))
    }, watch)
  }
  function journal() {
    pause()
    tasks.show('书院灯影', '海宁国际校区', true, book.best.reduce((a, b) => a + b, 0) + ' 分')
    tasks.render(lampBoard(book, player.lamp(), null, !!player.goal))
  }
  tasks.page.onclick = (event) => {
    const button = event.target.closest('button')
    if (!button) return
    if (button.dataset.taskPick) {
      tasks.render(lampBoard(book, player.lamp(), button.dataset.taskPick, !!player.goal), true)
      return
    }
    const place = tasks.page.querySelector('[data-job]').dataset.job
    const index = lamps.findIndex((lamp) => lamp.place === place)
    switch (button.dataset.act) {
      case 'light':
        close()
        if (player.lamp() === index) play(index)
        else go(byId(place))
        break
      case 'preview': close(); preview(byId(place)); break
      case 'birds': close(); preview(byId('bay')); break
      case 'stop': player.guide(null); close(); break
      case 'journal': close(); action('world.journal'); break
      case 'lake': watch(); break
      case 'print': savePrint(book); break
    }
  }
  function setup() {
    show('选择起点', `<div class="hn-places">${places.map((place) =>
      `<button data-spawn="${place.id}" aria-pressed="${place.id === book.anchor}">${number(place)}　${place.short}</button>`).join('')}</div>
      <div class="hn-footer"><label><input id="wide" type="checkbox" checked>横屏游玩</label>
      ${book.pin ? '<button id="recall">回到个人存点</button>' : ''}
      <button class="primary" id="depart">从这里出发</button></div>`)
    // Leave this dialog open beneath the editor. The pending place and the
    // orientation checkbox only belong to this visit to the start menu.
    const edit = document.createElement('button')
    edit.id = 'startCharacter'
    edit.setAttribute('aria-haspopup', 'dialog')
    edit.setAttribute('aria-keyshortcuts', keyLabel('character'))
    edit.textContent = '角色与穿搭'
    edit.onclick = () => action('character')
    panel.querySelector('[data-close]').before(edit)
    panel.querySelector('.hn-panel').onkeydown = (e) => {
      if (skipShortcut(e) || keyAction(gameKey(e)) !== 'character') return
      e.preventDefault()
      e.stopPropagation()
      if (!e.repeat) edit.click()
    }
    if ($('#home').hidden) $('#wide').checked = viewport.width >= viewport.height
    let pending = byId(book.anchor)
    const buttons = panel.querySelectorAll('[data-spawn]')
    for (const button of buttons) button.onclick = () => {
      pending = byId(button.dataset.spawn)
      for (const node of buttons) node.setAttribute('aria-pressed', String(node === button))
    }
    function leave(place) {
      const wide = $('#wide').checked
      close()
      choose(place, wide)
    }
    $('#depart').onclick = () => leave(pending)
    if ($('#recall')) $('#recall').onclick = () => leave(book.pin)
  }
  help.innerHTML = `<div class="bar"><h2>操作指南</h2>
    <button class="close" data-close aria-label="关闭">${icon('close')}</button></div>
    ${guideIntro('漫游海宁国际校区', '从南门沿中央草坪走到求真湖，步行过启尔桥，去钟楼和惟学书院寻找另外两盏灯。', 'h3')}
    <section class="guide"></section>`
  const cards = help.querySelector('.guide')
  function guideKeys() {
    const legacy = getControlScheme() === 'legacy'
    cards.innerHTML = guideTable([
      ['步行与骑车', ['WASD', legacy ? '移动，方向键环视' : '移动，也可用方向键'],
        ['Shift', '按住奔跑或骑车加速，松开恢复体力'], ['空格', '步行和长板起跳，单车和电动车刹车'],
        [keyLabel('interact'), '交谈、翻镜或到湖边看灯'],
        [keyLabel('boost'), '步行冲刺 8 秒，停步暂停计时'], [keyLabel('item'), '步行投纸飞机'],
        [[keyLabel('wave'), keyLabel('punch'), keyLabel('kick')].join(' / '), '步行时面向同学，打招呼、挥拳或飞踢'],
        [keyLabel('mount') + ' / 0', '上下单车、电动车或长板。上启尔桥前请下车，雨天抓地力下降。'],
        [keyLabel('pin'), '保存步行位置'],
        ...(legacy ? [] : [[keyLabel('reset'), '就近复位，保留当前载具和导航']]),
        [recallKey(), legacy ? '返回个人存点或本校起点' : '返回个人存点']],
      ['镜头与取景', ['鼠标', '移动环视，按住 Alt 点按钮。解锁后拖动环视，点画面恢复锁定。'],
        ['反引号', '锁定或释放鼠标'], [keyLabel('perspective'), '在跟随和第一人称间切换。1 跟随、2 第一人称，3 开关航拍'],
        ['6', '人像近景，拖动构图'], ['P', '取景，滚轮或 ± 变焦，空格拍照。可保存明信片和原图。'],
        [keyLabel('interact'), '到 18 东南河湾下车观鸟，等小白鹭静候、探水或展翼时按快门。'],
        [keyLabel('hideHud'), '显示或隐藏界面']],
      flightGuide(),
      guideControls('取用随身载具，或点「本校用车」找车'),
      ['书院灯影', [keyLabel('missions'), '选灯影任务，预览路线或快旅。到灯旁按 E 翻镜。'],
        ['方向键', '选择镜片，按回车或点按翻转。三站点亮后，可从任务页或 11 站求真湖西岸看灯。']],
      ['湖桥映灯', ['← →', '移动荷灯，对准亮弧的倒影。也可点桥孔或拖动滑杆。'],
        ['Q / E', '换岸和放灯，东岸和西岸的南北方向相反。'],
        ['R', '直接看全景，再按重放。全景中按 E 暂停或继续。'],
        ['P / Esc', '保存无界面照片或返回原地。放灯不计分。']],
    ]) + `<article class="key-card"><h3>触屏操作</h3>
      <p>左手摇杆移动，右手拖动环视，双指缩放。右下角可打招呼、挥拳或飞踢。点小地图找车、导航或跨校旅行，点右上角更多操作可换装或重选起点。</p>
      <p>航拍时人物和载具停在原地。用摇杆移动镜头，切回跟随或第一人称返回人物身边。</p></article>
      <article class="key-card"><h3>校园巡逻</h3>
      <p>连续击中行人或高速撞停会引来巡逻员。转弯拉开距离，或停下接受劝导。追逐结束后恢复快旅和跨校旅行。三处灯影和湖桥映灯活动区不会触发新追逐。</p></article>`
  }
  onControlChange(() => { if (help.open) guideKeys() })
  function guide() { guideKeys(); open(help) }
  function credits() {
    const sheet = openHomeSheet('制作与来源')
    sheet.insertAdjacentHTML('beforeend', `<h3>求是之城　v${version}</h3>
      <p>TanPass 提供海宁校园程序化模型与道路。荷花参考<a href="https://zulg.zju.edu.cn/info/1021/90667.htm" target="_blank" rel="noopener noreferrer">校方荷花池报道</a>。花丛位置、灯影活动、院落通道、照明和距离为游戏设计，不用于现实导航。</p>
      <p>东南河湾参考国际校区图书馆《国际校区观鸟小技巧》。鸟类姿态、飞行路线和岸边植被由游戏模拟。</p>
      <p>道路表面来自 ambientCG，采用 CC0 1.0。<a href="https://www.intl.zju.edu.cn/zh-hans/about/campus-map" target="_blank" rel="noopener noreferrer">校方校园图</a></p>
      <a id="licence" download="YUQUAN.txt">保存许可全文</a>`)
    const link = sheet.querySelector('#licence')
    link.href = URL.createObjectURL(new Blob([notice], { type: 'text/plain;charset=utf-8' }))
    sheet.addEventListener('close', () => URL.revokeObjectURL(link.href), { once: true })
  }
  return { journal, setup, guide, credits, open, close, play }
}
