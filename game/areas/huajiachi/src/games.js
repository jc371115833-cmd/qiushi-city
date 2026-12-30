import { gameKey } from '../../../platform/gameKeys.ts'
import { flight, pondGame } from './gameRules.js'

const leaf = (x, y, angle, size, color) => `
  <g transform="translate(${x} ${y}) rotate(${angle}) scale(${size})">
    <path d="M0 0L40 0A40 40 0 1 1 32 -24Z" fill="${color}"/>
    <path d="M-35 1L-5 0M-19 -29L-4 -3M-14 32L-4 4M24 26L6 5M34 3L8 0" stroke="#e9ffe4" stroke-opacity=".23" stroke-width="2"/>
  </g>`

function lotus(x, y, size) {
  return `<g transform="translate(${x} ${y}) scale(${size})">
    <ellipse rx="28" ry="10" fill="#165969" opacity=".4" cy="8"/>
    ${[-70, 70, -36, 36, 0].map((a) => `<path transform="rotate(${a})" d="M0 0Q-19 -10 0 -34Q19 -10 0 0" fill="${a ? '#fe9b9e' : '#ffb7b0'}" stroke="#ffe2d8" stroke-width="1.5"/>`).join('')}
    <ellipse rx="10" ry="5" fill="#ffdb73"/>
  </g>`
}

const pond = `
  <defs>
    <linearGradient id="waterLight" x1="0" y1="0" x2="1" y2="1">
      <stop stop-color="#246461"/><stop offset=".58" stop-color="#3f9692"/><stop offset="1" stop-color="#0b485c"/>
    </linearGradient>
    <pattern id="ripples" width="103" height="64" patternUnits="userSpaceOnUse">
      <path d="M8 17h22m6 4h8m16 24h39m-49 5h23" fill="none" stroke="#b4edcd" opacity=".26" stroke-width="3" stroke-linecap="round"/>
    </pattern>
  </defs>
  <rect width="560" height="250" fill="url(#waterLight)"/>
  <rect width="560" height="250" fill="url(#ripples)"/>
  ${leaf(23, 10, -30, 2, '#246457')}${leaf(94, 24, 40, 1.1, '#79b675')}${leaf(46, 81, 120, 0.7, '#9bc98a')}
  ${leaf(553, 222, -150, 1.9, '#29796a')}${leaf(470, 230, -90, 1.3, '#70a961')}${leaf(393, 212, 5, 0.7, '#aed584')}
  <g fill="none" stroke="#d6fcda" opacity=".4">
    <ellipse cx="490" cy="166" rx="48" ry="9"/><ellipse cx="490" cy="166" rx="34" ry="6"/>
    <ellipse cx="167" cy="73" rx="38" ry="8"/><ellipse cx="167" cy="73" rx="23" ry="4"/>
  </g>`

const dragonfly = `
  <g fill="#e5fffb" stroke="#165064" stroke-width="1.25">
    <path d="M0 0C-38 -22 -31 -37 0 -6C31 -37 38 -22 0 0" />
    <path d="M0 0C-41 3 -26 22 0 5C26 22 41 3 0 0" />
    <rect x="-2" y="-10" width="4" height="37" rx="2" fill="#ff914b"/>
    <ellipse rx="4.5" ry="8" fill="#ffb639"/>
    <circle r="3.6" cx="-3" cy="-10" fill="#16445d"/><circle r="3.6" cx="3" cy="-10" fill="#16445d"/>
  </g>`

export const journal = {
  art: pond +
    lotus(340, 180, 1.7) +
    lotus(429, 125, 1.3) +
    `<g transform="translate(364 98) rotate(-35) scale(1.5)">${dragonfly}</g>`,
  fontSize: 14, spacing: 0, theme: 'lakeside', icon: 'wave', color: '#70e1bf',
}

export function playPond(area, level, story, finish) {
  const game = pondGame(level)
  area.innerHTML = `
    <p>${story.rules}</p>
    <button class="lilyPond" aria-label="拍下蜻蜓">
      <svg viewBox="0 0 560 250" aria-hidden="true">
        ${pond}
        <polyline points="${Array.from({ length: 61 }, (_, i) => {
          const { x, y } = flight(i / 60)
          return x + ',' + y
        }).join(
          ' ',
        )}" fill="none" stroke="#e1fee6" stroke-opacity=".6" stroke-width="2" stroke-dasharray="3 7"/>
        ${game.targets
          .map((t) => {
            const { x, y } = flight(t)
            return `<g class="bloom">${leaf(x, y + 14, -42, 0.95, '#639f5e')}${lotus(x, y + 9, 1.1)}</g>`
          })
          .join('')}
        <circle class="aim" r="${game.radius}" stroke="#ffdf69" fill="#ffdf692e" stroke-width="5"/>
        <g class="dragonfly">${dragonfly}</g>
      </svg>
    </button>
    <div class="gameTools">
      <span role="status">跟着金圈拍 ${game.targets.length} 次</span>
      <button class="clue" aria-pressed="false">慢速</button>
    </div>
    <button class="snap">按下快门 <kbd>空格</kbd></button>`
  const aim = area.querySelector('.aim')
  const bug = area.querySelector('.dragonfly')
  const slow = area.querySelector('.clue')
  const tip = area.querySelector('[role=status]')
  const blooms = area.querySelectorAll('.bloom')
  slow.onclick = () => slow.setAttribute('aria-pressed', slow.getAttribute('aria-pressed') !== 'true')
  let frame, last
  function place() {
    aim.setAttribute('cx', game.target.x)
    aim.setAttribute('cy', game.target.y)
  }
  place()
  function animate(now) {
    if (last)
      game.advance(
        Math.min(0.075, (now - last) / 1000) * (slow.getAttribute('aria-pressed') === 'true' ? 0.45 : 1),
      )
    last = now
    const { x, y } = game.position
    bug.setAttribute('transform', `translate(${x} ${y}) rotate(${Math.sin(now * 0.006) * 16})`)
    aim.setAttribute('fill', game.error <= 1 ? '#ffdf698a' : '#ffdf692e')
    frame = requestAnimationFrame(animate)
  }
  animate(performance.now())
  function snap() {
    const result = game.snap()
    if (!result) return
    if (result.points) return finish(result.points)
    tip.textContent = result.hint + ' ' + game.hits + '/' + game.targets.length
    if (game.hits) blooms[game.hits - 1].style.opacity = 0.45
    place()
  }
  area.querySelector('.snap').onclick = area.querySelector('.lilyPond').onclick = snap
  area.onkeydown = (e) => {
    if (gameKey(e) !== 'Space') return
    e.preventDefault()
    if (!e.repeat) snap()
  }
  return () => cancelAnimationFrame(frame)
}
