import assert from 'node:assert/strict'
import test from 'node:test'
import { PlayStats } from '../../../platform/analytics.ts'
import { openSlot } from '../../../platform/storage.ts'
import { openBook, readBook } from '../src/book.js'
import { lamps, trace, startLights, solution } from '../src/light.js'
import { lampBoard } from '../src/tasks.js'
import { taskBoard } from '../../../ui/tasks/board.ts'

test('灯影三站均有解，提示沿入射光推进，完成后操作冻结', () => {
  assert.deepEqual(lamps.map((board) => board.place), ['bridge', 'clock', 'college'])
  for (let i = 0; i < lamps.length; i++) {
    const stage = startLights(i)
    assert.equal(stage.state.done, false)
    assert.equal(stage.points, 0)
    assert.equal(stage.flip(-1), false)
    for (let turn = 0; !stage.state.done && turn < 12; turn++) assert.ok(stage.flip(stage.hint()))
    assert.equal(stage.state.done, true)
    assert.equal(stage.points, 100)
    assert.equal(stage.flip(0), false)
    assert.equal(stage.hint(), undefined)
  }
})

test('穷举所有镜面方向，每关仅一解，光路不会死循环或提前盖章', () => {
  for (const board of lamps) {
    const wins = []
    for (let n = 0; n < 2 ** board.initial.length; n++) {
      const current = board.initial.map((_, i) => (n >> i) & 1)
      const state = trace(board, current)
      for (const path of state.paths) assert.ok(path.route.length <= board.rows * board.columns * 4 + 2)
      if (state.done) wins.push(current)
    }
    assert.deepEqual(wins, [solution(board)])
  }
})

test('预览别站灯影不写进度，在灯旁可翻镜，三盏齐亮再开放湖桥和纪念卡', () => {
  const book = { best: Object.freeze([100, 84, 0]) }
  const here = lampBoard(book, 1, null, true)
  assert.equal(here.detail.item.id, 'clock')
  assert.equal(here.detail.actions[0].label, '翻镜')
  const preview = lampBoard(book, 1, 'college', true)
  assert.equal(preview.detail.actions[0].label, '快旅')
  const html = taskBoard(preview)
  assert.equal(html.match(/data-task-pick=/g).length, 3)
  assert.match(html, /id="stopRoute"/)
  assert.doesNotMatch(html, /id="watchLake"|id="card"/)
  const completed = taskBoard(lampBoard({ best: [100, 84, 40] }, -1, null, true))
  for (const id of ['watchLake', 'card', 'stopRoute']) assert.ok(completed.includes('id="' + id + '"'))
})

const ground = { can: (x, z) => x === 307 && z === 322 }
test('地标每局重新统计，旧档不重复写入，单车停放点不算南门', () => {
  const journal = openBook(ground, openSlot('test', () => '{"visited":["clock"]}'))
  const events = []
  let play = 0
  const stats = new PlayStats((e) => events.push(e), () => String(++play))
  for (const start of [0, 1000]) {
    stats.enter(start)
    for (const id of ['bike-0', 'unknown', 'clock', 'clock']) assert.equal(journal.visit(id, stats), false)
    stats.exit(start + 500)
  }
  assert.deepEqual(events.filter((e) => e.event === 'place').map((e) => [e.play, e.place]), [['1', 2], ['2', 2]])
  assert.deepEqual(journal.book.visited, ['clock'])
})

test('恢复存档只接受正常分值、可行走点与已知地点，残缺旧档可继续玩', () => {
  for (const raw of [null, undefined, '{', 'null', '[]', '{}']) {
    const { book } = readBook(raw, ground)
    assert.equal(book.anchor, 'gate')
    assert.deepEqual(book.best, [0, 0, 0])
  }
  const raw = JSON.stringify({
    best: [40, 101, 88, 100], anchor: 'college', visited: ['bridge', 'bridge', 'xyz'], pin: { x: 307, z: 322, yaw: 1 },
  })
  const { book } = readBook(raw, ground)
  assert.deepEqual(book.best, [40, 0, 88])
  assert.equal(book.anchor, 'college')
  assert.deepEqual(book.visited, ['bridge'])
  assert.equal(book.pin.yaw, 1)
  assert.equal(readBook('{"pin":{"x":0,"z":0,"yaw":0}}', ground).book.pin, undefined)
})

test('灯影只保留最佳，未来版本、拒绝写入和其他页冲突不被覆盖', () => {
  let raw = null
  const slot = () => openSlot('test', () => raw, (_, s) => { raw = s; return true })
  const local = openBook(ground, slot())
  assert.equal(raw, null)
  assert.ok(local.visit('clock'))
  assert.ok(!local.visit('clock'))
  assert.ok(local.score(1, 84))
  assert.ok(!local.score(1, 68))
  assert.ok(!local.score(1, 99))
  assert.equal(local.save(), 'ok')
  assert.equal(openBook(ground, slot()).book.best[1], 84)
  raw = '{"version":2}'
  assert.equal(local.save(), 'changed')
  assert.equal(openBook(ground, slot()).save(), 'changed')
  assert.equal(raw, '{"version":2}')
  assert.equal(openBook(ground, openSlot('test', () => undefined)).save(), 'blocked')
})
