import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test, { type TestContext } from 'node:test'
import { Group, Mesh, type Object3D, PerspectiveCamera, Scene, SkinnedMesh, Texture, TextureLoader, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { faces, looks, portraitPath, uniforms } from '../engine/avatar/wardrobe.js'
import { openProfile, PROFILE_KEY } from '../gameplay/profile'
import { actors } from '../areas/zhijiang/src/actors'
import { Game } from '../areas/zhijiang/src/game'
import { restore } from '../areas/zhijiang/src/journal'
import { complexions, measurements, preset, sculptPoint } from '../platform/identity'
import { dress } from '../engine/avatar/appearance.js'
import { loadPortraits } from '../engine/avatar/faces.js'
import { createCrowd, population } from '../gameplay/roaming/pedestrians.js'
import { createGait, createWalker, strideLength } from '../engine/avatar/walker.js'
import { loadStudent } from '../engine/avatar/student'
import { editPortrait } from '../platform/faceFit'
import { PlayerVisual } from '../areas/yuquan/src/art/people/playerVisual'
import type { PersonMode } from '../areas/yuquan/src/art/people/people'
import { trayItem } from '../areas/yuquan/src/art/dining/mealTray'
import { outfits } from '../areas/yuquan/src/content'

function artwork(t: TestContext) {
  // Only image decoding and canvas painting are stubbed. Both GLBs, skinning
  // attributes, morph targets and the game's actual pose code run in Node.
  const brush = new Proxy({}, { get: () => () => {} })
  const globals = {
    self: globalThis,
    createImageBitmap: async () => ({}),
    Path2D: class {},
    document: { createElement: () => ({ getContext: () => brush }) },
  }
  for (const [name, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, name)
    Object.defineProperty(globalThis, name, { value, configurable: true })
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, name, previous)
      else Reflect.deleteProperty(globalThis, name)
    })
  }
  const read = (path: string) => readFileSync(new URL('../assets/' + path, import.meta.url))
  t.mock.method(TextureLoader.prototype, 'loadAsync', async (path: string) => {
    assert.ok(read(path).length > 1000)
    return new Texture()
  })
  return t.mock.method(GLTFLoader.prototype, 'loadAsync', function (this: GLTFLoader, path: string) {
    return this.parseAsync(Uint8Array.from(read(path)).buffer, '')
  })
}

test('原有造型和玉泉八套衣服编号不冲突，十一套衣服都能预览四张脸', () => {
  assert.deepEqual(looks.map(x => x.name), ['晴海', '松风', '落樱', ...outfits])
  assert.deepEqual(faces.map(x => x.name), ['清朗', '砚川', '知夏', '沐晴'])
  assert.equal(new Set(looks.map(x => x.id)).size, 11)
  assert.equal(new Set(faces.map(x => x.id)).size, 4)
  assert.equal(looks[3].id, 'qiushi-blue')
  assert.equal(looks[10].id, 'graduation')
  for (const i of looks.keys()) for (const j of faces.keys()) {
    const url = new URL('../assets/' + portraitPath(i, j), import.meta.url)
    assert.equal(readFileSync(url).readUInt16BE(0), 0xffd8)
  }
})

test('轻量画质和加载失败保留当前穿搭，加载中的换装也能生效', async t => {
  const avatar = new PlayerVisual()
  const warn = t.mock.method(console, 'warn', () => {})
  const model = t.mock.method(GLTFLoader.prototype, 'loadAsync', async () => { throw Error('offline') })
  t.mock.method(TextureLoader.prototype, 'loadAsync', async () => new Texture())
  assert.deepEqual([avatar.look, avatar.face], [3, 0])
  avatar.select(8, 2)
  await avatar.prepare(false)
  assert.equal(model.mock.callCount(), 0)
  const pending = avatar.prepare(true)
  avatar.select(10, 3)
  await pending
  assert.equal(warn.mock.callCount(), 1)
  const actor = avatar.create()
  assert.equal(actor.clothing.outer, uniforms[7].kit[0])
  assert.equal(actor.clothing.skin, parseInt(faces[3].tone.slice(1), 16))
  assert.ok(actor.body.layers.isEnabled(0))
  assert.equal(actor.root.getObjectByName('casual-walker'), undefined)
  assert.deepEqual([avatar.look, avatar.face], [10, 3])
  actor.dispose()
})

