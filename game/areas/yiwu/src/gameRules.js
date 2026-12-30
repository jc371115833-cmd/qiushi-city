import { destinations, yiwu } from './cities.js'

// Fictional exchange students and their home-city projects. Fixed UTC
// offsets belong to the event, not to a real timetable or a scheduling API.
export const partners = [
  {
    ...destinations[0], name: 'Amani', task: '迎新同行', en: 'Welcome desk',
    note: '三位伙伴都找到了活动地点。Amani 邀你到图书馆找 Dilnoza，帮大家约个时间和家乡的社团连线。',
    introduction: '我想给新同学做一张双语导览。读完三封留言，把每个人带到合适的地方吧。',
    noteEn: 'Everyone has a destination. Meet Dilnoza at the library to call the student clubs back home.',
    introEn: 'Read the three messages and match each student to a place on campus.',
    quote: 'Can you help everyone find their first stop?',
  },
  {
    ...destinations[1], name: 'Dilnoza', task: '跨城连线', en: 'Across time zones',
    note: '伙伴们将在同一时刻上线。Dilnoza 留下了一份光展草图，快交给科研楼 C 前的 Mali。',
    introduction: '家乡的朋友也想看交流展。拖动义乌的时间轴，找出三座城市都方便的一小时。',
    noteEn: 'The clubs are ready to join us. Take the exhibition sketches to Mali at Research Lab C.',
    introEn: 'Move the Yiwu time slider to schedule a one-hour call when all three clubs are free.',
    quote: 'Let’s find a time that works for all three cities.',
  },
  {
    ...destinations[2], name: 'Mali', task: '联合光展', en: 'Joint light exhibition',
    note: '内罗毕、塔什干和曼谷都收到信号了！迎新广场的地球亮起三色光环，展览开幕。',
    introduction: '大家各传来一段光带。点击方格顺时针旋转，让左侧亮线接通右侧的星标。',
    noteEn: 'Nairobi, Tashkent and Bangkok are connected. All three rings at Welcome Plaza are glowing!',
    introEn: 'Tap a tile to turn it clockwise. Connect the triangle on the left to the star on the right.',
    quote: 'Join our light trails to open the exhibition.',
  },
]

export const story = {
  name: '国际交流护照',
  title: '义乌国际迎新周',
  intro: '和三位伙伴一起筹备环湖交流展。帮新同学找路，约一场跨时区连线，再一起点亮展台。',
  finish: '护照已集齐。带上纪念卡，回到迎新广场看看发光的地球吧！',
  route: ['hall', 'library', 'tower'],
}

// Previewing the title can change the preferred language without starting a trip.
// The two optional activity slots retry only local edits in either view.
export function activityCheckpoints(passport, walks, kites) {
  function save(checkPassport) {
    const result = checkPassport()
    if (result !== 'ok') return result
    const walk = walks.checkpoint()
    return walk === 'ok' ? kites.checkpoint() : walk
  }
  return {
    titleCheckpoint: () => save(passport.titleCheckpoint),
    checkpoint: () => save(passport.checkpoint),
  }
}

