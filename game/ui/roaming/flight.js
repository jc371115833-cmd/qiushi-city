import { FlightSuit } from '../../engine/flight/flightSuit.ts'
import { FlightView } from '../../engine/flight/flightView.ts'
import { armorReveal } from '../../engine/flight/armorReveal.ts'
import { createFlightSpace } from '../../engine/flight/roamingSpace.ts'
import { WALK } from '../../engine/physics/walking.ts'
import { moveWithCollisions } from '../../engine/avatar/walker.js'
import { gameKey, typingIn } from '../../platform/gameKeys.ts'
import { roamingFlightHud } from './flightHud.ts'

// Only the suit owns these shortcuts while equipped. Outside it the same
// physical keys still reach the local campus actions and remappable bindings.
const flightKeys = new Set(['KeyG', 'KeyQ', 'Digit4', 'Numpad4', 'KeyX', 'Space'])
const onFoot = new Set(['mount', 'interact', 'jump', 'wave', 'item', 'challenge', 'kick', 'punch',
  'selfie', 'boost', 'pin', 'recall', 'leftRoom', 'rightRoom', 'reset', 'missions', 'life', 'garage'])

function flightInputs(canvas, suit, active, toggle) {
  const held = new Set()
  let jump = false, release = false, chestRelease = false
  function clear() {
    held.clear()
    jump = release = chestRelease = false
    suit.cancelInput()
  }
  function up(code) {
    if (!held.delete(code)) return
    if (code === 'KeyQ' || code === 'palm') release = true
    if (code === 'Digit4' || code === 'Numpad4' || code === 'chest') chestRelease = true
  }
  window.addEventListener('keydown', e => {
    if (e.isComposing || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || typingIn(e.target) || !active()) return
    const code = gameKey(e)
    const equip = code === 'Digit8' || code === 'Numpad8'
    if (!equip && !(suit.active && flightKeys.has(code))) return
    e.preventDefault()
    e.stopImmediatePropagation()
    if (e.repeat) return
    if (equip) return toggle()
    if (code === 'KeyG') return suit.unequip()
    if (code === 'Space') jump = true
    held.add(code)
  }, true)
  window.addEventListener('keyup', e => up(gameKey(e)), true)
  window.addEventListener('blur', clear)
  document.addEventListener('visibilitychange', clear)
  // Unlocked drags turn the camera. Clicking to regain lock must not fire.
  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.altKey || document.pointerLockElement !== canvas || !active() || !suit.active) return
    if (e.button === 0) held.add('palm')
    if (e.button === 2) held.add('chest')
  })
  function releaseMouse(e) {
    if (e.pointerType !== 'mouse') return
    if (!(e.buttons & 1)) up('palm')
    if (!(e.buttons & 2)) up('chest')
  }
  window.addEventListener('pointerup', releaseMouse, true)
  window.addEventListener('pointermove', releaseMouse, true)
  canvas.addEventListener('pointercancel', clear)
  document.addEventListener('pointerlockchange', () => {
    if (!document.pointerLockElement) clear()
  })
  return {
    clear,
    poll(axes, run, yaw, pitch) {
      const input = {
        ...axes, yaw, pitch, fast: axes.fast || run, jump, release, chestRelease,
        brake: held.has('Space'), look: held.has('KeyX'),
        aim: held.has('KeyQ') || held.has('palm'),
        chest: held.has('Digit4') || held.has('Numpad4') || held.has('chest'),
      }
      jump = release = chestRelease = false
      return input
    },
  }
}

// Short, filtered mechanical transients. Create the audio context only on
// a player gesture and keep the noise buffer for subsequent discharges.
function flightSound(profile) {
  let ctx, buffer
  return (name, volume) => {
    volume *= profile.state.volume
    if (!volume || !window.AudioContext) return
    if (!ctx) {
      try { ctx = new AudioContext() } catch { return }
      buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
      const samples = buffer.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    }
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain()
    source.buffer = buffer
    const impact = name === 'impact' || name === 'boost'
    const t = ctx.currentTime, duration = impact ? .64 : name === 'shoot' ? .3 : .15
    filter.frequency.setValueAtTime(impact ? 1050 : 4600, t)
    filter.frequency.exponentialRampToValueAtTime(impact ? 68 : 390, t + duration)
    gain.gain.setValueAtTime((impact ? .45 : .14) * volume, t)
    gain.gain.exponentialRampToValueAtTime(.0001, t + duration)
    source.connect(filter).connect(gain).connect(ctx.destination)
    source.start(t)
    source.stop(t + duration)
  }
}

