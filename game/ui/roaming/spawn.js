import { gameKey } from '../../platform/gameKeys.ts'
import { keyCode, skipShortcut } from '../../engine/controls.ts'
import { dressPlayer } from '../../engine/avatar/appearance.js'
import { $, icon, notify } from './widgets.js'
import { consumeResume } from '../menu/home'
import { connectRoamingHome } from '../menu/roaming'
import { bindPlayerOutfit } from '../session/outfit'
import { localOutfit, openExplorer } from '../../gameplay/explorer.js'

export function createSpawn(walker, map, handlers) {
  const { area, profile, stops, extra = [], language, labels = {} } = handlers
  const tr = language?.tr ?? (zh => zh)
  const { stationName = stop => stop[0], compactStation = stationName } = labels
  const { profile: pref, save, checkpoint } = openExplorer(area)
  // Restore on the current map, but keep the original coordinates for an
  // older build until the player explicitly pins a new start.
  let custom = handlers.resolve(pref.custom)
  let bookmark = custom ? pref.custom : null
  const legacy = localOutfit(pref, profile.look, profile.face)
  const panel = $('#start')
  let anchor = pref.anchor ?? '0'
  let draft, home, begun = false
  let resume = consumeResume(area)
  const onCover = () => panel.hasAttribute('data-cover')
  function bindHome(openTab) {
    home = connectRoamingHome(area, profile, setup, openTab, language)
  }
  const targets = new Map()
  const rows = []
  function add(key, container, symbol, name, compact = name, pt) {
    const btn = document.createElement('button')
    const caption = document.createTextNode('')
    btn.innerHTML = symbol
    btn.append(caption)
    btn.dataset.point = key
    btn.onclick = () => pick(key)
    $(container).append(btn)
    rows.push(btn)
    const pin = pt ? document.createElement('button') : null
    if (pin) {
      pin.dataset.point = key
      pin.textContent = +key + 1
      map.placePin(pin, pt[1], pt[2])
      pin.onclick = btn.onclick
      $('#chart').append(pin)
      rows.push(pin)
    }
    targets.set(key, { name, update() {
      const label = name()
      caption.textContent = compact()
      btn.title = pt && labels.stationTitle ? labels.stationTitle(pt) : label
      btn.setAttribute('aria-label', label)
      if (pin) {
        pin.title = btn.title
        pin.setAttribute('aria-label', label)
      }
    } })
    return btn
  }
  map.drawBase($('#chartMap'))
  stops.forEach((pt, i) =>
    add(String(i), '#choices', '<b>' + String(i + 1).padStart(2, '0') + '</b>',
      () => stationName(pt), () => compactStation(pt), pt),
  )
  add('car', '#special', icon('car'), labels.car ?? (() => '郭少的 M4 旁'), labels.carShort ?? (() => '郭少的 M4'))
  add('bike', '#special', icon('bike'), () => tr('单车旁', 'Bike'))
  if (handlers.cycle?.('scooter')) add('scooter', '#special', icon('bolt'), () => tr('小电驴旁', 'Scooter'), () => tr('小电驴', 'Scooter'))
  if (handlers.cycle?.('board')) add('board', '#special', icon('board'), () => tr('长板旁', 'Longboard'), () => tr('长板', 'Board'))
  for (const { key, label } of extra) add(key, '#special', icon('pin'), () => label)
  const marker = add('saved', '#special', icon('pin'), () => tr('自定锚点', 'Saved spot'))
  if (!targets.has(anchor) || (anchor === 'saved' && !custom)) anchor = '0'
  function revealStop() {
    if (panel.open && !onCover()) {
      $('#choices [aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }
  }
  // The numbered pins and scrollable list are two controls for the same stop.
  // Keep a selection visible after a turn without moving keyboard focus.
  new ResizeObserver(revealStop).observe($('#choices'))
  function pick(key) {
    draft = key
    for (const el of rows) el.setAttribute('aria-pressed', el.dataset.point === key)
    const label = key === 'saved' ? tr(custom.name, 'saved spot') : targets.get(key).name()
    $('#begin span').textContent = tr('从' + label + '出发', 'Start at ' + label)
    revealStop()
  }
  function translate() {
    for (const target of targets.values()) target.update()
    if (custom) marker.title = custom.name
    if (panel.open && !onCover()) pick(draft)
  }
  if (language) language.watch(translate)
  else translate()
  function open() {
    if (begun || panel.open) return setup()
    profile.refresh()
    draft = anchor
    panel.removeAttribute('data-playing')
    home.display(true)
    if (resume) {
      resume = false
      return $('#begin').click()
    }
    panel.showModal()
    $('#begin').focus({ preventScroll: true })
  }
  function setup() {
    if (panel.open && !onCover()) return
    panel.toggleAttribute('data-playing', begun)
    home.display(false)
    $('#saveHere').hidden = !begun
    $('#saveHere').disabled = !handlers.capture()
    marker.hidden = !custom
    if (custom) marker.title = custom.name
    profile.refresh()
    pick(anchor)
    if (!panel.open) panel.showModal()
    panel.querySelector('.startGrid').scrollTop = 0
    revealStop()
    $('#begin').focus({ preventScroll: true })
  }
  const snapshot = () => ({ ...legacy, anchor, custom: bookmark })
  function persist() {
    const result = save(snapshot())
    if (result === 'ok') return true
    notify(result === 'changed' ? tr('其他页面更新了存档。请刷新后再保存', 'Save updated in another tab. Refresh before saving.') : tr('浏览器未允许保存，本次漫游中仍可使用', 'Storage is unavailable. Changes last for this visit only.'))
    return false
  }
  function respawn() {
    if (anchor === 'saved' && custom) handlers.restore(custom)
    else if (anchor === 'car' || anchor === 'bike' || handlers.cycle?.(anchor) || extra.some(item => item.key === anchor)) handlers.special(anchor)
    else handlers.jump(Number(anchor))
  }
  const syncOutfit = bindPlayerOutfit(profile, (look, face, portrait) => dressPlayer(walker.root, look, face, portrait))
  function apply() {
    if (panel.open && onCover()) home.refresh()
    return syncOutfit()
  }
  function enter() {
    apply()
    // When a distant loading link used to hold focus, closing can leave
    // #begin focused for one frame. Release it before the first jump.
    if (panel.contains(document.activeElement)) document.activeElement.blur()
    panel.close()
    begun = true
    handlers.beginPlay()
  }
  function recall() {
    const reason = handlers.blocked() || handlers.busy?.()
    if (reason) return notify(reason)
    if (!custom) return notify(tr('请先在步行时保存个人存点', 'Save a spot on foot first.'))
    handlers.restore(custom)
    handlers.arrived()
  }
  function pin() {
    const reason = handlers.blocked()
    if (reason) return notify(reason)
    const here = handlers.capture()
    if (!here) {
      notify(tr('请在步行状态下设置锚点', 'Stand on the ground to save your spot.'))
      return
    }
    if (panel.open) enter()
    custom = here
    bookmark = here
    anchor = 'saved'
    if (persist()) notify(tr('已设为出生锚点 · ', 'Saved as your start · ') + custom.name)
  }
  $('#personal').onclick = open
  $('#begin').onclick = () => {
    const reason = handlers.blocked()
    if (reason) { panel.close(); notify(reason); return }
    anchor = draft
    enter()
    respawn()
    handlers.arrived()
    persist()
  }
  $('#saveHere').onclick = pin
  function back() {
    if (begun) panel.close()
    else if (!onCover()) {
      panel.close()
      open()
    }
  }
  $('#back').onclick = back
  panel.oncancel = (e) => {
    e.preventDefault()
    back()
  }
  panel.onkeydown = (e) => {
    // Focus can linger on the start button until the next layout after close.
    if (!panel.open) return
    if (gameKey(e) === keyCode('character') && !onCover() && !skipShortcut(e)) {
      e.preventDefault()
      e.stopPropagation()
      if (!e.repeat) $('#startCharacter').click()
    }
    if (gameKey(e) === 'Enter' && e.target === $('#begin') && !skipShortcut(e)) {
      e.preventDefault()
      if (!e.repeat) $('#begin').click()
    }
  }
  function startAt(index) {
    resume = false
    apply()
    begun = true
    // Travel tickets and direct links choose this arrival, not the saved start.
    // Match the picker: refresh preferences, frame the stop, then honour
    // explicit camera choices without erasing a landmark's default view.
    handlers.beginPlay()
    handlers.jump(index)
    handlers.arrived()
  }
  function reopen() {
    begun = false
    panel.close()
    open()
  }
  return {
    bindHome, open, reopen, pin, recall, respawn, startAt, apply,
    checkpoint: () => checkpoint(snapshot()),
  }
}
