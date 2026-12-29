import { drawingContext } from '../../../platform/drawing.ts'
import { partners, welcomeDesk, timetable, available, lightTable, trace, turn, assist, ports } from './gameRules.js'

// Small bespoke SVG icons double as rubber stamps on the passport.
export function seal(i) {
  const artwork = [
    '<path d="M4 9h32v22H4zM4 9l16 13L36 9M4 31l11-12m21 12L25 19"/>',
    '<circle cx="20" cy="20" r="16"/><path d="M20 8v12l9 4M7 20H4m32 0h-3M20 36v-3"/>',
    '<path d="m20 3 4 13 13 4-13 4-4 13-4-13-13-4 13-4Z"/><path d="M32 4v8m-4-4h8M8 28v8m-4-4h8"/>',
  ]
  return `<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${artwork[i]}</svg>`
}

export const cover = `<svg viewBox="0 0 240 140" class="globeArt" fill="none" aria-hidden="true">
 <circle cx="126" cy="71" r="58" fill="#188887"/>
 <g stroke="#bce6d7" stroke-width="1.2" transform="rotate(12 126 71)">
   <circle cx="126" cy="71" r="58"/><ellipse cx="126" cy="71" rx="32" ry="58"/>
   <path d="M126 13v116M68 71h116M76 42q50 19 100 0M76 100q50-19 100 0"/>
 </g>
 <path stroke="#ffc469" stroke-width="3" d="M65 71c-80 50 23 71 119 8 76-49 15-54 0-52"/>
 <path stroke="#fff1d8" stroke-width="2" stroke-dasharray="5 3" d="M78 25C113 5 130 89 180 47"/>
 <path fill="#ffd185" d="m191 24-37 10 13 6 5 12Z"/>
 <g fill="#ff8a66" stroke="#fff1d8" stroke-width="2.5">
   <circle cx="80" cy="67" r="6"/><circle cx="161" cy="99" r="6"/><circle cx="135" cy="55" r="6"/>
 </g></svg>`

function portrait(index, t) {
  const { name, greeting, city, cityEn } = partners[index]
  return `<div class="sender sender${index}">
    <div aria-hidden="true">${name[0]}</div>
    <b>${name}<small>${t(city + '   /   ' + cityEn,cityEn + '   /   ' + city)}</small></b>
    <strong>${greeting}</strong></div>`
}

function desk(host, round, t, finish) {
  const { letters, cards } = welcomeDesk(round)
  let count = 0, mistakes = 0
  const used = new Set()
  function render() {
    const { text, cn, name, id } = letters[count]
    host.innerHTML = `<div class="messageCard">
        <small>${t('留言','Message')}   /   ${count + 1} OF 3</small>${portrait(count,t)}
        <p lang="en">${text}</p><p lang="zh">${cn}</p>
      </div>
      <div class="addressCards">${cards.map(c => `
        <button data-site="${c.id}" ${used.has(c.id) ? 'disabled' : ''}>
          <b>${used.has(c.id) ? '✓ ' : ''}${t(c.title,c.en)}</b><small lang="${t('en','zh')}">${t(c.en,c.title)}</small>
        </button>`).join('')}
      </div>
      <p class="feedback" role="status">${t('为 ' + name + ' 选择目的地','Choose a destination for ' + name)}</p>`
    for (const btn of host.querySelectorAll('[data-site]')) btn.onclick = () => {
      if (+btn.dataset.site !== id) {
        mistakes++
        btn.disabled = true
        host.querySelector('.feedback').textContent = t('这里没有伙伴需要的活动，换一站试试。','Try a different place for this activity.')
        return
      }
      used.add(id)
      if (++count === letters.length) return finish(Math.max(40,100 - mistakes * 10))
      render()
      host.querySelector('button:enabled').focus({ preventScroll: true })
    }
  }
  render()
}

