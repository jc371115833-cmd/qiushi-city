import { donghaiFootprints } from './donghai.js'
import { zhihaiDoor } from './libraryBase.js'
import { programs, roomName } from './rooms.js'
import { trailPath } from './towerTrail.js'
import { $, icon, notify } from '../../../ui/roaming/widgets.js'
import { stops, STONE } from './locations.js'
const buildingName = (s) => s === '医务楼' ? '校医院' : s.replace('舟山校区', '')
export function setupMap(data, jump, entries, visit, vehicles, locateVehicle) {
  const atlas = $('#atlas'),
    mini = $('#locator'),
    big = $('#overview')
  let course = null,
    under = false
  let last = '',
    cx = 0,
    cz = 0
  function render(canvas, px, pz, heading, isBig) {
    const g = canvas.getContext('2d'),
      w = canvas.width,
      h = canvas.height
    const scale = isBig ? w / 1056 : 1.76
    const ox = isBig ? 72 : px,
      oz = isBig ? 0 : pz
    g.fillStyle = '#d0e0cf'
    g.fillRect(0, 0, w, h)
    g.save()
    g.translate(w / 2, h / 2)
    g.scale(scale, scale)
    g.translate(-ox, -oz)
    function path(points, fill, line = 0) {
      g.beginPath()
      for (const [x, z] of points) g.lineTo(x, z)
      if (line) {
        g.strokeStyle = fill
        g.lineWidth = line
        g.stroke()
      } else {
        g.fillStyle = fill
        g.fill()
      }
    }
    g.lineJoin = 'round'
    g.lineCap = 'round'
    path(data.boundary, '#e8ebdb')
    for (const a of data.green) path(a.points, '#b7d9b0')
    for (const a of data.water) path(a.points, '#86c6d9')
    for (const a of data.sports) path(a.points, a.kind === 'basketball' ? '#e59159' : '#d9aa8f')
    for (const a of data.roads) path(a.points, '#fafaf7', a.width + 2)
    path(trailPath, '#ae7442', 4)
    path(trailPath, '#ffdf96', 2.2)
    path(
      [
        [-70, 352],
        [118, 352],
        [118, 491],
        [-70, 491],
      ],
      '#e5ebd9',
    )
    for (const x of [-18, 12])
      path(
        [
          [x, 324],
          [x, 387],
        ],
        '#fff',
        10,
      )
    path(
      [
        [-65, 387],
        [101, 387],
        [101, 477],
        [-65, 477],
        [-65, 387],
      ],
      '#fff',
      9,
    )
    path(
      [
        [33, 387],
        [33, 477],
      ],
      '#fff',
      9,
    )
    for (const a of [...data.buildings, ...donghaiFootprints]) {
      path(a.points, '#c39482')
      path(a.points.concat([a.points[0]]), '#9e766720', 1)
    }
    g.fillStyle = '#fafaf7'
    g.fillRect(-31, 282, 57, 36)
    g.fillStyle = '#9aaba2'
    g.fillRect(-17, 286, 28, 6)
    g.save()
    g.translate(151.185, -302.195)
    g.rotate(0.797)
    g.fillRect(-19, -2.5, 38, 5)
    g.restore()
    if (!isBig) {
      for (const s of [-1, 1]) {
        g.fillStyle = '#e3daca'
        g.fillRect(-10.25, s * 34, 20.5, s * 17.4)
        g.fillStyle = '#948a7c'
        for (const z of [39, 41, 43, 47, 49, 51]) g.fillRect(-10.25, s * z, 20.5, 0.7)
      }
      g.fillStyle = '#39594d'
      g.font = 'bold 8px Microsoft YaHei'
      g.textAlign = 'center'
      for (const b of data.buildings) if (b.w > 39) g.fillText(buildingName(b.name), b.x, b.z + 3)
      g.fillText('智海楼', zhihaiDoor.x, zhihaiDoor.z - 3)
      g.fillText(STONE.name, STONE.x, STONE.z - 7)
      g.fillStyle = '#73675a'
      g.fillRect(STONE.x - 1, STONE.z - 3, 2, 6)
    }
    path(
      [
        [160, 279],
        [160, 243],
      ],
      '#6c7889',
      11,
    )
    if (under && !isBig) {
      g.fillStyle = '#536773'
      g.fillRect(112, 213, 60, 30)
      for (const z of [217, 239])
        for (let i = 0; i < (z === 217 ? 19 : 13); i++) {
          g.fillStyle = '#96c6cd'
          g.fillRect(114 + 3 * i, z - 2, 2.4, 4)
        }
    }
    if (course && course.gates[course.next]) {
      path(
        course.gates.map((g) => [g.x, g.z]),
        '#d9f5f6',
        1.4,
      )
      course.gates.forEach((gate, i) => {
        const d = i === course.next ? 3.5 : 2.2
        g.fillStyle = i === course.next ? '#ff7d16' : i < course.next ? '#20865c' : '#285985'
        g.beginPath()
        g.arc(gate.x, gate.z, d, 0, Math.PI * 2)
        g.fill()
      })
    }
    if (heading !== null) {
      g.translate(px, pz)
      g.rotate(heading)
      g.scale(1 / scale, 1 / scale)
      g.fillStyle = '#2376a92b'
      g.beginPath()
      g.moveTo(0, 0)
      g.arc(0, 0, 59, -2.18, -0.96)
      g.fill()
      g.shadowColor = '#0d425477'
      g.shadowBlur = 7
      path(
        [
          [0, -23],
          [16, 17],
          [0, 10],
          [-16, 17],
        ],
        '#047bc3',
      )
      path(
        [
          [0, -23],
          [16, 17],
          [0, 10],
          [-16, 17],
          [0, -23],
        ],
        '#fff',
        4,
      )
    }
    g.restore()
    g.save()
    g.translate(38, 50)
    g.fillStyle = '#264c52'
    g.font = 'bold 20px Arial'
    g.textAlign = 'center'
    g.fillText('N', -9, -20)
    g.rotate((-data.meta.rotationDegrees * Math.PI) / 180)
    path(
      [
        [0, -18],
        [10, 16],
        [0, 10],
        [-10, 16],
      ],
      '#254953',
    )
    path(
      [
        [0, -18],
        [10, 16],
        [0, 10],
      ],
      '#76939c',
    )
    g.restore()
  }
  function update(x, z, heading, force = false, room = null, deck = false, route = null, basement = false) {
    under = basement
    course = route
    const key = [
      Math.round(x * 3),
      Math.round(z * 3),
      Math.round(heading * 40),
      room?.e.name,
      deck,
      course?.next,
      under,
    ].join()
    if (last === key && !force) return
    last = key
    cx = x
    cz = z
    if (room) floorPlan(mini, room, heading, deck)
    else render(mini, x, z, heading, false)
    if (atlas.open) render(big, x, z, heading, true)
    const nearest = stops.map(([name, u, v]) => [name, Math.hypot(u - x, v - z)])
    for (const b of [...data.buildings, ...donghaiFootprints])
      if (b.w > 22) nearest.push([buildingName(b.name), Math.hypot(b.x - x, b.z - z)])
    if (room) $('#place').textContent = buildingName(room.e.name) + ' · ' + roomName(room.e, room.x, room.z, deck)
    else if (under) $('#place').textContent = 'B1 · 地下停车场'
    else if (route) $('#place').textContent = '湖上训练'
    else if (Math.abs(x - zhihaiDoor.x) < zhihaiDoor.half && z >= zhihaiDoor.z && z < 51.4)
      $('#place').textContent = zhihaiDoor.name
    else if (Math.hypot(x - STONE.x, z - STONE.z) < 10)
      $('#place').textContent = innerWidth < 650 ? STONE.name : '竺可桢 · ' + STONE.name
    else if (Math.abs(x + 4) < 32 && z > 110 && z < 263) $('#place').textContent = '校园中轴'
    else $('#place').textContent = nearest.sort((a, b) => a[1] - b[1])[0][0]
  }
  stops.forEach(([name, x, z], i) => {
    const dot = document.createElement('button'),
      row = document.createElement('button')
    dot.style.left = 50 + (x - 72) / 10.56 + '%'
    dot.style.top = 50 + z / 10.56 + '%'
    dot.title = name
    dot.textContent = i + 1
    row.innerHTML = '<small>' + String(i + 1).padStart(2, '0') + '</small>' + name + '<span></span>'
    dot.onclick = row.onclick = () => {
      atlas.close()
      jump(i)
    }
    $('#dots').append(dot)
    $('#places').append(row)
  })
  const fleet = vehicles.map((v, i) => {
    const row = document.createElement('button'),
      dot = document.createElement('button')
    const name = v.bike ? 'bike' : 'car'
    row.innerHTML = '<i>' + icon(name) + '</i><span></span><b></b>'
    row.querySelector('span').textContent = v.name
    dot.className = name
    dot.title = v.name
    if (v.drawExotic) row.dataset.model = dot.dataset.model = v.type
    dot.textContent = i + 1
    row.onclick = dot.onclick = () => {
      atlas.close()
      locateVehicle(v)
    }
    row.onmouseenter = () => dot.classList.add('selected')
    row.onmouseleave = () => dot.classList.remove('selected')
    $('#fleet').append(row)
    $('#fleetPins').append(dot)
    return { row, dot, v }
  })
  function chooseTab(which) {
    const show = which === true,
      cars = which === 'cars'
    $('#fleetTab').setAttribute('aria-pressed', cars)
    $('#buildingTab').setAttribute('aria-pressed', show)
    $('#landmarkTab').setAttribute('aria-pressed', !show && !cars)
    $('#fleetPanel').hidden = $('#fleetPins').hidden = !cars
    $('#entryPanel').hidden = $('#entryDots').hidden = !show
    $('#landmarkList').hidden = $('#dots').hidden = show || cars
    if (cars) {
      fleet.forEach(({ row, dot, v }) => {
        const { x, z } = v.position
        if (v.drawExotic) dot.classList.toggle('atGate', Math.abs(x) < 27 && z > 296 && z < 330)
        dot.style.left = 50 + (x - 72) / 10.56 + '%'
        dot.style.top = 50 + z / 10.56 + '%'
        const tag = v.body.fallen ? '已倒地' : v.type === 'm4' ? '主车' : v.drawExotic ? '超跑' : v.body.autonomous ? '可接管' : v.bike ? '单车' : '停放'
        row.dataset.status = dot.dataset.status = v.body.driven ? '驾驶中' : tag
        row.querySelector('b').textContent =
          row.dataset.status + ' · ' + Math.round(Math.hypot(cx - x, cz - z)) + ' m'
      })
      $('#fleet').scrollTop = 0
    }
    if (show) {
      $('#findEntry').value = ''
      filterEntries()
    }
  }
  const filterEntries = () => {
    const q = $('#findEntry').value.trim().toLowerCase()
    const rows = $('#entryList').children
    let found = 0
    entries.forEach((e, i) => {
      const aliases = [e.name, buildingName(e.name), ...programs[e.kind].slice(0, 3)]
      const hide = !aliases.join(' ').toLowerCase().includes(q)
      rows[i].hidden = $('#entryDots').children[i].hidden = hide
      if (!hide) found++
    })
    $('#entryList').classList.toggle('empty', !found)
    $('#entryList').scrollTop = 0
  }
  $('#findEntry').oninput = filterEntries
  $('#fleetTab').onclick = () => chooseTab('cars')
  $('#buildingTab').onclick = () => chooseTab(true)
  $('#landmarkTab').onclick = () => chooseTab(false)
  entries.forEach((e, i) => {
    const row = document.createElement('div')
    const dot = document.createElement('button')
    const label = programs[e.kind].slice(0, 2).filter(Boolean).join(' · ')
    const name = e.kind === 'medical' ? '校医院（医务楼）' : e.name
    row.innerHTML =
      '<button class="enter" title="直接进入' +
      name +
      '"><b><em>' +
      String(i + 1).padStart(2, '0') +
      '</em>' +
      name +
      '</b><span>' +
      label +
      '</span></button><button class="porch" title="前往' +
      name +
      '门口">门口</button>'
    dot.textContent = i + 1
    dot.title = name
    dot.dataset.building = e.id === zhihaiDoor.id ? e.id : e.kind
    dot.style.left = 50 + (e.x - 72) / 10.56 + '%'
    dot.style.top = 50 + e.z / 10.56 + '%'
    row.querySelector('.enter').onclick = dot.onclick = () => {
      atlas.close()
      visit(e, 'inside')
    }
    row.querySelector('.porch').onclick = () => {
      atlas.close()
      visit(e, 'outside')
    }
    row.onmouseenter = () => dot.classList.add('selected')
    row.onmouseleave = () => dot.classList.remove('selected')
    $('#entryList').append(row)
    $('#entryDots').append(dot)
  })
  $('#buildings').onclick = () => {
    chooseTab(true)
    atlas.showModal()
    last = ''
  }
  $('#map').onclick = $('#openMap').onclick = () => {
    chooseTab(false)
    atlas.showModal()
    document.querySelectorAll('#places span').forEach((span, i) => {
      const [, x, z] = stops[i]
      span.textContent = Math.round(Math.hypot(cx - x, cz - z)) + ' m'
    })
    last = ''
  }
  $('#help').onclick = () => $('#guide').showModal()
  document.querySelectorAll('dialog.panel').forEach((el) => {
    el.querySelector('.close').onclick = () => el.close()
    el.onclick = (e) => {
      if (e.target === el && !el.matches(':hover')) el.close()
    }
  })
  update.placePin = (pin, x, z) => {
    pin.style.left = 50 + (x - 72) / 10.56 + '%'
    pin.style.top = 50 + z / 10.56 + '%'
  }
  update.drawBase = (canvas) => render(canvas, 0, 0, null, true)
  return update
}

