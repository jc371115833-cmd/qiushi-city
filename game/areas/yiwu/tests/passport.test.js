import assert from 'node:assert/strict'
import test from 'node:test'
import { openSlot } from '../../../platform/storage.ts'
import { yiwu } from '../src/yiwu.js'
import { createPassport, welcomeDesk, timetable, available, lightTable, trace, turn, assist, startChallenge, adjacentTile } from '../src/gameRules.js'

const key = 'yiwu.adventure.1'
function slot(initial = null) {
  const values = new Map([[key, initial]])
  return {
    values,
    passport: () => createPassport(yiwu, openSlot(key,
      k => values.get(k), (k,v) => { values.set(k,v); return true })),
  }
}

test('四城来信只对已集章的伙伴开放，旧档、重复回复、无效值和标签页冲突可恢复', () => {
  const save=slot(JSON.stringify({best:[88,0,0],replies:['th','uz','other']}))
  const p=save.passport()
  assert.deepEqual(p.state.replies,[])
  assert.equal(p.reply(1,'Rahmat'),'miss')
  assert.equal(p.reply(0,'Rahmat'),'miss')
  const previous=save.passport()
  assert.equal(p.reply(0,'Asante'),'saved')
  assert.equal(p.reply(0,'Asante'),'done')
  assert.equal(previous.reply(0,'Asante'),'temporary')
  assert.equal(p.reply(99,'Asante'),'miss')
  p.guide(true)
  for(const [i,word] of [[1,'Rahmat'],[2,'ขอบคุณ']]){
    assert.ok(p.win(84,i,false))
    assert.equal(p.reply(i,word),'saved')
  }
  assert.deepEqual(save.passport().state.replies,['sw','uz','th'])
  assert.deepEqual(save.passport().state.best,[88,84,84])
})

test('护照按三站顺序集章，暂停可续，练习积分与主线分开，重游保留最佳', () => {
  const save = slot()
  let p = save.passport()
  assert.equal(p.goal, null)
  assert.equal(p.win(88,0,false), false)
  assert.equal(p.guide(true), true)
  assert.equal(p.goal.label, '国际馆')
  assert.equal(p.win(75, 1, false), false)
  assert.equal(p.win(101, 0, false), false)
  assert.equal(p.win(92, 0, false), true)
  p = save.passport()
  assert.equal(p.goal.label, '图书馆')
  assert.equal(p.win(99,2,true), true)
  assert.deepEqual(p.state.best,[92,0,0])
  assert.equal(p.guide(false), true)
  p = save.passport()
  assert.equal(p.goal,null)
  assert.equal(p.guide(true),true)
  assert.equal(p.goal.label,'图书馆')
  assert.equal(p.win(82,1,false),true)
  assert.equal(p.goal.label,'科研楼 C')
  assert.equal(p.win(73,2,false),true)
  p = save.passport()
  assert.equal(p.goal,null)
  assert.deepEqual(p.state.best,[92,82,73])
  assert.deepEqual(p.state.practice,[0,0,99])
  assert.equal(p.guide(true),true)
  assert.equal(p.goal.label,'国际馆')
  assert.equal(p.win(87,0,false),true)
  assert.deepEqual(p.state.best,[92,82,73])
})

test('损坏、缺失和被阻止的存档不会发放额外印章或中断体验', () => {
  for (const raw of [
    null, undefined, '{', '[]',
    '{"best":[-1,99,100],"next":2,"practice":[0.5,-1,1000],"rounds":[-1,1e20,null]}',
  ]) {
    const p = slot(raw).passport()
    assert.deepEqual(p.state,{ language:'zh', next:-1, best:[0,0,0], practice:[0,0,0], rounds:[0,0,0], replies:[] })
  }
  const p = createPassport(yiwu, openSlot(key, () => undefined, () => false))
  assert.equal(p.guide(true),false)
  assert.equal(p.win(82,0,false),false)
  assert.equal(p.goal.label,'图书馆')
})

test('中英文护照共享进度，旧存档或无效语言使用中文', () => {
  const save = slot('{"best":[80,0,0],"next":1,"language":"unknown"}')
  const first = save.passport()
  assert.equal(first.state.language, 'zh')
  assert.equal(first.toggleLanguage(), true)
  const next = save.passport()
  assert.equal(next.state.language, 'en')
  assert.equal(next.goal.labelEn, 'Library')
  assert.deepEqual(next.state.best, [80,0,0])
  for (const stop of next.route) {
    assert.ok(stop.en && stop.labelEn && stop.noteEn && stop.introEn)
    assert.equal(stop.labelEn,yiwu.stops[stop.index][7])
  }
  assert.equal(next.toggleLanguage(), true)
  assert.equal(save.passport().state.language, 'zh')
})

test('同域其他标签页抢先存档后，旧窗口只能保留本页成绩', () => {
  const save = slot()
  const a = save.passport(), b = save.passport()
  assert.equal(a.guide(true),true)
  assert.equal(a.win(75,0,false),true)
  assert.equal(b.guide(true),false)
  assert.equal(b.win(98,0,false),false)
  assert.deepEqual(save.passport().state.best,[75,0,0])
  assert.deepEqual(b.state.best,[98,0,0])
})

