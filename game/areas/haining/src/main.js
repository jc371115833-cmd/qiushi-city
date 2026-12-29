import * as T from 'three'
import { createWalker } from '../../../engine/avatar/walker.js'
import { loadPortraits } from '../../../engine/avatar/faces.js'
import { sceneryReady } from '../../../engine/scene/scenery.js'
import { FixedClock } from '../../../engine/timing.ts'
import { setControlScheme, keyLabel } from '../../../engine/controls.ts'
import { openProfile } from '../../../gameplay/profile.ts'
import { consumeArrival } from '../../../gameplay/travel.ts'
import { GameDisplay, viewport } from '../../../platform/viewport.ts'
import { focusGame } from '../../../platform/gameKeys.ts'
import { RenderPace } from '../../../platform/renderPace.ts'
import { bindHome, refreshHome, consumeResume, rememberArea } from '../../../ui/menu/home'
import { createPauseDialog } from '../../../ui/pause'
import { createWorldMenu } from '../../../ui/world'
import { createDisplay } from '../../../ui/roaming/display.js'
import { createRoamingPhoto } from '../../../ui/photo/roaming'
import { photoStops } from './navigation.js'
import { campusDay } from '../../../ui/roaming/day.js'
import { buildCampus, metres } from './model.js'
import { buildGround } from './ground.js'
import { createRoutes } from './routes.js'
import { openBook } from './book.js'
import { distance, nearest, byId } from './places.js'
import { lamps } from './light.js'
import { landscape } from './landscape.js'
import { landmarks } from './landmarks.js'
import { illuminateLake } from './reflections.js'
import { showcase } from './showcase.js'
import { survey } from './camera.js'
import { visitor } from './player.js'
import { controls } from './input.js'
import { campusMap } from './map.js'
import { panels } from './panels.js'
import { $, shell, notify, hud } from './hud.js'
import './style.css'

const area = 'haining'
const failed = (detail) => window.dispatchEvent(new CustomEvent('campus-load-error', { detail }))
const saveWarning = (status) => status === 'changed' ? '另一页已更新存档，请刷新后再试。'
  : status === 'blocked' ? '存储不可用，本次进度只在此页保留。' : ''

