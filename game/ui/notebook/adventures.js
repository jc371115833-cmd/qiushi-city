import { createTaskDialog } from '../tasks/dialog'
import { createTracker } from '../hud/directions'
import { openSlot } from '../../platform/storage.ts'
import { Group, Mesh, MeshBasicMaterial, RingGeometry, SphereGeometry } from 'three'
import { icon } from '../roaming/widgets.js'
import './games.css'

const radius = 4.5
function flowerMarker(scene, surfaceHeight) {
  const group = new Group()
  const gold = new MeshBasicMaterial({ color: 0xffd546, toneMapped: false })
  const ring = new Mesh(new RingGeometry(radius - 0.19, radius, 64), gold)
  ring.rotation.x = -Math.PI / 2
  const bloom = new Group()
  const petal = new SphereGeometry(0.24, 12, 8)
  for (let i = 0; i < 5; i++) {
    const angle = i * Math.PI * 0.4
    const leaf = new Mesh(petal, gold)
    leaf.scale.set(0.9, 1.6, 0.33)
    leaf.position.set(-Math.sin(angle) * 0.4, Math.cos(angle) * 0.4, 0)
    leaf.rotation.z = angle
    bloom.add(leaf)
  }
  bloom.add(new Mesh(petal, new MeshBasicMaterial({ color: 0xfffce2 })))
  group.add(ring, bloom)
  scene.add(group)
  group.visible = false
  return (goal, time, yaw) => {
    group.visible = !!goal
    if (!goal) return
    group.position.set(goal.x, surfaceHeight(goal.x, goal.z) + 0.13, goal.z)
    bloom.position.y = 3.4 + Math.sin(time * 2.5) * 0.2
    bloom.rotation.set(0, -yaw, time * 0.55, 'YXZ')
  }
}

