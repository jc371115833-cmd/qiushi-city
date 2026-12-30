import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {fresh,defaults,SAVE,OPTIONS,restore,persistOptions,openJournal,openOptions} from '../src/save'
import {newLife,choosePlan,respond,chapter,quiz} from '../src/activities/campusLife'
import {PLACES,PHOTOS,CATS} from '../src/world/places'

function storage(run:(items:Map<string,string>)=>void,blocked=false){
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  const items=new Map<string,string>()
  const value={
    getItem(key:string){if(blocked)throw Error('disabled');return items.get(key)??null},
    setItem(key:string,data:string){if(blocked)throw Error('quota');items.set(key,data)}
  }
  try{
    Object.defineProperty(globalThis,'localStorage',{value,configurable:true})
    run(items)
  }finally{
    if(previous)Object.defineProperty(globalThis,'localStorage',previous)
    else Reflect.deleteProperty(globalThis,'localStorage')
  }
}
test('玉泉个人存点使用原档案，旧档和异常坐标不影响其他进度',()=>storage(items=>{
  const pin={x:-5,z:-16,yaw:-.45}
  const j=openJournal()
  j.state.score=67
  j.state.pin=pin
  assert.equal(j.save(),'ok')
  assert.deepEqual(openJournal().state.pin,pin)
  for(const bad of [undefined,{...pin,x:1e8},{...pin,yaw:null},{...pin,z:'0'}]){
    items.set(SAVE,JSON.stringify({score:67,pin:bad}))
    const loaded=openJournal().state
    assert.equal(loaded.pin,undefined)
    assert.equal(loaded.score,67)
  }
}))
test('校园生活沿用玉泉旧档并分别保存来信和课堂进度',()=>storage(items=>{
  const original={score:417,places:[0,4,8],jobs:{race:{time:21,best:20,medal:2,count:3}}}
  items.set(SAVE,JSON.stringify(original))
  const before=openJournal(),l=before.state.life
  assert.equal(before.hasLife,false)
  assert.deepEqual(l,newLife())
  choosePlan(l,'letter')
  respond(l,1)
  choosePlan(l,'day')
  respond(l,0)
  respond(l,quiz[0].correct)
  assert.equal(before.save(),'ok')
  const next=openJournal(),resumed=next.state.life
  assert.equal(next.hasLife,true)
  assert.deepEqual(next.state.places,original.places)
  assert.deepEqual(next.state.jobs,original.jobs)
  assert.equal(next.state.score,original.score)
  assert.equal(chapter(resumed)?.line,quiz[1].text)
  choosePlan(resumed,'letter')
  assert.equal(resumed.letter,'theatre')
  assert.equal(next.save(),'ok')
  assert.equal(before.save(),'changed')
  assert.deepEqual(openJournal().state.life,resumed)
}))
test('旧预览默认恢复方向键行走，设置里的新选择可独立保存',()=>storage(items=>{
  items.set(OPTIONS,JSON.stringify({arrowWalk:false,sensitivity:1.4,volume:0}))
  const o=restore(OPTIONS,defaults())
  assert.deepEqual(o,{...defaults(),arrowWalk:true,mouseLook:true,sensitivity:1.4,volume:0})
  for(const arrowWalk of [true,false])for(const mouseLook of [true,false]){
    const selected={...o,arrowWalk,mouseLook}
    assert.ok(persistOptions(selected))
    assert.deepEqual(restore(OPTIONS,defaults()),selected)
  }
}))
test('only three bounded latte marks survive migration while existing tea stickers remain untouched',()=>storage(items=>{
  for(const [raw,expected] of [[undefined,[0,0,0]],[[98,100,-1,59],[98,100,0]],[[88.8,'99',101],[0,0,0]],[{},[0,0,0]]]){
    items.set(SAVE,JSON.stringify({latte:raw,teas:[0,1],score:351}))
    const j=restore(SAVE,fresh())
    assert.deepEqual(j.latte,expected)
    assert.deepEqual(j.teas,[0,1])
    assert.equal(j.score,351)
  }
}))
test('older journals and corrupt swim times cannot invent a race result',()=>storage(items=>{
  for(const [swimBest,expected] of [
    [undefined,{practice:0,sprint:0}],
    [{practice:16.138,sprint:'29.37'},{practice:16.14,sprint:0}],
    [{practice:1.23,sprint:28.82},{practice:0,sprint:28.82}],
    [{practice:128,sprint:-42},{practice:0,sprint:0}]
  ]){
    items.set(SAVE,JSON.stringify({swimBest,score:36}))
    const data=restore(SAVE,fresh())
    assert.deepEqual(data.swimBest,expected)
    assert.deepEqual(data.aerial,[])
    assert.equal(data.score,36)
  }
}))
test('v1 keys retain progress, medals, options and gallery indices across a reload',()=>storage(items=>{
  const j=fresh(),o=defaults()
  j.latte=[78,100,0]
  j.printBest=7;j.score=2200;j.hours=.036;j.intro=true;j.talk=17;j.achievements=['骑车上学']
  j.escaped=1;j.outfit=3;j.dishes=[2,15,22];j.canteen=['小火锅','怡家馆'];j.teas=[2,0];j.rides=['van','board']
  j.jobs.cats={time:139,best:76,medal:2,count:4};j.buddy=0
  j.places.push(PLACES.length-1);j.photos=[2,PHOTOS.length-1]
  j.aerial=[4,3,1]
  j.lap=[[194.238,6.105,-130.15,1.59],[195.661,6.1,-130,1.59]]
  o.weather='fall';o.quality='light';o.volume=0;o.touch=true;o.assist=false
  items.set(OPTIONS,JSON.stringify({...o,units:true}))
  assert.deepEqual(restore(OPTIONS,defaults()),o)
  const book=openJournal()
  Object.assign(book.state,j)
  assert.equal(book.save(),'ok')
  assert.ok(persistOptions(o))
  assert.ok(items.has('yuquan.v1.journal')&&items.has('yuquan.v1.options'))
  assert.deepEqual(restore(SAVE,fresh()),j)
  assert.deepEqual(restore(OPTIONS,defaults()),o)
}))
test('old saves without a print and impossible step counts do not skip the first prize',()=>storage(items=>{
  for(const printBest of [undefined,null,0,6,7.5,'7',1e24]){
    items.set(SAVE,JSON.stringify({score:417,printBest}))
    const j=restore(SAVE,fresh())
    assert.equal(j.printBest,0)
    assert.equal(j.score,417)
  }
}))
test('a stale tab closing or autosaving cannot overwrite another page or undo a reset',()=>storage(items=>{
  const stale=openJournal(),current=openJournal()
  assert.equal(current.status(),'ok')
  current.state.score=711
  current.state.photos.push(23)
  assert.equal(current.save(),'ok')
  assert.equal(stale.status(),'changed')
  assert.equal(stale.save(),'changed')
  stale.state.score=1350
  assert.equal(stale.save(),'changed')
  current.state.outfit=3
  assert.equal(current.save(),'ok')
  const reopened=openJournal()
  assert.deepEqual(reopened.state,current.state)
  items.delete(SAVE)
  assert.equal(reopened.save(),'changed')
  assert.equal(items.has(SAVE),false)
}))
test('a partially damaged old save is repaired on the next successful write',()=>storage(items=>{
  items.set(SAVE,'{"score":210,"jobs":"?"}')
  const book=openJournal()
  assert.equal(book.state.score,210)
  assert.equal(book.save(),'ok')
  assert.deepEqual(JSON.parse(items.get(SAVE)!),book.state)
}))
test('partial corruption cannot unlock the finale or send invalid positions to a camera',()=>storage(items=>{
  const old={score:417,km:5.82,outfit:-3,buddy:CATS.length,teas:[-1,1,1,'2'],
    jobs:{race:{time:21,best:20,medal:2,count:3},morning:null,cats:3,other:{best:6}},
    aerial:[2,-1,1,2,6,3.4,null,'3',5],places:[8,-2,8,4.5,PLACES.length,null],photos:[-1,2,2,PHOTOS.length],cats:17,
    seals:[0,0,{},-7],dishes:[0,4,24],canteen:[null,'面食','面食','未知','轻食沙拉',3],achievements:['骑车上学','骑车上学','未知'],
    rides:['bike',0,'constructor'],hours:-1,lap:[null,1],hillLap:[[1,2,3,4],[1,2,3,87654]]}
  items.set(SAVE,JSON.stringify(old))
  const j=restore(SAVE,fresh())
  assert.equal(j.score,417);assert.equal(j.km,5.82);assert.equal(j.hours,0)
  assert.deepEqual(j.jobs,{race:old.jobs.race});assert.equal(j.outfit,0);assert.equal(j.buddy,-1)
  assert.deepEqual(j.aerial,[2,1,5]);assert.deepEqual(j.places,[0,8]);assert.deepEqual(j.photos,[2]);assert.deepEqual(j.cats,[])
  assert.deepEqual(j.seals,[0]);assert.deepEqual(j.dishes,[0,4]);assert.deepEqual(j.teas,[1])
  assert.deepEqual(j.canteen,['面食','轻食沙拉'])
  assert.deepEqual(j.rides,['bike']);assert.deepEqual(j.achievements,['骑车上学'])
  assert.deepEqual(j.lap,[]);assert.deepEqual(j.hillLap,[])
}))
test('out-of-range device options revert independently, including timestamps and audio volume',()=>storage(items=>{
  items.set(OPTIONS,JSON.stringify({weather:'constructor',quality:'old',sensitivity:0,clock:24,volume:17,stunts:1,touch:true,music:false}))
  assert.deepEqual(restore(OPTIONS,defaults()),{...defaults(),touch:true,music:false})
  for(const raw of ['', 'null', '[42]', '{', '{"km":1e999,"topSpeed":-5}']){
    items.set(SAVE,raw)
    assert.deepEqual(restore(SAVE,fresh()),fresh())
  }
}))
test('a full store allows a later retry without losing the last written snapshot',()=>storage(items=>{
  const book=openJournal()
  book.state.score=700
  const write=localStorage.setItem
  localStorage.setItem=()=>{throw Error('quota')}
  assert.equal(book.save(),'blocked')
  assert.equal(book.status(),'blocked')
  assert.equal(items.has(SAVE),false)
  localStorage.setItem=write
  assert.equal(book.save(),'ok')
  assert.equal(book.status(),'ok')
  assert.equal(restore(SAVE,fresh()).score,700)
}))
test('older campus visits keep their indices and the new meetup record round-trips separately',()=>storage(items=>{
  const result={time:91,best:79,medal:2,count:3}
  items.set(SAVE,JSON.stringify({places:[0,52,148],jobs:{photo:result,finale:result}}))
  const book=openJournal()
  assert.deepEqual(book.state.places,[0,52,148])
  assert.equal(book.state.jobs.meetup,undefined)
  book.state.jobs.meetup={time:71,best:71,medal:3,count:1}
  book.state.places.push(149,150,151)
  assert.equal(book.save(),'ok')
  const j=restore(SAVE,fresh())
  assert.deepEqual(j.jobs,{photo:result,finale:result,meetup:book.state.jobs.meetup})
  assert.deepEqual(j.places,[0,52,148,149,150,151])
}))
test('disabled storage does not stop the session',()=>storage(()=>{
  assert.deepEqual(restore(SAVE,fresh()),fresh())
  assert.deepEqual(restore(OPTIONS,defaults()),defaults())
  assert.equal(persistOptions(defaults()),false)
  assert.equal(openJournal().save(),'blocked')
},true))

