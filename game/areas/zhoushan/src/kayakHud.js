import { Vector3 } from 'three'
import { $, notify } from '../../../ui/roaming/widgets.js'
import { createPaddling, gates, WATER } from './kayak.js'
import { createKayakModel } from './kayakModel.js'
import { createGates } from './kayakPier.js'
import { recordTime } from './progress.js'
import { glowRecord, glowSeconds } from './glowRun.js'
import { createGlowWater } from './glowWater.js'
import { saveGlowCard } from './glowCard.js'

function clock(seconds) {
  const ticks = Math.round(seconds * 10)
  return Math.floor(ticks / 600) + ':' + ((ticks % 600) / 10).toFixed(1).padStart(4, '0')
}
function label(node, text) {
  if (node.textContent !== text) node.textContent = text
}

export function createKayaking(scene, report) {
  const play = createPaddling()
  const { race, boats } = play
  const fleet = boats.map((b) => createKayakModel(scene, b.color, b.number))
  const animateGates = createGates(scene, gates)
  const card = $('#boatCard'),
    stat = $('#waterStat'),
    hint = $('#waterHint'),
    title = $('#boatTitle'),
    button = $('#challenge span'),
    guide = $('#gateGuide'),
    marker = guide.querySelector('span'),
    arrow = guide.querySelector('i')
  const mobile = matchMedia('(pointer:coarse)').matches
  const hud = $('#hud'),
    start = $('#glowStart'),
    summary = $('#glowStats'),
    finish = $('#glowFinish')
  const screen = new Vector3()
  const route = { gates, next: 0 }
  let next = -1,
    best = 0,
    resultLabel = '', pending = false
  let animateGlow, busy = () => false, savedRun, glowBest = 0, glowPending = false

  function glowMode(enabled) {
    savedRun = null
    summary.hidden = !enabled
    finish.hidden = true
    card.classList.toggle('glowing', enabled)
    guide.classList.toggle('glowing', enabled)
  }

  function startGlow() {
    if (busy() || !play.startGlow()) return false
    animateGlow ??= createGlowWater(scene, matchMedia('(prefers-reduced-motion: reduce)').matches)
    glowMode(true)
    return true
  }
  function endGlow() {
    play.stopGlow()
    animateGlow?.(null)
    glowMode(false)
  }
  $('#glowLeave').onclick = endGlow
  $('#glowSave').onclick = () => {
    if (!play.glow?.done) return
    try { saveGlowCard(play.glow) }
    catch { notify('无法保存战绩卡，请尝试截屏') }
  }
  function showGlow(run) {
    if (run.done && savedRun !== run) {
      const result = glowRecord(run.score, glowBest)
      glowBest = result.best
      glowPending = result.pending
      savedRun = run
      finish.hidden = false
      notify((result.record ? '新纪录 · ' : '追光结束 · ') + run.score + ' 分' + (glowPending ? '（仅本次有效）' : ''))
    }
    label(button, run.done ? '再追一次' : '退出追光')
    label(title, run.done ? (run.next === run.gates.length ? '全部点亮' : '追光结束') : '蓝眼泪')
    label(stat, run.done ? run.score + ' 分' : (glowSeconds - run.elapsed).toFixed(1) + ' s')
    label(hint, run.done ? '用时 ' + run.elapsed.toFixed(1) + ' 秒 · 最高 ' + run.peak + ' 倍'
      : !run.started ? (mobile ? '左摇杆划桨和转向' : '按 W 起划 · A / D 转向') : '3.6 秒内接下一圈 · 最高 5 倍')
    summary.style.setProperty('--remaining', run.done ? '1' : (1 - run.elapsed / glowSeconds).toFixed(3))
    label(summary, run.done ? run.next + '/' + run.gates.length + ' 圈 · 最佳 ' + glowBest + ' 分'
      : !run.started ? (mobile ? '推摇杆开始追光' : '起划后开始计时')
        : run.score + ' 分 · ' + run.next + '/' + run.gates.length + (run.chain > 1 ? ' · ×' + run.chain : ''))
  }

  function update(dt, time, mode, regatta) {
    const glow = play.glow
    for (const [i, b] of boats.entries()) {
      b.position.y = WATER + Math.sin(time * 2.48 + i * 1.22) * 0.009
      fleet[i].update(b, dt, time, !!glow && play.current === b)
    }
    const b = play.current,
      goal = gates[race.next]
    animateGates(time, goal ? race.next : -1)
    if (glow) animateGlow(glow, b, time)
    route.next = race.next
    card.hidden = !b || mode === 2
    if (next !== race.next) {
      next = race.next
      if (next === gates.length && regatta) {
        resultLabel = '委托成绩 · ' + clock(race.elapsed)
      } else if (next === gates.length) {
        report?.('win')
        const record = recordTime(race.elapsed, best)
        best = record.best
        pending = record.result === 'temporary'
        resultLabel = '自由计时最佳 ' + clock(best)
        if (record.result === 'finished') notify('完成六道浮标 · ' + clock(race.elapsed))
        else notify('刷新纪录 · ' + clock(best) + (record.result === 'temporary' ? '（仅本次有效）' : ''))
      }
    }
    if (card.hidden) return
    start.hidden = !!glow || !!goal || busy()
    if (glow) return showGlow(glow)
    const done = next === gates.length
    label(button, goal ? '退出计时' : done ? '再划一次' : '计时挑战')
    label(title, goal ? '浮标 ' + (next + 1) + ' / ' + gates.length : done ? '完成挑战' : '自由划行')
    label(stat, next < 0 ? Math.floor(b.distance) + ' m' : clock(race.elapsed))
    const controls = mobile ? '左摇杆控制划行与转向' : 'W / S 划桨 · A / D 转向'
    label(
      hint,
      goal
        ? race.started
          ? '从两面旗帜之间穿过'
          : mobile
            ? '推动摇杆开始计时'
            : '按 W 起划并计时'
        : done
          ? resultLabel
          : controls,
    )
  }
  function draw(camera, yaw) {
    const b = play.current,
      run = play.glow,
      g = run ? !run.done && run.gates[run.next] : gates[race.next]
    guide.hidden = card.hidden || !g
    if (guide.hidden) return
    const dx = g.x - b.position.x,
      dz = g.z - b.position.z
    const delta = Math.atan2(dx, -dz) - yaw
    const angle = Math.atan2(Math.sin(delta), Math.cos(delta))
    camera.updateMatrixWorld()
    screen.set(g.x, 1.47, g.z).project(camera)
    const visible = screen.z < 1 && screen.z > 0 && Math.abs(screen.x) < 0.76 && Math.abs(screen.y) < 0.67
    const x = visible ? 50 + screen.x * 50 : 50 + Math.sign(angle) * Math.min(32, Math.abs(angle) * 48)
    const y = visible ? 50 - screen.y * 50 : 48
    guide.style.setProperty('--marker-x', x + '%')
    guide.style.setProperty('--marker-y', y + '%')
    arrow.style.transform = 'rotate(' + (angle - Math.PI / 2) + 'rad)'
    label(marker, (run ? '光圈 ' + (run.next + 1) : race.next + 1 + ' 号') + ' · ' + Math.round(Math.hypot(dx, dz)) + ' m')
  }
  return {
    boats,
    race,
    enter: play.enter,
    exit(boat) {
      if (play.current === boat && gates[race.next]) report?.('abort')
      if (play.current === boat && play.glow) endGlow()
      return play.exit(boat)
    },
    drive(boat, dt, v, u, brake) {
      if (play.glow && (hud.inert || document.querySelector('dialog[open]'))) return
      play.drive(boat, dt, v, u, brake)
    },
    bindActivities(launch, occupied) {
      busy = occupied
      start.onclick = launch
    },
    startGlow,
    get glowing() { return !!play.glow },
    challenge() {
      if (play.glow) return play.glow.done ? startGlow() : endGlow()
      play.challenge()
      report?.(race.next === 0 ? 'start' : 'abort')
    },
    update,
    draw,
    get timing() { return !!play.current && (!!gates[race.next] || !!play.glow) },
    checkpoint() {
      if (pending) pending = recordTime(best, 0).result === 'temporary'
      if (glowPending) glowPending = glowRecord(0, glowBest).pending
      return !pending && !glowPending
    },
    get route() {
      return play.glow ?? (play.current ? route : null)
    },
  }
}
