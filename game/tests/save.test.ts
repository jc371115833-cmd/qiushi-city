import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {fresh,defaults,SAVE,OPTIONS,restore,persistOptions,openJournal} from '../src/save'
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
test('v1 keys retain progress, medals, options and gallery indices across a reload',()=>storage(items=>{
  const j=fresh(),o=defaults()
  j.score=2200;j.hours=.036;j.intro=true;j.talk=17;j.achievements=['骑车上学']
  j.escaped=1;j.outfit=3;j.dishes=[2,15,22];j.teas=[2,0];j.rides=['van','board']
  j.jobs.cats={time:139,best:76,medal:2,count:4};j.buddy=0
  j.places.push(PLACES.length-1);j.photos=[2,PHOTOS.length-1]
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
    places:[8,-2,8,4.5,PLACES.length,null],photos:[-1,2,2,PHOTOS.length],cats:17,
    seals:[0,0,{},-7],dishes:[0,4,24],achievements:['骑车上学','骑车上学','未知'],
    rides:['bike',0,'constructor'],hours:-1,lap:[null,1],hillLap:[[1,2,3,4],[1,2,3,87654]]}
  items.set(SAVE,JSON.stringify(old))
  const j=restore(SAVE,fresh())
  assert.equal(j.score,417);assert.equal(j.km,5.82);assert.equal(j.hours,0)
  assert.deepEqual(j.jobs,{race:old.jobs.race});assert.equal(j.outfit,0);assert.equal(j.buddy,-1)
  assert.deepEqual(j.places,[0,8]);assert.deepEqual(j.photos,[2]);assert.deepEqual(j.cats,[])
  assert.deepEqual(j.seals,[0]);assert.deepEqual(j.dishes,[0,4]);assert.deepEqual(j.teas,[1])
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
test('disabled storage does not stop the session',()=>storage(()=>{
  assert.deepEqual(restore(SAVE,fresh()),fresh())
  assert.deepEqual(restore(OPTIONS,defaults()),defaults())
  assert.equal(persistOptions(defaults()),false)
  assert.equal(openJournal().save(),'blocked')
},true))
