import { keyCode, skipShortcut } from '../../engine/controls.ts'
import { viewport } from '../../platform/viewport.ts'
import * as T from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { dress, looks } from '../../engine/avatar/appearance.js'
import { cloneDriver, equipHazumi, removeHazumi, syncHazumi } from '../../engine/avatar/hazumi.ts'
import { walkingBuild } from '../../engine/avatar/physique.ts'
import { faces, updatePortrait } from '../../engine/avatar/faces.js'
import { $, icon, notify } from './widgets.js'
import { consumeResume } from '../menu/home'
import { connectRoamingHome } from '../menu/roaming'
import { equipGuest, removeGuest, syncGuest, guestRigOf, cloneWithoutGuest } from '../../engine/avatar/guests.ts'
import { guestIndex, guestTemplate, guestNames } from '../../platform/identity'
import { portraitOptions } from '../portraitMenu'
import { usesDuo, portraitForFace } from '../../gameplay/profile'
import { localOutfit, openExplorer } from '../../gameplay/explorer.js'

function applyCostume(root, look, face, profile) {
  root.userData.appearance = profile
  const source = root.getObjectByName('casual-walker').parent
  removeGuest(root)
  removeHazumi(source)
  dress(root, look, { face, portrait: profile })
  if (profile?.hazumi) equipHazumi(source, profile)
  if (profile?.natural) equipGuest(root, source, profile)
}

