import assert from 'node:assert/strict'
import {test} from 'node:test'
import {SkinnedMesh} from 'three'
import {preset,measurements} from '../../../platform/identity'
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
