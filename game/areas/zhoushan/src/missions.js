import { createTaskDialog } from '../../../ui/tasks/dialog'
import { createTracker } from '../../../ui/hud/directions'
import { keyLabel } from '../../../engine/controls.ts'
import { Group, Mesh, MeshBasicMaterial, OctahedronGeometry, RingGeometry } from 'three'
import { openMissionJournal, missions } from './missionJournal.js'
import { trailStart } from './towerTrail.js'
import { icon } from '../../../ui/roaming/widgets.js'
import { faces } from '../../../engine/avatar/faces.js'
import './missions.css'

// A stable target identity lets the map cache a route between checkpoints.
const targets = new Map(missions.map(job => [job, job.route.map((point, i) => ({
  ...point, id: job.id, label: point.label ?? '浮标 ' + (i + 1),
  kind: job.id === 'regatta' ? 'water' : job.id === 'beacon' && i === job.route.length - 1 ? 'tower' : undefined,
}))]))

function clock(seconds) {
  const tenths = Math.round(seconds * 10)
  return Math.floor(tenths / 600) + ':' + ((tenths % 600) / 10).toFixed(1).padStart(4, '0')
}

function createMarker(scene, surfaceHeight) {
  const group = new Group()
  const yellow = new MeshBasicMaterial({ color: 0xffdb43, toneMapped: false })
  const ring = new Mesh(new RingGeometry(0.92, 1, 64).rotateX(-Math.PI / 2), yellow)
  const diamond = new Mesh(new OctahedronGeometry(0.48), yellow)
  diamond.scale.y = 1.6
  group.add(ring, diamond)
  group.visible = false
  scene.add(group)
  let last
  return (goal, t) => {
    group.visible = !!goal
    if (!goal) return
    if (last !== goal) {
      last = goal
      group.position.set(goal.x, surfaceHeight(goal.x, goal.z) + 0.12, goal.z)
      ring.scale.setScalar(goal.radius)
      // Follow the hillside so the uphill half of the ring stays visible.
      const vertices = ring.geometry.attributes.position
      for (let i = 0; i < vertices.count; i++) {
        const x = goal.x + vertices.getX(i) * goal.radius
        const z = goal.z + vertices.getZ(i) * goal.radius
        vertices.setY(i, (surfaceHeight(x, z) + 0.12 - group.position.y) / goal.radius)
      }
      vertices.needsUpdate = true
      ring.geometry.computeBoundingSphere()
    }
    diamond.position.y = 3.2 + 0.2 * Math.sin(t * 3)
    diamond.rotation.y = t * 1.6
  }
}

