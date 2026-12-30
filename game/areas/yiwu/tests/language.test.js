import assert from 'node:assert/strict'
import { test } from 'node:test'
import { passportDestination, englishInstruction, radius } from '../src/navigator.js'
import { nextStation, passportBoard } from '../src/passportBoard.js'
import { taskBoard } from '../../../ui/tasks/board.ts'
import { createPursuitDisplay } from '../../../ui/hud/pursuit.ts'
import { photoFilename } from '../../../ui/photo/card.ts'
import { openSlot } from '../../../platform/storage.ts'
import { createLanguage, language, compactStation, objectName, stationName } from '../src/language.js'
import { createPassport, timetable, available, partners, welcomeDesk } from '../src/gameRules.js'
import { yiwu } from '../src/yiwu.js'
import { searchRows, searchTopics, vehicleTerms } from '../../../ui/map/directory.ts'
import { floorPlan } from '../../../ui/map/indoor.js'
import { doorNumbers, matchesEntry, roomName, roomLabels } from '../src/rooms.js'
import { buildingRows, placeDetails } from '../src/mapRows.js'

const slot = 'yiwu.adventure.1'
function start(save) {
  return createPassport(yiwu, openSlot(slot,
    () => save.value, (_, json) => {
      if (save.blocked) return false
      save.value = json
      return true
    }))
}

test('选角、指南和护照共用语言偏好，切回中文时保留未完的三站进度', () => {
  const data = { value: '{"best":[80,0,0],"next":1,"practice":[0,92,0],"rounds":[2,1,0]}' }
  const p = start(data)
  const ui = createLanguage()
  ui.connect(p)
  const snapshots = []
  const detach = ui.watch(() => snapshots.push(ui.tr(p.goal.label,p.goal.labelEn)))
  assert.equal(ui.toggle(),true)
  assert.equal(ui.code,'en')
  assert.deepEqual(start(data).state,p.state)
  assert.deepEqual(p.state.best,[80,0,0])
  assert.equal(p.win(95,1,false),true)
  assert.equal(ui.toggle(),true)
  assert.equal(ui.code,'zh')
  assert.deepEqual(start(data).state,{
    language:'zh', next:2, best:[80,95,0], practice:[0,92,0], rounds:[2,2,0], replies:[],
  })
  detach()
  ui.toggle()
  assert.deepEqual(snapshots,['图书馆','Library','科研楼 C'])
})

test('禁用存储或已有其他页面保存时，仍能切换本页语言，保留旧页的成绩', () => {
  for (const blocked of [true,false]) {
    const save = { value:null, blocked }
    const p = start(save)
    const ui = createLanguage()
    ui.connect(p)
    if (!blocked) save.value = '{"best":[90,0,0],"language":"zh","next":1}'
    assert.equal(ui.toggle(),false)
    assert.equal(ui.english,true)
    assert.equal(p.guide(true),false)
    assert.equal(p.goal.labelEn,'International Hall')
    assert.equal(start(save).state.language,'zh')
    assert.equal(start(save).state.best[0], blocked ? 0 : 90)
  }
})

test('17 站英文全称与短名唯一，13 个楼门都能用中英文楼名、房名查找', () => {
  const entries = yiwu.data.buildings.filter(b => b.kind)
  assert.equal(entries.length,13)
  const p = start({value:null})
  language.connect(p)
  const rooms = entries.map(b => roomLabels(b.kind).slice(0,2))
  assert.deepEqual(yiwu.stops.map(stationName),yiwu.stops.map(s=>s[0]))
  language.toggle()
  try {
    assert.equal(new Set(yiwu.data.buildings.map(b => b.en)).size,22)
    assert.equal(new Set(yiwu.stops.map(compactStation)).size,17)
    assert.equal(new Set(yiwu.stops.map(stationName)).size,17)
    for (const stop of yiwu.stops) {
      assert.equal(stationName(stop),stop[7])
      const building = entries.find(b => b.name === stop[0])
      if (building) assert.equal(stationName(stop),building.en)
      assert.match(compactStation(stop),/[A-Za-z]/)
      assert.ok(compactStation(stop).length <= 14)
    }
    entries.forEach((b,i) => {
      assert.equal(objectName(b),b.en)
      assert.equal(roomName(b,0,-1),'Lobby')
      assert.equal(roomName(b,0,-7),'Hallway')
      const pair = [roomName(b,-6,-8), roomName(b,6,-8)]
      assert.deepEqual(pair,roomLabels(b.kind))
      for (const q of [b.name,b.en,...pair,...rooms[i]]) {
        assert.ok(matchesEntry(b,q.toUpperCase().replaceAll(' ','')), q)
      }
      assert.ok(!matchesEntry(b, 'Not a room'))
    })
    for (const [query,official] of [
      ['Research Building C','Research Lab C'], ['Sports Center','Sports Hall'],
      ['Dining Hall','Catered Hall'], ['Student Street','Student Square'],
      ['Teaching Building B','Learning and Teaching Building B'],
      ['Research Avenue','Science Gallery'], ['Training Center','Practice and Education Center'],
    ]) {
      assert.deepEqual(entries.filter(b => matchesEntry(b,query)).map(b => b.en), [official])
    }
    for (const round of [0,1]) {
      for (const c of welcomeDesk(round).cards) {
        assert.ok(entries.some(b => b.name === c.title && b.en === c.en),c.en)
      }
    }
  } finally {
    language.toggle()
  }
  assert.equal(roomName(entries[0],0,-1),'一层门厅')
  assert.equal(compactStation(yiwu.stops[0]),'国际迎新广场')
})

