import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test, { type TestContext } from 'node:test'
import { Group, Mesh, Quaternion, type Object3D, PerspectiveCamera, Scene, SkinnedMesh, Texture, TextureLoader, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { faces, looks, portraitPath, uniforms } from '../engine/avatar/wardrobe.js'
import { openProfile, PROFILE_KEY } from '../gameplay/profile'
import { armorReveal } from '../engine/flight/armorReveal'
import { crank, handlebar } from '../engine/vehicles/cycleFit'
import { actors } from '../areas/zhijiang/src/actors'
import { Game } from '../areas/zhijiang/src/game'
import { restore } from '../areas/zhijiang/src/journal'
import { complexions, measurements, preset, sculptPoint, hazumiTemplate, hazumiMorphs, animeTemplate, naturalTemplate, buildNames, template } from '../platform/identity'
import { dress } from '../engine/avatar/appearance.js'
import { loadPortraits } from '../engine/avatar/faces.js'
import { createCrowd, population } from '../gameplay/roaming/pedestrians.js'
import { createBikes } from '../gameplay/roaming/bikes.js'
import { createGait, createWalker, strideLength } from '../engine/avatar/walker.js'
import { loadStudent } from '../engine/avatar/student'
import { displayHazumi, prepareHazumi, equipHazumi, removeHazumi } from '../engine/avatar/hazumi'
import { editPortrait } from '../platform/faceFit'
import { PlayerVisual } from '../areas/yuquan/src/art/people/playerVisual'
import { createVehicle } from '../areas/yuquan/src/art/vehicles/vehicles'
import { vehicleSpecs } from '../areas/yuquan/src/simulation/vehicleSpecs'
import type { PersonMode } from '../areas/yuquan/src/art/people/people'
import { trayItem } from '../areas/yuquan/src/art/dining/mealTray'
import { outfits } from '../areas/yuquan/src/content'

function artwork(t: TestContext) {
  // Only image decoding and canvas painting are stubbed. All GLBs, skinning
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
  const read = (path: string) => readFileSync(new URL((path.startsWith('expansions/') ? '../' : '../assets/') + path, import.meta.url))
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
  const requests = loader.mock.calls.map(call => call.arguments[0])
  for (const file of ['student','heads','studies','hair-cards']) {
    assert.equal(requests.filter(name => name === 'character/' + file + '.glb').length, 1, file)
  }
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

test('六套标准头模有各自的静态轮廓，保留发片、直接捏脸与眨眼微笑', async t => {
  artwork(t)
  const avatar = new PlayerVisual()
  await avatar.prepare(true)
  const meshes = new Set()
  const haircuts = new Set()
  for (let id = 0; id < 6; id++) {
    const profile = template(id)
    avatar.select(3, profile.base, profile)
    const actor = avatar.create()
    const editor = editPortrait(actor.root)!
    const hair = actor.root.getObjectByName('Hair')
    assert.ok(hair instanceof Mesh && hair.material.map && hair.material.alphaTest > 0)
    haircuts.add(hair.geometry)
    assert.equal(editor.rest.count, 17245)
    meshes.add(editor.rest)
    const skin = editor.skin
    const line = skin.getObjectByName('Ink contour')
    assert.ok(line instanceof Mesh)
    assert.equal(line.geometry, skin.geometry)
    assert.equal(line.morphTargetInfluences, skin.morphTargetInfluences)
    assert.deepEqual(skin.morphTargetDictionary, {blink: 0, smile: 1})
    const neutral = editor.rest.array.slice()
    editor.update({...profile, eyeOpen: 89, nose: -95, upperLip: 63})
    assert.ok(skin.geometry.attributes.normal.array.every(Number.isFinite))
    assert.deepEqual(editor.rest.array, neutral)
    editor.dispose()
    assert.equal(line.geometry, skin.geometry)
    actor.dispose()
  }
  assert.equal(meshes.size, 6)
  assert.equal(haircuts.size, 6)
})

test('明远和书宁的三维表面跟随编辑，换回校园装后清除手部单独分组', async t => {
  artwork(t)
  const walker = createWalker(new Group(), undefined)
  await Promise.all([walker.ready, loadPortraits()])
  const { root } = walker
  for (const id of [0, 1]) {
    const portrait = animeTemplate(id)
    const face = portrait.base
    dress(root, 3, { face, portrait })
    const editor = editPortrait(root)!
    const skin = editor.skin
    assert.equal(skin.userData.scholar, true)
    const uv = skin.geometry.attributes.uv
    assert.equal(uv.count, editor.rest.count)
    assert.ok(uv.count > 10000 && uv.array.every(Number.isFinite))
    const iris = root.getObjectByName('Iris_L') as Mesh
    assert.ok(iris.geometry.attributes.uv)
    assert.ok(root.getObjectByName('Brow_L')!.visible)
    const locks = root.getObjectByName('Scholar locks') as Mesh
    assert.equal(locks.geometry.attributes.flow.count, locks.geometry.attributes.position.count)
    assert.equal((root.getObjectByName('Scholar line') as Mesh).geometry, locks.geometry)
    assert.deepEqual(skin.morphTargetDictionary, { blink: 0, smile: 1 })
    const saved = uv.array.slice()
    const before = skin.geometry.attributes.position.array.slice()
    editor.update({ ...portrait, jaw: -80, chin: 60, eyeOpen: 86, smile: 100 })
    assert.notDeepEqual(skin.geometry.attributes.position.array, before)
    assert.deepEqual(uv.array, saved)
    editor.update(portrait)
    assert.deepEqual(skin.geometry.attributes.position.array, before)
    const layers: Mesh[] = []
    root.getObjectByName('Scholar')!.traverse(part => {
      if (part instanceof Mesh && !part.userData.hazumiInk && part !== locks && part.name !== 'Scholar line') layers.push(part)
    })
    const neutral = layers.map(m => m.geometry.attributes.position.array.slice())
    for (let expression = 1; expression < hazumiMorphs.length; expression++) {
      editor.update({ ...portrait, expression, intensity: 65 })
      assert.ok(layers.some((m, k) => m.geometry.attributes.position.array.some((v, j) =>
        Math.abs(v - neutral[k][j]) > 1e-6)), hazumiMorphs[expression])
    }
    editor.update(portrait)
    for (const [k,m] of layers.entries()) assert.deepEqual(m.geometry.attributes.position.array,neutral[k])
    editor.dispose()
    for (const name of ['Scholar locks', 'Skin', 'Iris_L', 'Iris_R', 'Campus wardrobe']) {
      const geometry = (root.getObjectByName(name) as Mesh).geometry
      assert.ok(geometry.attributes.position.array.every(Number.isFinite), name)
      assert.ok(geometry.attributes.normal.array.every(Number.isFinite), name)
    }
    const body = root.getObjectByName('casual-walker') as SkinnedMesh
    assert.equal(body.geometry.groups.length, 2)
    assert.equal(body.geometry.groups.reduce((n, g) => n + g.count, 0), body.geometry.index!.count)
    dress(root, 3, { face, portrait: { ...portrait, uniform: true } })
    assert.equal(body.geometry.groups.length, 0)
    assert.ok(!Array.isArray(body.material))
    dress(root, 3, { face, portrait: template(id) })
    assert.ok(root.getObjectByName('Brows')!.visible)
    assert.equal((root.getObjectByName('Skin') as Mesh).geometry.attributes.pigmentUv, undefined)
  }
})

test('写实六人像用各自的表面坐标，编辑、眨眼和切回原画时互不污染', async t => {
  artwork(t)
  const avatar = new PlayerVisual()
  await avatar.prepare(true)
  for (let id = 0; id < 6; id++) {
    const original = template(id)
    const profile = {...original, realistic: true}
    avatar.select(3, profile.base, profile)
    const actor = avatar.create()
    const editor = editPortrait(actor.root)!
    const skin = editor.skin
    const uv = skin.geometry.attributes.studyUv
    assert.equal(uv.count, editor.rest.count)
    assert.equal(skin.getObjectByName('Ink contour'), undefined)
    assert.deepEqual(skin.morphTargetDictionary, {blink: 0, smile: 1})
    for (let j = 0; j < uv.count; j++) {
      assert.equal(Math.floor(uv.getX(j) * 3), id % 3)
      assert.equal(Math.floor((1 - uv.getY(j)) * 2), Math.floor(id / 3))
    }
    const neutral = skin.geometry.attributes.position.array.slice()
    const texture = uv.array.slice()
    editor.update({...profile, eyes: 82, smile: 95, chin: -64})
    assert.notDeepEqual(skin.geometry.attributes.position.array, neutral)
    assert.deepEqual(uv.array, texture)
    assert.ok(skin.geometry.attributes.normal.array.every(Number.isFinite))
    editor.dispose()
    avatar.select(3, original.base, original)
    const ink = avatar.create()
    const other = ink.root.getObjectByName('Skin') as Mesh
    assert.ok(other.getObjectByName('Ink contour'))
    assert.equal(other.geometry.attributes.studyUv, undefined)
    assert.notEqual(other.material, skin.material)
    assert.ok(ink.root.getObjectByName('Brows')?.visible)
    actor.dispose()
    ink.dispose()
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
      assert.ok(mesh.index!.count < original[i][j].index!.count * 0.5, [i,j,mesh.index!.count,original[i][j].index!.count].join('/'))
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

test('同一张脸可独立切换六种身形，轻量与精细骨架同步，贴花和鞋底跟随衣裤', async t => {
  artwork(t)
  const avatar = new PlayerVisual()
  await avatar.prepare(true)
  const heights = new Set<number>(), widths = new Set<number>()
  const point = new Vector3()
  for (const build of buildNames.keys()) {
    const portrait = { ...template(0), build }
    avatar.select(3, portrait.base, portrait)
    const actor = avatar.create(), light = avatar.create(true)
    const body = actor.root.getObjectByName('casual-walker')
    const decal = actor.root.getObjectByName('Varsity')
    assert.ok(body instanceof SkinnedMesh && decal instanceof SkinnedMesh)
    const { position, normal } = body.geometry.attributes
    assert.equal(decal.geometry.attributes.position, position)
    assert.equal(decal.geometry.attributes.normal, normal)
    assert.ok(normal.array.every(Number.isFinite))
    const soles = [...body.userData.soles._L, ...body.userData.soles._R]
    for (const mode of ['idle', 'walk', 'read'] as const) for (let i = 0; i < 8; ++i) {
      actor.pose(mode, i / 8)
      light.pose(mode, i / 8)
      actor.root.updateMatrixWorld(true)
      light.root.updateMatrixWorld(true)
      const head = actor.controls.head.getWorldPosition(new Vector3())
      assert.ok(head.distanceTo(light.controls.head.getWorldPosition(point)) < .001)
      if (mode === 'idle' && !i) {
        heights.add(Math.round(head.y * 1000))
        widths.add(Math.round(actor.root.getObjectByName('upperarm_L')!.getWorldPosition(point).x * 1000))
      }
      const floor = Math.min(...soles.map(index => body.getVertexPosition(index, point).y))
      assert.ok(Math.abs(floor - (mode === 'read' ? .32 : 0)) < .015, mode + ' ' + floor)
    }
    actor.dispose()
    light.dispose()
  }
  assert.equal(heights.size, 6)
  assert.equal(widths.size, 6)
})

test('动漫角色的下颏与肩线保持间距，换装、走跑时的脚底高度一致', async t => {
  artwork(t)
  const avatar = new PlayerVisual()
  await avatar.prepare(true)
  const point = new Vector3()
  for (const id of [0, 1]) {
    for (const uniform of [false, true]) {
      const portrait = { ...animeTemplate(id), uniform }
      avatar.select(3, portrait.base, portrait)
      const actor = avatar.create()
      const skin = actor.root.getObjectByName('Skin') as Mesh
      const body = actor.root.getObjectByName('casual-walker') as SkinnedMesh
      const soles = [...body.userData.soles._L, ...body.userData.soles._R]
      actor.pose('idle', .5)
      const { head } = actor.controls
      head.parent!.getWorldQuaternion(head.quaternion).invert()
      actor.syncModel?.()
      actor.root.updateMatrixWorld(true)
      const level = (name: string) => actor.root.getObjectByName(name)!.getWorldPosition(point).y
      const shoulder = (level('upperarm_L') + level('upperarm_R')) / 2
      const jaw = skin.getWorldPosition(point).z + .05
      let chin = Infinity, crown = -Infinity
      for (const name of ['Skin', 'Scholar locks']) {
        const mesh = actor.root.getObjectByName(name) as Mesh
        const pos = mesh.geometry.attributes.position
        for (let i = 0; i < pos.count; i++) {
          point.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld)
          // Exclude the nape and the back of the jaw from the chin sample.
          if (name === 'Skin' && point.z > jaw) chin = Math.min(chin, point.y)
          crown = Math.max(crown, point.y)
        }
      }
      const ratio = crown / (crown - chin)
      assert.ok(ratio > 6.45 && ratio < 7, 'height / head = ' + ratio)
      assert.ok(chin - shoulder > .07 && chin - shoulder < .105, 'chin to shoulder = ' + (chin - shoulder))
      for (const mode of ['idle', 'walk', 'run'] as const) {
        for (let i = 0; i < 12; i++) {
          actor.pose(mode, i / 12, 1)
          actor.root.updateMatrixWorld(true)
          const y = Math.min(...soles.map(index => body.getVertexPosition(index, point).y))
          assert.ok(y > -.016 && y < (mode === 'run' ? .16 : .016), mode + ' ' + y)
        }
      }
      actor.dispose()
    }
  }
})

test('羽澄沿用下载模型的 27 个变形键，独立编辑预览，动作绑定随角色回收', async t => {
  artwork(t)
  const visual = new PlayerVisual()
  const [loaded] = await Promise.all([prepareHazumi(), visual.prepare(true)])
  assert.equal(loaded, true)
  const saved = { ...hazumiTemplate(), expression: 6, intensity: 71 }
  const stage = displayHazumi(new Group(), saved, true)!
  const keys = new Map<string, () => number>()
  stage.root.traverse(object => {
    if (object instanceof Mesh && object.morphTargetDictionary) {
      for (const [key, index] of Object.entries(object.morphTargetDictionary)) {
        keys.set(key, () => object.morphTargetInfluences![index])
      }
    }
  })
  assert.deepEqual(new Set(keys.keys()), new Set(hazumiMorphs.slice(1)))
  assert.equal(keys.get('開心笑')!(), .71)
  visual.select(3, saved.base, saved)
  const player = visual.create()
  const model = player.root.getObjectByName('Hazumi')!
  const source = model.parent!
  const student = source.getObjectByName('casual-walker')!
  assert.equal(student.layers.mask, 0)
  for (const [i, key] of hazumiMorphs.entries()) {
    stage.update({ ...saved, expression: i })
    for (const [name, value] of keys) assert.equal(value(), key === name ? .71 : 0)
  }
  let smiles = 0, vertices = 0
  model.traverse(obj => {
    if (!(obj instanceof Mesh) || obj.userData.hazumiInk) return
    const index = obj.morphTargetDictionary?.['開心笑']
    if (index != null) {
      assert.equal(obj.morphTargetInfluences![index], .71)
      smiles++
    }
    if (obj instanceof SkinnedMesh) {
      const w = obj.geometry.attributes.skinWeight
      for (let i = 0; i < w.count; i++) {
        assert.ok(Math.abs(1 - w.getX(i) - w.getY(i) - w.getZ(i) - w.getW(i)) < .0001)
        vertices++
      }
    }
  })
  assert.ok(smiles > 0 && vertices > 100000)
  const boot = model.getObjectByName('BootSole_L')!
  const poses = new Set<string>()
  for (const mode of ['idle','walk','run','ride'] as const) {
    for (let i = 0; i < 8; ++i) {
      player.pose(mode, i / 8, 1)
      player.root.updateMatrixWorld(true)
      const coords = boot.matrixWorld.elements
      assert.ok(coords.every(Number.isFinite))
      poses.add(coords.join())
    }
  }
  assert.ok(poses.size > 8)
  assert.equal(model.parent, source)
  removeHazumi(source)
  assert.equal(student.layers.mask, 1)
  assert.equal(model.parent, null)
  equipHazumi(source, saved)
  assert.notEqual(source.getObjectByName('Hazumi'), model)
  player.dispose()
  assert.equal(source.getObjectByName('Hazumi'), undefined)
  stage.dispose()
})

test('漫游换装、机甲与临时行人使用独立骨骼，卸甲后继续使用已选形象', async t => {
  artwork(t)
  const walker = createWalker(new Group(), undefined)
  await Promise.all([walker.ready, loadPortraits()])
  const {root} = walker
  const actor = root.getObjectByName('casual-walker') as SkinnedMesh
  for (const portrait of [hazumiTemplate(), animeTemplate(0), animeTemplate(1), naturalTemplate(0), naturalTemplate(1)]) {
    dress(root, 3, { face: portrait.base, portrait })
    assert.deepEqual(root.userData.appearance, portrait)
    assert.equal(!!root.getObjectByName('Hazumi'), !!portrait.hazumi)
    assert.equal(actor.layers.isEnabled(0), !portrait.hazumi)
    const original = actor.material
    const armor = armorReveal(root)
    armor.update(.48, 0)
    assert.notEqual(actor.material, original)
    const passer = walker.clone()
    dress(passer, 2, { npc: true, face: 0, crowd: true })
    const student = passer.getObjectByName('casual-walker') as SkinnedMesh
    assert.notEqual(student.skeleton, actor.skeleton)
    assert.equal(student.layers.mask, 1)
    assert.equal(passer.getObjectByName('Hazumi'), undefined)
    assert.equal(passer.getObjectByName('Scholar'), undefined)
    armor.dispose()
    assert.equal(actor.material, original)
    walker.update(1/60, 2.5, 0, false, {kind:'kick',time:.32}, null, null, null, null)
    root.updateMatrixWorld(true)
    root.traverse(node => assert.ok(node.matrixWorld.elements.every(Number.isFinite), node.name))
  }
})

test('漫游角色连续换身形时骨长不累加，骑车时双手和脚掌贴合车把与踏板', async t => {
  artwork(t)
  const walker = createWalker(new Group(), undefined)
  await Promise.all([walker.ready, loadPortraits()])
  const { root } = walker
  const body = root.getObjectByName('casual-walker')
  assert.ok(body instanceof SkinnedMesh)
  const point = new Vector3()
  const soles = [...body.userData.soles._L, ...body.userData.soles._R]
  const classic = preset(2)
  dress(root, 3, { face: classic.base, portrait: classic })
  const original = body.geometry.attributes.position
  for (const portrait of [...buildNames.keys()].map(template).concat(animeTemplate(0), animeTemplate(1), classic)) {
    dress(root, 3, { face: portrait.base, portrait })
    for (let i = 0; i < 20; ++i) {
      walker.update(1 / 30, 0, Math.PI, false, null, null, null, null, null)
      root.updateMatrixWorld(true)
      assert.ok(Math.abs(Math.min(...soles.map(index => body.getVertexPosition(index, point).y))) < .01)
    }
    for (let i = 0; i < 24; ++i) {
      const phase = i * Math.PI / 12
      walker.update(1 / 60, 0, Math.PI, false, null, { phase, steer: 0 }, null, null, null)
      root.updateMatrixWorld(true)
      for (const side of [1, -1]) {
        const suffix = side === 1 ? '_L' : '_R'
        const hand = root.getObjectByName('hand' + suffix)!
        const bar = handlebar.bike
        const wrist = new Vector3(bar.gripX * side, bar.gripY + .04, bar.pivot + bar.gripZ - .072)
        assert.ok(hand.getWorldPosition(point).distanceTo(wrist) < .002, 'hand '+portrait.template+':'+point.distanceTo(wrist))
        // Recover heel lift from the posed shoe, independently of the leg length.
        const toe = root.getObjectByName('toe' + suffix)!
        const axis = point.set(0, 1, 0).applyQuaternion(toe.getWorldQuaternion(new Quaternion()))
        const tilt = -axis.y / axis.z - .05
        const ankle = root.getObjectByName('foot' + suffix)!.getWorldPosition(point)
        const ball = ankle.add(new Vector3(0, -.093 - .161 * tilt, .128 - .072 * tilt))
        const pedal = new Vector3(crank.pedalX * side, crank.y - crank.radius * side * Math.cos(phase), crank.z - crank.radius * side * Math.sin(phase))
        assert.ok(ball.distanceTo(pedal) < .01, 'foot '+portrait.template+':'+ball.distanceTo(pedal))
      }
    }
  }
  assert.equal(body.geometry.attributes.position, original)
})

// Measure in the moving frame, on the actual shoe vertices above the pedal,
// not on the ankle joint. The scooter has a flat footboard instead.
function shoeClearance(skin: SkinnedMesh, frame: Object3D, suffix: string, side: number) {
  const pedal = frame.getObjectsByProperty('name', 'pedal').find(p => p.position.x * side > 0)
  const support = pedal && frame.worldToLocal(pedal.getWorldPosition(new Vector3()))
  const soles = (skin.userData.soles[suffix] as number[]).map(id =>
    frame.worldToLocal(skin.localToWorld(skin.getVertexPosition(id, new Vector3()))))
  const contact = soles.filter(v => !support || Math.abs(v.z - support.z) < .055 && Math.abs(v.x - support.x) < .055)
  return Math.min(...contact.map(v => v.y)) - (support ? support.y + .013 : .317)
}

test('玉泉六种身形的手脚跟随真实把手与踏板，转向限幅和倾斜不脱离', async t => {
  artwork(t)
  const avatar = new PlayerVisual()
  await avatar.prepare(true)
  for (const build of buildNames.keys()) {
    const portrait = { ...template(0), build }
    avatar.select(3, portrait.base, portrait)
    const actor = avatar.create()
    const skin = actor.root.getObjectByName('casual-walker')
    assert.ok(skin instanceof SkinnedMesh)
    for (const kind of ['bike', 'scooter'] as const) {
      const v = createVehicle(kind), bar = handlebar[kind], seat = vehicleSpecs[kind].seat
      const fork = v.root.getObjectByName('steer')!
      v.root.add(actor.root)
      actor.root.position.set(seat[0], seat[1] - .78, seat[2])
      v.root.rotation.set(.13, -1.4, -.21, 'YXZ')
      let time = 0
      for (const speed of [0, 4, 11]) for (const steer of [-1, 0, 1]) {
        v.update(time += .1, speed, steer, false, false)
        actor.pose(kind === 'bike' ? 'ride' : 'scooter', time, 1, v)
        v.root.updateMatrixWorld(true)
        for (const side of [-1, 1]) {
          const suffix = side > 0 ? '_L' : '_R'
          const target = fork.localToWorld(new Vector3(side * bar.gripX, bar.gripY, bar.gripZ))
          const hand = actor.root.getObjectByName('hand' + suffix)!
          const palm = hand.localToWorld(new Vector3(0, .086, .012))
          assert.ok(palm.distanceTo(target) < .015, [build, kind, speed, steer, side, palm.distanceTo(target)].join(' '))
          const gap = shoeClearance(skin, v.root, suffix, side)
          assert.ok(Math.abs(gap) < .005, [build, kind, speed, steer, side, gap].join(' '))
        }
      }
    }
    actor.dispose()
  }
})

test('之江租车转向、松脚、换车与重借都沿用各自踏板姿态', async t => {
  artwork(t)
  const scene = new Scene(), game = new Game(restore(null))
  const profile = openProfile('zhijiang', () => null, () => true)
  const { animate, animateCampus, model } = await actors(scene, game, profile)
  const skin = model.getObjectByName('casual-walker')
  assert.ok(skin instanceof SkinnedMesh)
  const bikes = scene.getObjectsByProperty('name', 'bike')
  const fork = bikes[0].getObjectByName('steer')!, crank = bikes[0].getObjectByName('crank')!
  function draw() {
    animateCampus(1 / 60)
    animate(1 / 60, false, false)
    scene.updateMatrixWorld(true)
  }
  draw()
  const parked = crank.rotation.x
  assert.ok(game.borrow(0))
  draw()
  assert.equal(crank.rotation.x, parked, '首次上车不跳半圈')
  for (let i = 0; i < 23; i++) game.step(1 / 60, { forward: 1, right: .5, run: false })
  draw()
  assert.ok(Math.abs(fork.rotation.y) > .05)
  assert.ok(model.quaternion.angleTo(bikes[0].quaternion) < 1e-6)
  assert.ok(Math.abs(shoeClearance(skin, bikes[0], '_L', 1)) < .005)
  const coast = { forward: 0, right: .5, run: false }
  for (let i = 0; i < 12; i++) game.step(1 / 60, coast)
  draw()
  const held = crank.rotation.x
  assert.notEqual(held, parked)
  game.step(1 / 60, coast)
  draw()
  assert.equal(crank.rotation.x, held)
  assert.ok(Math.abs(shoeClearance(skin, bikes[0], '_R', -1)) < .005)
  assert.equal(game.ride(), 'foot')
  draw()
  assert.equal(fork.rotation.y, 0)
  assert.ok(game.borrow(3))
  draw()
  assert.equal(bikes[1].getObjectByName('crank')!.rotation.x, parked)
  assert.ok(game.borrow(0))
  draw()
  assert.equal(crank.rotation.x, held)
})

test('五校骑行时人车同轴压弯，手脚贴合把手与踏板，第一人称与下车不残留侧倾', async t => {
  artwork(t)
  const scene = new Scene(), walker = createWalker(scene, undefined)
  await walker.ready
  const fleet = createBikes(scene, { colliders: [] }, { drivable: () => true }, () => 0,
    [0, 80, 160].map(x => ['单车', x, 0, Math.PI, 0x299598]))
  const { root } = walker, skin = root.getObjectByName('casual-walker')
  const shadow = root.children.find(child => child instanceof Mesh)
  assert.ok(skin instanceof SkinnedMesh && shadow)
  const dt = 1 / 60
  for (const [i, kind] of (['bike', 'scooter', 'board'] as const).entries()) {
    const vehicle = fleet.bikes[i]
    const frame = scene.getObjectByName(['校园自行车', '小电驴', '长板'][i])!
    assert.ok(fleet.enter(vehicle))
    for (const turn of [-1, 1]) {
      for (let j = 0; j < 75; j++) fleet.drive(vehicle, dt, 1, turn, false)
      for (const firstPerson of [false, true, false]) {
        root.position.copy(vehicle.position)
        walker.update(dt, 0, vehicle.yaw, firstPerson, null, vehicle, null, null, null)
        scene.updateMatrixWorld(true)
        assert.ok(frame.position.distanceTo(root.position) < 1e-6)
        assert.ok(root.quaternion.angleTo(frame.quaternion) < 1e-6)
        assert.ok(new Vector3(0, 1, 0).applyQuaternion(shadow.getWorldQuaternion(new Quaternion())).y > .999999)
        if (kind === 'board') {
          assert.equal(frame.rotation.z, 0)
          continue
        }
        assert.ok(frame.rotation.z * turn > .1, kind + ' turn')
        const bar = handlebar[kind]
        for (const side of [-1, 1]) {
          const suffix = side > 0 ? '_L' : '_R'
          const grip = frame.getObjectByName('steer')!.localToWorld(
            new Vector3(side * bar.gripX, bar.gripY + .04, bar.gripZ - .072))
          const hand = root.getObjectByName('hand' + suffix)!.getWorldPosition(new Vector3())
          assert.ok(hand.distanceTo(grip) < .005, kind + ' wrist')
          assert.ok(Math.abs(shoeClearance(skin, frame, suffix, side)) < .005, kind + ' shoe')
        }
      }
    }
    assert.ok(fleet.exit(vehicle))
    walker.update(dt, 0, 0, false, null, null, null, null, null)
    assert.equal(frame.rotation.z, 0)
    assert.equal(root.rotation.z, 0)
    const hand = root.getObjectByName('hand_L')!, foot = root.getObjectByName('foot_R')!
    const resting = hand.getWorldPosition(new Vector3())
    for (let j = 0; j < 30; j++) walker.update(dt, 0, 0, false, null, null, null, null, null)
    assert.ok(resting.distanceTo(hand.getWorldPosition(new Vector3())) > .0001, '下车后恢复待机呼吸')
    const planted = foot.getWorldPosition(new Vector3())
    for (let j = 0; j < 18; j++) walker.update(dt, 2, j * dt, false, null, null, null, null, null)
    assert.ok(planted.distanceTo(foot.getWorldPosition(new Vector3())) > .05, '下车后迈步')
    assert.equal(root.rotation.z, 0)
  }
})

test('六套插画服装独立蒙皮，切换校服、书包及第一人称时同步更新', async t => {
  artwork(t)
  const scene = new Group()
  const walker = createWalker(scene, undefined)
  await Promise.all([walker.ready, loadPortraits()])
  const { root } = walker
  const body = root.getObjectByName('casual-walker')
  assert.ok(body instanceof SkinnedMesh)
  const meshes = new Set()
  for (let id = 0; id < 6; id++) {
    const portrait = template(id)
    dress(root, 3, { face: portrait.base, portrait })
    const layers = root.getObjectByName('Campus wardrobe')
    assert.ok(layers instanceof SkinnedMesh && layers.visible)
    assert.equal(layers.skeleton, body.skeleton)
    assert.equal(root.getObjectByName('Varsity')!.visible, false)
    assert.equal(root.getObjectByName('Daypack')!.visible, id === 0)
    assert.equal(!!root.getObjectByName('Canvas tote')?.visible, id === 3)
    meshes.add(layers.geometry)
    const { position, normal, skinWeight } = layers.geometry.attributes
    assert.ok(position.array.every(Number.isFinite) && normal.array.every(Number.isFinite))
    for (let i = 0; i < skinWeight.count; i++) {
      const sum = skinWeight.getX(i) + skinWeight.getY(i) + skinWeight.getZ(i) + skinWeight.getW(i)
      assert.ok(Math.abs(sum - 1) < .001)
    }
    const pedal = () => walker.update(1 / 60, 0, Math.PI, true, null, { phase: .5, steer: 0 }, null, null, null)
    const arms = () => scene.children.filter((obj): obj is SkinnedMesh => obj.visible && obj instanceof SkinnedMesh)
    pedal()
    const sleeves = arms().find(mesh => mesh.material === layers.material)
    assert.ok(sleeves && sleeves.geometry.index!.count > 0)
    assert.equal(sleeves.geometry.groups.length, 2)
    assert.equal(sleeves.geometry.attributes.position, position)
    dress(root, 3, { face: portrait.base, portrait: { ...portrait, uniform: true } })
    pedal()
    assert.equal(arms().length, 1)
    assert.equal(layers.visible, false)
    assert.equal(root.getObjectByName('Varsity')!.visible, true)
    assert.equal(root.getObjectByName('Daypack')!.visible, true)
    assert.equal(!!root.getObjectByName('Canvas tote')?.visible, false)
  }
  assert.equal(meshes.size, 6)
})
