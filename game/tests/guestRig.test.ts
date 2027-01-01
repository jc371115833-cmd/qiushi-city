import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test, { type TestContext } from 'node:test'
import { AnimationMixer, Box3, Group, InstancedMesh, Matrix4, SkinnedMesh, Vector3, type Object3D } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { createPerson } from '../areas/yuquan/src/art/people/people'
import { bindGuestRig } from '../expansions/characters/index'
import { bindStudentPose } from '../engine/avatar/pose'
import { DropPose } from '../engine/flight/dropPose'
import { guestFiles, guestTemplate } from '../platform/identity'
import { createCyclist } from '../engine/avatar/cycling.js'
import { crank, handlebar } from '../engine/vehicles/cycleFit'
import { vehicleSpecs } from '../areas/yuquan/src/simulation/vehicleSpecs'
import { equipGuest, guestRigOf, prepareGuest, removeGuest, syncGuest } from '../engine/avatar/guests'
import { ChestTap } from '../engine/flight/chestTap'
import { armorSize } from '../engine/flight/nanoFit'
import { createBallGrip } from '../engine/avatar/ballGrip'
import { createShootingPose, gripPoint } from '../engine/avatar/shooting.js'
import { createPaddler, paddleTip } from '../areas/zhoushan/src/paddling.js'
import { createGliderHarness } from '../areas/yuquan/src/art/vehicles/gliderHarness'

const point = (bone: Object3D) => bone.getWorldPosition(new Vector3())
const load = (file: string) => {
  const data = readFileSync(new URL(file === 'student' ? '../assets/character/student.glb' : '../expansions/' + file + '/' + file + '.glb', import.meta.url))
  return new GLTFLoader().parseAsync(Uint8Array.from(data).buffer, '')
}

function imageStubs(t: TestContext) {
  // Parse actual skins and animation keys, skipping only bitmap decoding.
  for (const [key, value] of Object.entries({ self: globalThis, createImageBitmap: async () => ({}) })) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { value, configurable: true })
    t.after(() => {
      if (old) Object.defineProperty(globalThis, key, old)
      else Reflect.deleteProperty(globalThis, key)
    })
  }
}