function portrait(walker, panel) {
  const canvas = $('#preview')
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(2, Math.max(1.35, devicePixelRatio)))
  renderer.toneMapping = T.ACESFilmicToneMapping
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(28, 1, 0.05, 20)
  const person = cloneDriver(walker.root.getObjectByName('casual-walker').parent, () => cloneWithoutGuest(walker.root, () => clone(walker.root)))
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
    $('#inspect').textContent = close ? '全身' : '近景'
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
    reset() {
      drag = null
      person.rotation.y = angle = straight
      zoom = 1
    },
    show(look, face, near, portrait) {
      courier = !!portrait?.hazumi
      applyCostume(person, look, face, portrait)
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
      const guest = person.userData.appearance?.natural && guestRigOf(person)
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
      const near = Math.max(guest ? 1.16 : courier ? 1.04 : 0.765, 0.604 / camera.aspect)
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
  const { area, profile, stops, extra = [] } = handlers
  const { profile: pref, save, status } = openExplorer(area)
  let custom = handlers.valid(pref.custom) ? pref.custom : null
  let selected = profile.look, face = profile.face, anchor = pref.anchor ?? '0'
  let appliedPortrait
  let legacy = localOutfit(pref, selected, face)
  let draft,
    choice,
    draftFace,
    begun = false
  const panel = $('#start')
  let home, viewer, previewLook
  let resume = consumeResume(area)
  const onCover = () => panel.hasAttribute('data-cover')
  function bindHome(openTab) {
    home = connectRoamingHome(area, profile, setup, openTab)
  }
  const targets = new Map()
  const rows = []
  function add(key, label, container, html, pt) {
    const btn = document.createElement('button')
    btn.innerHTML = html
    btn.title = label
    btn.dataset.point = key
    btn.onclick = () => pick(key)
    $(container).append(btn)
    rows.push(btn)
    targets.set(key, label)
    if (pt) {
      const pin = document.createElement('button')
      pin.dataset.point = key
      pin.textContent = +key + 1
      pin.title = label
      map.placePin(pin, pt[1], pt[2])
      pin.onclick = btn.onclick
      $('#chart').append(pin)
      rows.push(pin)
    }
    return btn
  }
  map.drawBase($('#chartMap'))
  stops.forEach((pt, i) =>
    add(String(i), pt[0], '#choices', '<b>' + String(i + 1).padStart(2, '0') + '</b>' + pt[0], pt),
  )
  add('car', '郭少的 M4 旁', '#special', icon('car') + '郭少的 M4')
  add('bike', '单车旁', '#special', icon('bike') + '单车旁')
  for (const { key, label } of extra) add(key, label, '#special', icon('pin') + label)
  const marker = add('saved', '自定锚点', '#special', icon('pin') + '自定锚点')
  if (!targets.has(anchor) || (anchor === 'saved' && !custom)) anchor = '0'
  const swatches = looks.map((look, i) => {
    const btn = document.createElement('button')
    btn.dataset.look = i
    btn.innerHTML = '<i style="background:' + look.color + '"></i>' + look.name
    btn.onclick = () => show(i, draftFace, false)
    $('#looks').append(btn)
    return btn
  })
  let duo, courier, natural, portraits, draftGuest
  function show(lookIndex, faceIndex, near, id = guestIndex(profile.portrait)) {
    draftGuest = id
    // Refresh the choices too when the editor in another tab updates this profile.
    const paired = usesDuo(profile.state)
    if (duo !== paired || courier !== !!profile.state.portrait?.hazumi || natural !== !!profile.state.portrait?.natural) {
      natural = !!profile.state.portrait?.natural
      courier = !!profile.state.portrait?.hazumi
      duo = paired
      previewLook = undefined
      $('#faces').replaceChildren()
      portraits = portraitOptions(duo, courier, natural).map(({ name, base, image, guest }) => {
        const btn = document.createElement('button')
        const img = new Image()
        img.alt = ''
        img.draggable = false
        btn.dataset.face = base
        if (guest != null) btn.dataset.guest = guest
        btn.append(img, name)
        btn.onclick = () => show(choice, base, true, guest)
        $('#faces').append(btn)
        return { btn, base, name, img, image, guest }
      })
    }
    if (previewLook !== lookIndex) {
      previewLook = lookIndex
      portraits.forEach(({ img, image }) => (img.src = image(lookIndex)))
    }
    choice = lookIndex
    draftFace = faceIndex
    // A second tab may have completed the Yuquan finale since this page loaded.
    swatches.forEach((btn, j) => {
      btn.disabled = !profile.unlocked(j)
      if (btn.disabled) btn.title = '完成玉泉毕业巡游后解锁'
      else btn.removeAttribute('title')
      btn.setAttribute('aria-pressed', choice === j)
    })
    portraits.forEach(({ btn, base, guest }) => btn.setAttribute('aria-pressed', natural ? guest === id : draftFace === base))
    $('#lookLabel').hidden = $('#looks').hidden = natural || (courier && draftFace === 2)
    viewer.show(choice, draftFace, near, id != null ? guestTemplate(id) : portraitForFace(profile.state, draftFace))
  }
  function pick(key) {
    draft = key
    for (const el of rows) el.setAttribute('aria-pressed', el.dataset.point === key)
    const label = key === 'saved' ? custom.name : targets.get(key)
    $('#begin span').textContent = '从' + label + '出发'
  }
  function open() {
    if (begun || panel.open) return setup()
    profile.refresh()
    selected = choice = profile.look
    face = draftFace = profile.face
    draftGuest = guestIndex(profile.portrait)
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
    viewer ??= portrait(walker, panel)
    $('#again').hidden = !begun
    $('#saveHere').disabled = !handlers.capture()
    marker.hidden = !custom
    if (custom) marker.title = custom.name
    profile.refresh()
    selected = profile.look
    face = profile.face
    viewer.reset()
    show(selected, face, true)
    pick(anchor)
    if (!panel.open) panel.showModal()
    panel.querySelector('.startGrid').scrollTop = 0
    $('#choices [aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' })
    $('#begin').focus({ preventScroll: true })
    revealLook()
  }
  function revealLook() {
    const strip = $('#looks'), item = swatches[choice]
    strip.scrollLeft = item.offsetLeft - swatches[0].offsetLeft - (strip.clientWidth - item.offsetWidth) / 2
  }
  let pendingSave = false
  function writeAnchor() {
    return save({ ...legacy, anchor, custom })
  }
  function persist() {
    const result = writeAnchor()
    pendingSave = result !== 'ok'
    if (result === 'ok') return true
    notify(result === 'changed' ? '其他页面更新了存档。请刷新后再保存' : '浏览器未允许保存，本次漫游中仍可使用')
    return false
  }
  function respawn() {
    if (anchor === 'saved' && custom) handlers.restore(custom)
    else if (anchor === 'car' || anchor === 'bike' || extra.some(item => item.key === anchor)) handlers.special(anchor)
    else handlers.jump(Number(anchor))
  }
  function apply() {
    const portrait = profile.portrait
    const signature = JSON.stringify(portrait)
    if (begun && selected === profile.look && face === profile.face && appliedPortrait === signature && !panel.open) return
    selected = profile.look
    face = profile.face
    applyCostume(walker.root, selected, face, portrait)
    appliedPortrait = signature
    if (panel.open && onCover()) {
      choice = selected
      draftFace = face
      draftGuest = guestIndex(portrait)
      home.refresh()
    } else if (panel.open) {
      show(selected, face, true)
      revealLook()
    }
  }
  function wear() {
    if (choice !== selected || draftFace !== face || draftGuest !== guestIndex(profile.portrait)) {
      const result = draftGuest != null
        ? profile.sculpt({ ...guestTemplate(draftGuest), name: profile.portrait?.name ?? '' })
        : profile.choose(choice, draftFace)
      if (result === 'changed') notify('另一页已更改角色，请刷新后再换装')
      else legacy = localOutfit(legacy, choice, draftFace, true)
    }
    apply()
    // When a distant loading link used to hold focus, closing can leave
    // #begin focused for one frame. Release it before the first jump.
    if (panel.contains(document.activeElement)) document.activeElement.blur()
    panel.close()
    begun = true
    handlers.beginPlay()
  }
  function pin() {
    const here = handlers.capture()
    if (!here) {
      notify('请在步行状态下设置锚点')
      return
    }
    if (panel.open) wear()
    custom = here
    anchor = 'saved'
    if (persist()) notify('已设为出生锚点 · ' + custom.name)
  }
  $('#personal').onclick = open
  $('#begin').onclick = () => {
    const reason = handlers.blocked()
    if (reason) { panel.close(); notify(reason); return }
    anchor = draft
    wear()
    respawn()
    handlers.arrived()
    persist()
  }
  $('#outfit').onclick = () => {
    wear()
    if (persist()) {
      if (profile.portrait?.natural) return notify('已应用 · ' + guestNames[guestIndex(profile.portrait)])
      const name = portraits.find(item => item.base === face)?.name ?? faces[face].name
      notify('已应用 · ' + name + ' · ' + (profile.portrait?.hazumi ? '纸鹤邮差' : looks[selected].name))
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
    if (e.code === keyCode('character') && !onCover() && !e.repeat && !skipShortcut(e)) {
      e.stopPropagation()
      back()
    }
    if (e.code === 'Enter' && e.target === $('#begin') && !skipShortcut(e)) {
      e.preventDefault()
      if (!e.repeat) $('#begin').click()
    }
  }
  function startAt(index) {
    resume = false
    anchor = String(index)
    apply()
    begun = true
    respawn()
    handlers.beginPlay()
  }
  function reopen() {
    begun = false
    panel.close()
    open()
  }
  return {
    bindHome, open, reopen, pin, respawn, startAt, apply,
    checkpoint: () => pendingSave ? writeAnchor() : status(),
    draw(dt) { viewer?.draw(dt) },
  }
}