export function createPassport(campus, slot) {
  const route = story.route.map((slug, i) => {
    const index = campus.stops.findIndex((s) => s[6] === slug)
    const [label, x, z] = campus.stops[index]
    return { label, labelEn: campus.stops[index][7], x, z, index, ...partners[i] }
  })
  const state = { language: 'zh', next: -1, best: [0,0,0], practice: [0,0,0], rounds: [0,0,0], replies: [] }
  const score = (n) => Number.isInteger(n) && n > 0 && n <= 100 ? n : 0
  try {
    const raw = JSON.parse(slot.initial)
    if (raw?.language === 'en') state.language = 'en'
    state.practice = state.practice.map((_, i) => score(raw?.practice?.[i]))
    for (let i = 0; i < route.length; i++) {
      const n = raw?.rounds?.[i]
      if (Number.isSafeInteger(n) && n >= 0 && n < 999999) state.rounds[i] = n
      if (!i || state.best[i - 1]) state.best[i] = score(raw?.best?.[i])
      if (state.best[i] && Array.isArray(raw?.replies) && raw.replies.includes(route[i].code))
        state.replies.push(route[i].code)
    }
    const next = raw?.next
    if (Number.isInteger(next) && route[next] && state.best.slice(0, next).every(Boolean)) state.next = next
  } catch {
    // Broken / unavailable local storage must not block a fresh tour.
  }
  function save() {
    return slot.save(state) === 'ok'
  }
  return {
    route, state, story,
    titleCheckpoint: () => slot.retry(state),
    checkpoint: () => slot.checkpoint(state),
    get goal() {
      return route[state.next] ?? null
    },
    toggleLanguage() {
      state.language = state.language === 'zh' ? 'en' : 'zh'
      return save()
    },
    reply(level, word) {
      const city = route[level]
      if (!Number.isInteger(level) || !city || !state.best[level] || city.thanks !== word) return 'miss'
      if (state.replies.includes(city.code)) return 'done'
      state.replies.push(city.code)
      return save() ? 'saved' : 'temporary'
    },
    guide(enabled) {
      const pending = state.best.findIndex((x) => !x)
      state.next = enabled ? Math.max(0, pending) : -1
      return save()
    },
    win(points, level, practice) {
      if (!score(points) || !Number.isInteger(level) || !route[level]) return false
      if (practice) state.practice[level] = Math.max(state.practice[level], points)
      else {
        if (level !== state.next) return false
        state.best[level] = Math.max(state.best[level], points)
        if (++state.next === route.length) state.next = -1
      }
      state.rounds[level] = (state.rounds[level] + 1) % 999999
      return save()
    },
  }
}

const mail = [
  ['图书馆', 'Library', 'I need a quiet place to read a journal.', '我想安静地读一会儿期刊。'],
  ['学生街', 'Student Square', 'I want to make postcards at the craft studio.', '我想去文创工坊印明信片。'],
  ['体育中心', 'Sports Hall', 'I’m meeting a friend to play table tennis.', '我约了同学打乒乓球。'],
  ['国际馆', 'International Hall', 'I want to visit the world greetings exhibition.', '我想参观世界问候展。'],
  ['科研楼 C', 'Research Lab C', 'I need to pick up our exhibition sketches from the optics studio.', '我要去光学互动室取展览草图。'],
  ['食堂', 'Catered Hall', 'I’d like noodles before class.', '我想在上课前吃一碗面。'],
]

// The destination cards and letters are independent views of the same set.
export function welcomeDesk(round) {
  const ids = partners.map((_, i) => (round + 2 * i) % mail.length)
  const letters = ids.map((id, i) => ({ ...partners[i], id, text: mail[id][2], cn: mail[id][3] }))
  const cards = ids.map((_, i) => {
    const id = ids[(i + 1 + round % 2) % 3]
    return { id, title: mail[id][0], en: mail[id][1] }
  })
  return { cards, letters }
}

// A one-hour call fits only if its whole duration stays inside each
// availability window. All windows refer to a single fictional event day.
export function timetable(round) {
  const answer = 14 + (round * 5 + 3) % 7
  const windows = [[0,3],[-2,1],[-1,2]]
  return partners.map((p, i) => {
    const [a,b] = windows[(i + round) % 3]
    const offset = p.offset - yiwu.offset
    return { ...p, offset, from: answer + a + offset, to: answer + b + offset }
  })
}

export function available(hour, { from, to, offset }) {
  return hour + offset >= from && hour + offset + 1 <= to
}

