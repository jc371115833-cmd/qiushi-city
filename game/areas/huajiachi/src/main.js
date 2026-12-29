import { createAdventures } from './adventures.js'
import { createBoost } from './boost.js'
import { createNight } from './night.js'
import { buildDistrict } from './district.js'
import { branchGrounds } from './gardens.js'
import { branchTraffic, campusWalks } from './routes.js'
import './selection.css'
import { createDisplay, loadCampus } from './display.js'
import { RenderPace } from '../../../platform/renderPace.ts'
import { graphics, readSky } from '../../../platform/graphics.ts'
import { precipitation, skyLight, weatherFog } from '../../../platform/atmosphere.ts'
import { gameKey, typingIn, focusGame } from '../../../platform/gameKeys.ts'
import { bindGameMouse, enterGameFullscreen, exitGameFullscreen } from '../../../platform/gameScreen.ts'
import { bindSwitcher } from '../../../platform/switcher.ts'
import './boost.css'
import { createJump } from './jump.js'
import './jump.css'
import * as T from 'three'
import { dress } from './appearance.js'
import { loadPortraits } from './faces.js'
import { encounters, separatePeople } from './encounters.js'
import { createSpawn } from './spawn.js'
import { createTraffic } from './traffic.js'
import { createBikes } from './bikes.js'
import { transport } from './ride.js'
import { grandTourers } from './drivetrain.js'
import { sceneryReady, sceneryTexture } from './scenery.js'
import { GameDisplay, viewport } from '../../../platform/viewport.ts'
import { enableStats } from '../../../platform/analytics.ts'
import { createPedestrians } from './pedestrians.js'
import { makeKit } from './kit.js'
import { createInteriors } from './interiors.js'
import { pointAt, programs, relative, roomName } from './rooms.js'
import { createBasketball } from './basketball.js'
import { createSports } from './sports.js'
import { createWalker, moveWithCollisions } from './walker.js'
import { campus, stops, nearbyStop } from './locations.js'
import { setupMap, $, icon, notify } from './ui.js'

const { data, frame: bounds, permitted } = campus
const maxDrone = Math.min(1600, bounds.size * 1.07)
const clamp = T.MathUtils.clamp
const canvas = $('#world')
const hud = $('#hud')
const loading = $('#loading')
bindSwitcher($('[data-switch-area]'))
const stats = enableStats($('#preferences label'))
$('#mapData').href = import.meta.env.DEV
  ? '/areas/huajiachi/src/huajiachi.json'
  : '../huajiachi-osm-odbl.json'