test('玉泉用真实学生骨架换脸、换装，合影角色与玩家互不干扰', async t => {
  const loader = artwork(t)
  const avatar = new PlayerVisual()
  const walker = createWalker(new Scene(), undefined)
  const pending = avatar.prepare(true)
  avatar.select(3, 2)
  await Promise.all([pending, walker.ready, loadStudent()])
  const player = avatar.create()
  const skin = player.root.getObjectByName('Skin')
  const body = player.root.getObjectByName('casual-walker')
  assert.ok(skin instanceof Mesh && body instanceof SkinnedMesh)
  const visitor = walker.root.getObjectByName('casual-walker')
  assert.ok(visitor instanceof SkinnedMesh)
  assert.notEqual(visitor.skeleton, body.skeleton)
  assert.notEqual(visitor.geometry, body.geometry)
  assert.equal(walker.root.getObjectByName('Skin'), undefined)
  assert.equal(skin.morphTargetDictionary?.smile, 1)
  assert.equal(player.clothing.outer, 0x1d61bf)
  const colors = new Set<string>()
  const heads = new Set()
  for (const look of looks.keys()) {
    avatar.select(look, look % 4)
    const actor = avatar.create()
    const shirt = actor.root.getObjectByName('casual-walker')
    const face = actor.root.getObjectByName('Skin')
    assert.ok(shirt instanceof SkinnedMesh && face instanceof Mesh)
    assert.notEqual(shirt.skeleton, body.skeleton)
    assert.equal(actor.root.getObjectsByProperty('name', 'Varsity').length, 1)
    assert.ok(shirt.geometry.attributes.color.array.every(Number.isFinite))
    const a = shirt.geometry.attributes.color
    // A neutral chest point below the yoke remains in the primary dye.
    const positions = shirt.geometry.attributes.position
    let nearest = Infinity, chest = 0
    for (let i = 0; i < a.count; i++) {
      const d = Math.hypot(positions.getX(i), positions.getY(i) - .2, positions.getZ(i) - .1)
      if (d < nearest) { nearest = d; chest = i }
    }
    colors.add([a.getX(chest), a.getY(chest), a.getZ(chest)].join(','))
    heads.add(face.geometry)
    actor.pose('wave', 1)
    assert.ok(face.morphTargetInfluences![1] > 0)
    assert.equal(skin.morphTargetInfluences![1], 0)
    actor.dispose()
  }
  assert.equal(colors.size, 11)
  assert.equal(heads.size, 4)
  await avatar.prepare(false)
  const low = avatar.create()
  assert.equal(low.root.getObjectByName('Skin'), undefined)
  low.dispose()
  await avatar.prepare(true)
  assert.equal(loader.mock.callCount(), 2)
  for (let i = 0; i < 50; i++) player.stride!(3.5, 1 / 60)
  player.stride!(0, 1 / 60, { kind: 'kick', time: .45 })
  player.pose('ride', .7)
  player.stride!(0, 1 / 60)
  player.root.updateMatrixWorld(true)
  player.root.traverse(o => assert.ok(o.matrixWorld.elements.every(Number.isFinite), o.name))
  player.dispose()
})

test('之江同脸型捏脸只更新玩家，动画期间不读档，恢复原脸时释放自定义网格', async t => {
  artwork(t)
  let reads = 0
  const store = new Map<string, string>()
  const profile = openProfile('zhijiang', key => {
    reads++
    return store.get(key) ?? null
  }, (key, value) => {
    store.set(key, value)
    return true
  })
  const scene = new Scene()
  const { animate, applyPortrait } = await actors(scene, new Game(restore(null)), profile)
  const heads = scene.getObjectsByProperty('name', 'Skin') as Mesh[]
  assert.ok(heads.length > 1)
  const original = heads.map(head => head.geometry)
  const start = reads
  for (let i = 0; i < 240; i++) animate(1 / 60, false, false)
  assert.equal(reads, start)

  assert.equal(profile.sculpt({ ...preset(profile.face), nose: 93, glasses: true }), 'ok')
  assert.deepEqual([...store.keys()], [PROFILE_KEY])
  const committed = reads
  applyPortrait()
  assert.equal(reads, committed)
  const changed = heads.filter((head, i) => head.geometry !== original[i])
  assert.equal(changed.length, 1)
  const [skin] = changed, custom = skin.geometry
  const glasses = skin.parent!.getObjectByName('Jewellery')!
  assert.equal(glasses.visible, true)
  assert.notDeepEqual(custom.attributes.position.array, original[heads.indexOf(skin)].attributes.position.array)
  applyPortrait()
  assert.equal(skin.geometry, custom)

  let released = 0
  custom.addEventListener('dispose', () => released++)
  assert.equal(profile.sculpt({ ...preset(profile.face), original: true }), 'ok')
  applyPortrait()
  assert.equal(released, 1)
  assert.equal(glasses.visible, false)
  heads.forEach((head, i) => assert.equal(head.geometry, original[i]))
})

