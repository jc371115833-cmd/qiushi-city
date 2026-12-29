import { gameKey } from '../../../platform/gameKeys.ts'
import { viewport } from '../../../platform/viewport.ts'
import { createFlight, decorated, gateDistance, kiteRecords, launchNear, pad } from './kiteRules.js'
import { flightView, paint } from './kiteArt.js'
import { language, tr } from './language.js'
import './kites.css'

const markup = `
  <header>
    <div class="kiteName"><i aria-hidden="true"></i><div><small></small><b id="kitePlace"></b></div></div>
    <nav>
      <button data-kite-language aria-keyshortcuts="L"></button>
      <button data-kite-pause aria-keyshortcuts="Space"></button>
      <button data-kite-exit aria-keyshortcuts="Escape"></button>
    </nav>
  </header>
  <section class="kiteBrief">
    <small></small><h2></h2><p class="kiteNote"></p><p class="kiteHow"></p>
    <p class="kiteWarning"></p>
    <footer><strong></strong><button data-kite-play aria-keyshortcuts="E"></button></footer>
  </section>
  <div class="kiteInstruments" hidden>
    <div id="kitePad" role="group">
      <button data-kite-gate></button><i class="kiteAim"></i><i class="kiteDot"></i>
    </div>
    <div class="kiteStats">
      <b></b><div class="kiteChecks" aria-hidden="true"></div>
      <strong></strong><small></small>
      <p role="status" aria-live="polite"></p>
    </div>
  </div>`

const controlKeys = ['KeyA','KeyD','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown']
const direction = (keys,a,b) => Number(keys.has(a) || keys.has(b))