test('全部工坊服装在玉泉动作与漫游骨架上保持原始身高、鞋底接地和左右手方向', async t => {
  imageStubs(t)
  const heights: number[] = []
  for (const [index, name] of guestFiles.entries()) {
    const { scene: driver, animations } = await load('student')
    const { scene: model } = await load(name)
    const scene = new Group().add(driver, model)
    scene.updateMatrixWorld(true)
    const original = new Box3().setFromObject(model, true).getSize(new Vector3()).y
    const portrait = guestTemplate(index)
    const hero = createPerson(0, true, 0, {look: 3, face: portrait.base, portrait})
    const source = bindStudentPose(driver, hero.controls)
    driver.visible = false
    hero.pose('idle', .27)
    source.sync()
    const rig = bindGuestRig(model, driver)
    const joints = [rig.head, rig.left.arm, rig.right.hand, rig.left.foot, rig.right.elbow]
    const lengths = () => joints.map(b => [b.position.toArray(), b.scale.toArray()])
    const reference = lengths()
    rig.sync(1)
    scene.updateMatrixWorld(true)
    const box = new Box3().setFromObject(model, true)
    heights.push(box.max.y)
    assert.ok(Math.abs(box.min.y) < .012, name + ' sole ' + box.min.y)
    assert.ok(Math.abs(box.max.y - original) < .03, name + ' crown ' + box.max.y)
    const face = rig.faceCenter(new Vector3())
    assert.equal(rig.mini, name.endsWith('-mini'))
    assert.equal(rig.illustrated, index >= 9)
    assert.ok(face.y < box.max.y && face.y > box.max.y - (rig.mini ? .31 : .25), name + ' eyes ' + face.y)
    if (rig.mini) assert.ok(face.y > .92 && face.y < 1.02)
    const blink: number[] = []
    model.traverse(node => {
      if (!(node instanceof SkinnedMesh)) return
      for (const [key, i] of Object.entries(node.morphTargetDictionary ?? {})) {
        if (/blink/i.test(key)) blink.push(node.morphTargetInfluences![i])
      }
    })
    assert.ok(blink.length >= 2 && blink.every(n => n === 1))

    scene.position.set(25, 62, -31)
    scene.rotation.y = -1.72
    rig.sync()
    assert.ok(scene.worldToLocal(rig.faceCenter(new Vector3())).distanceTo(face) < 1e-5)
    for (const mode of ['walk', 'run', 'ride', 'scooter', 'glide'] as const) {
      hero.pose(mode, 2.15, 1)
      source.sync()
      rig.sync()
      assert.deepEqual(lengths(), reference)
      for (const hand of [rig.left.hand, rig.right.hand]) {
        assert.ok(Number.isFinite(point(hand).length()))
      }
      if (mode === 'scooter') {
        const gap = point(rig.right.hand).distanceTo(point(source.right.hand))
        assert.ok(gap < .09, name + ' handlebar ' + gap)
      }
    }

    driver.scale.setScalar(.98)
    const mixer = new AnimationMixer(driver)
    mixer.clipAction(animations.find(c => c.name === 'idle')!).play()
    mixer.update(.35)
    rig.sync()
    const wrist = point(rig.right.hand)
    const drop = new DropPose()
    drop.update(driver, .4, 1)
    rig.sync()
    const right = scene.worldToLocal(point(rig.right.hand))
    const left = scene.worldToLocal(point(rig.left.hand))
    const span = rig.mini ? .42 : .48
    assert.ok(right.x < -span && left.x > span, name + ' arm spread')
    drop.restore()
    rig.sync()
    assert.ok(wrist.distanceTo(point(rig.right.hand)) < 1e-6)
    assert.deepEqual(lengths(), reference)
    if (rig.mini) {
      scene.position.set(0, 0, 0)
      scene.rotation.y = 0
      const body = model.getObjectByName(name + '-body')
      assert.ok(body instanceof SkinnedMesh)
      const positions = body.geometry.attributes.position
      const tread: number[] = []
      for (let j = 0; j < positions.count; ++j) if (positions.getY(j) < .04) tread.push(j)
      const v = new Vector3()
      for (const clip of animations.filter(c => ['idle', 'walk', 'run'].includes(c.name))) {
        mixer.stopAllAction()
        const action = mixer.clipAction(clip).play()
        for (let i = 0; i < 24; ++i) {
          action.time = i * clip.duration / 24
          mixer.update(0)
          rig.animate(1/30)
          scene.updateMatrixWorld(true)
          let sole = Infinity
          for (const j of tread) sole = Math.min(sole, body.localToWorld(body.getVertexPosition(j, v)).y)
          assert.ok(sole > -.012 && sole < .035, name + '/' + clip.name + ' sole ' + sole)
        }
      }
    }
    rig.dispose()
    hero.dispose()
  }
  assert.ok(Math.max(...heights) - Math.min(...heights) > .2)
})

