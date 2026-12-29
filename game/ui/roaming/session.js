import { setControlScheme } from '../../engine/controls.ts'
import { consumeArrival } from '../../gameplay/travel.ts'
import { createWorldMenu } from '../world'
import { $, notify } from './widgets.js'

/** Native dialogs freeze the simulation. Commit progress before releasing the traveller. */
export function campusSession({
  area, anchors, profile, spawn, missions, clock, clear, leave, day, blocked, activity,
  shortcuts, apply, setMode, mode, playing, stats, english = () => false,
}) {
  function appearance() {
    setControlScheme(profile.state.keys)
    day.apply()
    spawn.apply()
    if (playing() && mode() !== profile.state.camera) setMode(profile.state.camera)
  }
  function checkpoint() {
    const saved = spawn.checkpoint()
    if (saved !== 'ok') return saved
    return missions.checkpoint?.() ?? 'ok'
  }
  const menu = createWorldMenu({
    area, profile, english, apply: appearance, blocked, save: checkpoint, leave,
    pause(open) {
      clear()
      clock.reset()
      if (open) stats?.update(performance.now(), false)
    },
    abandon: () => missions.active ? (english?.()
      ? 'Leaving ends this attempt. Your completed tasks will be saved.'
      : '出发将放弃本次委托，已完成的纪录仍会保留。') : activity(),
    map: () => apply('map'), garage: () => apply('garage'), help: () => apply('how'),
    tasks: () => apply('missions'), anchor: () => spawn.open(),
  })
  function open(tab) {
    day.stage()
    menu.open(tab)
  }
  function camera(value) {
    setMode(value)
    if (mode() === value) profile.update({ camera: value })
  }
  Object.assign(shortcuts, {
    character: () => open('character'),
    travel: () => open('travel'),
    weather: () => open('settings'),
    escape: () => open('journal'),
    perspective: () => camera((mode() + 1) % 3),
    view0: () => camera(0), view1: () => camera(1), view2: () => camera(2),
  })
  for (const button of document.querySelectorAll('[data-mode]')) {
    button.onclick = () => camera(+button.dataset.mode)
  }
  // The map can also jump to rooms and parked vehicles. Guard those clicks
  // at the same boundary as the keyboard's travel command during a pursuit.
  for (const root of [$('#atlas'), $('#missionHub')]) {
    root?.addEventListener('click', event => {
      if (!blocked() || !(event.target instanceof Element)) return
      if (root.id === 'atlas' && !event.target.closest('#places, #dots, #entryList, #entryDots, #fleet, #fleetPins')) return
      event.stopImmediatePropagation()
      if (root.open) root.close()
      notify(blocked())
    }, true)
  }
  const travel = document.createElement('button')
  const travelLabel = () => { travel.textContent = english?.() ? 'Travel' : '旅行' }
  travelLabel()
  $('#atlas').addEventListener('beforetoggle', travelLabel)
  travel.id = 'worldTravel'
  travel.onclick = () => {
    $('#atlas').close()
    open('travel')
  }
  $('#atlas .tabs').append(travel)
  const switcher = $('[data-switch-area]')
  const fromTitle = switcher.onclick
  switcher.onclick = event => {
    if (!playing()) return fromTitle?.call(switcher, event)
    $('#start').close()
    open('travel')
  }
  const suspend = () => {
    if (!playing()) return
    day.stage()
    profile.save()
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) suspend() })
  window.addEventListener('pagehide', suspend)
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return
    menu.close()
    profile.refresh()
    appearance()
  })
  return {
    menu,
    enter() {
      const status = profile.visit()
      if (status === 'blocked') notify(english?.() ? 'Saving is unavailable. You can still play.' : '此浏览器未允许存档，本次仍可游玩')
      profile.refresh()
      appearance()
      // Direct links finish mounting the vehicle synchronously. An open
      // migration dialog would otherwise veto that first mount.
      queueMicrotask(() => { if (playing()) menu.prompt() })
    },
    arrival() {
      const id = consumeArrival(area)
      if (!id) return null
      const index = anchors[id]
      return Number.isInteger(index) ? index : 0
    },
  }
}
