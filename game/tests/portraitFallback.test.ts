import assert from 'node:assert/strict'
import test from 'node:test'
import { Group, TextureLoader } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { prepareCampusPortraits } from '../engine/avatar/appearance.js'
import { wearFace } from '../engine/avatar/faces.js'

test('人像加载失败允许进入校园，替换角色时不会叠加临时面孔', async t => {
  const offline = async () => { throw Error('offline') }
  t.mock.method(TextureLoader.prototype, 'loadAsync', offline)
  t.mock.method(GLTFLoader.prototype, 'loadAsync', offline)
  t.mock.method(console, 'warn', () => {})
  await prepareCampusPortraits(false)
  const actor = new Group(), head = new Group()
  actor.add(head)
  wearFace(actor, head, 0)
  wearFace(actor, head, 1)
  assert.ok(head.getObjectByName('FallbackFace'))
  assert.equal(head.children.length, 1)
})
