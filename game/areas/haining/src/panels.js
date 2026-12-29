import { keyLabel, skipShortcut } from '../../../engine/controls.ts'
import { notice, version } from '../../../platform/distribution'
import { focusGame } from '../../../platform/gameKeys.ts'
import { lamps } from './light.js'
import { desk, savePrint } from './lightDesk.js'
import { byId, places, number } from './places.js'
import { $ } from './hud.js'

export function panels({ player, book, pause, action, go, finish, choose, preview }) {
  const panel = $('#activity'), map = $('#atlas')
  function close() {
    panel.close()
    map.close()
    focusGame($('#world'))
  }
  function open(el) {
    pause()
    if (!el.open) el.showModal()
    el.scrollTop = 0
  }
  for (const el of [panel, map]) {
    el.onclick = (e) => { if (e.target === el || e.target.closest('[data-close]')) close() }
    el.oncancel = (e) => { e.preventDefault(); close() }
    el.onkeydown = (e) => {
      e.stopPropagation()
      if (e.repeat || skipShortcut(e)) return
      if (e.key === 'Escape' || (el === map && e.code === 'KeyM')) { e.preventDefault(); close() }
    }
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
    show('书院灯影', `${player.goal ? '<button id="stopRoute">取消导航</button>' : ''}<p>在灯旁按 ${keyLabel('interact')} 开始翻镜。每点亮一站，启尔桥便亮起五孔。</p>
      ${book.best.every(Boolean) ? '<button class="primary" id="watchLake">去看湖桥映灯</button>　<small>放灯、拍照，可随时返回原地。</small>'
        : '<p>集齐三盏后，在这里或 11 站求真湖西岸看「湖桥映灯」，也可保存纪念卡。</p>'}
      <div class="hn-chapters">${lamps.map((lamp, i) => `<article>
        <small>0${i + 1}　${byId(lamp.place).name}</small><h3>${lamp.name}</h3>
        <p>${book.best[i] ? '✓　最高 ' + book.best[i] + ' 分' : '等待点亮'}</p>
        <button data-show="${i}">看地图</button>
        <button data-light="${i}" class="primary">${player.lamp() === i ? '翻镜' : '快旅'}</button>
        </article>`).join('')}</div><div class="hn-footer">
      <button data-atlas>校内导览</button>
      <button data-journal>旅行履历</button>
      ${book.best.every(Boolean) ? '<button id="card" class="primary">保存纪念卡</button>' : ''}</div>`)
    if ($('#stopRoute')) $('#stopRoute').onclick = () => { player.guide(null); close() }
    for (const b of panel.querySelectorAll('[data-light]')) {
      const id = Number(b.dataset.light)
      b.onclick = () => {
        if (player.lamp() === id) play(id)
        else { close(); go(byId(lamps[id].place)) }
      }
    }
    for (const b of panel.querySelectorAll('[data-show]')) b.onclick = () => {
      close()
      preview(byId(lamps[Number(b.dataset.show)].place))
    }
    $('[data-atlas]').onclick = () => { close(); action('map') }
    $('[data-journal]').onclick = () => { close(); action('world.journal') }
    if ($('#card')) $('#card').onclick = () => savePrint(book)
    if ($('#watchLake')) $('#watchLake').onclick = watch
  }
  function setup() {
    show('选择起点', `<div class="hn-places">${places.map((place) =>
      `<button data-spawn="${place.id}" aria-pressed="${place.id === book.anchor}">${number(place)}　${place.short}</button>`).join('')}</div>
      <div class="hn-footer"><label><input id="wide" type="checkbox" checked>横屏游玩</label>
      ${book.pin ? '<button id="recall">回到个人存点</button>' : ''}
      <button class="primary" id="depart">从这里出发</button></div>`)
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
  function guide() {
    show('海宁操作指南', `<h3>漫游书院与湖岸</h3>
      <p>WASD 移动，按住 Shift 奔跑，空格跳跃。移动鼠标或按方向键环视，反引号切换锁定鼠标。
      手机用左下方摇杆移动，右侧滑动环视。</p>
      <p>按 ${keyLabel('map')} 选地点、步行导航或快速旅行。在南门附近按 ${keyLabel('mount')} 或数字 0 上下单车，骑车时空格刹车。上启尔桥请先下车。</p>
      <p>${keyLabel('missions')} 打开书院灯影，到灯旁按 ${keyLabel('interact')}。斜镜可用手指点按，也可按方向键选镜、回车翻镜。</p>
      <p>三站点亮后，从任务页或 11 站求真湖西岸看「湖桥映灯」。点桥孔、拖动滑杆或按左右键，
      让荷灯落在亮弧的倒影上。Q 换岸，E 放灯。两岸看到的南北顺序相反。</p>
      <p>R 直接看全景，E 暂停，拖动滑杆取景。P 保存照片，R 重新放灯，Esc 返回原地。放灯不计分。</p>
      <p>${keyLabel('character')} 打开角色，${keyLabel('pin')} 保存步行位置，${keyLabel('reset')} 回到个人存点或起点。Y 跨校旅行。
      1 / 2 / 3 切换镜头，P 拍照，${keyLabel('hideHud')} 隐藏界面，Esc 暂停。</p>`)
  }
  function credits() {
    show('制作与来源', `<h3>求是之城　v${version}</h3>
      <p>TanPass 提供海宁校园程序化模型与道路。荷花参考<a href="https://zulg.zju.edu.cn/info/1021/90667.htm" target="_blank" rel="noopener noreferrer">校方荷花池报道</a>。花丛位置、灯影活动、院落通道、照明和距离为游戏设计，不用于现实导航。</p>
      <p>道路表面来自 ambientCG，采用 CC0 1.0。<a href="https://www.intl.zju.edu.cn/zh-hans/about/campus-map" target="_blank" rel="noopener noreferrer">校方校园图</a></p>
      <button id="licence">保存许可全文</button>`)
    $('#licence').onclick = () => {
      const link = document.createElement('a')
      link.download = '求是之城-许可.txt'
      link.href = URL.createObjectURL(new Blob([notice], { type: 'text/plain;charset=utf-8' }))
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 2000)
    }
  }
  return { journal, setup, guide, credits, open, close, play }
}
