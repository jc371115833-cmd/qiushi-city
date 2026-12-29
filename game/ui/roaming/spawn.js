import { keyCode, skipShortcut } from '../../engine/controls.ts'
import * as T from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { dress, looks } from '../../engine/avatar/appearance.js'
import { faces, updatePortrait } from '../../engine/avatar/faces.js'
import { $, icon, notify } from './widgets.js'
import { localOutfit, openExplorer } from '../../gameplay/explorer.js'

function portrait(walker) {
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
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    drag = e.clientX
  }
  canvas.onpointermove = (e) => {
    if (drag == null) return
    angle += (e.clientX - drag) * 0.014
    drag = e.clientX
  }
  canvas.onlostpointercapture = () => (drag = null)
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
  const panel = $('#start'),
    viewer = portrait(walker)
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
    btn.disabled = !profile.unlocked(i)
    if (btn.disabled) btn.title = '完成玉泉毕业巡游后解锁'
    btn.innerHTML = '<i style="background:' + look.color + '"></i>' + look.name
    btn.onclick = () => show(i, draftFace, false)
    $('#looks').append(btn)
    return btn
  })
  const portraits = faces.map(({ name }, i) => {
    const btn = document.createElement('button')
    const img = new Image()
    img.alt = ''
    img.draggable = false
    btn.dataset.face = i
    btn.append(img, name)
    btn.onclick = () => show(choice, i, true)
    $('#faces').append(btn)
    return btn
  })
  function show(lookIndex, faceIndex, near) {
    if (choice !== lookIndex) {
      portraits.forEach((btn, j) => (btn.querySelector('img').src = faces[j].thumb(lookIndex)))
    }
    choice = lookIndex
    draftFace = faceIndex
    swatches.forEach((btn, j) => btn.setAttribute('aria-pressed', choice === j))
    portraits.forEach((btn, j) => btn.setAttribute('aria-pressed', draftFace === j))
    viewer.show(choice, draftFace, near, profile.state.portrait)
  }
  function pick(key) {
    draft = key
    for (const el of rows) el.setAttribute('aria-pressed', el.dataset.point === key)
    const label = key === 'saved' ? custom.name : targets.get(key)
    $('#begin span').textContent = '从' + label + '出发'
  }
  function open() {
    if (panel.open) return
    $('#back').hidden = !begun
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
    dress(walker.root, selected, { face, portrait })
    appliedPortrait = signature
    if (panel.open) {
      show(selected, face, true)
      revealLook()
    }
  }
  function wear() {
    if (choice !== selected || draftFace !== face) {
      const result = profile.choose(choice, draftFace)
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
    if (persist()) notify('已应用 · ' + faces[face].name + ' · ' + looks[selected].name)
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
    if (e.code === keyCode('character') && begun && !e.repeat && !skipShortcut(e)) {
      e.stopPropagation()
      panel.close()
    }
    if (e.code === 'Enter' && e.target === $('#begin')) {
      e.preventDefault()
      $('#begin').click()
    }
  }
  function startAt(index) {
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
  return { open, reopen, pin, respawn, startAt, apply, checkpoint: () => pendingSave ? writeAnchor() : status(), draw: viewer.draw }
}