const clock = (h) => String(h).padStart(2, '0') + ':00'
function calls(host, round, t, finish) {
  const cities = timetable(round)
  let mistakes = 0
  host.innerHTML = `<div class="clockDesk">
    <div><b>${t('义乌','Yiwu')} · UTC+8</b><output></output></div>
    <input type="range" min="12" max="21" step="1" value="12" aria-label="${t('义乌连线开始时间','Start time in Yiwu')}">
    <div class="ticks"><span>12:00</span><span>15:00</span><span>18:00</span><span>21:00</span></div>
    <div class="cities"></div>
    <div class="submitLine"><p class="feedback" role="status"></p><button class="primary" data-call>${t('发出邀请','Send invite')}</button></div>
  </div>`
  const range = host.querySelector('input')
  const status = host.querySelector('.feedback')
  function draw() {
    const h = +range.value
    host.querySelector('output').textContent = clock(h) + ' – ' + clock(h + 1)
    const ready = cities.filter(c => available(h,c))
    host.querySelector('.cities').innerHTML = cities.map(c => `
      <div class="cityClock ${available(h,c) ? 'ready' : ''}">
        <b>${t(c.city,c.cityEn)} <small>UTC+${8+c.offset}</small></b>
        <small lang="${t('en','zh')}">${t(c.cityEn,c.city)}</small>
        <strong>${clock(h + c.offset)}</strong>
        <span>${t('空闲','Free')} ${clock(c.from)} – ${clock(c.to)}</span>
        <em>${available(h,c) ? t('✓ 可以参加','✓ Available') : t('时间冲突','Busy')}</em>
      </div>`).join('')
    status.textContent = t('连线 1 小时 · ' + ready.length + ' / 3 城可参加', '1 hour · ' + ready.length + ' of 3 cities free')
  }
  range.oninput = draw
  host.querySelector('[data-call]').onclick = () => {
    if (cities.every(c => available(+range.value,c))) finish(Math.max(40,100 - mistakes * 8))
    else {
      mistakes++
      status.textContent = t('还有伙伴没空，试着拖动义乌的时间轴。','Some partners are busy. Move the slider and try again.')
    }
  }
  draw()
}

function lights(host, round, t, finish) {
  const table = lightTable(round)
  let moves = 0, hints = 0, complete = false
  host.innerHTML = `<div class="lightDesk">
    <div class="installation">
      <span class="inPort" aria-label="${t('从左侧出发','Start on the left')}">▶</span>
      <div class="lightGrid"></div>
      <span class="outPort" aria-label="${t('终点','Finish')}">★</span>
    </div>
    <div class="lightTools">
      <b>${t('跨城光带','Light trails')}</b>
      <p>${t('先找左侧三角，再沿亮线旋转下一个方格。','Follow the light and rotate the next tile.')}</p>
      <output aria-live="polite"></output>
      <button data-assist>${t('协作 · 对齐一格','Ask for help')}</button>
      <button data-launch class="primary" disabled>${t('点亮展台','Light the exhibit')}</button>
    </div>
  </div>`
  const launch = host.querySelector('[data-launch]')
  const hint = host.querySelector('[data-assist]')
  const grid = host.querySelector('.lightGrid')
  const buttons = table.tiles.map((_, i) => {
    const button = document.createElement('button')
    button.dataset.tile = i
    button.onclick = () => {
      if (complete) return
      moves++
      table.tiles[i] = turn(table.tiles[i])
      draw()
    }
    button.onkeydown = (e) => {
      const dir = {ArrowLeft:-1, ArrowRight:1, ArrowUp:-4, ArrowDown:4}[e.key]
      if (dir === undefined) return
      e.preventDefault()
      buttons[(i + dir + 16) % 16].focus()
    }
    grid.append(button)
    return button
  })
  function draw() {
    const { lit, won } = trace(table.tiles)
    complete = won
    buttons.forEach((btn, i) => {
      const connected = ports.filter(port => table.tiles[i] & port)
      const names = t({1:'上',2:'右',4:'下',8:'左'},{1:'up',2:'right',4:'down',8:'left'})
      btn.classList.toggle('lit', lit.has(i))
      btn.setAttribute('aria-label', t('第' + (i + 1) + '格，','Tile ' + (i + 1) + ', ') +
        connected.map(p=>names[p]).join(t('连',' to ')) + (lit.has(i) ? t('，已亮',', lit') : ''))
      btn.innerHTML = connected.map(p => `<i class="port${p}"></i>`).join('') + '<b></b>'
    })
    host.querySelector('.outPort').classList.toggle('lit',won)
    host.querySelector('output').textContent = won ? t('已接通展台！','Connected!') :
      t('旋转 ' + moves + ' 次 · 协作 ' + hints + ' 次', 'Turns ' + moves + ' · Hints ' + hints)
    hint.disabled = won
    launch.disabled = !won
    if (won) launch.focus({ preventScroll: true })
  }
  hint.onclick = () => {
    if (complete) return
    assist(table)
    hints++
    draw()
  }
  launch.onclick = () => {
    if (complete) finish(Math.max(30, 100 - hints * 6 - Math.max(0, moves - 17)))
  }
  draw()
}

