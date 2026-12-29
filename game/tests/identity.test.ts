import assert from 'node:assert/strict'
import {test} from 'node:test'
import {BufferGeometry,Float32BufferAttribute,Group,Mesh,MeshStandardMaterial,Texture,TextureLoader} from 'three'
import {preset,displayName,decodeProfile,measurements,profileKey} from '../platform/identity'
import {fitPart,releasePart} from '../platform/faceFit'
import {readFileSync} from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {loadPortraits,releaseFace,updatePortrait,wearFace} from '../engine/avatar/faces.js'
import {openProfile,PROFILE_KEY} from '../gameplay/profile'

test('角色档案校验类型、索引与极限值，不把姓名作为页面标签',()=>{
  for(const raw of [undefined,null,'','{','[]','{"base":-1}','{"base":"0"}','{"base":4}'])assert.equal(decodeProfile(raw),null)
  const p=preset(2)
  assert.deepEqual(decodeProfile(JSON.stringify(p)),p)
  const result=decodeProfile(JSON.stringify({...p,name:'    <阿>禾  ',hair:10,dye:'4',chin:-345,nose:342.1,eyes:24.7,glasses:'false'}))
  assert.deepEqual(result,{...p,name:'阿禾',chin:-100,nose:100,eyes:25,glasses:false})
  assert.equal(displayName('新'.repeat(30)),'新'.repeat(12))
})

test('GLB 角色单独捏脸，公共网格、材质与表情动画不被覆盖',()=>{
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute([0,16,98,32,47,87,18,-19,91],3))
  const blink=new Float32BufferAttribute([0,0,0,0,-1,0,0,0,0],3)
  blink.name='blink'
  geometry.morphAttributes.position=[blink]
  geometry.morphTargetsRelative=true
  const part={name:'Skin',geometry,material:new MeshStandardMaterial()}
  const custom=fitPart(part,{...preset(),nose:60},'#ddb996')
  assert.notEqual(custom.geometry,part.geometry)
  assert.notEqual(custom.material,part.material)
  assert.equal(part.geometry.getAttribute('position').getZ(0),98)
  assert.ok(custom.geometry.getAttribute('position').getZ(0)>100)
  assert.equal(custom.geometry.morphAttributes.position![0].name,'blink')
  assert.equal(fitPart(part,null,'#ddb996'),part)
  assert.equal(fitPart(part,{...preset(),original:true},'#ddb996'),part)
  releasePart(custom)
})

test('旧八项捏脸在大厅迁入旧版共享档案，修改全部 36 项后跨校区只写一次',()=>{
  const legacy={base:2,name:'阿禾',cheek:63,jaw:-47,chin:38,eyes:-22,spacing:31,brow:-69,nose:78,mouth:53}
  const old=JSON.stringify(legacy)
  for(const embedded of [false,true]){
    const values=new Map<string,string>([[profileKey,old]])
    const get=(key:string)=>values.get(key)??null
    const writes:string[]=[]
    const set=(key:string,raw:string)=>{writes.push(key);values.set(key,raw);return true}
    if(embedded){
      const original=openProfile('xixi',get,set).state
      values.set(PROFILE_KEY,JSON.stringify({...original,portrait:legacy}))
      values.set(profileKey,JSON.stringify(preset(1)))
    }
    const previous=get(profileKey)
    const player=openProfile('yuquan',get,set)
    assert.deepEqual(player.portrait,{...preset(2),...legacy})
    const draft={...player.portrait!,...Object.fromEntries(Object.keys(measurements).map((k,i)=>[k,5*i-93]))}
    assert.equal(player.sculpt(draft,5),'ok')
    for(const area of ['yuquan','zhoushan','xixi','huajiachi']){
      const peer=openProfile(area,get,set)
      assert.deepEqual([peer.look,peer.face,peer.portrait],[5,2,draft])
      assert.equal(peer.sculpt({...draft}),'ok')
    }
    assert.deepEqual(writes,[PROFILE_KEY])
    assert.equal(get(profileKey),previous)
  }
})

