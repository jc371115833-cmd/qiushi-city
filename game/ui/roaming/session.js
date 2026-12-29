import { bindGuide } from './guide'
import { setControlScheme } from '../../engine/controls.ts'
import { consumeArrival } from '../../gameplay/travel.ts'
import { rememberArea } from '../menu/home'
import { createPauseDialog } from '../pause'
import { createWorldMenu } from '../world'
import { $, notify } from './widgets.js'

/** Native dialogs freeze the simulation. Commit progress before releasing the traveller. */
export function campusSession({
  area, anchors, profile, spawn, missions, clock, clear, day, patrol, activity, pointers,
  shortcuts, apply, setMode, mode, stats, display, resize, clearTraveller, map, photo, explore, english = () => false,
}) {
  let entered = false
  const playing = () => entered
  const blocked = () => patrol.blocked()
  function leave() {
    photo.close()
    clearTraveller()
    patrol.reset()
    missions.reset()
    map.clearPin()
    stats?.exit(performance.now())
    entered = false
    $('#hud').classList.remove('off')
  }
  function home() {
    display.leave()
    resize()
    spawn.reopen()
  }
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
    area, profile, playing, english, explore, apply: appearance, applyPortrait: spawn.apply, blocked, save: checkpoint, leave,
    pause(open) {
      clear()
      clock.reset()
      if (open) stats?.update(performance.now(), false)
    },
    abandon: () => missions.active ? (english()
      ? 'Leaving ends this attempt. Your completed tasks will be saved.'
      : '出发将放弃本次委托，已完成的纪录仍会保留。') : activity(),
    map: () => apply('map'), garage: () => apply('garage'), help: () => apply('how'),
    tasks: () => apply('missions'), anchor: () => spawn.open(),
  })
  function open(tab) {
    if (playing()) day.stage()
    menu.open(tab)
  }
  spawn.bindHome?.(open)
  function camera(value) {
    setMode(value)
    if (mode() === value) profile.update({ camera: value })
  }
  const paused = createPauseDialog($('#stage'), () => ({
    place: $('#place').textContent + ' · ' + $('#clock').textContent,
    task: missions.active || missions.goal ? {
      name: $('#missionHub b').textContent, detail: $('#missionHub em').textContent,
    } : undefined,
    extras: [['anchor', english() ? 'Starting point' : '本校起点', 'pin']],
  }), id => {
    if (id === 'exit') { leave(); home() }
    else if (id === 'anchor') spawn.open()
    else if (id.startsWith('world.')) open(id.slice(6))
    else apply(id)
  }, () => {
    // A transient session can still return to its own title. Unlike a campus
    // transfer, this does not unload the page or discard in-memory records.
    day.stage()
    const local = checkpoint()
    const shared = profile.save()
    if (local === 'changed' || shared === 'changed') return english() ? 'Another tab updated this save. Refresh the page and try again.' : '另一页面更新了档案，请刷新后再试。'
    if ((local !== 'ok' && local !== true) || shared !== 'ok') {
      notify(english() ? 'Cannot save. Progress is kept in this tab only.' : '浏览器无法保存，本次成绩仅在当前页面保留')
    }
  }, english)
  function pause() {
    if (!playing() || document.querySelector('dialog[open]')) return
    clear()
    clock.reset()
    stats?.update(performance.now(), false)
    paused.open()
  }
  if ($('#guide .guide')) bindGuide()
  $('#clock').onclick = () => open('settings')
  $('#hudPause').onclick = pause
  Object.assign(shortcuts, {
    character: () => open('character'),
    travel: () => open('travel'),
    weather: () => open('settings'),
    escape: pause,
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
      if (root.id === 'atlas' && !event.target.closest('[data-map-transfer]')) return
      event.stopImmediatePropagation()
      if (root.open) root.close()
      notify(blocked())
    }, true)
  }
  $('#atlas').addEventListener('click', event => {
    if (!(event.target instanceof Element)) return
    const panel = event.target.closest('[data-map-panel],[data-map-travel]')
    if (!panel) return
    $('#atlas').close()
    if (panel.dataset.mapPanel === 'missions') apply('missions')
    else open(panel.dataset.mapPanel || 'travel')
  })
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
    paused.close()
    photo.close()
    profile.refresh()
    menu.restore()
    // Discard a local picker draft, never the live ride, race or play ID.
    if (!playing()) home()
    else if ($('#start').open) $('#start').close()
    appearance()
  })
  return {
    menu, playing,
    enter() {
      // Reopening a local outfit picker resumes the same walk. Keep the
      // simulated hour before applying the latest shared settings.
      if (entered) day.stage()
      if (display.mobile) {
        if ($('#wide').checked) display.enter(true)
        else display.leave()
        resize()
      } else pointers.enter(!entered)
      stats?.enter(performance.now())
      entered = true
      rememberArea(area)
      const status = profile.visit()
      if (status === 'blocked') notify(english() ? 'Saving is unavailable. You can still play.' : '此浏览器未允许存档，本次仍可游玩')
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
