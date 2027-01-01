import { MathUtils } from 'three'
import { ThrusterAudio } from '../../engine/flight/thrusterAudio.ts'
import { AirMotion } from '../../engine/physics/airMotion.ts'
import { bindCannonMouse } from '../../engine/flight/cannonMouse.ts'
import { FlightSuit } from '../../engine/flight/flightSuit.ts'
import { FlightView } from '../../engine/flight/flightView.ts'
import { ChestTap } from '../../engine/flight/chestTap.ts'
import { syncGuest, guestRigOf } from '../../engine/avatar/guests.ts'
import { DropPose } from '../../engine/flight/dropPose.ts'
import { armorSize, seatCore, seatedAt } from '../../engine/flight/nanoFit.ts'
import { armorReveal, pilotHiddenAt } from '../../engine/flight/armorReveal.ts'
import { createFlightSpace } from '../../engine/flight/roamingSpace.ts'
import { WALK } from '../../engine/physics/walking.ts'
import { moveWithCollisions } from '../../engine/avatar/walker.js'
import { gameKey, typingIn } from '../../platform/gameKeys.ts'
import { roamingFlightHud } from './flightHud.ts'

// Only the suit owns these shortcuts while equipped. Outside it the same
// physical keys still reach the local campus actions and remappable bindings.
const flightKeys = new Set(['KeyG', 'KeyQ', 'Digit4', 'Numpad4', 'Digit5', 'Numpad5', 'KeyX', 'Space'])
const onFoot = new Set(['mount', 'interact', 'jump', 'wave', 'item', 'challenge', 'kick', 'punch',
  'selfie', 'boost', 'pin', 'recall', 'leftRoom', 'rightRoom', 'reset', 'missions', 'life', 'garage'])

export function flightInputs(canvas, suit, active, signal) {
  const held = new Set()
  let jump = false, release = false, chestRelease = false
  function clear() {
    held.clear()
    jump = release = chestRelease = false
    suit.cancelInput()
  }
  function up(code) {
    if (!held.delete(code)) return
    if (code === 'KeyQ') release = true
    if (code === 'Digit4' || code === 'Numpad4') chestRelease = true
  }
  window.addEventListener('keydown', e => {
    if (e.isComposing || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || typingIn(e.target) || !active() || document.querySelector('dialog[open]')) return
    const code = gameKey(e)
    if (!suit.active || !flightKeys.has(code)) return
    e.preventDefault()
    e.stopImmediatePropagation()
    if (e.repeat) return
    if (code === 'KeyG') return suit.falling ? suit.rearm() : suit.unequip()
    if (code === 'Digit5' || code === 'Numpad5') {
      suit.toggleMissileAim()
      if (suit.missiles.aiming) canvas.dispatchEvent(new Event('qiushi:aim'))
      return
    }
    if (code === 'Space') jump = true
    held.add(code)
  }, {capture:true, signal})
  window.addEventListener('keyup', e => up(gameKey(e)), {capture:true, signal})
  window.addEventListener('blur', clear, {signal})
  document.addEventListener('visibilitychange', clear, {signal})
  signal.addEventListener('abort', clear, {once:true})
  bindCannonMouse(canvas, suit, active, trigger => {
    if (trigger === 'chest') chestRelease = true
    else release = true
  }, signal)
  canvas.addEventListener('pointercancel', clear, {signal})
  document.addEventListener('pointerlockchange', () => {
    if (!document.pointerLockElement) clear()
  }, {signal})
  return {
    clear,
    poll(axes, run, yaw, pitch) {
      const input = {
        ...axes, yaw, pitch, fast: axes.fast || run, jump, release, chestRelease,
        brake: held.has('Space'), look: held.has('KeyX'),
        aim: held.has('KeyQ'),
        chest: held.has('Digit4') || held.has('Numpad4'),
      }
      jump = release = chestRelease = false
      return input
    },
  }
}

// A single context drives the jets and weapons on the current campus.
function flightSound(profile, settings, signal) {
  let ctx, bus, jets, volumeSetting
  const stop = () => jets?.stop()
  // Browsers may suspend the render loop before the first paused tick.
  window.addEventListener('blur', stop, {signal})
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop() }, {signal})
  function close(event) {
    stop()
    if (!event.persisted && ctx) {
      void ctx.close().catch(() => {})
      ctx = bus = jets = undefined
    }
  }
  window.addEventListener('pagehide', close, {signal})
  signal.addEventListener('abort', close, {once:true})
  function unlock() {
    if (!window.AudioContext) return
    if (!ctx) {
      try {
        ctx = new AudioContext()
        bus = ctx.createGain()
        volumeSetting = profile.state.volume
        bus.gain.value = volumeSetting
        bus.connect(ctx.destination)
        jets = new ThrusterAudio(ctx, bus, settings, signal)
      } catch {
        void ctx?.close().catch(() => {})
        ctx = bus = jets = undefined
        return
      }
    }
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {})
  }
  function impact(suit, level) {
    if (profile.state.volume) jets?.impact(suit, level)
  }
  function update(suit, p) {
    if (!ctx || document.hidden) return
    const level = profile.state.volume
    if (level !== volumeSetting) {
      volumeSetting = level
      bus.gain.setTargetAtTime(level, ctx.currentTime, .025)
    }
    if (level) jets.update(suit, p)
    else jets.stop()
  }
  return { unlock, impact, update, stop }
}