// This overlay stays inside the logical (possibly rotated) stage. A native
// dialog would stop the shared scene clock, so the normal HUD is inert while
// a flight owns the camera. The player and vehicle never leave the shore.
export function createKites({scene, camera, hud, canvas, festival, slot, clear}) {
  const root = document.createElement('section')
  root.id = 'kiteFlight'
  root.hidden = true
  root.tabIndex = -1
  root.setAttribute('role','dialog')
  root.setAttribute('aria-modal','true')
  root.setAttribute('aria-labelledby','kitePlace')
  root.innerHTML = markup
  hud.after(root)
  const cue = document.createElement('aside')
  cue.id = 'kiteCue'
  cue.hidden = true
  cue.innerHTML = '<i aria-hidden="true">↑</i><span></span>'
  hud.append(cue)
  const el = selector => root.querySelector(selector)
  const board = el('.kiteBrief'), controls = el('.kiteInstruments'), dial = el('#kitePad')
  const target = el('[data-kite-gate]'), dot = el('.kiteDot'), aim = el('.kiteAim')
  const description = el('.kiteStats b'), checks = el('.kiteChecks')
  const wind = el('.kiteStats strong'), status = el('.kiteStats p')
  const toggle = el('[data-kite-language]'), start = el('[data-kite-play]')
  const pause = el('[data-kite-pause]'), exit = el('[data-kite-exit]')
  const keys = new Set()
  const records = kiteRecords(slot)
  festival.light(records.best)
  let flight, pointer, saved, view, tick = 0
  const has = (a,b) => direction(keys,a,b)

  function point(node,x,y) {
    node.style.left = (50+50*x/pad.halfWidth)+'%'
    node.style.top = (50-50*(y-pad.center)/pad.halfHeight)+'%'
  }
  function instruments() {
    const f = flight.state, i = f.passes.length
    point(dot,f.x,f.y)
    point(aim,f.aimX,f.aimY)
    const metres = Math.ceil(gateDistance(i)-f.distance)
    const label = tr('风环 ','Ring ')+(i+1)+' / '+f.course.gates.length+'  ·  '+metres+'\u00a0m  ·  '+f.points+tr('\u00a0分','\u00a0pts')
    if (description.textContent!==label) description.textContent = label
    const speed = (f.wind<0 ? '← ' : '→ ')+Math.abs(f.wind).toFixed(1)
    const gust = tr('风偏 ','Drift ')+speed+' m'
    if (wind.textContent!==gust) wind.textContent = gust
  }
  function nextGate() {
    const f = flight.state, i = f.passes.length
    const [x,y] = f.course.gates[i]
    point(target,x,y)
    target.dataset.ring = i+1
    target.style.width = 100*f.course.radius/pad.halfWidth+'%'
    const hint = tr(x<0?'左':'右',x<0?'Left':'Right')+tr(y>pad.center?'上':'下',y>pad.center?' high':' low')
    target.setAttribute('aria-label',tr('瞄准风环 ','Aim for ring ')+(i+1)+' · '+hint)
    checks.innerHTML = f.course.gates.map((_,n) => '<i class="'+
      (n<i ? (f.passes[n] ? 'hit':'miss') : n===i ? 'current' : '')+'"></i>').join('')
    status.textContent = i ? (f.passes[i-1] ? '+'+f.passes[i-1] : tr('错过一环','Missed'))+' · '+hint
      : tr('瞄准金圈','Aim for gold')+' · '+hint
    instruments()
  }
  function translate() {
    if (!flight) return
    const f = flight.state, {course,phase} = f, {partner} = course
    const flying = phase === 'flying', finished = phase === 'finished', paused = phase === 'paused'
    root.lang = language.code
    root.dataset.phase = phase
    root.style.setProperty('--kite-ink',paint(course.palette[0]))
    root.style.setProperty('--kite-trim',paint(course.palette[1]))
    el('.kiteName small').textContent = tr('四城风筝会','KITE FEST')+'   /   '+tr(partner.city,partner.cityEn)
    el('#kitePlace').textContent = tr(course.name,course.en)+' · '+tr(course.kite,course.kiteEn)
    toggle.textContent = tr('English','中文')
    toggle.lang = tr('en','zh')
    pause.textContent = tr('暂停','Pause')
    exit.textContent = tr('收线','Leave')
    pause.hidden = !flying
    controls.hidden = !flying
    board.hidden = flying
    if (flying) {
      dial.setAttribute('aria-label',tr('风筝方向板','Kite controls'))
      el('.kiteStats small').textContent = tr('拖动瞄准 · 方向键微调','Drag to aim · Arrows to trim')
      nextGate()
      return
    }
    el('.kiteBrief small').textContent = partner.greeting+'  '+partner.name+'  /  '+tr(partner.city,partner.cityEn)
    const count = f.passes.filter(Boolean).length
    el('.kiteBrief h2').textContent = finished ? tr('穿过 '+count+' 环 · '+f.points+' 分',count+' / 5 rings · '+f.points+' pts')
      : paused ? tr('已暂停','Flight paused') : tr('一起放飞「'+course.kite+'」','Fly '+course.kite)
    const score = records.best[course.id]
    const total = records.best.filter(decorated).length
    const prize = records.gold
      ? tr('三座展台都亮了！下次放飞可用金色尾带。','All three piers are lit! Fly again with gold ribbons.')
      : decorated(score)
        ? tr('展台金环亮了！再点亮 '+(3-total)+' 处，解锁金色尾带。','Pier lit! Light all three for gold ribbons. '+total+' / 3')
        : tr('多试一次，穿过三环就能点亮这里。','Try again. Fly through three rings to light this pier.')
    el('.kiteNote').textContent = finished ? prize : paused ? tr('绳线已稳住，继续时会从原处出发。','Your kite will resume from this position.') : tr(course.story,course.storyEn)
    el('.kiteHow').textContent = finished
      ? records.gold
        ? tr('收齐之江两张叶拓，在校园手册的「履历」里领取「风与叶」纪念画。',
          'Collect both leaves at Zhijiang for the Wind and Leaves print in your travel journal.')
        : tr('从地图的湖心桥、湖畔长廊和科研楼 C 前往三处展台。','Look for the kites at Lake Bridge, Lakeside Walk and Research Lab C.')
      : tr('拖动左下角方向板或按方向键，让风筝穿过金圈。逆风微调，过三环点亮展台。','Drag on the pad or use the arrow keys. Aim at the gold rings and steer against the wind. Hit three to light this pier.')
    el('.kiteWarning').textContent = finished && saved!=='ok'
      ? tr('存档不可写或已在别处更新，本次成绩仅本页有效。','Storage unavailable or changed. This score stays in this tab.') : ''
    el('.kiteBrief strong').textContent = tr('最佳 ','Best ')+score+' / 100'
    start.textContent = finished ? tr('再来一次','Fly again') : paused ? tr('继续','Resume') : tr('放飞','Launch')
  }

  function release() {
    keys.clear()
    if (pointer !== undefined && dial.hasPointerCapture(pointer)) dial.releasePointerCapture(pointer)
    pointer = undefined
  }
  function suspend() {
    release()
    if (flight?.state.phase!=='flying') return
    flight.pause()
    translate()
    start.focus({preventScroll:true})
  }
  function land() {
    if (!flight) return
    release()
    view.close()
    flight = undefined
    root.hidden = true
    hud.inert = canvas.inert = false
    hud.classList.remove('flyingKite')
    clear()
  }
  function prepare(course) {
    flight = createFlight(course)
    view ??= flightView(scene,festival)
    view.open(flight.state,records.gold)
    saved = undefined
    tick = 0
  }
  function play() {
    if (!flight || flight.state.phase==='flying') return
    if (flight.state.phase==='finished') prepare(flight.state.course)
    flight.begin()
    translate()
    root.focus({preventScroll:true})
  }
  function steer(e) {
    const box = viewport.box(dial)
    const {x,y} = viewport.point(e)
    flight.aim(((x-box.left)*2/box.width-1)*pad.halfWidth,
      pad.center+(1-(y-box.top)*2/box.height)*pad.halfHeight)
    point(aim,flight.state.aimX,flight.state.aimY)
  }
  dial.onpointerdown = e => {
    if (pointer!==undefined || flight?.state.phase!=='flying' || e.button!==0) return
    e.preventDefault()
    dial.setPointerCapture(e.pointerId)
    pointer = e.pointerId
    steer(e)
  }
  dial.onpointermove = e => {
    if (pointer===e.pointerId) steer(e)
  }
  dial.onlostpointercapture = e => { if (pointer===e.pointerId) pointer = undefined }
  target.onclick = e => {
    if (!flight || e.detail!==0 || flight.state.phase!=='flying') return
    flight.aim(...flight.state.course.gates[flight.state.passes.length])
  }
  exit.onclick = land
  pause.onclick = suspend
  start.onclick = play
  toggle.onclick = () => language.toggle()
  language.watch(translate)
  window.addEventListener('blur',suspend)
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) suspend() })
  window.addEventListener('keydown',e=>{
    if (!flight || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return
    const key = gameKey(e)
    if (key==='Tab') {
      const buttons = [...root.querySelectorAll('button')].filter(b=>b.getClientRects().length)
      const at = buttons.indexOf(document.activeElement)
      const next = at<0 ? (e.shiftKey ? buttons.length-1 : 0) : (at+buttons.length+(e.shiftKey ? -1 : 1))%buttons.length
      buttons[next].focus()
      e.preventDefault()
      return
    }
    if (key==='Space' && e.target instanceof HTMLButtonElement) return
    if (controlKeys.includes(key)) {
      if (flight.state.phase==='flying') keys.add(key)
    } else if (['Escape','Space','KeyE','KeyL'].includes(key)) {
      if (!e.repeat) {
        if (key==='Escape') land()
        else if (key==='KeyL') toggle.click()
        else if (flight.state.phase==='flying') suspend()
        else play()
      }
    } else return
    // On Escape, the regular input router becomes active in this same event.
    e.preventDefault()
    e.stopImmediatePropagation()
  },true)
  window.addEventListener('keyup',e=>keys.delete(gameKey(e)))

  return {
    checkpoint: records.checkpoint,
    get active() { return !!flight },
    best: course => records.best[course.id],
    open(course) {
      if (flight) return
      clear()
      prepare(course)
      hud.inert = canvas.inert = true
      hud.classList.add('flyingKite')
      root.hidden = false
      translate()
      start.focus({preventScroll:true})
    },
    close: land,
    guide(pos,yaw,enabled) {
      const nearby = enabled && launchNear(pos,24)
      const show = Boolean(nearby && !launchNear(pos))
      if (cue.hidden === show) cue.hidden = !show
      if (!show) return
      const dx = nearby.x-pos.x, dz = nearby.z-pos.z
      const distance = Math.round(Math.hypot(dx,dz))
      const text = tr('风筝会','Kite Fest')+' · '+distance+' m'
      if (cue.lastChild.textContent!==text) cue.lastChild.textContent = text
      cue.firstChild.style.transform = 'rotate('+(Math.atan2(dx,-dz)-yaw)+'rad)'
    },
    update(dt) {
      const f = flight.state
      if (f.phase==='flying') {
        const before = f.passes.length
        flight.step(dt,has('KeyD','ArrowRight')-has('KeyA','ArrowLeft'),has('KeyW','ArrowUp')-has('KeyS','ArrowDown'))
        if (f.phase==='finished') {
          release()
          saved = records.finish(f)
          festival.light(records.best)
          translate()
          start.focus({preventScroll:true})
        } else if (before!==f.passes.length) nextGate()
        else if (++tick%3===0) instruments()
      }
      view.draw(f,camera)
    },
  }
}
