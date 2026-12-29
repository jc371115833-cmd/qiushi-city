import { partners } from './gameRules.js'

// These short walks use the orientation of the existing M stops. A walker
// stays beside the guest, with the middle lane free even at a conversation.
const plans = [
  {
    id: 'hall', start: 'welcome', stops: [15, 29], side: -1,
    building: 16,
    wait: ['我在这儿等你，再想一句问候吧！','I’ll wait right here. Think of another greeting!'],
    work: ['双语迎新灯', 'Welcome lantern'],
    invite: ['从地球旁走向国际馆。哪句问候该先亮起来？',
      'From the globe to the hall. Which greeting should shine first?'],
    approach: ['Jambo! 看左边的地球，向那头的同学问个好吧！',
      'Jambo! See the globe on the left? Let’s greet the other side.'],
    question: ['先写哪句？左右走走看。', 'Which greeting first? Step left or right.'],
    options: [['Jambo!', 'Jambo!'], ['你好', '你好']],
    onward: ['看，水边的国际馆！把两种问候一起送给新同学吧。',
      'That’s International Hall by the water. Let’s put both greetings up!'],
    gesture: ['一起挥手', 'Wave together'],
    response: ['Asante! 两种语言，一盏迎新灯。', 'Asante! Two languages, one welcome light.'],
  },
  {
    id: 'library', start: 'library', stops: [16, 34], side: 1,
    building: 1,
    wait: ['慢慢来，我边读边等你。','I’ll wait right here with my book.'],
    work: ['双城书钟', 'Reading clocks'],
    invite: ['和我去图书馆，为两座城市约一段共读时间。',
      'Walk to the library with me. Let’s read together in two cities.'],
    approach: ['Salom! 图书馆有公共阅览室。我常约家乡的朋友共读。',
      'Salom! The library has a reading room. My friends and I read together.'],
    question: ['同一刻，先点哪座钟？左右选。', 'Same moment. Step left or right to choose the first clock.'],
    options: [['塔什干 14:00', 'Tashkent 14:00'], ['义乌 17:00', 'Yiwu 17:00']],
    onward: ['图书馆的高窗就在前面。等我们挥手，两座钟就一起走！',
      'See the tall library windows? A wave will set our clocks together.'],
    gesture: ['一起对时', 'Set both clocks'],
    response: ['Rahmat! 你读第一行，我接下一行。', 'Rahmat! You read the first line. I’ll read the next.'],
  },
  {
    id: 'tower', start: 'tower', stops: [9, 18], side: 1,
    building: 19,
    wait: ['我拉着线等你，鱼鸢飞不走！','I’ll wait right here and hold the line!'],
    work: ['拱下鱼鸢', 'Flying fish'],
    invite: ['顺着科研楼 C 的拱廊，给我的鱼鸢挑一种颜色。',
      'Pick a colour for my flying fish by the arches of Research Lab C.'],
    approach: ['สวัสดี! 这座楼有十九层。我的小鱼也想往上游。',
      'สวัสดี! Nineteen floors! My little fish wants to swim up there.'],
    question: ['金鳞还是蓝鳍？左右选色。', 'Gold scales or blue fins? Step left or right.'],
    options: [['金鳞', 'Gold scales'], ['蓝鳍', 'Blue fins']],
    onward: ['塔脚一排拱门，像不像水波？让它从这儿游出去。',
      'The arches look like ripples. Let’s set our fish free here.'],
    gesture: ['一起放线', 'Let out the line'],
    response: ['ขอบคุณ! 鱼鸢在拱门前游起来了。', 'ขอบคุณ! Our fish is swimming by the arches.'],
  },
]

// Keep both alternatives in frame in portrait without a sudden lens
// change when the window crosses a fixed breakpoint.
export function walkLens(aspect) {
  return Math.min(103, Math.max(58, 360 / Math.PI * Math.atan(.49 / aspect)))
}

