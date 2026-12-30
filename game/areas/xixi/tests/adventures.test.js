import test from 'node:test'
import assert from 'node:assert/strict'
import { random } from '../../../engine/scene/kit.js'
import { testNotebookProgress } from '../../../tests/notebookProgress.js'
import { createPassport, poemGrid, stories } from '../src/gameRules.js'
import { xixi } from '../src/xixi.js'

testNotebookProgress(xixi, createPassport, stories.xixi.route, ['世纪之光', '田家炳书院', '图书馆北楼'])

test('损坏或禁用存储时可继续游玩，忽略无效分数及站点', () => {
  const broken = () => {
    throw Error('blocked')
  }
  const book = createPassport(xixi, broken, broken)
  assert.equal(book.guide(true), false)
  assert.equal(book.win(100), false)
  assert.equal(book.state.best[0], 100)
  const invalid = createPassport(xixi, () => '{"next":9,"best":[1,-5,120],"practice":"3"}', broken)
  assert.deepEqual(invalid.state, { next: -1, best: [1, 0, 0], practice: 0 })
})

test('三张诗笺的答案都是唯一、连续、不重复的横竖路径', () => {
  const rng = random(1982)
  for (const line of stories.xixi.notes) {
    for (let i = 0; i < 100; i++) {
      const { tiles, order } = poemGrid(line, rng)
      assert.equal(new Set(tiles).size, 9)
      assert.equal(new Set(order).size, line.length)
      assert.equal(order.map((n) => tiles[n]).join(''), line)
      for (let j = 1; j < order.length; j++) {
        const a = order[j - 1],
          b = order[j]
        assert.equal(Math.abs((a % 3) - (b % 3)) + Math.abs(Math.floor(a / 3) - Math.floor(b / 3)), 1)
      }
    }
  }
})
