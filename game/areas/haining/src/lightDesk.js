import { lamps, startLights } from './light.js'
import { byId } from './places.js'
import { $, notify } from './hud.js'

const palette = ['#ffd86d', '#6bf8df']

function print(book) {
  const page = document.createElement('canvas')
  page.width = 1600
  page.height = 960
  const c = page.getContext('2d')
  const sky = c.createLinearGradient(0, 0, 0, 700)
  sky.addColorStop(0, '#102b43')
  sky.addColorStop(0.68, '#51668a')
  sky.addColorStop(1, '#df8862')
  c.fillStyle = sky
  c.fillRect(0, 0, page.width, page.height)
  const disc = (x, y, r, color) => {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
  }
  for (let i = 0; i < 100; i++) disc(46 + (i * 1139) % 1510, 50 + (i * 337) % 350, i % 4 ? 1 : 2, '#fbead4a8')
  disc(1077, 251, 105, '#ffdfa2')
  for (let i = 0; i < 85; i++) disc(30 + i * 19, 500, 45 + (i * 67) % 43, i % 3 ? '#234756' : '#1e3e49')
  c.fillStyle = '#edc899'
  c.fillRect(1288, 226, 80, 234)
  c.fillRect(1282, 207, 92, 61)
  c.beginPath()
  c.moveTo(1286, 207)
  c.lineTo(1328, 88)
  c.lineTo(1370, 207)
  c.fill()
  disc(1328, 327, 27, '#223845')
  c.strokeStyle = '#ffd985'
  c.lineWidth = 4
  c.beginPath()
  c.moveTo(1311, 314)
  c.lineTo(1328, 327)
  c.lineTo(1345, 305)
  c.stroke()
  c.fillStyle = '#122f42'
  c.fillRect(0, 504, 1600, 456)
  for (let i = -7; i <= 7; i++) {
    const x = 800 + i * 100, h = 158 - 1.77 * i * i
    c.fillStyle = '#f1d9a4'
    c.fillRect(x - 50, 516 - h, 101, h)
    c.fillStyle = '#244557'
    const r = 46 - Math.abs(i) * 1.6
    c.beginPath()
    c.arc(x, 516 - h + 20 + r, r, Math.PI, 2 * Math.PI)
    c.lineTo(x + r, 516)
    c.lineTo(x - r, 516)
    c.fill()
    disc(x, 499 - h, 7, '#fff0a5')
    for (let j = 0; j < 14; j++) {
      c.fillStyle = j % 3 ? '#dfb08094' : '#f2bf6e72'
      c.fillRect(x + Math.sin(j + i) * 16 - 10, 531 + j * 9, 6 + (j * j + i * i) % 39, 3)
    }
  }
  c.fillStyle = '#fff3cc'
  c.font = 'bold 90px serif'
  c.fillText('书院灯影', 96, 196)
  c.font = '28px Georgia, serif'
  c.fillText('H A I N I N G     /     Q I U Z H E N   L A K E', 99, 260)
  c.font = 'bold 36px system-ui'
  for (const [i, phase] of lamps.entries()) {
    const x = 96 + i * 490
    c.fillStyle = '#ffe1a0'
    c.fillText(phase.name + '    ' + book.best[i], x, 748)
    c.font = '28px system-ui'
    c.fillStyle = '#a0d8d2'
    c.fillText('0' + (i + 1) + '   /   ' + byId(phase.place).name, x, 805)
    c.font = 'bold 36px system-ui'
  }
  c.strokeStyle = '#f3dba3'
  c.strokeRect(33, 33, 1534, 894)
  c.font = '24px system-ui'
  c.fillText('求是之城　·　浙江大学海宁国际校区　/　求真湖与启尔桥', 96, 881)
  const link = document.createElement('a')
  link.href = page.toDataURL('image/png')
  if (link.href === 'data:,') throw Error('Canvas unavailable')
  link.download = '海宁国际校区-书院灯影.png'
  link.click()
}

export function savePrint(book) {
  if (book.best.every(Boolean)) {
    try { print(book) } catch { notify('纪念卡未能生成，请稍后再试。') }
  }
}

