import { poemGrid } from './gameRules.js'

// A small ink landscape on the cover, with ginkgo leaves at the fore.
const ink = `
  <rect width="560" height="250" fill="#ece1bf"/>
  <circle cx="380" cy="85" r="50" fill="#ed8f62"/>
  <path d="M0 136L164 62L252 105L300 92L432 160L520 121L560 152V250H0" fill="#9eb3a1"/>
  <path d="M0 154Q120 118 204 127T432 177L560 144V250H0" fill="#688e86"/>
  <path d="M0 173Q147 153 280 172T560 189V250H0" fill="#2a5c5b"/>
  <g transform="translate(161 86)">
    <path d="M-90 52V101H90V52" fill="#c27750"/>
    <path d="M-97 52Q-54 44 -44 22H44Q54 44 97 52V56H-97Z" fill="#143c45"/>
    <path d="M-96 59H96M-83 94H83" stroke="#f6e2b1" stroke-width="4"/>
    ${Array.from({ length: 9 }, (_, i) => `<rect x="${i * 18 - 77}" y="65" width="10" height="19" fill="#285257"/>`).join('')}
  </g>
  <path d="M540 -12Q412 194 266 231" stroke="#25433f" fill="none" stroke-width="6"/>
  ${[
    [500, 49, 78],
    [476, 87, -44],
    [433, 133, 65],
    [370, 178, -30],
    [325, 203, 65],
  ]
    .map(
      ([x, y, r]) => `
    <g transform="translate(${x} ${y}) rotate(${r})">
      <path d="M0 0V-34" stroke="#ad7625" stroke-width="3"/>
      <path d="M0 -20Q4 -46 -40 -55Q-22 -79 -3 -75L0 -59L4 -75Q25 -79 39 -55Q0 -46 0 -20" fill="#efba38"/>
      <path d="M-23 -64L0 -30L21 -64M-8 -68L0 -32L9 -68" fill="none" stroke="#ffe5a6" stroke-width="1.5"/>
    </g>`,
    )
    .join('')}`

export const journal = {
  art: ink, fontSize: 20, spacing: 5,
  theme: 'poetry', icon: 'book', color: '#ffcc75',
}

export function playPoem(area, level, story, finish) {
  const line = story.notes[level]
  const { order, tiles } = poemGrid(line)
  const hidden = [2, 5, 1].slice(0, level + 1)
  area.innerHTML = `
    <p>${story.rules} 可用数字键 1–9。</p>
    <div class="verse">${[...line].map(() => '<span></span>').join('')}</div>
    <div class="typeblocks">
      ${tiles.map((letter, i) => `<button data-tile="${i}" aria-label="${i + 1} ${letter}"><sup>${i + 1}</sup>${letter}</button>`).join('')}
    </div>
    <div class="gameTools">
      <span role="status">试着读出空格里的字</span>
      <button class="clue">看全句 −15</button>
    </div>`
  const cells = area.querySelectorAll('.verse span')
  const buttons = area.querySelectorAll('[data-tile]')
  const tip = area.querySelector('[role=status]')
  const clue = area.querySelector('.clue')
  let mistakes = 0,
    next = 0
  function render() {
    cells.forEach((cell, i) => {
      cell.textContent = hidden.includes(i) && i >= next && !clue.disabled ? '□' : line[i]
      cell.className = i < next ? 'lit' : i === next ? 'current' : ''
    })
  }
  render()
  clue.onclick = () => {
    area.focus({ preventScroll: true })
    clue.disabled = true
    clue.textContent = '已提示'
    render()
  }
  function choose(i) {
    if (buttons[i].disabled) return
    if (i !== order[next]) {
      mistakes++
      tip.textContent = '再找找相邻的字 −7'
      buttons[i].animate([{ backgroundColor: '#ff927e' }, { backgroundColor: '#fffdf5' }], 400)
      return
    }
    area.focus({ preventScroll: true })
    buttons[i].disabled = true
    buttons[i].querySelector('sup').textContent = ++next
    render()
    tip.textContent = `已连成 ${next} / ${line.length} 字`
    if (next === line.length) finish(Math.max(1, 100 - mistakes * 7 - (clue.disabled ? 15 : 0)))
  }
  buttons.forEach((b, i) => (b.onclick = () => choose(i)))
  area.onkeydown = (e) => {
    if (!e.repeat && /^[1-9]$/.test(e.key)) choose(+e.key - 1)
  }
}
