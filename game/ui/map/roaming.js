import { roadArrows } from '../../engine/navigation/arrows'
import { pointAt } from '../../engine/scene/rooms.js'
import { undergroundStop } from '../../engine/scene/stopLevel.js'
import { createLandNetwork } from '../../gameplay/navigation/campus'
import { Guidance, lengthOf } from '../../gameplay/navigation/guidance'
import { showDirections } from '../hud/directions'
import { drawingContext } from '../../platform/drawing'
import { icon } from '../icons'
import { $, notify } from '../roaming/widgets.js'
import { atlasView } from './atlas'
import { separatePins } from './chart.js'
import { MapDirectory, matches } from './directory'
import { floorPlan } from './indoor.js'
import { MapSurface } from './surface'
import { vehicleWaypoint } from './waypoint'
import { bg, ink, paper, lime, line, routeLine, marker, label, selection, destination, player, miniNorth } from './render'

function paths(g) {
  return (points, color, width = 0) => {
    line(g, points, !width)
    if (width) {
      g.strokeStyle = color
      g.lineWidth = width
      g.stroke()
    } else {
      g.fillStyle = color
      g.fill()
    }
  }
}

// Bake the OSM geometry once. The large map, circular radar and spawn chart
// reference the same image and frame, with overlays added in world units.
function mapLayer(data, campus, buildings) {
  const { x, z, size } = campus.frame
  const pixels = Math.min(2600, Math.round(size * 2))
  const g = drawingContext(pixels, pixels)
  g.scale(pixels / size, pixels / size)
  g.translate(size / 2 - x, size / 2 - z)
  const path = paths(g)
  g.lineJoin = 'round'
  g.lineCap = 'round'
  g.fillStyle = bg
  g.fillRect(x - size / 2, z - size / 2, size, size)
  for (const border of data.boundaries ?? [data.boundary]) {
    path(border, '#294842')
    path([...border, border[0]], '#578078', 1.4)
  }
  for (const a of data.green) path(a.points, '#417458')
  for (const a of data.water) path(a.points, '#1c617b')
  for (const a of data.sports) path(a.points, a.kind === 'basketball' ? '#ad7352' : '#855d50')
  for (const a of data.roads) path(a.points, a.width >= 6 ? '#82999c' : '#617c7d', a.width + 1)
  campus.roads?.(path)
  for (const a of buildings) {
    path(a.points, '#556d73')
    g.save()
    g.translate(0, -2.2)
    path(a.points, '#748588')
    path([...a.points, a.points[0]], '#889d9f', 1)
    g.restore()
  }
  campus.landmarks?.(g, path)
  return g.canvas
}

class RoamingMap extends MapSurface {
  constructor(data, campus) {
    const { x, z, size } = campus.frame
    const half = size / 2
    super($('#big-map'), {
      x, z, width: size, height: size,
      north: -(data.meta.rotationDegrees || 0) * Math.PI / 180,
      limit: { left: x - half, right: x + half, back: z - half, front: z + half },
    })
    this.campus = campus
    this.state = { x, z, heading: 0 }
    this.buildings = [...data.buildings, ...(campus.footprints ?? [])]
    this.layer = mapLayer(data, campus, this.buildings)
    this.rows = []
    this.goal = this.pin = this.selected = null
  }

  drawLayer(g, x, z, scale) {
    g.save()
    g.scale(scale, scale)
    g.translate(-x, -z)
    const { left, back } = this.frame.limit
    g.drawImage(this.layer, left, back, this.frame.width, this.frame.height)
    this.campus.overlay?.(g, paths(g), this.state)
    g.restore()
  }

  drawRoute(c, pt, small = false) {
    const preview = !small && this.selected
    const trip = preview ? this.preview : this.guidance.route
    if (trip?.complete) routeLine(c, pt, trip.ride[0], trip.ride, trip.walk, small, !!preview)
  }

