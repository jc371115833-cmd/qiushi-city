import { cover, seal } from './games.js'

const themes = [
  { icon: 'plane', color: '#70e1bf' },
  { icon: 'time', color: '#ffb77b' },
  { icon: 'bolt', color: '#a2cfff' },
]

// Selection is a preview. Only the passport owns station order, attempts and
// rewards. Both the board and the existing result cards use the original seals.
export function nextStation({ state }) {
  return state.next >= 0 ? state.next : Math.max(0, state.best.findIndex(score => !score))
}

export function passportBoard(passport, index, { arrived, welcome, key, walkCount = 0 }) {
  const { goal, story, route, state } = passport
  const english = state.language === 'en'
  const tr = (zh, en) => english ? en : zh
  const where = site => tr(site.label, site.labelEn)
  const site = route[index]
  const completed = state.best.filter(Boolean).length
  const done = completed === route.length
  const current = nextStation(passport)
  const selected = index === current
  const items = route.map((station, i) => ({
    ...themes[i], id: story.route[i], select: 'preview',
    title: tr(station.task, station.en), subtitle: station.name + ' · ' + where(station),
    active: state.next === i, complete: !!state.best[i],
  }))
  const steps = route.map((station, i) => ({
    label: where(station), note: station.name, complete: !!state.best[i],
  }))
  const stamps = route.map((station, i) => {
    const score = state.best[i]
    return `<li class="sender${i}${score ? ' collected' : ''}">
      <span class="seal">${seal(i)}</span><span><b>${tr(station.city, station.cityEn)}</b>
      <small>${score ? tr('最佳 ' + score + ' 分', 'Best ' + score) : tr('待收集', 'Not stamped')}</small></span></li>`
  }).join('')
  const letters = { action: 'letters', label: tr('四城来信', 'City letters') + ' · ' + state.replies.length + '/3' }
  const practice = { action: 'practice', label: tr('练习本站', 'Practice') }
  const start = done ? tr('重游三站', 'Replay tour') : completed ? tr('继续交流', 'Resume tour') : tr('领取护照', 'Get passport')
  let actions, instructions
  if (!selected) {
    actions = [practice, { action: 'current', label: tr('回到当前站', 'Current stop') }, letters]
    instructions = tr('正在预览。练习成绩单独保存，不会改变护照进度。', 'Preview only. Practice has its own scores and keeps your tour in place.')
  } else if (goal) {
    actions = [
      arrived ? { action: 'play', label: tr('开始交流', 'Join in'), icon: 'play' } :
        { action: 'jump', label: tr('直达此站', 'Travel here'), icon: 'bolt' },
      letters, { action: 'stop', label: tr('停止引导', 'Pause tour') },
    ]
    instructions = arrived ? tr('已抵达' + goal.label + '，可以开始交流。', 'You’re here! Join ' + goal.name + ' to start.') :
      tr('前往' + goal.label + '与 ' + goal.name + ' 会合。在金圈内停稳即可开始。',
        `Meet ${goal.name} at ${goal.labelEn}. Stop in the gold ring to start.`)
  } else {
    actions = [{ action: 'start', label: start, icon: 'play' }, practice, letters]
    instructions = done ? tr(story.finish, 'All three stamps collected! Save a postcard and visit the globe at Welcome Plaza.') :
      tr('领取护照后跟随地面箭头，或按 ' + key + ' 打开护照直达本站。',
        'Follow the arrows or reopen your passport (' + key + ') to travel to your next stop.')
  }
  actions.push({ action: 'walks', label: tr('伙伴同行', 'Campus walks') + ' · ' + walkCount + '/3' })
  const best = state.practice[index]
  const city = tr(site.city, site.cityEn)
  const intro = welcome && selected && !goal && !done
    ? tr('欢迎来义乌！' + story.intro, 'Welcome! Help new students find their way, arrange a call and put on a light show.')
    : tr(site.introduction, site.introEn)
  return {
    english, label: tr('迎新印章', 'Stamps'), completed, total: route.length, items,
    detail: {
      item: items[index], art: cover, category: tr(story.title, 'Welcome to Yiwu') + ' · ' + city,
      byline: site.name + ' · ' + where(site), quote: intro, instructions, steps, current: state.next,
      extra: `<ol class="stamps">${stamps}</ol>
        <div class="trial">
          <strong>${best ? tr('练习最佳 ' + best + ' 分', 'Practice best ' + best) : tr('练习单独计分', 'Practice scores are separate')}</strong>
          ${goal && selected ? `<button data-act="practice" data-level="${index}">${practice.label}</button>` : ''}
          ${done ? `<button data-act="card">${tr('保存纪念卡', 'Save postcard')}</button>
            <button data-act="globe">${tr('回到地球装置', 'Visit the globe')}</button>` : ''}
        </div>`,
      actions,
    },
  }
}
