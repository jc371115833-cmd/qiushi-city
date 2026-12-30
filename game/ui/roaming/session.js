import { bindGuide } from './guide'
import { createPauseDialog } from '../pause'
import { createSession } from '../session/index'
import { chooseView, preferredView } from '../../engine/camera/views'
import { $, notify } from './widgets.js'

/** Native dialogs freeze the simulation. Commit progress before releasing the traveller. */
export function campusSession({
  area, profile, spawn, missions, clock, clear, day, patrol, activity, pointers,
  shortcuts, apply, borrow, setMode, mode, stats, display, resize, clearTraveller, map, photo, explore, english = () => false,
}) {
  const blocked = () => patrol.blocked()
  const conflict = 'Another tab updated this save. Refresh the page and try again.'
  function release() {
    photo.close()
    clearTraveller()
    patrol.reset()
    missions.reset()
    map.clearPin()
    $('#hud').classList.remove('off')
  }
  function appearance() {
    day.apply()
    spawn.apply()
    const view = preferredView(profile.state.camera)
    if (playing() && mode() !== view) setMode(view)
  }
  function checkpoint() {
    const saved = spawn.checkpoint()
    if (saved !== 'ok') return saved
    return missions.checkpoint?.() ?? 'ok'
  }
  const session = createSession({
    area, profile, loop: clock, display, stats, clear, resize, checkpoint, release,
    stage: day.stage, apply: appearance, titleCheckpoint: missions.titleCheckpoint,
    report(status) {
      if (status === 'changed') notify(english() ? conflict : '另一页面更新了档案，请刷新后再试')
      else notify(english() ? 'Cannot save. Progress is kept in this tab only.' : '浏览器无法保存，本次成绩仅在当前页面保留')
    },
    world: {
      blocked, english, explore, applyPortrait: spawn.apply,
      abandon: () => missions.active ? (english()
        ? 'Leaving ends this attempt. Your completed tasks will be saved.'
        : '出发将放弃本次委托，已完成的纪录仍会保留。') : activity(),
      map: () => apply('map'), garage: () => { $('#map').click(); $('#fleetTab').click() }, borrow, help: () => apply('how'),
      recallKey: () => 'Shift+R', spot: id => apply(id),
      tasks: () => apply('missions'), anchor: () => spawn.open(),
    },
  })
  const { menu, playing, open } = session
  spawn.bindHome(open)
  function camera(action) {
    const value = chooseView(mode(), profile.state.camera, action)
    setMode(value)
    if (value !== 2 && mode() === value) profile.update({ camera: value })
  }
  const paused = createPauseDialog($('#stage'), () => ({
    place: $('#place').textContent + ' · ' + $('#clock').textContent,
    task: missions.active || missions.goal ? {
      name: $('#missionHub b').textContent, detail: $('#missionHub em').textContent,
    } : undefined,
    extras: [['anchor', english() ? 'Starting point' : '本校起点', 'pin']],
  }), id => {
    if (id === 'exit') spawn.reopen()
    else if (id === 'anchor') spawn.open()
    else if (id.startsWith('world.')) open(id.slice(6))
    else apply(id)
  }, () => {
    const reason = session.confirmExit()
    return reason && english() ? conflict : reason
  }, english)
  function pause() {
    if (!playing() || document.querySelector('dialog[open]')) return
    session.pause()
    paused.open()
  }
  if ($('#guide .guide[data-title]')) bindGuide()
  $('#clock').onclick = () => open('settings')
  $('#hudPause').onclick = pause
  Object.assign(shortcuts, {
    character: () => open('character'),
    life: () => open('journal'),
    garage: () => open('garage'),
    travel: () => open('travel'),
    weather: () => open('settings'),
    escape: pause,
    perspective: () => camera('perspective'),
    view0: () => camera('view0'), view1: () => camera('view1'), view2: () => camera('view2'),
  })
  for (const button of document.querySelectorAll('[data-mode]')) {
    button.onclick = () => camera('view' + button.dataset.mode)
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
  function restore() {
    paused.close()
    photo.close()
    session.restore()
    // A cached local preview is only a draft. Its live ride, task and
    // play ID remain active unless the player already confirmed departure.
    if (!playing()) spawn.reopen()
    else if ($('#start').open) $('#start').close()
  }
  return {
    menu, playing, restore, suspend: session.suspend, arrival: session.arrival,
    enter() {
      const fresh = session.enter($('#wide').checked)
      if (!display.mobile) pointers.enter(fresh)
      return fresh
    },
  }
}
