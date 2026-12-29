import { atlasView } from '../../../ui/map/atlas'
import { MapDirectory, matches } from '../../../ui/map/directory'
import { MapSurface } from '../../../ui/map/surface'
import { marker, player as drawPlayer, routeLine, destination } from '../../../ui/map/render'
import { roadArrows } from '../../../engine/navigation/arrows'
import { lengthOf } from '../../../gameplay/navigation/guidance'
import { showDirections } from '../../../ui/hud/directions'
import { icon } from '../../../ui/icons'
import { metres } from './model.js'
import { lamps } from './light.js'
import { places, distance } from './places.js'
import { localPoint } from './streets.js'
import { directoryRows, groups, journey, position, waypoint } from './navigation.js'
import { $, notify } from './hud.js'

function basemap(model) {
  const map = document.createElement('canvas')
  map.width = map.height = 2048
  const c = map.getContext('2d')
  c.scale(3, 3)
  c.lineJoin = c.lineCap = 'round'
  c.fillStyle = '#405852'
  c.fillRect(0, 0, 690, 690)
  const stroke = (path, color, width) => {
    c.beginPath()
    for (const [x, z] of path) c.lineTo(x, z)
    c.lineWidth = width
    c.strokeStyle = color
    c.stroke()
  }
  const pairs = (path) => Array.from({ length: path.length / 2 }, (_, i) => [path[i * 2], path[i * 2 + 1]])
  // Use the same water triangles as the collision mask. This includes
  // the smaller channels outside the central lake.
  const v = model.vertices
  c.fillStyle = '#367986'
  c.beginPath()
  for (let i = 0; i < model.roadStart * 5; i += 15) {
    if (v[i + 4] !== 4) continue
    c.moveTo(v[i], v[i + 2])
    c.lineTo(v[i + 5], v[i + 7])
    c.lineTo(v[i + 10], v[i + 12])
    c.closePath()
  }
  c.fill()
  const lake = pairs(model.lake)
  stroke(lake, '#a6b3a2', 3)
  c.fillStyle = '#367986'
  c.fill()
  for (const [x, z, r] of model.trees) {
    c.fillStyle = '#2b4842'
    c.beginPath()
    c.arc(x, z, r, 0, 7)
    c.fill()
  }
  for (const { width, p } of model.routes) {
    stroke(p, '#384147', width + 1.25)
    stroke(p, '#b8b9aa', width)
  }
  for (const line of model.walks) stroke(pairs(line), '#a5ada0', 1.7)
  stroke([[387.75, 333], [387.75, 349.5]], '#b7b8ab', 4.92)
  stroke([[307, 535], [307, 559]], '#bac0b1', 16)
  stroke([[307, 245], [307, 384]], '#e6cd98', 4.5)
  for (const { x, z, w, l } of model.buildings) {
    c.fillStyle = '#27363e'
    c.fillRect(x - w / 2 + 0.9, z - l / 2 + 1.1, w, l)
    c.fillStyle = '#c99078'
    c.fillRect(x - w / 2, z - l / 2, w, l)
  }
  for (const [x, z, r] of [[307, 397, 12], [377, 301, 15], [382, 324, 4]]) {
    c.fillStyle = '#e7b791'
    c.beginPath()
    c.arc(x, z, r, 0, 7)
    c.fill()
  }
  c.strokeStyle = '#d0876b'
  c.lineWidth = 5
  c.beginPath()
  c.roundRect(398, 165, 28, 62, 14)
  c.stroke()
  return map
}

function draw(c, base, k, pt, player, trip, preview, small = false) {
  const [x, y] = pt({ x: 0, z: 0 })
  c.drawImage(base, x, y, k * metres * base.width / 3, k * metres * base.height / 3)
  const here = position(player)
  if (trip?.complete) routeLine(c, pt, here, trip.ride, trip.walk, small, preview)
  drawPlayer(c, ...pt(here), player.yaw)
}