test('手册把捏脸、穿搭合并为一次写入，不会覆盖打开后由其他页提交的同脸型改动',()=>{
  const values=new Map<string,string>([[profileKey,JSON.stringify(preset(2))]])
  const get=(key:string)=>values.get(key)??null
  const writes:string[]=[]
  const set=(key:string,raw:string)=>{writes.push(key);values.set(key,raw);return true}
  const main=openProfile('yuquan',get,set)
  const first={...preset(1),name:'春晓',nose:83,hair:2,skin:4,glasses:true}
  assert.equal(main.sculpt(first,6,main.state),'ok')
  assert.deepEqual(writes,[PROFILE_KEY])
  assert.deepEqual([main.look,main.face,main.portrait],[6,1,first])
  assert.equal(main.sculpt(first,6),'ok')
  assert.deepEqual(writes,[PROFILE_KEY],'reapplying the same draft does not write a revision')
  const opened=main.state
  const peer=openProfile('zhoushan',get,set)
  assert.equal(peer.sculpt({...first,nose:38}),'ok')
  assert.equal(main.refresh(),'ok')
  assert.equal(main.sculpt({...first,mouth:14},4,opened),'changed')
  assert.equal(main.portrait?.nose,38)
  assert.equal(main.look,6)
  assert.equal(main.sculpt(preset(2),10),'blocked')
  assert.deepEqual(writes,[PROFILE_KEY,PROFILE_KEY])
  const restored={...preset(1),original:true as const,name:'春晓'}
  assert.equal(main.sculpt(restored,6),'ok')
  assert.equal(main.portrait,null)
  assert.equal(main.state.portrait?.name,'春晓')
  assert.equal(openProfile('xixi',get,set).portrait,null)
  assert.equal(get(profileKey),JSON.stringify(preset(2)))
})

test('浏览器拒绝保存时本页仍可穿戴，权限恢复后只保存到共享档案',()=>{
  let raw:string|null|undefined
  const writes:string[]=[]
  const store=openProfile('xixi',key=>key===PROFILE_KEY?raw:null,(key,value)=>{
    writes.push(key);raw=value;return true
  })
  const draft={...preset(3),chin:19}
  assert.equal(store.sculpt(draft,4),'blocked')
  assert.deepEqual([store.look,store.face,store.portrait],[4,3,draft])
  assert.equal(store.refresh(),'blocked')
  assert.deepEqual(store.state.portrait,draft)
  raw=null
  assert.equal(store.save(),'ok')
  assert.deepEqual(writes,[PROFILE_KEY])
  assert.deepEqual(JSON.parse(raw!).portrait,draft)
})

test('真实脸型切换保持表情和 NPC 不变，最后一个使用者退出才释放自定义网格',async t=>{
  t.mock.method(TextureLoader.prototype,'loadAsync',async()=>new Texture())
  t.mock.method(GLTFLoader.prototype,'loadAsync',function(this:GLTFLoader,path:string){
    const file=readFileSync(new URL('../assets/'+path,import.meta.url))
    return this.parseAsync(Uint8Array.from(file).buffer,'')
  })
  await loadPortraits()
  for(let face=0;face<4;face++){
    const npc=new Group(),actor=new Group()
    const portrait={...preset(face),nose:95,jaw:-50,eyes:80}
    wearFace(npc,npc,face)
    const skin=npc.getObjectByName('Skin') as Mesh
    const original=skin.geometry.attributes.position.array.slice()
    wearFace(actor,actor,face,portrait)
    const player=actor.getObjectByName('Skin') as Mesh
    const custom=player.geometry
    let released=0,releasedSkin=0
    custom.addEventListener('dispose',()=>released++)
    assert.ok(player.material instanceof MeshStandardMaterial)
    player.material.addEventListener('dispose',()=>releasedSkin++)
    assert.notEqual(custom,skin.geometry)
    assert.notDeepEqual(custom.attributes.position.array,original)
    assert.equal(player.morphTargetDictionary?.blink,0)
    updatePortrait(actor,.25,true)
    assert.ok(player.morphTargetInfluences![1]>0)
    assert.equal(skin.morphTargetInfluences![1],0)
    wearFace(actor,actor,face,{...portrait})
    assert.equal(player.geometry,custom)
    const preview=new Group()
    wearFace(preview,preview,face,{...portrait})
    assert.equal((preview.getObjectByName('Skin') as Mesh).geometry,custom)
    wearFace(actor,actor,face,null)
    assert.deepEqual([released,releasedSkin],[0,0])
    releaseFace(preview)
    releaseFace(preview)
    assert.deepEqual([released,releasedSkin],[1,1])
    assert.equal(player.geometry,skin.geometry)
    assert.deepEqual(skin.geometry.attributes.position.array,original)
    releaseFace(actor)
    releaseFace(npc)
    assert.deepEqual([released,releasedSkin],[1,1])
  }
})
