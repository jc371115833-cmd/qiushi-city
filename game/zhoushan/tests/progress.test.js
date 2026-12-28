import { test } from 'node:test'
import assert from 'node:assert/strict'
import { openExplorer, recordTime } from '../src/progress.js'

const profile = { look: 1, face: 3, anchor: '3', custom: null }
const key = 'zhoushan.explorer.3'
const best = 'zhoushan.paddle.six.1'
function store() {
  const data = new Map()
  return { data, get: k => data.get(k) ?? null, set: (k, v) => !!data.set(k, v) }
}

test('舟山保留已有角色与锚点，旧窗口不会覆盖新窗口的存档', () => {
  const { data, get, set } = store()
  data.set(key, JSON.stringify(profile))
  const first = openExplorer(get, set), second = openExplorer(get, set)
  assert.deepEqual(first.profile, profile)
  const next = { ...profile, anchor: 'car' }
  assert.equal(second.save(next), 'ok')
  assert.equal(first.save(profile), 'changed')
  assert.deepEqual(JSON.parse(get(key)), next)
  assert.equal(second.save(profile), 'ok')
  data.delete(key)
  assert.equal(second.save(next), 'changed')
  assert.equal(data.size, 0)
})

test('损坏的存档仅在确认后写回，禁用存储和超额写入可被识别', () => {
  const { data, get, set } = store()
  data.set(key, '{')
  const session = openExplorer(get, set)
  assert.deepEqual(session.profile, {})
  assert.equal(get(key), '{')
  assert.equal(session.save(profile), 'ok')
  assert.equal(openExplorer(() => undefined, set).save(profile), 'blocked')
  assert.equal(openExplorer(get, () => false).save({ ...profile, face: 0 }), 'blocked')
  assert.deepEqual(JSON.parse(get(key)), profile)
})

test('浮标赛保留多个窗口中较快的成绩，写入失败时保留本局最佳', () => {
  const { data, get, set } = store()
  data.set(best, 'NaN')
  assert.deepEqual(recordTime(64, 0, get, set), { best: 64, result: 'record' })
  data.set(best, '52.5')
  assert.deepEqual(recordTime(54, 64, get, set), { best: 52.5, result: 'finished' })
  assert.equal(get(best), '52.5')
  assert.deepEqual(recordTime(48, 52.5, get, () => false), { best: 48, result: 'temporary' })
  assert.equal(recordTime(50, 48, get, set).best, 48)
  assert.equal(get(best), '52.5')
})