function beamMap(game) {
  const { board, state } = game
  return state.paths.map(({ route, lit, arrived }, i) => {
    const { from, to, panes } = board.rays[i]
    const color = palette[i]
    const points = route.map(([x, y]) => (x + 1.5) + ',' + (y + 1.5)).join(' ')
    const light = ([x, y], on, r) => {
      const paint = `stroke="${color}" stroke-width=".05" fill="${on ? color : '#142938'}"`
      return i ? `<rect x="${x + 1.5 - r}" y="${y + 1.5 - r}" width="${r * 2}" height="${r * 2}" ${paint}/>`
        : `<circle cx="${x + 1.5}" cy="${y + 1.5}" r="${r}" ${paint}/>`
    }
    const [x, y, direction] = from
    return `<polyline points="${points}" fill="none" stroke="${color}" stroke-opacity=".29" stroke-width=".2"/>
      <polyline points="${points}" fill="none" stroke="${color}" stroke-width=".066"/>
      ${light(from, true, 0.33)}${light(to, arrived, 0.32)}
      <path d="M-.11-.17L.15 0L-.11.17Z" fill="#15283b" transform="translate(${x + 1.5} ${y + 1.5}) rotate(${direction * 90})"/>
      ${panes.map((p, n) => light(p, lit.has(n), 0.16)).join('')}`
  }).join('')
}

const response = ['桥心五孔泛起金光。', '表盘亮起，北端五孔染成珊瑚色。', '旗绳上亮起青灯，南端五孔也亮了。']

export function desk(index, open, solved, next, watch) {
  const game = startLights(index), { board, angles } = game
  const cols = board.columns + 2, rows = board.rows + 2
  open(board.name, `<div class="hn-desk">
    <div class="hn-stage"><div class="hn-board" style="--w:${cols};--h:${rows}">
      <svg viewBox="0 0 ${cols} ${rows}" aria-hidden="true"></svg>
    </div></div>
    <div class="hn-notes"><small>书院灯影　/　0${index + 1}</small>
      <h3>${byId(board.place).name}</h3><p>${board.clue}</p>
      <output aria-live="polite"></output><button id="hint">提示下一面镜子</button>
      <div class="hn-result" hidden><p></p><button class="primary" id="nextLamp"></button>
        <button id="afterLights" hidden>去看湖桥映灯</button></div>
    </div></div>`, 'game')
  const field = $('.hn-board'), result = $('.hn-result'), feedback = $('.hn-notes output')
  const buttons = board.mirrors.map(([x, y], slot) => {
    const button = document.createElement('button')
    button.dataset.mirror = slot
    button.style.gridArea = (y + 2) + ' / ' + (x + 2)
    button.onclick = () => { if (game.flip(slot)) paint() }
    button.onkeydown = (e) => {
      if (!e.key.startsWith('Arrow')) return
      e.preventDefault()
      const backward = e.key === 'ArrowLeft' || e.key === 'ArrowUp'
      buttons[(slot + (backward ? -1 : 1) + buttons.length) % buttons.length].focus()
    }
    field.append(button)
    return button
  })
  function paint() {
    field.querySelector('svg').innerHTML = beamMap(game)
    buttons.forEach((button, i) => {
      const [x, y] = board.mirrors[i]
      const direction = angles[i] ? '左下至右上' : '左上至右下'
      button.setAttribute('aria-label', '第 ' + (y + 1) + ' 行第 ' + (x + 1) + ' 列，镜面' + direction + '，按下翻转')
      button.setAttribute('aria-pressed', String(!!angles[i]))
      button.classList.remove('hint')
      button.disabled = game.state.done
    })
    const lit = game.state.paths.reduce((n, ray) => n + ray.lit.size, 0)
    const total = board.rays.reduce((n, ray) => n + ray.panes.length, 0)
    feedback.textContent = '灯芯 ' + lit + ' / ' + total + '　翻镜 ' + game.turns + ' 次'
    if (game.state.done) {
      const { remaining, message } = solved(game.points)
      $('#hint').hidden = true
      result.hidden = false
      $('.hn-result p').textContent = board.fact + response[index] + message
      feedback.textContent = '点亮成功　' + game.points + ' 分'
      const proceed = $('#nextLamp')
      proceed.textContent = remaining < 0 ? '保存纪念卡' : '去下一站'
      proceed.onclick = () => next(remaining)
      if (remaining < 0) {
        $('#afterLights').hidden = false
        $('#afterLights').onclick = watch
      }
      proceed.focus({ preventScroll: true })
      $('.hn-notes').scrollTop = $('.hn-notes').scrollHeight
    }
  }
  $('#hint').onclick = () => {
    const target = buttons[game.hint()]
    if (target) {
      target.classList.add('hint')
      target.focus({ preventScroll: true })
      feedback.textContent = '翻动标黄的镜子，或按回车。'
    }
  }
  paint()
}
