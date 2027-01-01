import assert from 'node:assert/strict'
import test from 'node:test'
import { Group, TextureLoader } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { prepareCampusHeads } from '../engine/avatar/appearance.js'
import { wearFace } from '../engine/avatar/faces.js'

test('人像加载失败允许进入校园，替换角色时不会叠加临时面孔', async t => {
  const requests:string[]=[]
  const offline = async (path:string) => { requests.push(path);throw Error('offline') }
  t.mock.method(TextureLoader.prototype, 'loadAsync', offline)
  t.mock.method(GLTFLoader.prototype, 'loadAsync', offline)
  t.mock.method(console, 'warn', () => {})
  await prepareCampusHeads(null)
  assert.ok(requests.some(path=>path.endsWith('heads.glb')))
  assert.ok(!requests.some(path=>/studies\.glb|portrait-atlas\.png|scholar-head\.glb/.test(path)))
  const actor = new Group(), head = new Group()
  actor.add(head)
  wearFace(actor, head, 0)
  wearFace(actor, head, 1)
  assert.ok(head.getObjectByName('FallbackFace'))
  assert.equal(head.children.length, 1)
})
