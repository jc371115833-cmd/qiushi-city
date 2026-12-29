import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { readBook } from '../src/book.js'
import { archCentres, archProfile } from '../src/bridge.js'
import { Festival, duration, rippleTime, owner, verses, strength, viewOf } from '../src/festival.js'
import { buildGround } from '../src/ground.js'
import { lotusBeds, plantLotus } from '../src/lotus.js'
import { buildCampus, metres } from '../src/model.js'
import { byId } from '../src/places.js'
import { illuminateLake, waterPoint } from '../src/reflections.js'

const model = buildCampus(), ground = buildGround(model)
const best = Object.freeze([100, 40, 84])

test('只依照三站原有分数点亮各自五孔，旧档可直接看，退出和重看不改存档', () => {
  const show = new Festival()
  assert.deepEqual(owner, [1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 2, 2, 2, 2, 2])
  for (const raw of [null, '{}', '{"best":[40,52,105]}', '{"best":[72,0,44]}']) {
    assert.equal(show.begin(readBook(raw, ground).book.best), false)
  }
  for (const [i, place] of ['bridge', 'clock', 'college'].entries()) {
    assert.equal(byId(place).name, verses[i].place)
    const partial = best.map((s, j) => i === j ? s : 0)
    for (const bank of [1, -1]) for (const dark of [false, true]) {
      const lit = owner.filter((_, j) => strength(show, j, bank, partial, dark))
      assert.deepEqual(lit, Array(5).fill(i))
    }
  }
  const before = JSON.stringify({ version: 1, best, anchor: 'clock', visited: ['clock'], pin: { x: 307, z: 322, yaw: 1 } })
  const { book } = readBook(before, ground)
  for (const phase of ['aim', 'wave', 'pan']) {
    assert.ok(show.begin(book.best))
    assert.equal(show.phase, 'aim')
    assert.equal(show.bank, -1)
    if (phase === 'wave') { show.select(7); show.action() }
    if (phase === 'pan') show.panorama()
    assert.equal(show.phase, phase)
    show.end()
    show.advance(1)
    assert.equal(show.active, false)
    assert.equal(JSON.stringify(book), before)
    assert.ok(owner.every((_, i) => strength(show, i, 1, book.best, true) > 0))
  }
})

test('东西两岸对照同一孔，反序选孔、错岸拒放、五孔依次亮、可跳过', () => {
  const show = new Festival()
  show.begin(best)
  for (let i = 0; i < 15; i++) {
    show.select(i)
    show.switchBank()
    assert.equal(show.cursor, i)
    assert.equal(show.slot, 14 - i)
    show.switchBank()
  }
  show.select(4)
  assert.match(show.hint(), /右移 3 孔/)
  show.action()
  assert.equal(show.phase, 'aim')
  for (let i = 0; i < 3; i++) show.shift(1)
  assert.equal(show.aligned, true)
  assert.equal(strength(show, 7, 1, best, true), 0)
  assert.equal(strength(show, 7, -1, best, true), 1)
  show.action()
  assert.equal(show.phase, 'wave')
  show.switchBank()
  show.shift(-1)
  assert.equal(show.bank, -1)
  assert.equal(show.cursor, 7)
  show.advance(0.4)
  assert.ok(strength(show, 6, -1, best, true) > 0)
  assert.equal(strength(show, 9, -1, best, true), 0)
  show.advance(rippleTime)
  assert.equal(show.step, 1)
  assert.ok(owner.every((v, i) => v !== 0 || strength(show, i, 1, best, true)))
  show.select(2)
  show.action()
  assert.equal(show.phase, 'aim')
  assert.match(show.hint(), /东岸/)
  show.switchBank()
  assert.equal(show.slot, 12)
  show.action()
  show.action()
  show.switchBank()
  assert.match(show.hint(), /右移 10 孔/)
  show.select(12)
  show.action()
  show.advance(rippleTime)
  assert.equal(show.phase, 'pan')
  assert.ok(owner.every((_, i) => strength(show, i, 1, best, true) === 1))
})

test('全景可以直接进入、切换视角、暂停、倒回和重放，减弱动态时不自动运镜', () => {
  for (const still of [true, false]) {
    const show = new Festival(still)
    show.begin(best)
    if (still) {
      for (const target of [7, 12, 12]) {
        if (show.step) show.switchBank()
        show.select(target)
        assert.equal(show.aim, show.cursor)
        show.action()
        assert.notEqual(show.phase, 'wave')
      }
    } else show.panorama()
    assert.equal(show.phase, 'pan')
    assert.equal(show.paused, still)
    if (still) show.action()
    show.action()
    const t = show.time
    show.advance(4)
    assert.equal(show.time, t)
    show.select(6.5)
    show.shift(-1)
    show.switchBank()
    assert.equal(show.time, 6)
    assert.equal(show.bank, 1)
    show.action()
    show.advance(100)
    assert.ok(show.paused)
    assert.equal(show.time, duration)
    show.action()
    assert.equal(show.time, 0)
    assert.ok(!show.paused)
    show.begin(best)
    assert.equal(show.slot, 4)
    assert.equal(show.step, 0)
  }
})

