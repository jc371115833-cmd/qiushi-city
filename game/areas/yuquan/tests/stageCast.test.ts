import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test,{type TestContext} from 'node:test'
import {Mesh,MeshBasicMaterial,PerspectiveCamera,Raycaster,Scene,Texture,TextureLoader,Vector2,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {guestRigOf,prepareGuest} from '../../../engine/avatar/guests'
import {prepareHazumi} from '../../../engine/avatar/hazumi'
import {guestTemplate,hazumiTemplate} from '../../../platform/identity'
import type {City} from '../src/art/city'
import type {Game} from '../src/game'
import {Encore} from '../src/activities/concert/encore'
import {PlayerVisual} from '../src/art/people/playerVisual'
import {theatreHall} from '../src/art/theatre/theatreHall'
import {Graduation,PHOTO_AT} from '../src/ui/media/graduation'

function cast(t:TestContext){
  // Only the canvas paint and file download are mocked. Exercise the real
  // auditorium, actor rigs, stage props, camera and teardown without WebGL.
  const saved:string[]=[]
  const old=Object.getOwnPropertyDescriptor(globalThis,'document')
  const document={
    body:{appendChild(){}},
    createElement(tag:string){
      if(tag==='a')return {href:'',click(){saved.push(this.href)},remove(){}}
      const canvas={getContext:()=>ctx,toDataURL:()=>'data:image/jpeg;base64,photo'}
      const ctx=new Proxy({canvas},{get:(o,k)=>k==='canvas'?o.canvas:()=>({addColorStop(){}})})
      return canvas
    },
  }
  Object.defineProperty(globalThis,'document',{value:document,configurable:true})
  t.after(()=>{
    if(old)Object.defineProperty(globalThis,'document',old)
    else Reflect.deleteProperty(globalThis,'document')
  })
  const avatar=new PlayerVisual()
  const create=avatar.create.bind(avatar)
  const actors:ReturnType<typeof create>[]=[]
  let released=0
  avatar.create=()=>{
    const actor=create(),dispose=actor.dispose
    actor.dispose=()=>{released++;dispose()}
    actors.push(actor)
    return actor
  }
  return {actors,avatar,saved,released:()=>released}
}

test('永谦乐队重演与换装复用舞台和伴奏，远距离退出也释放独立主角和乐器',t=>{
  const {avatar,actors,released}=cast(t)
  const hall=theatreHall(avatar),run=new Encore()
  const perform=()=>hall.update(0,52,5,.5,run)
  perform()
  const band=hall.root.getObjectByName('永谦 · 返场')!
  const bass=band.getObjectByName('四弦贝斯')!
  const guitar=band.getObjectByName('六弦电吉他')
  assert.ok(guitar instanceof Mesh&&bass)
  let disposed=0
  guitar.geometry.addEventListener('dispose',()=>disposed++)
  guitar.material.addEventListener('dispose',()=>disposed++)
  perform()
  assert.equal(actors.length,1)
  hall.update(200,0,0,.5,null)
  hall.update(0,52,5,.5)
  assert.equal(actors[0].root.parent,null)
  assert.equal(disposed,2)
  assert.equal(released(),1)
  assert.equal(band.visible,false)
  perform()
  assert.equal(actors[1].root.parent,band)
  assert.notEqual(band.getObjectByName('六弦电吉他'),guitar)
  avatar.select(1,2)
  perform()
  assert.equal(actors[1].root.parent,null)
  assert.equal(actors[2].root.parent,band)
  assert.equal(band.getObjectByName('四弦贝斯'),bass)
  hall.update(0,52,5,.5)
  assert.equal(released(),3)
})

function photo(t:TestContext){
  const crew=cast(t)
  const city={
    avatar:crew.avatar,scene:new Scene(),camera:new PerspectiveCamera(),draw(){},
    s:{plain:new MeshBasicMaterial(),trim:new MeshBasicMaterial(),lit:new MeshBasicMaterial()},
    renderer:{getSize:()=>new Vector2(844,390),getPixelRatio:()=>1,setSize(){},setPixelRatio(){}},
  } as unknown as City
  const game={fx(){},sfx(){},journal:{km:1,jobs:{},seals:[],cats:[]}} as unknown as Game
  return {...crew,show:new Graduation(city,game),camera:city.camera}
}

test('毕业合影结束可保存照片，跳过和连续重播都只保留四名同学和布景',t=>{
  const {show,actors,saved,released}=photo(t)
  const scenery=show.root.children.slice()
  const classmates=show['cast'].filter(actor=>actor!==undefined)
  assert.equal(classmates.length,4)
  for(const classmate of classmates){
    assert.ok(classmate.root.getObjectByName('毕业学士帽'))
    assert.equal(classmate.clothing.cap,0,'学士帽下不应另有棒球帽')
  }
  show.start()
  show.update(PHOTO_AT,.02)
  show.capture()
  show.finish()
  show.finish()
  show.save()
  assert.ok(show.ready)
  assert.deepEqual(saved,['data:image/jpeg;base64,photo'])
  assert.equal(released(),1)
  assert.equal(actors[0].root.parent,null)
  show.start()
  assert.equal(show.ready,false)
  assert.equal(actors[1].root.parent,show.root)
  show.start()
  assert.equal(actors[1].root.parent,null)
  assert.equal(actors[2].root.parent,show.root)
  show.finish()
  assert.equal(released(),3)
  assert.equal(show.root.visible,false)
  assert.deepEqual(show.root.children,scenery)
})

test('毕业合影挥手、起跳和落地时学士帽避开双眼，已有头盔不叠戴',async t=>{
  const {show,avatar,actors,camera}=photo(t)
  for(const [key,value] of Object.entries({self:globalThis,createImageBitmap:async()=>({}),Path2D:class {}})){
    const old=Object.getOwnPropertyDescriptor(globalThis,key)
    Object.defineProperty(globalThis,key,{value,configurable:true})
    t.after(()=>{if(old)Object.defineProperty(globalThis,key,old);else Reflect.deleteProperty(globalThis,key)})
  }
  t.mock.method(TextureLoader.prototype,'loadAsync',async()=>new Texture())
  t.mock.method(GLTFLoader.prototype,'loadAsync',async function(this:GLTFLoader,path:string){
    const file=path.startsWith('character/')?'assets/'+path:path
    return this.parseAsync(Uint8Array.from(readFileSync(new URL('../../../'+file,import.meta.url))).buffer,'')
  })
  camera.aspect=1600/990
  for(const kind of ['light','student','hazumi',0,2,3,7] as const){
    const profile=typeof kind==='number'?guestTemplate(kind):kind==='hazumi'?hazumiTemplate():null
    avatar.select(3,profile?.base??0,profile)
    await avatar.prepare(kind!=='light','selected')
    if(typeof kind==='number')assert.ok(await prepareGuest(kind))
    if(kind==='hazumi')assert.ok(await prepareHazumi())
    show.start()
    const me=actors.at(-1)!,guest=guestRigOf(me.root)
    const hat=me.root.getObjectByName('毕业学士帽')
    if(typeof kind==='number')assert.ok(guest)
    if(kind==='student')assert.ok(me.root.getObjectByName('Skin'))
    if(kind===7){assert.equal(hat,undefined);show.finish();continue}
    assert.ok(hat instanceof Mesh)
    for(const t of [5.5,PHOTO_AT,8.6]){
      show.update(t,.02)
      show.root.updateMatrixWorld(true)
      const eye=new Vector3()
      if(guest)guest.faceCenter(eye)
      else if(kind==='hazumi'){
        const left=me.root.getObjectByName('Eye_L')
        assert.ok(left instanceof Mesh)
        left.localToWorld(left.geometry.boundingBox!.getCenter(eye))
      }else me.controls.eyes.getWorldPosition(eye)
      const direction=eye.clone().sub(camera.position)
      const ray=new Raycaster(camera.position,direction.clone().normalize(),0,direction.length())
      assert.equal(ray.intersectObject(hat,false).length,0,`${kind} @ ${t}s`)
      const crown=-hat.worldToLocal(eye).y
      assert.ok(crown>.12&&crown<.18,`${kind} @ ${t}s 帽板离眼睛 ${crown} m`)
    }
    show.finish()
  }
})
