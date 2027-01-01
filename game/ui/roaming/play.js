import { reportCampusError } from '../../platform/recovery'
import '../hud/roaming'
import { scenePointers } from '../../engine/controls/pointer.ts'
import { WALK, incline, walkStep, clipStride } from '../../engine/physics/walking.ts'
import { striking } from '../../gameplay/interaction'
import { portraitSpan } from '../../engine/camera/lens'
import { getControlScheme, moveAxes, setControlScheme } from '../../engine/controls.ts'
import { createPursuitDisplay } from '../hud/pursuit'
import { interactionButtons } from '../hud/interaction'
import { createRoamingPhoto } from '../photo/roaming'
import { bindRoamingActions } from './actions.js'
import { RecoveryTrail } from '../../engine/physics/recovery.ts'
import { GameLoop } from '../../engine/timing.ts'
import { bindRoamingFlight } from '../workshop/flight'
import { createFootKit } from './footKit.js'
import { createDisplay, loadCampus } from './display.js'
import { RenderPace } from '../../platform/renderPace.ts'
import { mountRoamingHome } from '../menu/roaming'
import { createJump } from '../../engine/physics/jump.js'
import * as T from 'three'
import { prepareCampusHeads } from '../../engine/avatar/appearance.js'
import { preparePlayerOutfit } from '../session/outfit'
import { guestRigOf } from '../../engine/avatar/guests'
import { encounters, separatePeople } from '../../gameplay/roaming/encounters.js'
import { createSpawn } from './spawn.js'
import { rideId, rideSymbol, transport } from './ride.js'
import { grandTourers } from '../../engine/vehicles/drivetrain.js'
import { sceneryReady, sceneryTexture } from '../../engine/scene/scenery.js'
import { GameDisplay, viewport } from '../../platform/viewport.ts'
import { makeKit } from '../../engine/scene/kit.js'
import { resolveAnchor } from '../../gameplay/explorer.js'
import { openProfile } from '../../gameplay/profile.ts'
import { createPatrol } from '../../gameplay/roaming/patrol.js'
import { campusSession } from './session.js'
import { campusDay } from './day.js'
import { runScene } from './loop.js'
import { createInteriors } from '../../engine/scene/interiors.js'
import { createBasketball } from './basketball.js'
import { createSports } from '../../engine/scene/sports.js'
import { createWalker, moveWithCollisions } from '../../engine/avatar/walker.js'
import { $, notify } from './widgets.js'
import { createChaseCamera } from '../../engine/camera/chase.js'
import { driverFov, preferredView, rideYaw } from '../../engine/camera/views'
import { drivingButtons } from '../hud/driving'
import { paperSignal, vehicleSignal } from '../../platform/signals'
import { anchorView, aerialView, roomView, stopView } from '../../engine/scene/arrival.ts'
import { setupRoamingMap } from '../map/roaming.js'

/** A scene adapter supplies landmarks, geometry and activities. All roaming
 * campuses use the same session, controls, clock, camera and movement rules. */