test('读取设置失败时不覆盖其他页，恢复后只补存本页改动并核对回读',()=>storage(items=>{
  const tab=openOptions()
  const actual=JSON.stringify({...defaults(),quality:'light',volume:.21})
  items.set(OPTIONS,actual)
  tab.state.touch=!tab.state.touch
  const {getItem,setItem}=localStorage
  localStorage.getItem=()=>{throw Error('blocked')}
  assert.equal(tab.save(),false)
  assert.equal(items.get(OPTIONS),actual)
  localStorage.getItem=getItem
  localStorage.setItem=()=>{}
  assert.equal(tab.save(),false)
  localStorage.setItem=setItem
  assert.equal(tab.save(),true)
  assert.deepEqual(openOptions().state,{...defaults(),quality:'light',volume:.21,touch:tab.state.touch})
}))

test('two tabs patch independent settings and save the clock together with auto time',()=>storage(items=>{
  const first=openOptions(),second=openOptions()
  assert.equal(items.has(OPTIONS),false)
  first.state.quality='light'
  first.state.autoTime=false
  first.state.clock=15.5
  assert.ok(first.save())
  second.state.weather='rain'
  assert.ok(second.save())
  assert.deepEqual(openOptions().state,{...first.state,weather:'rain'})
  first.state.volume=.5
  assert.ok(first.save())
  assert.deepEqual(openOptions().state,{...first.state,weather:'rain'})
  second.state.clock=14
  second.state.autoTime=false
  assert.ok(second.save())
  assert.equal(openOptions().state.clock,14)
}))

