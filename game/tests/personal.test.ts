import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { AnimationClip, AnimationMixer, Group, Mesh, SkinnedMesh, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { createCyclist } from '../engine/avatar/cycling.js'
import { MODEL_SCALE } from '../engine/avatar/walker.js'
import { handlebar, wheelRadius } from '../engine/vehicles/cycleFit'
import { makePersonal } from '../engine/vehicles/personal'

const kinds = ['bike', 'scooter', 'board'] as const
test('三类个人载具复用车身，转向、车轮和脚踏相位相互独立', () => {
  for (const kind of kinds) {
    const moving = makePersonal(kind), parked = makePersonal(kind)
    const body = moving.root.getObjectByName('body'), other = parked.root.getObjectByName('body')
    assert.ok(body instanceof Mesh && other instanceof Mesh && body.geometry === other.geometry)
    moving.update(1.3, -.35, 1)
    const axles = moving.root.getObjectsByProperty('name', 'axle')
    assert.equal(axles.length, kind === 'board' ? 4 : 2)
    for (const wheel of axles) {
      assert.equal(wheel.position.y, wheelRadius[kind])
      assert.equal(wheel.rotation.x, 1.3)
    }
    assert.equal(parked.root.getObjectByName('axle')!.rotation.x, 0)
    if (kind !== 'board') assert.equal(moving.root.getObjectByName('steer')!.rotation.y, -.35)
    const pedals = moving.root.getObjectsByProperty('name', 'pedal')
    assert.equal(pedals.length, kind === 'bike' ? 2 : 0)
    for (const pedal of pedals) assert.equal(pedal.rotation.x + pedal.parent!.rotation.x, 0)
  }
})

test('实物尺寸骨架在转向、踩踏和换车时保持鞋底与腕部对齐，下车恢复站姿', async t => {
  for (const [name, value] of Object.entries({ self: globalThis, createImageBitmap: async () => ({}) })) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, name)
    Object.defineProperty(globalThis, name, { value, configurable: true })
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, name, previous)
      else Reflect.deleteProperty(globalThis, name)
    })
  }
  const bytes = await readFile(new URL('../assets/character/student.glb', import.meta.url))
  const { scene, animations } = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '')
  scene.scale.setScalar(MODEL_SCALE)
  const root = new Group().add(scene), mixer = new AnimationMixer(scene)
  mixer.clipAction(AnimationClip.findByName(animations, 'idle')!).play()
  mixer.update(0)
  const pose = createCyclist(root), skin = scene.getObjectByName('casual-walker')
  assert.ok(skin instanceof SkinnedMesh)
  const point = (name: string) => scene.getObjectByName(name)!.getWorldPosition(new Vector3())
  const initial = [point('hips'), point('hand_R'), point('foot_L')]
  for (const kind of kinds) {
    const vehicle = makePersonal(kind)
    for (const steer of [-.4, 0, .4]) for (let i = 0; i < (kind === 'bike' ? 24 : 1); i++) {
      const phase = i * Math.PI / 12
      vehicle.update(i, steer, phase)
      pose.apply(phase, steer, kind)
      root.updateMatrixWorld(true)
      for (const side of [-1, 1]) {
        const suffix = side > 0 ? '_L' : '_R'
        const soles = (skin.userData.soles[suffix] as number[]).map(
          id => skin.localToWorld(skin.getVertexPosition(id, new Vector3())))
        const pedal = vehicle.root.getObjectsByProperty('name', 'pedal')
          .find(p => p.position.x * side > 0)?.getWorldPosition(new Vector3())
        const support = pedal ? pedal.y + .013 : kind === 'board' ? .108 : .317
        const contact = soles.filter(v => !pedal || Math.abs(v.z - pedal.z) < .055)
        assert.ok(Math.abs(Math.min(...contact.map(v => v.y)) - support) < .005, kind)
        if (kind === 'board') {
          assert.ok(point('foot' + suffix).z * side > .14)
        } else {
          const bar = handlebar[kind]
          const wrist = vehicle.root.getObjectByName('steer')!.localToWorld(
            new Vector3(side * bar.gripX, bar.gripY + .04, bar.gripZ - .072))
          assert.ok(point('hand' + suffix).distanceTo(wrist) < .005, kind)
        }
      }
    }
  }
  pose.reset()
  for (const [i, name] of ['hips', 'hand_R', 'foot_L'].entries()) {
    assert.ok(point(name).distanceTo(initial[i]) < 1e-6)
  }
})

test('同款单车按车漆复用，换校不覆盖明黄和青蓝车架', () => {
  const geometry = (paint: number) => makePersonal('bike', paint).root.getObjectsByProperty('isMesh', true)
    .map(obj => (obj as Mesh).geometry)
  const yellow = geometry(0xf3b21a), teal = geometry(0x13acba)
  assert.ok(yellow.length && yellow[0] !== teal[0])
  assert.equal(yellow[0], geometry(0xf3b21a)[0])
})