test('捏脸跟随真实学生模型和轻量角色，换装不重置头部，切回预设不污染原网格', async t => {
  artwork(t)
  const avatar = new PlayerVisual()
  const portrait = { ...preset(1), hair: 2, dye: 3, skin: 4, glasses: true, nose: 90, eyes: 32 }
  avatar.select(3, 1)
  await avatar.prepare(true)
  const plain = avatar.create()
  const original = plain.root.getObjectByName('Skin')
  assert.ok(original instanceof Mesh)
  const neutral = original.geometry.getAttribute('position').array.slice()
  const revision = avatar.revision
  avatar.select(3, 1, portrait)
  avatar.select(3, 1, { ...portrait })
  assert.equal(avatar.revision, revision + 1)
  const custom = avatar.create()
  const skin = custom.root.getObjectByName('Skin')
  assert.ok(skin instanceof Mesh)
  assert.notEqual(skin.geometry, original.geometry)
  assert.notDeepEqual(skin.geometry.getAttribute('position').array, neutral)
  assert.deepEqual(original.geometry.getAttribute('position').array, neutral)
  custom.pose('wave', 1)
  assert.ok(skin.morphTargetInfluences![1] > 0)
  assert.equal(original.morphTargetInfluences![1], 0)
  avatar.select(7, 1, portrait)
  const jacket = avatar.create(), lightweight = avatar.create(true)
  assert.equal((jacket.root.getObjectByName('Skin') as Mesh).geometry, skin.geometry)
  assert.equal(jacket.root.getObjectByName('Jewellery')?.visible, true)
  assert.equal(jacket.clothing.outer, uniforms[4].kit[0])
  assert.equal(lightweight.clothing.skin, parseInt(complexions[portrait.skin].slice(1), 16))
  assert.deepEqual(lightweight.root.userData.appearance, portrait)
  avatar.select(3, 1)
  const reset = avatar.create()
  assert.equal((reset.root.getObjectByName('Skin') as Mesh).geometry, original.geometry)
  assert.equal(reset.clothing.profile, undefined)
  for (const actor of [plain, custom, jacket, lightweight, reset]) actor.dispose()
})

