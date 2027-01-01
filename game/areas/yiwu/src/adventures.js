import { gameKey } from '../../../platform/gameKeys.ts'
import { keyLabel, onControlChange } from '../../../engine/controls.ts'
import { language as locale, tr as text } from './language.js'
import { Group, Mesh, MeshBasicMaterial, RingGeometry, TorusGeometry, SphereGeometry } from 'three'
import { createTaskDialog } from '../../../ui/tasks/dialog'
import { activityCheckpoints } from './gameRules.js'
import { nextStation, passportBoard } from './passportBoard.js'
import { createTracker } from '../../../ui/hud/directions'
import { passportDestination, radius } from './navigator.js'
import { cover, play, saveCard, seal } from './games.js'
import { cityLetters } from './letters.js'
import { createBookHunt } from './bookHunt.js'
import './games.css'
import './walks.css'

function globeMarker(scene, surfaceHeight) {
  const group = new Group()
  const gold = new MeshBasicMaterial({ color: 0xffd546, toneMapped: false })
  const ring = new Mesh(new RingGeometry(radius - 0.19, radius, 64), gold)
  ring.rotation.x = -Math.PI / 2
  const marker = new Group()
  for (let i = 0; i < 3; i++) {
    const arc = new Mesh(new TorusGeometry(0.61, 0.035, 6, 32), gold)
    arc.rotation.y = i * Math.PI / 3
    marker.add(arc)
  }
  marker.add(new Mesh(new SphereGeometry(0.52, 16, 12), new MeshBasicMaterial({ color: 0x0b8279 })))
  group.add(ring, marker)
  scene.add(group)
  group.visible = false
  return (goal, time) => {
    group.visible = !!goal
    if (!goal) return
    group.position.set(goal.x, surfaceHeight(goal.x, goal.z) + 0.13, goal.z)
    marker.position.y = (goal.index === 1 ? 2.24 : 3.4) + Math.sin(time * 2.5) * 0.12
    marker.rotation.set(0.38, time * 0.72, 0.28)
  }
}

