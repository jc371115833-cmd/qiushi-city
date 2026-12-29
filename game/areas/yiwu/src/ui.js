import { matchesEntry, roomLabels, roomName } from './rooms.js'
import { compactStation, language, objectName, stationName, tr } from './language.js'
import { $, icon } from '../../../ui/roaming/widgets.js'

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
          g.fillText(objectName(b), b.x, b.z + 3, Math.max(31, b.w))
      }
    }
    if (goal) {
      if (goal.trail?.length) {
        path(goal.trail, '#975321', 4.6)
        path(goal.trail, '#ffcf63', 2.7)
      }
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
  const compact = matchMedia('(max-width: 840px), (pointer: coarse), (max-height: 520px) and (max-width: 1030px)')
  function update(x, z, heading, force = false, room = null) {
    const key = [language.code, compact.matches, Math.round(x * 3), Math.round(z * 3), Math.round(heading * 40), room?.e.name].join()
    if (last === key && !force) return
    last = key
    cx = x
    cz = z
    if (room) floorPlan(mini, room, heading)
    else render(mini, x, z, heading, false)
    if (atlas.open) render(big, x, z, heading, true)
    const place = $('#place')
    if (room) {
      const label = roomName(room.e, room.x, room.z)
      place.title = objectName(room.e) + ' · ' + label
      place.textContent = compact.matches ? label : place.title
    } else {
      let nearest = Infinity, station, building
      for (const stop of stops) {
        const distance = Math.hypot(stop[1] - x, stop[2] - z)
        if (distance < nearest) { nearest = distance; station = stop }
      }
      for (const b of buildings) {
        if (!b.name || b.w <= 22) continue
        const distance = Math.hypot(b.x - x, b.z - z)
        if (distance < nearest) { nearest = distance; building = b }
      }
      place.title = building ? objectName(building) : stationName(station)
      place.textContent = compact.matches && !building ? compactStation(station) : place.title
    }
  }
  stops.forEach(([name, x, z], i) => {
    const dot = document.createElement('button'),
      row = document.createElement('button')
    placePin(dot, x, z)
    dot.textContent = i + 1
    row.innerHTML = '<small>' + String(i + 1).padStart(2, '0') + '</small><b></b><span></span>'
    const main = document.createTextNode('')
    const alternate = document.createElement('em')
    row.querySelector('b').append(main, alternate)
    language.watch(() => {
      main.textContent = stationName(stops[i])
      alternate.lang = tr('en','zh')
      alternate.textContent = tr(stops[i][7],name)
      dot.title = row.title = main.textContent + ' · ' + alternate.textContent
      dot.setAttribute('aria-label',dot.title)
    })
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
    dot.className = name
    language.watch(() => {
      dot.title = row.querySelector('span').textContent = objectName(v)
      dot.setAttribute('aria-label', dot.title)
    })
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
        const [zh, en] = v.body.driven ? ['驾驶中', 'In use']
          : v.body.fallen ? ['已倒地', 'Fallen']
          : v.type === 'm4' ? ['主车', 'Main']
          : v.drawExotic ? ['超跑', 'Supercar']
          : v.body.autonomous ? ['可接管', 'Take over']
          : v.bike ? ['单车', 'Bike']
          : ['停放', 'Parked']
        row.dataset.status = dot.dataset.status = zh
        row.querySelector('b').textContent =
          tr(zh, en) + ' · ' + Math.round(Math.hypot(cx - x, cz - z)) + ' m'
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
      const hide = !matchesEntry(e, q)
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
    row.innerHTML = '<button class="enter"><b><em></em></b><span></span></button><button class="porch"></button>'
    const enter = row.querySelector('.enter')
    const porch = row.querySelector('.porch')
    const caption = document.createTextNode('')
    enter.querySelector('em').textContent = String(i + 1).padStart(2, '0')
    enter.querySelector('b').append(caption)
    dot.textContent = i + 1
    language.watch(() => {
      const name = objectName(e)
      caption.textContent = name
      enter.title = tr('直接进入','Enter ') + name
      enter.querySelector('span').textContent = roomLabels(e.kind).slice(0, 2).join(' · ')
      porch.title = tr('前往' + name + '门口', 'Go to the door of ' + name)
      porch.textContent = tr('门口', 'Door')
      porch.setAttribute('aria-label',porch.title)
      dot.title = name + ' · ' + tr(e.en,e.name)
      dot.setAttribute('aria-label',enter.title)
    })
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
  // at their game coordinates, even when the chart resizes on a phone.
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

function floorPlan(canvas, { e, x, z }, heading) {
  const g = canvas.getContext('2d'),
    w = canvas.width,
    h = canvas.height
  const width = e.half,
    depth = e.d
  const scale = Math.min((w - 58) / (width * 2), (h - 54) / depth)
  const roomPrograms = roomLabels(e.kind)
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
  for (const s of [-1, 1]) {
    g.fillStyle = '#72acb4'
    g.fillRect(s * 6.4 - 4, -15, 8, 10)
    g.fillStyle = '#e2f0eb'
    g.fillRect(s * 6.4 - 1.18, -5.25, 2.36, 0.47)
    g.fillStyle = '#102f41'
    g.fillText(roomPrograms[+(s > 0)], s * 6.4, -9.5, 7.55)
  }
  g.fillStyle = '#fff'
  g.fillText(tr('出口','Exit'), 0, 21 / scale)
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