// Each of the sixteen glass tiles has exactly two ports, in clockwise
// order N E S W. The path starts at (0,1) and ends at (3,2).
export const ports = [1,2,4,8]
export function turn(mask) {
  return ((mask << 1) & 15) | (mask >> 3)
}
export function lightTable(round) {
  const paths = [
    [4,0,1,5,9,10,6,7,11],
    [4,8,12,13,9,5,6,10,11],
    [4,5,1,2,6,10,14,15,11],
    [4,8,9,5,1,2,6,7,11],
  ]
  const path = paths[round % paths.length]
  const goal = Array.from({ length: 16 }, (_, i) => [3,5,6,9,10,12][(i + round) % 6])
  const side = (delta) => ({ '-4': 1, 1: 2, 4: 4, '-1': 8 })[delta]
  path.forEach((index, i) => {
    const before = i ? side(path[i-1] - index) : 8
    const after = i + 1 === path.length ? 2 : side(path[i+1] - index)
    goal[index] = before | after
  })
  const tiles = goal.map((mask, i) => {
    const twists = (round * 13 + i * 7 + Math.floor(i / 4) + 1) % 4
    for (let t = 0; t < twists; t++) mask = turn(mask)
    return mask
  })
  if (tiles[4] === goal[4]) tiles[4] = turn(tiles[4])
  return { path, goal, tiles }
}

export function trace(tiles) {
  const lit = new Set()
  let index = 4
  let entry = 8
  while (index >= 0 && index < 16 && !lit.has(index)) {
    const mask = tiles[index]
    if (!(mask & entry)) break
    lit.add(index)
    const out = mask ^ entry
    if (index === 11 && out === 2) return { lit, won: true }
    if ((out === 2 && index % 4 === 3) || (out === 8 && index % 4 === 0)) break
    const d = ports.indexOf(out)
    if (d < 0) break
    index += [-4, 1, 4, -1][d]
    entry = ports[(d + 2) % 4]
  }
  return { lit, won: false }
}

export function assist(table) {
  const i = table.path.find((p) => table.tiles[p] !== table.goal[p])
  if (i !== undefined) table.tiles[i] = table.goal[i]
  return i
}

/** One in-memory attempt. Only its actions can advance or score the round.
 * Changing the language reads the same state, including failed attempts. */
export function startChallenge(level, round, finish) {
  let settled = false
  function award(points) {
    if (settled) return
    settled = true
    finish(points)
  }

  if (level === 0) {
    const { letters, cards } = welcomeDesk(round)
    const sent = new Set(), rejected = new Set()
    let mistakes = 0
    return {
      letters, cards, sent, rejected,
      choose(id) {
        if (settled || sent.has(id) || rejected.has(id) || !cards.some(c => c.id === id)) return
        if (id !== letters[sent.size].id) {
          rejected.add(id)
          mistakes++
          return
        }
        sent.add(id)
        rejected.clear()
        if (sent.size === letters.length) award(Math.max(40, 100 - mistakes * 10))
      },
    }
  }

  if (level === 1) {
    const cities = timetable(round)
    let hour = 12, busy = false, mistakes = 0
    return {
      cities,
      get hour() { return hour },
      get busy() { return busy },
      schedule(value) {
        if (settled || !Number.isInteger(value) || value < 12 || value > 21 || value === hour) return
        hour = value
        busy = false
      },
      invite() {
        if (settled) return
        busy = !cities.every(city => available(hour, city))
        if (busy) mistakes++
        else award(Math.max(40, 100 - mistakes * 8))
      },
    }
  }

  const table = lightTable(round)
  let moves = 0, hints = 0, path = trace(table.tiles)
  return {
    tiles: table.tiles,
    get path() { return path },
    get moves() { return moves },
    get hints() { return hints },
    rotate(i) {
      if (path.won || !Number.isInteger(i) || !table.tiles[i]) return
      table.tiles[i] = turn(table.tiles[i])
      moves++
      path = trace(table.tiles)
    },
    help() {
      if (path.won || assist(table) === undefined) return
      hints++
      path = trace(table.tiles)
    },
    launch() {
      if (path.won) award(Math.max(30, 100 - hints * 6 - Math.max(0, moves - 17)))
    },
  }
}

// Arrow keys stop at the same boundaries as the light paths.
export function adjacentTile(i, key) {
  switch (key) {
    case 'ArrowLeft': return i % 4 === 0 ? i : i - 1
    case 'ArrowRight': return i % 4 === 3 ? i : i + 1
    case 'ArrowUp': return i < 4 ? i : i - 4
    case 'ArrowDown': return i >= 12 ? i : i + 4
  }
}
