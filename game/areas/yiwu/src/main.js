import { WALK, incline, strideBlend, walkSpeed } from '../../../engine/physics/walking.ts'
import { getControlScheme, moveAxes, setControlScheme } from '../../../engine/controls.ts'
import { interactionButtons, roamingControls } from '../../../engine/controls/roaming.ts'
import { RecoveryTrail } from '../../../engine/physics/recovery.ts'
import { FixedClock } from '../../../engine/timing.ts'
import { openProfile } from '../../../gameplay/profile.ts'
import { createPatrol } from '../../../gameplay/roaming/patrol.js'
import { separatePeople } from '../../../gameplay/roaming/encounters.js'
import { campusSession } from '../../../ui/roaming/session.js'
import { campusDay } from '../../../ui/roaming/day.js'
import { runScene } from '../../../ui/roaming/loop.js'
import { $, notify } from '../../../ui/roaming/widgets.js'
import { setupMap } from './ui.js'
import * as roomModel from './rooms.js'
import { language, bindLanguage, stationName, objectName, tr } from './language.js'
import { openSlot } from '../../../platform/storage.ts'
import { createPassport } from './gameRules.js'
import { createAdventures } from './adventures.js'
import { atExhibit } from './cities.js'
import { plazaLamp } from './commons.js'
import { createBoost } from '../../../ui/roaming/boost.js'
import { buildDistrict } from './district.js'
import { branchGrounds } from './gardens.js'
import { branchTraffic, campusWalks, labelFleet } from './routes.js'
import './selection.css'
import { createDisplay, loadCampus } from '../../../ui/roaming/display.js'
import { RenderPace } from '../../../platform/renderPace.ts'
import { bindSwitcher } from '../../../platform/switcher.ts'
import '../../../ui/roaming/boost.css'
import './boost.css'
import { createJump } from '../../../engine/physics/jump.js'
import '../../../ui/roaming/jump.css'
import * as T from 'three'
import { dress } from '../../../engine/avatar/appearance.js'
import { loadPortraits } from '../../../engine/avatar/faces.js'
import { encounters } from './encounters.js'
import { createSpawn } from './spawn.js'
import { createTraffic } from '../../../gameplay/roaming/traffic.js'
import { createBikes } from '../../../gameplay/roaming/bikes.js'
import { transport } from '../../../ui/roaming/ride.js'
import { grandTourers } from '../../../engine/vehicles/drivetrain.js'
import { sceneryReady, sceneryTexture } from '../../../engine/scene/scenery.js'
import { GameDisplay, viewport } from '../../../platform/viewport.ts'
import { enableStats } from '../../../platform/analytics.ts'
import { createPedestrians } from './pedestrians.js'
import { makeKit } from '../../../engine/scene/kit.js'
import { createInteriors } from '../../../engine/scene/interiors.js'
import { createBasketball } from '../../../ui/roaming/basketball.js'
import { createSports } from '../../../engine/scene/sports.js'
import { createWalker, moveWithCollisions } from '../../../engine/avatar/walker.js'
import { campus, stops, nearbyStop, anchors } from './locations.js'

