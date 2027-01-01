import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test,{type TestContext} from 'node:test'
import {Group,Mesh,MeshStandardMaterial,SkinnedMesh,Texture} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {guestFiles,guestTemplate,hazumiTemplate} from '../platform/identity'
import {workshop} from '../gameplay/workshop/index'
import {bindPlayerOutfit,preparePlayerOutfit} from '../ui/session/outfit'
import {publishModules,type ActiveModule} from '../platform/workshop/access'
import {releaseOutfit} from '../engine/avatar/appearance.js'
import {characterAsset} from '../engine/avatar/characterAsset'
import {equipGuest,guestRigOf,prepareGuest,removeGuest,syncGuest} from '../engine/avatar/guests'
import {displayHazumi,hazumiReady,prepareHazumi} from '../engine/avatar/hazumi'

class Bitmap {
  closed=0
  close(){this.closed++}
}

function browser(t:TestContext){
  t.mock.timers.enable({apis:['setTimeout']})
  const globals={
    self:globalThis,window:Object.assign(new EventTarget(),{setTimeout}),
    ImageBitmap:Bitmap,createImageBitmap:async()=>new Bitmap(),
  }
  for(const [key,value] of Object.entries(globals)){
    const old=Object.getOwnPropertyDescriptor(globalThis,key)
    Object.defineProperty(globalThis,key,{value,configurable:true})
    t.after(()=>{
      if(old)Object.defineProperty(globalThis,key,old)
      else Reflect.deleteProperty(globalThis,key)
    })
  }
  t.after(()=>publishModules(new Map()))
  return globals.window
}
function enable(id:string,url=id){
  publishModules(new Map([[id,{settings:{},assets:{[id+'.glb']:url}}]]))
}
function latch(){
  let open!:()=>void
  const wait=new Promise<void>(resolve=>{open=resolve})
  return {open,wait}
}
function fixture(){
  const image=new Bitmap()
  const map=new Texture(image as unknown as ImageBitmap)
  const material=new MeshStandardMaterial({map,emissiveMap:map.clone()})
  const scene=new Mesh(undefined,[material,material])
  const disposed=[0,0,0,0]
  ;[scene.geometry,material,map,material.emissiveMap!].forEach((item,i)=>{
    item.addEventListener('dispose',()=>disposed[i]++)
  })
  return {scene,check:(n:number)=>{
    assert.equal(image.closed,n)
    assert.deepEqual(disposed,[n,n,n,n])
  }}
}

test('同 ID 更新与卸载只回收已无使用者的那一版，重复贴图共享位图',async t=>{
  browser(t)
  const old=fixture(),next=fixture()
  const loader=t.mock.method(GLTFLoader.prototype,'loadAsync',async(url:string)=>url==='a'?old:next)
  const slot=characterAsset('actor',async scene=>scene)
  enable('actor','a')
  const left=slot.acquire()!,right=slot.acquire()!
  assert.equal(left.ready,right.ready)
  assert.ok(await left.ready)
  enable('actor','a')
  assert.equal(left.get(),old.scene)
  enable('actor','b')
  assert.equal(left.get(),undefined)
  assert.ok(await slot.prepare())
  assert.equal(slot.get(),next.scene)
  left.release()
  left.release()
  old.check(0)
  publishModules(new Map())
  assert.equal(slot.acquire(),undefined)
  next.check(1)
  right.release()
  old.check(1)
  assert.equal(loader.mock.callCount(),2)
})