class SchoolMap extends MapSurface {
  constructor(canvas, base, player, select) {
    super(canvas, {
      x: 341 * metres, z: 341 * metres, width: 461 * metres, height: 456 * metres, north: 0,
      limit: { left: 97 * metres, right: 590 * metres, back: 97 * metres, front: 586 * metres },
    })
    this.base = base
    this.player = player
    this.select = select
    this.stops = []
  }
  pick(point) {
    const [x, y] = this.projection.project(point)
    const hit = this.labels.pick(x, y) ?? this.stops.reduce((best, row) => {
      const d = distance(row.at, point)
      return d * this.size < 18 && (!best || d < distance(best.at, point)) ? row : best
    }, null)
    if (hit) this.select(hit, false)
    else this.select({ at: point, section: 'pin', site: { ...localPoint(point), short: '自定义标记' } }, false)
  }
  render() {
    const layer = this.begin()
    if (!layer) return
    const { c, k, pt, finish } = layer
    const guide = this.player.navigator
    draw(c, this.base, k, pt, this.player, this.preview ?? guide.route, !!this.preview)
    c.font = 'bold 12px system-ui'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    const chosen = (row) => row === this.selected
    const ordered = [...this.stops].sort((a, b) => Number(chosen(b)) - Number(chosen(a)))
    for (const row of ordered) {
      const [x, y] = pt(row.at)
      marker(c, x, y, chosen(row) ? 6 : 4.4, chosen(row) ? '#ffdc5f' : row.site.bike ? '#e0f1f7'
        : row.symbol === 'stars' ? '#ff8965' : '#91efd1')
      this.labels.avoid(x, y, 5, 5)
    }
    for (const row of ordered) {
      const [x, y] = pt(row.at), w = c.measureText(row.site.short).width / 2 + 6
      const box = this.labels.place(row, x, y, w, [0, 2])
      if (!box) continue
      c.fillStyle = chosen(row) ? '#ffdc5f' : '#112c38ec'
      c.beginPath()
      c.roundRect(box.x - w, box.y - 9, w * 2, 18, 5)
      c.fill()
      c.fillStyle = chosen(row) ? '#13263b' : '#fcfbef'
      c.fillText(row.site.short, box.x, box.y)
    }
    const target = this.selected?.at ?? guide.target
    if (target) destination(c, ...pt(target))
    finish()
  }
}