test('两岸运镜不碰桥岸，宽屏全景同时收入十五孔，窄屏扫过三组中心', () => {
  const show = new Festival(), point = new T.Vector3()
  show.begin(best)
  for (const aspect of [320 / 720, 390 / 844, 1, 1366 / 820, 844 / 390]) {
    const camera = new T.PerspectiveCamera(56, aspect)
    for (const bank of [1, -1]) {
      show.bank = bank
      const seen = new Set()
      for (const phase of ['aim', 'wave', 'pan']) for (let i = 0; i <= 160; i++) {
        show.phase = phase
        show.aim = i / 160 * 14
        show.time = i / 160 * (phase === 'pan' ? duration : rippleTime)
        const { eye: [x, y, z], target } = viewOf(show, aspect)
        assert.ok((x - 307) * bank > 20 && y > 3 && !ground.dry(x, z), [x, y, z].join(','))
        if (phase !== 'pan') continue
        camera.position.set(x, y, z)
        camera.lookAt(...target)
        camera.updateMatrixWorld()
        for (const [k, center] of archCentres.entries()) {
          point.set(307, 1, center).project(camera)
          if (Math.abs(point.x) <= 0.95 && Math.abs(point.y) < 0.55) seen.add(k)
          else assert.ok(aspect < 1.32)
        }
      }
      for (const verse of verses) assert.ok(seen.has(verse.center))
    }
  }
})

test('低画质水面投影和荷灯与实拱顶共线，高清不再复制一层，离开后收起荷灯', () => {
  const show = new Festival(true), camera = new T.PerspectiveCamera(56, 844 / 390)
  show.begin(best)
  for (const mirrored of [false, true]) {
    const root = new T.Group()
    const shore = []
    for (let i = 0; i + 3 < model.lake.length; i += 2) shore.push(new T.Vector2(model.lake[i], -model.lake[i + 1]))
    const water = new T.Mesh(new T.ShapeGeometry(new T.Shape(shore)))
    water.isWater = mirrored
    water.rotation.x = -Math.PI / 2
    const update = illuminateLake(root, water)
    assert.equal(root.children.length, mirrored ? 4 : 5)
    const flower = root.children.at(-3), image = mirrored ? null : root.children[1]
    for (const bank of [-1, 1]) for (const [i, z] of archCentres.entries()) {
      show.bank = bank
      show.select(bank < 0 ? i : 14 - i)
      const { eye, target } = viewOf(show, camera.aspect)
      camera.position.set(...eye)
      camera.lookAt(...target)
      camera.updateMatrixWorld()
      const { half, radius, spring } = archProfile(z)
      const x = 307 + bank * half, y = radius + spring
      const p = waterPoint(camera.position, x, y, z, {})
      const virtual = new T.Vector3(x, -y, z).project(camera)
      const projected = new T.Vector3(p.x, 0, p.z).project(camera)
      assert.ok(virtual.distanceTo(new T.Vector3(projected.x, projected.y, virtual.z)) < 1e-8)
      assert.ok(Math.abs(projected.x) < 1e-8 && projected.y > -0.36)
      camera.position.multiplyScalar(metres)
      update(show, camera, best, true, 0.5)
      assert.ok(flower.visible && Math.abs(flower.position.x - p.x) < 1e-6)
      assert.ok(Math.abs(flower.position.z - z) < 1e-6)
      if (!image) continue
      // The low-cost pass must use the same shoreline and camera, and
      // the single lamp clue must not be visible from the opposite bank.
      assert.equal(image.geometry, water.geometry)
      assert.ok(image.rotation.equals(water.rotation))
      assert.equal(image.visible, bank === -1)
      if (!image.visible) continue
      const { lamps, arches, eye: cameraEye, time } = image.material.uniforms
      assert.deepEqual(lamps.value.map(v => v.w), archCentres.map((_, n) => Number(n === show.cue.center)))
      assert.deepEqual(arches.value[i].toArray(), [z, radius, spring])
      assert.equal(time.value, 0)
      const e = cameraEye.value, ratio = (x - e.x) / (p.x - e.x)
      assert.ok(Math.abs(e.z + (p.z - e.z) * ratio - z) < 1e-6)
      assert.ok(Math.abs(e.y * (ratio - 1) - y) < 1e-6)
    }
    show.panorama()
    update(show, camera, best, true, 1)
    if (image) {
      assert.ok(image.visible)
      assert.ok(image.material.uniforms.lamps.value.every(v => v.w === 1))
    }
    const colors = root.children[0].geometry.getAttribute('color')
    assert.ok(colors.array.every(Number.isFinite))
    const light = new Set(Array.from({ length: colors.count }, (_, i) => colors.getW(i)))
    assert.ok(light.has(0) && light.has(1) && light.size >= 4)
    show.end()
    update(show, camera, best, false, 1)
    assert.ok(!flower.visible)
    update(show, camera, [0, 0, 0], true, 1)
    assert.ok(!root.children.some((m) => m.visible))
    show.begin(best)
  }
})

test('西、南、东岸荷花和叶脉全部位于水面，按距离成片剔除', () => {
  const root = new T.Group(), update = plantLotus(root, true)
  const plants = lotusBeds().flat()
  assert.equal(plants.filter((p) => p.flower).length, 36)
  assert.equal(plants.filter((p) => p.bud).length, 36)
  assert.equal(root.children.length, 6)
  for (const bed of root.children) {
    const pos = bed.geometry.getAttribute('position')
    for (let i = 0; i < pos.count; i++) {
      assert.ok(pos.getY(i) >= 0 && !ground.dry(pos.getX(i), pos.getZ(i)))
    }
  }
  for (const id of ['lakeside', 'south', 'clock', 'gate']) {
    const p = byId(id)
    update(new T.Vector3(p.x, 1, p.z))
    assert.equal(root.children.some((m) => m.visible), id !== 'gate')
  }
})