export function play(page, level, round, t, finish) {
  const p = partners[level]
  page.innerHTML = `<div class="partnerNote">
     <div class="miniSeal">${seal(level)}</div>
     <div><b>${p.greeting} ${p.name} · ${t(p.city,p.cityEn)}</b>
       <small lang="en">${p.quote}</small>
       <p>${t(p.introduction,p.introEn)}</p></div>
   </div><div class="activity"></div>
   <div class="journalActions"><button data-act="journal">${t('返回护照','Back to passport')}</button></div>`
  const host = page.querySelector('.activity')
  ;[desk, calls, lights][level](host, round, t, finish)
}

// Vector artwork is drawn locally at postcard resolution. No external
// avatar, photograph, player name or browser data is sent anywhere.
export function saveCard(passport) {
  const g = drawingContext(1400, 860)
  const gradient = g.createLinearGradient(0,0,1400,860)
  gradient.addColorStop(0,'#0d2b44')
  gradient.addColorStop(1,'#087574')
  g.fillStyle = gradient
  g.fillRect(0,0,1400,860)
  g.lineWidth = 3
  g.strokeStyle = '#d3ba86'
  g.strokeRect(30,30,1340,800)
  const text = (s, x, y, size, color = '#f6f2df') => {
    g.fillStyle = color
    g.font = 'bold ' + size + 'px "Microsoft YaHei", sans-serif'
    g.fillText(s,x,y)
  }
  text('ZJU     /     YIWU     ·     GLOBAL WELCOME WEEK', 84,116,30,'#f6c57e')
  const english = passport.state.language === 'en'
  text(english ? 'International School of Medicine' : '一带一路国际医学院', 84,237,english ? 43 : 78)
  text(english ? 'GLOBAL PASSPORT    /    国际交流护照' : '国际交流护照    /    GLOBAL PASSPORT', 86,309,36,'#96ddd6')
  g.fillStyle = '#0e7779'
  g.strokeStyle = '#a8dcda'
  for (let i = 0; i < 3; i++) {
    g.beginPath()
    g.ellipse(1101,238,134 - i*47,134,0,0,Math.PI*2)
    if (!i) g.fill()
    g.stroke()
  }
  for (let i = -1; i < 2; i++) {
    g.beginPath()
    g.moveTo(984,238 + i*64)
    g.quadraticCurveTo(1101,238+i*34,1218,238+i*64)
    g.stroke()
  }
  g.strokeStyle = '#ffb060'
  g.lineWidth = 6
  g.beginPath()
  g.ellipse(1101,238,207,48,-0.34,0,Math.PI*2)
  g.stroke()
  g.textAlign = 'center'
  partners.forEach(({greeting,cityEn,name,task,en}, i) => {
    const x = 292 + i * 409
    const color = ['#9ee4ce','#ffc18c','#c2deff'][i]
    g.strokeStyle = color
    for (const radius of [141,151]) {
      g.beginPath()
      g.arc(x,568,radius,0,Math.PI*2)
      g.stroke()
    }
    text(cityEn.toUpperCase(),x,508,27,color)
    text(greeting,x,574,42)
    text(name + ' · ' + (english ? en : task),x,624,english ? 16 : 24,color)
    text(passport.state.best[i] + ' / 100',x,665,23,color)
  })
  text('NAIROBI     •     TASHKENT     •     BANGKOK     •     YIWU', 700,787,23,'#d6e7d6')
  const a = document.createElement('a')
  a.download = english ? 'Yiwu Global Passport.png' : '义乌国际交流护照.png'
  a.href = g.canvas.toDataURL('image/png')
  a.click()
}
