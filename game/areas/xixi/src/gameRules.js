import { openNotebook } from '../../../gameplay/notebook.js'

// Stop indices point at the same safe positions as the map and start picker.
export const stories = {
  xixi: {
    name: '西溪手记',
    title: '拾遗 · 三张诗笺',
    intro: '有人把一首写给西溪的短诗夹进了还书箱。风一吹，三张诗笺散落在校园里。循着字迹找回它们吧。',
    game: '连字成诗',
    rules: '按顺序点亮相邻的字，补全诗句。只能横走或竖走。',
    route: [1, 2, 9],
    pieces: ['晨光', '檐雨', '秋信'],
    notes: ['晨光斜照小书窗', '细雨敲檐墨未干', '一页秋风寄远山'],
    finish: '诗笺已归还。翻到最后一页，那里还留着一枚银杏叶。',
  },
}

export function createPassport(campus, read, write) {
  return openNotebook(campus.stops, stories[campus.id], read, write)
}

// Carve a self-avoiding path through the nine type blocks. The spare glyphs
// never duplicate a solution character, so a correct prefix cannot dead-end.
export function poemGrid(line, random = Math.random) {
  const order = []
  function extend() {
    if (order.length === line.length) return true
    const last = order.at(-1)
    const choices = Array.from({ length: 9 }, (_, i) => i).filter(
      (i) =>
        !order.includes(i) &&
        (last === undefined ||
          Math.abs((i % 3) - (last % 3)) + Math.abs(Math.floor(i / 3) - Math.floor(last / 3)) === 1),
    )
    while (choices.length) {
      order.push(choices.splice(Math.floor(random() * choices.length), 1)[0])
      if (extend()) return true
      order.pop()
    }
    return false
  }
  extend()
  const spare = [...'声叶江柳云月花春夜竹'].filter((g) => !line.includes(g))
  const tiles = Array.from({ length: 9 }, (_, i) => line[order.indexOf(i)] ?? spare.pop())
  return { order, tiles }
}
