import { rallyPlane } from '../../engine/scene/glider.js'
import { PaperRally } from '../../gameplay/paperRally.ts'
import { icon } from '../icons'

function instruction(rally, tr) {
  switch (rally.stage) {
    case 'invite': return tr('纸飞机接力', 'Paper rally')
    case 'out': return tr('等同学回传', 'Passing…')
    case 'turn': return tr('亮黄时接住', 'Catch on yellow')
    case 'back': return rally.ready ? tr('接住！', 'Catch!') : tr('亮黄时接住', 'Catch on yellow')
    case 'caught': return tr('漂亮！', 'Nice!')
    case 'result':
      switch (rally.result) {
        case 'early': return tr('早了一点', 'Too soon')
        case 'late': return tr('慢了一点', 'Just missed')
        case 'reward': return tr('默契满分 · 加速包 +1', 'Perfect · +1 boost')
        case 'full': return tr('默契满分！', 'Perfect rally!')
      }
  }
}

// The extra control only appears after a real reply. It is also a touch
// target, so the student and the timing cue can stay in view together.
export function createPaperRally({ scene, invite, allowed, reward, signal }) {
  const game = new PaperRally(reward)
  const button = document.createElement('button')
  button.id = 'paperRally'
  button.hidden = true
  button.setAttribute('aria-keyshortcuts', 'Q')
  button.innerHTML = icon('plane') + '<b></b><span></span><kbd>Q</kbd><i></i>'
  const title = button.querySelector('b'), score = button.querySelector('span')
  document.querySelector('#hud').append(button)
  let origin, draw, current, last, held = false

  function tap() {
    if (!origin || !allowed() || !game.tap(origin)) return false
    paint()
    return true
  }
  button.onclick = tap

  function update(dt, pos, enabled) {
    origin = pos
    game.update(dt, pos, enabled && allowed(), invite())
    if (game.stage !== 'idle' || current) paint()
  }

  function paint() {
    if (game.playing) draw ??= rallyPlane(scene)
    if (draw) draw(game, origin)
    if (game.stage === 'idle') {
      if (!button.hidden) {
        button.hidden = true
        last = current = undefined
      }
      return
    }
    const english = document.documentElement.lang === 'en'
    const state = game.ready ? 'ready' : game.stage
    const key = state + game.score + english
    if (current !== key) {
      current = key
      button.hidden = false
      button.dataset.phase = state
      button.dataset.success = String(game.score === 3)
      title.textContent = instruction(game, (zh, en) => english ? en : zh)
      score.textContent = game.stage === 'invite' ? '' : game.score + '/3'
      button.disabled = state === 'result'
      if (state !== last && (state === 'out' || state === 'ready' || state === 'caught')) signal?.(state)
      last = state
    }
    const fraction = game.stage === 'invite' ? 1 - game.progress : game.stage === 'back' ? game.progress :
      game.stage === 'caught' ? 1 : 0
    button.style.setProperty('--progress', String(fraction))
  }

  // Yuquan uses key-down and release for charged throws. Consume a whole
  // rally tap, including its release, so no extra projectile appears later.
  function intercept(input) {
    if (!held && (!(input.aim || input.release) || !tap())) return
    held = input.aim
    input.aim = input.release = false
  }

  return { update, tap, intercept }
}