export function createRoamingFlight({
  scene, canvas, walker, camera, mobile, active, prepare, available, notify, profile,
  terrain, landmarks, settings, signal, landed, english = () => false,
}) {
  const pos = walker.root.position
  const p = { x: 0, y: 0, z: 0, yaw: 0 }
  const motion = { vx: 0, vy: 0, vz: 0, speed: 0, steer: 0, tilt: 0, lean: 0,
    grounded: true, gliding: false, boosting: false }
  const { colliders, permitted } = terrain
  const space = createFlightSpace(terrain)
  const tap = new ChestTap()
  const drop = new DropPose()
  const airMotion = new AirMotion()
  let view, mask, size, fittedRig, airCamera, shake = 0, boostZoom = 0, slingView = 0
  const sound = flightSound(profile, settings, signal)
  const suit = new FlightSuit({
    p, world: space, groundY: space.groundY, landmarks, supportsSite: space.supportsSite, available, blocked: () => false,
    sfx: (_, level) => sound.impact(suit, level),
    toast(title, hint) {
      if (!english()) return notify(title + ' · ' + hint)
      notify(suit.active ? 'Move into the open to take off, or press G to remove the suit.'
        : 'Finish your activity and stand outside on foot to equip the suit.')
    },
    unavailableHint: '请结束活动，回到室外步行状态',
    send: ({ power }) => { shake = power },
  }, settings)
  const input = flightInputs(canvas, suit, active, signal)
  const show = roamingFlightHud(toggle, english, settings, signal)
  const frame = { p, suit, touch: mobile, clock: 0 }
  let launch
  function toggle() {
    if (!active()) return
    if (suit.available) {
      canvas.dispatchEvent(new Event('qiushi:aim'))
      const yaw = prepare()
      Object.assign(p, motion, { x: pos.x, y: pos.y, z: pos.z, yaw })
      launch = {x:p.x,y:p.y,z:p.z}
      suit.cinematic = settings.animation && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      space.remember(p)
      if (!view) {
        view = new FlightView(settings)
        scene.add(view.root)
      }
      view.root.visible = true
    }
    if (suit.active || suit.available) sound.unlock()
    suit.toggle()
  }

  function restore() {
    drop.restore()
    tap.restore()
    mask?.dispose()
    mask = undefined
  }
  // Pause dialogs stop the simulation clock, so release the audio here as
  // well as on touchdown. A resumed flight starts from its current velocity.
  function clear() {
    airMotion.reset()
    airCamera = undefined
    input.clear()
    sound.stop()
  }
  function reset() {
    restore()
    clear()
    shake = boostZoom = slingView = 0
    size = fittedRig = undefined
    suit.reset()
    if (view) view.root.visible = false
    walker.root.visible = true
    if (!signal.aborted) show(frame, false)
  }
  function dispose() {
    const worn = suit.active
    if (worn) {
      if (!space.disarm(p)) Object.assign(p, launch, motion)
      pos.set(p.x, p.y, p.z)
    }
    if (worn) reset()
    else { clear(); restore() }
    view?.dispose()
    if (worn) landed(p)
  }
  function walk(c, dt) {
    const sin = Math.sin(c.yaw), cos = Math.cos(c.yaw)
    const amount = Math.hypot(c.x, c.forward)
    const speed = (c.fast ? WALK.sprint : WALK.speed) / Math.max(1, amount)
    const x = p.x, z = p.z
    moveWithCollisions(p, (c.x * cos + c.forward * sin) * speed * dt,
      (c.x * sin - c.forward * cos) * speed * dt, colliders)
    if (!permitted(p.x, p.z)) { p.x = x; p.z = z }
    p.vx = (p.x - x) / dt
    p.vz = (p.z - z) / dt
    p.speed = Math.hypot(p.vx, p.vz)
    if (amount > .01 && suit.aim < .05) {
      const delta = c.yaw + Math.atan2(c.x, c.forward) - p.yaw
      p.yaw += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-13 * dt))
    }
    p.y = space.groundY(p.x, p.z) + .005
    space.remember(p)
  }
  function pose(dt, time, yaw, pitch, mode, distance, p) {
    boostZoom = MathUtils.damp(boostZoom, suit.boost, 10, dt)
    const first = mode === 1
    const sin = Math.sin(yaw), cos = Math.cos(yaw)
    slingView = first ? 0 : MathUtils.damp(slingView, suit.airborne && suit.call?.kind === 'cargo' ? 1 : 0, 5, dt)
    const back = first ? 0 : Math.min(7, Math.max(3.4, distance * .74)) + boostZoom + 3.9 * slingView
    const shoulder = first ? 0 : .72
    const height = first ? 1.63 : 1.25 - 1.42 * slingView
    // Sweep the boom out from the player, including its lateral offset.
    for (let d = 0; d <= back; d = Math.min(back, d + .22)) {
      const offset = shoulder * Math.min(1, d)
      const x = p.x - sin * d * Math.cos(pitch) + cos * offset
      const z = p.z + cos * d * Math.cos(pitch) + sin * offset
      const y = Math.max(p.y + height - d * Math.sin(pitch), space.groundY(x, z) + .45)
      if (d && space.hit(x, z, .14, y, .16)) break
      camera.position.set(x, y, z)
      if (d === back) break
    }
    camera.position.y += shake * Math.sin(time * 83) * .27
    shake *= Math.exp(-13 * dt)
    camera.rotation.set(pitch, -yaw, 0, 'YXZ')
    const hide = first || camera.position.distanceToSquared(pos) < 2.25
    drop.restore()
    tap.restore()
    walker.update(dt, 0, p.yaw, hide || suit.fit >= pilotHiddenAt)
    const guest = guestRigOf(walker.root)
    if (!size || guest !== fittedRig) {
      mask?.dispose()
      mask = undefined
      fittedRig = guest
      size = armorSize(walker.root, p.y + .04)
    }
    if (suit.falling || suit.recovering) {
      drop.update(walker.root, time, 1 - MathUtils.smoothstep(suit.fit, .01, .28))
      if (guest) syncGuest(walker.root)
    }
    let core
    if (suit.fit > 0 && suit.fit < pilotHiddenAt && !hide) {
      if (suit.fit < seatedAt) {
        const point = tap.update(walker.root, suit.phase === 'equip' ? suit.fit : 0)
        if (guest) syncGuest(walker.root)
        core = seatCore(point, walker.root, p.y + .04, suit.fit, size)
      }
      mask ??= armorReveal(walker.root)
      mask.update(suit.fit, p.y + .04, size, core?.y)
    } else if (mask) {
      mask.dispose()
      mask = undefined
    }
    frame.clock = time
    const wrist = suit.fit > .27 && suit.fit < .68 ? (guest?.right.hand ?? walker.root.getObjectByName('hand_R')) : undefined
    view.update({ ...frame, p }, camera, hide, wrist, core, size)
  }
  function renderAir(clock, dt, render) {
    const pilot = airMotion.sample(p, clock.alpha)
    const { time, yaw, pitch, mode, distance } = airCamera
    pos.set(pilot.x, pilot.y, pilot.z)
    try {
      pose(dt, clock.renderTime(time), yaw, pitch, mode, distance, pilot)
      show(frame, true, mode === 1)
      render()
    } finally {
      pos.set(p.x, p.y, p.z)
    }
  }
  function step(dt, time, playing, axes, run, yaw, pitch, mode, distance) {
    if (!suit.active) {
      show(frame, playing)
      return false
    }
    if (!playing) { clear(); show(frame, false); return true }
    airMotion.capture(p)
    const assembling = suit.phase === 'equip'
    const c = suit.control(input.poll(axes, run, yaw, pitch), dt)
    if (!suit.active) { reset(); return false }
    if (assembling && !suit.call && suit.targets.length) {
      // Leave clearance from the gate on each campus.
      const sin = Math.sin(yaw), cos = Math.cos(yaw)
      Object.assign(suit.targets[0], { x: p.x + sin * 8 + cos * .72,
        z: p.z - cos * 8 + sin * .72, y: p.y + 1.13 })
    }
    if (suit.airborne) {
      const guiding = space.guiding
      suit.steer(p, c, dt)
      space.move(p, dt, suit.recovering)
      if (!guiding && space.guiding) notify(english() ? 'Landing blocked. Moving to a clear spot.' : '着陆点受阻，正在移向附近空地')
      suit.height = Math.max(0, p.y - space.groundY(p.x, p.z))
      suit.afterDrive()
      if (!suit.active) {
        pos.set(p.x, p.y, p.z)
        reset()
        return false
      }
    } else if (suit.phase === 'ready') walk(c, dt)
    else p.speed = p.vx = p.vz = 0
    sound.update(suit, p)
    pos.set(p.x, p.y, p.z)
    if (suit.airborne) airCamera = { time, yaw, pitch, mode, distance }
    else {
      airCamera = undefined
      pose(dt, time, yaw, pitch, mode, distance, p)
      show(frame, true, mode === 1)
    }
    return true
  }
  return {
    p, suit, reset, step, clear, toggle, dispose, renderAir,
    get renderingAir() { return !!airCamera },
    get active() { return suit.active },
    intercept: command => suit.active && onFoot.has(command),
  }
}
