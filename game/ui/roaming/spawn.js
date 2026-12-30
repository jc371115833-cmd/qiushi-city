import { gameKey } from '../../platform/gameKeys.ts'
import { keyCode, skipShortcut } from '../../engine/controls.ts'
import { viewport } from '../../platform/viewport.ts'
import * as T from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { dress, looks } from '../../engine/avatar/appearance.js'
import { cloneWithoutGuest, guestRigOf, prepareGuest, syncGuest } from '../../engine/avatar/guests.ts'
import { cloneDriver, syncHazumi } from '../../engine/avatar/hazumi.ts'
import { walkingBuild } from '../../engine/avatar/physique.ts'
import { faces, updatePortrait } from '../../engine/avatar/faces.js'
import { $, icon, notify, notifyStart } from './widgets.js'
import { consumeResume } from '../menu/home'
import { connectRoamingHome } from '../menu/roaming'
import { guestStudents, portraitOptions, requestCharacter, selectedPortrait } from '../portraitMenu'
import { characterModule, visiblePortrait } from '../../engine/avatar/selection'
import { usesDuo, portraitForFace } from '../../gameplay/profile'
import { localOutfit, openExplorer, outfitDraft } from '../../gameplay/explorer.js'

function portrait(walker, panel, tr) {
  const canvas = $('#preview')
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(2, Math.max(1.35, devicePixelRatio)))
  renderer.toneMapping = T.ACESFilmicToneMapping
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(28, 1, 0.05, 20)
  const person = cloneDriver(walker.root.getObjectByName('casual-walker').parent,
    () => cloneWithoutGuest(walker.root, () => clone(walker.root)))
  const source = person.getObjectByName('casual-walker').parent
  let courier = false
  const body = walkingBuild(person)
  const head = person.getObjectByName('head')
  const focus = new T.Vector3()
  const straight = 0.1
  person.position.set(0, 0, 0)
  person.rotation.set(0, straight, 0)
  person.visible = true
  const mixer = new T.AnimationMixer(person)
  mixer.clipAction(walker.clips.idle).play()
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const main = new T.DirectionalLight(0xfff2e8, 2.37),
    rim = new T.DirectionalLight(0xbeeaff, 2.6)
  main.position.set(3.3, 5, 5)
  main.target.position.set(0, 1.51, 0)
  main.castShadow = true
  main.shadow.mapSize.set(1024, 1024)
  Object.assign(main.shadow.camera, { left: -0.4, right: 0.4, bottom: -0.47, top: 0.33, near: 5, far: 9 })
  main.shadow.camera.updateProjectionMatrix()
  main.shadow.normalBias = 0.0012
  main.shadow.bias = -0.00023
  main.shadow.intensity = 0.59
  rim.position.set(-3, 2, -2)
  scene.add(person, main, main.target, rim, new T.HemisphereLight(0xf3fbff, 0xdabfbb, 1.54))
  let angle = straight,
    drag,
    close = true,
    zoom = 1
  const horizontal = e => panel.hasAttribute('data-playing') ? viewport.point(e).x : e.clientX
  canvas.onpointerdown = (e) => {
    if (drag || e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, x: horizontal(e), rotated: viewport.rotated }
  }
  canvas.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return
    const x = horizontal(e)
    // Start a fresh delta when the phone changes orientation mid-gesture.
    if (drag.rotated === viewport.rotated) angle += (x - drag.x) * 0.014
    drag.x = x
    drag.rotated = viewport.rotated
  }
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
    if (drag?.id === e.pointerId) drag = null
  }
  function frameFace(enabled) {
    close = enabled
    $('#inspect').textContent = close ? tr('全身', 'Full body') : tr('近景', 'Face')
  }
  canvas.ondblclick = $('#inspect').onclick = () => frameFace(!close)
  canvas.onkeydown = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      angle += e.key === 'ArrowLeft' ? -0.24 : 0.24
      e.preventDefault()
    }
  }
  let width = 0,
    height = 0
  return {
    refresh() { frameFace(close) },
    reset() {
      drag = null
      person.rotation.y = angle = straight
      zoom = 1
    },
    show(look, face, near, portrait) {
      courier = !!portrait?.hazumi
      dress(person, look, { face, portrait })
      frameFace(near)
    },
    draw(dt) {
      const w = canvas.clientWidth,
        h = canvas.clientHeight
      if (!w || !h) return
      if (w !== width || h !== height) {
        width = w
        height = h
        renderer.setSize(w, h, false)
        camera.aspect = w / h
        camera.updateProjectionMatrix()
      }
      body.restore()
      mixer.update(dt)
      body.apply()
      const guest = person.userData.appearance?.guest != null && guestRigOf(person)
      if (guest) syncGuest(person)
      else if (courier) syncHazumi(source)
      else updatePortrait(person, dt)
      person.rotation.y = T.MathUtils.damp(person.rotation.y, angle, 13, dt)
      zoom = T.MathUtils.damp(zoom, close ? 1 : 0, 9, dt)
      // Keep the face centred while the idle clip shifts weight from side to side.
      if (guest) guest.faceCenter(focus)
      else head.getWorldPosition(focus)
      focus.x *= zoom
      focus.y = T.MathUtils.lerp(0.91, focus.y + (guest ? 0 : courier ? -0.024 : 0.06), zoom)
      focus.z *= zoom
      const near = Math.max(guest ? 1.18 : courier ? 1.04 : 0.765, 0.604 / camera.aspect)
      camera.position.set(
        focus.x,
        T.MathUtils.lerp(1.28, focus.y, zoom),
        focus.z + T.MathUtils.lerp(4.13, near, zoom),
      )
      camera.lookAt(focus)
      renderer.render(scene, camera)
    },
  }
}