test('楼宇入口沿用校图编号，支持中英文和全角输入，不把未开放的楼号重新分给其他楼', () => {
  const entries = yiwu.data.buildings.filter(b => b.kind)
  const find = query => entries.filter(b => matchesEntry(b, query)).map(b => b.id)
  assert.deepEqual(find(''), [1,2,3,4,5,6,7,12,13,15,16,19,20])
  for (const b of yiwu.data.buildings) {
    const expected = b.kind ? [b.id] : []
    for (const q of [String(b.id), String(b.id).padStart(2,'0'), '#' + b.id, b.id + '号楼', 'No. ' + b.id])
      assert.deepEqual(find(q), expected, q)
  }
  for (const q of ['１６号 国际馆', '＃１６', '16 International Hall', 'Building 16', 'world greetings'])
    assert.deepEqual(find(q), [16], q)
  assert.deepEqual(find('19 科研楼 Ｃ'), [19])
  assert.deepEqual(find('20 Science Gallery'), [20])
  for (const q of ['1 International Hall', '19号 图书馆', '0', '160', '#', '（空）'])
    assert.deepEqual(find(q), [], q)
})

test('校图 22 栋楼都可按中英文定位，9 栋仅展示外观的楼没有借用其他楼的室内', () => {
  const all = yiwu.data.buildings
  const results = q => all.filter(b => matchesEntry(b, q)).map(b => b.id)
  assert.equal(all.length,22)
  assert.deepEqual(all.filter(b => !b.kind).map(b => b.id),[8,9,10,11,14,17,18,21,22])
  for (const b of all) {
    for (const q of [b.name,b.en,'#' + b.id,'校图 ' + b.id + ' ' + b.name])
      assert.deepEqual(results(q),[b.id],q)
  }
  for (const [query,id] of [['Dorm A',11],['IT Center',14],['Research Building B',18],['22号楼 科研楼 D',22]])
    assert.deepEqual(results(query),[id])
  assert.deepEqual(results('11 Study Room'),[])
  assert.deepEqual(results('Research Lab D Optics Studio'),[])
  assert.deepEqual(results('23'),[])
})

test('跨城连线按当地整小时换算，义乌首轮 17 至 18 点覆盖三个社团', () => {
  const zones = ['Africa/Nairobi', 'Asia/Tashkent', 'Asia/Bangkok']
  const event = new Date('2026-12-29T17:00:00+08:00')
  const local = zone => Number(new Intl.DateTimeFormat('en-GB',{
    hourCycle:'h23', hour:'2-digit', timeZone:zone,
  }).format(event))
  const yiwuTime = local('Asia/Shanghai')
  assert.equal(yiwuTime,17)
  assert.deepEqual(partners.map(p => p.greeting),['Jambo!','Salom!','สวัสดี!'])
  const session = timetable(0)
  assert.deepEqual(session.map(p => p.cityEn),['Nairobi','Tashkent','Bangkok'])
  assert.deepEqual(session.map(p => p.offset + yiwuTime),[12,14,16])
  session.forEach((p,i) => {
    assert.equal(p.offset + yiwuTime,local(zones[i]))
    assert.ok(available(yiwuTime,p))
    assert.ok(!available(p.to-p.offset,p))
  })
})