export function createRoamingFlight({
  scene, canvas, walker, camera, mobile, active, prepare, available, notify, profile,
  terrain, english = () => false,
}) {
  const pos = walker.root.position
  const p = { x: 0, y: 0, z: 0, yaw: 0 }
  const motion = { vx: 0, vy: 0, vz: 0, speed: 0, steer: 0, tilt: 0, lean: 0,
    grounded: true, gliding: false, boosting: false }
  const { colliders, permitted } = terrain
  const space = createFlightSpace(terrain)
  let view, mask, driver, base, shake = 0
  const suit = new FlightSuit({
    p, world: space, groundY: space.groundY, available, blocked: () => false,
    sfx: flightSound(profile),
    toast(title, hint) {
      if (!english()) return notify(title + ' · ' + hint)
      notify(suit.active ? 'Move into the open to take off, or press G to remove the suit.'
        : 'Finish your activity and stand outside on foot to equip the suit.')
    },
    unavailableHint: '请结束活动，回到室外步行状态',
    send: ({ power }) => { shake = power },
  })
  const input = flightInputs(canvas, suit, active, toggle)
  const show = roamingFlightHud(toggle, english)
  const frame = { p, suit, touch: mobile, clock: 0 }
  function toggle() {
    if (!active()) return
    if (suit.available) {
      const yaw = prepare()
      Object.assign(p, motion, { x: pos.x, y: pos.y, z: pos.z, yaw })
      space.remember(p)
      if (!view) {
        view = new FlightView()
        scene.add(view.root)
      }
      view.root.visible = true
    }
    suit.toggle()
  }

  function restore() {
    if (!mask) return
    if (driver) driver.position.y = base
    mask.dispose()
    mask = driver = undefined
  }
  function reset() {
    restore()
    input.clear()
    shake = 0
    suit.reset()
    if (view) view.root.visible = false
    walker.root.visible = true
    show(frame, false)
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
  function pose(dt, time, yaw, pitch, mode, distance) {
    const first = mode === 1
    const sin = Math.sin(yaw), cos = Math.cos(yaw)
    const back = first ? 0 : Math.min(7, Math.max(3.4, distance * .74)) + suit.boost
    const shoulder = first ? 0 : .72
    const height = first ? 1.63 : 1.25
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
    walker.update(dt, 0, p.yaw, hide || suit.fit >= .82)
    if (suit.fit > .24 && suit.fit < .83 && !hide) {
      if (!mask) {
        driver = walker.root.getObjectByName('casual-walker')?.parent
        base = driver?.position.y
        mask = armorReveal(walker.root)
      }
      mask.update(suit.fit, p.y + .04)
      if (driver) driver.position.y = base + mask.lift(suit.fit)
    } else restore()
    frame.clock = time
    view.update(frame, camera, hide)
  }
  function step(dt, time, playing, axes, run, yaw, pitch, mode, distance) {
    if (!suit.active) {
      show(frame, playing)
      return false
    }
    if (!playing) { input.clear(); show(frame, false); return true }
    const assembling = suit.phase === 'equip'
    const c = suit.control(input.poll(axes, run, yaw, pitch), dt)
    if (!suit.active) { reset(); return false }
    if (assembling && suit.targets.length) {
      // Leave clearance from the gate on each campus.
      const sin = Math.sin(yaw), cos = Math.cos(yaw)
      Object.assign(suit.targets[0], { x: p.x + sin * 8 + cos * .72,
        z: p.z - cos * 8 + sin * .72, y: p.y + 1.13 })
    }
    if (suit.airborne) {
      const guiding = space.guiding
      suit.steer(p, c, dt)
      space.move(p, dt)
      if (!guiding && space.guiding) notify(english() ? 'Landing blocked. Moving to a clear spot.' : '着陆点受阻，正在移向附近空地')
      suit.height = Math.max(0, p.y - space.groundY(p.x, p.z))
      suit.afterDrive()
    } else if (suit.phase === 'ready') walk(c, dt)
    else p.speed = p.vx = p.vz = 0
    pos.set(p.x, p.y, p.z)
    pose(dt, time, yaw, pitch, mode, distance)
    show(frame, true)
    return true
  }
  return {
    p, suit, reset, step, clear: input.clear,
    get active() { return suit.active },
    intercept: command => suit.active && onFoot.has(command),
  }
}