  small(canvas) {
    const g = canvas.getContext('2d')
    const { x, z, heading } = this.state
    const scale = 1.07
    g.setTransform(canvas.width / 190, 0, 0, canvas.height / 190, 0, 0)
    g.fillStyle = bg
    g.fillRect(0, 0, 190, 190)
    g.save()
    g.translate(95, 95)
    g.rotate(-heading)
    this.drawLayer(g, x, z, scale)
    const pt = p => [(p.x - x) * scale, (p.z - z) * scale]
    const names = [...(this.campus.labels ?? []), ...this.buildings]
    const used = []
    for (const b of names) {
      if (!b.name || b.w < 22) continue
      const [u, v] = pt(b)
      if (Math.hypot(u, v) > 74) continue
      const name = this.campus.buildingName?.(b.name) ?? b.name
      const w = Math.min(name.length * 5, 33)
      const dx = u * Math.cos(heading) + v * Math.sin(heading)
      const dy = v * Math.cos(heading) - u * Math.sin(heading)
      if (Math.abs(dx) < 12 + w && Math.abs(dy) < 16) continue
      if (used.some(t => Math.abs(dx - t.dx) < w + t.w && Math.abs(dy - t.dy) < 13)) continue
      used.push({ dx, dy, w })
      g.save()
      g.translate(u, v)
      g.rotate(heading)
      label(g, name.length > 7 ? name.slice(0, 6) + '…' : name, 0, 0, paper, 9)
      g.restore()
    }
    for (const v of this.vehicles) {
      if (!v.body.driven && Math.hypot(v.position.x - x, v.position.z - z) < 96) {
        marker(g, ...pt(v.position), 2, '#e0f1f7', ink, 1)
      }
    }
    this.drawRoute(g, pt, true)
    if (this.pin && !this.goal) destination(g, ...pt(this.pin.at), true)
    if (this.goal) destination(g, ...pt(this.goal), true)
    player(g, 0, 0, heading)
    g.restore()
    miniNorth(g, this.frame.north - heading)
  }

  render() {
    const surface = this.begin()
    if (!surface) return
    const { c, k, pt, finish } = surface
    c.save()
    c.translate(this.width / 2, this.centerY)
    this.drawLayer(c, this.center.x, this.center.z, k)
    c.restore()
    const [px, py] = pt(this.state)
    this.labels.avoid(px, py, 14, 11)
    if (this.selected) {
      const [x, y] = pt(this.selected.at)
      this.labels.avoid(x, y, 18)
      this.labels.avoid(x, y - 30, (this.selected.caption ?? this.selected.name).length * 7)
    }
    for (const row of this.rows) this.labels.avoid(...pt(row.at), 4, 4)
    for (const row of this.rows) {
      const [x, y] = pt(row.at)
      if (x < 0 || x > this.width || y < 0 || y > this.height) continue
      const color = row.section === 'fleet' ? '#e0f1f7' : row.section === 'building' ? lime : '#caf0ed'
      marker(c, x, y, 4, color, ink, 1.5)
      if (this.selected?.section === row.section && this.selected.index === row.index) continue
      const size = k < 0.7 ? 11 : 13
      const caption = row.caption ?? row.name
      const w = caption.length * size / 2 + 4
      const spot = this.labels.place(row, x, y, w)
      if (spot) label(c, caption, spot.x, spot.y, '#e2efed', size)
    }
    this.drawRoute(c, pt)
    if (this.pin && !this.goal) destination(c, ...pt(this.pin.at))
    if (this.goal) destination(c, ...pt(this.goal))
    player(c, px, py, this.state.heading)
    if (this.selected) selection(c, ...pt(this.selected.at), this.selected.caption ?? this.selected.name)
    finish()
  }

  pick(v) {
    const hit = this.labels.pick(...this.projection.project(v))
    if (hit) return this.choose(hit)
    let nearest, distance = 20 / this.size
    for (const row of this.rows) {
      const d = Math.hypot(row.at.x - v.x, row.at.z - v.z)
      if (d < distance) { distance = d; nearest = row }
    }
    const { left, right, back, front } = this.frame.limit
    const at = { x: Math.max(left, Math.min(right, v.x)), z: Math.max(back, Math.min(front, v.z)) }
    this.choose(nearest ?? { section: 'pin', name: this.campus.translate?.('自定义标记') ?? '自定义标记', symbol: 'pin', at })
  }
}

function symbol(name) {
  if (/门|入口/.test(name)) return 'gate'
  if (/医院|医务/.test(name)) return 'hospital'
  if (/食堂|餐厅|知味/.test(name)) return 'bowl'
  if (/宿舍/.test(name)) return 'home'
  if (/图书馆|教学|学院|书院/.test(name)) return 'book'
  if (/篮球场|体育场|运动场/.test(name)) return 'basketball'
  if (/停车/.test(name)) return 'car'
  if (/码头/.test(name)) return 'kayak'
  if (/市场|超市/.test(name)) return 'shop'
  return 'pin'
}

