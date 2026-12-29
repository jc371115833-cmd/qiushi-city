import { setupRoamingMap } from '../../../ui/map/roaming.js'
import { $ } from '../../../ui/roaming/widgets.js'
import { entryAliases, programs, programsEn, roomName } from './rooms.js'
import { compactStation, language, objectName, stationName, tr } from './language.js'

const labels = {
  一带一路国际医学院: 'Yiwu · ISM',
  校园导览: 'Campus map', 地点: 'Places', 楼宇: 'Buildings', 找车: 'Vehicles',
  任务: 'Tasks', 本校任务: 'Local tasks', 足迹: 'Journal', 探索足迹: 'Journal',
  旅行: 'Travel', 跨校区旅行: 'Travel to another campus', 关闭地图: 'Close map', 返回: 'Back',
  关闭地点搜索: 'Close search', 查找地点: 'Find a place', 输入地点或别名: 'Place or alias', 收起: 'Close',
  '地名、别名或关键词': 'Place, alias or keyword', 直线距离: 'Distance',
  '校园导览 · 点选快旅': 'Tap to travel', 查找楼宇或房间: 'Find a building or room',
  搜索楼宇或房间: 'Building or room', '点楼名进楼 · 或前往门口': 'Enter or visit the door',
  '选车后就近上车 · 行驶车辆临停 10 秒': 'Select a ride · Traffic stops for 10 s',
  '校园地图，可拖动、缩放或点击标记': 'Campus map. Drag, zoom or tap a marker.',
  全部: 'All', 我: 'You', 目标: 'Goal', 载具: 'Rides', 放大: 'Zoom in', 缩小: 'Zoom out',
  我的位置: 'My location', 全图: 'Overview', 查看全程: 'Show route', 推荐地点: 'Suggested',
  匹配地点: 'Matches', 没有匹配的结果: 'No results', 没有匹配的地点: 'No matching places',
  换个地名或关键词试试: 'Try another name or keyword.', 出口: 'Exit', 门口: 'Door',
  驾驶中: 'In use', 已倒地: 'Fallen', 主车: 'Main', 超跑: 'Supercar',
  可接管: 'Take over', 单车: 'Bike', 停放: 'Parked',
  自定义标记: 'Custom pin', 已标记: 'Marked', 标记: 'Mark', 取消标记: 'Clear pin',
  快旅: 'Travel', 进楼: 'Enter', 手记目标: 'Passport stop',
  '拖动浏览 · 缩放查看细节 · 点地图选目的地': 'Drag to move · Zoom or tap to choose',
}
const translate = label => tr(label, labels[label] ?? label)

// Translate only the fixed atlas captions and attributes. Never change the
// canonical group IDs, button handlers, input values, or user-saved labels.
function bindLabels(atlas, update) {
  const source = $('#mapSource')
  const credit = atlas.querySelector('.map-note a')
  const note = atlas.querySelector('.map-note span')
  const fields = []
  const walker = document.createTreeWalker(atlas, NodeFilter.SHOW_TEXT)
  for (let node; (node = walker.nextNode());) {
    const name = node.nodeValue.trim()
    if (Object.hasOwn(labels, name)) fields.push(() => { node.nodeValue = translate(name) })
  }
  for (const attr of ['title', 'placeholder', 'aria-label']) {
    for (const el of atlas.querySelectorAll('[' + attr + ']')) {
      const name = el.getAttribute(attr)
      if (Object.hasOwn(labels, name)) fields.push(() => el.setAttribute(attr, translate(name)))
    }
  }
  language.watch(() => {
    for (const apply of fields) apply()
    note.textContent = tr('楼名与层数参考校方资料，室内、旗帜和地球装置为游戏设计。 ',
      'School references for buildings. Fictional interiors and exhibits. ')
    credit.href = source.href
    credit.textContent = source.textContent
    update()
  })
}

export function setupMap(data, jump, entries, visit, vehicles, locateVehicle, campus) {
  const guide = $('#guide')
  $('#help').onclick = () => guide.showModal()
  guide.querySelector('.close').onclick = () => guide.close()
  guide.onclick = e => { if (e.target === guide && !guide.matches(':hover')) guide.close() }

  const compact = matchMedia('(max-width: 840px), (pointer: coarse), (max-height: 520px) and (max-width: 1030px)')
  const buildings = new Map(data.buildings.map(b => [b.name, b]))
  return setupRoamingMap({ data, jump, entries, visit, vehicles, locateVehicle }, {
    name: campus.name, stops: campus.stops, frame: campus.frame, roomName,
    get programs() { return language.english ? programsEn : programs },
    translate, bindLabels, compact: () => compact.matches,
    landmarkLabels: stop => ({
      name: stationName(stop), short: compactStation(stop), hint: tr(stop[7], stop[0]),
    }),
    buildingName: name => buildings.has(name) ? objectName(buildings.get(name)) : name,
    entryTerms: entryAliases, vehicleName: objectName,
  })
}