test('四套真实头面原位微调，眼睑、法线和手动复原均以原始网格为准', async t => {
  artwork(t)
  const avatar = new PlayerVisual()
  await avatar.prepare(true)
  for (const index of faces.keys()) {
    const profile = { ...preset(index), eyeOpen: 70, smile: -25, nose: 55, mouth: 30 }
    avatar.select(3, index)
    const source = avatar.create()
    const original = source.root.getObjectByName('Skin')
    assert.ok(original instanceof Mesh)
    avatar.select(3, index, profile)
    const actor = avatar.create(), cast = avatar.create()
    const other = cast.root.getObjectByName('Skin')
    assert.ok(other instanceof Mesh && other.material.normalMap)
    const editor = editPortrait(actor.root)
    assert.ok(editor)
    const { skin, rest } = editor
    const live = skin.geometry, saved = other.geometry
    assert.equal(original.geometry.attributes.position, rest)
    assert.notEqual(live, saved)
    assert.deepEqual(live.attributes.position.array, saved.attributes.position.array)
    for (const direction of [-100, 100]) {
      editor.update({ ...profile, ...Object.fromEntries(Object.keys(measurements).map(k => [k, direction])) })
      for (const name of ['Skin', 'Eyes', 'Brows', 'Lashes']) {
        const part = skin.parent?.getObjectByName(name)
        assert.ok(part instanceof Mesh)
        const g = part.geometry
        for (const attr of [g.attributes.position, g.attributes.normal, ...(g.morphAttributes.position ?? [])]) {
          assert.ok(attr.array.every(Number.isFinite))
        }
        assert.ok(Number.isFinite(g.boundingSphere?.radius))
      }
    }
    assert.equal(skin.material.normalMap, original.material.normalMap)
    assert.equal(skin.material.onBeforeCompile, original.material.onBeforeCompile)
    editor.update({ ...profile, eyeOpen: -75, nose: -95 })
    assert.notDeepEqual(live.attributes.normal.array, saved.attributes.normal.array)
    editor.update(profile)
    assert.equal(live, skin.geometry)
    assert.deepEqual(live.attributes.position.array, saved.attributes.position.array)
    assert.deepEqual(live.attributes.normal.array, saved.attributes.normal.array)
    assert.ok(live.attributes.normal.array.every(Number.isFinite))
    const position = live.attributes.position
    for (const [k, name] of ['blink', 'smile'].entries()) {
      const delta = live.morphAttributes.position![k]
      const raw = original.geometry.morphAttributes.position![k]
      assert.equal(delta.name, name)
      assert.notDeepEqual(delta.array, raw.array)
      const i = raw.array.findIndex((v: number) => Math.abs(v) > 0.5)
      assert.ok(i >= 0)
      const vertex = Math.floor(i / 3)
      const start = new Vector3().fromBufferAttribute(rest, vertex).add(new Vector3().fromBufferAttribute(raw, vertex))
      const expected = sculptPoint(start.x, start.y - 47, start.z, profile)
      const actual = new Vector3().fromBufferAttribute(position, vertex).add(new Vector3().fromBufferAttribute(delta, vertex))
      assert.ok(actual.distanceTo(new Vector3(expected[0], expected[1] + 47, expected[2])) < 1e-4)
    }
    let freed = 0
    saved.addEventListener('dispose', () => { freed++ })
    editor.dispose()
    assert.equal(skin.geometry, saved)
    actor.dispose()
    assert.equal(freed, 0)
    cast.dispose()
    assert.equal(freed, 1)
    source.dispose()
  }
})

test('全部姿态沿用动作挂点，骑车、托盘、纸飞机和雨伞不受角色朝向影响', async t => {
  artwork(t)
  const avatar = new PlayerVisual()
  await avatar.prepare(true)
  const actor = avatar.create()
  const parent = new Group()
  parent.rotation.set(.19, -.86, .12, 'YXZ')
  parent.position.set(9, 2, -18)
  parent.add(actor.root)
  const body = actor.root.getObjectByName('casual-walker')
  assert.ok(body instanceof SkinnedMesh)
  const modes: PersonMode[] = [
    'idle', 'walk', 'run', 'jump', 'ride', 'sit', 'wave', 'petal', 'five', 'panic',
    'dance', 'cheer', 'hoop', 'glide', 'throw', 'present', 'bench', 'dine', 'ask',
    'listen', 'read', 'scooter', 'board', 'drive',
  ]
  for (const mode of modes) for (let i = 0; i < 8; i++) {
    actor.pose(mode, i / 8, 1, mode === 'ride' ? i * Math.PI / 4 : i / 8)
    parent.updateMatrixWorld(true)
    for (const suffix of ['_L', '_R']) {
      const limb = suffix === '_L' ? actor.controls.left : actor.controls.right
      const hand = actor.root.getObjectByName('hand' + suffix)!
      const foot = actor.root.getObjectByName('foot' + suffix)!
      const grip = hand.localToWorld(new Vector3(0, .086, .012))
      const control = limb.wrist.localToWorld(new Vector3(0, -.074, .012))
      assert.ok(grip.distanceTo(control) < .001, mode + ' grip')
      assert.ok(foot.getWorldPosition(new Vector3()).distanceTo(limb.ankle.getWorldPosition(new Vector3())) < .004, mode + ' pedal')
    }
    if (mode === 'walk' || mode === 'idle' || mode === 'board') {
      const soles = body.userData.soles
      const floor = Math.min(...[...soles._L, ...soles._R].map(index => body.getVertexPosition(index, new Vector3()).y))
      assert.ok(Math.abs(floor) < .01, mode + ' floor ' + floor)
    }
  }
  actor.pose('walk', 3, 1, undefined, true)
  const umbrella = actor.body.getObjectByName('雨伞')
  assert.ok(umbrella?.visible)
  actor.pose('idle', 4, 1, undefined, false, trayItem)
  assert.equal(umbrella.visible, false)
  const tray = actor.body.getObjectByName('餐盘')
  assert.ok(tray && tray.position.y > 1 && tray.position.z > .25)
  actor.pose('ride', 5)
  assert.equal(tray.visible && tray.parent === actor.body, false)
  assert.ok(!actor.body.layers.isEnabled(0))
  actor.setCockpit!(true)
  assert.ok(actor.body.layers.isEnabled(0) && !body.parent!.visible)
  actor.setCockpit!(false)
  assert.ok(!actor.body.layers.isEnabled(0) && body.parent!.visible)
  actor.dispose()
})

