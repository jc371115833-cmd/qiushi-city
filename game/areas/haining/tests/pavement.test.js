import assert from 'node:assert/strict'
import test from 'node:test'
import { NoColorSpace, SRGBColorSpace } from 'three'
import { withScene } from '../../../tests/navigationScene.js'
import { pavements } from '../src/pavement.js'

const url = (name, part) => name + '_' + part
const colours = ['Asphalt015_Color', 'PavingStones036_Color', 'Concrete031_Color']

test('首帧仅取地坪色图，随后按画质分批补全，桥面共享的凹凸贴图就地更新', async () => {
  for (const high of [false, true]) {
    const requests = []
    let pending = 0, peak = 0
    async function load(src) {
      requests.push(src)
      if (!src.endsWith('_Color')) {
        peak = Math.max(peak, ++pending)
        await Promise.resolve()
        pending--
      }
      return { src }
    }
    const { road, concrete, refine } = withScene(() => pavements(url, high, undefined, load))
    const deck = concrete.clone()
    await Promise.resolve()
    assert.deepEqual(requests, colours)
    assert.equal(road.map.colorSpace, SRGBColorSpace)
    assert.equal(deck.normalMap.colorSpace, NoColorSpace)
    assert.equal(deck.roughnessMap.colorSpace, NoColorSpace)
    assert.equal(deck.normalMap.image.width, 2)
    await refine()
    assert.equal(new Set(requests).size, 9)
    assert.equal(peak, high ? 3 : 2)
    assert.equal(deck.normalMap.image.src, 'Concrete031_NormalDX')
    assert.equal(deck.roughnessMap.image.src, 'Concrete031_Roughness')
    assert.equal(road.map.image.src, 'Asphalt015_Color')
  }
})

test('触屏默认仅取三张地坪色图，精细画质重载后补全，回到标准不沿用上次设置', async () => {
  for (const high of [false, true, false]) {
    const requests = []
    const { road, paving, concrete, refine } = withScene(() => pavements(url, high, undefined, async src => {
      requests.push(src)
      return { src }
    }))
    const deck = concrete.clone()
    assert.deepEqual(requests, colours)
    await refine({ mobile: true })
    assert.equal(requests.length, high ? 9 : 3)
    assert.deepEqual([road, paving, concrete].map(material => material.map.image.src), colours)
    assert.equal(deck.normalMap, concrete.normalMap)
    assert.equal(deck.roughnessMap, concrete.roughnessMap)
    if (high) {
      assert.equal(deck.normalMap.image.src, 'Concrete031_NormalDX')
      assert.equal(deck.roughnessMap.image.src, 'Concrete031_Roughness')
    } else {
      assert.equal(deck.normalMap.image.width, 2)
      assert.equal(deck.roughnessMap.image.width, 2)
    }
  }
})

test('省流或 2G 即使开高画质也不下载六张细节图', async () => {
  for (const connection of [{ saveData: true }, { effectiveType: '2g' }, { effectiveType: 'slow-2g' }]) {
    for (const mobile of [false, true]) {
      const requests = []
      const { paving, refine } = withScene(() => pavements(url, true, connection, async src => {
        requests.push(src)
        return { src }
      }))
      await refine({ mobile })
      assert.deepEqual(requests, colours)
      assert.equal(paving.normalMap.image.width, 2)
    }
  }
})

test('缺色图保留本地铺装并跳过两张细节图，缺粗糙度图不影响其他材质', async () => {
  const requests = []
  const { road, paving, concrete, refine } = withScene(() => pavements(url, false, undefined, async src => {
    requests.push(src)
    return ['PavingStones036_Color', 'Asphalt015_Roughness'].includes(src) ? null : { src }
  }))
  await refine()
  assert.deepEqual(requests.filter(src => src.startsWith('Paving')), ['PavingStones036_Color'])
  assert.equal(paving.map.image.width, 128)
  assert.equal(road.roughnessMap.image.width, 2)
  assert.equal(road.normalMap.image.src, 'Asphalt015_NormalDX')
  assert.equal(concrete.roughnessMap.image.src, 'Concrete031_Roughness')
})
