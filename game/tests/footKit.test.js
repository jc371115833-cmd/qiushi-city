import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene, Vector3 } from 'three'
import { createFootKit, paperGlider } from '../ui/roaming/footKit.js'
import { rallyPlane } from '../engine/scene/glider.js'
import { keyAction } from '../engine/controls.ts'
import { WALK, walkStep } from '../engine/physics/walking.ts'

test('七校步行 X 和 Q 共用两套键位，冲刺限速一致，地面恢复普通坡速', () => {
  for (const layout of ['unified', 'legacy']) {
    assert.equal(keyAction('KeyX', false, layout), 'boost')
    assert.equal(keyAction('KeyQ', false, layout), 'item')
  }
  const stride = (dash) => walkStep(0, 0, 0, 1, 0, false, false, 1 / 60, () => .2, 1, dash)
  assert.equal(stride(true).maxSpeed, 15.5)
  assert.ok(stride(false).maxSpeed < WALK.speed)
})

test('纸飞机沿玩家朝向滑翔，遇阻后可以再次投掷，落地后不累积模型', () => {
  const scene = new Scene()
  const pos = new Vector3(0, 0, 0)
  const plane = paperGlider(scene, () => 0, p => p.x < 2)
  assert.ok(plane.launch(pos, Math.PI / 2))
  assert.equal(plane.launch(pos, 0), false)
  for (let i = 0; i < 15; i++) plane.step(1 / 60)
  assert.equal(plane.flying, false)
  assert.ok(scene.children[0].position.x >= 2)
  assert.ok(plane.launch(pos, 0))
  for (let i = 0; i < 240; i++) plane.step(1 / 60)
  assert.equal(plane.flying, false)
  assert.ok(scene.children[0].position.z < -5)
  assert.equal(scene.children.length, 1)
})

test('回传轨迹随地势起落，尾迹不受帧率影响，结束后收起并复用', () => {
  const scene = new Scene()
  const draw = rallyPlane(scene)
  const player = new Vector3(0, 1, 0)
  const game = { playing: true, partner: { position: new Vector3(0, 1.6, -4) }, stage: 'back' }
  const [plane, trail] = scene.children
  const drawAt = progress => draw({ ...game, progress }, player)
  drawAt(0)
  assert.equal(plane.position.z, -4)
  assert.ok(Math.abs(plane.position.y - 3.02) < 1e-6)
  drawAt(.5)
  assert.ok(plane.position.y > 3.02 && plane.position.x > .65)
  const points = trail.geometry.attributes.position.array
  const snapshot = points.slice()
  for (let step = 0; step <= 72; step++) drawAt(step / 144)
  assert.deepEqual(points, snapshot)
  assert.ok(points.every(Number.isFinite))
  assert.ok(plane.visible && trail.visible)
  draw({ stage: 'idle', playing: false }, player)
  assert.ok(!plane.visible && !trail.visible)
  drawAt(1)
  assert.equal(plane.position.z, 0)
  assert.equal(scene.children.length, 2)
})

test('机甲、特殊活动和上车切换帧立即拦截旧按钮，重回步行能用 Q 和 X', () => {
  const buttons = {}
  const hud = { append(...children) { for (const button of children) buttons[button.id] = button } }
  globalThis.document = {
    createElement: () => ({ ...hud, dataset: {}, classList: { toggle() {} }, querySelector: () => ({}), setAttribute() {} }),
    querySelector: () => hud,
  }
  try {
    let allowed = true
    const kit = createFootKit({ scene: new Scene(), floor: () => 0, spots: [], allowed: () => allowed })
    const tick = moving => kit.update(1 / 60, new Vector3(), 0, true, moving)
    tick(false)
    allowed = false
    assert.equal(buttons.paper.onclick(), false)
    assert.equal(buttons.boost.onclick(), false)
    assert.equal(tick(true), false)
    assert.ok(buttons.paper.hidden && buttons.boost.hidden)
    allowed = true
    tick(false)
    assert.ok(kit.launch())
    assert.ok(kit.activate())
    assert.equal(tick(false), false)
    assert.ok(tick(true))
    assert.equal(kit.activate(), false)
  } finally {
    delete globalThis.document
  }
})