test('切换双语护照导航不会改动旧记录、到达半径或目标坐标', () => {
  const p = start({ value: '{"best":[80,0,0],"next":1,"language":"en"}' })
  const saved = structuredClone(p.state)
  const zh = passportDestination(p.goal, false)
  const en = passportDestination(p.goal, true)
  assert.equal(zh.label, '图书馆')
  assert.deepEqual(en, { ...zh, label: 'Library' })
  assert.equal(en.radius, radius)
  assert.equal(passportDestination(null, true), null)
  assert.deepEqual(p.state, saved)
  const turn = { kind: 'right', text: '12 m 后右转', gap: 11.8, remaining: 67 }
  assert.deepEqual(englishInstruction(turn), { ...turn, text: 'Turn right in 12 m' })
  assert.equal(englishInstruction({ kind: 'left', gap: 3 }).text, 'Turn left')
  assert.equal(englishInstruction({ kind: 'bearing' }).text, 'Follow the bearing')
  const photo = { campus: 'Yiwu', name: en.label, area: 'yiwu', time: '17:06', english: true }
  assert.equal(photoFilename(photo, true), 'Qiushi City-Yiwu-Library-1706-postcard.jpg')
  assert.equal(photoFilename(photo, false), 'Qiushi City-Yiwu-Library-1706.png')
})

