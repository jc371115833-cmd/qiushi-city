import assert from 'node:assert/strict'
import test from 'node:test'
import { testNotebookScene } from '../../../tests/notebookScene.js'
import { campus } from '../src/locations.js'
import { furnish } from '../src/furniture.js'
import { branchTraffic, campusWalks } from '../src/routes.js'

testNotebookScene(campus, { branchTraffic, campusWalks, furnish, room: 'agriculture' })

test('华家池水面禁止通行，紫藤长廊桥面从南到北连续可走', () => {
  assert.ok(campus.wet(-215, -144))
  assert.equal(campus.permitted(-215, -144), false)
  const [a, b] = campus.data.roads.find((r) => r.id === 338125073).points
  for (let i = 0; i <= 100; i++) {
    assert.ok(campus.permitted(a[0] + ((b[0] - a[0]) * i) / 100, a[1] + ((b[1] - a[1]) * i) / 100))
  }
})