export function createAdventures({ passport, hud, travelTo, rides, notify, scene, surfaceHeight, walks, kites }) {
  const { story, state, route } = passport
  const location = site => text(site.label, site.labelEn)
  const task = site => text(site.task, site.en)
  const finish = () => text(story.finish, 'All three stamps collected! Save your postcard and see the globe light up at Welcome Plaza.')
  const mark = globeMarker(scene, surfaceHeight)
  const hunt = createBookHunt(scene, notify)
  const hub = hud.querySelector('#missionHub')
  const score = hud.querySelector('#score')
  const track = createTracker(hub, () => locale.english)
  let destination = null
  const { board, page, show: showDialog, render } = createTaskDialog('adventureBoard', 'adventureTitle', 'passport')
  const language = document.createElement('button')
  language.dataset.act = 'language'
  board.querySelector('.close').before(language)
  let selected = nextStation(passport)
  const count = () => state.best.filter(Boolean).length
  let lastPos, elapsed = 0, hold = 0, prompted = false, revisit

  function guide(hint, bearing = 0, local = false) {
    const goal = passport.goal
    if (walks.active) {
      const { route, stage } = walks.state
      // The companion waits or points back to a missed step. The ordinary
      // route planner cannot infer that from a destination on the ground.
      return track({
        title: route.partner.name, time: Math.min(stage + 1, 2) + '/2',
        step: stage, total: 2, hint, bearing, local: true,
      })
    }
    const title = goal ? text('护照 · ' + goal.task, task(goal)) : text(story.name, 'Global Passport')
    track(goal ? {
      title, hint, bearing, local, step: state.next, total: route.length,
      time: (state.next + 1) + '/' + route.length,
    } : { title, hint })
  }
  function translate() {
    const goal = passport.goal
    hub.lang = board.lang = state.language
    const key = keyLabel('missions')
    hub.dataset.bindingTitle = text(story.name, 'Global Passport')
    hub.title = text(story.name + '（' + key + '）', 'Global Passport (' + key + ')')
    hub.querySelector('kbd').textContent = key
    destination = passportDestination(goal, locale.english)
    if (walks.active) {
      hub.dataset.bindingTitle = walks.label
      hub.title = walks.label + ' (' + key + ')'
      guide(walks.hint())
    } else guide(goal ? location(goal) : text('Global Passport', 'Stamps') + ' · ' + count() + '/3')
    language.textContent = text('English', '中文')
    language.setAttribute('aria-label',language.textContent)
    language.title = text('切换为英文', 'Switch to Chinese')
    language.lang = text('en', 'zh')
    board.querySelector('.close').setAttribute('aria-label',text('回到校园','Back to campus'))
  }
  function refresh() {
    hold = 0
    prompted = false
    lastPos = null
    mark(null)
    hub.classList.toggle('walking', walks.active)
    score.textContent = state.best.reduce((sum, points) => sum + points, 0).toLocaleString('zh-CN')
    translate()
  }
  refresh()
  locale.watch(translate)
  onControlChange(translate)

  function heading(title, subtitle) {
    board.querySelector('.bar small').textContent = subtitle
    board.querySelector('h2').textContent = title
  }
  function show(title, subtitle, onLanguageChange, tasks = false) {
    revisit = onLanguageChange
    language.removeAttribute('aria-keyshortcuts')
    showDialog(title, subtitle, tasks)
  }
  function stamps() {
    return `<ol class="stamps">${route.map((site, i) => `
      <li class="sender${i} ${state.best[i] ? 'collected' : ''}" ${state.next === i ? 'aria-current="step"' : ''}>
        <div class="seal">${seal(i)}</div>
        <b>${site.name}</b><small>${site.cityEn}</small><strong>${task(site)}</strong>
        <span>${location(site)}</span>
        <em>${state.best[i]
          ? text('最佳 ' + state.best[i] + ' 分','Best ' + state.best[i])
          : state.next === i ? text('前往此处','Next stop') : text('第 ' + (i + 1) + ' 站','Stop ' + (i + 1))}</em>
      </li>`).join('')}</ol>`
  }
  const action = (key,zh,en,primary = false) =>
    `<button data-act="${key}"${primary ? ' class="primary"' : ''}>${text(zh,en)}</button>`
  const card = () => action('card','保存纪念卡','Save postcard')
  const globe = primary => action('globe','回到地球装置','Visit the globe',primary)
  const close = () => action('close','继续探索','Keep exploring')
  const journal = primary => action('journal','查看护照','View passport',primary)
  const letters = cityLetters({ show, page, passport, text })

  function open(welcome = false, index = nextStation(passport), focus = false) {
    if (hud.inert || (!board.open && document.querySelector('dialog[open]'))) return
    selected = index
    const title = text(story.name, 'Global Passport')
    const subtitle = welcome ? text('迎新志愿者 · 小义', 'WELCOME TEAM  /  XIAOYI') : 'GLOBAL WELCOME WEEK'
    show(title, subtitle, () => open(welcome, index), true)
    render(passportBoard(passport, index, {
      welcome, arrived: hold >= 0.6, key: keyLabel('missions'), walkCount: walks.count,
    }), focus)
  }

  function begin(level, practice) {
    const site = route[level]
    const label = () => (practice
      ? text('练习','Practice')
      : text('第 ' + (level + 1) + ' 站','Stop ' + (level + 1))) + ' · ' + location(site)
    const subtitle = () => label() + text('   /   ' + site.en.toUpperCase(),'   /   ' + site.name)
    // Keep the active controls, focus and scroll position when only the language changes.
    function translateChallenge() {
      heading(task(site), subtitle())
      translateGame()
    }
    show(task(site), subtitle(), translateChallenge)
    language.setAttribute('aria-keyshortcuts','L')
    const translateGame = play(page, level, state.rounds[level], text, (points) => {
      if (!board.open || revisit !== translateChallenge) return
      const saved = passport.win(points, level, practice)
      if (!practice) refresh()
      const done = !practice && !passport.goal
      function result() {
        const title = practice ? text('练习完成','Practice complete')
          : done ? text('三城连线 · 交流展开幕','The exhibition is open!')
          : text('收录 · ' + site.city + '印章',site.cityEn + ' stamp collected')
        show(title,label(),result)
        const best = state.practice[level]
        const feedback = practice
          ? text('练习最佳 ' + best + ' 分','Personal best in practice: ' + best)
          : text(site.note,site.noteEn)
        const warning = saved ? '' : text('存档不可写或已在其他页面更新，成绩仅在本页有效。','Storage unavailable or changed in another tab. This score lasts for this visit only. ')
        const guide = practice
          ? text('练习另存，不影响迎新周的进度。','Practice scores are separate from your tour.')
          : done ? finish() : text('下一站 · ','Next stop · ') + location(passport.goal)
        page.innerHTML = `
          <div class="storyCover">
            ${cover}
            <h3>${points} ${text('分','/ 100')}</h3><p>${feedback}</p>
          </div>
          ${practice ? '' : stamps()}
          <p class="guideText">${warning}${guide}</p>
          <div class="journalActions">
            ${journal(false)}
            ${done ? card() : ''}
            ${practice
                ? `<button class="primary" data-act="practice" data-level="${level}">${text('再试一次','Try again')}</button>`
                : done ? globe(true) : close() + action('jump','直达下一站','Next stop',true)}
          </div>`
      }
      result()
    })
  }
  function walkPage() {
    show(walks.label, text('义乌 · 国际迎新周','YIWU  /  WELCOME WEEK'), walkPage)
    page.innerHTML = walks.render()+`<div class="journalActions">${walks.active
      ? action('end-walk','结束同行','End walk') + action('restart-walk','从头出发','From the start')
      : journal(true)}</div>`
  }
  hub.onclick = () => walks.active ? walkPage() : open()
  board.onkeydown = (event) => {
    if (gameKey(event) !== 'KeyL' || !language.hasAttribute('aria-keyshortcuts') ||
        event.isComposing || event.ctrlKey || event.altKey || event.metaKey) return
    event.preventDefault()
    if (!event.repeat) language.click()
  }
  board.onclick = (e) => {
    const button = e.target.closest('button')
    if (!button || button.disabled || hud.inert) return
    if (button.classList.contains('close')) return board.close()
    switch (button.dataset.act) {
      case 'preview': {
        const index = story.route.indexOf(button.dataset.taskPick)
        if (index >= 0) open(false, index, true)
        return
      }
      case 'current':
        return open(false, nextStation(passport), true)
      case 'language': {
        if (!revisit) return
        const saved = locale.toggle()
        revisit()
        if (!saved) language.title = text('语言偏好仅在当前页生效','Language setting applies to this visit only')
        return
      }
      case 'close':
        return board.close()
      case 'card':
        try { saveCard(passport) }
        catch { button.textContent = text('保存失败，重试','Save failed, retry') }
        return
      case 'walks':
        return walkPage()
      case 'walk':
        board.close()
        if (!walks.active) walks.start(button.dataset.route)
        return
      case 'restart-walk':
        board.close()
        return walks.start(walks.state.route.id, true)
      case 'end-walk':
        walks.leave()
        return open()
      case 'journal':
        return open()
      case 'letters':
        return letters()
      case 'play':
        return begin(state.next, false)
      case 'practice':
        return begin(Number(button.dataset.level ?? selected), true)
      case 'globe':
        board.close()
        return travelTo(0)
      case 'jump':
        board.close()
        refresh()
        travelTo(passport.goal.index)
        return
      case 'start':
      case 'stop':
        board.close()
        const saved = passport.guide(button.dataset.act === 'start')
        refresh()
        if (!saved) return notify(text('护照未能保存，引导变更仅在当前页面生效','Progress can only be kept in this tab.'))
        notify(passport.goal
          ? text('跟随箭头前往' + passport.goal.label,'Follow the arrows to ' + passport.goal.labelEn)
          : text('已停止引导，印章仍保留','Tour paused. You keep your stamps.'))
    }
  }

  function update(dt, { pos, yaw, mode, active, airborne, room }) {
    if (active && !walks.active && !hud.inert && !airborne && mode !== 2) hunt(dt, room)
    if (walks.active) {
      const s = walks.state
      const point = !s.retrace && (s.waiting || s.blocked) ? s.route.guide(s.front) : walks.goal
      const caption = mode === 2 ? text('切回地面继续','Back to ground') : walks.hint()
      guide(caption, Math.atan2(point.x - pos.x, pos.z - point.z) - yaw)
      return
    }
    const goal = passport.goal
    if (!goal || !active || hud.inert) return
    elapsed += dt
    mark(goal, elapsed)
    const dx = goal.x - pos.x, dz = goal.z - pos.z
    const distance = Math.hypot(dx,dz)
    const stopped = lastPos && Math.hypot(pos.x - lastPos.x, pos.z - lastPos.z) <= dt * 0.35 &&
      Math.abs(rides.vehicle?.speed ?? 0) < 0.35
    lastPos = { x: pos.x, z: pos.z }
    const inside = distance <= radius && !airborne && !room && mode !== 2
    if (!inside) prompted = false
    hold = inside && stopped ? hold + dt : 0
    const caption = mode === 2 ? text('切回地面视角继续','Switch to ground view')
      : room ? text('回到室外继续引导','Go outside to continue')
      : !inside ? `${location(goal)} · ${Math.round(distance)} m`
      : hold < 0.6 ? text('在金圈内停稳','Stop in the gold ring') : text('已抵达 · 点击交流','Tap to join in')
    guide(caption, Math.atan2(dx, -dz) - yaw, inside || !!room || mode === 2 || airborne)
    if (hold >= 0.6 && !prompted) {
      prompted = true
      begin(state.next, false)
    }
  }
  function welcome(station) {
    if (station === undefined) return open(true)
    if (state.next === station) return begin(station, false)
    const p = route[station]
    show(task(p), p.name + '   /   ' + p.cityEn.toUpperCase(), () => welcome(station))
    const guide = text('在护照里领取引导，按顺序合作集章。也可以先试试这一站。','Open your passport to collect the stamps in order. You can also practice here first.')
    page.innerHTML = `<div class="storyCover">${cover}<h3>${p.greeting}</h3>
      <p>${p.quote}<br>${text(p.introduction,p.introEn)}</p></div>
      <p class="guideText">${guide}</p>
      <div class="journalActions">
        <button data-act="practice" data-level="${station}">${text('练习本站','Practice here')}</button>
        ${journal(true)}
      </div>`
  }
  return {
    get goal() {
      if (!walks.active) return destination
      const { route } = walks.state
      return { ...walks.goal, id: 'walk-' + route.id, label: route.partner.name, radius: 2.35 }
    },
    get stamps() { return state.best },
    ...activityCheckpoints(passport, walks, kites),
    update,
    reset: refresh,
    letters,
    welcome,
  }
}