test('过期加载、绑定中途停用和适配失败均只回收自己的资源',async t=>{
  const events=browser(t)
  const errors:string[]=[]
  events.addEventListener('qiushi-module-error',e=>errors.push((e as CustomEvent).detail.id))
  t.mock.method(console,'warn',()=>{})
  const first=fixture(),active=fixture(),stale=fixture(),broken=fixture()
  const download=latch(),startFit=latch(),fit=latch()
  t.mock.method(GLTFLoader.prototype,'loadAsync',async(url:string)=>{
    if(url==='a'){await download.wait;return first}
    return url==='b'?active:url==='c'?stale:broken
  })
  const slot=characterAsset('optional',async scene=>{
    if(scene===stale.scene){startFit.open();await fit.wait}
    if(scene===broken.scene)throw Error('unsupported rig')
    return scene
  })
  enable('optional','a')
  const old=slot.prepare()
  await Promise.resolve()
  publishModules(new Map())
  enable('optional','b')
  assert.ok(await slot.prepare())
  download.open()
  assert.equal(await old,false)
  assert.equal(slot.get(),active.scene)
  first.check(1)
  active.check(0)
  enable('optional','c')
  const fitting=slot.prepare()
  await startFit.wait
  publishModules(new Map())
  fit.open()
  assert.equal(await fitting,false)
  stale.check(1)
  assert.deepEqual(errors,[])
  enable('optional','d')
  assert.equal(await slot.prepare(),false)
  assert.deepEqual(errors,['optional'])
  broken.check(1)
  active.check(1)
})

test('只预热当前选择，快速重穿沿用下载，闲置后有界释放',async t=>{
  browser(t)
  const a=fixture(),b=fixture(),gate=latch()
  const loader=t.mock.method(GLTFLoader.prototype,'loadAsync',async(url:string)=>{
    if(url==='a')return a
    await gate.wait
    return b
  })
  const first=characterAsset('first',async scene=>scene)
  const second=characterAsset('second',async scene=>scene)
  publishModules(new Map<string,ActiveModule>([
    ['first',{settings:{},assets:{'first.glb':'a'}}],
    ['second',{settings:{},assets:{'second.glb':'b'}}],
  ]))
  assert.ok(await first.prepare())
  const ready=second.prepare()
  a.check(1)
  const x=second.acquire()!
  x.release()
  const y=second.acquire()!
  assert.equal(y.ready,ready)
  await Promise.resolve()
  t.mock.timers.tick(60000)
  gate.open()
  assert.ok(await ready)
  y.release()
  await Promise.resolve()
  b.check(0)
  t.mock.timers.tick(5000)
  b.check(1)
  assert.equal(second.get(),undefined)
  assert.equal(loader.mock.callCount(),2)
})

test('只查看角色卡时从下载完成起计时，取消与同 ID 缺失资源都不续用旧贴图',async t=>{
  browser(t)
  const first=fixture(),second=fixture()
  const gate=latch()
  t.mock.method(GLTFLoader.prototype,'loadAsync',async(url:string)=>{
    if(url==='a'){await gate.wait;return first}
    return second
  })
  const card=characterAsset('card',async scene=>scene)
  enable('card','a')
  const ready=card.prepare()
  await Promise.resolve()
  t.mock.timers.tick(60000)
  gate.open()
  assert.ok(await ready)
  t.mock.timers.tick(44000)
  first.check(0)
  assert.equal(card.get(),first.scene)
  t.mock.timers.tick(46000)
  first.check(1)
  enable('card','b')
  assert.ok(await card.prepare())
  publishModules(new Map([['card',{settings:{},assets:{}}]]))
  assert.equal(card.get(),undefined)
  second.check(1)
})

test('退出羽澄试穿后立即进校，缓存命中也要等到骨架完成才交接',async t=>{
  browser(t)
  const portrait=hazumiTemplate()
  const load=t.mock.method(GLTFLoader.prototype,'loadAsync',async()=>({scene:new Group()}))
  t.mock.method(workshop,'refresh',async()=>{})
  enable('hazumi')
  assert.ok(await prepareHazumi())
  const preview=displayHazumi(new Group(),portrait,true)
  assert.ok(preview)
  preview.dispose()
  await Promise.resolve()
  t.mock.timers.tick(2000)
  await preparePlayerOutfit(portrait)
  t.mock.timers.tick(44000)
  assert.ok(hazumiReady())
  const next=displayHazumi(new Group(),portrait,true)
  assert.ok(next)
  assert.equal(load.mock.callCount(),1)
  next.dispose()
  await Promise.resolve()
  t.mock.timers.tick(2501)
  assert.equal(hazumiReady(),false)
})