test('远处行人共用轻量面孔，长焦、拍照和复用角色可还原原有四张脸', async t => {
  artwork(t)
  const scene = new Scene()
  const walker = createWalker(scene, undefined)
  await Promise.all([walker.ready, loadPortraits()])
  dress(walker.root, 0, { face: 0 })
  const skin = (actor: Object3D) => actor.getObjectByName('Skin') as Mesh
  const hair = (actor: Object3D) => actor.getObjectByName('Hair') as Mesh
  const hero = skin(walker.root).geometry
  const roster = population({ permitted: () => true, paths: [] })
  for (let i = 0; i < 7; i++) {
    const p = roster.stand(i - 3, -36, 0)
    p.gear = i % 2 ? 'cap' : ''
  }
  const crowd = createCrowd(scene, walker, [], () => 0, roster.people, undefined)
  const camera = new PerspectiveCamera(56, 1, 0.1, 300)
  camera.position.y = 1.5
  const frame = () => crowd.update(1 / 60, camera)
  frame()
  const group = scene.getObjectsByProperty('name', '校园行人').sort((a, b) => a.position.x - b.position.x)
  assert.equal(group.length, 7)
  const reduced = group.map(actor => [skin(actor).geometry, hair(actor).geometry])
  assert.equal(new Set(reduced.map(([face]) => face)).size, 4)
  assert.equal(reduced[0][1], reduced[6][1])
  assert.notEqual(reduced[0][0], hero)
  assert.equal(skin(walker.root).geometry, hero)
  crowd.focus()
  const original = group.map(actor => [skin(actor).geometry, hair(actor).geometry])
  assert.equal(original[0][0], hero)
  for (const [i, pair] of reduced.entries()) {
    assert.equal(pair[0].morphAttributes, original[i][0].morphAttributes)
    for (const [j, mesh] of pair.entries()) {
      assert.ok(mesh.index!.count < original[i][j].index!.count * 0.5)
      assert.ok(mesh.index!.count > 2400)
      assert.ok(mesh.index!.array.every(v => v < mesh.attributes.position.count))
    }
  }
  frame()
  for (const [i, actor] of group.entries()) assert.equal(skin(actor).geometry, reduced[i][0])
  camera.fov = 8
  camera.updateProjectionMatrix()
  frame()
  const central = group[3]
  assert.equal(skin(central).geometry, original[3][0])
  assert.equal(hair(central).geometry, original[3][1])
  // Recycle the only visible skeleton for the same face but a different hat.
  camera.fov = 56
  camera.updateProjectionMatrix()
  for (const p of roster.people) p.position.z = -200
  roster.people[0].position.set(0, 0, -37)
  frame()
  roster.people[0].position.z = -200
  roster.people[1].position.set(0, 0, -8)
  frame()
  const visitor = group.find(actor => actor.visible)!
  assert.equal(skin(visitor).geometry, original[1][0])
  assert.equal(hair(visitor).geometry, original[1][1])
  assert.equal(skin(visitor).morphTargetDictionary?.blink, 0)
  assert.ok(skin(visitor).morphTargetInfluences!.every(Number.isFinite))
  assert.equal(skin(walker.root).geometry, hero)
})

test('七校步频按实际位移，停步落脚、冲刺限频且不串角色', () => {
  for (const hz of [20, 60, 144]) {
    const a = createGait(), b = createGait()
    const step = (speed: number) => {
      for (let i = 0; i < hz; i++) a.step(speed, 1 / hz)
      return { ...a.step(speed, 0) }
    }
    assert.ok(Math.abs(step(strideLength(0) / 2).phase - .5) < 1e-6)
    const stop = step(0)
    assert.equal(stop.phase, .5)
    assert.ok(stop.motion < .001)
    const sprint = step(30)
    assert.ok(Math.abs(sprint.phase - .88) < 1e-6 && sprint.running > .99)
    assert.equal(b.step(0, .1).phase, 0)
  }
})
