import assert from 'node:assert/strict'
import { test } from 'node:test'
import { openSlot } from '../../../platform/storage.ts'
import { createLanguage, language, compactStation, objectName, stationName } from '../src/language.js'
import { createPassport, timetable, available, partners, welcomeDesk } from '../src/gameRules.js'
import { yiwu } from '../src/yiwu.js'
import { matchesEntry, roomName, roomLabels } from '../src/rooms.js'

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
