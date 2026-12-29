import { MapSurface } from '../../../ui/map/surface'
import { legend } from '../../../ui/map/render'
import { metres } from './model.js'
import { lamps } from './light.js'
import { places, number, findPlaces, distance, nearest } from './places.js'
import { routeLabel } from './routes.js'
import { $ } from './hud.js'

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

function draw(c, base, k, pt, path, player) {
  const [x, y] = pt({ x: 0, z: 0 })
  c.drawImage(base, x, y, k * base.width / 3, k * base.height / 3)
  if (path.length) {
    const at = path.findIndex((p) => p.dismount)
    function leg(start, end, colour, dashed) {
      if (end <= start) return
      c.beginPath()
      for (let i = start; i <= end; i++) c.lineTo(...pt(path[i]))
      c.lineJoin = c.lineCap = 'round'
      c.lineWidth = 6
      c.strokeStyle = '#1a3749'
      c.stroke()
      c.lineWidth = 3.5
      c.strokeStyle = colour
      if (dashed) c.setLineDash([5, 6])
      c.stroke()
      c.setLineDash([])
    }
    if (at >= 0) {
      leg(0, at, '#71e4ff', false)
      leg(at, path.length - 1, '#ffdc5f', true)
      const [x, y] = pt(path[at])
      c.beginPath()
      c.arc(x, y, 6.5, 0, 2 * Math.PI)
      c.fillStyle = '#ffdc5f'
      c.fill()
      c.strokeStyle = '#163345'
      c.lineWidth = 2.5
      c.stroke()
    } else leg(0, path.length - 1, player.bike ? '#71e4ff' : '#ffdc5f', false)
  }
  c.save()
  c.translate(...pt(player))
  c.rotate(player.yaw)
  c.beginPath()
  c.moveTo(0, -10)
  c.lineTo(8, 8)
  c.lineTo(0, 5)
  c.lineTo(-8, 8)
  c.closePath()
  c.strokeStyle = '#173542'
  c.lineWidth = 3
  c.stroke()
  c.fillStyle = '#fffce8'
  c.fill()
  c.restore()
}

class SchoolMap extends MapSurface {
  constructor(canvas, base, player, select) {
    super(canvas, {
      x: 341, z: 341, width: 461, height: 456, north: 0,
      limit: { left: 97, right: 590, back: 97, front: 586 },
    })
    this.base = base
    this.player = player
    this.select = select
    this.stops = []
    this.path = []
  }
  pick(point) {
    const [x, y] = this.projection.project(point)
    const hit = this.labels.pick(x, y) ?? this.stops.reduce((best, p) => {
      const d = distance(p, point)
      return d * this.size < 18 && (!best || d < distance(best, point)) ? p : best
    }, null)
    if (hit) this.select(hit, false)
  }
  render() {
    const layer = this.begin()
    if (!layer) return
    const { c, k, pt } = layer
    draw(c, this.base, k, pt, this.path, this.player)
    c.font = 'bold 12px system-ui'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    const ordered = [...this.stops].sort((a, b) => Number(b === this.chosen) - Number(a === this.chosen))
    for (const p of ordered) {
      const [x, y] = pt(p)
      const chosen = p === this.chosen
      c.beginPath()
      c.arc(x, y, chosen ? 6 : 4.4, 0, 7)
      c.fillStyle = chosen ? '#ffdc5f' : p.bike ? '#9bd6ff' : lamps.some((item) => item.place === p.id) ? '#ff8965' : '#91efd1'
      c.fill()
      c.strokeStyle = '#0d293d'
      c.lineWidth = 1.6
      c.stroke()
      this.labels.avoid(x, y, 5, 5)
    }
    for (const p of ordered) {
      const [x, y] = pt(p), w = c.measureText(p.short).width / 2 + 6
      const box = this.labels.place(p, x, y, w, [0, 2])
      if (!box) continue
      c.fillStyle = p === this.chosen ? '#ffdc5f' : '#112c38ec'
      c.beginPath()
      c.roundRect(box.x - w, box.y - 9, w * 2, 18, 5)
      c.fill()
      c.fillStyle = p === this.chosen ? '#13263b' : '#fcfbef'
      c.fillText(p.short, box.x, box.y)
    }
    legend(c, this.width, this.height, k / metres, 0)
  }
}