test('迎新留言每局都能唯一匹配三个不同地点，三地连线恰有一个完整时段', () => {
  for (let round = 0; round < 84; round++) {
    const { letters,cards } = welcomeDesk(round)
    assert.equal(new Set(cards.map(c=>c.id)).size,3)
    for (const letter of letters) {
      assert.ok(letter.cn && letter.text)
      assert.equal(cards.filter(c => c.id === letter.id).length,1)
    }
    const windows = timetable(round)
    const options = Array.from({length:10},(_,i)=>12+i)
    const matches = options.filter(h => windows.every(c => available(h,c)))
    assert.equal(matches.length,1)
    for (const c of windows) {
      assert.equal(available(c.from-c.offset,c),true)
      assert.equal(available(c.to-c.offset,c),false)
    }
  }
})

test('光带不跨行抄近道，所有题面手动旋转可解，协作提示可从任意排列恢复', () => {
  const fake = Array(16).fill(10)
  assert.equal(trace(fake).won,false)
  for (let round = 0; round < 80; round++) {
    const table = lightTable(round)
    assert.equal(trace(table.tiles).won,false)
    for (const i of table.path) {
      for (let j = 0; j < 4 && table.tiles[i] !== table.goal[i]; j++) table.tiles[i] = turn(table.tiles[i])
    }
    assert.equal(trace(table.tiles).won,true)
    for (let i = 0; i < 16; i++)
      for (let j = 0; j < (round + i) % 4; j++) table.tiles[i] = turn(table.tiles[i])
    for (let i = 0; i < table.path.length; i++) assist(table)
    assert.equal(trace(table.tiles).won,true)
    assert.equal(assist(table),undefined)
  }
})

test('三站中途换语言保留投递、邀请反馈和光带进度，引导与练习均只计一次分', () => {
  for (const practice of [false,true]) for (const bilingual of [false,true]) {
    const save = slot(), p = save.passport()
    if (!practice) p.guide(true)
    const scores = []
    const start = level => startChallenge(level,p.state.rounds[level],points => {
      scores.push(points)
      assert.ok(p.win(points,level,practice))
    })
    const switchLanguage = () => { if (bilingual) assert.ok(p.toggleLanguage()) }

    const desk = start(0)
    desk.choose(2)
    switchLanguage()
    desk.choose(2) // An already disabled choice cannot add another penalty.
    assert.deepEqual([...desk.rejected],[2])
    desk.choose(0)
    switchLanguage()
    assert.deepEqual([...desk.sent],[0])
    assert.equal(desk.rejected.size,0)
    assert.equal(desk.letters[desk.sent.size].name,'Dilnoza')
    desk.choose(0)
    desk.choose(2)
    desk.choose(4)
    desk.choose(4)
    assert.deepEqual(scores,[90])

    const calls = start(1)
    calls.schedule(16)
    calls.invite()
    switchLanguage()
    assert.equal(calls.hour,16)
    assert.equal(calls.busy,true)
    assert.equal(calls.cities.filter(c => available(calls.hour,c)).length,2)
    calls.schedule(17)
    switchLanguage()
    assert.equal(calls.hour,17)
    assert.equal(calls.busy,false)
    assert.ok(calls.cities.every(c => available(calls.hour,c)))
    calls.invite()
    calls.invite()
    assert.deepEqual(scores,[90,92])

    const lights = start(2)
    lights.launch()
    for (let i = 0; i < 17; i++) lights.rotate(15)
    lights.rotate(4)
    lights.help()
    const partial = [...lights.tiles]
    switchLanguage()
    assert.deepEqual(lights.tiles,partial)
    assert.deepEqual([...lights.path.lit],[4,0])
    assert.equal(lights.moves,18)
    assert.equal(lights.hints,1)
    assert.equal(scores.length,2)
    for (let i = 0; i < 16 && !lights.path.won; i++) lights.help()
    const solved = [...lights.tiles]
    switchLanguage()
    lights.rotate(4)
    lights.help()
    assert.equal(lights.path.won,true)
    assert.deepEqual(lights.tiles,solved)
    assert.equal(lights.hints,6)
    lights.launch()
    switchLanguage()
    lights.launch()
    assert.deepEqual(scores,[90,92,63])
    const reloaded = save.passport().state
    assert.deepEqual(reloaded.rounds,[1,1,1])
    assert.deepEqual(reloaded.best,practice ? [0,0,0] : scores)
    assert.deepEqual(reloaded.practice,practice ? scores : [0,0,0])
    assert.equal(reloaded.next,-1)
  }
})

test('光带的方向键按行列移动，四边不会跳到另一行或另一端', () => {
  for (let i = 0; i < 16; i++) {
    const row = Math.floor(i / 4), col = i % 4
    assert.equal(adjacentTile(i,'ArrowLeft'),row * 4 + Math.max(0,col - 1))
    assert.equal(adjacentTile(i,'ArrowRight'),row * 4 + Math.min(3,col + 1))
    assert.equal(adjacentTile(i,'ArrowUp'),Math.max(0,row - 1) * 4 + col)
    assert.equal(adjacentTile(i,'ArrowDown'),Math.min(3,row + 1) * 4 + col)
    assert.equal(adjacentTile(i,'Enter'),undefined)
  }
})