export function campusMap({ scene, ground, model, player, book, open, close, travel, action }) {
  const base = basemap(model), guide = player.navigator
  const mini = $('#locator'), ctx = mini.getContext('2d')
  const panel = $('#atlas')
  panel.innerHTML = atlasView('海宁国际校区', { preview: true, extraMarks: [['灯影', '#ff8965']] })
  // This plan is drawn directly from the area's surveyed model.
  panel.querySelector('.map-note').textContent = 'TanPass · 海宁校园模型 · 距离为游戏估算'
  const map = new SchoolMap($('#big-map'), base, player, select)
  const arrows = roadArrows((x, z) => ground.height(x / metres, z / metres) * metres)
  scene.add(arrows.mesh)
  let rows, shown
  const list = { landmark: '#places', building: '#entryList', fleet: '#fleet' }
  const directory = new MapDirectory({
    groups, position: () => position(player),
    list: (section) => rows[section],
    search(query, group) {
      if (/^#?\d+$/.test(query.trim())) {
        const n = Number(query.trim().replace('#', ''))
        return rows[group].filter((r) => Number(r.number) === n)
      }
      return rows[group].filter((r) => matches(r, query))
    },
    choose: select,
    transfer(row) { close(); travel(row.site) },
    changed(section, visible) {
      map.stops = visible
      for (const button of $(list[section]).querySelectorAll('[data-row]')) {
        button.dataset.id = visible[Number(button.dataset.row)].site.id
      }
      map.selected = map.preview = null
      details()
      map.render()
    },
  })
  function details() {
    const row = map.selected, trip = map.preview ?? guide.route, target = row?.at ?? guide.target
    const box = $('#map-box')
    panel.classList.toggle('selected-point', !!row)
    $('#map-tools [data-act=fitTrip]').hidden = !target
    const buttons = []
    if (row) {
      buttons.push('<button class="primary" data-act="route">' + icon('navigation', 16) + (trip.complete ? '导航' : '标记') + '</button>')
      if (row.section !== 'pin') buttons.push('<button data-act="travel" data-map-transfer>' + icon('bolt', 16) + '快旅</button>')
    } else if (guide.target) buttons.push('<button data-act="unpin">' + icon('close', 16) + '取消导航</button>')
    box.innerHTML = '<div class="map-intro"><strong>' + icon(row?.symbol ?? 'pin', 17) + '<span></span></strong><small></small></div>' +
      (buttons.length ? '<div class="button-row">' + buttons.join('') + '</div>' : '')
    box.querySelector('strong span').textContent = row?.site.short ?? (guide.target ? '导航至 · ' + guide.target.label : '海宁国际校区')
    const meters = (points) => Math.round(lengthOf(points)) + ' m'
    let hint = '点地点预览路线，点空白处可放置标记'
    if (target) {
      hint = !trip?.complete ? (trip?.reason || '直线距离') + ' · ' + Math.round(distance(position(player), target)) + ' m'
        : trip.walk.length ? (trip.ride.length < 2 ? '请下车' : '骑行 ' + meters(trip.ride)) + ' · 步行 ' + meters(trip.walk)
        : (player.bike ? '骑行 ' : '步行 ') + meters(trip.ride)
    }
    box.querySelector('small').textContent = hint
    for (const button of panel.querySelectorAll('.atlas-list [data-row]')) {
      button.setAttribute('aria-selected', String(button.dataset.id === row?.site.id))
    }
  }
  function fitTrip() {
    const target = map.selected?.at ?? guide.target
    const trip = map.preview ?? guide.route
    if (target) map.fit(trip?.complete ? trip.path : [position(player), target])
  }
  function select(row, zoom = true) {
    directory.hide()
    if (row.section !== 'pin' && row.section !== directory.section) directory.reset(row.section)
    map.selected = row
    map.preview = guide.preview(journey(player), waypoint(row.site))
    details()
    if (zoom && lengthOf(map.preview.path) > 20) fitTrip()
    else if (zoom) map.focus(row.at, 2.68)
    else map.render()
  }
  panel.addEventListener('close', () => {
    if (panel.open) return
    map.full = false
    directory.hide(true)
  })
  panel.addEventListener('click', (event) => {
    const id = event.target.closest('button')?.dataset.act
    switch (id) {
      case 'back': return close()
      case 'zoomIn': return map.changeZoom(1.38)
      case 'zoomOut': return map.changeZoom(0.72)
      case 'locate': return map.focus(position(player), 2.1)
      case 'mapHome': map.selected = map.preview = null; details(); return map.home()
      case 'fitTrip': return fitTrip()
      case 'missions': case 'world.travel': case 'progress':
        close()
        return action(id === 'progress' ? 'world.journal' : id)
      case 'route':
        player.guide(map.selected.site)
        notify((map.preview.complete ? '导航至 · ' : '仅显示方位 · ') + map.selected.site.short)
        return close()
      case 'unpin':
        player.guide(null)
        present()
        details()
        return map.render()
      case 'travel': close(); return travel(map.selected.site)
    }
  })
  function present() {
    shown = guide.info
    showDirections(shown)
    arrows.place(guide.route?.ride ?? [], !!player.bike)
  }
  return {
    show(point, section = 'landmark') {
      rows = directoryRows(book, player.racks())
      open(panel)
      map.full = true
      directory.reset(section)
      map.home()
      if (point) select(rows.landmark.find((row) => row.site.id === point.id))
      else if (guide.target) fitTrip()
    },
    assist(visible) { arrows.mesh.visible = visible && !!arrows.mesh.count },
    update(now) {
      if (guide.tick(journey(player), now) || shown !== guide.info) present()
      const k = 3.35 / metres, o = mini.width / 2, here = position(player)
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.fillStyle = '#203d40'
      ctx.fillRect(0, 0, mini.width, mini.height)
      const pt = (p) => [o + k * (p.x - here.x), o + k * (p.z - here.z)]
      draw(ctx, base, k, pt, player, guide.route, false, true)
      for (const stop of places) {
        if (distance(stop, player) < 3) continue
        marker(ctx, ...pt(position(stop)), 6, lamps.some((item) => item.place === stop.id) ? '#ff9868' : '#a8f9de')
      }
      if (guide.target) {
        const [x, y] = pt(guide.target)
        const scale = Math.min(1, (o - 16) / Math.hypot(x - o, y - o))
        marker(ctx, o + (x - o) * scale, o + (y - o) * scale, 10, '#ffda43')
      }
    },
  }
}
