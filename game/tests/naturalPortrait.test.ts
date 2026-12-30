import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test,{type TestContext} from 'node:test'
import {Mesh,PerspectiveCamera,PointLight,Scene,SkinnedMesh,Texture,TextureLoader,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {openProfile,usesDuo} from '../gameplay/profile'
import {animeTemplate,naturalTemplate,hazumiTemplate,guestTemplate,guestIndex,guestNames,guestFiles,template,decodeProfile} from '../platform/identity'
import {editPortrait} from '../platform/faceFit'
import {guestStudents,portraitOptions,requestCharacter} from '../ui/portraitMenu'
import {publishModules} from '../platform/workshop/access'
import {visiblePortrait,characterModule} from '../engine/avatar/selection'
import {prepareHazumi} from '../engine/avatar/hazumi'
import {loadPortraits} from '../engine/avatar/faces.js'
import {PlayerVisual} from '../areas/yuquan/src/art/people/playerVisual'
import {dress,prepareCampusPortraits} from '../engine/avatar/appearance.js'
import {guestRigOf,prepareGuest} from '../engine/avatar/guests'
import {createWalker} from '../engine/avatar/walker.js'
import {createChaseCamera} from '../engine/camera/chase.js'

function storage(){
  const slots=new Map<string,string>()
  return (area='yuquan')=>openProfile(area,k=>slots.get(k)??null,(key,value)=>{
    slots.set(key,value)
    return true
  })
}

test('九个整模在七校共享，同性别的不同造型不会相互覆盖',()=>{
  const options=guestStudents
  const open=storage()
  assert.deepEqual(options.map(p=>p.name),guestNames)
  assert.equal(new Set(guestFiles).size,9)
  for(const [i,item] of options.entries()){
    const draft={...guestTemplate(i),name:'新同学'}
    assert.equal(item.base,draft.base)
    assert.equal(open('yuquan').sculpt(draft),'ok')
    for(const campus of ['yuquan','zhoushan','huajiachi','xixi','haining','zhijiang','yiwu']){
      const state=open(campus)
      assert.deepEqual(state.portrait,draft)
      assert.equal(guestIndex(state.portrait),i)
    }
    for(const guest of [-1,.5,9,null,'0',draft.base===2?2:0]){
      assert.equal(decodeProfile(JSON.stringify({...draft,guest}))?.guest,undefined)
    }
  }
  assert.equal(open().sculpt(animeTemplate(1)),'ok')
  assert.equal(guestIndex(open().portrait),undefined)
})

test('林川和苏禾保留原始编号，日常、原画及旧写实存档保持独立',()=>{
  const options=portraitOptions(true,false,true)
  assert.deepEqual(options.map(p=>[p.name,p.base]),[['林川',0],['苏禾',2]])
  assert.deepEqual(portraitOptions(true).map(p=>p.name),['明远','书宁'])
  const decode=(value:unknown)=>decodeProfile(JSON.stringify(value))
  for(const id of [0,1]){
    const saved=naturalTemplate(id)
    assert.equal(saved.base,options[id].base)
    assert.equal(guestIndex(saved),undefined)
    assert.equal(saved.template,id)
    assert.equal(saved.hair,id===0?4:2)
    assert.ok(saved.natural&&saved.realistic&&!saved.anime)
    assert.deepEqual(decode(saved),saved)
    assert.deepEqual(decode({...template(id),realistic:true}),{...template(id),realistic:true})
    assert.equal(decode({...saved,realistic:false})?.natural,undefined)
    assert.equal(decode({...saved,base:1})?.natural,undefined)
    const mixed=decode({...saved,anime:true})
    assert.ok(mixed?.anime&&!mixed.natural&&!mixed.realistic)
  }
  assert.equal(decode({...template(3),realistic:true,natural:true})?.natural,undefined)
})

test('工坊确认后跨校区读取日常捏脸，切换同风格同学和服装不会覆盖编辑结果',()=>{
  for(const id of [0,1]){
    const open=storage()
    const draft={...naturalTemplate(id),name:'小禾',jaw:73,eyeOpen:-25,glasses:true,dye:2,build:3,uniform:true}
    const saved={...draft}
    assert.equal(open().sculpt(draft),'ok')
    draft.jaw=-12
    const away=open('zhoushan')
    assert.ok(usesDuo(away.state))
    assert.deepEqual(away.portrait,saved)
    const alternate=naturalTemplate(1-id)
    assert.equal(away.choose(6,alternate.base),'ok')
    const west=open('xixi')
    assert.deepEqual(west.portrait,{...alternate,name:saved.name,uniform:true})
    assert.deepEqual(west.state.portrait,saved)
    assert.equal(west.choose(3,saved.base),'ok')
    assert.deepEqual(open().portrait,saved)
    const anime={...animeTemplate(id),expression:2,intensity:73}
    assert.equal(open().sculpt(anime),'ok')
    assert.deepEqual(open().portrait,anime)
    assert.equal(open().sculpt(saved),'ok')
    assert.deepEqual(open().portrait,saved)
  }
})

// Node has no browser image decoder. Read the actual asset files, parse the
// GLBs and bind their skeletons, replacing only the DOM and image APIs.
function loadAssets(t:TestContext,requests?:string[]){
  const brush=new Proxy({},{get:()=>()=>{}})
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
  const read=(path:string)=>{
    requests?.push(path)
    return readFileSync(new URL((path.startsWith('expansions/') ? '../' : '../assets/') + path, import.meta.url))
  }
  t.mock.method(TextureLoader.prototype,'loadAsync',async(path:string)=>{
    assert.ok(read(path).length>0)
    return new Texture()
  })
  return t.mock.method(GLTFLoader.prototype,'loadAsync',function(this:GLTFLoader,path:string){
    return this.parseAsync(Uint8Array.from(read(path)).buffer,'')
  })
}

test('玉泉首次进入保留完整经典人像，切换日常才取备用脸型和肤色贴图',async t=>{
  const requests:string[]=[]
  loadAssets(t,requests)
  const visual=new PlayerVisual()
  const count=(file:string)=>requests.filter(p=>p==='character/'+file).length
  await visual.prepare(true,'selected')
  const classic=visual.create()
  assert.ok(classic.root.getObjectByName('Skin'))
  classic.dispose()
  for(const file of ['student.glb','heads.glb','hair-cards.glb'])assert.equal(count(file),1,file)
  for(const file of ['studies.glb','portrait-atlas.png','dawn.png','scholar-head.glb'])assert.equal(count(file),0,file)
  await loadPortraits(false,'study')
  assert.equal(count('portrait-atlas.png'),0)
  visual.select(3,2,naturalTemplate(1))
  const stale=visual.prepare(true,'selected')
  const pending=visual.create()
  assert.ok(!(pending.root.getObjectByName('Skin') as Mesh).geometry.attributes.studyUv)
  pending.dispose()
  visual.select(3,0,null)
  const revision=visual.revision
  await Promise.all([stale,visual.prepare(true,'selected')])
  assert.equal(visual.revision,revision+1,'迟到的人像不应让当前角色再重建一次')
  visual.select(3,2,naturalTemplate(1))
  await visual.prepare(true,'selected')
  const student=visual.create()
  assert.ok((student.root.getObjectByName('Skin') as Mesh).geometry.attributes.studyUv)
  student.dispose()
  visual.select(3,0,null)
  await visual.prepare(true,'selected')
  for(const file of ['student.glb','heads.glb','hair-cards.glb','studies.glb','portrait-atlas.png'])assert.equal(count(file),1,file)
  assert.equal(count('dawn.png'),0)
})

test('同一整模独立驱动漫游与玉泉，骑行、换回日常和迟到的下载都不串模',async t=>{
  loadAssets(t)
  const portrait=guestTemplate(0)
  const walker=createWalker(new Scene(),undefined)
  const visual=new PlayerVisual()
  visual.select(3,portrait.base,portrait)
  await Promise.all([walker.ready,prepareCampusPortraits(portrait),visual.prepare(true)])
  const actor=visual.create()
  t.after(()=>actor.dispose())
  const wear=(p:typeof portrait)=>dress(walker.root,3,{face:p.base,portrait:p})
  wear(portrait)
  const rig=guestRigOf(walker.root),hero=guestRigOf(actor.root)
  assert.ok(rig&&hero&&rig!==hero)
  const driver=walker.root.getObjectByName('casual-walker')!.parent!
  assert.equal(driver.visible,false)
  assert.equal(walker.clone().getObjectByName('CampusGuest'),undefined)
  const wrist=()=>rig.right.hand.getWorldPosition(new Vector3())
  const step=(bike?:{phase:number,steer:number,kind:string})=>
    walker.update(.04,4,0,false,undefined,bike,undefined,undefined,undefined)
  step()
  const before=wrist()
  const camera=new PerspectiveCamera(),fill=new PointLight()
  const chase=createChaseCamera(camera,[],()=>0,{})
  const head=driver.getObjectByName('head')!
  assert.ok(chase.portrait(head,fill,false,rig).equals(rig.faceCenter(new Vector3())))
  step({phase:1,steer:.2,kind:'bike'})
  assert.ok(wrist().distanceTo(before)>.08)
  actor.stride?.(5,.04)
  actor.pose('ride',.38,1)
  assert.ok(hero.faceCenter(new Vector3()).toArray().every(Number.isFinite))
  wear(guestTemplate(7))
  wear(naturalTemplate(1))
  assert.ok(await prepareGuest(7))
  assert.equal(driver.visible,true)
  assert.equal(walker.root.getObjectByName('CampusGuest'),undefined)
  const eye=head.getWorldPosition(new Vector3())
  eye.y+=.046
  assert.ok(chase.portrait(head,fill,false,guestRigOf(walker.root)).equals(eye))
  assert.equal(guestRigOf(actor.root),hero)
})

test('日常角色载入游戏后保留捏脸和蒙皮，切回原画再切回日常不串模型',async t=>{
  const loader=loadAssets(t)
  const visual=new PlayerVisual()
  await visual.prepare(true)
  const illustratedLoads=()=>loader.mock.calls.filter(c=>String(c.arguments[0]).endsWith('scholar-head.glb')).length
  assert.equal(illustratedLoads(),0,'经典造型不应预载原画模型')
  for(const id of [0,1]){
    const open=storage()
    const portrait={...naturalTemplate(id),name:'新同学',chin:-28,glasses:true}
    assert.equal(open().sculpt(portrait),'ok')
    const player=open()
    visual.select(player.look,player.face,player.portrait)
    const actor=visual.create(),low=visual.create(true)
    assert.deepEqual(low.root.userData.appearance,portrait)
    const part=(name:string)=>{
      const obj=actor.root.getObjectByName(name)
      assert.ok(obj instanceof Mesh&&obj.visible,name)
      const pos=obj.geometry.attributes.position
      assert.ok(pos.count>0&&pos.array.every(Number.isFinite),name)
      return obj
    }
    const skin=part('Skin'),hair=part('Hair'),outfit=part('Campus wardrobe')
    part('Fringe')
    assert.ok(actor.root.getObjectByName('Jewellery')?.visible)
    assert.equal(skin.geometry.attributes.studyUv.count,skin.geometry.attributes.position.count)
    assert.equal(actor.root.getObjectByName('Scholar'),undefined)
    assert.ok(outfit instanceof SkinnedMesh)
    assert.equal(outfit.skeleton,(actor.root.getObjectByName('casual-walker') as SkinnedMesh).skeleton)
    for(const mode of ['idle','run','ride','glide'] as const){
      actor.pose(mode,.38,1)
      actor.root.updateMatrixWorld(true)
      const point=outfit.getVertexPosition(0,new Vector3())
      assert.ok(point.toArray().every(Number.isFinite))
    }
    const before=skin.geometry.attributes.position.array.slice()
    const editor=editPortrait(actor.root)!
    editor.update({...portrait,chin:78,eyes:65})
    assert.ok(editor.skin.geometry.attributes.position.array.some((v:number,i:number)=>v!==before[i]))
    editor.dispose()
    visual.select(3,portrait.base,animeTemplate(id))
    await visual.prepare(true)
    assert.equal(illustratedLoads(),1,'切换原画角色只需加载一次')
    assert.ok(!loader.mock.calls.some(c=>String(c.arguments[0]).includes('hazumi.glb')))
    const anime=visual.create()
    assert.ok(anime.root.getObjectByName('Scholar locks'))
    assert.notEqual((anime.root.getObjectByName('Campus wardrobe') as Mesh).geometry,outfit.geometry)
    visual.select(3,portrait.base,open().portrait)
    const restored=visual.create()
    assert.equal((restored.root.getObjectByName('Hair') as Mesh).geometry,hair.geometry)
    const after=(restored.root.getObjectByName('Skin') as Mesh).geometry.attributes.position.array
    assert.ok(after.length===before.length&&after.every((v,i)=>v===before[i]))
    for(const model of [actor,low,anime,restored])model.dispose()
  }
})

test('日常两位学生换校服后仍符合原模型身材比例，行走和跑步的鞋底高度正常',async t=>{
  const {studentMeasurements}=await import('../platform/studentMeasurements')
  loadAssets(t)
  const visual=new PlayerVisual()
  await visual.prepare(true)
  for(const id of [0,1])for(const uniform of [false,true]){
    const source=studentMeasurements[id]
    await t.test(source.id+(uniform?' 校服':' 日常'),ctx=>{
      const profile={...naturalTemplate(id),uniform}
      visual.select(3,profile.base,profile)
      const actor=visual.create()
      ctx.after(()=>actor.dispose())
      actor.pose('idle',.5)
      // Level the head while retaining the natural resting position of the
      // shoulders, arms and hips. Measure the visible GLB, not the driver.
      const head=actor.controls.head
      head.parent!.getWorldQuaternion(head.quaternion).invert()
      actor.syncModel?.()
      actor.root.updateMatrixWorld(true)
      const body=actor.root.getObjectByName('casual-walker')
      assert.ok(body instanceof SkinnedMesh)
      const point=new Vector3()
      const sole=(side:string)=>{
        let y=Infinity
        for(const index of body.userData.soles[side])
          y=Math.min(y,body.getVertexPosition(index,point).applyMatrix4(body.matrixWorld).y)
        return y
      }
      const left=sole('_L'),right=sole('_R'),floor=Math.min(left,right)
      const joint=(name:string)=>actor.root.getObjectByName(name)!.getWorldPosition(new Vector3())
      const level=(name:string)=>(joint(name+'_L').y+joint(name+'_R').y)/2-floor
      const span=(a:string,b:string)=>['_L','_R'].reduce((sum,s)=>sum+joint(a+s).distanceTo(joint(b+s)),0)/2
      const front=joint('Skin').z+.05
      let crown=-Infinity,chin=Infinity
      for(const name of ['Skin','Hair','Fringe']){
        const part=actor.root.getObjectByName(name)
        assert.ok(part instanceof Mesh&&part.visible,name)
        const vertices=part.geometry.attributes.position
        for(let i=0;i<vertices.count;i++){
          point.fromBufferAttribute(vertices,i).applyMatrix4(part.matrixWorld)
          crown=Math.max(crown,point.y)
          if(name==='Skin'&&point.z>front)chin=Math.min(chin,point.y)
        }
      }
      const height=crown-floor
      const ratios={
        shoulder:level('upperarm'),width:joint('upperarm_L').distanceTo(joint('upperarm_R')),
        hip:level('thigh'),knee:level('calf'),ankle:level('foot'),
        upper:span('upperarm','forearm'),lower:span('forearm','hand'),
        thigh:span('thigh','calf'),shin:span('calf','foot'),
      }
      const errors:string[]=[]
      function compare(label:string,actual:number,expected:number,tolerance:number){
        if(!(Math.abs(actual-expected)<tolerance))errors.push(label+' '+actual.toFixed(5)+' vs '+expected.toFixed(5))
      }
      compare('idle left sole',left,0,.016)
      compare('idle right sole',right,0,.016)
      compare('heads',height/(crown-chin),source.height/(source.height-source.chin),.08)
      for(const key of Object.keys(ratios) as (keyof typeof ratios)[])
        compare(key,ratios[key]/height,source[key]/source.height,.014)
      for(const mode of ['walk','run'] as const){
        const levels:number[]=[]
        for(let i=0;i<12;i++){
          actor.pose(mode,i/12,1)
          actor.root.updateMatrixWorld(true)
          levels.push(Math.min(sole('_L'),sole('_R')))
        }
        // Running has a flight phase. Both cycles must make ground contact.
        compare(mode+' lowest sole',Math.min(...levels),0,.016)
        const peak=Math.max(...levels)
        if(!(peak<(mode==='run'?.16:.016)))errors.push(mode+' highest sole '+peak.toFixed(5))
      }
      assert.deepEqual(errors,[])
    })
  }
})

test('未安装角色不下载或改档，启用、禁用、卸载后保留七校形象和昵称',async t=>{
  const browser=new EventTarget()
  const previous=Object.getOwnPropertyDescriptor(globalThis,'window')
  Object.defineProperty(globalThis,'window',{value:browser,configurable:true})
  const disable=()=>publishModules(new Map())
  t.after(()=>{
    disable()
    if(previous)Object.defineProperty(globalThis,'window',previous)
    else Reflect.deleteProperty(globalThis,'window')
  })
  disable()
  const enable=(id:string)=>publishModules(new Map([[id,{
    settings:{},assets:{[id+'.glb']:'expansions/'+id+'/'+id+'.glb'},
  }]]))
  const loader=loadAssets(t)
  const requests:string[]=[]
  browser.addEventListener('qiushi-workshop',e=>requests.push((e as CustomEvent).detail.id))
  const open=storage()
  for(const portrait of [hazumiTemplate(),...guestFiles.map((_,id)=>guestTemplate(id))]){
    const saved={...portrait,name:'小求',expression:5,intensity:79}
    const id=characterModule(saved)!
    assert.equal(open().sculpt(saved),'ok')
    const original=open().portrait!
    for(const area of ['yuquan','zhoushan','haining','yiwu','zhijiang','huajiachi','xixi']){
      const away=open(area)
      const visible=visiblePortrait(away.portrait)
      assert.equal(visible?.name,'小求')
      assert.equal(characterModule(visible),undefined)
      assert.deepEqual(away.portrait,original)
    }
    assert.equal(await (portrait.hazumi?prepareHazumi():prepareGuest(portrait.guest!)),false)
    assert.equal(requests.length,0)
    assert.equal(requestCharacter(id),false)
    assert.deepEqual(requests.splice(0),[id])
    enable(id)
    assert.equal(requestCharacter(id),true)
    assert.deepEqual(visiblePortrait(open('haining').portrait),original)
    disable()
    assert.deepEqual(open().portrait,original)
  }
  assert.equal(loader.mock.callCount(),0)
  const id=guestFiles[0]
  enable(id)
  const cancelled=prepareGuest(0)
  disable()
  assert.equal(await cancelled,false)
  assert.equal(loader.mock.callCount(),0)
  enable(id)
  assert.equal(await prepareGuest(1),false)
  assert.equal(await prepareGuest(0),true)
  assert.equal(await prepareGuest(0),true)
  assert.equal(loader.mock.callCount(),1)
  disable()
  assert.equal(await prepareGuest(0),false)
  enable(id)
  assert.equal(await prepareGuest(0),true)
  assert.equal(loader.mock.callCount(),2)
})
