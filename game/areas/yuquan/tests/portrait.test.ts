import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import {SkinnedMesh,Texture,TextureLoader} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {guestTemplate,hazumiTemplate,naturalTemplate,preset,measurements} from '../../../platform/identity'
import {prepareGuest} from '../../../engine/avatar/guests'
import {prepareHazumi} from '../../../engine/avatar/hazumi'
import {updateFace} from '../../../engine/avatar/sculpt/body'
import {createPerson} from '../src/art/people/people'
import {PlayerVisual} from '../src/art/people/playerVisual'
import {uniforms,faces} from '../../../engine/avatar/wardrobe.js'

test('捏脸在极值下保留完整的头部骨骼和有限顶点，不修改共用网格',()=>{
  const body=(actor:ReturnType<typeof createPerson>)=>{
    let mesh:SkinnedMesh|undefined
    actor.root.traverse(obj=>{if(obj instanceof SkinnedMesh)mesh=obj})
    assert.ok(mesh)
    return mesh
  }
  const standard=createPerson(0,true)
  const shared=body(standard).geometry
  const before=shared.getAttribute('position').array.slice()
  for(const base of [0,1,2,3]){
    for(const direction of [-100,100]){
      const profile={...preset(base),glasses:direction>0,...Object.fromEntries(Object.keys(measurements).map(k=>[k,direction]))}
      const player=createPerson(0,true,0,{look:3,face:profile.base,portrait:profile})
      player.pose('walk',.817)
      const avatar=body(player)
      assert.notEqual(avatar.geometry,shared)
      for(const key of ['position','normal','color'])assert.ok(avatar.geometry.getAttribute(key).array.every(Number.isFinite))
      assert.equal(avatar.skeleton.bones.length,body(standard).skeleton.bones.length)
      assert.deepEqual(player.root.userData.appearance,profile)
      player.dispose()
    }
  }
  const again=createPerson(0,true)
  assert.equal(body(again).geometry,shared)
  assert.deepEqual(shared.getAttribute('position').array,before)
  again.dispose();standard.dispose()
})

test('滑块复用骨骼和网格，反复修改后与正式入校生成的角色逐顶点一致',()=>{
  const profile={...preset(2),glasses:true}
  const actor=createPerson(0,true,0,{look:3,face:profile.base,portrait:profile})
  const mesh=actor.root.children[0] as SkinnedMesh
  const original=mesh.geometry.getAttribute('position').array.slice()
  const modified={...profile,spacing:-90,eyes:76,jaw:91,nose:52,chin:-23,mouth:15}
  const playable=createPerson(0,true,0,{look:3,face:modified.base,portrait:modified})
  const target=playable.root.children[0] as SkinnedMesh
  for(let j=0;j<3;j++){
    assert.equal(updateFace(actor,modified),true)
    assert.equal(actor.root.children[0],mesh)
    for(const key of ['position','normal']){
      assert.deepEqual(mesh.geometry.getAttribute(key).array,target.geometry.getAttribute(key).array)
    }
    assert.equal(updateFace(actor,profile),true)
    assert.deepEqual(mesh.geometry.getAttribute('position').array,original)
  }
  assert.equal(updateFace(actor,{...profile,hair:0}),false)
  assert.equal(updateFace(actor,{...profile,glasses:false}),false)
  assert.deepEqual(actor.root.userData.appearance,profile)
  actor.dispose();playable.dispose()
})

test('同脸改五官会重建角色，换毕业装保留捏脸，换脸恢复基础配色',()=>{
  const portrait={...preset(2),skin:4,hair:1,glasses:true}
  const avatar=new PlayerVisual()
  avatar.select(3,2,portrait)
  const revision=avatar.revision
  avatar.select(3,2,portrait)
  assert.equal(avatar.revision,revision)
  portrait.chin+=30
  avatar.select(3,2,portrait)
  assert.equal(avatar.revision,revision+1)
  avatar.select(10,2,portrait)
  const graduate=avatar.create()
  assert.deepEqual(graduate.clothing.profile,portrait)
  assert.equal(graduate.clothing.outer,uniforms[7].kit[0])
  assert.equal(graduate.clothing.glasses,true)
  avatar.select(10,1,portrait)
  const defaultFace=avatar.create()
  assert.equal(defaultFace.clothing.profile,undefined)
  assert.equal(defaultFace.clothing.skin,parseInt(faces[1].tone.slice(1),16))
  defaultFace.dispose()
  graduate.dispose()
})