export function walkRoutes(stations) {
  return plans.map((plan, station) => {
    const index = stations.findIndex(s => s[6] === plan.start)
    const [, x, z, yaw] = stations[index]
    const s = Math.sin(yaw), c = Math.cos(yaw)
    const point = (along, side = 0) => ({ x: x + s * along + c * side, z: z - c * along + s * side })
    return {
      ...plan, station, index, yaw, point, partner: partners[station],
      lane: p => ({ along: s * (p.x - x) - c * (p.z - z), side: c * (p.x - x) + s * (p.z - z) }),
      guide: along => point(along, plan.side * 2.04),
      // The illuminated installation is off the walker's line of travel.
      stand: point(plan.stops[1] + 2.5, -plan.side * 1.66),
    }
  })
}

// Keep a finished installation while trying a different design. Storage
// races affect this tab only. No passport scores or stamps are involved.
export function walkJournal(slot) {
  let data
  try { data = JSON.parse(slot.initial) } catch { /* damaged or unavailable */ }
  const read = key => Object.fromEntries(plans.flatMap(({ id }) => {
    const value = data?.[key]?.[id]
    return value === 0 || value === 1 ? [[id, value]] : []
  }))
  const finished = read('finished'), pending = read('pending')
  function record(id, choice, done) {
    if (done) {
      finished[id] = choice
      delete pending[id]
    } else pending[id] = choice
    return slot.save({ finished, pending })
  }
  return {
    finished, pending, record,
    checkpoint: () => slot.retry({ finished, pending }),
    get count() { return Object.keys(finished).length },
  }
}

export function beginWalk(route, journal, restart = false) {
  const saved = restart ? undefined : journal.pending[route.id]
  const start = saved === undefined ? 0 : route.stops[0]
  const s = {
    route, stage: Number(saved !== undefined), choice: saved ?? 0,
    front: start + 2.4, reached: start, last: start,
    travel: 0, ready: false, waiting: false, blocked: false, distance: 0,
    response: 0, away: false, retrace: false, saved: true,
  }
  const aim = () => route.stops[Math.min(1, s.stage)]
  const goal = () => s.stage === 2 ? route.stand : route.point(s.retrace ? s.reached : aim())
  function step(dt, player, canMove) {
    if (!(dt > 0 && dt <= .12)) return
    const { along, side } = route.lane(player)
    const stride = along - s.last
    s.last = along
    const separation = Math.hypot(along - s.front, side - route.side * 2.04)
    s.away = separation > 25
    s.ready = false
    s.travel = 0
    s.response = Math.max(0, s.response - dt)
    if (s.stage === 2) return
    const target = aim()
    s.distance = Math.hypot(target - along, side)
    // Credit only a continuous strip of on-foot progress, never a jump,
    // vehicle, arbitrary warp or repeated circles near the start.
    if (stride > 0 && stride <= dt * 17 + .06 && along <= s.reached + 1 &&
        Math.abs(side) < 4.4 && separation < 8.5) s.reached = Math.max(s.reached, along)
    s.retrace = along > s.reached + 1 && s.reached < target - 2.7
    if (s.response > 0) return
    const end = target + 1.65
    const cap = Math.min(end, s.reached + 5.15, along + 5.15)
    s.waiting = s.front < end && (s.front >= cap || (along < s.front && separation > 6.2))
    s.blocked = false
    if (!s.waiting && s.front < end) {
      const pace = Math.min(5.4, Math.max(1.4, 2.95 + (along + 2.65 - s.front) * .79))
      const next = Math.min(s.front + dt * pace, cap)
      if (canMove(route.guide(next))) {
        s.travel = next - s.front
        s.front = next
      } else s.blocked = true
    }
    // A small dead band keeps the projected choice steady as the stick
    // springs back to centre. Walking straight favours the partner's choice.
    if (s.stage === 0 && Math.abs(side) > .48) s.choice = Number(side > 0)
    // Keep the controls in reach when moving sideways at the leading edge.
    s.ready = s.front === end && Math.abs(along-target) <= 2.35 &&
      Math.abs(side) <= 2.45 && s.reached >= target - 2.7
  }
  function reply() {
    if (!s.ready || s.stage === 2) return false
    s.ready = false
    s.stage++
    s.response = s.stage === 2 ? 4.2 : 1.5
    s.saved = journal.record(route.id, s.choice, s.stage === 2) === 'ok'
    return true
  }
  return { state: s, goal, step, reply }
}
