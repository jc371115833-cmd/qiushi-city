import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { DefaultLoadingManager, SkinnedMesh } from 'three'
import { loadStudentModel } from '../engine/avatar/studentModel'

test('基础人像只重试一次，失败可重开，停滞传输会中止且所有角色共用同一次恢复', async t => {
  const globals = {
    location: new URL('https://campus.example/game/'),
    self: globalThis, createImageBitmap: async () => ({}),
  }
  for (const [name, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, name)
    Object.defineProperty(globalThis, name, { value, configurable: true })
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, name, previous)
      else Reflect.deleteProperty(globalThis, name)
    })
  }
  const requests: RequestInit[] = []
  const original = globalThis.fetch
  const errors = t.mock.method(DefaultLoadingManager, 'itemError')
  const starts = t.mock.method(DefaultLoadingManager, 'itemStart')
  const ends = t.mock.method(DefaultLoadingManager, 'itemEnd')
  t.mock.timers.enable({ apis: ['setTimeout'] })
  t.mock.method(globalThis, 'fetch', async (url: string, options: RequestInit) => {
    if (url !== 'character/student.glb') return original(url, options) // embedded texture blobs
    requests.push(options)
    switch (requests.length) {
      case 1: return new Response(null, { status: 503 })
      case 2: return new Response('<html>not found</html>')
      case 3: return new Promise<never>((_, reject) => {
        options.signal!.addEventListener('abort', () => reject(options.signal!.reason))
      })
      default: return new Response(Uint8Array.from(readFileSync(new URL('../assets/character/student.glb', import.meta.url))))
    }
  })
  await assert.rejects(loadStudentModel(), /Incomplete student model/)
  assert.equal(requests.length, 2)
  const pending = loadStudentModel()
  assert.equal(loadStudentModel(), pending)
  t.mock.timers.tick(7000)
  assert.equal(requests[2].signal?.aborted, true)
  const { create } = await pending
  const first = create().getObjectByName('casual-walker')
  const second = create().getObjectByName('casual-walker')
  assert.ok(first instanceof SkinnedMesh && second instanceof SkinnedMesh)
  assert.notEqual(first.skeleton, second.skeleton)
  assert.equal(loadStudentModel(), pending)
  assert.deepEqual(requests.map(r => r.cache), ['default', 'reload', 'default', 'reload'])
  t.mock.timers.tick(90000)
  assert.equal(requests[3].signal?.aborted, false)
  assert.equal(starts.mock.callCount(), 2)
  assert.equal(ends.mock.callCount(), 2)
  assert.equal(errors.mock.callCount(), 0)
})
