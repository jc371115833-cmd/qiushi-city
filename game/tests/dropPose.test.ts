import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { Group, Vector3, type Object3D } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { createPerson } from '../areas/yuquan/src/art/people/people'
import { equipHazumi, prepareHazumi, removeHazumi } from '../engine/avatar/hazumi'
import { createWalker } from '../engine/avatar/walker.js'
import { DropPose } from '../engine/flight/dropPose'
import { animeTemplate, hazumiTemplate, naturalTemplate } from '../platform/identity'

const point = (root: Object3D, bone: Object3D) => root.worldToLocal(bone.getWorldPosition(new Vector3()))

test('玉泉五名角色下坠时双手上扬、双膝错开，收臂和中断都能完整恢复', () => {
  const drop = new DropPose()
  for (const profile of [animeTemplate(0), animeTemplate(1), naturalTemplate(0), naturalTemplate(1), hazumiTemplate()]) {
    const hero = createPerson(0, true, 0, {look: 3, face: profile.base, portrait: profile})
    const { root, controls } = hero
    root.position.set(13, 35, -52)
    root.rotation.y = 1.3
    root.scale.setScalar(.95)
    hero.pose('idle', .35)
    const { right, left, spine } = controls
    const joints = [root, spine, ...Object.values(right), ...Object.values(left)]
    const snapshot = () => joints.map(bone => [bone.position.toArray(), bone.quaternion.toArray()])
    const original = snapshot()
    const handHeight = () => point(root, right.wrist).y
    const idle = handHeight()
    drop.update(root, .4, .5, controls)
    const halfway = handHeight()
    for (let frame = 0; frame < 40; frame++) {
      drop.update(root, frame / 10, 1, controls)
      for (const limb of [right, left]) {
        const wrist = point(root, limb.wrist)
        const shoulder = point(root, limb.arm)
        assert.ok(wrist.y > shoulder.y)
        assert.ok(Math.abs(wrist.x - shoulder.x) > .32)
        assert.ok(point(root, limb.knee).z > point(root, limb.ankle).z)
      }
      assert.ok(point(root, right.knee).z > point(root, left.knee).z + .05)
    }
    assert.ok(idle < halfway && halfway < handHeight())
    drop.update(root, 4, 0, controls)
    assert.deepEqual(snapshot(), original)
    drop.update(root, 5, .67, controls)
    drop.restore()
    assert.deepEqual(snapshot(), original)
    hero.dispose()
  }
})

test('漫游下坠同步原始 GLB 和羽澄的短臂骨架，恢复后无残留动作', async t => {
  // Load the actual rig and animation, skipping browser image decoding.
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
  const drop = new DropPose()
  const source = root.getObjectByName('casual-walker')!.parent!
  for (const courier of [false, true]) {
    if (courier) equipHazumi(source, hazumiTemplate())
    walker.update(0, 0, .6, false, null, null, null, null, null)
    const hand = root.getObjectByName(courier ? 'HazumiJoint4' : 'hand_R')!
    const palm = () => root.worldToLocal(hand.localToWorld(
      courier ? new Vector3(-.215, .826, -.005) : new Vector3(0, .066, 0),
    ))
    const rest = palm()
    drop.update(root, .3, 1)
    assert.ok(palm().y > rest.y + .43)
    assert.ok(palm().x < rest.x - .28)
    const joint = (name: string) => point(root, root.getObjectByName(name)!)
    assert.ok(joint('calf_R').z > joint('calf_L').z + .10)
    drop.restore()
    assert.ok(palm().distanceTo(rest) < 1e-7)
  }
  removeHazumi(source)
})
