import { gameKey } from '../../../platform/gameKeys.ts'
import { drawingContext } from '../../../platform/drawing.ts'
import { partners, startChallenge, available, adjacentTile, ports } from './gameRules.js'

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

function desk(host, game, t) {
  const { letters, cards, sent, rejected } = game
  host.innerHTML = `<div class="messageCard"></div>
    <div class="addressCards">${cards.map(c => `<button data-site="${c.id}"></button>`).join('')}</div>
    <p class="feedback" role="status" aria-atomic="true"></p>`
  const buttons = [...host.querySelectorAll('[data-site]')]
  for (const button of buttons) {
    button.onclick = () => {
      game.choose(+button.dataset.site)
      if (sent.size === letters.length) return
      draw()
      buttons.find(b => !b.disabled).focus({ preventScroll: true })
    }
  }
  function draw() {
    const { text, cn, name } = letters[sent.size]
    host.querySelector('.messageCard').innerHTML = `
      <small>${t('留言','Message')}   /   ${sent.size + 1} OF 3</small>${portrait(sent.size,t)}
      <p lang="en">${text}</p><p lang="zh">${cn}</p>`
    buttons.forEach((button, i) => {
      const {id, title, en} = cards[i]
      button.disabled = sent.has(id) || rejected.has(id)
      button.innerHTML = `<b>${sent.has(id) ? '✓ ' : rejected.has(id) ? '× ' : ''}${t(title,en)}</b>
        <small lang="${t('en','zh')}">${t(en,title)}</small>`
    })
    host.querySelector('.feedback').textContent = rejected.size
      ? t('这里没有伙伴需要的活动，换一站试试。','Try a different place for this activity.')
      : t('为 ' + name + ' 选择目的地','Choose a destination for ' + name)
  }
  return draw
}

const clock = (h) => String(h).padStart(2, '0') + ':00'
function calls(host, game, t) {
  const { cities } = game
  host.innerHTML = `<div class="clockDesk">
    <div><b></b><output></output></div>
    <input type="range" min="12" max="21" step="1" value="12">
    <div class="ticks"><span>12:00</span><span>15:00</span><span>18:00</span><span>21:00</span></div>
    <div class="cities"></div>
    <div class="submitLine"><p class="feedback" role="status"></p><button class="primary" data-call></button></div>
  </div>`
  const range = host.querySelector('input')
  const invite = host.querySelector('[data-call]')
  function draw() {
    const h = game.hour
    const time = clock(h) + ' – ' + clock(h + 1)
    host.querySelector('b').textContent = t('义乌','Yiwu') + ' · UTC+8'
    host.querySelector('output').textContent = time
    range.setAttribute('aria-label', t('义乌连线开始时间','Start time in Yiwu'))
    range.setAttribute('aria-valuetext', time)
    invite.textContent = t('发出邀请','Send invite')
    const ready = cities.filter(c => available(h,c))
    host.querySelector('.cities').innerHTML = cities.map(c => `
      <div class="cityClock ${available(h,c) ? 'ready' : ''}">
        <b>${t(c.city,c.cityEn)} <small>UTC+${8+c.offset}</small></b>
        <small lang="${t('en','zh')}">${t(c.cityEn,c.city)}</small>
        <strong>${clock(h + c.offset)}</strong>
        <span>${t('空闲','Free')} <span class="window">${clock(c.from)} – ${clock(c.to)}</span></span>
        <em>${available(h,c) ? t('✓ 可以参加','✓ Available') : t('时间冲突','Busy')}</em>
      </div>`).join('')
    host.querySelector('.feedback').textContent = game.busy
      ? t('还有伙伴没空，试着拖动义乌的时间轴。','Some partners are busy. Move the slider and try again.')
      : t('连线 1 小时 · ' + ready.length + ' / 3 城可参加', '1 hour · ' + ready.length + ' of 3 cities free')
  }
  range.oninput = () => {
    game.schedule(range.valueAsNumber)
    draw()
  }
  invite.onclick = () => {
    game.invite()
    if (game.busy) draw()
  }
  return draw
}

