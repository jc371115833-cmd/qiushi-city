import { reportCampusError } from '../../../platform/recovery'
import { chooseView, preferredView } from '../../../engine/camera/views'
import * as T from 'three'
import { createWalker } from '../../../engine/avatar/walker.js'
import { prepareCampusHeads } from '../../../engine/avatar/appearance.js'
import { preparePlayerOutfit } from '../../../ui/session/outfit'
import { sceneryReady } from '../../../engine/scene/scenery.js'
import { GameLoop, SIM_STEP } from '../../../engine/timing.ts'
import { keyLabel } from '../../../engine/controls.ts'
import { personalName } from '../../../engine/physics/wheels.ts'
import { openProfile } from '../../../gameplay/profile.ts'
import { GameDisplay, viewport } from '../../../platform/viewport.ts'
import { bindScopedKeys, focusGame } from '../../../platform/gameKeys.ts'
import { RenderPace } from '../../../platform/renderPace.ts'
import { bindHome, refreshHome, consumeResume, createMuteToggle } from '../../../ui/menu/home'
import { createPauseDialog } from '../../../ui/pause'
import { createSession } from '../../../ui/session/index'
import { createPursuitDisplay } from '../../../ui/hud/pursuit'
import { createDisplay } from '../../../ui/roaming/display.js'
import { createRoamingPhoto } from '../../../ui/photo/roaming'
import { photoStops } from './navigation.js'
import { campusDay } from '../../../ui/roaming/day.js'
import { buildCampus, metres } from './model.js'
import { createFootKit } from '../../../ui/roaming/footKit.js'
import { paperSignal } from '../../../platform/signals.ts'
import { bindRoamingFlight } from '../../../ui/workshop/flight'
import { buildGround, campusAirspace } from './ground.js'
import { createRoutes } from './routes.js'
import { openBook } from './book.js'
import { nearest, byId, places } from './places.js'
import { lamps } from './light.js'
import { landscape } from './landscape.js'
import { birdwatch } from './birdwatch.js'
import { landmarks } from './landmarks.js'
import { illuminateLake } from './reflections.js'
import { showcase } from './showcase.js'
import { survey } from './camera.js'
import { visitor } from './player.js'
import { controls } from './input.js'
import { campusMap } from './map.js'
import { panels, recallKey } from './panels.js'
import { $, shell, notify, hud } from './hud.js'
import './style.css'

const area = 'haining'
const saveWarning = (status) => status === 'changed' ? '另一页已更新存档，请刷新后再试。'
  : status === 'blocked' ? '存储不可用，本次进度只在此页保留。' : ''