test('整套人物入校不依赖隐藏的基础头模，换回普通人物后按需加载，失败只在重新选择后重试',async t=>{
  const brush=new Proxy({}, {get:()=>()=>{}})
  const globals={
    self:globalThis,createImageBitmap:async()=>({}),Path2D:class {},
    document:{createElement:()=>({getContext:()=>brush})},
  }
  for(const [key,value] of Object.entries(globals)){
    const old=Object.getOwnPropertyDescriptor(globalThis,key)
    Object.defineProperty(globalThis,key,{value,configurable:true})
    t.after(()=>{
      if(old)Object.defineProperty(globalThis,key,old)
      else Reflect.deleteProperty(globalThis,key)
    })
  }
  let heads=0,drivers=0
  const textures=t.mock.method(TextureLoader.prototype,'loadAsync',async()=>new Texture())
  const warnings=t.mock.method(console,'warn',()=>{})
  t.mock.method(GLTFLoader.prototype,'loadAsync',async function(this:GLTFLoader,path:string){
    if(path==='character/heads.glb'&&++heads<=2)throw Error('missing head')
    if(path==='character/student.glb'&&++drivers===1)throw Error('missing driver')
    const file=path.startsWith('character/')?'assets/'+path:path
    return this.parseAsync(Uint8Array.from(readFileSync(new URL('../../../'+file,import.meta.url))).buffer,'')
  })
  const avatar=new PlayerVisual()
  const prepare=()=>avatar.prepare(true,'selected')
  const first=hazumiTemplate()
  avatar.select(4,first.base,first)
  await prepare()
  await prepare()
  assert.equal(drivers,1)
  assert.equal(avatar.waitingForOutfit,false)
  const fallback=avatar.create()
  assert.ok(fallback.body.layers.isEnabled(0))
  assert.equal(avatar.usesHazumi,true)
  fallback.dispose()
  for(const [name,profile,load] of [
    ['Hazumi',hazumiTemplate(),prepareHazumi],
    ['CampusGuest',guestTemplate(0),()=>prepareGuest(0)],
  ] as const){
    avatar.select(3,profile.base,profile)
    await Promise.all([prepare(),load()])
    assert.equal(heads,0)
    assert.equal(textures.mock.callCount(),0)
    const player=avatar.create()
    assert.ok(player.root.getObjectByName(name)?.visible)
    assert.equal(avatar.waitingForOutfit,false)
    player.dispose()
  }
  assert.equal(drivers,2)
  assert.equal(warnings.mock.callCount(),1)
  const peer=createPerson(2)
  t.after(()=>peer.dispose())
  // A missing crowd atlas must not replace a lightweight face or retry
  // on every frame of the six nearest pedestrians.
  for(let i=0;i<6;i++)assert.equal(avatar.visitor(peer),undefined)
  await avatar.prepareVisitors()
  assert.equal(avatar.visitor(peer),undefined)
  await avatar.prepareVisitors()
  assert.equal(heads,1)
  assert.ok(peer.body.layers.isEnabled(0))
  const natural=async(id:number)=>{
    const profile=naturalTemplate(id)
    avatar.select(3,profile.base,profile)
    await prepare()
    await prepare()
    const player=avatar.create()
    assert.ok(player.root.getObjectByName(id?'FallbackFace':'Skin'))
    player.dispose()
  }
  await natural(1)
  assert.equal(heads,2)

  // A new scene with a complete outfit warms only the common heads on
  // demand. The player's revision must not change when the NPC appears.
  const next=new PlayerVisual(),profile=guestTemplate(0)
  next.select(3,profile.base,profile)
  await next.prepare(true,'selected')
  const revision=next.revision
  assert.equal(heads,2)
  assert.equal(next.visitor(peer),undefined)
  assert.ok(peer.body.layers.isEnabled(0))
  await next.prepareVisitors()
  assert.equal(heads,3)
  const visitor=next.visitor(peer)
  assert.ok(visitor&&peer.root.getObjectByName('Skin'))
  assert.equal(peer.root.getObjectByName('FallbackFace'),undefined)
  assert.equal(next.revision,revision)
  visitor.release()
  assert.ok(peer.body.layers.isEnabled(0))
  await natural(0)
  assert.equal(heads,3)
  assert.equal(warnings.mock.callCount(),3)
  assert.equal(drivers,2)
  avatar.visitor(peer)!.release()
})