test('六款插画角色在两套骑行驱动下跟随把套和脚踏，离车收起支架，暂停冻结眼睑', async t => {
  imageStubs(t)
  for (const [index, name] of guestFiles.entries()) {
    if (index < 9) continue
    const { scene: driver, animations } = await load('student')
    const { scene: model } = await load(name)
    const host = new Group().add(driver, model)
    const world = new Group().add(host)
    const portrait = guestTemplate(index)
    const hero = createPerson(0, true, 0, {look: 3, face: portrait.base, portrait})
    const source = bindStudentPose(driver, hero.controls)
    const rig = bindGuestRig(model, driver)
    world.position.set(7, 15, 174)
    world.rotation.set(0, 1.19, -.14, 'YXZ')
    const eyes = model.getObjectByName(name + '-eyes')
    assert.ok(eyes instanceof SkinnedMesh)
    const weights = eyes.morphTargetInfluences!
    let sawClosed = false
    hero.pose('idle', 0)
    source.sync()
    for (let frame = 0; frame < 120; frame++) {
      rig.animate(1/30)
      assert.equal(weights[0], weights[1])
      if (weights[0] > .98) {
        const saved = weights[0]
        rig.animate(0)
        assert.equal(weights[0], saved)
        sawClosed = true
      }
    }
    assert.ok(sawClosed && weights[0] === 0)
    for (const yuquan of [true, false]) {
      let rider: ReturnType<typeof createCyclist> | undefined
      if (!yuquan) {
        driver.scale.setScalar(.98)
        const mixer = new AnimationMixer(driver)
        mixer.clipAction(animations.find(c => c.name === 'idle')!).play()
        mixer.update(.35)
        rider = createCyclist(host)
      }
      for (const kind of ['bike','scooter'] as const) {
        const bar = handlebar[kind]
        const seat = vehicleSpecs[kind].seat
        const offsetY = yuquan ? seat[1] - .78 : 0, offsetZ = yuquan ? seat[2] : 0
        host.position.set(0, offsetY, offsetZ)
        for (const steer of [-.51, 0, .51]) for (let i = 0; i < 8; i++) {
          const phase = Math.PI * i / 4
          if (rider) {
            rider.reset()
            rider.apply(phase, steer, kind)
          } else {
            hero.pose(kind === 'bike' ? 'ride' : kind, i / 10, 1, { pedalAngle: phase + Math.PI, barAngle: steer })
            source.sync()
          }
          rig.animate(1 / 60, { kind, phase, steer, offsetY, offsetZ })
          world.updateMatrixWorld(true)
          const support = model.getObjectByName('CampusGuestFootrests')
          assert.equal(support instanceof InstancedMesh, rig.mini)
          for (const side of [-1, 1]) {
            const limb = side > 0 ? rig.left : rig.right
            const palm = world.worldToLocal(limb.hand.localToWorld(limb.palm!.clone()))
            const sole = world.worldToLocal(limb.foot.localToWorld(limb.sole!.clone()))
            const c = Math.cos(steer), s = Math.sin(steer), x = side * bar.gripX
            const hand = new Vector3(c * x + s * bar.gripZ, bar.gripY, bar.pivot + c * bar.gripZ - s * x)
            if (rig.mini) hand.set(hand.x * .8, hand.y + .032, hand.z - .19)
            const wanted = new Vector3(side * .112, rig.mini ? .492 : .317, rig.mini ? .116 : .215)
            if (kind === 'bike') {
              const r = side * (rig.mini ? .095 : crank.radius)
              wanted.set(side * crank.pedalX, (rig.mini ? .63 : crank.y + .013) - r * Math.cos(phase), crank.z - r * Math.sin(phase))
            }
            const label = name + '/' + kind + ' phase ' + i + ' turn ' + steer
            assert.ok(palm.distanceTo(hand) < .006, label + ' palm ' + palm.distanceTo(hand))
            assert.ok(sole.distanceTo(wanted) < .006, label + ' sole ' + sole.distanceTo(wanted))
          }
        }
      }
    }
    rig.sync()
    assert.equal(model.getObjectByName('CampusGuestFootrests'), undefined)
    rig.dispose()
    hero.dispose()
  }
})