const { pointAt, roomLabels, relative } = roomModel
const { data, frame: bounds, permitted } = campus
const maxDrone = Math.min(1600, bounds.size * 1.07)
const clamp = T.MathUtils.clamp
const canvas = $('#world')
const hud = $('#hud')
const loading = $('#loading')
bindSwitcher($('[data-switch-area]'))
const area = campus.id
const profile = openProfile(area)
setControlScheme(profile.state.keys)
const stats = enableStats($('#preferences label'),language)
const passport = createPassport(campus, openSlot(campus.id + '.adventure.1'))
language.connect(passport)
bindLanguage(document)
function failed(message) {
  canvas.inert = hud.inert = true
  loading.classList.remove('done')
  window.dispatchEvent(new CustomEvent('campus-load-error', { detail: message }))
}
async function start() {
  const display = new GameDisplay($('#stage'))
  const { scene, camera, mobile, sample, render, resize } = createDisplay(canvas, new RenderPace(), () => {
    display.resize()
    return viewport
  })
  let stopped = false
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault()
    stopped = true
    failed(tr('图形设备已断开，恢复后将重新载入。也可以刷新页面重试。', 'Graphics disconnected. Wait for the page to reload or refresh to retry.'))
  })
  canvas.addEventListener('webglcontextrestored', () => location.reload())
  const walker = createWalker(scene)
  const loader = loadCampus(loading, [walker.ready, loadPortraits()], '义乌双江湖畔', language, 'the shore of Shuangjiang Lake')
  const sky = sceneryTexture('sky')
  sky.mapping = T.EquirectangularReflectionMapping
  const dusk = sceneryTexture('dusk')
  dusk.mapping = T.EquirectangularReflectionMapping
  const kit = makeKit(scene, sky)
  const sun = new T.DirectionalLight(),
    ambient = new T.HemisphereLight()
  sun.castShadow = true
  const resolution = mobile ? 1536 : 3072
  sun.shadow.mapSize.set(resolution, resolution)
  sun.shadow.normalBias = 0.032
  sun.shadow.bias = -0.000075
  const fill = new T.PointLight(0xfff4e9, 0, 2.8)
  scene.add(ambient, sun, sun.target, fill)
  let mode = 0
  const day = campusDay({
    scene, kit, sky, dusk, sun, ambient, mobile, profile,
    onNight: () => queueMicrotask(timeLabels),
  })
  function timeLabels() {
    const { evening, isNight } = day
    const current = isNight ? tr('夜间', 'Night') : evening ? tr('黄昏', 'Dusk') : tr('晴昼', 'Day')
    const next = isNight ? tr('晴昼', 'Day') : evening ? tr('夜间', 'Night') : tr('黄昏', 'Dusk')
    $('#time span').textContent = current
    $('#time').title = tr('切换至' + next + '，按 T 打开天气设置', 'Switch to ' + next + '. Press T for weather settings.')
    $('#time').setAttribute('aria-label', current + tr('，',', ') + $('#time').title)
  }
  language.watch(timeLabels)
  await loader.phase(tr('正在搭建' + campus.name + '…','Building the Yiwu campus…'))
  const { entries, commons } = buildDistrict(kit, scene, campus)
  createSports(scene, data.sports, kit.colliders, 0.06)
  await loader.phase(tr('正在铺设道路与湖岸…', 'Adding paths and the lakeshore…'))
  const routes = branchTraffic(campus)
  const { waterUpdate, surfaceHeight } = branchGrounds(scene, kit, campus, entries, routes)
  await loader.phase(tr('正在准备校园交通…', 'Preparing campus traffic…'))
  const traffic = createTraffic(scene, kit, data, surfaceHeight, routes)
  const basketball = createBasketball(scene, data.sports, walker.root.position, language)
  const leap = createJump()
  const driverEye = new T.Vector3(),
    vertical = new T.Vector3(0, 1, 0)
  const cycles = createBikes(scene, kit, data, surfaceHeight, routes.bikes)
  labelFleet(routes, traffic, cycles)
  const boost = createBoost(scene, surfaceHeight, routes.boosts, language)
  const rides = transport(traffic, cycles, kit.colliders, undefined, undefined, language)
  let patrol, social,
    spawn,
    lastDrag = 0
  kit.finish()
  const interiors = createInteriors(scene, kit, entries, roomModel)
  const velocity = new T.Vector2(),
    desired = new T.Vector2()
  let room = null,
    near = null,
    tight = 0,
    runBlend = 0,
    normalFov = 52,
    actionKey = ''
  const action = $('#action')
  const shortcuts = {}
  const clock = new FixedClock()
  const recovery = new RecoveryTrail()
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
    if (basketball.playing) return notify(tr('请先按 E 放球', 'Press E to drop the ball first.'))
    if (rides.vehicle || mode === 2) return notify(tr('请先回到步行状态', 'Return to walking first.'))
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
    clearInput()
    recovery.clear()
    clock.reset()
    actionKey = ''
    $('#indoor').hidden = true
    leap.reset()
    basketball.drop()
    social?.cancel()
    rides.leave(true)
    run = false
    $('#run').setAttribute('aria-pressed', 'false')
    speed = 0
    lastDrag = 0
  }
  // Compose the welcome tableau again when rotating a stationary phone.
  // Preserve manual turns, vehicle views, custom positions and portrait shots.
  let stopFrame
  function frameStop(i) {
    const narrow = camera.aspect < 0.85
    const a = stops[i][3] - (narrow && i === 0 ? 0.088 : 0)
    distance = narrow ? (i === 1 ? 8.3 : 6.8) : (i === 0 ? 6.55 : 6.15)
    yaw = bodyAngle = a
    normalFov = camera.fov = narrow ? (i === 0 ? 91 : i === 1 ? 93 : 76) : 52
    camera.updateProjectionMatrix()
    stopFrame = { i, a, narrow }
  }
  window.addEventListener('resize', () => {
    if (mode || room || selfie || rides.vehicle || !stopFrame || stopFrame.narrow === (camera.aspect < 0.85)) return
    const { i, a } = stopFrame
    const [, x, z] = stops[i]
    if (Math.abs(yaw - a) < 0.01 && Math.hypot(pos.x - x, pos.z - z) < 0.12) frameStop(i)
    else {
      normalFov = camera.aspect < 0.85 ? 76 : 52
      stopFrame = null
    }
  })
  function travelTo(i) {
    if (patrol?.active) return notify(patrol.blocked())
    clearTraveller()
    const [, x, z, , height] = stops[i]
    keys.clear()
    room = near = null
    tight = 0
    setMode(0)
    frameStop(i)
    pos.set(x, surfaceHeight(x, z, height) + 0.005, z)
    speed = 0
    pitch = stops[i][5] ?? -0.08
    map(pos.x, pos.z, yaw, true)
    if (i && loading.classList.contains('done')) notify(tr('已到达 · ', 'Arrived · ') + stationName(stops[i]))
  }
  function visit(e, where) {
    if (patrol.active) return notify(patrol.blocked())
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
      else notify(tr('车旁空间不足，请选择其他车辆', 'No room to board here. Try another vehicle.'))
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
    notify(objectName(p))
  }
  function perform(kind) {
    if (leap.airborne) return
    if (basketball.playing) return notify(tr('请先按 E 放球', 'Press E to drop the ball first.'))
    if (mode !== 2 && !rides.vehicle && active()) {
      social.begin(kind, yaw)
      if (kind === 'punch') velocity.multiplyScalar(0.1)
    }
  }
  $('#wave').onclick = () => perform('wave')
  $('#kick').onclick = () => perform('kick')
  $('#punch').onclick = () => perform('punch')
  function interact() {
    if (mode === 2 || leap.airborne || !active() || rides.vehicle) return
    basketball.track(pos, !room)
    if ((basketball.playing || basketball.label) && basketball.interact()) {
      clearInput()
      social.cancel()
      endPortrait()
      return
    }
    if (patrol.active) return notify(patrol.blocked())
    const guide = pedestrians.guide(pos)
    if (guide) {
      clearInput()
      endPortrait()
      social.cancel()
      pedestrians.react(guide, 'wave', pos)
      missions.welcome(guide.station)
      return
    }
    if (!room && atExhibit(pos)) {
      clearInput()
      endPortrait()
      social.cancel()
      missions.letters()
      return
    }
    if (room) visit(room.e, 'outside')
    else if (near) visit(near, 'inside')
  }
  function mount() {
    if (patrol.stopped || mode === 2 || leap.airborne || !active() || basketball.playing) return
    rides.refresh(pos, mode, room)
    if (rides.vehicle) {
      const heading = rides.vehicle.yaw,
        p = rides.leave()
      if (p) setPosition(p.name ? p : { x: p.x, y: p.y, z: p.z, yaw: heading, name: tr('已下车', 'Back on foot') })
      return
    }
    if (rides.label && rides.board()) {
      const ride = rides.vehicle
      profile.ride(ride.bike ? 'bike' : ride.type)
      social.cancel()
      clearInput()
      recovery.clear()
      setMode(profile.state.camera === 1 ? 1 : 0)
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
  }
  const showActions = interactionButtons(action, interact, mount)
  $('#hostPin').onclick = () => {
    if (pedestrians.guide(pos) && !rides.vehicle) interact()
    else notify(tr('请走近伙伴，再按 E 交流','Move closer and press E to talk.'))
  }
  const rooms = [$('#leftRoom'), $('#rightRoom')]
  function visitSide(i) {
    if (leap.airborne) return
    if (mode !== 2 && room?.e.half > 10) visit(room.e, i ? 'right' : 'left')
  }
  rooms.forEach((btn, i) => (btn.onclick = () => visitSide(i)))
  function refreshAction() {
    let label = '', speaking = false
    const guide = pedestrians.guide(pos)
    const allowed = mode !== 2 && !basketball.playing && !leap.airborne
    const vehicle = allowed ? rides.label : ''
    if (allowed && !rides.vehicle) {
      if (basketball.label) label = basketball.label
      else if (guide) {
        speaking = true
        label = tr('和' + guide.name + '聊聊','Talk to ' + (guide.profile ? guide.name : 'Xiaoyi'))
      }
      else if (room) label = tr('回到楼外', 'Go outside')
      else if (atExhibit(pos)) label = tr('看四城来信','City letters')
      else if (near) label = tr('进入','Enter ') + objectName(near)
    }
    const pair = mode !== 2 && room?.e.half > 10
    const side = pair && room.z < -5 && Math.abs(room.x) > 2.3 ? Number(room.x > 0) : -1
    const key = language.code + getControlScheme() + label + vehicle + (room?.e.kind || '') + side
    if (key === actionKey) return
    actionKey = key
    action.classList.toggle('hostAction', speaking)
    $('#indoor').hidden = !label && !vehicle
    showActions(label, vehicle)
    if (label && vehicle && getControlScheme() === 'legacy' && language.english)
      action.nextElementSibling.querySelector('kbd').textContent = 'Tap'
    rooms.forEach((btn, i) => {
      btn.hidden = !pair
      if (pair) {
        btn.querySelector('span').textContent = roomLabels(room.e.kind)[i]
        btn.setAttribute('aria-pressed', i === side)
      }
    })
  }
  $('#full').onclick = async () => {
    try {
      await display.toggleFullscreen()
    } catch {
      notify(tr('当前浏览器不支持全屏', 'Full screen is unavailable in this browser.'))
    }
  }
  $('#run').onclick = () => {
    $('#run').setAttribute('aria-pressed', (run = !run))
  }
  // Window shortcuts bypass inert elements. Keep them locked with the HUD.
  const active = () => !hud.inert && !document.querySelector('dialog[open]')
  const jumpButton = document.createElement('button')
  jumpButton.id = 'jump'
  jumpButton.className = 'glass'
  language.watch(() => {
    jumpButton.textContent = tr('跳','Jump')
    jumpButton.setAttribute('aria-label', tr('跳跃','Jump'))
    jumpButton.title = tr('跳跃（空格）','Jump (Space)')
  })
  jumpButton.hidden = true
  hud.append(jumpButton)
  const canJump = () => !patrol.stopped && mode !== 2 && !rides.vehicle && !basketball.playing
  function takeOff() {
    if (!active() || !canJump() || (social.action && social.action.kind !== 'wave')) return
    if (!leap.launch(pos.y, room || near)) return
    social.cancel()
    endPortrait()
  }
  jumpButton.onclick = takeOff
  const stick = $('#joystick')
  function handleStick(e) {
    const rect = viewport.box(stick)
    const point = viewport.point(e)
    joy
      .set((point.x - rect.left - rect.width / 2) / 39, (point.y - rect.top - rect.height / 2) / 39)
      .clampLength(0, 1)
    stick.firstElementChild.style.transform = 'translate(' + joy.x * 32 + 'px,' + joy.y * 32 + 'px)'
  }
  let stickPointer = null
  stick.onpointerdown = (e) => {
    if (!active() || stickPointer !== null) return
    stickPointer = e.pointerId
    stick.setPointerCapture(e.pointerId)
    handleStick(e)
  }
  stick.onpointermove = (e) => {
    if (e.pointerId === stickPointer && stick.hasPointerCapture(e.pointerId)) handleStick(e)
  }
  function centerStick() {
    stickPointer = null
    joy.set(0, 0)
    const knob = stick.firstElementChild
    if (knob.style.transform) knob.style.transform = ''
  }
  stick.onlostpointercapture = (e) => {
    if (e.pointerId === stickPointer) centerStick()
  }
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
  function recover() {
    if (patrol.active) return notify(patrol.blocked())
    clearInput()
    leap.reset()
    social.cancel()
    run = false
    $('#run').setAttribute('aria-pressed', 'false')
    const vehicle = rides.vehicle
    if (vehicle) {
      vehicle.speed = vehicle.steer = 0
      vehicle.brake = false
    } else {
      const target = recovery.target(pos)
      if (target) {
        const point = pos.clone()
        moveWithCollisions(point, target.x - pos.x, target.z - pos.z, kit.colliders)
        if (permitted(point.x, point.z) && Math.hypot(point.x - target.x, point.z - target.z) < 0.08)
          pos.copy(point)
      }
    }
    recovery.clear()
    setMode(0)
    yaw = vehicle?.yaw ?? bodyAngle
    rides.refresh(pos, mode, room)
    notify(tr('已就近复位','Recovered nearby.'))
  }
  travelTo(0)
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
    canvas.setPointerCapture(e.pointerId)
    const { x, y } = viewport.point(e)
    touches.set(e.pointerId, new T.Vector2(x, y))
  }
  canvas.onlostpointercapture = (e) => touches.delete(e.pointerId)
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
      lastDrag = performance.now()
      yaw += (x - p.x) * (mobile ? 0.0065 : 0.0042) * profile.state.sensitivity
      pitch = clamp(
        pitch - (y - p.y) * 0.0039 * profile.state.sensitivity,
        mode === 2 ? -1.54 : -1.21,
        mode === 2 ? -0.31 : mode === 0 ? 0.51 : 1.31,
      )
      p.set(x, y)
    }
  }
  // Shorten the camera boom before a wall, gatepost or slope hides the player.
  function boomLength(sz, co, tilt = pitch) {
    const dx = -sz * Math.cos(tilt),
      dz = co * Math.cos(tilt),
      dy = -Math.sin(tilt)
    let max = Math.min(distance, distance + (3.36 - distance) * tight)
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
  function update(dt, time, playing) {
    day.tick(playing ? dt : 0, false)
    const { evening, isNight } = day
    const axes = moveAxes(keys, joy.x, -joy.y, !!rides.vehicle && mode !== 2, true)
    let u = axes.x, v = axes.forward
    if (!playing || patrol.stopped) {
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
      if (vehicle.bike) vehicle.sprint = axes.fast
      rides.drive(dt, v, u, keys.has('Space') || !playing || patrol.stopped, pedestrians.people)
      pos.copy(vehicle.position)
      bodyAngle = vehicle.yaw
      if (performance.now() - lastDrag > 1200 && !touches.size) {
        const turn = bodyAngle - yaw
        yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 8))
      }
      u = v = 0
    }
    if (playing) patrol.tick(dt, vehicle, speed, !missions.goal && !basketball.playing && !room)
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
    const fast = axes.fast || run || boosted
    const hill = mode !== 2 && !leap.airborne && !room && n > 0.01
      ? incline(pos, yaw + Math.atan2(u, v), surfaceHeight) : 0
    const maxSpeed = mode === 2 ? (fast ? 175 : 78) : boosted ? 15.5 : walkSpeed(fast, hill)
    const t = maxSpeed / Math.max(1, n)
    desired.set((u * c + v * s) * t, (u * s - v * c) * t)
    velocity.lerp(desired, mode === 2 ? 1 - Math.exp(-25 * dt) : strideBlend(n, leap.airborne, dt))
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
        bodyAngle += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * WALK.turn))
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
    runBlend = T.MathUtils.damp(runBlend, mode !== 2 ? T.MathUtils.smoothstep(speed, WALK.speed, WALK.sprint) : 0, 7, dt)
    // A portrait display needs a wider lens for both halves of the bilingual lobby sign.
    const indoorFov = T.MathUtils.lerp(96, 67, T.MathUtils.smoothstep(camera.aspect, 0.46, 0.97))
    const nextFov =
      normalFov +
      (mode === 0 ? tight * (indoorFov - normalFov) : 0) +
      runBlend * 3.2 +
      (mode !== 2 ? 4.8 * T.MathUtils.smoothstep(speed, WALK.sprint, 15.5) : 0) +
      (vehicle && mode !== 2 ? 10 * T.MathUtils.smoothstep(Math.abs(vehicle.speed), 9, 45) : 0)
    if (!selfie && Math.abs(nextFov - camera.fov) > 0.015) {
      camera.fov = nextFov
      camera.updateProjectionMatrix()
    }
    if (vehicle) pos.copy(vehicle.position)
    if (playing) leap.step(dt, pos.y, room || near)
    if (playing && !vehicle && !room && !leap.airborne && mode !== 2) recovery.record(pos)
    const hideJump = !canJump()
    if (jumpButton.hidden !== hideJump) jumpButton.hidden = hideJump
    const disableJump = !leap.ready
    if (jumpButton.disabled !== disableJump) jumpButton.disabled = disableJump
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
        notify(tr('面前空间不足，请走到开阔处再拍人像', 'Move to an open space for a portrait.'))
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
        : T.MathUtils.lerp(focusHeight, 1.59, tight)
      let len = boomLength(s, c, pitch)
      if (pitch > 0.04) len = Math.min(len, (1.59 - 0.54 * tight) / Math.sin(pitch))
      if (cramped && pitch < -0.02) len = Math.min(len, 1.02 / -Math.sin(pitch))
      if (vehicle && !vehicle.bike && len < (vehicle.type === 'bus' ? 4.5 : 3.85)) {
        len = 0.01
        focus.y = pos.y + Math.max(2.04, vehicle.body.h + 0.35)
      } else if (len < 1.75) {
        len = 0.01
        focus.y = pos.y + 1.62
      } else {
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
      null,
      leap,
    )
    if (selfie) {
      head.getWorldPosition(focus)
      focus.y += 0.046
      camera.position.add(focus)
      camera.lookAt(focus)
      // Local soft fill keeps the eyes legible against backlit campus scenery.
      fill.distance = 2.8
      fill.position.copy(camera.position)
      fill.position.y += 0.28
      fill.intensity = (evening ? 0.89 : 1.42) * fill.position.distanceToSquared(focus)
    } else {
      // Reuse the portrait light, keeping the shader's light count stable.
      fill.position.copy(plazaLamp)
      fill.distance = 17
      fill.intensity = isNight ? 98 : evening ? 23 : 0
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
    commons.update(time, isNight, missions.stamps)
    waterUpdate(time, camera)
    day.draw(dt, camera, mode === 2, !!room || (mode === 1 && !!grandTourers[vehicle?.type]))
    map.mark(missions.goal)
    drawMap()
    $('.tip').classList.toggle(
      'fade',
      (time - lastMove < 3.3 && lastMove > 0) ||
        mode === 2 ||
        cramped ||
        !!vehicle ||
        !!rides.label ||
        pedestrians.guide(pos) ||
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
    }
    if (!entered) stats?.enter(performance.now())
    entered = true
    session.enter()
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
  const english = () => language.english
  patrol = createPatrol({
    english,
    scene, walker, hud, pos, people: pedestrians.people, colliders: kit.colliders,
    surfaceHeight, permitted, notify, clear: clearInput,
  })
  spawn = createSpawn(walker, map, {
    area, profile, stops,
    blocked: () => patrol.blocked(),
    arrived: () => { if (profile.state.camera) setMode(profile.state.camera) },
    beginPlay,
    jump: travelTo,
    restore: setPosition,
    capture: () =>
      mode === 2 || rides.vehicle || leap.airborne
        ? null
        : { x: pos.x, y: pos.y, z: pos.z, yaw, name: $('#place').title || $('#place').textContent },
    valid: (p) =>
      p &&
      [p.x, p.y, p.z, p.yaw].every(Number.isFinite) &&
      permitted(p.x, p.z) &&
      typeof p.name === 'string',
    special: (key) => {
      rides.leave(true)
      const point = rides.getPoint(key === 'bike')
      if (point) setPosition(point)
      else {
        travelTo(0)
        notify(tr('车辆附近没有空位，已返回迎新广场', 'No space by the vehicle. Returned to Welcome Plaza.'))
      }
    },
  })
  const missions = createAdventures({ passport, hud, travelTo, rides, notify, scene, surfaceHeight, campus, walls: kit.colliders })
  const apply = roamingControls({
    active, keys, shortcuts, clear: clearInput,
    mountTarget: () => {
      if (getControlScheme() !== 'legacy' || basketball.playing) return false
      rides.refresh(pos, mode, room)
      return !!rides.vehicle || !!rides.label && !basketball.label && !pedestrians.guide(pos) && !atExhibit(pos) && !near && !room
    },
    intercept: (command) => {
      if (command === 'escape' && (selfie || hud.classList.contains('off'))) {
        endPortrait()
        hud.classList.remove('off')
        return true
      }
      return false
    },
    release: () => basketball.release(),
    commands: {
      jump: () => basketball.playing ? basketball.press() : takeOff(),
      boost: () => boost.activate(),
      pin: () => spawn.pin(),
      wave: () => perform('wave'),
      kick: () => perform('kick'),
      punch: () => perform('punch'),
      leftRoom: () => visitSide(0),
      rightRoom: () => visitSide(1),
      selfie: () => $('#selfie').click(),
      interact, mount, reset: recover,
      missions: () => $('#missionHub').click(),
      map: () => $('#map').click(),
      buildings: () => $('#buildings').click(),
      garage: () => { $('#map').click(); $('#fleetTab').click() },
      photo: () => { photo = true },
      full: () => $('#full').click(),
      hideHud: () => hud.classList.toggle('off'),
      how: () => $('#help').click(),
    },
  })
  $('#shot').onclick = () => apply('photo')
  const session = campusSession({
    area, anchors, profile, spawn, missions, shortcuts, apply, day, stats,
    english,
    clock, clear: clearInput, setMode, mode: () => mode, playing: () => entered,
    blocked: () => patrol.blocked(),
    // The guided passport tour resumes from its checkpoint after a trip.
    activity: () => basketball.playing ? tr('篮球将归还球场。', 'The ball will return to the court.') : undefined,
    leave() {
      clearTraveller()
      missions.reset()
      stats?.exit(performance.now())
      entered = false
    },
  })
  if (import.meta.env.DEV && location.search.includes('inspect')) {
    Object.assign(window, { client: { profile, session, day, patrol, spawn, missions, rides, pos, walker, apply, travelTo, mode: () => mode } })
  }
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted || (entered && !$('#start').open)) return
    clearTraveller()
    missions.reset()
    stats?.exit(performance.now())
    entered = false
    hud.classList.remove('off')
    spawn.reopen()
  })
  runScene({
    english,
    name: campus.name, clock, hud, canvas, loading, stats, spawn, pos, sample, render, clearInput,
    update, drawMap, nearbyStop, stopped: () => stopped, entered: () => entered,
    cinematic: () => false,
    shutter() { const shot = photo; photo = false; return shot },
    ready() {
      const target = session.arrival()
      if (target !== null) return spawn.startAt(target)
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
            mount()
          }
        }
      } else spawn.open()
    },
  })
}
start().catch((e) => {
  console.error(e)
  failed(
    String(e).includes('WebGL')
      ? tr('无法启动 WebGL 2。请打开浏览器硬件加速并使用新版 Edge 或 Chrome。', 'WebGL 2 is unavailable. Enable hardware acceleration in a recent version of Edge or Chrome.')
      : tr('一带一路国际医学院的场景或角色未能载入。请检查网络，或关闭其他页面后重试。', 'Could not load Yiwu campus or character data. Check your connection or close other tabs and retry.'),
  )
})
