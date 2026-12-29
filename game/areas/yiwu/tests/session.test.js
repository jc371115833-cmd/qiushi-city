import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { faces, looks } from '../../../engine/avatar/wardrobe.js'
import { keyAction, setControlScheme } from '../../../engine/controls.ts'
import { localOutfit, openExplorer } from '../../../gameplay/explorer.js'
import { honours } from '../../../gameplay/journey.ts'
import { openProfile, PROFILE_KEY } from '../../../gameplay/profile.ts'
import { anchorNames, consumeArrival, depart, travelURL } from '../../../gameplay/travel.ts'
import { openSlot } from '../../../platform/storage.ts'
import { createPassport } from '../src/gameRules.js'
import { keyHints, language, wardrobeName } from '../src/language.js'
import { anchors, campus, stops } from '../src/locations.js'

const journalKey = 'yiwu.adventure.1'
const anchorKey = 'yiwu.explorer.3'
function memory(initial = {}) {
  const files = new Map(Object.entries(initial).map(([key,value]) => [key, JSON.stringify(value)]))
  const get = key => files.get(key) ?? null
  const save = (key, value) => {
    files.set(key, value)
    return true
  }
  return { get, save, read: key => JSON.parse(get(key)) }
}

test('四个旅行落点与实景导览同名，保留原迎新入口，消费旅行参数不影响其他查询或书签', () => {
  const names = anchorNames('yiwu')
  assert.deepEqual(Object.keys(anchors),Object.keys(names))
  const base = 'https://game.example/areas/yuquan/'
  const to = { area:'yiwu', name:campus.name, href:'../yiwu/?time=dusk#tour' }
  for (const [id, label] of Object.entries(names)) {
    const stop = stops[anchors[id]]
    assert.equal(stop[0], label)
    assert.equal(stop[6], id === 'gate' ? 'welcome' : id)
    assert.ok(campus.permitted(stop[1],stop[2]))
    const where = { href:travelURL(to,id,base) }
    const nav = {
      state:{ tab:1 },
      replaceState(value, _, href) {
        assert.equal(value, this.state)
        where.href = href
      },
    }
    assert.equal(consumeArrival('xixi',where,nav), null)
    assert.equal(consumeArrival('yiwu',where,nav), id)
    assert.equal(where.href, 'https://game.example/areas/yiwu/?time=dusk#tour')
    assert.equal(consumeArrival('yiwu',where,nav), null)
  }
  const where = { href:new URL('?travel=yiwu&anchor=missing',base).href }
  assert.equal(consumeArrival('yiwu',where,{replaceState(){ throw new Error() }}), 'gate')
})

test('旧义乌形象可迁入共享衣柜，新衣服跨校区可用，切换地点仍保留旧版能读的本校形象', () => {
  const local = { look:2, face:3, anchor:'1' }
  const { get, save, read } = memory({ [anchorKey]:local })
  const p = openProfile('yiwu',get,save)
  assert.equal(p.look,2)
  assert.equal(p.face,3)
  assert.equal(p.needsChoice,false)
  assert.equal(p.visit(),'ok')
  assert.equal(p.unlocked(10),false)
  assert.equal(p.choose(6,1),'ok')
  assert.equal(p.ride('m4'),'ok')
  assert.equal(p.update({keys:'legacy',clock:21,autoTime:false,weather:'rain'}),'ok')
  const explorer = openExplorer('yiwu',get,save)
  const legacy = localOutfit(explorer.profile,p.look,p.face,true)
  assert.equal(explorer.save({...legacy,anchor:'3'}),'ok')
  assert.deepEqual(read(anchorKey),{...local,anchor:'3'})
  const remote = openProfile('xixi',get,save)
  assert.equal(remote.look,6)
  assert.equal(remote.face,1)
  assert.deepEqual(remote.state.journey.rides,['m4'])
  assert.deepEqual(remote.state.journey.visited,['yiwu'])
  assert.equal(remote.state.weather,'rain')
  assert.equal(remote.state.keys,'legacy')
  assert.equal(remote.state.clock,21)
  assert.equal(read(PROFILE_KEY).look,looks[6].id)
  assert.equal(read(PROFILE_KEY).face,faces[1].id)
})

