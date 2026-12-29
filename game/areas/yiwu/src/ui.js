import { setupRoamingMap } from '../../../ui/map/roaming.js'
import { $ } from '../../../ui/roaming/widgets.js'
import { englishInstruction } from './navigator.js'
import { doorNumbers, entryAliases, matchesEntry, programs, programsEn, roomName } from './rooms.js'
import { compactStation, language, objectName, tr } from './language.js'
import { decorated, launches } from './kiteRules.js'
import { buildingRows, placeDetails } from './mapRows.js'

const labels = {
  一带一路国际医学院: 'Yiwu · ISM',
  校园导览: 'Campus map', 地点: 'Places', 楼宇: 'Buildings', 找车: 'Vehicles',
  任务: 'Tasks', 本校任务: 'Local tasks', 足迹: 'Journal', 探索足迹: 'Journal',
  旅行: 'Travel', 跨校区旅行: 'Travel to another campus', 关闭地图: 'Close map', 返回: 'Back',
  关闭地点搜索: 'Close search', 查找地点: 'Find a place', 输入地点或别名: 'Place or alias', 收起: 'Close',
  '地名、别名或关键词': 'Place, alias or keyword', 直线距离: 'Distance',
  选择地点预览路线: 'Select to preview route', 查找楼宇或房间: 'School map number or name',
  搜索楼宇或房间: 'School map number or name', 选择楼宇预览路线: 'Select to preview route',
  '快旅到车旁 · 行驶车辆临停 10 秒': 'Travel to a ride · Traffic stops for 10 s',
  '校园地图，可拖动、缩放或点击标记': 'Campus map. Drag, zoom or tap a marker.',
  全部: 'All', 我: 'You', 目标: 'Goal', 载具: 'Rides', 放大: 'Zoom in', 缩小: 'Zoom out',
  我的位置: 'My location', 全图: 'Overview', 查看全程: 'Show route', 推荐地点: 'Suggested',
  匹配地点: 'Matches', 没有匹配的结果: 'No matching building or room', 没有匹配的地点: 'No matching places',
  换个地名或关键词试试: 'Try another name or keyword.', 出口: 'Exit', 门口: 'Door',
  驾驶中: 'In use', 已倒地: 'Fallen', 主车: 'Main', 超跑: 'Supercar',
  可接管: 'Take over', 单车: 'Bike', 停放: 'Parked',
  自定义标记: 'Custom pin', 标记: 'Mark', 快旅: 'Travel', 进楼: 'Enter',
  导航: 'Go', 稍后导航: 'Queue', 取消导航: 'End route', 取消个人导航: 'Clear queued route',
  已到达: 'Arrived', 导航至: 'Route to', 任务结束后导航至: 'After this task, go to',
  骑行: 'Cycle', 乘车: 'Drive', 步行: 'Walk', 到门口: 'To door', 路线: 'Route', 直线: 'Direct',
  标记时位置: 'Last position', '仅导航到当前位置，车辆会继续行驶': 'This vehicle keeps moving',
  '无安全路线 · 仅显示方位': 'No safe route · Bearing only', 目标位置不可用: 'Invalid destination',
  切回地面视角后规划路线: 'Return to ground view', 出楼后规划路线: 'Go outside for directions',
  '拖动浏览 · 缩放查看细节 · 点地图选目的地': 'Drag to move · Zoom or tap to choose',
}
const translate = label => tr(label, labels[label] ?? label)

// Translate only the fixed atlas captions and attributes. Never change the
// canonical group IDs, button handlers, input values, or user-saved labels.
function bindLabels(atlas, update) {
  const source = $('#mapSource')
  const credit = atlas.querySelector('.map-note a')
  const note = atlas.querySelector('.map-note span')
  const search = $('#findEntry')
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
    search.placeholder = tr('校图编号、楼名或房间', 'School map no., building or room')
    note.textContent = tr('校图楼号与层数参考校方资料，室内、装置和风筝会为游戏设计。 ',
      'School map numbers. Interiors, exhibits and Kite Fest are fictional. ')
    credit.href = source.href
    credit.textContent = source.textContent
    update()
  })
}

export function setupMap(data, jump, entries, visit, vehicles, locateVehicle, campus, navigation, kiteBest) {
  const guide = $('#guide')
  $('#help').onclick = () => guide.showModal()
  guide.querySelector('.close').onclick = () => guide.close()
  guide.onclick = e => { if (e.target === guide && !guide.matches(':hover')) guide.close() }

  const compact = matchMedia('(max-width: 840px), (pointer: coarse), (max-height: 520px) and (max-width: 1030px)')
  const { stops } = campus
  // The floor plan has only 22 CSS pixels per room on a portrait phone.
  // Use the same door codes as the physical signs, and keep full names in
  // the room controls and two-line English location caption.
  const numbered = Object.fromEntries(Object.keys(programs).map(kind=>[kind,{codes:doorNumbers}]))
  const showNumbers = () => compact.matches || language.english
  const caption = document.getElementById('openMap')
  function buildingCaption(name) {
    if (name === (caption.dataset.building || '')) return
    if (name) caption.dataset.building = name
    else delete caption.dataset.building
  }
  const buildings = new Map(data.buildings.map(b => [b.name, b]))
  return setupRoamingMap({ data, jump, entries, visit, vehicles, locateVehicle, navigation }, {
    name: campus.name, stops, frame: campus.frame,
    get programs() { return language.english ? programsEn : programs },
    translate, bindLabels, compact: () => compact.matches,
    instruction: info => language.english ? englishInstruction(info) : info,
    roomName(entry, x, z) {
      buildingCaption(language.english ? objectName(entry) : '')
      return roomName(entry, x, z)
    },
    roomPrograms: () => showNumbers() ? numbered : programs,
    roads(path) {
      for (const { points } of data.approaches) path(points, '#82999c')
    },
    buildingRows: buildingRows(entries, data.buildings),
    matchesEntry: (row, query) => matchesEntry(row.at, query),
    landmarkLabels: (stop, index) => ({
      ...placeDetails(stop, index, kiteBest), short: compactStation(stop),
    }),
    location() { buildingCaption('') },
    buildingName: name => buildings.has(name) ? objectName(buildings.get(name)) : name,
    entryTerms: entryAliases, vehicleName: objectName,
    onRows(section,rows) {
      if (section!=='landmark') return
      const places = document.getElementById('places')
      rows.forEach((row,i)=>{
        if (!launches.some(c=>c.stop===stops[row.index][6])) return
        const button = places.querySelector('[data-row="' + i + '"]')
        button.classList.add('kiteStop')
        button.classList.toggle('kiteLit',row.seen)
        button.setAttribute('aria-description',row.hint)
      })
    },
    overlay(g, path) {
      for (const course of launches) {
        const {x,z} = course
        const lit = decorated(kiteBest(course))
        path([[x,z-6],[x+5,z-1],[x,z+7],[x-5,z-1]],lit ? '#f6b637' : '#d8582e')
        path([[x,z-5],[x+4,z-1],[x,z+6]],lit ? '#266455' : '#fff2bd')
        path([[x,z+7],[x+3,z+9],[x+1,z+12]],'#fcd189',1.15)
      }
    },
  })
}
