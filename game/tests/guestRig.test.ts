import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { AnimationMixer, Box3, Group, SkinnedMesh, Vector3, type Object3D } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { createPerson } from '../areas/yuquan/src/art/people/people'
import { bindGuestRig } from '../expansions/characters/index'
import { bindStudentPose } from '../engine/avatar/pose'
import { DropPose } from '../engine/flight/dropPose'
import { guestFiles, guestTemplate } from '../platform/identity'

const point = (bone: Object3D) => bone.getWorldPosition(new Vector3())
const load = (file: string) => {
  const data = readFileSync(new URL(file === 'student' ? '../assets/character/student.glb' : '../expansions/' + file + '/' + file + '.glb', import.meta.url))
  return new GLTFLoader().parseAsync(Uint8Array.from(data).buffer, '')
}

test('九套服装在玉泉动作与漫游骨架上保持原始身高、鞋底接地和左右手方向', async t => {
  // Parse actual skins and animation keys, skipping only bitmap decoding.
  for (const [key, value] of Object.entries({ self: globalThis, createImageBitmap: async () => ({}) })) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { value, configurable: true })
    t.after(() => {
      if (old) Object.defineProperty(globalThis, key, old)
      else Reflect.deleteProperty(globalThis, key)
    })
  }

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
    assert.ok(face.y < box.max.y && face.y > box.max.y - .25)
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
    assert.ok(right.x < -.48 && left.x > .48, name + ' arm spread')
    drop.restore()
    rig.sync()
    assert.ok(wrist.distanceTo(point(rig.right.hand)) < 1e-6)
    assert.deepEqual(lengths(), reference)
    hero.dispose()
  }
  assert.ok(Math.max(...heights) - Math.min(...heights) > .2)
})