export function createAdventures({ hud, travelTo, rides, notify, scene, surfaceHeight, campus, activity }) {
  const { createPassport, cover, saveCard, poem } = activity
  const key = campus.id + '.adventure.1'
  const slot = openSlot(key)
  const passport = createPassport(
    campus,
    () => slot.initial,
    (v) => {
      if (slot.save(JSON.parse(v)) !== 'ok') throw new Error('手记未能保存')
    },
  )
  const { story, state, route } = passport
  const mark = flowerMarker(scene, surfaceHeight)
  const hub = hud.querySelector('#missionHub')
  const score = hud.querySelector('#score')
  hub.dataset.bindingTitle = story.name
  const track = createTracker(hub)
  const { board, page, show: present, render } =
    createTaskDialog('adventureBoard', 'adventureTitle', poem ? 'poetry' : 'lakeside')
  const count = () => state.best.filter(Boolean).length
  let stopGame,
    lastPos,
    elapsed = 0,
    hold = 0,
    prompted = false
  function refresh() {
    hold = 0
    prompted = false
    lastPos = null
    const goal = passport.goal
    mark(null)
    track(goal
      ? { title: story.name, hint: goal.label, step: state.next, total: route.length, time: `${state.next + 1}/${route.length}` }
      : { title: story.name, hint: `已收藏 ${count()} / ${route.length} 枚印章` })
    score.textContent = state.best.reduce((total, points) => total + points, 0).toLocaleString('zh-CN')
  }
  refresh()

  function clearGame() {
    stopGame?.()
    stopGame = null
    page.onkeydown = null
  }
  function show(title, subtitle) {
    clearGame()
    present(title, subtitle)
  }
  function stamps() {
    return `<ol>${route
      .map(
        ({ label }, i) => `
      <li class="${state.best[i] ? 'collected' : ''}" ${state.next === i ? 'aria-current="step"' : ''}>
        <b>${story.pieces[i]}</b><span>${label}</span>
        <small>${state.best[i] ? '最佳 ' + state.best[i] + ' 分' : state.next === i ? '前往此处' : '第 ' + (i + 1) + ' 站'}</small>
      </li>`,
      )
      .join('')}</ol>`
  }
  let invited = false
  function open(welcome = false) {
    if (hud.inert || (!board.open && document.querySelector('dialog[open]'))) return
    clearGame()
    invited = welcome
    present(story.name, welcome ? '迎新志愿者 · 小潮' : campus.name, true,
      `已收藏 ${count()} / ${route.length} 枚印章`)
    draw(passport.goal ? state.next : 0)
  }

  // Selecting an entry previews that stamp. Only the passport can advance
  // the current station, including on replay with previously earned stamps.
  function draw(index, focus = false) {
    const goal = passport.goal
    const collected = count() === route.length
    const items = route.map(({ label }, i) => ({
      id: String(i), title: story.pieces[i], subtitle: label, icon: poem ? 'book' : 'wave',
      color: poem ? '#ffcc75' : '#70e1bf', active: i === state.next, complete: !!state.best[i],
    }))
    const steps = route.map(({ label }, i) => ({
      label: label + ' · ' + story.pieces[i], complete: !!state.best[i],
      note: state.best[i] ? '最佳 ' + state.best[i] + ' 分' : undefined,
    }))
    const instructions = goal
      ? hold >= 0.6
        ? '已抵达' + goal.label + '，可以开始挑战。'
        : '跟随任务箭头，进入' + goal.label + '的金圈后停稳。'
      : '从' + route[0].label + '出发，步行、骑车或开车到金圈内停稳，完成三站挑战可集齐手记。'
    const actions = goal ? [
      hold >= 0.6
        ? { action: 'play', label: '开始挑战', icon: 'play' }
        : { action: 'jump', label: '直达当前站', icon: 'pin' },
      { action: 'close', label: '继续探索' },
      { action: 'stop', label: '停止引导' },
    ] : [
      { action: 'start', label: collected ? '再走一遍' : '接取支线', icon: 'flag' },
      ...(collected ? [{ action: 'card', label: '保存明信片', icon: 'download' }] : []),
    ]

    render({
      label: '收藏印章', completed: count(), total: route.length, items,
      detail: {
        item: { ...items[index], title: story.title },
        category: story.game,
        byline: `第 ${index + 1} 站 · ${steps[index].label}`,
        art: cover(poem),
        quote: state.best[index] ? story.notes[index] : (invited ? '欢迎来' + campus.name + '！' : '') + story.intro,
        instructions, actions, steps, current: goal ? state.next : undefined,
        facts: `<span>${icon('medal', 16)}${steps[index].note ?? '完成本站收集「' + story.pieces[index] + '」'}</span>`,
        extra: `<div class="trial">
          <div><strong>${story.game}</strong><p>${state.practice ? '试玩最佳 ' + state.practice + ' 分' : '随时练习，单独计分'}</p></div>
          <button data-act="practice">直接试玩</button>
        </div>`,
      },
    }, focus)
  }
  function play(practice) {
    const level = practice ? 2 : state.next
    const label = practice ? '自由练习' : `第 ${level + 1} 站 · ${route[level].label}`
    show(story.game, story.name + '   /   ' + label)
    const game = activity.play
    stopGame = game(page, level, story, (points) => {
      const saved = passport.win(points, practice)
      if (!practice) refresh()
      const done = !practice && !passport.goal
      show(practice ? '练习完成' : done ? '手记集齐' : '收录 · ' + story.pieces[level], label)
      page.innerHTML = `
        <div class="storyCover result">
          ${cover(poem)}
          <h3>${points} 分</h3><p>${practice ? '练习最佳 ' + state.practice + ' 分' : story.notes[level]}</p>
        </div>
        ${practice ? '' : stamps()}
        <p class="guideText">${!saved ? '存档不可写或已在其他页面更新，成绩仅在本页有效。' : ''}
          ${practice ? '练习成绩另存，不影响校园支线。' : done ? story.finish : '下一站 · ' + passport.goal.label}</p>
        <div class="journalActions">
          <button data-act="journal">查看手记</button>
          ${done ? '<button data-act="card">保存明信片</button>' : ''}
          ${
            practice
              ? '<button class="primary" data-act="practice">再试一次</button>'
              : `<button class="primary" data-act="close">${done ? '返回校园' : '继续探索'}</button>`
          }
        </div>`
    })
  }
  hub.onclick = () => open()
  board.onclose = clearGame
  board.onclick = (e) => {
    const button = e.target.closest('button')
    if (!button || button.disabled || hud.inert) return
    if (button.dataset.taskPick) return draw(Number(button.dataset.taskPick), true)
    if (button.classList.contains('close')) return board.close()
    switch (button.dataset.act) {
      case 'close':
        return board.close()
      case 'card':
        return saveCard(poem, passport).catch(() => {
          button.textContent = '保存失败，重试'
        })
      case 'journal':
        return open()
      case 'play':
        return play(false)
      case 'practice':
        return play(true)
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
        if (!saved) return notify('手记未能保存，本次引导变更仅在当前页面生效')
        notify(passport.goal ? '跟随箭头前往' + passport.goal.label : '已停止引导，收藏仍保留')
    }
  }

  function update(dt, { pos, yaw, mode, active, airborne, room }) {
    const goal = passport.goal
    if (!goal || !active || hud.inert) return
    elapsed += dt
    mark(goal, elapsed, yaw)
    const dx = goal.x - pos.x,
      dz = goal.z - pos.z
    const distance = Math.hypot(dx, dz)
    const stopped =
      lastPos &&
      Math.hypot(pos.x - lastPos.x, pos.z - lastPos.z) <= dt * 0.35 &&
      Math.abs(rides.vehicle?.speed ?? 0) < 0.35
    lastPos = { x: pos.x, z: pos.z }
    const inside = distance <= radius && !airborne && !room && mode !== 2
    if (!inside) prompted = false
    hold = inside && stopped ? hold + dt : 0
    const text =
      mode === 2
        ? '切回地面视角继续'
        : !inside
          ? `${goal.label} · ${Math.round(distance)} m`
          : hold < 0.6
            ? '在金圈内停稳'
            : '已抵达 · 点击挑战'
    track({
      title: story.name, hint: text, time: `${state.next + 1}/${route.length}`,
      bearing: Math.atan2(dx, -dz) - yaw,
      step: state.next, total: route.length, local: mode === 2 || inside,
    })
    if (hold >= 0.6 && !prompted) {
      prompted = true
      play(false)
    }
  }
  return {
    get goal() {
      return passport.goal
    },
    update,
    checkpoint: () => slot.status() === 'blocked' ? slot.save(state) : slot.status(),
    reset: refresh,
    welcome: () => open(true),
  }
}
