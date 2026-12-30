import { openNotebook } from '../../../gameplay/notebook.js'

// Stop indices point at the same safe positions as the map and start picker.
export const stories = {
  huajiachi: {
    name: '华家池手记',
    title: '寻荷 · 湖畔观察簿',
    intro: '自然社要办湖畔画展，画册里还缺三张蜻蜓速写。沿着花香出发，帮忙捕捉它们点水的瞬间。',
    game: '蜻蜓点水',
    rules: '等蜻蜓飞进金圈，按空格或轻点水面，拍下点水瞬间。',
    route: [1, 2, 5],
    pieces: ['嫩荷', '花影', '涟漪'],
    notes: [
      '一枚新叶卷着露珠，蜻蜓把它当成了停机坪。',
      '廊架下落了一串紫花，一双透明的翅膀从花间穿过。',
      '池中小岛倒映在水里，蜻蜓一点，荡出一圈圈波纹。',
    ],
    finish: '三张速写赶上了画展。自然社把湖边的故事做成了明信片，送给你留念。',
  },
}

export function createPassport(campus, read, write) {
  return openNotebook(campus.stops, stories[campus.id], read, write)
}

// One stroke of the flight traces the same curve as the row of blossoms.
export function flight(t) {
  return { x: 42 + t * 476, y: 126 + Math.sin(t * Math.PI * 2) * 42 }
}

export function pondGame(level, random = Math.random) {
  const targets = [[0.5], [0.8, 0.2], [0.2, 0.5, 0.8]][level].slice()
  if (random() > 0.5) targets.reverse()
  const radius = 43 - 5 * level
  let time = 0,
    hits = 0,
    misses = 0,
    quality = 0,
    delay = 0
  const game = {
    targets,
    radius,
    get hits() {
      return hits
    },
    get target() {
      return flight(targets[hits])
    },
    get position() {
      return flight(0.5 - 0.5 * Math.cos(time * (1.22 + level * 0.28)))
    },
    get error() {
      const { x, y } = game.position
      return Math.hypot(x - game.target.x, y - game.target.y) / radius
    },
    advance(dt) {
      time += dt
      delay = Math.max(0, delay - dt)
    },
    snap() {
      if (delay || hits === targets.length) return
      delay = 0.28
      const error = game.error
      if (error > 1) {
        misses++
        return { hint: '差一点！等它飞回来' }
      }
      quality += 100 - 40 * error
      hits++
      const hint = error < 0.25 ? '正中花心！' : '拍到了！'
      return {
        hint,
        points: hits < targets.length ? 0 : Math.max(1, Math.round(quality / hits) - 4 * misses),
      }
    },
  }
  return game
}