test('切换天气再恢复时保留旧设置原有的字段和其他版本的选项',()=>storage(items=>{
  const old={clock:14,autoTime:false,weather:'spring',music:false,units:true}
  items.set(OPTIONS,JSON.stringify(old))
  const tab=openOptions()
  tab.state.weather='rain'
  assert.ok(tab.save())
  assert.deepEqual(JSON.parse(items.get(OPTIONS)!),{...old,weather:'rain'})
  tab.state.weather='spring'
  assert.ok(tab.save())
  assert.deepEqual(JSON.parse(items.get(OPTIONS)!),old)
  assert.deepEqual(openOptions().state,{...defaults(),clock:14,autoTime:false,weather:'spring',music:false})
}))

test('旧预览首次修改方向键或鼠标时补上识别字段，之后两页可独立修改',()=>storage(items=>{
  for(const changed of ['arrowWalk','mouseLook'] as const){
    items.set(OPTIONS,JSON.stringify({arrowWalk:false}))
    const tab=openOptions()
    tab.state[changed]=false
    assert.ok(tab.save())
    assert.deepEqual(openOptions().state,{...defaults(),[changed]:false})
  }
  const a=openOptions(),b=openOptions()
  a.state.arrowWalk=false
  b.state.mouseLook=true
  assert.ok(a.save())
  assert.ok(b.save())
  assert.deepEqual(openOptions().state,{...defaults(),arrowWalk:false,mouseLook:true})
}))

test('设置即将写回时发现别页已更新则不中断其变更，重试可合并',()=>storage(items=>{
  const tab=openOptions()
  tab.state.volume=.18
  const latest=JSON.stringify({quality:'light'})
  const read=localStorage.getItem,write=localStorage.setItem
  let reads=0,writes=0
  localStorage.setItem=(key,value)=>{writes++;write(key,value)}
  localStorage.getItem=key=>{
    if(key===OPTIONS&&++reads===2)items.set(OPTIONS,latest)
    return read(key)
  }
  assert.equal(tab.save(),false)
  assert.equal(items.get(OPTIONS),latest)
  assert.equal(writes,0)
  localStorage.setItem=write
  localStorage.getItem=read
  assert.ok(tab.save())
  assert.deepEqual(JSON.parse(items.get(OPTIONS)!),{quality:'light',volume:.18})
}))