async function start() {
  shell()
  const canvas = $('#world'), stage = $('#stage'), display = new GameDisplay(stage)
  const profile = openProfile(area), stats = bindHome(), clock = new FixedClock()
  const { scene, camera, mobile, render, sample, resize, shadowSize } = createDisplay(canvas, new RenderPace(), () => {
    display.resize()
    return viewport
  }, 3500)
  let stopped = false
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    stopped = true
    failed('图形设备中断，请刷新后重试。')
  })
  canvas.addEventListener('webglcontextrestored', () => location.reload())
  const eyeNear = camera.near
  const sun = new T.DirectionalLight(), ambient = new T.HemisphereLight()
  scene.add(sun, sun.target, ambient)
  sun.castShadow = true
  sun.shadow.mapSize.set(shadowSize, shadowSize)
  Object.assign(sun.shadow.camera, { left: -64, right: 64, bottom: -64, top: 64, near: 1, far: 365 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = 0.037
  sun.shadow.bias = -0.00013
  const model = buildCampus(), ground = buildGround(model), route = createRoutes(ground)
  const journal = openBook(ground), { book } = journal
  const walker = createWalker(scene)
  const [land] = await Promise.all([landscape(scene, model, mobile), walker.ready, loadPortraits()])
  await sceneryReady()
  if (stopped || document.documentElement.classList.contains('failed')) return

  const ornaments = landmarks(land.district, land.kit, model.flagRuns)
  const illuminate = illuminateLake(land.district, land.water)
  const day = campusDay({ scene, ...land, sun, ambient, mobile, profile })
  const player = visitor(scene, land.kit, ground, walker, profile, route, visit, notify)
  const surveyor = survey(camera, canvas, () => {
    $('#home').hidden = !title
    $('#hud').hidden = title
    if (!title) focusGame(canvas)
  })
  const update = hud(book, player, prompt)
  let title = true, hidden = false, last = performance.now(), previousHud = -1, elapsed = 0
  let ui, map, input, pause, menu, resized = false
  const lake = showcase({
    stage, camera, book, photograph,
    enter() {
      freeze()
      $('#hud').hidden = true
    },
    leave() {
      previousHud = -1
      $('#hud').hidden = hidden
      if (stopped || document.hidden) day.tick(0, false)
      else { paint(0, false); focusGame(canvas) }
    },
  })
  const active = () => !title && !surveyor.active && !lake.show.active &&
    !photo.active && !document.hidden && !document.querySelector('dialog[open]')
  function freeze() {
    input.clear()
    player.freeze()
    clock.reset()
    stats?.update(performance.now(), false)
    $('#toast').hidden = true
  }
  function visit(id) {
    if (!journal.visit(id, stats)) return
    const issue = saveWarning(journal.save())
    if (issue) notify(issue)
  }
  function save() {
    if (title) return 'ok'
    day.stage()
    return journal.save()
  }
  function apply() {
    day.apply()
    setControlScheme(profile.state.keys)
    player.avatar()
    if (player.view !== profile.state.camera) player.portrait = null
    player.view = profile.state.camera
    if (title) refreshHome(!!book.visited.length, display.portraitMenu, profile.state.volume)
  }
  function world(tab) {
    if (!title) day.stage()
    menu.open(tab)
  }
  function titlePage() {
    photo.close()
    player.stop()
    stats?.exit(performance.now())
    title = true
    hidden = false
    $('#hud').hidden = true
    $('#home').hidden = false
    display.leave()
    resize()
    apply()
  }
  function go(point) {
    player.travel(point)
    previousHud = -1
    notify('抵达 · ' + (point.name ?? '个人存点'))
    focusGame(canvas)
  }
  function choose(point, wide) {
    if (point.id) book.anchor = point.id
    if (title) begin(point, wide)
    else {
      go(point)
      const message = saveWarning(save())
      if (message) notify(message)
    }
  }
  function begin(point, wide = true) {
    if (!title || menu.active || surveyor.active) return
    title = false
    $('#home').hidden = true
    $('#hud').hidden = false
    display.enter(wide)
    resize()
    rememberArea(area)
    const status = profile.visit()
    apply()
    stats?.enter(performance.now())
    go(point)
    input.enter()
    const message = saveWarning(save()) || saveWarning(status)
    if (message) notify(message)
    menu.prompt()
  }
  function finish(index, points) {
    journal.score(index, points)
    const status = save()
    const shared = profile.save()
    return { remaining: book.best.findIndex((value) => !value), message: saveWarning(status) || saveWarning(shared) }
  }
  function atLake() {
    const shore = byId('lakeside')
    return !player.bike && !player.leap.airborne && book.best.every(Boolean) &&
      distance(player, shore) < 2.8 && ground.clear(player, shore)
  }
  function prompt() {
    if (player.bike) return { dialogue: '', vehicle: '下车' }
    const lamp = player.lamp()
    const dialogue = lamp >= 0 ? lamps[lamp].name : atLake() ? '湖桥映灯' : player.canTalk() ? '和志愿者聊聊' : ''
    return { dialogue, vehicle: player.nearBike() ? '骑上单车' : '' }
  }
  // The lake show has a scripted camera and its own P shortcut. Keep the
  // instantaneous clean JPEG here; free-roam photos use the shared album.
  function photograph(label) {
    try {
      paint(0, false)
      const link = document.createElement('a')
      link.href = canvas.toDataURL('image/jpeg', 0.94)
      if (link.href === 'data:,') return false
      link.download = '海宁-' + label + '.jpg'
      link.click()
      return true
    } catch { return false }
  }
  function action(id, view) {
    if (id.startsWith('world.')) return world(id.slice(6))
    switch (id) {
      case 'start': return begin(byId(book.anchor))
      case 'portrait': return begin(byId(book.anchor), false)
      case 'setup': return ui.setup()
      case 'full': return display.toggleFullscreen().catch(() => notify('当前设备不支持全屏，可继续游玩。'))
      case 'mute':
        profile.update({ volume: profile.state.volume ? 0 : 0.58 })
        return apply()
      case 'how': return ui.guide()
      case 'credits': return ui.credits()
      case 'survey':
        freeze()
        $('#hud').hidden = $('#home').hidden = true
        return surveyor.open(view)
      case 'exit': return titlePage()
      case 'travel': case 'settings': case 'character': return world(id)
      case 'weather': return world('settings')
      case 'escape':
        if (player.portrait) { player.portrait = null; return }
        if (hidden) { hidden = false; $('#hud').hidden = false; return }
        freeze()
        return pause.open()
      case 'missions': return ui.journal()
      case 'garage': return map.show(undefined, 'fleet')
      case 'buildings': return map.show(undefined, 'building')
      case 'map': return map.show()
      case 'selfie': return player.selfie()
      case 'photo':
        if (!active()) return
        player.draw(0, camera)
        map.assist(false)
        return photo.open()
      case 'show': if (active()) lake.start(); return
      case 'perspective': case 'view0': case 'view1': case 'view2':
        player.portrait = null
        player.view = id === 'perspective' ? (player.view + 1) % 3 : Number(id.at(-1))
        profile.update({ camera: player.view })
        return
      case 'mount': return player.mount()
      case 'jump': return player.jump()
      case 'interact': {
        const site = player.lamp()
        if (site >= 0) return ui.play(site)
        if (atLake()) return lake.start()
        if (player.canTalk() && player.greet()) return ui.journal()
        if (player.bike || player.nearBike()) return player.mount()
        return
      }
      case 'pin': {
        if (player.bike || player.leap.airborne) return notify('下车站稳后再记下位置。')
        book.pin = { x: player.x, z: player.z, yaw: player.yaw }
        return notify(saveWarning(save()) || '已记下位置 · ' + keyLabel('reset') + ' 返回')
      }
      case 'reset': return go(book.pin ?? byId(book.anchor))
      case 'hideHud':
        hidden = !hidden
        $('#hud').hidden = hidden
        if (hidden) $('#toast').hidden = true
    }
  }
  input = controls(player, active, () => title && !surveyor.active, action, () => profile.state.sensitivity, prompt)
  const photo = createRoamingPhoto({
    area, campus: '海宁国际', canvas, camera, hud: $('#hud'), actor: walker.root,
    mode: () => player.view, portrait: () => !!player.portrait, stops: photoStops,
    profile, clear: freeze, notify,
  })
  ui = panels({ player, book, pause: freeze, action, go, choose, finish, preview: (point) => map.show(point) })
  map = campusMap({ scene, ground, model, player, book, open: ui.open, close: ui.close, travel: go, action })
  menu = createWorldMenu({
    area, profile, playing: () => !title, apply, applyPortrait: player.avatar,
    map: () => map.show(), garage: () => map.show(undefined, 'fleet'), tasks: ui.journal,
    anchor: ui.setup, help: ui.guide, save, leave: titlePage, pause: freeze,
    recallKey: (scheme) => keyLabel('reset', scheme),
    explore: (id) => map.show(byId(id)),
  })
  pause = createPauseDialog(stage, () => ({
    place: '海宁 · ' + nearest(player).short,
    task: { name: '书院灯影', detail: '已点亮 ' + book.best.filter(Boolean).length + ' / 3' },
    extras: [['survey', '五景取景台', 'eye'], ['full', '全屏', 'full']],
  }), action, () => {
    const local = save(), shared = profile.save()
    if (local === 'changed' || shared === 'changed') return saveWarning('changed')
  })
  window.addEventListener('resize', () => {
    resized = true
    if (title) apply()
  })
  document.addEventListener('keydown', (e) => {
    if (!surveyor.active || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
    if (e.key === 'Escape') { e.preventDefault(); surveyor.close() }
    if (e.code === 'KeyU') $('#camera-nav').hidden = !$('#camera-nav').hidden
  })
  function suspend() {
    freeze()
    if (!title && !menu.active) { save(); profile.save() }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) suspend()
    else last = performance.now()
  })
  window.addEventListener('pagehide', () => { photo.close(); lake.close(); suspend() })
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return
    pause.close()
    profile.refresh()
    menu.restore()
    apply()
  })
  function draw(now) {
    if (stopped || document.documentElement.classList.contains('failed')) return
    requestAnimationFrame(draw)
    if (document.hidden || (title && !surveyor.active && now - last < 39)) return
    const dt = Math.max(0, Math.min(0.1, (now - last) / 1000))
    last = now
    const moving = active()
    if (!title) stats?.update(now, moving)
    if (photo.active) {
      photo.frame(render, resized, dt)
      resized = false
      return
    }
    if (moving) {
      sample(now, dt)
      clock.advance(dt, (step) => player.tick(step, input.read(step)))
    }
    // A resize clears the backing buffer even when a modal pauses play.
    if (!title && !moving && !surveyor.active && !menu.active && !resized && !lake.show.active) return
    resized = false
    paint(dt, moving, now)
  }
  function paint(dt, moving, now = performance.now()) {
    const screening = lake.show.active
    const tick = moving || title || (screening && !lake.show.paused) ? dt : 0
    elapsed += tick
    const overview = title || surveyor.active || screening
    day.tick(moving ? dt : 0, screening)
    if (overview) {
      if (camera.fov !== 56) { camera.fov = 56; camera.updateProjectionMatrix() }
      if (screening) lake.draw(tick)
      else if (!surveyor.active) surveyor.home(elapsed)
      walker.root.visible = false
    } else {
      player.draw(tick, camera)
      if (now - previousHud >= 90 || previousHud < 0) { map.update(now); update(); previousHud = now }
    }
    map.assist(!overview && !hidden && !player.portrait)
    const focus = screening ? lake.focus : surveyor.focus
    const x = focus ? focus.x / metres : title ? 321 : player.x
    const z = focus ? focus.z / metres : title ? 322 : player.z
    sun.target.position.set(Math.round(x * metres), 0, Math.round(z * metres))
    sun.position.copy(sun.target.position).add(new T.Vector3(-75, day.evening ? 37 : 102, 68))
    day.draw(tick, camera, overview || player.view === 2, false)
    land.update(camera, sun, elapsed, day.isNight, day.evening, screening)
    ornaments(Number($('#clock').dataset.minute), elapsed, book.best, day.isNight)
    illuminate(lake.show, camera, book.best, day.isNight, elapsed)
    // The shared fog is tuned for eye height. At the 1.26 km overhead
    // survey position it would otherwise hide nearly the entire plan.
    const near = surveyor.active ? Math.max(eyeNear, (camera.position.y - 60) / 16) : eyeNear
    if (camera.near !== near) {
      camera.near = near
      camera.updateProjectionMatrix()
    }
    const density = scene.fog.density
    if (surveyor.active) scene.fog.density = Math.min(density, 0.16 / Math.max(1, camera.position.y))
    render()
    scene.fog.density = density
  }
  apply()
  const arrival = consumeArrival(area), resume = consumeResume(area)
  if (arrival || resume) begin(byId(arrival ?? book.anchor))
  else {
    const surveyView = new URLSearchParams(location.search).get('survey')
    if (surveyView !== null) action('survey', surveyView)
  }
  draw(performance.now() + 40)
  window.dispatchEvent(new Event('campus-ready'))
  $('[data-boot]').classList.add('done')
  $('[data-boot]').hidden = true
}

start().catch((error) => {
  console.error(error)
  failed('海宁校园加载失败，请刷新或切换校区重试。')
})
