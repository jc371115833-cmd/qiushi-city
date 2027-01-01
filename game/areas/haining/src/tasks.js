import { keyLabel } from '../../../engine/controls.ts'
import { lamps } from './light.js'
import { byId } from './places.js'

const colours = ['#ffce75', '#ff9a87', '#71ebd7']

// Selecting a card never moves the visitor, touches a mirror or changes the route.
export function lampBoard(book, here, selected, guiding) {
  const items = lamps.map((lamp, i) => ({
    id: lamp.place, title: lamp.name, subtitle: byId(lamp.place).short,
    icon: ['stars', 'sun', 'gate'][i], color: colours[i], complete: !!book.best[i],
  }))
  const i = lamps.findIndex((lamp) => lamp.place === selected)
  const index = i >= 0 ? i : here >= 0 ? here : Math.max(0, book.best.findIndex((score) => !score))
  const lamp = lamps[index], item = items[index], local = here === index
  const completed = book.best.filter(Boolean).length
  const all = completed === lamps.length
  const actions = [
    { action: 'light', label: local ? '翻镜' : '快旅', icon: local ? 'stars' : 'bolt' },
    { action: 'preview', label: '看地图', icon: 'map' },
  ]
  if (all) actions.push({ action: 'lake', label: '湖桥映灯', icon: 'moon', id: 'watchLake' })
  else if (guiding) actions.push({ action: 'stop', label: '取消导航', id: 'stopRoute' })
  const extra = '<div class="hn-journal"><button data-act="journal">旅行履历</button>' +
    '<button data-act="birds">河湾观鸟 ' + (book.egrets?.length ?? 0) + '/3</button>' +
    (all ? '<button id="card" data-act="print">保存纪念卡</button>' : '') +
    (all && guiding ? '<button id="stopRoute" data-act="stop">取消导航</button>' : '') + '</div>'
  return {
    label: '已点亮', completed, total: items.length, items,
    detail: {
      item, category: '灯影社 · ' + item.subtitle,
      byline: item.complete ? '最高 ' + book.best[index] + ' 分 · 可重玩' : '点亮后，启尔桥将亮起五孔',
      instructions: lamp.clue, quote: lamp.fact,
      steps: [
        { label: '到' + item.subtitle, note: '下车后按 ' + keyLabel('interact') + ' 翻镜', complete: local || item.complete },
        { label: '接通光路', note: '点镜片改变方向', complete: item.complete },
        { label: '湖桥映灯', note: '集齐三盏后去 11 站放灯', complete: all },
      ],
      current: item.complete ? undefined : local ? 1 : 0, actions, extra,
    },
  }
}
