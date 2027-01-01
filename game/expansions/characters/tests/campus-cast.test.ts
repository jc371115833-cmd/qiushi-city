import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { InstancedMesh, Matrix4, Object3D, SkinnedMesh, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { guestFiles } from '../../../platform/identity'
import { bindDrape } from '../drape'
import { cycleContacts } from '../cycle'

test('主题造型的 GLB 自含材质，眼睑独立，顶点法线与骨骼权重有效', async () => {
  const ids = ['deepseek', 'chatgpt', 'claude'].flatMap(id => [id, id + '-mini'])
  assert.deepEqual(guestFiles.slice(9, 15), ids)
  for (const id of ids) {
    const data = readFileSync(new URL('../../' + id + '/' + id + '.glb', import.meta.url))
    const { scene, parser } = await new GLTFLoader().parseAsync(Uint8Array.from(data).buffer, '')
    assert.equal(parser.json.images, undefined)
    assert.equal(parser.json.buffers.length, 1)
    assert.equal(parser.json.buffers[0].uri, undefined)
    const meshes = scene.children.filter((node): node is SkinnedMesh => node instanceof SkinnedMesh)
    assert.equal(meshes.length, 2)
    const v = new Vector3()
    for (const mesh of meshes) {
      const { normal, skinIndex, skinWeight } = mesh.geometry.attributes
      for (let i = 0; i < normal.count; i++) {
        assert.ok(Math.abs(v.fromBufferAttribute(normal, i).lengthSq() - 1) < 1e-5, id + ' normal ' + i)
        let sum = 0
        for (let j = 0; j < 4; j++) {
          const w = skinWeight.getComponent(i, j), index = skinIndex.getComponent(i, j)
          assert.ok(w ? index < mesh.skeleton.bones.length : index === 0)
          sum += w
        }
        assert.ok(Math.abs(sum - 1) < 1e-6)
      }
    }
    const eyes = meshes.find(mesh => mesh.morphTargetDictionary)
    assert.ok(eyes)
    const targets = eyes.geometry.morphAttributes.position
    assert.ok(targets && targets.length === 2)
    const [left, right] = targets
    let openingL = 0, openingR = 0
    for (let i = 0; i < left.count; i++) {
      const l = left.getY(i), r = right.getY(i)
      assert.ok(l === 0 || r === 0, id + ' both lids control one point')
      openingL = Math.max(openingL, l)
      openingR = Math.max(openingR, r)
    }
    assert.ok(openingL > .005 && openingR > .005)
  }
})

test('衣摆、发带和背包挂件切换动作后回到原位，不受暂停和重复预览影响', () => {
  const hips = new Object3D(), l = new Object3D(), r = new Object3D()
  assert.equal(bindDrape(hips, l, r), undefined)
  const joints = ['pleat_front_l', 'pleat_front_r', 'pleat_back_l', 'pleat_back_r', 'ribbon', 'charm']
    .map(name => Object.assign(new Object3D(), { name }))
  hips.add(...joints)
  const update = bindDrape(hips, l, r)
  assert.ok(update)
  const pose = (a: number, b: number) => {
    l.rotation.x = -a
    r.rotation.x = -b
    update()
    return joints.map(joint => joint.quaternion.toArray())
  }
  const idle = pose(0, 0)
  const run = pose(.8, -.32)
  assert.ok(joints[0].rotation.x < joints[1].rotation.x)
  assert.ok(joints[4].rotation.y > 0 && joints[5].rotation.z > 0)
  pose(-.32, .8)
  assert.ok(joints[0].rotation.x > joints[1].rotation.x)
  assert.ok(joints[4].rotation.y < 0 && joints[5].rotation.z < 0)
  pose(1.3, 1.3)
  assert.equal(joints[0].rotation.x, joints[1].rotation.x)
  assert.deepEqual(pose(.8, -.32), run)
  assert.deepEqual(pose(0, 0), idle)
})

test('长裙上车收起下摆，暂停不累积形变，下车恢复长度', () => {
  const hips = new Object3D(), thighs = [new Object3D(), new Object3D()]
  hips.userData.hemStyle = 'train'
  const hems: Object3D[] = []
  const joint = (name: string) => Object.assign(new Object3D(), { name })
  for (const [i, side] of ['l', 'r'].entries()) {
    thighs[i].add(joint('calf_' + side))
    for (const panel of ['front_', 'back_']) {
      const hem = joint('hem_' + panel + side)
      hems.push(hem)
      hips.add(joint('pleat_' + panel + side).add(hem))
    }
  }
  const pose = bindDrape(hips, thighs[0], thighs[1])!
  for (const thigh of thighs) thigh.rotation.x = -1.25
  pose()
  const gathered = hems.map(h => h.scale.y)
  assert.ok(gathered.every(scale => scale > .5 && scale < .75))
  pose()
  assert.deepEqual(hems.map(h => h.scale.y), gathered)
  for (const thigh of thighs) thigh.rotation.x = 0
  pose()
  assert.ok(hems.every(h => h.scale.equals(new Vector3(1, 1, 1))))
})

test('按腿长适配的车把和脚踏贴合目标，换车与离车不留下支架', () => {
  for (const inseam of [.284, .571, .83]) {
    const model = new Object3D()
    const world = new Object3D().add(model)
    world.rotation.set(.1, -1.16, .15)
    world.position.set(3, 17, 5)
    model.position.set(.03, .15, -.12)
    const mini = inseam < .7
    const kit = cycleContacts(model, mini, inseam)
    for (const kind of ['scooter', 'bike']) {
      const targets = kit.apply({ kind, phase: 1.3, steer: -.53, offsetY: .14, offsetZ: -.1 })!
      const mesh = model.getObjectByName('CampusGuestFootrests')
      assert.ok(mesh instanceof InstancedMesh)
      assert.equal(mesh.count, mini ? 12 : 6)
      for (const [side, goal] of [targets.left, targets.right].entries()) {
        const center = (n: number, y = 0) => {
          const matrix = new Matrix4()
          mesh.getMatrixAt(side * mesh.count / 2 + n, matrix)
          const point = new Vector3().setFromMatrixPosition(matrix)
          point.y += y
          return mesh.localToWorld(point)
        }
        assert.ok(center(1).distanceTo(goal.palm) < 1e-5)
        if (mini) assert.ok(center(4, .013).distanceTo(goal.sole) < 1e-5)
      }
      assert.equal(kit.apply({ kind: 'board', phase: 0, steer: 0 }), undefined)
      assert.equal(model.children.length, 0)
    }
    kit.dispose()
  }
})
