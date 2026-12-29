import { programs, roomName } from '../../engine/scene/rooms.js'
import { $, icon, notify } from '../roaming/widgets.js'
const buildingName = (s) => s
export function setupMap(data, jump, entries, visit, vehicles, locateVehicle, campus) {
  const { stops, frame } = campus
  const buildings = data.buildings
  function placePin(pin, x, z) {
    pin.style.left = 50 + (100 * (x - frame.x)) / frame.size + '%'
    pin.style.top = 50 + (100 * (z - frame.z)) / frame.size + '%'
  }
  const atlas = $('#atlas'),
    mini = $('#locator'),
    big = $('#overview')
  let goal = null
  let last = '',
    cx = 0,
    cz = 0
  function render(canvas, px, pz, heading, isBig) {
    const g = canvas.getContext('2d'),
      w = canvas.width,
      h = canvas.height
    const scale = isBig ? w / frame.size : 1.76
    const ox = isBig ? frame.x : px,
      oz = isBig ? frame.z : pz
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
    for (const border of data.boundaries ?? [data.boundary]) path(border, '#e8ebdb')
    for (const a of data.green) path(a.points, '#b7d9b0')
    for (const a of data.water) path(a.points, '#86c6d9')
    for (const a of data.sports) path(a.points, a.kind === 'basketball' ? '#e59159' : '#d9aa8f')
    for (const a of data.roads) path(a.points, '#fafaf7', a.width + 2)
    for (const a of buildings) {
      path(a.points, '#c39482')
      path(a.points.concat([a.points[0]]), '#9e766720', 1)
    }
    if (!isBig) {
      g.font = 'bold 8px Microsoft YaHei'
      g.textAlign = 'center'
      g.fillStyle = '#314e48'
      for (const b of buildings) {
        if (b.name && Math.hypot(b.x - px, b.z - pz) < 180)
          g.fillText(b.name, b.x, b.z + 3, Math.max(31, b.w))
      }
    }
    if (goal) {
      g.beginPath()
      g.arc(goal.x, goal.z, 9, 0, 2 * Math.PI)
      g.fillStyle = '#ffaf3d88'
      g.fill()
      g.strokeStyle = '#b35a11'
      g.lineWidth = 2
      g.stroke()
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
    g.rotate((-(data.meta.rotationDegrees || 0) * Math.PI) / 180)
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
  function update(x, z, heading, force = false, room = null, deck = false) {
    const key = [Math.round(x * 3), Math.round(z * 3), Math.round(heading * 40), room?.e.name, deck].join()
    if (last === key && !force) return
    last = key
    cx = x
    cz = z
    if (room) floorPlan(mini, room, heading, deck)
    else render(mini, x, z, heading, false)
    if (atlas.open) render(big, x, z, heading, true)
    const nearest = stops.map(([name, u, v]) => [name, Math.hypot(u - x, v - z)])
    for (const b of buildings)
      if (b.name && b.w > 22) nearest.push([buildingName(b.name), Math.hypot(b.x - x, b.z - z)])
    if (room)
      $('#place').textContent = buildingName(room.e.name) + ' · ' + roomName(room.e, room.x, room.z, deck)
    else $('#place').textContent = nearest.sort((a, b) => a[1] - b[1])[0][0]
  }
  stops.forEach(([name, x, z], i) => {
    const dot = document.createElement('button'),
      row = document.createElement('button')
    placePin(dot, x, z)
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
        placePin(dot, x, z)
        const tag = v.body.fallen
          ? '已倒地'
          : v.type === 'm4'
            ? '主车'
            : v.drawExotic
              ? '超跑'
              : v.body.autonomous
                ? '可接管'
                : v.bike
                  ? '单车'
                  : '停放'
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
    const name = e.name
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
    dot.dataset.building = e.kind
    placePin(dot, e.x, e.z)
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
  // Move only the button, keeping the actual arrival and highlighted goal
  // at their surveyed coordinates, even when the chart resizes on a phone.
  {
    const observer = new ResizeObserver(() => {
      for (const id of ['#chart', '#dots', '#entryDots', '#fleetPins']) {
        const layer = $(id)
        const size = layer.parentElement.id === 'paper' ? $('#paper').clientWidth : $('#chart').clientWidth
        if (!size || layer.hidden) continue
        const pins = Array.from(layer.querySelectorAll('button:not([hidden])'), (el) => ({
          el,
          x: (parseFloat(el.style.left) * size) / 100,
          z: (parseFloat(el.style.top) * size) / 100,
          r: el.offsetWidth / 2,
          dx: 0,
          dz: 0,
        }))
        for (let pass = 0; pass < 12; pass++) {
          for (let i = 0; i < pins.length; i++) {
            const a = pins[i]
            for (const b of pins.slice(i + 1)) {
              const u = a.x + a.dx - b.x - b.dx,
                v = a.z + a.dz - b.z - b.dz
              const length = Math.hypot(u, v)
              const overlap = a.r + b.r + 1 - length
              if (overlap <= 0) continue
              const x = ((length ? u / length : 1) * overlap) / 2
              const z = ((length ? v / length : 0) * overlap) / 2
              a.dx += x
              a.dz += z
              b.dx -= x
              b.dz -= z
            }
            a.dx = Math.min(size - a.r - a.x, Math.max(a.r - a.x, a.dx))
            a.dz = Math.min(size - a.r - a.z, Math.max(a.r - a.z, a.dz))
          }
        }
        for (const { el, dx, dz } of pins) el.style.translate = dx + 'px ' + dz + 'px'
      }
    })
    for (const id of ['#chart', '#paper', '#fleetPins', '#entryDots']) observer.observe($(id))
  }
  update.placePin = placePin
  update.mark = (point) => {
    if (goal?.x === point?.x && goal?.z === point?.z) return
    goal = point
    last = ''
    stops.forEach(([, x, z], i) => {
      const selected = !!goal && Math.hypot(x - goal.x, z - goal.z) < 3
      for (const parent of ['#dots', '#places']) $(parent).children[i].classList.toggle('objective', selected)
    })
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