test('漫游预览关闭或中途换装不会打断实机同款角色，也不会恢复旧试穿',async t=>{
  browser(t)
  const load=(path:string)=>new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(new URL(path,import.meta.url))).buffer,'',
  )
  const id=guestFiles[9]
  const [player,preview,outfit]=await Promise.all([
    load('../assets/character/student.glb'),load('../assets/character/student.glb'),
    load('../expansions/'+id+'/'+id+'.glb'),
  ])
  let disposed=0
  const model=outfit.scene.getObjectByProperty('isSkinnedMesh',true)
  assert.ok(model instanceof SkinnedMesh)
  model.geometry.addEventListener('dispose',()=>disposed++)
  const gate=latch()
  t.mock.method(GLTFLoader.prototype,'loadAsync',async()=>{await gate.wait;return outfit})
  enable(id)
  const portrait=guestTemplate(9)
  const live=new Group().add(player.scene),mirror=new Group().add(preview.scene)
  equipGuest(live,player.scene,portrait)
  const ready=prepareGuest(9)
  equipGuest(mirror,preview.scene,portrait)
  releaseOutfit(mirror)
  gate.open()
  assert.ok(await ready)
  assert.ok(guestRigOf(live))
  assert.equal(guestRigOf(mirror),undefined)
  equipGuest(mirror,preview.scene,portrait)
  assert.ok(guestRigOf(mirror))
  const mesh=(host:Group)=>host.getObjectByName('CampusGuest')!.getObjectByProperty('isSkinnedMesh',true) as SkinnedMesh
  assert.equal(mesh(live).material,mesh(mirror).material)
  assert.equal(mesh(live).geometry,mesh(mirror).geometry)
  assert.notEqual(mesh(live).skeleton,mesh(mirror).skeleton)
  publishModules(new Map())
  releaseOutfit(mirror)
  assert.ok(preview.scene.visible&&!player.scene.visible)
  syncGuest(live)
  assert.equal(disposed,0)
  removeGuest(live)
  assert.ok(player.scene.visible)
  assert.equal(disposed,1)
})

test('首次进校先恢复工坊，慢于基础头部的整套角色也在首帧同步穿好',async t=>{
  browser(t)
  const restore=latch(),decode=latch(),started=latch()
  const id=guestFiles[9],portrait=guestTemplate(9)
  const load=(path:string)=>new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(new URL(path,import.meta.url))).buffer,'',
  )
  const [base,model]=await Promise.all([
    load('../assets/character/student.glb'),load('../expansions/'+id+'/'+id+'.glb'),
  ])
  const refresh=t.mock.method(workshop,'refresh',async()=>{await restore.wait;enable(id)})
  const fetch=t.mock.method(GLTFLoader.prototype,'loadAsync',async(url:string)=>{
    assert.equal(url,id)
    started.open()
    await decode.wait
    return model
  })
  await preparePlayerOutfit(null)
  assert.equal(refresh.mock.callCount(),0)
  const host=new Group().add(base.scene)
  const draws:number[]=[]
  const sync=bindPlayerOutfit({look:3,face:portrait.base,portrait},(_,__,skin)=>{
    draws.push(skin?.guest??-1)
    // Yuquan selects the outfit, then waits for up to two student.glb
    // download attempts before creating the first actor.
    t.mock.timers.tick(44000)
    equipGuest(host,base.scene,skin)
  })
  const opening=preparePlayerOutfit(portrait).then(sync)
  await Promise.resolve()
  assert.equal(fetch.mock.callCount(),0)
  restore.open()
  await started.wait
  t.mock.timers.tick(2200)
  await Promise.resolve()
  assert.deepEqual(draws,[])
  decode.open()
  await opening
  const rig=guestRigOf(host)
  assert.ok(rig)
  assert.equal(base.scene.visible,false)
  sync()
  assert.equal(guestRigOf(host),rig)
  assert.equal(fetch.mock.callCount(),1)
  assert.deepEqual(draws,[9])
  removeGuest(host)
})