export async function playRoaming(campus) {
  const { id: area, data, stops, nearbyStop, roomModel, permitted, views = {}, extra = [] } = campus
  const clamp = T.MathUtils.clamp
  const canvas = $('#world')
  const hud = $('#hud')
  const loading = $('#loading')
  const { language, mountHome = mountRoamingHome } = campus
  const tr = language?.tr ?? (zh => zh)
  const english = () => !!language?.english
  const profile = openProfile(area)
  setControlScheme(profile.state.keys)
  const stats = mountHome(area)
  if (campus.mapData) $('#mapData').href = campus.mapData
  function failed(error, message) {
    canvas.inert = hud.inert = true
    loading.classList.remove('done')
    reportCampusError(error, message)
  }
  try {
    const { pointAt, programs, relative, roomName, roomLabels = kind => programs[kind] } = roomModel
    const display = new GameDisplay($('#stage'))
    let onTurn
    const { scene, camera, mobile, sample, render, resize, shadowSize } = createDisplay(canvas, new RenderPace(), () => {
      if (display.resize()) onTurn?.()
      return viewport
    }, campus.far)
    const loop = new GameLoop(canvas, failed)
    const walker = createWalker(scene, campus.createPaddler)
    const model = campus.prepare?.()
    const loader = loadCampus(loading, [
      walker.ready, prepareCampusHeads(profile.portrait), preparePlayerOutfit(profile.portrait),
    ], campus.sceneName ?? campus.name, language, campus.sceneNameEn)
    const sky = sceneryTexture('sky')
    sky.mapping = T.EquirectangularReflectionMapping
    const dusk = sceneryTexture('dusk')
    dusk.mapping = T.EquirectangularReflectionMapping
    const kit = makeKit(scene, sky)
    const sun = new T.DirectionalLight(),
      ambient = new T.HemisphereLight()
    sun.castShadow = true
    sun.shadow.mapSize.set(shadowSize, shadowSize)
    sun.shadow.normalBias = 0.032
    sun.shadow.bias = -0.000075
    const fill = new T.PointLight(0xfff4e9, 0, 2.8)
    scene.add(ambient, sun, sun.target, fill)
    let mode = 0, world, missions, observation, companion
    const day = campusDay({ scene, kit, sky, dusk, sun, ambient, mobile, profile, language, onNight: value => world?.onNight?.(value) })
    world = await campus.build({
      scene, kit, loader, model, notify, camera, hud, canvas, clearInput,
      sports: height => createSports(scene, data.sports, kit.colliders, height),
      // A free attempt or a task may own the same timed event. Only count it once.
      onWaterEvent(id, status) { if (!missions?.active) stats?.job(id, status) },
    })
    const { entries, waterUpdate, surfaceHeight, traffic, cycles, kayaking, lookout, cameraActivity } = world
    // Areas whose markers depend on the built scene supply their map here.
    const atlas = world.map ?? campus.map
    const aerial = views.aerial ?? aerialView(atlas.frame)
    const below = world.below ?? (() => false)
    const view = createChaseCamera(camera, kit.colliders, surfaceHeight, world)
    const basketball = createBasketball(scene, data.sports, walker.root.position, language)
    const leap = createJump()
    const boost = createFootKit({
      scene, floor: surfaceHeight, spots: world.boosts, language,
      passable: point => permitted(point.x, point.z),
      invite: () => social.action?.invite,
      signal: cue => paperSignal(cue, profile.state.volume),
      free: () => freePlay() && !patrol.active && !deck,
      allowed: () => !rides.vehicle && mode !== 2 && !room && !selfie && !basketball.playing &&
        !patrol.stopped && !striking(social.action) && !leap.airborne && !flight.active &&
        !cameraActivity?.active && !observation?.cinematic && !photo.active,
    })
    const rides = transport(traffic, cycles, kit.colliders, kayaking, world.gateHint, language)
    let patrol, social, flight,
      spawn,
      lastDrag = 0
    const updateFacades = kit.finish()
    const interiors = createInteriors(scene, kit, entries, roomModel)
    const velocity = new T.Vector2(),
      desired = new T.Vector2()
    let room = null,
      near = null,
      deck = false,
      tight = 0,
      runBlend = 0,
      normalFov = 52,
      actionKey = ''
    const action = $('#action')
    const shortcuts = {}
    const recovery = new RecoveryTrail()
    const pos = walker.root.position
    const fly = new T.Vector3()
    const keys = new Set()
    let yaw = 0,
      pitch = 0,
      distance = 5.65,
      drone = 805,
      bodyAngle = 0,
      walkingYaw = 0
    let speed = 0,
      lastMove = 0
    let selfie = null
    function endPortrait() {
      if (!selfie) return false
      selfie = null
      fill.intensity = 0
      $('#selfie').setAttribute('aria-pressed', 'false')
      return true
    }
    $('#selfie').onclick = () => {
      if (flight?.active) return
      if (leap.airborne) return
      if (selfie) return endPortrait()
      if (basketball.playing) return notify(tr('请先按 E 放球', 'Press E to drop the ball first.'))
      if (rides.vehicle || mode === 2) return notify(tr('请先回到步行状态', 'Return to walking first.'))
      if (mode !== 0) setMode(0)
      selfie = { orbit: 0.14, tilt: -0.045, height: portraitSpan }
      $('#selfie').setAttribute('aria-pressed', 'true')
    }
    function setMode(to) {
      if (flight?.active && to === 2) return
      endPortrait()
      if ((to === 2) !== (mode === 2)) clearInput()
      if (to === 2 && mode !== 2) {
        basketball.drop()
        social?.cancel()
        walkingYaw = yaw
        fly.set(aerial.x, 0, aerial.z)
        drone = aerial.max
        yaw = aerial.yaw
        pitch = aerial.pitch
      } else if (to !== 2) {
        if (mode === 2) yaw = walkingYaw
        pitch = to === 0 ? -0.096 : 0
        if (rides.vehicle) {
          lastDrag = 0
          yaw = rides.vehicle.yaw
          const { bike, type, kayak } = rides.vehicle
          if (kayak) pitch = to === 1 ? -0.28 : -0.285
          else if (bike) pitch = to === 1 ? -0.23 : -0.145
          else pitch = to === 0 ? -0.288 : grandTourers[type] ? -0.17 : -0.13
        }
      }
      mode = to
      const span = mode === 2 ? aerial.shadow : 81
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
        .forEach(el => el.setAttribute('aria-pressed', String(Number(el.getAttribute('data-mode')) === mode)))
      const cockpit = mode === 1 && !!grandTourers[rides.vehicle?.type]
      const paddling = mode === 1 && rides.vehicle?.kayak
      camera.near = mode === 2 ? 1.4 : cockpit || paddling ? 0.042 : 0.19
      normalFov = paddling ? 76 : cockpit ? 73 : mode === 1 ? 69 : mode === 2 ? 56 : 52
      camera.fov = normalFov
      velocity.set(0, 0)
      camera.updateProjectionMatrix()
    }
    function clearTraveller() {
      flight?.reset()
      companion?.leave(true)
      cameraActivity?.close()
      clearInput()
      observation?.end()
      recovery.clear()
      loop.reset()
      actionKey = ''
      $('#indoor').hidden = true
      leap.reset()
      basketball.drop()
      social?.cancel()
      rides.leave(true)
      speed = 0
      lastDrag = 0
    }

    let stopFrame
    function setView(point) {
      stopFrame = undefined
      setMode(point.mode)
      yaw = bodyAngle = point.yaw
      pitch = point.pitch
      distance = point.distance
      if (point.fov != null) {
        camera.fov = normalFov = point.fov
        camera.updateProjectionMatrix()
      }
    }
    function frameStop(i, arrival) {
      const point = stopView(stops, i, camera.aspect)
      views.stop?.(point, i, camera.aspect)
      if (arrival) Object.assign(point, arrival)
      setView(point)
      if (!arrival) stopFrame = { i, point, narrow: camera.aspect < .85 }
      return point
    }
    // Compose the arrival view again when turning a stationary phone. Leave
    // manual turns, zoom, portraits and non-landmark positions untouched.
    function reframeStop() {
      if (!stopFrame || stopFrame.narrow === (camera.aspect < .85)) return
      const { i, point } = stopFrame
      stopFrame = undefined
      if (mode || room || deck || selfie || rides.vehicle) return
      if (Math.abs(yaw - point.yaw) < .01 && Math.abs(pitch - point.pitch) < .01 &&
        Math.abs(distance - point.distance) < .01 && Math.hypot(pos.x - point.x, pos.z - point.z) < .12) frameStop(i)
      else normalFov = camera.aspect < .85 ? views.narrowFov ?? 52 : 52
    }
    function travelTo(i, arrival) {
      if (patrol?.active) {
        notify(patrol.blocked())
        return false
      }
      clearTraveller()
      room = near = null
      deck = false
      tight = 0
      const { name, x, y, z } = frameStop(i, arrival)
      pos.set(x, surfaceHeight(x, z, y) + .005, z)
      map(pos.x, pos.z, yaw, true)
      if (name && loading.classList.contains('done')) notify(tr('已到达 · ', 'Arrived · ') + name)
      return true
    }
    function visit(e, where) {
      if (patrol.active) return notify(patrol.blocked())
      if (where === 'deck' && e !== lookout?.entry) return
      clearTraveller()
      const exit = where === 'outside'
      deck = where === 'deck'
      const point = roomView(e, where, mode)
      views.room?.(point, e, where)
      setView(point)
      const [x, z] = pointAt(e, point.u, point.z)
      pos.set(x, deck ? lookout.height : point.y, z)
      tight = exit ? 0 : 1
      room = exit ? null : { e, x: point.u, z: point.z }
      near = exit ? e : null
      $('#toast').classList.remove('show')
      map(x, z, yaw, true, room, deck)
      if (point.message) notify(point.message)
    }
    const map = setupRoamingMap({
      data, jump: travelTo, entries, visit, vehicles: rides.vehicles,
      locateVehicle(vehicle) {
        const point = rides.getPoint(vehicle.bike, vehicle)
        if (point) setPosition(point)
        else notify(tr('车旁空间不足，请选择其他车辆', 'No room to board here. Try another vehicle.'))
        return !!point
      },
      navigation: {
        scene, colliders: kit.colliders, surfaceHeight, permitted,
        read: () => ({
          pos, vehicle: rides.vehicle, mode, room, deck, airborne: leap.airborne || flight?.active,
          speed, bodyAngle, pursuit: !!patrol?.active,
        }),
      },
    }, atlas)
    function landAt(p) {
      const point = new T.Vector3(p.x, surfaceHeight(p.x, p.z, p.y) + .005, p.z)
      return moveWithCollisions(point, 0, 0, kit.colliders)
    }
    function setPosition(p) {
      clearTraveller()
      room = near = null
      deck = !!p.deck && !!lookout
      const point = anchorView(p)
      views.anchor?.(point, p)
      setView(point)
      tight = 0
      if (deck) {
        pos.set(p.x, lookout.height, p.z)
        lookout.move(pos, 0, 0)
      } else pos.copy(landAt(p))
      notify(campus.objectName?.(p) ?? p.name)
    }
    function perform(kind) {
      if (flight?.active) return
      if (leap.airborne || companion?.active) return
      if (basketball.playing) return notify(tr('请先按 E 放球', 'Press E to drop the ball first.'))
      if (mode !== 2 && !rides.vehicle && active()) {
        if (selfie && kind === 'wave') {
          const shot = selfie
          return social.portraitWave(bodyAngle, () => selfie === shot)
        }
        if (social.begin(kind, yaw) && striking(social.action)) velocity.set(0, 0)
      }
    }

    function interact() {
      if (flight?.active) return
      if (mode === 2 || leap.airborne || !active()) return
      // A teleport and the next key press can share the same rendered frame.
      rides.refresh(pos, mode, room)
      if (rides.vehicle) return
      basketball.track(pos, !room)
      if ((basketball.playing || basketball.label) && basketball.interact()) {
        clearInput()
        social.cancel()
        endPortrait()
        return
      }
      if (companion?.active) {
        if (patrol.active) return notify(patrol.blocked())
        if (companion.respond()) {
          clearInput()
          endPortrait()
          social.waveTo(companion.pin()?.position ?? companion.goal)
        }
        return
      }
      const guide = host(pos), site = exhibit()
      if (guide || site) {
        if (patrol.active) return notify(patrol.blocked())
        clearInput()
        endPortrait()
        social.cancel()
        if (guide) {
          pedestrians.react(guide, 'wave', pos)
          missions.welcome(guide.station)
        } else world.exhibit.open(missions, site)
        return
      }
      if (deck) observation.use()
      else if (room && room.e === lookout?.entry) observation.enter()
      else if (room) visit(room.e, 'outside')
      else if (near) visit(near, 'inside')
    }
    // Direct rides and local activities use the same boarding path. A saved
    // aerial view must not veto a direct start or turn it into a dismount.
    function board() {
      if (rides.vehicle) return
      if (mode === 2) setMode(0)
      mount()
    }
    function mount(kind) {
      if (flight?.active) return
      if (patrol.stopped) return
      if (mode === 2 || !active() || basketball.playing) return
      if (room || deck || leap.airborne) return notify(tr('请先回到室外地面', 'Return to the ground outdoors first.'))
      rides.refresh(pos, mode, room)
      if (rides.vehicle) {
        if (kind) return notify(tr('请先下车', 'Get off first.'))
        const heading = rides.vehicle.yaw,
          p = rides.leave()
        if (p) setPosition(p.name ? p : { x: p.x, y: p.y, z: p.z, yaw: heading, name: tr('已下车', 'Back on foot') })
        return
      }
      if (rides.board(kind ?? (rides.label ? undefined : 'board'), yaw, pedestrians.people)) {
        const ride = rides.vehicle
        profile.ride(rideId(ride))
        social.cancel()
        clearInput()
        recovery.clear()
        setMode(preferredView(profile.state.camera))
        yaw = bodyAngle = rides.vehicle.yaw
        distance = rides.vehicle.kayak
          ? 5.12
          : rides.vehicle.bike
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
    const showActions = interactionButtons(action, interact, () => mount())
    $('#hostPin').onclick = () => {
      if (companion?.active) return companion.action() ? interact() : $('#missionHub').click()
      if (host(pos) && !rides.vehicle) interact()
      else notify(world.hostTip?.() ?? '走近红衣志愿者小潮，按 E 或点「和小潮聊聊」')
    }
    const rooms = [$('#leftRoom'), $('#rightRoom')]
    function visitSide(i) {
      if (leap.airborne) return
      if (mode !== 2 && room?.e.half > 10) visit(room.e, i ? 'right' : 'left')
    }
    function refreshAction() {
      let label = ''
      const allowed = mode !== 2 && !basketball.playing && !leap.airborne
      const take = allowed && !room && !deck && !rides.label && !patrol.stopped && !flight?.active && rides.canTake()
      const vehicle = take ? tr('取长板', 'Get board') : allowed ? rides.label : ''
      const available = allowed && !rides.vehicle && !basketball.label
      const guide = available && !companion?.active && host(pos)
      const site = available && !companion?.active && !guide && exhibit()
      if (allowed && !rides.vehicle) {
        if (basketball.label) label = basketball.label
        else if (companion?.active) label = companion.action()
        else if (guide) label = world.greeting?.(guide) ?? '和小潮聊聊'
        else if (deck) label = observation.label()
        else if (room && room.e === lookout?.entry) label = '登上观景台'
        else if (room) label = tr('回到楼外', 'Go outside')
        else if (site) label = world.exhibit.label(site)
        else if (near) label = tr('进入', 'Enter ') + (campus.objectName?.(near) ?? (near.kind === 'medical' ? '校医院' : near.name))
      }
      const pair = mode !== 2 && room?.e.half > 10
      const side =
        pair && room.e.hall
          ? roomLabels(room.e.kind).indexOf(roomName(room.e, room.x, room.z))
          : pair && room.z < -5 && Math.abs(room.x) > 2.3
            ? Number(room.x > 0)
            : -1
      const ride = rides.vehicle ?? rides.nearby
      const symbol = take ? 'board' : rideSymbol(ride)
      const key = (language?.code ?? '') + label + vehicle + symbol + getControlScheme() + (room?.e.kind || '') + side
      if (key === actionKey) return
      actionKey = key
      action.classList.toggle('hostAction', !!guide || !!(companion?.active && label))
      observation?.showAction(action, deck, label)
      $('#indoor').hidden = !label && !vehicle
      showActions(label, vehicle, symbol)
      if (label && vehicle && getControlScheme() === 'legacy' && english())
        action.nextElementSibling.querySelector('kbd').textContent = 'Tap'
      rooms.forEach((btn, i) => {
        btn.hidden = !pair
        if (pair) {
          const name = roomLabels(room.e.kind)[i]
          btn.querySelector('span').textContent = name
          if (roomModel.doorNumbers) btn.setAttribute('aria-label', roomModel.doorNumbers[i] + ' · ' + name)
          btn.setAttribute('aria-pressed', i === side)
        }
      })
    }
    // Window shortcuts bypass inert elements. Keep them locked with the HUD.
    const active = () => !hud.inert && !document.querySelector('dialog[open]')
    const jumpButton = $('#jump')
    const canJump = () => !flight?.active && !patrol.stopped && mode !== 2 && !rides.vehicle && !basketball.playing
    function takeOff() {
      if (!active() || !canJump() || (social.action && social.action.kind !== 'wave')) return
      if (!leap.launch(pos.y, room || near)) return
      social.cancel()
      endPortrait()
    }
    function challenge() {
      if (!rides.vehicle?.kayak || !active() || mode === 2) return
      clearInput()
      kayaking.challenge()
      if (kayaking.race.next === 0) setMode(mode)
    }
    const driving = () => !!rides.vehicle && mode !== 2 && !patrol.stopped && !flight?.active
    const horn = () => rides.vehicle.kayak ? challenge() : vehicleSignal(rideId(rides.vehicle) === 'bike', profile.state.volume * .61)
    const drivePad = drivingButtons(() => driving() && !rides.vehicle.kayak && active(), horn)
    const pointers = scenePointers({
      canvas, stick: $('#joystick'), active: () => !observation?.cinematic && active(), walk: () => true,
      mouse: { enabled: () => !selfie && !cameraActivity?.active, notify },
      zoom: delta => zoom(delta * 0.00125),
      turn(dx, dy) {
        if (selfie) {
          selfie.orbit += dx * 0.007
          selfie.tilt = clamp(selfie.tilt - dy * 0.004, -0.65, 0.36)
          return
        }
        lastDrag = performance.now()
        const scale = 0.0043 * profile.state.sensitivity
        yaw += dx * scale
        pitch = clamp(pitch - dy * scale, mode === 2 ? -1.54 : -1.21, mode === 2 ? -0.31 : mode === 0 ? 0.51 : 1.31)
      },
    })
    // A tab change or a modal can swallow the final pointer-up event.
    function clearInput() {
      flight?.clear()
      basketball.cancel()
      keys.clear()
      velocity.set(0, 0)
      pointers.clear()
      drivePad.clear()
      rides.releaseButtons()
    }
    // createDisplay also measures during boot, before the pointer handlers exist.
    // Drop old physical coordinates if a browser rotates without pointercancel.
    onTurn = clearInput
    function recover() {
      if (flight?.active) return
      if (patrol.active) return notify(patrol.blocked())
      clearInput()
      leap.reset()
      social.cancel()
      const vehicle = rides.vehicle
      if (vehicle) {
        rides.resetMotion()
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
      notify(tr('已就近复位', 'Position reset nearby.'))
    }
    travelTo(0)
    function zoom(delta) {
      if (selfie) {
        selfie.height = clamp(selfie.height * Math.exp(delta), 0.36, 1.28)
        return
      }
      if (mode === 2) drone = clamp(drone * Math.exp(delta), 86, aerial.max)
      if (mode === 0) distance = clamp(distance * Math.exp(delta), 2.9, 12)
    }

    let frameTime = 0
    function update(dt, time, playing) {
      frameTime = time
      day.tick(playing ? dt : 0, observation?.night ?? false)
      reframeStop()
      const { isNight } = day
      if (cameraActivity?.active) {
        // A local activity owns the camera and input until the player exits.
        // Keep its background alive without advancing the grounded character.
        cameraActivity.update(dt)
        world.update?.(time, day, missions, fill)
        waterUpdate(time, camera)
        day.draw(dt, camera, false, false)
        return
      }
      const axes = moveAxes(keys, pointers.x, pointers.forward, !!rides.vehicle && mode !== 2, true)
      if (flight.current?.step(dt, time, playing, axes, rides.running, yaw, pitch, mode, distance)) {
        bodyAngle = flight.current.p.yaw
        speed = flight.current.p.speed
        drawSurroundings(dt, pos)
        observation?.update(dt, camera)
        world.update?.(time, day, missions, fill)
        waterUpdate(time, camera)
        day.draw(dt, camera, false, false)
        drawMap()
        return
      }
      let u = axes.x, v = axes.forward
      if (!playing || patrol.stopped) {
        clearInput()
        u = v = 0
      }
      const vehicle = rides.vehicle
      social.tick(dt)
      const kick = social.action?.kind === 'kick' ? social.action : null
      const punch = social.action?.kind === 'punch'
      if (striking(social.action) || basketball.aiming) {
        u = v = 0
      }
      if (vehicle && mode !== 2) {
        // A brake applied by a menu must never launch a longboard.
        if (vehicle.kind !== 'board' || playing && !patrol.stopped)
          rides.drive(dt, v, u, keys.has('Space') || !playing || patrol.stopped, pedestrians.people,
            axes.fast, profile.state.weather === 'rain')
        pos.copy(vehicle.position)
        bodyAngle = vehicle.yaw
        if (performance.now() - lastDrag > 1200 && !pointers.dragging) {
          const turn = bodyAngle - yaw
          yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 8))
        }
        u = v = 0
      }
      if (playing) patrol.tick(dt, vehicle, speed, freePlay() && !vehicle?.kayak)
      const n = Math.hypot(u, v),
        c = Math.cos(yaw),
        s = Math.sin(yaw)
      if (selfie && (n > 0.04 || vehicle || punch || kick)) endPortrait()
      const boosted = boost.update(
        dt,
        pos, yaw,
        playing,
        n > 0.04,
      )
      const fast = axes.fast || rides.running || boosted
      let maxSpeed
      if (mode === 2) {
        maxSpeed = fast ? 175 : 78
        const t = maxSpeed / Math.max(1, n)
        desired.set((u * c + v * s) * t, (u * s - v * c) * t)
        velocity.lerp(desired, 1 - Math.exp(-25 * dt))
      } else {
        const pace = !fast && companion?.active ? companion.pace : 0
        const indoor = room && !deck
        const stride = walkStep(velocity.x, velocity.y, u, v, yaw, fast && !indoor, leap.airborne, dt,
          room || boosted || pace ? undefined : angle => incline(pos, angle, surfaceHeight),
          indoor ? WALK.indoor / WALK.speed : pace ? pace / WALK.speed : 1, boosted)
        maxSpeed = stride.maxSpeed
        velocity.set(stride.vx, stride.vz)
      }
      if (mode === 2 && velocity.lengthSq() < 0.0016) velocity.set(0, 0)
      if (kick || basketball.aiming) velocity.set(0, 0)
      if (room && !deck) velocity.clampLength(0, WALK.indoor)
      const dx = velocity.x * dt + (kick ? Math.sin(kick.angle) * kick.advance : 0),
        dz = velocity.y * dt - (kick ? Math.cos(kick.angle) * kick.advance : 0)
      if ((dx || dz) && playing) {
        lastMove = time
        if (mode === 2) {
          fly.x = clamp(fly.x + dx, aerial.left, aerial.right)
          fly.z = clamp(fly.z + dz, aerial.top, aerial.bottom)
        } else {
          const x = pos.x,
            z = pos.z
          if (deck) lookout.move(pos, dx, dz)
          else {
            moveWithCollisions(pos, dx, dz, kit.colliders)
            separatePeople(pos, pedestrians.people, kit.colliders)
          }
          if (!permitted(pos.x, pos.z)) {
            if (permitted(x, pos.z)) pos.x = x
            else if (permitted(pos.x, z)) pos.z = z
            else pos.set(x, pos.y, z)
          }
          speed = kick ? 0 : Math.min(maxSpeed, Math.hypot(pos.x - x, pos.z - z) / dt)
          if (!kick) {
            const clipped = clipStride(velocity.x, velocity.y, pos.x - x, pos.z - z, dt)
            velocity.set(clipped.vx, clipped.vz)
          }
          world.onMove?.(pos, dz)
          const turn = Math.atan2(speed > 0.1 ? pos.x - x : dx, speed > 0.1 ? z - pos.z : -dz) - bodyAngle
          bodyAngle += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * WALK.turn))
        }
      } else speed = 0
      if (social.action && mode !== 2 && speed < 0.32) {
        const turn = social.action.angle - bodyAngle
        bodyAngle += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 26))
      }
      ;({ room, near } = interiors.update(pos, dt, mode === 2))
      if (deck) {
        const e = lookout.entry
        room = { e, x: pos.x - e.x, z: pos.z - e.z }
      }
      rides.refresh(pos, mode, room)
      pos.y = surfaceHeight(pos.x, pos.z, pos.y) + 0.005
      if (near && near !== lookout?.entry) {
        const [u, z] = relative(near, pos.x, pos.z)
        if (z < 4.6 && Math.abs(u) < (near.kind === 'link' ? 3.6 : 6.35) && near.kind !== 'gate')
          pos.y = Math.max(near.base - 0.007, pos.y)
      }
      if (room)
        pos.y = deck
          ? lookout.height
          : room.e.base + (!room.e.hall && room.z < -5 && Math.abs(room.x) > 2.3 ? 0.019 : 0.007)
      const cramped = !vehicle && Boolean(room || near)
      tight = T.MathUtils.damp(tight, cramped ? 1 : 0, 8, dt)
      runBlend = T.MathUtils.damp(runBlend, mode !== 2 ? T.MathUtils.smoothstep(speed, WALK.speed, WALK.sprint) : 0, 7, dt)
      world.adjustHeight?.(pos)
      kayaking?.update(dt, time, mode, missions.regattaActive)
      if (vehicle) pos.copy(vehicle.position)
      const basement = below(pos.x, pos.z, pos.y)
      if (playing) leap.step(dt, pos.y, room || near)
      if (playing && !vehicle && !room && !leap.airborne && mode !== 2) recovery.record(pos)
      const hideJump = !canJump()
      if (jumpButton.hidden !== hideJump) jumpButton.hidden = hideJump
      if (jumpButton.disabled === leap.ready) jumpButton.disabled = !leap.ready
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
      companion?.update(dt, {
        playing, away: !!room || !!vehicle || basketball.playing || patrol.active,
        paused: mode === 2 || !!selfie || leap.airborne,
      })
      refreshAction()
      cameraActivity?.guide(pos, yaw, playing && !companion?.active && !vehicle && !room && !selfie &&
        !basketball.playing && mode !== 2 && !patrol.active)
      const target = mode === 2 ? fly : pos
      if (mode === 2) speed = 0
      if (mode === 1 && social.action && !companion?.active) {
        const turn = social.action.angle - yaw
        yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 12))
      }
      poseCamera(dt, basement)
      drawSurroundings(dt, target)
      social.draw(camera, yaw, mode !== 2 && !vehicle && !basketball.playing, rides.nearby, companion?.pin())
      basketball.draw(camera, walker.root)
      kayaking?.draw(camera, yaw)
      missions.update(dt, { pos, yaw, mode, room, near, deck, isNight, active: playing, airborne: leap.airborne })
      map.mark(missions.goal, missions.active)
      observation?.update(dt, camera)
      world.update?.(time, day, missions, selfie ? null : fill)
      waterUpdate(time, camera)
      day.draw(dt, camera, mode === 2 || !!observation?.cinematic, !!room || basement || (mode === 1 && !!grandTourers[vehicle?.type]))
      drawMap()
      $('.tip').classList.toggle(
        'fade',
        (time - lastMove < 3.3 && lastMove > 0) ||
          mode === 2 ||
          cramped ||
          !!vehicle ||
          !!rides.label ||
          host(pos) ||
          !!basketball.label ||
          basketball.playing,
      )
    }
    // A mode change and P can arrive between physics steps. Pose the same
    // camera and rig the next frame would show, without simulating another tick.
    function poseCamera(dt, basement) {
      const vehicle = rides.vehicle
      const cramped = !vehicle && Boolean(room || near)
      const kick = social.action?.kind === 'kick' ? social.action : null
      const indoorFov = views.indoorFov?.(camera.aspect) ?? 67
      const lens = mode === 0 && !vehicle && !room && companion ? companion.viewFov(normalFov, camera.aspect) : normalFov
      const nextFov = mode === 1 && vehicle && !vehicle.kayak
        ? driverFov(vehicle.kind ?? vehicle.type, camera.aspect, vehicle.speed, vehicle.cycle?.boosting ?? vehicle.boosting)
        : lens +
        (mode === 0 ? tight * (indoorFov - lens) : 0) +
        runBlend * 3.2 +
        (mode !== 2 ? 4.8 * T.MathUtils.smoothstep(speed, WALK.sprint, 15.5) : 0) +
        (vehicle && mode !== 2 ? 10 * T.MathUtils.smoothstep(Math.abs(vehicle.speed), 9, 45) : 0)
      if (!selfie && Math.abs(nextFov - camera.fov) > 0.015) {
        camera.fov = nextFov
        camera.updateProjectionMatrix()
      }
      const cameraYaw = rideYaw(yaw, drivePad.pressed || driving() && keys.has('KeyX'))
      if (!view.aim({
        pos, yaw: cameraYaw, pitch, bodyAngle, mode, room, deck, basement, tight, vehicle, cramped,
        distance, fly, drone, selfie, kick, leap, s: Math.sin(cameraYaw), c: Math.cos(cameraYaw),
      }) && endPortrait()) {
        notify(tr('面前空间不足，请走到开阔处再拍人像', 'Move to an open space for a portrait.'))
        return poseCamera(dt, basement)
      }
      walker.update(
        dt,
        speed,
        bodyAngle,
        (vehicle && !vehicle.bike && !vehicle.kayak) ||
          mode === 1 ||
          (!selfie && mode === 0 && Math.hypot(camera.position.x - pos.x, camera.position.z - pos.z) < 0.94),
        social.action,
        vehicle?.bike && (mode !== 1 || Math.cos(bodyAngle - yaw) > 0.78) ? vehicle : null,
        basketball.pose,
        vehicle?.kayak ? vehicle : null,
        leap,
      )
      if (selfie) {
        fill.distance = 2.8
        view.portrait(head, fill, day.evening, guestRigOf(walker.root))
      }
    }
    function drawSurroundings(dt, target) {
      day.placeSun(target, mode === 2)
      pedestrians.update(dt, camera)
      traffic.update(dt, pos, camera, pedestrians.people)
      cycles.update(dt, pedestrians.people)
    }
    function drawMap() {
      const { x, y, z } = mode === 2 ? fly : pos
      map(x, z, yaw, false, mode === 2 ? null : room, deck, kayaking?.route, mode !== 2 && below(x, z, y))
    }
    await loader.finish()
    await sceneryReady()
    if (loop.stopped || document.documentElement.classList.contains('failed')) return
    const head = walker.root.getObjectByName('head')
    const pedestrians = world.pedestrians(walker)
    const host = pedestrians.guide
    const exhibit = () => !room && world.exhibit?.at(pos)
    const freePlay = () => !missions.active && !missions.goal && !basketball.playing && !room && !companion?.active
    social = (world.encounters ?? encounters)(pedestrians, pos, kit.colliders, notify, () => {
      if (freePlay()) patrol.strike()
    })
    const report = createPursuitDisplay($('#heat'), $('#approach'), notify, english)
    patrol = createPatrol({
      scene, walker, pos, people: pedestrians.people, colliders: kit.colliders,
      surfaceHeight, permitted, notify, clear: clearInput, english,
      alert(reading) {
        hud.classList.toggle('chasing', !!reading)
        if (reading?.bearing !== undefined) reading.bearing -= yaw
        report(reading)
      },
    })
    spawn = createSpawn(walker, map, {
      area, profile, stops, extra, language, labels: campus.labels, cycle: rides.cycle,
      blocked: () => patrol.blocked(),
      busy: () => missions.active || basketball.playing || kayaking?.timing || companion?.active
        ? tr('请先结束当前活动', 'Finish your activity first.') : undefined,
      arrived: () => { if (preferredView(profile.state.camera)) setMode(1) },
      beginPlay: () => session.enter(),
      jump: travelTo,
      resolve: p => resolveAnchor(p, campus, landAt, lookout),
      restore: setPosition,
      capture: () =>
        flight?.active || mode === 2 || rides.vehicle || leap.airborne
          ? null
          : { x: pos.x, y: pos.y, z: pos.z, yaw, ...(lookout ? { deck } : {}), name: $('#place').title || $('#place').textContent },
      special: key => {
        const roomKey = extra.find(item => item.key === key)
        if (roomKey) return visit(entries.find(e => e.kind === roomKey.kind), 'inside')
        rides.leave(true)
        const cycle = rides.cycle(key)
        const point = rides.getPoint(!!cycle, cycle)
        if (point) setPosition(point)
        else {
          travelTo(0)
          notify(tr('车辆附近没有空位，已返回' + stops[0][0], 'No space by the vehicle. Returned to ' + stops[0][7] + '.'))
        }
      },
    })
    await spawn.apply()
    companion = world.companion?.({
      people: pedestrians.people, player: pos, travelTo, changed: () => missions.reset(),
    })
    missions = world.missions({
      blocked: () => patrol.blocked(), stats, hud, travelTo, setPosition, board, rides, notify, scene, surfaceHeight, companion,
      setNight: () => day.tick(0, true),
    })
    observation = lookout?.bind({ $, notify, hud, endPortrait, clearInput, visit, missions, day })
    const photo = createRoamingPhoto({
      area, ...campus.photo, english, canvas, camera, hud, actor: walker.root, mode: () => mode, portrait: () => !!selfie,
      stops, profile, clear: clearInput, notify,
    })
    // Suit ownership is transient. Travelling, respawning and returning to
    // the title clear it without ever writing airborne positions to the save.
    flight = bindRoamingFlight({
      scene, canvas, walker, camera, mobile, notify, profile, english,
      active: () => active() && !photo.active && !cameraActivity?.active && !observation?.cinematic,
      terrain: () => ({ colliders: kit.colliders, entries, data, permitted, surfaceHeight }),
      landed(p) {
        clearInput()
        bodyAngle = p.yaw
        speed = 0
        setMode(mode)
      },
      available: () => mode !== 2 && !selfie && !rides.vehicle && !leap.airborne && !patrol.active &&
        freePlay() && !patrol.stopped && !striking(social.action) && !observation?.cinematic && !cameraActivity?.active && !deck && !below(pos.x, pos.z, pos.y),
      prepare() {
        clearInput()
        social.cancel()
        recovery.clear()
        cameraActivity?.guide(pos, yaw, false)
        speed = 0
        pitch = -.015
        return yaw
      },
    })
    const apply = bindRoamingActions({
      active, keys, shortcuts, clear: clearInput, restoreView: endPortrait,
      basketball, takeOff, perform, visitSide, interact, mount, recover,
      boost, spawn, display, english, challenge: kayaking ? challenge : undefined,
      photo() {
        if (!flight.active && !cameraActivity?.active && !observation?.cinematic && !photo.active)
          poseCamera(0, below(pos.x, pos.z, pos.y))
        photo.open()
      },
      driving, horn,
      mountTarget: () => {
        if (getControlScheme() !== 'legacy' || basketball.playing) return false
        rides.refresh(pos, mode, room)
        return !!rides.vehicle || (!!rides.label || rides.canTake()) && !companion?.active && !basketball.label && !host(pos) && !exhibit() && !near && !room && !deck
      },
      intercept: command => flight.intercept(command) || observation?.interrupt?.(command),
    })
    const session = campusSession({
      borrow: mount,
      area, profile, spawn, missions, shortcuts, apply, day, stats, english,
      clock: loop, clear: clearInput, setMode, mode: () => mode, display, resize, patrol, clearTraveller, map, photo, pointers,
      explore: id => map.showLandmark(campus.findStart(id)),
      activity: () => companion?.active ? companion.departure()
        : basketball.playing ? tr('篮球将归还球场。', 'The ball will return to the court.')
        : kayaking?.timing ? '出发将结束本次划艇计时。' : undefined,
    })
    if (import.meta.env.DEV && location.search.includes('inspect')) {
      Object.assign(window, { client: { profile, session, day, patrol, spawn, missions, rides, pos, walker, flight, map, photo, apply, travelTo, mode: () => mode } })
    }
    runScene({
      loop, session, hud, canvas, loading, stats, pos, sample, clearInput,
      render() {
        if (photo.active) {
          pedestrians.focus()
          waterUpdate(frameTime, camera)
        }
        updateFacades(camera, Math.max(canvas.height, viewport.height))
        map.assist(!hud.inert && !flight.active && !selfie && mode !== 2 && !observation?.cinematic && !companion?.active)
        render()
      },
      update, drawMap, nearbyStop, cinematic: () => !!observation?.cinematic, photo,
      ready() {
        const target = session.arrival()
        if (target !== null) return spawn.startAt(target)
        const start = new URLSearchParams(location.search).get('start')
        const car = traffic.cars.find(v => v.type === start && grandTourers[v.type])
        const bike = rides.cycle(start)
        const index = car || bike || start === 'gate' ? 0 : campus.findStart(start)
        if (index === -1) return spawn.open()
        spawn.startAt(index)
        if (car || bike) {
          const point = rides.getPoint(!!bike, car || bike)
          if (point) {
            setPosition(point)
            board()
          }
        }
        campus.afterStart?.(start, { missions, setPosition, board })
      },
    })
  } catch (e) {
    failed(e, tr(campus.name + '的场景或角色未能载入。请检查网络，或关闭其他页面后重试。',
      'Could not load campus or character data. Check your connection or close other tabs and retry.'))
  }
}