function failed(message) {
  canvas.inert = hud.inert = true
  loading.classList.remove('done')
  window.dispatchEvent(new CustomEvent('campus-load-error', { detail: message }))
}
async function start() {
  const display = new GameDisplay($('#stage'))
  const { scene, camera, mobile, sample, render, resize, maxTextureSize } = createDisplay(canvas, new RenderPace(), () => {
    display.resize()
    return viewport
  })
  let stopped = false
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault()
    stopped = true
    failed('图形设备已断开，恢复后将重新载入。也可以刷新页面重试。')
  })
  canvas.addEventListener('webglcontextrestored', () => location.reload())
  const walker = createWalker(scene)
  const loader = loadCampus(loading, [walker.ready, loadPortraits()])
  const sky = sceneryTexture('sky')
  sky.mapping = T.EquirectangularReflectionMapping
  const dusk = sceneryTexture('dusk')
  dusk.mapping = T.EquirectangularReflectionMapping
  const kit = makeKit(scene, sky)
  const sun = new T.DirectionalLight(),
    ambient = new T.HemisphereLight()
  sun.castShadow = true
  const high = graphics() === 'high'
  document.documentElement.dataset.graphics = graphics()
  const climate = readSky() ?? 'sun'
  document.documentElement.dataset.sky = climate
  const resolution = Math.min(maxTextureSize, high ? (mobile ? 2048 : 4096) : (mobile ? 1536 : 3072))
  const drizzle = precipitation(scene, camera)
  sun.shadow.mapSize.set(resolution, resolution)
  sun.shadow.normalBias = 0.032
  sun.shadow.bias = -0.000075
  const fill = new T.PointLight(0xfff4e9, 0, 2.8)
  scene.add(ambient, sun, sun.target, fill)
  const night = createNight(scene, kit, sun, ambient)
  let evening = false,
    isNight = false,
    mode = 0
  function light() {
    sun.color.set(evening ? 0xffad6a : 0xfff0da)
    sun.intensity = evening ? 2.5 : 2.84
    ambient.color.set(evening ? 0xffdfd5 : 0xe1efff)
    ambient.groundColor.set(evening ? 0x967970 : 0xaca199)
    ambient.intensity = evening ? 1.28 : 1.49
    scene.fog = new T.FogExp2(evening ? 0xe9b594 : 0xc3d8e5, evening ? 0.00185 : 0.00146)
    scene.background = evening ? dusk : sky
    kit.glass.envMap = scene.background
    kit.glass.emissive.set(evening ? 0x623411 : 0x000000)
    scene.backgroundRotation.y = evening ? 1.75 : 2.78
    scene.backgroundIntensity = evening ? 1.12 : 1.13
    night.set(isNight)
    skyLight(scene, sun, ambient, isNight)
    kit.glass.reflectivity = high ? (isNight ? 0.32 : 0.41) : 0.28
    const day = climate === 'rain' ? '阵雨' : climate === 'mist' ? '薄雾' : '晴昼'
    const current = isNight ? '夜间' : evening ? '黄昏' : day
    const next = isNight ? day : evening ? '夜间' : '黄昏'
    $('#time').innerHTML =
      '<i>' + icon(isNight ? 'moon' : evening ? 'sunset' : climate) + '</i><span>' + current + '</span>'
    $('#time').title = '切换至' + next + '（T）'
    $('#time').setAttribute('aria-label', current + '，' + $('#time').title)
  }
  function setNight() {
    evening = false
    isNight = true
    light()
  }
  $('#time').onclick = () => {
    if (evening) return setNight()
    evening = !isNight
    isNight = false
    light()
  }
  light()

  await loader.phase('正在搭建' + campus.name + '…')
  const entries = buildDistrict(kit, scene, campus)
  createSports(scene, data.sports, kit.colliders, 0.06)
  await loader.phase('正在铺设道路与湖岸…')
  const routes = branchTraffic(campus)
  const { waterUpdate, surfaceHeight } = branchGrounds(scene, kit, campus, entries, routes)
  await loader.phase('正在准备校园交通…')
  const traffic = createTraffic(scene, kit, data, surfaceHeight, routes)
  const basketball = createBasketball(scene, data.sports, walker.root.position)
  const leap = createJump()
  const driverEye = new T.Vector3(),
    vertical = new T.Vector3(0, 1, 0)
  const cycles = createBikes(scene, kit, data, surfaceHeight, routes.bikes)
  const boost = createBoost(scene, surfaceHeight, routes.boosts)
  const rides = transport(traffic, cycles, kit.colliders)
  let social,
    spawn,
    lastDrag = 0
  kit.finish()
  const interiors = createInteriors(scene, kit, entries)
  const velocity = new T.Vector2(),
    desired = new T.Vector2()
  let room = null,
    near = null,
    tight = 0,
    runBlend = 0,
    normalFov = 52,
    actionKey = ''
  const action = $('#action')
  const pos = walker.root.position,
    fly = new T.Vector3(),
    focus = new T.Vector3()
  const keys = new Set(),
    joy = new T.Vector2()
  let yaw = 0,
    pitch = 0,
    distance = 5.65,
    drone = 805,
    bodyAngle = 0,
    walkingYaw = 0
  let speed = 0,
    run = false,
    photo = false,
    lastMove = 0
  let selfie = null
  function endPortrait() {
    if (!selfie) return
    selfie = null
    fill.intensity = 0
    $('#selfie').setAttribute('aria-pressed', 'false')
  }
  $('#selfie').onclick = () => {
    if (leap.airborne) return
    if (selfie) return endPortrait()
    if (basketball.playing) return notify('请先按 E 放球')
    if (rides.vehicle || mode === 2) return notify('请先回到步行状态')
    if (mode !== 0) setMode(0)
    selfie = { orbit: 0.14, tilt: -0.045, height: 0.52 }
    $('#selfie').setAttribute('aria-pressed', 'true')
  }
  function setMode(to) {
    endPortrait()
    if (to === 2 && mode !== 2) {
      basketball.drop()
      social?.cancel()
      walkingYaw = yaw
      fly.set(bounds.x, 0, bounds.z)
      drone = maxDrone
      yaw = 0
      pitch = -1.33
    } else if (to !== 2) {
      if (mode === 2) yaw = walkingYaw
      pitch = to === 0 ? -0.096 : 0
      if (rides.vehicle) {
        lastDrag = 0
        yaw = rides.vehicle.yaw
        const { bike, type } = rides.vehicle
        if (bike) pitch = to === 1 ? -0.23 : -0.145
        else pitch = to === 0 ? -0.288 : grandTourers[type] ? -0.17 : -0.13
      }
    }
    mode = to
    const span = mode === 2 ? Math.max(530, bounds.size / 2) : 81
    Object.assign(sun.shadow.camera, {
      left: -span,
      right: span,
      top: span,
      bottom: -span,
      near: 1,
      far: mode === 2 ? 2000 : 620,
    })
    sun.shadow.camera.updateProjectionMatrix()
    document
      .querySelectorAll('[data-mode]')
      .forEach((el) => el.setAttribute('aria-pressed', Number(el.dataset.mode) === mode))
    const cockpit = mode === 1 && !!grandTourers[rides.vehicle?.type]
    camera.near = mode === 2 ? 1.4 : cockpit ? 0.042 : 0.19
    normalFov = cockpit ? 73 : mode === 1 ? 69 : mode === 2 ? 56 : 52
    camera.fov = normalFov
    velocity.set(0, 0)
    camera.updateProjectionMatrix()
  }
  function clearTraveller() {
    leap.reset()
    basketball.drop()
    social?.cancel()
    rides.leave(true)
    run = false
    $('#run').setAttribute('aria-pressed', 'false')
    keys.clear()
    velocity.set(0, 0)
    speed = 0
    lastDrag = 0
  }
  function travelTo(i) {
    clearTraveller()
    const [name, x, z, a, height] = stops[i]
    keys.clear()
    room = near = null
    tight = 0
    setMode(0)
    yaw = bodyAngle = a
    pos.set(x, surfaceHeight(x, z, height) + 0.005, z)
    speed = 0
    distance = i === 0 ? 6.55 : 6.15
    pitch = stops[i][5] ?? -0.08
    if (i === 0 && camera.aspect < 0.85) {
      camera.fov = 68
      camera.updateProjectionMatrix()
      distance = 5.3
    }
    normalFov = camera.fov
    map(pos.x, pos.z, yaw, true)
    if (i && loading.classList.contains('done')) notify('已到达 · ' + name)
  }
  function visit(e, where) {
    clearTraveller()
    const exit = where === 'outside'
    const bay = where === 'left' ? -1 : where === 'right' ? 1 : 0
    setMode(bay && mode === 1 ? 1 : 0)
    yaw = bodyAngle = -e.rot
    pitch = bay ? -0.14 : -0.09
    distance = exit ? 4.72 : 5.3
    speed = 0
    const u = bay * 6.4
    const z = exit ? 4.62 : bay ? -8.54 : -2.74
    const [x, Z] = pointAt(e, u, z)
    pos.set(x, e.base, Z)
    tight = exit ? 0 : 1
    room = exit ? null : { e, x: u, z }
    $('#toast').classList.remove('show')
    near = exit ? e : null
    map(x, Z, yaw, true, room)
  }
  const map = setupMap(
    data,
    travelTo,
    entries,
    visit,
    rides.vehicles,
    (vehicle) => {
      const point = rides.getPoint(vehicle.bike, vehicle)
      if (point) setPosition(point)
      else notify('车旁空间不足，请选择其他车辆')
    },
    campus,
  )
  function setPosition(p) {
    clearTraveller()
    room = near = null
    setMode(0)
    yaw = bodyAngle = p.yaw
    pitch = -0.1
    tight = 0
    distance = 5.5
    pos.set(p.x, surfaceHeight(p.x, p.z, p.y) + 0.005, p.z)
    moveWithCollisions(pos, 0, 0, kit.colliders)
    notify(p.name)
  }
  function perform(kind) {
    if (leap.airborne) return
    if (basketball.playing) return notify('请先按 E 放球')
    if (mode !== 2 && !rides.vehicle && active()) {
      social.begin(kind, yaw)
      if (kind === 'punch') velocity.multiplyScalar(0.1)
    }
  }
  $('#wave').onclick = () => perform('wave')
  $('#kick').onclick = () => perform('kick')
  $('#punch').onclick = () => perform('punch')
  function interact() {
    if (mode === 2 || leap.airborne || !active()) return
    if (!rides.vehicle && (basketball.playing || basketball.label) && basketball.interact()) {
      social.cancel()
      endPortrait()
      return
    }
    if (rides.vehicle) {
      const heading = rides.vehicle.yaw,
        p = rides.leave()
      if (p) setPosition(p.name ? p : { x: p.x, y: p.y, z: p.z, yaw: heading, name: '已下车' })
      return
    }
    if (rides.label && rides.board()) {
      social.cancel()
      keys.clear()
      setMode(0)
      yaw = bodyAngle = rides.vehicle.yaw
      distance = rides.vehicle.bike
        ? 5.5
        : rides.vehicle.type === 'bus'
          ? 10.6
          : grandTourers[rides.vehicle.type]
            ? 6.8
            : 8.1
      pos.copy(rides.vehicle.position)
      lastDrag = 0
      return
    }
    if (pedestrians.canTalk(pos)) {
      keys.clear()
      velocity.set(0, 0)
      endPortrait()
      social.cancel()
      pedestrians.react(pedestrians.volunteer, 'wave', pos)
      missions.welcome()
      return
    }
    if (room) visit(room.e, 'outside')
    else if (near) visit(near, 'inside')
  }
  action.onclick = interact
  $('#hostPin').onclick = () => {
    if (pedestrians.canTalk(pos) && !rides.label) interact()
    else notify('走近红衣志愿者小潮，按 E 或点「和小潮聊聊」')
  }
  const rooms = [$('#leftRoom'), $('#rightRoom')]
  function visitSide(i) {
    if (leap.airborne) return
    if (mode !== 2 && room?.e.half > 10) visit(room.e, i ? 'right' : 'left')
  }
  rooms.forEach((btn, i) => (btn.onclick = () => visitSide(i)))
  function refreshAction() {
    let label = ''
    if (mode !== 2 && !basketball.playing && !leap.airborne) {
      if (basketball.label || rides.label) label = basketball.label || rides.label
      else if (pedestrians.canTalk(pos)) label = '和小潮聊聊'
      else if (room) label = '回到楼外'
      else if (near) label = '进入' + (near.kind === 'medical' ? '校医院' : near.name)
    }
    const pair = mode !== 2 && room?.e.half > 10
    const side =
      pair && room.e.hall
        ? programs[room.e.kind].indexOf(roomName(room.e, room.x, room.z))
        : pair && room.z < -5 && Math.abs(room.x) > 2.3
          ? Number(room.x > 0)
          : -1
    const key = label + (room?.e.kind || '') + side
    if (key === actionKey) return
    actionKey = key
    action.classList.toggle('hostAction', label === '和小潮聊聊')
    $('#indoor').hidden = !label
    action.querySelector('span').textContent = label
    rooms.forEach((btn, i) => {
      btn.hidden = !pair
      if (pair) {
        btn.querySelector('span').textContent = programs[room.e.kind][i]
        btn.setAttribute('aria-pressed', i === side)
      }
    })
  }
  travelTo(0)
  document.querySelectorAll('[data-mode]').forEach((el) => (el.onclick = () => setMode(+el.dataset.mode)))
  $('#full').onclick = async () => {
    try {
      await display.toggleFullscreen()
    } catch {
      notify('当前浏览器不支持全屏')
    }
  }
  $('#shot').onclick = () => {
    photo = true
  }
  $('#run').onclick = () => {
    $('#run').setAttribute('aria-pressed', (run = !run))
  }
  // Window shortcuts bypass inert elements. Keep them locked with the HUD.
  const active = () => !hud.inert && !document.querySelector('dialog[open]')
  const jumpButton = document.createElement('button')
  jumpButton.id = 'jump'
  jumpButton.className = 'glass'
  jumpButton.textContent = '跳'
  jumpButton.setAttribute('aria-label', '跳跃')
  jumpButton.title = '跳跃（空格）'
  jumpButton.hidden = true
  hud.append(jumpButton)
  const canJump = () => mode !== 2 && !rides.vehicle && !basketball.playing
  function takeOff() {
    if (!active() || !canJump() || (social.action && social.action.kind !== 'wave')) return
    if (!leap.launch(pos.y, room || near)) return
    social.cancel()
    endPortrait()
  }
  jumpButton.onclick = takeOff
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || typingIn(e.target)) return
    const code = gameKey(e)
    if (!code) return
    if (!mobile && code === 'Escape' && exitGameFullscreen()) {
      e.preventDefault()
      return
    }
    if (e.target.closest?.('[data-boot], [data-area-picker]')) return
    if (!active()) {
      if (
        (code === 'KeyM' || code === 'KeyB') &&
        !e.repeat &&
        $('#atlas').open &&
        e.target.tagName !== 'INPUT'
      )
        $('#atlas').close()
      return
    }
    // Handle play controls before document shortcuts, never inside a dialog.
    if (/^Key[WASDEF]$/.test(code)) {
      e.preventDefault()
      e.stopPropagation()
    } else if (code === 'Space' || code.startsWith('Arrow')) e.preventDefault()
    if (e.repeat) return
    keys.add(code)
    switch (code) {
      case 'Space':
        if (basketball.playing) basketball.press()
        else takeOff()
        e.preventDefault()
        break
      case 'KeyC':
        spawn.open()
        break
      case 'KeyX':
        boost.activate()
        break
      case 'KeyK':
        spawn.pin()
        break
      case 'KeyG':
        perform('wave')
        break
      case 'KeyL':
        perform('kick')
        break
      case 'KeyJ':
        perform('punch')
        break
      case 'KeyV':
        setMode((mode + 1) % 3)
        break
      case 'Digit1':
      case 'Digit2':
      case 'Digit3':
        setMode(Number(code.at(-1)) - 1)
        break
      case 'Digit4':
      case 'Digit5':
        visitSide(code === 'Digit4' ? 0 : 1)
        break
      case 'Digit6':
        $('#selfie').click()
        break
      case 'KeyE':
        interact()
        break
      case 'KeyB':
        $('#buildings').click()
        break
      case 'KeyM':
        $('#map').click()
        break
      case 'KeyT':
        $('#time').click()
        break
      case 'KeyP':
        photo = true
        break
      case 'KeyF':
        $('#full').click()
        break
      case 'KeyH':
        hud.classList.toggle('off')
        break
      case 'KeyR':
        spawn.respawn()
        break
      case 'Slash':
        $('#help').click()
        break
      case 'Escape':
        endPortrait()
        hud.classList.remove('off')
        break
    }
  }, { capture: true })
  window.addEventListener('keyup', (e) => {
    if (hud.inert) return
    const code = gameKey(e)
    keys.delete(code)
    if (code === 'Space') active() ? basketball.release() : basketball.cancel()
  }, { capture: true })
  const stick = $('#joystick')
  function handleStick(e) {
    const rect = viewport.box(stick)
    const point = viewport.point(e)
    joy
      .set((point.x - rect.left - rect.width / 2) / 39, (point.y - rect.top - rect.height / 2) / 39)
      .clampLength(0, 1)
    stick.firstElementChild.style.transform = 'translate(' + joy.x * 32 + 'px,' + joy.y * 32 + 'px)'
  }
  stick.onpointerdown = (e) => {
    stick.setPointerCapture(e.pointerId)
    handleStick(e)
  }
  stick.onpointermove = (e) => {
    if (stick.hasPointerCapture(e.pointerId)) handleStick(e)
  }
  function centerStick() {
    joy.set(0, 0)
    const knob = stick.firstElementChild
    if (knob.style.transform) knob.style.transform = ''
  }
  stick.onlostpointercapture = centerStick
  const touches = new Map()
  // A tab change or a modal can swallow the final pointer-up event.
  function clearInput() {
    basketball.cancel()
    keys.clear()
    velocity.set(0, 0)
    touches.clear()
    centerStick()
    rides.releaseBrake()
  }
  window.addEventListener('blur', clearInput)
  // Opening and closing a dialog can both happen between rendered frames.
  document.addEventListener('focusin', (event) => {
    if (event.target.closest('dialog[open]')) clearInput()
  })
  function zoom(delta) {
    if (selfie) {
      selfie.height = clamp(selfie.height * Math.exp(delta), 0.36, 1.28)
      return
    }
    if (mode === 2) drone = clamp(drone * Math.exp(delta), 86, maxDrone)
    if (mode === 0) distance = clamp(distance * Math.exp(delta), 2.9, 12)
  }
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      zoom(e.deltaY * 0.00125)
    },
    { passive: false },
  )
  canvas.onpointerdown = (e) => {
    if (document.pointerLockElement === canvas) return
    if (e.pointerType === 'mouse' && active()) focusGame(canvas)
    canvas.setPointerCapture(e.pointerId)
    const { x, y } = viewport.point(e)
    touches.set(e.pointerId, new T.Vector2(x, y))
  }
  canvas.onlostpointercapture = (e) => touches.delete(e.pointerId)
  function look(dx, dy) {
    lastDrag = performance.now()
    yaw += dx * (mobile ? 0.0065 : 0.0042)
    pitch = clamp(pitch - dy * 0.0039, mode === 2 ? -1.54 : -1.21, mode === 2 ? -0.31 : mode === 0 ? 0.51 : 1.31)
  }
  bindGameMouse(canvas, () => !selfie && active(), look, notify, () => !touches.size)
  canvas.onpointermove = (e) => {
    const p = touches.get(e.pointerId)
    if (!p) return
    const { x, y } = viewport.point(e)
    if (touches.size > 1) {
      const q = Array.from(touches.values()).find((point) => point !== p)
      const prev = q.distanceTo(p)
      p.set(x, y)
      zoom((prev - q.distanceTo(p)) * 0.006)
    } else if (selfie) {
      selfie.orbit += (x - p.x) * 0.007
      selfie.tilt = clamp(selfie.tilt - (y - p.y) * 0.004, -0.65, 0.36)
      p.set(x, y)
    } else {
      look(x - p.x, y - p.y)
      p.set(x, y)
    }
  }
  // Shorten the camera boom before a wall, gatepost or slope hides the player.
  function boomLength(sz, co, tilt = pitch) {
    const dx = -sz * Math.cos(tilt),
      dz = co * Math.cos(tilt),
      dy = -Math.sin(tilt)
    let max = Math.min(distance, distance + ((room?.e.hall ? 4.78 : 3.36) - distance) * tight)
    for (const b of kit.colliders) {
      if (b.toppled) continue
      const x = pos.x - b.x,
        z = pos.z - b.z
      if (
        b.driven ||
        (b.w < 0.48 && b.d < 0.48) ||
        b.h < 1 ||
        Math.abs(x) + Math.abs(z) > b.w + b.d + distance * 1.5
      )
        continue
      const c = Math.cos(b.rot || 0),
        s = Math.sin(b.rot || 0)
      const px = c * x - s * z,
        pz = s * x + c * z,
        vx = c * dx - s * dz,
        vz = s * dx + c * dz
      const slab = (p, v, w) =>
        Math.abs(v) < 1e-7
          ? Math.abs(p) < w
            ? [-Infinity, Infinity]
            : [Infinity, -Infinity]
          : [(-Math.sign(v) * w - p) / v, (Math.sign(v) * w - p) / v]
      const xx = slab(px, vx, b.w / 2 + 0.19),
        zz = slab(pz, vz, b.d / 2 + 0.19)
      const start = Math.max(0, xx[0], zz[0])
      if (start < Math.min(max, xx[1], zz[1]) && focus.y + dy * start < b.h + 0.26) max = start
    }
    return Math.max(0.1, max)
  }
  const has = (a, b) => Number(keys.has(a) || keys.has(b))
  function update(dt, time, playing) {
    let u = has('KeyD', 'ArrowRight') - has('KeyA', 'ArrowLeft') + joy.x
    let v = has('KeyW', 'ArrowUp') - has('KeyS', 'ArrowDown') - joy.y
    if (!playing) {
      clearInput()
      u = v = 0
    }
    const vehicle = rides.vehicle
    social.tick(dt)
    const kick = social.action?.kind === 'kick' ? social.action : null
    const punch = social.action?.kind === 'punch'
    if (punch || kick || basketball.aiming) {
      u = v = 0
    }
    if (vehicle && mode !== 2) {
      rides.drive(dt, v, u, keys.has('Space') || !playing, pedestrians.people)
      pos.copy(vehicle.position)
      bodyAngle = vehicle.yaw
      if (performance.now() - lastDrag > 1200 && !touches.size) {
        const turn = bodyAngle - yaw
        yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 8))
      }
      u = v = 0
    }
    const n = Math.hypot(u, v),
      c = Math.cos(yaw),
      s = Math.sin(yaw)
    if (selfie && (n > 0.04 || vehicle || punch || kick)) endPortrait()
    const boosted = boost.update(
      dt,
      pos,
      playing && !vehicle && mode !== 2 && !room && !selfie && !basketball.playing,
      n > 0.04,
    )
    const fast = keys.has('ShiftLeft') || keys.has('ShiftRight') || run || boosted
    const maxSpeed = mode === 2 ? (fast ? 175 : 78) : !fast ? 2.05 : room ? 5.25 : boosted ? 15.5 : 8.2
    const t = maxSpeed / Math.max(1, n)
    desired.set((u * c + v * s) * t, (u * s - v * c) * t)
    // Short acceleration and braking phases avoid instantaneous changes in stride.
    const gain = mode === 2 ? 25 : leap.airborne ? 3.8 : n < 0.04 ? 18 : fast ? 8.4 : 13
    velocity.lerp(desired, 1 - Math.exp(-gain * dt))
    if (velocity.lengthSq() < 0.0016) velocity.set(0, 0)
    if (kick || basketball.aiming) velocity.set(0, 0)
    if (room) velocity.clampLength(0, 5.25)
    const dx = velocity.x * dt + (kick ? Math.sin(kick.angle) * kick.advance : 0),
      dz = velocity.y * dt - (kick ? Math.cos(kick.angle) * kick.advance : 0)
    if ((dx || dz) && playing) {
      lastMove = time
      if (mode === 2) {
        fly.x = clamp(fly.x + dx, bounds.left, bounds.right)
        fly.z = clamp(fly.z + dz, bounds.top, bounds.bottom)
      } else {
        const x = pos.x,
          z = pos.z
        moveWithCollisions(pos, dx, dz, kit.colliders)
        separatePeople(pos, pedestrians.people, kit.colliders)
        if (!permitted(pos.x, pos.z)) {
          if (permitted(x, pos.z)) pos.x = x
          else if (permitted(pos.x, z)) pos.z = z
          else pos.set(x, pos.y, z)
        }
        speed = kick ? 0 : Math.min(maxSpeed, Math.hypot(pos.x - x, pos.z - z) / dt)
        const turn = Math.atan2(speed > 0.1 ? pos.x - x : dx, speed > 0.1 ? z - pos.z : -dz) - bodyAngle
        bodyAngle += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 20))
      }
    } else speed = 0
    if (social.action && mode !== 2 && speed < 0.32) {
      const turn = social.action.angle - bodyAngle
      bodyAngle += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 26))
    }
    ;({ room, near } = interiors.update(pos, dt, mode === 2))
    rides.refresh(pos, mode, room)
    pos.y = surfaceHeight(pos.x, pos.z, pos.y) + 0.005
    if (near) {
      const [u, z] = relative(near, pos.x, pos.z)
      if (z < 4.6 && Math.abs(u) < (near.kind === 'link' ? 3.6 : 6.35) && near.kind !== 'gate')
        pos.y = Math.max(near.base - 0.007, pos.y)
    }
    if (room) pos.y = room.e.base + (room.z < -5 && Math.abs(room.x) > 2.3 ? 0.019 : 0.007)
    const cramped = !vehicle && Boolean(room || near)
    tight = T.MathUtils.damp(tight, cramped ? 1 : 0, 8, dt)
    runBlend = T.MathUtils.damp(runBlend, mode !== 2 ? T.MathUtils.smoothstep(speed, 2.05, 5.25) : 0, 7, dt)
    const nextFov =
      normalFov +
      (mode === 0 ? tight * (67 - normalFov) : 0) +
      runBlend * 3.2 +
      (mode !== 2 ? 4.8 * T.MathUtils.smoothstep(speed, 8.2, 15.5) : 0) +
      (vehicle && mode !== 2 ? 10 * T.MathUtils.smoothstep(Math.abs(vehicle.speed), 9, 45) : 0)
    if (!selfie && Math.abs(nextFov - camera.fov) > 0.015) {
      camera.fov = nextFov
      camera.updateProjectionMatrix()
    }
    if (vehicle) pos.copy(vehicle.position)
    if (playing) leap.step(dt, pos.y, room || near)
    const hideJump = !canJump()
    if (jumpButton.hidden !== hideJump) jumpButton.hidden = hideJump
    if (jumpButton.disabled !== leap.airborne) jumpButton.disabled = leap.airborne
    social.resolve()
    basketball.track(pos, !room && !vehicle && mode !== 2 && !leap.airborne)
    if (basketball.playing) {
      $('#social').hidden = true
      if (basketball.aiming) {
        const angle = basketball.aimYaw
        const diff = angle - yaw
        yaw += Math.atan2(Math.sin(diff), Math.cos(diff)) * (1 - Math.exp(-dt * 12))
        bodyAngle = angle
        pitch = T.MathUtils.damp(pitch, mode === 1 ? 0.173 : 0.022, 10, dt)
      }
    }
    basketball.step(dt, yaw, bodyAngle, speed)
    refreshAction()
    const target = mode === 2 ? fly : pos
    if (mode === 2) {
      const altitude = Math.max(86, -drone * Math.sin(pitch))
      camera.near = altitude * 0.15
      camera.updateProjectionMatrix()
      camera.position.set(fly.x - s * drone * Math.cos(pitch), altitude, fly.z + c * drone * Math.cos(pitch))
      speed = 0
    } else if (mode === 1) {
      if (grandTourers[vehicle?.type]) {
        driverEye.fromArray(grandTourers[vehicle.type].eye).applyAxisAngle(vertical, vehicle.body.rot)
        camera.position.copy(pos).add(driverEye)
      } else
        camera.position.set(
          pos.x,
          pos.y +
            (vehicle
              ? vehicle.bike
                ? 1.61
                : Math.max(2.04, vehicle.body.h + 0.35)
              : 1.62 + (kick?.lift ?? leap.lift)),
          pos.z,
        )
      if (vehicle?.bike) {
        camera.position.x += Math.sin(bodyAngle) * 0.1
        camera.position.z -= Math.cos(bodyAngle) * 0.1
      }
      if (social.action) {
        const turn = social.action.angle - yaw
        yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 12))
      }
    } else if (selfie) {
      // Orbit in front of the head without changing the player's movement heading.
      focus.copy(pos)
      focus.y += 1.6
      const angle = bodyAngle + Math.PI + selfie.orbit
      const tilt = selfie.tilt
      const len = Math.min(1.36, boomLength(Math.sin(angle), Math.cos(angle), tilt))
      if (len < 0.49) {
        endPortrait()
        camera.position.set(pos.x, pos.y + 1.62, pos.z)
        notify('面前空间不足，请走到开阔处再拍人像')
      } else {
        const height = Math.max(selfie.height, 0.34 / camera.aspect)
        camera.fov = T.MathUtils.radToDeg(2 * Math.atan(height / (2 * len)))
        camera.updateProjectionMatrix()
        camera.position.set(
          -Math.sin(angle) * len * Math.cos(tilt),
          -len * Math.sin(tilt),
          Math.cos(angle) * len * Math.cos(tilt),
        )
      }
    } else {
      focus.copy(pos)
      const focusHeight = T.MathUtils.lerp(1.025, 2.12, T.MathUtils.smoothstep(distance, 2.9, 5.65))
      focus.y += vehicle
        ? vehicle.bike
          ? 1.51
          : vehicle.type === 'bus'
            ? 1.95
            : grandTourers[vehicle.type]
              ? vehicle.model.h * 0.82
              : 1.36
        : room?.e.hall
          ? 2.04
          : T.MathUtils.lerp(focusHeight, 1.59, tight)
      let len = boomLength(s, c, pitch)
      if (pitch > 0.04) len = Math.min(len, (1.59 - 0.54 * tight) / Math.sin(pitch))
      if (cramped && !room?.e.hall && pitch < -0.02) len = Math.min(len, 1.02 / -Math.sin(pitch))
      if (vehicle && !vehicle.bike && len < (vehicle.type === 'bus' ? 4.5 : 3.85)) {
        len = 0.01
        focus.y = pos.y + Math.max(2.04, vehicle.body.h + 0.35)
      } else if (len < 1.75) {
        len = 0.01
        focus.y = pos.y + 1.62
      } else if (!room?.e.hall) {
        // Frame the full stride even when a doorway shortens the follow camera.
        const eyeLimit = len * Math.tan(T.MathUtils.degToRad(camera.fov / 2)) * 0.76
        focus.y = Math.min(focus.y, pos.y + Math.max(0.94, eyeLimit))
      }
      // Follow part of the rise so the jump remains visible against the ground.
      focus.y += leap.lift * (len < 0.94 ? 1 : cramped ? 0.24 : 0.46)
      camera.position.set(
        pos.x - s * len * Math.cos(pitch),
        focus.y - len * Math.sin(pitch),
        pos.z + c * len * Math.cos(pitch),
      )
      camera.position.y = Math.max(
        surfaceHeight(camera.position.x, camera.position.z, pos.y) + 0.48,
        camera.position.y,
      )
    }
    camera.rotation.set(pitch, -yaw, 0, 'YXZ')
    if (mode === 2) camera.lookAt(fly)
    if (mode === 0 && camera.position.y > focus.y - Math.sin(pitch) * distance + 0.01) {
      camera.lookAt(focus)
    }
    walker.update(
      dt,
      speed,
      bodyAngle,
      (vehicle && !vehicle.bike) ||
        mode === 1 ||
        (!selfie && mode === 0 && Math.hypot(camera.position.x - pos.x, camera.position.z - pos.z) < 0.94),
      social.action,
      vehicle?.bike && (mode !== 1 || Math.cos(bodyAngle - yaw) > 0.78) ? vehicle : null,
      basketball.pose,
      leap,
    )
    if (selfie) {
      head.getWorldPosition(focus)
      focus.y += 0.046
      camera.position.add(focus)
      camera.lookAt(focus)
      // Local soft fill keeps the eyes legible against backlit campus scenery.
      fill.position.copy(camera.position)
      fill.position.y += 0.28
      fill.intensity = (evening ? 0.89 : 1.42) * fill.position.distanceToSquared(focus)
    }
    const mult = mode === 2 ? 3.6 : 1
    sun.target.position.set(Math.round(target.x / 4) * 4, 0, Math.round(target.z / 4) * 4)
    sun.position
      .set(evening ? -192 : 178, evening ? 66 : 143, evening ? 79 : 83)
      .multiplyScalar(mult)
      .add(sun.target.position)
    pedestrians.update(dt, camera)
    traffic.update(dt, pos, camera, pedestrians.people)
    cycles.update(dt, pos, camera, pedestrians.people)
    social.draw(camera, yaw, mode !== 2 && !vehicle && !basketball.playing, rides.nearby)
    basketball.draw(camera)
    missions.update(dt, { pos, yaw, mode, room, active: playing, airborne: leap.airborne })
    scene.fog.density = (evening ? 0.00185 : 0.00146) * (mode === 2 ? clamp(300 / drone, 0.36, 1) : 1)
    waterUpdate(time, camera)
    drizzle(time, !!room || mode === 2)
    night.update(camera)
    weatherFog(scene.fog, climate, camera.position.y)
    map.mark(missions.goal)
    drawMap()
    $('.tip').classList.toggle(
      'fade',
      (time - lastMove < 3.3 && lastMove > 0) ||
        mode === 2 ||
        cramped ||
        !!vehicle ||
        !!rides.label ||
        pedestrians.canTalk(pos) ||
        !!basketball.label ||
        basketball.playing,
    )
  }
  function drawMap() {
    const { x, z } = mode === 2 ? fly : pos
    map(x, z, yaw, false, mode === 2 ? null : room)
  }
  await Promise.all([loader.finish(), sceneryReady()])
  if (stopped || document.documentElement.classList.contains('failed')) return
  let entered = false
  function beginPlay() {
    if (mobile) {
      if ($('#wide').checked) display.enter(true)
      else display.leave()
      resize()
    } else {
      if (!entered) enterGameFullscreen()
      focusGame(canvas)
    }
    if (!entered) stats?.enter(performance.now())
    entered = true
  }
  const head = walker.root.getObjectByName('head')
  dress(walker.root, 0)
  const pedestrians = createPedestrians(
    scene,
    walker,
    kit.colliders,
    surfaceHeight,
    entries,
    campusWalks(campus, kit.colliders),
  )
  social = encounters(pedestrians, pos, kit.colliders, notify)
  spawn = createSpawn(walker, map, {
    beginPlay,
    jump: travelTo,
    restore: setPosition,
    capture: () =>
      mode === 2 || rides.vehicle || leap.airborne
        ? null
        : { x: pos.x, y: pos.y, z: pos.z, yaw, name: $('#place').textContent },
    valid: (p) =>
      p &&
      [p.x, p.y, p.z, p.yaw].every(Number.isFinite) &&
      permitted(p.x, p.z) &&
      typeof p.name === 'string' &&
      !p.deck,
    special: (key) => {
      rides.leave(true)
      const point = rides.getPoint(key === 'bike')
      if (point) setPosition(point)
      else {
        travelTo(0)
        notify('车辆附近没有空位，已返回校门')
      }
    },
  })
  const missions = createAdventures({ hud, travelTo, rides, notify, scene, surfaceHeight, campus })
  const params = new URLSearchParams(location.search)
  if (params.get('time') === 'night') setNight()
  if (params.get('time') === 'dusk') {
    evening = true
    light()
  }
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted || !$('#start').open) return
    clearTraveller()
    missions.reset()
    stats?.exit(performance.now())
    entered = false
    hud.classList.remove('off')
    spawn.reopen()
  })
  let previous = performance.now(),
    tick = 0,
    elapsed = 0
  document.addEventListener('visibilitychange', () => {
    previous = performance.now()
    if (document.hidden) stats?.update(previous, false)
    clearInput()
  })
  function frame(now) {
    if (stopped) return
    const delta = (now - previous) / 1000
    const dt = clamp(delta, 0.001, 0.1)
    previous = now
    const paused = document.hidden || !!document.querySelector('dialog[open]')
    if (entered && stats) {
      stats.update(now, !paused)
      if (!paused && tick % 10 === 0) {
        const stop = nearbyStop(pos.x, pos.z)
        if (stop !== -1) stats.place(stop)
      }
    }
    if (paused) {
      clearInput()
      if (!document.hidden && $('#start').open) spawn.draw(dt)
      if (!document.hidden && $('#atlas').open) drawMap()
      requestAnimationFrame(frame)
      return
    }
    if (!hud.inert) sample(now, delta)
    elapsed += dt
    update(dt, elapsed, !hud.inert)
    render()
    if (photo) {
      photo = false
      const a = document.createElement('a')
      a.download = '浙大华家池校区-' + $('#place').textContent + '.png'
      a.href = canvas.toDataURL('image/png')
      a.click()
      notify('已保存校园照片')
    }
    if (++tick === 2) {
      if (document.documentElement.classList.contains('failed')) return
      window.dispatchEvent(new Event('campus-ready'))
      loading.querySelector('b').style.width = '100%'
      loading.classList.add('done')
      canvas.inert = hud.inert = false
      const start = new URLSearchParams(location.search).get('start')
      const car = traffic.cars.find((v) => v.type === start && grandTourers[v.type])
      const bike = start === 'bike' && cycles.bikes[0]
      const index = car || bike || start === 'gate' ? 0 : stops.findIndex((pt) => pt[6] === start)
      if (index !== -1) {
        spawn.startAt(index)
        if (car || bike) {
          const point = rides.getPoint(!!bike, car || bike)
          if (point) {
            setPosition(point)
            rides.refresh(pos, 0, false)
            interact()
          }
        }
      } else spawn.open()
    }
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
start().catch((e) => {
  console.error(e)
  failed(
    String(e).includes('WebGL')
      ? '无法启动 WebGL 2。请打开浏览器硬件加速并使用新版 Edge 或 Chrome。'
      : '华家池校区的场景或角色未能载入。请检查网络，或关闭其他页面后重试。',
  )
})