test('只有连续盖章和对应回信写入旅程，练习、错序成绩及重复回信不虚发四城笔友', () => {
  const old = { language:'en', best:[76,0,91], practice:[99,99,99], replies:['sw','sw','uz','th'] }
  const { get, save, read } = memory({ [journalKey]:old })
  const profile = openProfile('yiwu',get,save)
  assert.deepEqual(profile.state.journey.scores,{'yiwu.hall':76})
  assert.deepEqual(profile.state.journey.collections,['yiwu.reply.sw'])
  assert.ok(!honours(profile.state.journey).includes('四城笔友'))
  const passport = createPassport(campus,openSlot(journalKey,get,save))
  assert.deepEqual(passport.state.best,[76,0,0])
  assert.deepEqual(passport.state.replies,['sw'])
  assert.ok(passport.guide(true))
  for (const i of [1,2]) {
    assert.ok(passport.win(80+i,i,false))
    assert.equal(passport.reply(i,passport.route[i].thanks),'saved')
  }
  assert.equal(profile.save(),'ok')
  assert.deepEqual(profile.state.journey.scores,{'yiwu.hall':76,'yiwu.library':81,'yiwu.tower':82})
  assert.deepEqual(honours(profile.state.journey),['四城笔友'])
  assert.equal(read(journalKey).language,'en')
  assert.equal(read(PROFILE_KEY).language,undefined)
})

test('旅行时重试本页未落盘的护照，另一标签页抢先保存后留在原地且不覆盖', () => {
  const { get, save, read } = memory()
  let writable=false, departures=0, visits=0
  const slot = openSlot(journalKey,get,(key,value)=>writable && save(key,value))
  const passport = createPassport(campus,slot)
  assert.equal(passport.guide(true),false)
  const profile = openProfile('yiwu',get,save)
  const travel = () => depart({save:passport.checkpoint, leave:()=>departures++},profile.save,undefined,()=>visits++)
  assert.equal(travel(),'blocked')
  assert.deepEqual([departures,visits],[0,0])
  writable=true
  assert.equal(travel(),'ok')
  assert.equal(read(journalKey).next,0)
  assert.deepEqual([departures,visits],[1,1])
  save(journalKey,JSON.stringify({language:'en'}))
  assert.equal(travel(),'changed')
  assert.deepEqual(read(journalKey),{language:'en'})
  assert.deepEqual([departures,visits],[1,1])
})

test('两套键位的指南、标题和 HUD 跟随偏好，英文包含四张面孔和十一件衣服', () => {
  const { get, save } = memory()
  const passport = createPassport(campus,openSlot(journalKey,get,save))
  language.connect(passport)
  const html = readFileSync(new URL('../index.html',import.meta.url),'utf8')
  const sample = '{missions} {character} {mount} {garage} {buildings} {punch} {how} {perspective} {pin} {hideHud}'
  try {
    for (const [layout,labels] of [['unified','J K F B I Z H C O U'],['legacy','N C E I B J / V K H']]) {
      setControlScheme(layout)
      assert.equal(keyHints(sample),labels)
      assert.doesNotMatch(keyHints(html),/\{[A-Za-z]+\}/)
      assert.equal(keyAction('KeyE',true),layout === 'legacy' ? 'mount' : 'interact')
    }
    for (const entries of [faces,looks]) {
      assert.deepEqual(entries.map(wardrobeName),entries.map(entry=>entry.name))
      language.toggle()
      const labels = entries.map(wardrobeName)
      assert.equal(new Set(labels).size, entries.length)
      assert.ok(labels.every(name=>/^[a-zA-Z]/.test(name)))
      language.toggle()
    }
  } finally {
    setControlScheme('unified')
    if (language.english) language.toggle()
  }
})