export function campusMap(model, player, book, open, close, travel, route, world) {
  const base = basemap(model)
  const mini = $('#locator'), ctx = mini.getContext('2d')
  const panel = $('#atlas')
  panel.innerHTML = `<div class="hn-atlas">
    <header><strong>海宁导览</strong><button id="stops">地点</button><button id="vehicles">单车</button>
      <button id="worldTravel">旅行</button><button data-close aria-label="关闭地图">×</button></header>
    <div class="hn-mainmap"><canvas id="big-map" aria-label="海宁校园地图，拖动和缩放，点亮标记"></canvas>
      <div id="map-tools"><button aria-label="放大">＋</button><button aria-label="缩小">−</button><button>全图</button></div>
    </div>
    <aside><input id="findPlace" type="search" placeholder="地点、编号或英文名" aria-label="查找地点" maxlength="48">
      <div class="hn-stops"></div>
      <div class="hn-target"><strong></strong><p></p><div><button id="plan">导航</button><button id="go" class="primary">快旅</button></div></div>
    </aside>
  </div>`
  const list = $('.hn-stops'), search = $('#findPlace')
  const map = new SchoolMap($('#big-map'), base, player, select)
  let bikes = false
  function select(place, focus = true) {
    map.chosen = place
    map.path = place ? route(player, place, !!player.bike) : []
    for (const item of list.children) item.setAttribute('aria-current', String(item.dataset.place === place?.id))
    $('.hn-target strong').textContent = place?.name ?? '没有匹配的结果'
    const change = map.path.some((p) => p.dismount)
    const tip = map.path[0]?.dismount ? '当前位置转弯空间不足，请先下车。' : '在蓝线终点下车，沿黄线步行。'
    $('.hn-target p').textContent = place
      ? routeLabel(map.path, !!player.bike) + ' · ' + (change ? tip : place.note)
      : '换一个关键词试试。'
    $('#plan').textContent = place && place.id === player.goal?.id ? '取消导航' : '导航'
    $('#plan').disabled = map.path.length === 0 && place?.id !== player.goal?.id || !place
    $('#go').disabled = !place
    if (place && focus) map.focus(place, Math.max(map.zoom, 2.2))
    else map.render()
  }
  function rows(selected) {
    list.replaceChildren()
    const found = bikes ? player.racks().filter((b) => b.name.includes(search.value.trim())) : findPlaces(search.value)
    map.stops = found
    for (const p of found) {
      const item = document.createElement('button')
      item.dataset.place = p.id
      item.textContent = number(p) + '　' + p.name + (book.visited.includes(p.id) ? '　✓' : '')
      item.onclick = () => select(p)
      list.append(item)
    }
    const p = found.find((p) => p.id === selected?.id) ?? found[0]
    select(p, false)
    list.querySelector('[aria-current=true]')?.scrollIntoView({ block: 'nearest' })
  }
  function mode(next, chosen) {
    bikes = next
    search.value = ''
    search.placeholder = bikes ? '查找停放的单车' : '地点、编号或英文名'
    $('#vehicles').setAttribute('aria-pressed', String(bikes))
    $('#stops').setAttribute('aria-pressed', String(!bikes))
    rows(chosen)
    map.home()
  }
  search.oninput = () => rows()
  search.onkeydown = (e) => {
    if (e.isComposing) return
    if (e.key === 'Enter') { e.preventDefault(); if (map.chosen) select(map.chosen) }
    if (e.key === 'ArrowDown') { e.preventDefault(); list.querySelector('button')?.focus() }
  }
  $('#stops').onclick = () => mode(false, player.goal ?? nearest(player))
  $('#vehicles').onclick = () => mode(true)
  $('#worldTravel').onclick = () => { close(); world('travel') }
  $('#go').onclick = () => { if (map.chosen) { close(); travel(map.chosen) } }
  $('#plan').onclick = () => { if (map.chosen) { player.guide(map.chosen.id === player.goal?.id ? null : map.chosen); close() } }
  const [plus, minus, home] = document.querySelectorAll('#map-tools button')
  plus.onclick = () => map.changeZoom(1.35)
  minus.onclick = () => map.changeZoom(1 / 1.35)
  home.onclick = () => map.home()
  panel.addEventListener('close', () => { map.full = panel.open })
  return {
    show(chosen = player.goal ?? nearest(player), vehicles = false) {
      open(panel)
      map.full = true
      mode(vehicles, chosen)
    },
    update() {
      const k = 3.35, o = mini.width / 2
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.fillStyle = '#203d40'
      ctx.fillRect(0, 0, mini.width, mini.height)
      const pt = (p) => [o + k * (p.x - player.x), o + k * (p.z - player.z)]
      draw(ctx, base, k, pt, player.route, player)
      for (const stop of places) {
        if (distance(stop, player) < 3) continue
        ctx.fillStyle = lamps.some((item) => item.place === stop.id) ? '#ff9868' : '#a8f9de'
        ctx.beginPath()
        ctx.arc(...pt(stop), 6, 0, 7)
        ctx.fill()
      }
    },
  }
}