function lights(host, game, t) {
  host.innerHTML = `<div class="lightDesk">
    <div class="installation">
      <span class="inPort" aria-hidden="true">▶</span>
      <div class="lightGrid" role="group"></div>
      <span class="outPort" aria-hidden="true">★</span>
    </div>
    <div class="lightTools">
      <b></b><p></p>
      <output aria-live="polite" aria-atomic="true"></output>
      <button data-assist></button>
      <button data-launch class="primary" disabled></button>
    </div>
  </div>`
  const launch = host.querySelector('[data-launch]')
  const hint = host.querySelector('[data-assist]')
  const grid = host.querySelector('.lightGrid')
  // Tab enters at the first tile on the path or the last one visited.
  let current = 4
  const buttons = game.tiles.map((_, i) => {
    const button = document.createElement('button')
    button.dataset.tile = i
    button.tabIndex = i === current ? 0 : -1
    button.onfocus = () => {
      buttons[current].tabIndex = -1
      current = i
      button.tabIndex = 0
    }
    button.onclick = () => {
      if (game.path.won) return
      game.rotate(i)
      draw()
      if (game.path.won) launch.focus()
    }
    button.onkeydown = (e) => {
      if (e.isComposing || e.ctrlKey || e.altKey || e.metaKey) return
      const next = adjacentTile(i, gameKey(e))
      if (next === undefined) return
      e.preventDefault()
      buttons[next].focus()
    }
    grid.append(button)
    return button
  })
  function draw() {
    const { lit, won } = game.path
    grid.setAttribute('aria-label', t('光带从第 5 格通往第 12 格。用方向键移动，按回车旋转。',
      'Connect tile 5 to tile 12. Use arrow keys to move and Enter to rotate.'))
    const names = t({1:'上',2:'右',4:'下',8:'左'},{1:'up',2:'right',4:'down',8:'left'})
    buttons.forEach((btn, i) => {
      const connected = ports.filter(port => game.tiles[i] & port)
      btn.classList.toggle('lit', lit.has(i))
      btn.setAttribute('aria-disabled', String(won))
      btn.setAttribute('aria-label', t('第' + (i + 1) + '格，','Tile ' + (i + 1) + ', ') +
        connected.map(p=>names[p]).join(t('连',' to ')) + (lit.has(i) ? t('，已亮',', lit') : ''))
      btn.innerHTML = connected.map(p => `<i class="port${p}"></i>`).join('') + '<b></b>'
    })
    host.querySelector('.outPort').classList.toggle('lit',won)
    host.querySelector('.lightTools b').textContent = t('跨城光带','Light trails')
    host.querySelector('.lightTools p').textContent = t('先找左侧三角，再沿亮线旋转下一个方格。','Follow the light and rotate the next tile.')
    host.querySelector('output').textContent = (won ? t('已接通展台！','Connected! ') : '') +
      t('旋转 ' + game.moves + ' 次 · 协作 ' + game.hints + ' 次', 'Turns ' + game.moves + ' · Hints ' + game.hints)
    hint.textContent = t('协作 · 对齐一格','Ask for help')
    launch.textContent = t('点亮展台','Light the exhibit')
    hint.disabled = won
    launch.disabled = !won
  }
  hint.onclick = () => {
    game.help()
    draw()
    if (game.path.won) launch.focus()
  }
  launch.onclick = game.launch
  return draw
}

export function play(page, level, round, t, finish) {
  const p = partners[level]
  page.innerHTML = `<div class="partnerNote">
     <div class="miniSeal">${seal(level)}</div>
     <div><b></b><small lang="en">${p.quote}</small><p></p></div>
   </div><div class="activity"></div>
   <div class="journalActions"><button data-act="journal"></button></div>`
  const game = startChallenge(level, round, finish)
  const draw = [desk, calls, lights][level](page.querySelector('.activity'), game, t)
  function translate() {
    page.querySelector('.partnerNote b').textContent = p.greeting + ' ' + p.name + ' · ' + t(p.city,p.cityEn)
    page.querySelector('.partnerNote p').textContent = t(p.introduction,p.introEn)
    page.querySelector('[data-act="journal"]').textContent = t('返回护照','Back to passport')
    draw()
  }
  translate()
  return translate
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