test('插画角色穿甲时的启动器贴合真实衣面，恢复和卸下后能取回原驱动', async t => {
  imageStubs(t)
  t.mock.method(GLTFLoader.prototype, 'loadAsync', (path: string) => load(path.split('/')[1]))
  for (const [index, name] of guestFiles.entries()) {
    if (index < 9) continue
    const { scene: driver } = await load('student')
    const host = new Group().add(driver)
    const portrait = guestTemplate(index)
    const hero = createPerson(0, true, 0, {look: 3, face: portrait.base, portrait})
    const source = bindStudentPose(driver, hero.controls)
    assert.ok(await prepareGuest(index))
    equipGuest(host, driver, portrait)
    const rig = guestRigOf(host)
    const mesh = host.getObjectByName(name + '-body')
    assert.ok(rig && mesh instanceof SkinnedMesh && !driver.visible)
    hero.pose('idle', .27)
    source.sync()
    syncGuest(host)
    host.updateMatrixWorld(true)
    const size = armorSize(host, 0, hero.controls)
    assert.ok(rig.mini ? size.y === .75 : size.y > .84 && size.y < .9)
    const tap = new ChestTap(), before = point(rig.right.hand)
    const core = tap.update(host, .13, hero.controls)
    let front = -Infinity
    const v = new Vector3()
    for (let j = 0; j < mesh.geometry.attributes.position.count; j++) {
      mesh.getVertexPosition(j, v)
      if (Math.abs(v.x - core.x) < .046 && Math.abs(v.y - core.y) < .05) front = Math.max(front, v.z)
    }
    assert.ok(core.z - front > -.004 && core.z - front < .018, name + ' garment ' + (core.z - front))
    source.sync()
    syncGuest(host)
    assert.ok(rig.right.hand.localToWorld(rig.right.palm!.clone()).distanceTo(core) < .046)
    tap.restore()
    source.sync()
    syncGuest(host)
    assert.ok(point(rig.right.hand).distanceTo(before) < 1e-6)
    removeGuest(host)
    assert.ok(driver.visible && !guestRigOf(host))
    hero.dispose()
  }
})

test('六套插画角色在舟山双手握桨，水线、驾驶骨架和离艇后的脚下不变', async t => {
  imageStubs(t)
  for (const [index, name] of guestFiles.entries()) {
    if (index < 9) continue
    const { scene: driver, animations } = await load('student')
    const { scene: model } = await load(name)
    const host = new Group().add(driver, model), world = new Group().add(host)
    host.position.set(213, .072, 199)
    host.rotation.y = .87
    driver.scale.setScalar(.98)
    const mixer = new AnimationMixer(driver)
    mixer.clipAction(animations.find(c => c.name === 'idle')!).play()
    mixer.update(.25)
    const rig = bindGuestRig(model, driver)
    const paddler = createPaddler(host, world)
    const paddle = world.getObjectByName('双叶桨')!
    const head = driver.getObjectByName('head')!
    const original = head.quaternion.clone()
    for (const steer of [-1, 1]) for (let frame = 0; frame < 24; frame++) {
      paddler.reset()
      const boat = { phase: Math.PI * frame / 12, effort: frame ? 1 : 0, steer }
      paddler.apply(boat, false, rig.mini)
      rig.animate(1 / 60)
      paddler.fitGuest(rig)
      assert.notDeepEqual(head.quaternion.toArray(), original.toArray())
      for (const side of [-1, 1]) {
        const arm = side > 0 ? rig.left : rig.right
        const hand = paddle.worldToLocal(arm.hand.localToWorld(arm.palm!.clone()))
        assert.ok(Math.hypot(hand.y, hand.z) < .006 && side * hand.x > .16, name + ' grip ' + hand.toArray())
        const end = paddle.localToWorld(new Vector3(side * 1.16, 0, 0))
        assert.ok(end.distanceTo(host.localToWorld(paddleTip(new Vector3(), boat, side))) < 1e-6)
        if (rig.mini) {
          const sole = host.worldToLocal(arm.foot.localToWorld(arm.sole!.clone()))
          assert.ok(Math.abs(sole.y - .225) < .004)
        }
      }
    }
    const seat = world.getObjectByName('皮划艇增高垫')
    assert.equal(!!seat?.visible, rig.mini)
    paddler.reset()
    assert.ok(!seat?.visible && !paddle.visible && head.quaternion.equals(original))
    rig.dispose()
  }
})