export function createMissions({ blocked, stats, hud, travelTo, setPosition, board: boardKayak, rides, kayaking, notify, scene, surfaceHeight, setNight, setBeacon }) {
  const journal = openMissionJournal()
  const mark = createMarker(scene, surfaceHeight)
  let previousBeacon
  setBeacon(!!journal.best.beacon)
  const hub = hud.querySelector('#missionHub')
  const score = hud.querySelector('#score')
  hub.dataset.bindingTitle = '舟山委托'
  const track = createTracker(hub)
  const { board, show, render } = createTaskDialog('missionBoard', 'missionTitle')
  kayaking.bindActivities(startGlow, () => !!journal.run)

  function showHub() {
    const run = journal.run
    track(run
      ? { title: run.job.title, hint: run.job.route[run.next]?.label || '前往起点', step: run.next, total: run.job.route.length }
      : { title: '舟山委托', hint: `已完成 ${Object.keys(journal.best).length} / ${missions.length} 项委托` })
    score.textContent = journal.score.toLocaleString('zh-CN')
    mark(null)
  }
  showHub()

  let invited = false
  function open(welcome = false) {
    if (hud.inert || document.querySelector('dialog[open]')) return
    invited = welcome
    show(welcome ? '迎新志愿者 · 小潮' : '舟山委托', welcome ? '南门广场' : '舟山校区', true,
      `${Object.keys(journal.best).length} / ${missions.length} 完成 · ${journal.score} 积分`)
    draw(journal.run?.job ?? missions.find(job => !journal.best[job.id]) ?? missions[0])
  }

  function greeting(run) {
    return `<section id="welcome">
      <img alt="" src="${faces[2].thumb(2)}">
      <div><h3>同学，欢迎来浙大舟山校区！</h3>
      <p>我是小潮。这里是浙江大学海洋学院，红砖墙和大屋顶延续了玉泉校区的风格。想看船模实验用的大水池，可以去圆池馆。</p>
      <p>从南门沿中轴一直走就是图书馆。从正门下台阶，右边能进智海楼。想逛湖边的话，码头还有皮划艇。</p>
      <p>${run ? '你正在做「' + run.job.title + '」，完成后再来找我吧！' : '今晚要去启真塔点灯，一起上山吗？这里有四项委托，按 ' + keyLabel('missions') + ' 或点「舟山委托」也能接。'}</p></div>
    </section>`
  }

  function draw(job, focus = false) {
    const run = journal.run
    const freeRace = kayaking.glowing
    const colors = { survey: '#70e1bf', courier: '#9cd2ff', regatta: '#71dfed', beacon: '#ffda43' }
    const items = missions.map(entry => {
      const active = entry === run?.job
      const complete = !!journal.best[entry.id]
      return {
        id: entry.id, title: entry.title, icon: entry.icon, color: colors[entry.id],
        subtitle: entry.reward + ' 积分', active, complete,
        quick: active ? undefined : { label: complete ? '重玩' : '接取', disabled: !!run || freeRace },
      }
    })
    const item = items[missions.indexOf(job)]
    const best = journal.best[job.id]
    const steps = targets.get(job).map(point => ({
      label: point.label, note: point.hold ? `停稳 ${point.hold} 秒` : undefined,
    }))
    render({
      label: '完成委托', completed: Object.keys(journal.best).length, total: missions.length, items,
      detail: {
        item, category: '舟山委托', byline: steps[0].label + ' → ' + steps.at(-1).label,
        intro: invited ? greeting(run) : '',
        instructions: job.detail.replace('{mount}', keyLabel('mount')),
        facts: `<span>${icon('trophy', 16)}${best ? '已获 ' + job.reward + ' 分 · 最快 ' + clock(best) : '首次完成 +' + job.reward + ' 积分'}</span>`,
        steps, current: item.active ? run.next : undefined,
        warning: freeRace ? '请先结束当前的划艇挑战，再接取委托。' : run && !item.active
          ? '请先完成或放弃「' + run.job.title + '」，再接取下一项。'
          : (run ? '' : '接取后将前往起点。') + '途中请勿传送。仅保留已完成的成绩。',
        actions: item.active ? [
          { action: 'close', label: `继续 ${run.next} / ${steps.length}`, icon: 'play' },
          { action: 'abort', label: '放弃委托', id: 'missionAbort' },
        ] : freeRace ? [{ action: 'close', label: '返回皮划艇', icon: 'play' }] : [
          { action: 'accept', label: best ? '再来一次' : '接取委托', disabled: !!run, icon: 'flag' },
          ...(!run && !kayaking.timing ? [{ action: 'glow', label: '蓝眼泪 · 追光 30 秒', icon: 'kayak' }] : []),
          ...(run ? [{ action: 'current', label: '查看当前委托' }] : []),
        ],
      },
    }, focus)
  }
  hub.onclick = () => open()
  board.onclick = (e) => {
    const btn = e.target.closest('button')
    if (!btn || btn.disabled || hud.inert) return
    if (btn.dataset.taskPick) return draw(missions.find(job => job.id === btn.dataset.taskPick), true)
    if (btn.dataset.act === 'current') return draw(journal.run.job, true)
    const id = btn.dataset.mission ?? (btn.dataset.act === 'accept' ? btn.closest('[data-job]').dataset.job : undefined)
    board.close()
    if (btn.dataset.act === 'glow') return startGlow()
    if (btn.id === 'missionAbort') {
      if (journal.run?.job.id === 'regatta' && rides.vehicle?.kayak &&
          kayaking.race.next >= 0 && kayaking.race.next < journal.run.job.route.length)
        kayaking.challenge()
      reset()
      notify('已放弃委托')
      return
    }
    if (!id || journal.run || kayaking.glowing) return
    if (blocked()) return notify(blocked())
    if (id === 'beacon') return startBeacon()
    if (id === 'courier') {
      if (!rides.vehicle?.bike) {
        const bike = rides.getPoint(true)
        if (!bike) return notify('单车旁没有空位，请骑上任意单车后接取')
        setPosition(bike)
      }
    } else travelTo(id === 'survey' ? 12 : 3)
    if (!journal.start(id)) return
    stats?.job(id, 'start')
    showHub()
    notify('已接取 · ' + journal.run.job.title)
  }

  function startGlow() {
    if (hud.inert || journal.run || kayaking.timing || document.querySelector('dialog[open]')) return false
    if (blocked()) return notify(blocked())
    if (!rides.vehicle?.kayak) {
      if (!travelTo(3)) return false
      boardKayak()
    }
    if (!rides.vehicle?.kayak || !kayaking.startGlow()) return false
    setNight()
    notify('虚构湖上光效实验 · 连续穿过蓝色光圈，最高 5 倍')
    return true
  }
  function startBeacon() {
    if (kayaking.glowing || !journal.start('beacon')) return false
    // Unlike the other jobs, this one accepts before moving ashore. The
    // active mission now suppresses the boat's usual exit report.
    if (kayaking.timing) stats?.job('kayak', 'abort')
    stats?.job('beacon', 'start')
    previousBeacon = setBeacon(false) ?? !!journal.best.beacon
    setNight()
    setPosition(trailStart)
    showHub()
    notify('点亮灯塔 · 沿小径穿过黄圈，前往启真塔')
    return true
  }
  function finish(result) {
    stats?.job(result.job.id, 'win')
    showHub()
    if (result.job.id === 'beacon') setBeacon(true)
    const prize = result.reward ? ' +' + result.reward + ' 分' : result.record ? ' 新纪录' : ' 完成'
    notify(result.job.title + prize + ' · ' + clock(result.elapsed) + (result.saved ? '' : ' · 本次未存档'))
  }
  function ignite() {
    if (hud.inert) return false
    const result = journal.ignite()
    if (!result) return false
    finish(result)
    return true
  }
  function update(dt, frame) {
    if (!journal.run || hud.inert) return
    const vehicle = rides.vehicle
    const race = kayaking.race
    const id = journal.run.job.id
    const beacon = id === 'beacon'
    const result = journal.step(dt, { ...frame, vehicle, race })
    if (result?.kind === 'finish') return finish(result)
    if (result?.kind === 'cancel') {
      stats?.job(id, 'abort')
      if (beacon) setBeacon(previousBeacon)
      showHub()
      return notify('已离开路线，按 ' + keyLabel('missions') + ' 或点「舟山委托」重新接取')
    }
    const { job, next, elapsed, hold } = journal.run
    const goal = job.route[next]
    if (result) notify(result.label + ' · ' + next + ' / ' + job.route.length)
    const inTower = journal.beaconReady && frame.room?.e.kind === 'tower'
    mark(job.id === 'regatta' || inTower ? null : goal, elapsed)
    const dx = goal.x - frame.pos.x
    const dz = goal.z - frame.pos.z
    const distance = Math.hypot(dx, dz)
    let text = ''
    if (frame.mode === 2) text = '切回跟随视角继续'
    else if (inTower && frame.deck && !frame.isNight) text = '按 T 或点「切换夜间」'
    else if (inTower && frame.deck) text = '按 E 或点「点亮灯塔」'
    else if (inTower) text = '按 E 或点「登上观景台」'
    else if (beacon && next >= job.route.length - 2 && frame.near?.kind === 'tower')
      text = '按 E 或点「进入启真塔」'
    else if (beacon && !frame.isNight) text = '按 T 或点时段切至夜间'
    else if (job.id === 'courier' && !vehicle) text = '按 ' + keyLabel('mount') + ' 或点「骑单车」'
    else if (job.id === 'regatta' && !vehicle?.kayak) text = '按 ' + keyLabel('mount') + ' 或点「上艇」'
    else if (job.id === 'regatta' && race.next < 0) text = '按 Q 或点「计时挑战」'
    else if (goal.hold && distance <= goal.radius)
      text = (job.id === 'survey' ? '停稳采样 ' : '刹停交付 ') + Math.ceil((goal.hold - hold) * 10) / 10 + ' 秒'
    track({
      title: job.title, time: `${next}/${job.route.length} · ${clock(elapsed)}`,
      hint: text || (goal.label ?? '浮标 ' + (next + 1)) + ' · ' + Math.round(distance) + ' m',
      bearing: inTower ? 0 : Math.atan2(dx, -dz) - frame.yaw,
      step: next, total: job.route.length, local: !!text,
    })
  }
  function reset() {
    if (journal.run) stats?.job(journal.run.job.id, 'abort')
    if (journal.run?.job.id === 'beacon') setBeacon(previousBeacon)
    journal.abandon()
    showHub()
  }
  return {
    update, reset, welcome: () => open(true), startBeacon, startGlow, ignite,
    checkpoint: () => journal.checkpoint() && kayaking.checkpoint(),
    get active() { return !!journal.run },
    get goal() {
      const run = journal.run
      return run ? targets.get(run.job)?.[run.next] ?? null : null
    },
    get regattaActive() { return journal.run?.job.id === 'regatta' },
    get glowActive() { return kayaking.glowing },
    get beaconActive() { return journal.run?.job.id === 'beacon' },
    get beaconReady() { return journal.beaconReady },
  }
}
