import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { faces, looks } from '../../../engine/avatar/wardrobe.js'
import { controlHelp, keyAction, setControlScheme } from '../../../engine/controls.ts'
import { localOutfit, openExplorer } from '../../../gameplay/explorer.js'
import { honours, vehicles, relay, seaJobs } from '../../../gameplay/journey.ts'
import { openProfile, PROFILE_KEY } from '../../../gameplay/profile.ts'
import { anchorNames, consumeArrival, depart, travelURL, stops as travelStops } from '../../../gameplay/travel.ts'
import { cuts, measurements, preset, profileKey, shapeGroups } from '../../../platform/identity.ts'
import { daytimeName, worldEnglish } from '../../../ui/worldEnglish.ts'
import { openSlot } from '../../../platform/storage.ts'
import { activityCheckpoints, createPassport } from '../src/gameRules.js'
import { kiteRecords, launches } from '../src/kiteRules.js'
import { walkJournal } from '../src/walkRules.js'
import { gameKey } from '../../../platform/gameKeys.ts'
import { keyHints, language, wardrobeName } from '../src/language.js'
import { campus, stops, nearbyStop } from '../src/locations.js'
import { campuses, campusName, landingIndex } from '../../../gameplay/campuses.ts'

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
  assert.equal(campusName('yiwu'), '义乌')
  assert.deepEqual(Object.keys(names), ['gate','hall','library','tower'])
  assert.equal(landingIndex('yiwu', 'unknown'), 0)
  for (const [index, [, x, z]] of stops.entries()) assert.equal(nearbyStop(x, z), index)
  const base = 'https://game.example/areas/yuquan/'
  const to = { area:'yiwu', name:campus.name, href:'../yiwu/?time=dusk#tour' }
  for (const [id, label] of Object.entries(names)) {
    const stop = stops[landingIndex('yiwu', id)]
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

test('义乌起点只重试本页改动，其他标签页更新后不会把旅行落点存成新起点', () => {
  const original = { look:2, face:1, anchor:'3' }
  const { get, save, read } = memory({ [anchorKey]:original })
  let writable = false
  const explorer = openExplorer('yiwu',get,(key,value)=>writable && save(key,value))
  const arrival = { ...original, anchor:'0' }
  const chosen = { ...original, anchor:'6' }
  assert.equal(explorer.checkpoint(arrival),'ok')
  assert.deepEqual(read(anchorKey),original)
  assert.equal(explorer.save(chosen),'blocked')
  assert.equal(explorer.checkpoint(chosen),'blocked')
  writable = true
  assert.equal(explorer.checkpoint(chosen),'ok')
  assert.deepEqual(read(anchorKey),chosen)
  assert.equal(explorer.checkpoint(arrival),'ok')
  assert.deepEqual(read(anchorKey),chosen)
  save(anchorKey,JSON.stringify(original))
  assert.equal(explorer.checkpoint(arrival),'changed')
  assert.deepEqual(read(anchorKey),original)
})

test('义乌、之江保留旧穿搭和出发点，跨区同脸微调只写共享档案', () => {
  const original = { ...preset(1), name:'Sun', nose:28, glasses:true }
  const old = {
    [profileKey]:original, [anchorKey]:{ look:2, face:3, anchor:'6' },
    'zhijiang.journal.1':{ look:1, anchor:'green' }, [journalKey]:{ language:'en' },
  }
  const { get, save, read } = memory(old)
  const yiwu = openProfile('yiwu',get,save)
  assert.equal(yiwu.needsChoice,true)
  assert.deepEqual([yiwu.look,yiwu.face,yiwu.portrait],[2,1,original])
  assert.equal(yiwu.skip(),'ok')
  const mountain = openProfile('zhijiang',get,save)
  assert.deepEqual([mountain.look,mountain.face,mountain.portrait],[6,1,original])
  const draft = { ...original, nose:-64 }
  assert.equal(mountain.sculpt(draft,6,mountain.state),'ok')
  assert.equal(yiwu.refresh(),'ok')
  assert.deepEqual([yiwu.look,yiwu.face,yiwu.portrait],[6,1,draft])
  assert.deepEqual(yiwu.state.presets.yiwu,{look:'luoying',face:'muqing'})
  assert.deepEqual(yiwu.state.presets.zhijiang,{look:'maple-red',face:'qinglang'})
  assert.equal(yiwu.choose(2,3),'ok')
  assert.equal(yiwu.portrait,null)
  assert.equal(yiwu.choose(2,1),'ok')
  assert.deepEqual(read(PROFILE_KEY).portrait,draft)
  for(const [key,value] of Object.entries(old))assert.deepEqual(read(key),value)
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

test('大厅的 36 项捏脸、昵称与天气随访义乌，换装与本地旧起点互不覆盖', () => {
  const local = { look:2,face:1,anchor:'4' }
  const { get, save, read } = memory({ [anchorKey]:local })
  const lobby = openProfile('yuquan',get,save)
  const fields = Object.keys(measurements)
  assert.equal(fields.length,36)
  const portrait = { ...preset(1), name:'Aki' }
  fields.forEach((k,i)=>{ portrait[k]=i*4-70 })
  assert.equal(lobby.sculpt(portrait,6,lobby.state),'ok')
  assert.equal(lobby.update({weather:'spring'}),'ok')
  const student = openProfile('yiwu',get,save)
  assert.equal(student.look,6)
  assert.equal(student.face,1)
  assert.deepEqual(student.portrait,portrait)
  assert.equal(student.state.weather,'spring')
  assert.equal(student.choose(3,1),'ok')
  assert.deepEqual(student.portrait,portrait)
  assert.equal(student.choose(3,2),'ok')
  assert.equal(student.portrait,null)
  assert.equal(student.choose(3,1),'ok')
  assert.deepEqual(openProfile('yiwu',get,save).portrait,portrait)
  assert.deepEqual(read(anchorKey),local)
})

test('旅行前偶发读取失败不会新建空护照，也不改写未经游玩的旧档', () => {
  for (const initial of [null,JSON.stringify({language:'en',best:[82],legacy:true})]) {
    let raw = initial, reads = 0, writes = 0
    const slot = openSlot(journalKey, () => ++reads === 2 ? undefined : raw, (_,value) => {
      writes++
      raw = value
      return true
    })
    const passport = createPassport(campus,slot)
    assert.equal(passport.checkpoint(),'blocked')
    assert.equal(passport.checkpoint(),'ok')
    assert.equal(writes,0)
    assert.equal(raw,initial)
  }
})

test('标题与漫游共用护照、同行和风筝的重试，标题预览不创建任何活动存档', () => {
  const walkKey = 'yiwu.walks.1', kiteKey = 'yiwu.kites.1'
  for (const mode of ['titleCheckpoint','checkpoint']) {
    const { get, save, read } = memory()
    const writable = new Set()
    const slot = key => openSlot(key,get,(k,value)=>writable.has(k) && save(k,value))
    const passport = createPassport(campus,slot(journalKey))
    const walks = walkJournal(slot(walkKey))
    const kites = kiteRecords(slot(kiteKey))
    const checkpoints = activityCheckpoints(passport,walks,kites)
    const check = checkpoints[mode]
    assert.equal(check(),'ok')
    assert.deepEqual([journalKey,walkKey,kiteKey].map(get),[null,null,null])

    assert.equal(passport.toggleLanguage(),false)
    assert.equal(walks.record('hall',1,false),'blocked')
    assert.equal(kites.finish({course:launches[0],phase:'finished',points:80}),'blocked')
    assert.equal(check(),'blocked')
    writable.add(journalKey)
    assert.equal(check(),'blocked')
    assert.equal(read(journalKey).language,'en')
    writable.add(walkKey)
    assert.equal(check(),'blocked')
    assert.deepEqual(read(walkKey).pending,{hall:1})
    writable.add(kiteKey)
    assert.equal(check(),'ok')
    assert.equal(read(kiteKey).bridge,80)

    // A read-only preview must not lock a visitor out of the campus picker.
    save(journalKey,JSON.stringify({language:'zh',next:1}))
    assert.equal(checkpoints.titleCheckpoint(),'ok')
    assert.equal(checkpoints.checkpoint(),'changed')
    assert.deepEqual(read(journalKey),{language:'zh',next:1})
  }
})

test('标题换语言时读取暂时失败，换校前重试原来未写入的选择', () => {
  const { get, save, read } = memory()
  let readable = true
  const passport = createPassport(campus, openSlot(journalKey, key => readable ? get(key) : undefined, save))
  assert.equal(passport.titleCheckpoint(), 'ok')
  assert.equal(get(journalKey), null)
  readable = false
  assert.equal(passport.toggleLanguage(), false)
  assert.equal(passport.titleCheckpoint(), 'blocked')
  assert.equal(get(journalKey), null)
  readable = true
  assert.equal(passport.titleCheckpoint(), 'ok')
  assert.equal(read(journalKey).language, 'en')
})

test('漫游时钟按当前语言显示五种天气、黄昏和夜间，切换语言后同步刷新', () => {
  const { get, save } = memory()
  language.connect(createPassport(campus,openSlot(journalKey,get,save)))
  const climates = ['sun','rain','mist','spring','fall','dusk','night']
  const names = () => climates.map(climate => daytimeName(climate,language.tr))
  const chinese = ['晴昼','阵雨','薄雾','春日','金秋','黄昏','夜间']
  assert.deepEqual(climates.map(climate => daytimeName(climate)),chinese)
  assert.deepEqual(names(),chinese)
  language.toggle()
  assert.deepEqual(names(),['Day','Rain','Mist','Spring','Autumn','Dusk','Night'])
  language.toggle()
  assert.deepEqual(names(),chinese)
})

test('两套键位的指南、标题和 HUD 跟随偏好，英文包含四张面孔和十一件衣服', () => {
  const { get, save } = memory()
  const passport = createPassport(campus,openSlot(journalKey,get,save))
  language.connect(passport)
  const html = readFileSync(new URL('../index.html',import.meta.url),'utf8')
  assert.match(html,/Alt.*backtick/)
  assert.match(html,/\{mount\} or 0/)
  assert.equal(gameKey({code:'Unidentified',key:'l'}),'KeyL')
  assert.equal(gameKey({code:'Process',keyCode:39}),'ArrowRight')
  assert.equal(gameKey({key:'0',location:3}),'Numpad0')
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

test('共享手册的控制、旅行、车库、角色和接力名称可切换英文，原有英文车名不变', () => {
  const labels = [
    ...campuses.map(area => campusName(area.id)),
    ...Object.values(travelStops).flatMap(area => Object.values(area)),
    ...Object.values(vehicles),
    ...relay.flatMap(stage => [stage.title, stage.goal]),
    ...seaJobs.map(job => job.name),
    ...['legacy', 'unified'].flatMap(scheme => controlHelp(scheme).flatMap(action => [action.label, action.key])),
    '航拍', '指定时刻', '旅行', '本校任务', '校园履历',
    '返回大厅 · 编辑角色', '返回校园大厅', '校园大厅', '编辑角色或选择校区',
    '返回前会保存进度。借用的载具留在原校区。',
    '找到了多套旧穿搭。跳过会保留自定义脸型和各校原来的衣服，之后仍可在角色页选择。',
    ...cuts, ...shapeGroups.map(group => group.name), ...Object.values(measurements), ...faces.map(face => face.name),
    '角色工坊', '前往大厅工坊', '重新捏脸后选择校区', '按住对比', '编辑前的外观', '直接捏脸',
    '撤销', '重做', '点击数值可还原单项', '还原', '还原本组', '拖动亮点调整五官 · 拖动空白处旋转',
    '预览光线', '预览角度', '按住查看编辑前的角色', '还原进入工坊时的外观', '随机生成一套造型',
    '左右拖动或按左右方向键旋转，滚轮、双指或上下方向键缩放', '双指缩放', '滚轮缩放',
    '精细捏脸', '自定', '恢复原脸', '保存形象', '取消编辑', '怎么称呼你？',
    '已保存角色形象。换装会保留捏脸，换脸可切回其他预设。',
    '另一页已改过角色，请刷新后再编辑。', '3D 预览未能启动。请检查 WebGL 2 或刷新重试。',
  ]
  for (const label of labels) {
    assert.doesNotMatch(worldEnglish(label), /[㐀-鿿]/, label)
    if (/^[a-z]/i.test(label)) assert.equal(worldEnglish(label), label)
  }
})