test('换装时保留正在显示的人物，快速改选或禁用后迟到的模型不得覆盖新选择',async t=>{
  browser(t)
  const gate=latch(),started=latch()
  const id='hazumi',coat=hazumiTemplate()
  const next={look:3,face:2,portrait:null as typeof coat|null}
  const frames:string[]=[]
  const sync=bindPlayerOutfit(next,(look,_,portrait)=>frames.push(portrait?.hazumi?id:'look'+look))
  const load=t.mock.method(GLTFLoader.prototype,'loadAsync',async()=>{
    started.open()
    await gate.wait
    return fixture()
  })
  sync()
  enable(id)
  next.portrait=coat
  const first=sync()
  await started.wait
  assert.equal(sync(),first)
  assert.deepEqual(frames,['look3'])
  next.look=5
  next.portrait=null
  sync()
  publishModules(new Map())
  gate.open()
  await first
  assert.deepEqual(frames,['look3','look5'])
  next.portrait=coat
  sync()
  assert.equal(frames.at(-1),'look5')
  assert.equal(next.portrait.hazumi,true)
  assert.equal(load.mock.callCount(),1)
})

test('损坏或失去响应的选中造型能退出加载，旧超时不能误伤新版本',async t=>{
  const events=browser(t)
  const errors:string[]=[]
  events.addEventListener('qiushi-module-error',e=>errors.push((e as CustomEvent).detail.id))
  const gate=latch(),first=fixture(),second=fixture(),late=fixture()
  t.mock.method(GLTFLoader.prototype,'loadAsync',async(url:string)=>{
    if(url==='b')return second
    await gate.wait
    return url==='a'?first:late
  })
  const skin=characterAsset('versioned',async scene=>scene)
  enable('versioned','a')
  const a=skin.prepare(800)
  await Promise.resolve()
  enable('versioned','b')
  assert.equal(await skin.prepare(800),true)
  t.mock.timers.tick(801)
  assert.equal(await a,false)
  assert.equal(skin.get(),second.scene)
  assert.deepEqual(errors,[])
  enable('versioned','c')
  const timeout=skin.prepare(800)
  await Promise.resolve()
  t.mock.timers.tick(801)
  assert.equal(await timeout,false)
  assert.deepEqual(errors,['versioned'])
  gate.open()
  await new Promise(r=>setImmediate(r))
  first.check(1)
  late.check(1)
  assert.equal(skin.get(),undefined)
})

test('换装等待期间停用仍在显示的旧造型，立刻退回原脸并继续等待新造型',async t=>{
  browser(t)
  const gate=latch(),started=latch()
  const first=guestFiles[9],next=guestFiles[10]
  t.mock.method(GLTFLoader.prototype,'loadAsync',async(url:string)=>{
    if(url===next){started.open();await gate.wait}
    return fixture()
  })
  publishModules(new Map([first,next].map(id=>[id,{settings:{},assets:{[id+'.glb']:id}}])))
  const saved=guestTemplate(9),target=guestTemplate(10)
  const profile={look:3,face:saved.base,portrait:saved}
  const frames:(number|undefined)[]=[]
  const sync=bindPlayerOutfit(profile,(_,__,portrait)=>frames.push(portrait?.guest))
  await sync()
  profile.portrait=target
  profile.face=target.base
  const pending=sync()
  await started.wait
  enable(next)
  assert.equal(sync(),pending)
  assert.deepEqual(frames,[9,undefined])
  assert.equal(profile.portrait.guest,10)
  gate.open()
  await pending
  assert.deepEqual(frames,[9,undefined,10])
})

test('工坊试穿和进校共用模型超时，迟到的试穿不能覆盖重试或泄漏贴图',async t=>{
  const events=browser(t)
  const errors:string[]=[]
  events.addEventListener('qiushi-module-error',e=>errors.push((e as CustomEvent).detail.id))
  const gate=latch(),old=[fixture(),fixture()]
  t.mock.method(GLTFLoader.prototype,'loadAsync',async(url:string)=>{
    if(url==='new')return fixture()
    await gate.wait
    return old[Number(url)]
  })
  for(const [i,id] of ['hazumi',guestFiles[10]].entries()){
    const prepare=()=>i===0?prepareHazumi():prepareGuest(10)
    enable(id,String(i))
    const pending=prepare()
    await Promise.resolve()
    t.mock.timers.tick(15001)
    assert.equal(errors.at(-1),id)
    assert.equal(await pending,false)
    enable(id,'new')
    assert.ok(await prepare())
  }
  gate.open()
  await new Promise(r=>setImmediate(r))
  for(const item of old)item.check(1)
  assert.deepEqual(errors,['hazumi',guestFiles[10]])
})