function floorPlan(canvas, { e, x, z }, heading, deck) {
  const g = canvas.getContext('2d'),
    w = canvas.width,
    h = canvas.height
  const width = e.half,
    depth = e.hall || e.passage || width < 10 ? e.d : 15.25
  const scale = Math.min((w - 58) / (width * 2), (h - 54) / depth)
  const roomPrograms = programs[e.kind]
  g.fillStyle = '#163148'
  g.fillRect(0, 0, w, h)
  g.save()
  g.translate(w / 2, h / 2 + (depth * scale) / 2)
  g.scale(scale, scale)
  g.fillStyle = '#d4e6e2'
  g.fillRect(-width, -depth, 2 * width, depth)
  g.fillStyle = '#43d0ac'
  g.fillRect(-1.24, -0.22, 2.48, 0.46)
  g.font = 'bold ' + 18 / scale + 'px Microsoft YaHei'
  g.textAlign = 'center'
  if (e.hall) {
    g.fillStyle = '#4598b3'
    if (e.kind === 'round') {
      g.beginPath()
      g.arc(0, -depth / 2, 22.5, 0, 2 * Math.PI)
      g.fill()
    } else if (e.kind === 'coastal') {
      g.fillRect(-37.5, -19, 75, 2)
      g.fillRect(-28.5, -8.5, 25, 1)
      for (const a of [15, 23]) {
        g.beginPath()
        g.arc(a, -8.7, 1.85, 0, 2 * Math.PI)
        g.fill()
      }
    } else g.fillRect(-25, -depth / 2 - 7.5, 50, 15)
    g.fillStyle = e.kind === 'coastal' ? '#244864' : 'white'
    g.font = 'bold ' + 26 / scale + 'px Microsoft YaHei'
    g.fillText(roomPrograms[0], 0, -depth / 2 + 1, 2 * width - 6)
  } else if (width > 10) {
    for (const s of [-1, 1]) {
      g.fillStyle = '#72acb4'
      g.fillRect(s * 6.4 - 4, -15, 8, 10)
      g.fillStyle = '#e2f0eb'
      g.fillRect(s * 6.4 - 1.18, -5.25, 2.36, 0.47)
      if (depth > 15.25) {
        g.fillStyle = '#284457'
        g.fillRect(s * 6.4 - 4.19, -depth, 8.38, depth - 15)
      }
      g.fillStyle = '#102f41'
      g.fillText(roomPrograms[+(s > 0)], s * 6.4, -9.5, 7.55)
    }
  } else {
    g.fillStyle = '#184459'
    g.fillText(roomPrograms[deck ? 1 : 0], 0, -depth + 0.94)
  }
  g.fillStyle = '#fff'
  g.fillText('出口', 0, 21 / scale)
  g.translate(x, z)
  g.rotate(heading + e.rot)
  g.scale(1 / scale, 1 / scale)
  g.beginPath()
  g.moveTo(0, -20)
  g.lineTo(14, 14)
  g.lineTo(0, 7)
  g.lineTo(-14, 14)
  g.closePath()
  g.fillStyle = '#0074b5'
  g.fill()
  g.strokeStyle = 'white'
  g.lineWidth = 3
  g.stroke()
  g.restore()
}
