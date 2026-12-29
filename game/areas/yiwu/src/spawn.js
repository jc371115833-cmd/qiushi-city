import { gameKey } from '../../../platform/gameKeys.ts'
import { consumeResume } from '../../../ui/menu/home'
import { viewport } from '../../../platform/viewport.ts'
import { language, tr, compactStation, wardrobeName } from './language.js'
import { keyCode, skipShortcut } from '../../../engine/controls.ts'
import * as T from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { dress, looks } from '../../../engine/avatar/appearance.js'
import { faces, updatePortrait } from '../../../engine/avatar/faces.js'
import { $, icon, notify, notifyStart } from '../../../ui/roaming/widgets.js'
import { localOutfit, openExplorer, outfitDraft } from '../../../gameplay/explorer.js'

function portrait(walker, panel) {
  const canvas = $('#preview')
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(2, Math.max(1.35, devicePixelRatio)))
  renderer.toneMapping = T.ACESFilmicToneMapping
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(28, 1, 0.05, 20)
  const person = clone(walker.root)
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
    $('#inspect').textContent = close ? tr('全身','Full body') : tr('近景','Face')
  }
  language.watch(() => frameFace(close))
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
    reset() {
      drag = null
      person.rotation.y = angle = straight
      zoom = 1
    },
    show(look, face, near, portrait) {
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
      mixer.update(dt)
      updatePortrait(person, dt)
      person.rotation.y = T.MathUtils.damp(person.rotation.y, angle, 13, dt)
      zoom = T.MathUtils.damp(zoom, close ? 1 : 0, 9, dt)
      // Keep the face centred while the idle clip shifts weight from side to side.
      head.getWorldPosition(focus)
      focus.x *= zoom
      focus.y = T.MathUtils.lerp(0.91, focus.y + 0.06, zoom)
      focus.z *= zoom
      const near = Math.max(0.765, 0.604 / camera.aspect)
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
  const { area, profile, stops } = handlers
  const { profile: pref, save, checkpoint } = openExplorer(area)
  let custom = handlers.valid(pref.custom) ? pref.custom : null
  let selected = profile.look, face = profile.face, anchor = pref.anchor ?? '0'
  let legacy = localOutfit(pref, selected, face)
  let fitting = outfitDraft(profile)
  let draft,
    choice,
    draftFace,
    begun = false
  const panel = $('#start')
  let viewer, previewLook, portraitKey, resume = consumeResume(area)
  const targets = new Map()
  const rows = []
  function add(key, zh, en, container, iconHtml, pt) {
    const btn = document.createElement('button')
    const caption = document.createTextNode('')
    btn.innerHTML = iconHtml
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
    language.watch(() => {
      const label = tr(zh, en)
      targets.set(key, label)
      caption.textContent = pt ? compactStation(pt) : key === 'car' ? tr('迎新蓝 M4','Blue M4') : label
      btn.title = pt ? label + ' · ' + tr(en, zh) : label
      btn.setAttribute('aria-label', label)
      if (pin) {
        pin.title = btn.title
        pin.setAttribute('aria-label', label)
      }
    })
    return btn
  }
  map.drawBase($('#chartMap'))
  stops.forEach((pt, i) =>
    add(String(i), pt[0], pt[7], '#choices', '<b>' + String(i + 1).padStart(2, '0') + '</b>', pt),
  )
  add('car', '迎新蓝 M4 旁', 'Blue M4', '#special', icon('car'))
  add('bike', '单车旁', 'Bike', '#special', icon('bike'))
  const marker = add('saved', '自定锚点', 'Saved spot', '#special', icon('pin'))
  if (!targets.has(anchor) || (anchor === 'saved' && !custom)) anchor = '0'
  const swatches = looks.map((look, i) => {
    const btn = document.createElement('button')
    btn.dataset.look = i
    btn.disabled = !profile.unlocked(i)
    btn.innerHTML = '<i style="background:' + look.color + '"></i>'
    const label = document.createTextNode('')
    btn.append(label)
    language.watch(() => {
      label.textContent = wardrobeName(look)
      btn.title = btn.disabled ? tr('完成玉泉毕业巡游后解锁','Finish the Yuquan graduation parade to unlock') : label.textContent
    })
    btn.onclick = () => show(i, draftFace, false)
    $('#looks').append(btn)
    return btn
  })
  const portraits = faces.map((person, i) => {
    const btn = document.createElement('button')
    const img = new Image()
    img.alt = ''
    img.draggable = false
    btn.dataset.face = i
    const label = document.createTextNode('')
    btn.append(img, label)
    language.watch(() => (label.textContent = wardrobeName(person)))
    btn.onclick = () => show(choice, i, true)
    $('#faces').append(btn)
    return btn
  })
  function show(lookIndex, faceIndex, near) {
    if (previewLook !== lookIndex) {
      previewLook = lookIndex
      portraits.forEach((btn, j) => (btn.querySelector('img').src = faces[j].thumb(lookIndex)))
    }
    choice = lookIndex
    draftFace = faceIndex
    swatches.forEach((btn, j) => {
      btn.disabled = !profile.unlocked(j)
      btn.title = btn.disabled ? tr('完成玉泉毕业巡游后解锁','Finish the Yuquan graduation parade to unlock') : wardrobeName(looks[j])
      btn.setAttribute('aria-pressed', choice === j)
    })
    portraits.forEach((btn, j) => btn.setAttribute('aria-pressed', draftFace === j))
    viewer.show(choice, draftFace, near, fitting.portrait)
  }
  function pick(key) {
    draft = key
    for (const el of rows) el.setAttribute('aria-pressed', el.dataset.point === key)
    const label = key === 'saved' ? tr(custom.name, 'saved spot') : targets.get(key)
    $('#begin span').textContent = tr('从' + label + '出发', 'Start at ' + label)
  }
  language.watch(() => {
    if (custom) marker.title = custom.name
    if (draft) pick(draft)
  })
  function open() {
    if (panel.open) return
    $('#back').hidden = !begun
    $('#again').hidden = !begun
    $('#saveHere').disabled = !handlers.capture()
    marker.hidden = !custom
    if (custom) marker.title = custom.name
    profile.refresh()
    fitting = outfitDraft(profile)
    panel.toggleAttribute('data-playing', begun)
    selected = profile.look
    face = profile.face
    pick(anchor)
    if (resume && !begun) {
      resume = false
      choice = selected
      draftFace = face
      return $('#begin').click()
    }
    viewer ??= portrait(walker, panel)
    viewer.reset()
    show(selected, face, true)
    panel.showModal()
    panel.scrollTop = 0
    $('#choices [aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' })
    $('#begin').focus({ preventScroll: true })
    revealLook()
  }
  function revealLook() {
    const strip = $('#looks'), item = swatches[choice]
    strip.scrollLeft = item.offsetLeft - swatches[0].offsetLeft - (strip.clientWidth - item.offsetWidth) / 2
  }
  // The horizontal strip also supports a mouse without a sideways wheel.
  function changeLook(step) {
    const n = swatches.length
    for (let offset = 1; offset < n; offset++) {
      const index = (choice + step * offset + n) % n
      if (swatches[index].disabled) continue
      show(index, draftFace, false)
      revealLook()
      break
    }
  }
  $('#prevLook').onclick = () => changeLook(-1)
  $('#nextLook').onclick = () => changeLook(1)
  const anchorData = () => ({ ...legacy, anchor, custom })
  function persist() {
    const result = save(anchorData())
    if (result === 'ok') return true
    notify(result === 'changed' ? tr('其他页面更新了存档。请刷新后再保存', 'Save updated in another tab. Refresh before saving.') : tr('浏览器未允许保存，本次漫游中仍可使用', 'Storage is unavailable. Changes last for this visit only.'))
    return false
  }
  function respawn() {
    if (anchor === 'saved' && custom) handlers.restore(custom)
    else if (anchor === 'car' || anchor === 'bike') handlers.special(anchor)
    else handlers.jump(Number(anchor))
  }
  function apply() {
    const portrait = profile.portrait
    const signature = JSON.stringify(portrait)
    if (begun && selected === profile.look && face === profile.face && portraitKey === signature && !panel.open) return
    selected = profile.look
    face = profile.face
    dress(walker.root, selected, { face, portrait })
    portraitKey = signature
    if (panel.open && !fitting.edited(choice, draftFace)) {
      fitting = outfitDraft(profile)
      show(selected, face, true)
      revealLook()
    }
  }
  function wear(move = false) {
    if (fitting.edited(choice, draftFace)) {
      const result = fitting.submit(choice, draftFace)
      if (result === 'changed') {
        const refreshed = profile.refresh() === 'ok'
        fitting = outfitDraft(profile)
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
  function pin() {
    const here = handlers.capture()
    if (!here) {
      notify(tr('请在步行状态下设置锚点', 'Stand on the ground to save your spot.'))
      return
    }
    if (panel.open && !wear()) return
    custom = here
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
    if (persist()) notify(tr('已应用 · ', 'Updated · ') + wardrobeName(faces[face]) + ' · ' + wardrobeName(looks[selected]))
  }
  $('#saveHere').onclick = pin
  $('#back').onclick = () => panel.close()
  panel.oncancel = (e) => {
    if (!begun) {
      e.preventDefault()
      $('#begin').click()
    }
  }
  panel.onkeydown = (e) => {
    // Focus can linger on the start button until the next layout after close.
    if (!panel.open) return
    if (gameKey(e) === keyCode('character') && begun && !e.repeat && !skipShortcut(e)) {
      e.stopPropagation()
      panel.close()
    }
    if (gameKey(e) === 'Enter' && e.target === $('#begin')) {
      e.preventDefault()
      $('#begin').click()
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
    open, reopen, pin, respawn, startAt, apply,
    checkpoint: () => checkpoint(anchorData()),
    draw: dt => viewer?.draw(dt),
  }
}