test('护照卡板的双语预览不接取、不改站，保留三枚印章、来信与抵达动作', () => {
  const p = start({ value: '{"language":"en"}' })
  const board = (index = nextStation(p), arrived = false) => {
    const saved = structuredClone(p.state)
    const html = taskBoard(passportBoard(p, index, { arrived, welcome: false, key: 'J', walkCount: 2 }))
    assert.deepEqual(p.state, saved)
    assert.equal((html.match(/data-task-pick=/g) ?? []).length, 3)
    assert.equal((html.match(/class="seal"/g) ?? []).length, 3)
    assert.equal((html.match(/ collected"/g) ?? []).length, saved.best.filter(Boolean).length)
    assert.match(html, /data-act="letters"/)
    assert.match(html, /data-act="walks"/)
    assert.match(html, p.state.language === 'en' ? /Campus walks · 2\/3/ : /伙伴同行 · 2\/3/)
    if (p.state.language === 'en') assert.doesNotMatch(html, /[㐀-鿿]/)
    return html
  }
  assert.match(board(), /data-act="start"/)
  assert.match(board(2), /data-job="tower"/)
  assert.match(board(2), /data-act="practice"/)
  assert.doesNotMatch(board(2), /data-act="(?:start|jump|play)"/)
  assert.ok(p.guide(true))
  for (const [i, stop] of p.route.entries()) {
    assert.equal(nextStation(p), i)
    assert.match(board(), /data-act="jump"/)
    assert.match(board(i, true), /data-act="play"/)
    assert.match(board((i + 1) % 3), /data-act="current"/)
    assert.equal(p.goal, stop)
    assert.ok(p.win(80 + i, i, false))
    assert.equal(p.reply(i, stop.thanks), 'saved')
  }
  assert.match(board(), /City letters · 3\/3/)
  assert.match(board(), /data-act="card"/)
  assert.match(board(), /data-act="globe"/)
  assert.ok(p.toggleLanguage())
  assert.match(board(), /重游三站/)
  assert.match(board(), /四城来信 · 3\/3/)
})

test('追逐中切换护照语言，同一条警情保留方位、距离和旅行限制说明', () => {
  const locale = createLanguage()
  locale.connect(start({}))
  const notes = []
  const card = { hidden: true, replaceChildren() { this.innerHTML = '' } }
  const arrow = { style: {}, classList: { toggle() {} } }
  const show = createPursuitDisplay(card, arrow, text => notes.push(text), () => locale.english)
  const report = { heat: 21, distance: 11, bearing: .25, capture: 0, cooling: 0 }
  show(report)
  assert.match(card.innerHTML, /被发现 <b>11 m/)
  const bearing = arrow.style.transform
  locale.toggle()
  show(report)
  assert.equal(card.title, 'Patrol tips')
  assert.match(card.innerHTML, /Spotted <b>11 m/)
  assert.equal(arrow.style.transform, bearing)
  card.onclick()
  assert.match(notes[0], /Travel is available/)
  show({ ...report, closing: true, capture: .83 })
  assert.match(card.innerHTML, /Closing in <b>83%/)
  locale.toggle()
  show({ ...report, stopped: 1.5 })
  assert.match(card.innerHTML, /停车劝导 <b>2 s/)
  assert.ok(arrow.hidden)
  show()
  assert.ok(card.hidden)
})

test('共享地图区分 17 站和校图 22 楼，切换语言后保留入口索引与外观定位',()=>{
  const all = yiwu.data.buildings
  const doors = all.filter(site=>site.kind)
  const rows = buildingRows(doors,all)
  const find = query=>rows.filter(row=>matchesEntry(row.at,query))
  language.connect(start({}))
  try {
    assert.equal(rows.length,22)
    assert.equal(rows.filter(r=>r.reference).length,9)
    for (const b of all) {
      const [result] = find('＃'+b.id)
      assert.equal(result.name,b.name)
      assert.equal(Number(result.number),b.id)
      assert.equal(result.reference,!b.kind)
      if (b.kind) assert.equal(doors[result.index],b)
      else assert.match(result.hint,/仅外观/)
    }
    const first = find('＃１６')[0]
    language.toggle()
    assert.equal(first.name,'International Hall')
    assert.match(first.hint,/World Greetings.*Partner Cities/)
    assert.equal(find('partner cities')[0],first)
    assert.match(find('11')[0].hint,/学生公寓 A.*Exterior only/)
    const stops = yiwu.stops.map((s,i)=>placeDetails(s,i,()=>0))
    assert.deepEqual(stops.map(r=>Number(r.number)),Array.from({length:17},(_,i)=>i+1))
    assert.equal(stops[15].name,'Administrative Center')
    assert.notEqual(stops[15].name,first.name)
  } finally {
    if (language.english) language.toggle()
  }
})

test('共用地图的中文分类、楼号、航线和车库在英文存档重开后仍可检索', () => {
  const all = yiwu.data.buildings
  const buildings = () => buildingRows(all.filter(b=>b.kind),all)
  const groups = rows => [...searchTopics(rows)].map(([group,members]) => [group,members.map(row=>row.number)])
  language.connect(start({value:null}))
  const chinese = groups(buildings())
  assert.ok(chinese.length>0)
  language.connect(start({value:'{"language":"en"}'}))
  try {
    const rows = buildings()
    assert.deepEqual(groups(rows),chinese)
    const places = yiwu.stops.map((stop,index)=>({
      section:'landmark',index,at:{x:stop[1],z:stop[2]},...placeDetails(stop,index,()=>0),
    }))
    const car = {section:'fleet',at:{x:0,z:0},name:'Blue · M4',terms:vehicleTerms(false,'m4')}
    const find = query => searchRows([...places,...rows,car],query,car.at,(row,q)=>matchesEntry(row.at,q))
    assert.equal(find('＃１６')[0].caption,'#16 International Hall')
    assert.equal(find('11 Student Residence A')[0].reference,true)
    assert.equal(find('Nairobi')[0].caption,'05 Lake Bridge')
    assert.equal(find('M4 vehicle')[0],car)
  } finally {
    language.toggle()
  }
})

test('地图按伙伴城市检索三处航线，分数与金环标记逐处独立',()=>{
  language.connect(start({}))
  const scores = [88,0,40]
  const rows = yiwu.stops.map((s,i)=>placeDetails(s,i,c=>scores[c.id]))
  assert.deepEqual(rows.filter(r=>r.hint.includes('风筝会')).map(r=>r.number),['04','05','17'])
  assert.match(rows[4].terms,/Nairobi/)
  assert.match(rows[4].title,/晨光翼台.*最佳 88/)
  assert.ok(rows[4].seen)
  assert.match(rows[3].terms,/Bangkok/)
  assert.ok(!rows[3].seen)
  assert.match(rows[16].terms,/Tashkent/)
  assert.doesNotMatch(rows[16].title,/最佳/)
  language.toggle()
  try {
    assert.match(placeDetails(yiwu.stops[4],4,c=>scores[c.id]).title,/Lake Bridge.*Sunrise Pier.*Best 88/)
  } finally {
    language.toggle()
  }
})

test('室内雷达的三位房号与门牌一致，自动让开人物，其他校区的普通房名保持原位',()=>{
  const labels = []
  const g = new Proxy({
    fillText:(text,x,z)=>labels.push([text,x,z]),
  },{get:(ctx,key)=>ctx[key] ?? (()=>{})})
  const canvas = {width:430,height:430,getContext:()=>g}
  const e = {half:10.6,rot:0,kind:'exchange'}
  assert.deepEqual(doorNumbers,['101','102'])
  for (const side of [-1,1]) {
    for (const z of [-14,-10.01,-10,-7,-5.3]) {
      labels.length = 0
      floorPlan(canvas,{e,x:side*6.4,z},0,false,{exchange:{codes:doorNumbers}},'Exit')
      assert.deepEqual(labels.map(row=>row[0]),['101','102','Exit'])
      const [,x,y] = labels[Number(side>0)]
      assert.equal(x,side*6.4)
      assert.ok(Math.abs(z-y)>3.3 && y>-14 && y<-6)
      assert.equal(labels[Number(side<0)][2],-10)
    }
  }
  labels.length = 0
  floorPlan(canvas,{e,x:0,z:-2},0,false,{exchange:{codes:doorNumbers}},'Exit')
  assert.deepEqual(labels.slice(0,2),[['101',-6.4,-10],['102',6.4,-10]])
  labels.length = 0
  floorPlan(canvas,{e,x:0,z:-1},0,false,{exchange:['左厅','右厅']})
  assert.deepEqual(labels.slice(0,2),[['左厅',-6.4,-9.5],['右厅',6.4,-9.5]])
  assert.equal(labels[2][0],'出口')
})