test('两套投篮动作均贴合六套插画角色，第一人称与投出后的空中轨迹不依赖模型', async t => {
  imageStubs(t)
  t.mock.method(GLTFLoader.prototype, 'loadAsync', (path: string) => load(path.split('/')[1]))
  for (const [index, name] of guestFiles.entries()) {
    if (index < 9) continue
    const portrait = guestTemplate(index)
    assert.ok(await prepareGuest(index))
    for (const yuquan of [true, false]) {
      const { scene: driver, animations } = await load('student')
      const host = new Group().add(driver)
      host.position.set(126, 2.6, -58)
      host.rotation.y = .83
      const hero = createPerson(0, true, 0, {look: 3, face: portrait.base, portrait})
      const source = bindStudentPose(driver, hero.controls), shooter = createShootingPose(host)
      const mixer = new AnimationMixer(driver)
      if (!yuquan) {
        driver.scale.setScalar(.98)
        mixer.clipAction(animations.find(c => c.name === 'idle')!).play()
      }
      equipGuest(host, driver, portrait)
      const rig = guestRigOf(host)!
      const radius = yuquan ? .121 : .119
      const fit = createBallGrip(radius)
      for (let step = -2; step <= 6; step++) {
        const p = { bounce: step === -2 ? 0 : 1, raise: step < 0 ? 0 : 1, extend: Math.max(0, step / 6), weight: 1 }
        if (yuquan) {
          hero.pose('hoop', 1.1, p.raise, p.extend)
          source.sync()
        } else {
          shooter.reset()
          mixer.update(.023)
          shooter.apply(p)
        }
        rig.animate(1 / 60)
        const target = gripPoint(new Vector3(), p, host.position, Math.PI - host.rotation.y)
        const physical = target.clone()
        const offset = fit.hold(host, physical, yuquan ? undefined : p)
        assert.ok(target.equals(physical))
        target.add(offset)
        if (!yuquan && !p.bounce) {
          assert.ok(Math.abs(target.y - host.position.y - radius) < .001)
          continue
        }
        for (const arm of yuquan || p.raise ? [rig.left, rig.right] : [rig.right]) {
          const gap = arm.hand.localToWorld(arm.palm!.clone()).distanceTo(target) - radius
          assert.ok(Math.abs(gap) < .006, name + ' palm ' + gap)
        }
        assert.ok(target.distanceTo(rig.faceCenter(new Vector3())) > radius + .02)
        assert.ok(fit.release(0).equals(offset) && fit.release(.37).length() === 0)
      }
      host.visible = false
      assert.equal(fit.hold(host, new Vector3()).length(), 0)
      removeGuest(host)
      hero.dispose()
    }
  }
})

test('玉泉纸翼转弯、俯冲与换装后仍从同一翼梁连到当前角色的双掌', async t => {
  imageStubs(t)
  t.mock.method(GLTFLoader.prototype, 'loadAsync', (path: string) => load(path.split('/')[1]))
  const { mesh, fit } = createGliderHarness()
  const wing = new Group(), matrix = new Matrix4()
  const world = new Group().add(wing, mesh)
  const at = (index: number, y = 0) => {
    mesh.getMatrixAt(index, matrix)
    return mesh.localToWorld(new Vector3(0, y, 0).applyMatrix4(matrix))
  }
  for (const index of [0, 3, 10, -1]) {
    const hero = createPerson(0, true, 0), host = hero.root
    const { scene: driver } = await load('student')
    const source = bindStudentPose(driver, hero.controls)
    if (index >= 0) {
      assert.ok(await prepareGuest(index))
      host.add(driver)
      equipGuest(host, driver, guestTemplate(index))
    }
    world.add(host)
    for (const turn of [-.61, 0, .61]) {
      hero.pose('glide', .8 + turn)
      source.sync()
      syncGuest(host)
      host.position.set(215, 40.076, -208)
      host.rotation.set(0, .8, -.75 * turn)
      wing.position.set(215, 42.11, -208)
      wing.rotation.set(-turn * .65, .8, -turn, 'YXZ')
      fit(hero, wing)
      for (const side of [-1, 1]) {
        const key = side < 0 ? 'right' : 'left'
        const arm = guestRigOf(host)?.[key]
        const palm = arm ? arm.hand.localToWorld(arm.palm.clone())
          : hero.controls[key].wrist.localToWorld(new Vector3(0, -.074, .012))
        const start = side < 0 ? 0 : mesh.count / 2
        assert.ok(at(start + 6).distanceTo(palm) < .001)
        assert.ok(at(start, -.5).distanceTo(wing.localToWorld(new Vector3(side * 1.16, .134, -.298))) < .001)
      }
    }
    removeGuest(host)
    world.remove(host)
    hero.dispose()
  }
})