async function start() {
  const toolbar = shell(area)
  const canvas = $('#world'), stage = $('#stage'), display = new GameDisplay(stage)
  const profile = openProfile(area), stats = bindHome()
  const toggleMute = createMuteToggle()
  const loop = new GameLoop(canvas, reportCampusError)
  const { scene, camera, mobile, render, sample, resize, shadowSize } = createDisplay(canvas, new RenderPace(), () => {
    display.resize()
    return viewport
  }, 3500)
  const eyeNear = camera.near
  const sun = new T.DirectionalLight(), ambient = new T.HemisphereLight()
  scene.add(sun, sun.target, ambient)
  sun.castShadow = true
  sun.shadow.mapSize.set(shadowSize, shadowSize)
  function shadowFrame(aerial) {
    const span = aerial ? 530 : 64
    if (sun.shadow.camera.right === span) return
    Object.assign(sun.shadow.camera, { left: -span, right: span, bottom: -span, top: span, near: 1, far: aerial ? 2000 : 620 })
    sun.shadow.camera.updateProjectionMatrix()
  }
  shadowFrame(false)
  sun.shadow.normalBias = 0.037
  sun.shadow.bias = -0.00013
  const model = buildCampus(), ground = buildGround(model), route = createRoutes(ground)
  const journal = openBook(ground), { book } = journal
  const walker = createWalker(scene)
  const [land] = await Promise.all([
    landscape(scene, model, mobile), walker.ready, prepareCampusHeads(profile.portrait), preparePlayerOutfit(profile.portrait),
  ])
  await sceneryReady()
  if (loop.stopped || document.documentElement.classList.contains('failed')) return loop.stop()

  const ornaments = landmarks(land.district, land.kit, model.flagRuns)
  const illuminate = illuminateLake(land.district, land.water)
  const day = campusDay({ scene, ...land, sun, ambient, mobile, profile })
  const pursuit = createPursuitDisplay($('#heat'), $('#approach'), notify)
  const player = visitor(scene, land.kit, ground, walker, profile, route, visit, notify, {
    release: () => input.clear(),
    alert(reading) {
      $('#hud').classList.toggle('chasing', !!reading)
      pursuit(reading)
    },
  })
  const surveyor = survey(camera, canvas, () => {
    camera.near = eyeNear
    camera.updateProjectionMatrix()
    $('#home').hidden = playing()
    $('#hud').hidden = !playing() || hidden
    if (playing()) focusGame(canvas)
  })
  const birds = birdwatch(scene, camera, walker.root, journal, () => report(journal.save()))
  const update = hud(book, player, prompt, toolbar, action)
  const homeFocus = new T.Vector3(321 * metres, 0, 322 * metres)
  let hidden = false, previousHud = -1, elapsed = 0, resized = false
  const lake = showcase({
    stage, camera, book, photograph,
    enter() {
      freeze()
      $('#hud').hidden = true
    },
    leave() {
      previousHud = -1
      $('#hud').hidden = hidden
      if (loop.stopped || document.hidden) day.tick(0, false)
      else { paint(0, false); focusGame(canvas) }
    },
  })
  const active = () => playing() && !surveyor.active && !lake.show.active &&
    !photo.active && !document.hidden && !document.querySelector('dialog[open]')
  function clear() {
    flight.clear()
    toolbar.close()
    input.clear()
    player.freeze()
    $('#toast').hidden = true
  }
  function freeze() {
    session.pause()
  }
  function report(status) {
    const issue = saveWarning(status)
    // Finish the title or arrival transition before showing any save failure.
    if (issue) queueMicrotask(() => notify(issue))
  }
  function visit(id) {
    if (journal.visit(id, stats)) report(journal.save())
  }
  function titleControls() {
    refreshHome(!!book.visited.length || profile.state.journey.visited.includes(area), display.portraitMenu, profile.state.volume)
  }
  function apply() {
    day.apply()
    player.avatar()
    player.view = preferredView(profile.state.camera)
    if (!playing()) titleControls()
  }
  function titlePage() {
    photo.close()
    flight.reset()
    player.stop()
    hidden = false
    $('#hud').hidden = true
    $('#home').hidden = false
    titleControls()
  }
  function go(point) {
    if (!player.travel(point, camera.aspect)) return
    flight.reset()
    previousHud = -1
    notify('抵达 · ' + (point.name ?? '个人存点'))
    focusGame(canvas)
  }
  function choose(point, wide) {
    if (player.patrol.active) return notify(player.patrol.blocked())
    if (point.id) book.anchor = point.id
    begin(point, wide)
  }
  function begin(point, wide = true) {
    if (menu.active || surveyor.active) return
    const fresh = session.enter(wide)
    $('#home').hidden = true
    $('#hud').hidden = hidden = false
    go(point)
    if (!display.mobile) input.enter(fresh)
    report(journal.save())
  }
  function finish(index, points) {
    journal.score(index, points)
    day.stage()
    const local = journal.save(), shared = profile.save()
    return { remaining: book.best.findIndex((value) => !value), message: saveWarning(local) || saveWarning(shared) }
  }
  const atLake = () => book.best.every(Boolean) && player.atLake()
  const atBay = () => !flight.active && birds.available(player)
  function prompt() {
    if (player.patrol.stopped) return { dialogue: '', vehicle: '' }
    if (player.bike) {
      const board = player.bike.kind === 'board'
      return { dialogue: '', vehicle: player.view === 2 ? '' : board ? '下板' : '下车', board }
    }
    const lamp = player.lamp()
    const dialogue = lamp >= 0 ? lamps[lamp].name : atLake() ? '湖桥映灯'
      : atBay() ? '观鸟 ' + (book.egrets?.length ?? 0) + '/3' : player.canTalk() ? '和志愿者聊聊' : ''
    const bike = player.view === 2 ? null : player.nearBike()
    const take = !bike && !flight.active && player.canTake()
    const board = take || bike?.kind === 'board'
    return { dialogue, vehicle: take ? '取长板' : !bike ? '' : board ? '上长板' : '骑' + personalName(bike.kind), board }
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
    if (flight.intercept(id) || flight.active && ['survey', 'show', 'view2'].includes(id)) return
    if (player.patrol.active && ['anchor', 'setup', 'show', 'survey', 'pin', 'recall'].includes(id)) return notify(player.patrol.blocked())
    if (id.startsWith('world.')) return world(id.slice(6))
    switch (id) {
      case 'start': return begin(byId(book.anchor))
      case 'portrait': return begin(byId(book.anchor), false)
      case 'anchor': case 'setup': return ui.setup()
      case 'full': return display.toggleFullscreen().catch(() => notify('当前设备不支持全屏，可继续游玩。'))
      case 'mute':
        report(profile.update({ volume: toggleMute(profile.state.volume) }))
        return titleControls()
      case 'how': return ui.guide()
      case 'credits': return ui.credits()
      case 'survey':
        freeze()
        $('#hud').hidden = $('#home').hidden = true
        return surveyor.open(view)
      case 'travel': case 'settings': case 'character': return world(id)
      case 'weather': return world('weather')
      case 'escape':
        if (player.portrait) return action('selfie')
        if (hidden) { hidden = false; $('#hud').hidden = false; return }
        freeze()
        return pause.open()
      case 'boost': return kit.activate()
      case 'item': return kit.launch()
      case 'life': return world('journal')
      case 'missions': return ui.journal()
      case 'garage': return world('garage')
      case 'buildings': return map.show(undefined, 'building')
      case 'map': return map.show()
      case 'wave': case 'punch': case 'kick':
        if (active()) player.perform(id)
        return
      case 'selfie':
        if (player.view === 2 && !player.bike) action('view0')
        player.selfie()
        // P can freeze the HUD before the next throttled refresh.
        return update()
      case 'birdwatch':
      case 'photo':
        if (!active()) return
        if (!flight.active) player.draw(0, camera, day.evening || day.isNight)
        update() // The camera may have backed out of a blocked portrait.
        map.assist(false)
        return photo.open(id === 'birdwatch' && atBay() ? birds.shot() : undefined)
      case 'show': if (active()) lake.start(); return
      case 'perspective': case 'view0': case 'view1': case 'view2': {
        const mode = chooseView(player.view, profile.state.camera, id)
        if ((player.view === 2) !== (mode === 2)) input.clear()
        player.portrait = null
        player.view = mode
        previousHud = -1
        if (mode !== 2) profile.update({ camera: mode })
        return
      }
      case 'mount':
        input.clear()
        previousHud = -1
        return player.mount()
      case 'jump': return player.jump()
      case 'interact': {
        const site = player.lamp()
        if (site >= 0) return ui.play(site)
        if (atLake()) return lake.start()
        if (atBay()) return action('birdwatch')
        if (player.canTalk() && player.greet()) return ui.journal()
        if (profile.state.keys === 'legacy' && (player.bike || player.nearBike())) return action('mount')
        return
      }
      case 'pin': {
        if (player.bike || player.leap.airborne) return notify('下车站稳后再记下位置。')
        book.pin = { x: player.x, z: player.z, yaw: player.yaw }
        return notify(saveWarning(journal.save()) || '已记下位置 · ' + recallKey() + ' 返回')
      }
      case 'reset':
        player.recover()
        previousHud = -1
        return
      case 'recall':
        if (!book.pin && profile.state.keys !== 'legacy') return notify('还没有可用的存点 · 步行时按 ' + keyLabel('pin') + ' 保存')
        input.clear()
        return go(book.pin ?? byId(book.anchor))
      case 'hideHud':
        hidden = !hidden
        $('#hud').hidden = hidden
        if (hidden) $('#toast').hidden = true
    }
  }
  const input = controls(player, active, () => !playing() && !surveyor.active, action, () => profile.state.sensitivity, prompt)
  const photo = createRoamingPhoto({
    area, canvas, camera, hud: $('#hud'), actor: walker.root,
    mode: () => player.view, portrait: () => !!player.portrait, stops: photoStops,
    profile, clear: freeze, notify, subject: birds.subject,
  })
  const flight = bindRoamingFlight({
    canvas, scene, walker, camera, mobile, active, notify, profile,
    landed(p) {
      input.clear()
      player.pilot(0, p.yaw)
      player.freeze()
      player.pitch = player.view === 1 ? 0 : -.096
    },
    terrain: () => campusAirspace(model, ground, metres, land.kit.colliders),
    available: () => player.view !== 2 && !player.portrait && !player.bike && !player.leap.airborne && !player.patrol.active &&
      !player.patrol.stopped && !player.attacking && !lake.show.active && !surveyor.active && !photo.active,
    prepare() {
      input.clear()
      player.freeze()
      player.overview = 0
      player.pitch = -.015
      return player.yaw
    },
  })
  const kit = createFootKit({
    scene,
    floor: (x, z) => ground.height(x / metres, z / metres) * metres,
    spots: places.slice(1).map(point => [point.x * metres, point.z * metres]),
    passable: point => ground.can(point.x / metres, point.z / metres),
    invite: () => player.gesture?.invite,
    signal: cue => paperSignal(cue, profile.state.volume),
    free: () => !player.patrol.active,
    allowed: () => !flight.active && player.view !== 2 && !player.bike && !player.portrait &&
      !player.patrol.stopped && !player.attacking && !player.leap.airborne && !lake.show.active && !surveyor.active && !photo.active,
  })
  const ui = panels({ player, book, pause: freeze, action, go, choose, finish, preview: (point) => map.show(point) })
  const map = campusMap({ area, scene, ground, model, player, book, open: ui.open, close: ui.close, travel: go, action })
  const session = createSession({
    area, profile, display, stats, loop, resize, clear, apply, report,
    checkpoint: journal.save, stage: day.stage, release: titlePage,
    world: {
      blocked: () => player.patrol.blocked(),
      applyPortrait: player.avatar,
      map: () => map.show(), garage: () => map.show(undefined, 'fleet'), tasks: ui.journal,
      borrow(kind) {
        if (flight.active || player.view === 2) return notify('请先回到地面并退出机甲或航拍')
        input.clear()
        player.mount(kind)
        update()
      },
      anchor: ui.setup, help: ui.guide, recallKey, spot: action,
    },
  })
  const { menu, playing, open: world } = session
  const pause = createPauseDialog(stage, () => ({
    place: '海宁 · ' + nearest(player).short,
    task: { name: '书院灯影', detail: '已点亮 ' + book.best.filter(Boolean).length + ' / 3' },
    extras: [['anchor', '本校起点', 'pin'], ['survey', '五景取景台', 'eye'], ['full', '全屏', 'full']],
  }), world, action, session.confirmExit)
  window.addEventListener('resize', () => {
    resized = true
    if (!playing()) titleControls()
  })
  bindScopedKeys(() => surveyor.active, (e) => {
    if (e.repeat) return
    if (e.key === 'Escape') { e.preventDefault(); surveyor.close() }
    if (e.code === 'KeyU') $('#camera-nav').hidden = !$('#camera-nav').hidden
  }, {}, document)
  function suspend() {
    if (!playing() || menu.active) return
    report(journal.save())
    session.suspend()
  }
  // A simple tab switch keeps the shot or lantern puzzle. Leaving the page
  // closes temporary cameras before the browser takes its history snapshot.
  function closeCameras() { photo.close(); lake.close() }
  window.addEventListener('pagehide', closeCameras)
  function restore() {
    pause.close()
    session.restore()
  }
  function paint(dt, moving, now = performance.now()) {
    const title = !playing(), screening = lake.show.active
    const tick = moving || title || (screening && !lake.show.paused) ? dt : 0
    elapsed += tick
    const overview = title || surveyor.active || screening
    if (!moving) day.tick(0, screening)
    const aerial = !overview && player.view === 2
    if (overview) {
      const near = surveyor.active ? Math.max(eyeNear, (camera.position.y - 60) / 16) : eyeNear
      if (camera.fov !== 56 || camera.near !== near) {
        camera.fov = 56
        camera.near = near
        camera.updateProjectionMatrix()
      }
      if (screening) lake.draw(tick)
      else if (!surveyor.active) surveyor.home(elapsed)
      player.hide()
    } else {
      if (flight.active) {
        camera.updateMatrixWorld()
        player.social.update(tick, camera)
      } else player.draw(tick, camera, day.evening || day.isNight)
      if (now - previousHud >= 90 || previousHud < 0) { map.update(now); update(); previousHud = now }
    }
    map.assist(!flight.active && !overview && !aerial && !hidden && !player.portrait)
    const focus = screening ? lake.focus : surveyor.focus ?? (title ? homeFocus : aerial ? player.fly.target : walker.root.position)
    shadowFrame(aerial)
    day.placeSun(focus, aerial)
    day.draw(tick, camera, overview || aerial, false)
    land.update(camera, sun, elapsed + birds.watched, day, screening)
    birds.update(tick, moving && !flight.active && !aerial ? player : null)
    ornaments(Number($('#clock').dataset.minute), elapsed, book.best, day.isNight)
    illuminate(lake.show, camera, book.best, day.isNight, elapsed)
    // The shared fog is tuned for eye height. At the 1.26 km overhead
    // survey position it would otherwise hide nearly the entire plan.
    const density = scene.fog.density
    if (surveyor.active) scene.fog.density = Math.min(density, 0.16 / Math.max(1, camera.position.y))
    render()
    scene.fog.density = density
  }
  await player.avatar()
  session.apply()
  const arrival = session.arrival(), resume = consumeResume(area)
  if (arrival !== null || resume) begin(places[arrival] ?? byId(book.anchor))
  else {
    const surveyView = new URLSearchParams(location.search).get('survey')
    if (surveyView !== null) action('survey', surveyView)
  }
  function renderPhoto() {
    player.social.focus()
    land.update(camera, sun, elapsed + birds.watched, day, false)
    render()
  }
  let ready = false
  loop.start({
    stats, clear, playing: active, active: playing => playing,
    suspend, restore,
    resume() { resized = true },
    failure() { closeCameras(); suspend() },
    interval() {
      if (document.documentElement.classList.contains('failed')) { loop.stop(); return Infinity }
      if (resized || surveyor.active || lake.show.active || photo.active) return 0
      if (!playing()) return 39
      return !menu.active && document.querySelector('dialog[open]') ? Infinity : 0
    },
    before({ playing, stamp, delta }) { if (playing) sample(stamp, delta) },
    update(step) {
      day.tick(step, false)
      const axes = input.read(step)
      if (flight.current?.step(step, elapsed, true, axes, axes.fast, player.yaw, player.pitch, player.view, player.distance)) {
        player.pilot(step, flight.current.p.yaw)
      } else {
        axes.dash = kit.update(step, walker.root.position, player.yaw, true, Math.hypot(axes.x, axes.forward) > .04)
        player.tick(step, axes)
      }
    },
    render({ playing, stamp, dt }, steps) {
      if (photo.active) photo.frame(renderPhoto, resized, dt)
      else if (!playing || steps || resized || previousHud < 0) paint(playing ? steps * SIM_STEP : dt, playing, stamp)
      resized = false
      if (ready) return
      ready = true
      window.dispatchEvent(new Event('campus-ready'))
      $('[data-boot]').classList.add('done')
      $('[data-boot]').hidden = true
      void land.refine({ mobile })
    },
  })
}

start().catch((error) => {
  reportCampusError(error, '海宁校园加载失败。请检查网络后重试，或切换校区。')
})