export function createSpawn(walker, map, handlers) {
  const { area, profile, stops, extra = [], language, labels = {} } = handlers
  const tr = language?.tr ?? (zh => zh)
  const { wardrobeName = item => item.name, stationName = stop => stop[0], compactStation = stationName } = labels
  const { profile: pref, save, checkpoint } = openExplorer(area)
  // Restore on the current map, but keep the original coordinates for an
  // older build until the player explicitly pins a new start.
  let custom = handlers.resolve(pref.custom)
  let bookmark = custom ? pref.custom : null
  let selected = profile.look, face = profile.face, anchor = pref.anchor ?? '0'
  let legacy = localOutfit(pref, selected, face)
  const newFitting = () => ({ ...outfitDraft(profile), state: profile.state, guest: profile.portrait?.guest })
  let fitting = newFitting()
  let draft,
    choice,
    draftFace, draftGuest, guestReady = true,
    begun = false
  const edited = () => fitting.edited(choice, draftFace) || draftGuest !== fitting.guest
  const portraitDraft = () => selectedPortrait(fitting.portrait, draftFace, draftGuest)
  const faceLabel = item => item.guest != null ? tr(item.name, item.en) : wardrobeName(item)
  const panel = $('#start')
  let home, viewer, previewLook, portraitKey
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
  const swatches = looks.map((look, i) => {
    const btn = document.createElement('button')
    btn.dataset.look = i
    btn.innerHTML = '<i style="background:' + look.color + '"></i>'
    btn.append(document.createTextNode(''))
    btn.onclick = () => show(i, draftFace, false, draftGuest ?? null)
    $('#looks').append(btn)
    return btn
  })
  let duo, courier, natural, guests, portraits = []
  function hint(btn) {
    if (btn.disabled) btn.title = tr('完成玉泉毕业巡游后解锁', 'Finish the Yuquan graduation parade to unlock')
    else if (labels.wardrobeName) btn.title = btn.textContent
    else btn.removeAttribute('title')
  }
  function show(lookIndex, faceIndex, near, guest = fitting.guest) {
    // A background sync must not change the templates underneath an edited draft.
    const paired = usesDuo(fitting.state)
    const hasGuest = fitting.portrait?.guest != null
    if (duo !== paired || courier !== !!fitting.portrait?.hazumi || natural !== !!fitting.portrait?.natural || guests !== hasGuest) {
      guests = hasGuest
      natural = !!fitting.portrait?.natural
      courier = !!fitting.portrait?.hazumi
      duo = paired
      previewLook = undefined
      $('#faces').replaceChildren()
      const options = portraitOptions(duo, courier, natural)
      if (guests) options.push(...guestStudents.map(item => ({ ...item, image: () => item.image })))
      portraits = options.map(item => {
        const { base } = item
        const btn = document.createElement('button')
        const img = new Image()
        img.alt = ''
        img.draggable = false
        if (item.guest != null) btn.dataset.guest = item.guest
        else btn.dataset.face = base
        btn.append(img, faceLabel(item))
        btn.onclick = () => {
          if (requestCharacter(item.module ?? (courier && base === 2 ? 'hazumi' : undefined)))
            show(choice, base, true, item.guest ?? null)
        }
        $('#faces').append(btn)
        return { btn, ...item, img }
      })
    }
    if (previewLook !== lookIndex) {
      previewLook = lookIndex
      portraits.forEach(({ img, image }) => (img.src = image(lookIndex)))
    }
    choice = lookIndex
    draftFace = faceIndex
    draftGuest = guest ?? undefined
    // A second tab may have completed the Yuquan finale since this page loaded.
    swatches.forEach((btn, j) => {
      btn.disabled = !profile.unlocked(j)
      hint(btn)
      btn.setAttribute('aria-pressed', choice === j)
    })
    portraits.forEach(({ btn, base, guest }) => btn.setAttribute('aria-pressed', draftFace === base && guest === draftGuest))
    const hideLooks = draftGuest != null || courier && draftFace === 2
    $('#lookLabel').hidden = $('#looks').hidden = hideLooks
    const strip = $('#looks').closest('.lookStrip')
    if (strip) strip.hidden = hideLooks
    revealFace()
    guestReady = draftGuest == null || draftGuest === fitting.guest
    if (!guestReady) void prepareGuest(draftGuest).then(ok => {
      if (guest !== draftGuest || !panel.open || onCover()) return
      guestReady = ok
      if (!ok) notifyStart(panel, tr('模型载入失败，点选角色重试', 'Could not load this model. Select the card to retry.'))
    })
    viewer.show(choice, draftFace, near, visiblePortrait(portraitDraft() ?? portraitForFace(fitting.state, draftFace)))
  }
  function revealFace() {
    if (guests && panel.open && !onCover()) {
      $('#faces [aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }
  }
  new ResizeObserver(revealFace).observe($('#faces'))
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
  // Update labels only. Switching languages must not discard a draft,
  // recreate the preview renderer or write the shared character profile.
  function translate() {
    for (const target of targets.values()) target.update()
    portraits.forEach(item => { item.btn.lastChild.textContent = faceLabel(item) })
    swatches.forEach((btn, i) => {
      btn.lastChild.textContent = wardrobeName(looks[i])
      hint(btn)
    })
    viewer?.refresh()
    if (custom) marker.title = custom.name
    if (panel.open && !onCover()) {
      pick(draft)
      revealFace()
      revealLook()
    }
  }
  if (language) language.watch(translate)
  else translate()
  function open() {
    if (begun || panel.open) return setup()
    profile.refresh()
    fitting = newFitting()
    selected = choice = profile.look
    face = draftFace = profile.face
    draftGuest = fitting.guest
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
    // Only allocate the second WebGL context when a player wants a live preview.
    viewer ??= portrait(walker, panel, tr)
    $('#again').hidden = !begun
    $('#saveHere').disabled = !handlers.capture()
    marker.hidden = !custom
    if (custom) marker.title = custom.name
    profile.refresh()
    fitting = newFitting()
    selected = profile.look
    face = profile.face
    viewer.reset()
    show(selected, face, true)
    pick(anchor)
    if (!panel.open) panel.showModal()
    panel.querySelector('.startGrid').scrollTop = 0
    revealStop()
    $('#begin').focus({ preventScroll: true })
    revealLook()
  }
  function revealLook() {
    const strip = $('#looks'), item = swatches[choice]
    strip.scrollLeft = item.offsetLeft - swatches[0].offsetLeft - (strip.clientWidth - item.offsetWidth) / 2
  }
  // The horizontal strip also supports a mouse without a sideways wheel.
  function changeLook(step) {
    if (draftGuest != null) return
    const n = swatches.length
    for (let offset = 1; offset < n; offset++) {
      const index = (choice + step * offset + n) % n
      if (swatches[index].disabled) continue
      show(index, draftFace, false, draftGuest ?? null)
      revealLook()
      break
    }
  }
  $('#prevLook')?.addEventListener('click', () => changeLook(-1))
  $('#nextLook')?.addEventListener('click', () => changeLook(1))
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
  function apply() {
    const portrait = visiblePortrait(profile.portrait)
    const signature = JSON.stringify(portrait)
    if (begun && selected === profile.look && face === profile.face && portraitKey === signature && !panel.open) return
    selected = profile.look
    face = profile.face
    dress(walker.root, selected, { face, portrait })
    portraitKey = signature
    if (panel.open && onCover()) {
      fitting = newFitting()
      choice = selected
      draftFace = face
      draftGuest = fitting.guest
      home.refresh()
    } else if (panel.open && !edited()) {
      fitting = newFitting()
      show(selected, face, true)
      revealLook()
    }
  }
  function wear(move = false) {
    if (edited()) {
      if (!requestCharacter(characterModule(portraitDraft() ?? portraitForFace(fitting.state, draftFace)))) return false
      if (draftGuest != null && !guestReady) {
        notifyStart(panel, tr('请等待角色载入，或重新点选', 'Wait for the character to load or select it again.'))
        return false
      }
      const portrait = portraitDraft()
      const result = portrait ? profile.sculpt(portrait, choice, fitting.state) : fitting.submit(choice, draftFace)
      if (result === 'changed') {
        const refreshed = profile.refresh() === 'ok'
        fitting = newFitting()
        apply()
        show(selected, face, true)
        revealLook()
        notifyStart(panel, refreshed ? tr('另一页已换装，已显示最新形象。请重新选择。', 'Your outfit changed in another tab. Review the new look and try again.') : tr('档案已变化，请刷新后再换装。', 'Save changed. Refresh before changing your outfit.'))
        return false
      }
      legacy = localOutfit(legacy, choice, draftFace, true)
    }
    if (move) anchor = draft
    apply()
    // When a distant loading link used to hold focus, closing can leave
    // #begin focused for one frame. Release it before the first jump.
    if (panel.contains(document.activeElement)) document.activeElement.blur()
    panel.close()
    begun = true
    handlers.beginPlay()
    return true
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
    if (panel.open && !wear()) return
    custom = here
    bookmark = here
    anchor = 'saved'
    if (persist()) notify(tr('已设为出生锚点 · ', 'Saved as your start · ') + custom.name)
  }
  $('#personal').onclick = open
  $('#begin').onclick = () => {
    const reason = handlers.blocked()
    if (reason) { panel.close(); notify(reason); return }
    if (!wear(true)) return
    respawn()
    handlers.arrived()
    persist()
  }
  $('#outfit').onclick = () => {
    if (!wear()) return
    if (persist()) {
      if (profile.portrait?.guest != null) return notify(tr('已应用 · ', 'Updated · ') + faceLabel(guestStudents[profile.portrait.guest]))
      const name = portraits.find(item => item.base === face) ?? faces[face]
      const style = profile.portrait?.hazumi ? tr('纸鹤邮差', 'Paper Crane Courier') : wardrobeName(looks[selected])
      notify(tr('已应用 · ', 'Updated · ') + wardrobeName(name) + ' · ' + style)
    }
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
    if (gameKey(e) === keyCode('character') && !onCover() && !e.repeat && !skipShortcut(e)) {
      e.stopPropagation()
      back()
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
    draw(dt) { viewer?.draw(dt) },
  }
}
