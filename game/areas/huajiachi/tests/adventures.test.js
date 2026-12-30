import test from 'node:test'
import assert from 'node:assert/strict'
import { testNotebookProgress } from '../../../tests/notebookProgress.js'
import { createPassport, pondGame, stories } from '../src/gameRules.js'
import { huajiachi } from '../src/huajiachi.js'

testNotebookProgress(huajiachi, createPassport, stories.huajiachi.route, ['植物园', '紫藤长廊', '和平岛'])

test('蜻蜓沿花心飞过，误触扣分、重复快门受限，两种顺序均可达成', () => {
  for (let level = 0; level < 3; level++) {
    for (const direction of [0, 1]) {
      const pond = pondGame(level, () => direction)
      assert.equal(pond.hits, 0)
      pond.snap()
      assert.equal(pond.hits, 0)
      assert.equal(pond.snap(), undefined)
      let points
      for (let i = 0; i < 600 && !points; i++) {
        pond.advance(1 / 60)
        if (pond.error <= 0.2) points = pond.snap()?.points
      }
      assert.equal(pond.hits, level + 1)
      assert.ok(points >= 88 && points <= 96)
      assert.equal(pond.snap(), undefined)
    }
  }
})
