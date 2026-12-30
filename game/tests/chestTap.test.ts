import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { Group, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { createPerson } from '../areas/yuquan/src/art/people/people'
import { equipHazumi, prepareHazumi, removeHazumi } from '../engine/avatar/hazumi'
import { createWalker } from '../engine/avatar/walker.js'
import { ChestTap } from '../engine/flight/chestTap'
import { animeTemplate, hazumiTemplate, naturalTemplate } from '../platform/identity'

test('玉泉拍胸跟随角色身材、朝向和缩放，停留后松手，重复播放与中断均无漂移', () => {
  const tap = new ChestTap()
  const profiles = [animeTemplate(0), animeTemplate(1), naturalTemplate(0), naturalTemplate(1), hazumiTemplate()]
  for (const profile of profiles) {
    const hero = createPerson(0, true, 0, {look: 3, face: profile.base, portrait: profile})
    const { root, controls } = hero
    root.position.set(73, 5, -72)
    root.rotation.y = 1.4
    root.scale.setScalar(.95)
    hero.pose('idle', .35)
    const { arm, elbow, wrist, fingers } = controls.right
    const joints = [arm, elbow, wrist, fingers, controls.left.arm]
    const snapshot = () => joints.map(bone => bone.quaternion.toArray())
    const original = snapshot()
    const sample = (t: number) => {
      const center = tap.update(root, t, controls)
      const palm = root.worldToLocal(wrist.localToWorld(new Vector3(0, -.066, 0)))
      return palm.sub(center)
    }
    const hovering = sample(.095)
    const contact = sample(.125)
    assert.ok(contact.length() < .04)
    assert.ok(hovering.z > contact.z + .06)
    assert.ok(sample(.145).distanceTo(contact) < 1e-8)
    assert.ok(sample(.17).z > contact.z + .06)
    for (let i = 0; i < 5; i++) assert.ok(sample(.125).distanceTo(contact) < 1e-8)
    tap.restore()
    assert.deepEqual(snapshot(), original)
    sample(.2)
    sample(.245)
    assert.deepEqual(snapshot(), original)
    hero.dispose()
  }
})

test('漫游原始 GLB 与羽澄的短臂骨架都能拍到胸口，松手后恢复基础姿势', async t => {
  // Keep GLB parsing, skinning and the clip mixer real. Skip image decoding.
  for (const [key, value] of Object.entries({ self: globalThis, createImageBitmap: async () => ({}) })) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { value, configurable: true })
    t.after(() => {
      if (old) Object.defineProperty(globalThis, key, old)
      else Reflect.deleteProperty(globalThis, key)
    })
  }
  t.mock.method(GLTFLoader.prototype, 'loadAsync', function (this: GLTFLoader, path: string) {
    const model = readFileSync(new URL((path.startsWith('expansions/') ? '../' : '../assets/') + path, import.meta.url))
    return this.parseAsync(Uint8Array.from(model).buffer, '')
  })
  const walker = createWalker(new Group(), undefined)
  const [loaded] = await Promise.all([prepareHazumi(), walker.ready])
  assert.equal(loaded, true)
  const { root } = walker
  const tap = new ChestTap()
  const source = root.getObjectByName('casual-walker')!.parent!
  const idle = () => walker.update(0, 0, .6, false, null, null, null, null, null)
  for (const courier of [false, true]) {
    if (courier) equipHazumi(source, hazumiTemplate())
    idle()
    const hand = root.getObjectByName(courier ? 'HazumiJoint4' : 'hand_R')!
    const palm = () => root.worldToLocal(hand.localToWorld(
      courier ? new Vector3(-.215, .826, -.005) : new Vector3(0, .066, 0),
    ))
    const rest = palm()
    const center = tap.update(root, .13)
    assert.ok(palm().distanceTo(center) < .04)
    assert.ok(palm().y > rest.y + .25)
    tap.restore()
    idle()
    assert.ok(palm().distanceTo(rest) < 1e-7)
  }
  removeHazumi(source)
})