function fleetRow(v, index) {
  const status = v.body.driven ? '驾驶中' : v.body.fallen ? '已倒地' :
    v.type === 'm4' ? '主车' : v.drawExotic ? '超跑' : v.body.autonomous ? '可接管' : v.bike ? '单车' : '停放'
  return {
    section: 'fleet', index, at: v.position, name: v.name, hint: status, status,
    symbol: v.bike ? 'bike' : 'car', model: v.drawExotic ? v.type : undefined,
  }
}

export function setupRoamingMap({ data, jump, entries, visit, vehicles, locateVehicle, navigation }, campus) {
  const { name, stops, frame, roomName, buildingName = s => s, translate = s => s } = campus
  const atlas = $('#atlas'), mini = $('#locator')
  atlas.innerHTML = atlasView(name)
  const map = new RoamingMap(data, campus)
  map.vehicles = vehicles
  let network
  const roads = () => network ??= (campus.network ?? createLandNetwork)({ ...navigation, data, frame })
  const guide = new Guidance(roads, label => {
    map.pin = null
    notify(translate('已到达') + ' · ' + label)
  })
  map.guidance = guide
  const arrows = roadArrows(navigation.surfaceHeight)
  navigation.scene.add(arrows.mesh)
  const journey = yaw => ({ ...navigation.read(), yaw })
  let last = ''
  function present() {
    showDirections(guide.info && campus.instruction ? campus.instruction(guide.info) : guide.info)
    arrows.place(guide.route?.ride ?? [], !!guide.route && !!navigation.read().vehicle)
    last = ''
  }
  function clearPin() {
    map.pin = null
    guide.set(null)
    present()
  }
  const distance = p => Math.hypot(p.x - map.state.x, p.z - map.state.z)
  const landmarks = stops.map(([title, x, z, , y], index) => ({
    section: 'landmark', index, name: title, at: { x, z, y }, symbol: symbol(title), hint: name,
  }))
  const buildings = campus.buildingRows ?? entries.map((e, index) => ({
    section: 'building', index, name: buildingName(e.name), at: e, symbol: 'gate',
    hint: campus.programs[e.kind].slice(0, 2).filter(Boolean).join(' · '),
    terms: (campus.entryTerms?.(e) ?? [e.name, ...campus.programs[e.kind].slice(0, 3)]).join(' '),
  }))
  const fleet = () => vehicles.map((vehicle, i) => {
    const row = fleetRow(vehicle, i)
    row.name = campus.vehicleName?.(vehicle) ?? row.name
    row.hint = translate(row.hint)
    return row
  })
  function transfer(row, porch = false) {
    if (row.reference) return
    // The pursuit guard runs in the capture phase. Only approved quick
    // transfers replace the personal pin, never the notebook objective.
    atlas.close()
    if (row.section === 'fleet' && !locateVehicle(vehicles[row.index])) return
    clearPin()
    if (row.section === 'landmark') jump(row.index)
    if (row.section === 'building') visit(entries[row.index], porch ? 'outside' : 'inside')
  }
  const directory = new MapDirectory({
    rooms: true, translate,
    groups: ['全部', '地点', '楼宇', '载具'],
    matchesEntry: campus.matchesEntry,
    position: () => map.state,
    search(query, group) {
      const rows = []
      if (group === '全部' || group === '地点') rows.push(...landmarks)
      if (group === '全部' || group === '楼宇') rows.push(...buildings)
      if (group === '载具' || (group === '全部' && query)) rows.push(...fleet())
      return rows.filter(row => row.section === 'building' && campus.matchesEntry
        ? campus.matchesEntry(row, query)
        : matches(row, query))
    },
    list: (section, query = '') => section === 'building'
      ? campus.buildingRows && !query.trim() ? buildings.filter(row => !row.reference) : buildings
      : section === 'fleet' ? fleet() : landmarks,
    choose: row => map.choose(row, true),
    changed(section, rows) {
      campus.onRows?.(section, rows)
      map.rows = rows
      map.selected = map.preview = null
      map.home()
      details()
    },
    transfer,
  })
  function vehicleName(vehicle) {
    const name = campus.vehicleName?.(vehicle) ?? vehicle.name
    return vehicle.body.autonomous ? translate('标记时位置') + ' · ' + name : name
  }
  function arrival(row) {
    const label = row.caption ?? row.name
    if (row.section === 'building' && !row.reference) {
      // Match the door used by visit(e, 'outside'), including the tower.
      const e = entries[row.index]
      const [x, z] = pointAt(e, 0, e.kind === 'tower' ? 2.38 : 4.62)
      return { x, z, label }
    }
    if (row.section === 'fleet') {
      const vehicle = vehicles[row.index]
      return vehicleWaypoint(vehicle, roads().roadMap(row.at), navigation.read().vehicle?.body, vehicleName(vehicle))
    }
    const { x, z, y } = row.at
    // An unlabelled tap has no height of its own. Resolve it against the
    // floor shown on the map without changing explicit stops or entrances.
    if (row.section === 'pin') return { x, z, y: campus.pinHeight?.(x, z, map.state.under), label }
    return { x, z, y, label }
  }
  // The local programme may update its score while the atlas is closed.
  function refreshLabels() {
    if (campus.landmarkLabels) landmarks.forEach((row, i) => {
      Object.assign(row, campus.landmarkLabels(stops[i], i))
    })
  }
  // A change of language updates the current journey without rebuilding the
  // map, replacing its controls, or moving an existing pin.
  campus.bindLabels?.(atlas, () => {
    last = ''
    refreshLabels()
    if (!campus.buildingRows) buildings.forEach((row, i) => {
      row.name = buildingName(entries[i].name)
      row.hint = campus.programs[entries[i].kind].slice(0, 2).filter(Boolean).join(' · ')
    })
    if (map.pin?.source) {
      const { section, index } = map.pin.source
      const name = section === 'pin' ? translate('自定义标记') :
        section === 'fleet' ? vehicleName(vehicles[index]) : map.pin.source.caption ?? map.pin.source.name
      // Keep the original coordinates even if a moving car has since left.
      map.pin.at.label = name
      guide.set(map.pin.at)
      present()
    }
  })
  function details() {
    const row = map.selected
    const target = row ? map.arrival : guide.target
    const trip = row ? map.preview : guide.route
    const box = $('#map-box')
    atlas.classList.toggle('selected-point', !!row)
    $('#map-tools [data-act=fitTrip]').hidden = !target
    const button = (act, text, sym, extra = '') =>
      `<button data-act="${act}" ${extra}>${icon(sym, 16)}${translate(text)}</button>`
    let actions = ''
    if (!row && map.pin) actions = button('unpin', guide.active ? '取消个人导航' : '取消导航', 'close')
    if (row) {
      const text = guide.active ? '稍后导航' : trip.complete ? '导航' : '标记'
      actions = button('route', text, trip.complete ? 'navigation' : 'pin', 'class="primary"')
      if (!row.reference && row.section !== 'pin') actions += button('travel', row.section === 'building' ? '进楼' : '快旅', 'bolt', 'data-map-transfer')
      if (!row.reference && row.section === 'building') actions += button('porch', '门口', 'door', 'data-map-transfer')
    }
    box.innerHTML = `<div class="map-intro"><strong>${icon(row?.symbol ?? 'pin', 17)}<span></span></strong><small></small></div>${actions ? `<div class="button-row">${actions}</div>` : ''}`
    box.querySelector('strong span').textContent = row?.caption ?? row?.name ??
      (target ? translate(guide.active ? '任务' : '导航至') + ' · ' + target.label : translate(name))
    const meters = points => Math.round(lengthOf(points)) + ' m'
    let text = translate('拖动浏览 · 缩放查看细节 · 点地图选目的地')
    if (target) {
      if (trip?.complete) {
        text = trip.walk.length ? translate(navigation.read().vehicle?.bike ? '骑行' : '乘车') + ' ' + meters(trip.ride) + ' · ' + translate('步行') + ' ' + meters(trip.walk)
          : translate(row?.section === 'building' && !row.reference ? '到门口' : '路线') + ' ' + meters(trip.ride)
      } else text = [trip?.reason && translate(trip.reason), translate('直线') + ' ' + Math.round(distance(target)) + ' m'].filter(Boolean).join(' · ')
    }
    if (undergroundStop(target?.y)) text += ' · B1'
    if (row?.section === 'fleet' && vehicles[row.index].body.autonomous) text += ' · ' + translate('仅导航到当前位置，车辆会继续行驶')
    // Keep the bilingual site or activity name beside the route length.
    if (row?.section === 'landmark' && row.number && row.hint) text += ' · ' + row.hint
    box.querySelector('small').textContent = row?.reference ? row.hint + ' · ' + text : text
  }
  function fitTrip() {
    const target = map.selected ? map.arrival : guide.target
    const trip = map.selected ? map.preview : guide.route
    if (target) map.fit(trip?.complete ? trip.path : [map.state, target])
  }
  map.choose = (row, zoom) => {
    directory.hide()
    map.selected = row
    map.arrival = arrival(row)
    map.preview = guide.preview(journey(map.state.heading), map.arrival)
    if (zoom && map.preview.complete && lengthOf(map.preview.path) > 20) fitTrip()
    else if (zoom) map.focus(row.at, 2.68)
    else map.render()
    details()
  }
  function open(section) {
    refreshLabels()
    atlas.showModal()
    map.full = true
    directory.reset(section)
    if (guide.route?.complete) fitTrip()
  }
  atlas.addEventListener('close', () => {
    if (atlas.open) return
    map.full = false
    directory.hide(true)
  })
  atlas.addEventListener('click', e => {
    if (e.target === atlas && !atlas.matches(':hover')) { atlas.close(); return }
    const action = e.target.closest('button')?.dataset.act
    switch (action) {
      case 'back': atlas.close(); break
      case 'zoomIn': map.changeZoom(1.38); break
      case 'zoomOut': map.changeZoom(0.72); break
      case 'locate': map.focus(map.state, 2.1); break
      case 'fitTrip': fitTrip(); break
      case 'mapHome': map.selected = map.preview = null; map.home(); details(); break
      case 'route': {
        const name = map.arrival.label
        const plan = map.preview
        map.pin = { at: map.arrival, source: map.selected }
        guide.set(map.arrival)
        present()
        atlas.close()
        if (guide.active) notify(translate('任务结束后导航至') + ' ' + name)
        else if (!plan.complete) notify(name + ' · ' + translate(plan.reason))
        else notify(translate('导航至') + ' ' + name + ' · ' + Math.round(lengthOf(plan.path)) + ' m')
        break
      }
      case 'unpin': clearPin(); map.render(); details(); break
      case 'porch':
      case 'travel': transfer(map.selected, action === 'porch'); break
    }
  })
  $('#buildings').onclick = () => open('building')
  $('#map').onclick = $('#openMap').onclick = () => open('landmark')
  function update(x, z, heading, force = false, room = null, deck = false, course = null, under = false) {
    if (guide.target && !atlas.open && guide.tick(journey(heading), performance.now())) present()
    const key = [campus.compact?.(), Math.round(x * 3), Math.round(z * 3), Math.round(heading * 40), room?.e.name, deck, course?.next, under].join()
    if (last === key && !force) return
    last = key
    map.state = { x, z, heading, course, under }
    const roomLabels = room && (campus.roomPrograms?.() ?? campus.programs)
    if (room) floorPlan(mini, room, heading, deck, roomLabels, translate('出口'))
    else map.small(mini)
    if (atlas.open) map.render()
    const place = $('#place')
    if (room) {
      const label = roomName(room.e, room.x, room.z, deck)
      place.title = buildingName(room.e.name) + ' · ' + label
      place.textContent = campus.compact?.() || roomLabels[room.e.kind].codes ? label : place.title
      return
    }
    let best = Infinity, title = translate(name), short
    for (const point of landmarks) {
      if (!under && undergroundStop(point.at.y)) continue
      const d = distance(point.at)
      if (d < best) { best = d; title = point.name; short = point.short }
    }
    for (const b of map.buildings) {
      if (!b.name || b.w <= 22) continue
      const d = distance(b)
      if (d < best) { best = d; title = buildingName(b.name); short = null }
    }
    place.title = campus.location?.(map.state) ?? title
    place.textContent = short && campus.compact?.() ? short : place.title
  }
  update.assist = visible => { arrows.mesh.visible = visible && !!arrows.mesh.count }
  update.guidance = guide
  update.showLandmark = index => {
    open('landmark')
    if (landmarks[index]) map.choose(landmarks[index], true)
  }
  update.clearPin = () => {
    map.selected = map.preview = null
    update.mark(null)
    clearPin()
  }
  update.placePin = (pin, x, z) => {
    pin.style.left = 50 + (100 * (x - frame.x)) / frame.size + '%'
    pin.style.top = 50 + (100 * (z - frame.z)) / frame.size + '%'
  }
  update.mark = (point, active = !!point) => {
    if (!guide.mark(point, active)) return
    map.goal = guide.mission
    present()
    for (const row of landmarks) {
      row.objective = !!point && Math.hypot(row.at.x - point.x, row.at.z - point.z) < 3
      $('#chart')?.querySelector('[data-point="' + row.index + '"]')?.classList.toggle('objective', row.objective)
    }
  }
  update.drawBase = canvas => {
    const g = canvas.getContext('2d')
    g.drawImage(map.layer, 0, 0, canvas.width, canvas.height)
    separatePins($('#chart'))
  }
  return update
}
