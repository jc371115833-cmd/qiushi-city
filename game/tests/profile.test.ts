import test from 'node:test'
import assert from 'node:assert/strict'
import {looks,faces} from '../engine/avatar/wardrobe.js'
import {openProfile,PROFILE_KEY,usesDuo} from '../gameplay/profile'
import {animeTemplate,preset,profileKey} from '../platform/identity'

function memory(slots:Record<string,unknown>={}){
  const data=new Map(Object.entries(slots).map(([key,v])=>[key,JSON.stringify(v)]))
  const writes:string[]=[]
  const get=(key:string)=>data.get(key)??null
  const set=(key:string,raw:string)=>{writes.push(key);data.set(key,raw);return true}
  return {open:(area='yuquan')=>openProfile(area,get,set),get,set,writes,data}
}

test('stable wardrobe IDs keep both old index spaces distinct and support a full trip',()=>{
  const store=memory()
  const first=store.open()
  assert.deepEqual([first.look,first.face,first.state.keys],[3,0,'unified'])
  assert.equal(first.needsChoice,false)
  assert.equal(first.visit(),'ok')
  assert.equal(first.choose(3,2),'ok')
  assert.equal(first.update({keys:'legacy',camera:1,clock:18,autoTime:false,weather:'rain',season:'fall'}),'ok')
  assert.equal(first.ride('bike'),'ok')
  const next=store.open('zhoushan')
  assert.deepEqual([next.look,next.face,next.state.look,next.state.face],[3,2,'qiushi-blue','zhixia'])
  assert.equal(next.state.keys,'legacy')
  assert.equal(next.state.camera,1)
  assert.equal(next.state.clock,18)
  assert.equal(next.state.autoTime,false)
  assert.equal(next.state.weather,'rain')
  assert.equal(next.state.season,'fall')
  assert.equal(next.visit(),'ok')
  assert.equal(next.ride('kayak'),'ok')
  const later=store.open('xixi')
  assert.deepEqual(later.state.journey.visited,['yuquan','zhoushan'])
  assert.deepEqual(later.state.journey.rides,['bike','kayak'])
  const writes=store.writes.length
  assert.equal(later.save(),'ok')
  assert.equal(later.save(),'ok')
  assert.equal(store.writes.length,writes,'unmodified saves do not advance the revision')
  assert.equal(later.state.revision,writes)
  assert.equal(store.writes.every(k=>k===PROFILE_KEY),true)
})

test('new campus selectors offer the same pair without overwriting a saved sculpt',()=>{
  const store=memory()
  const player=store.open()
  assert.equal(usesDuo(player.state),true)
  assert.equal(player.portrait?.template,0)
  assert.equal(player.state.portrait,null)
  assert.equal(store.writes.length,0)
  const saved={...animeTemplate(1),name:'云舒',eyes:65,glasses:true}
  assert.equal(player.sculpt(saved),'ok')
  assert.equal(player.choose(4,0),'ok')
  const away=store.open('zhoushan')
  assert.deepEqual(away.portrait,{...animeTemplate(0),name:'云舒'})
  assert.deepEqual(away.state.portrait,saved)
  assert.equal(away.choose(5,2),'ok')
  assert.deepEqual(store.open('xixi').portrait,saved)
  assert.equal(usesDuo(memory({'zhoushan.explorer.3':{face:3,look:1}}).open().state),false)
  assert.equal(usesDuo(memory({[profileKey]:preset(2)}).open().state),false)
})

test('old presets survive skip, a subsequent decision, and changes to old anchor records',()=>{
  const store=memory({
    'yuquan.v1.journal':{outfit:2,photos:[0,1,2],cats:[2],seals:[3],rides:['bike','scooter']},
    'yuquan.v1.options':{autoTime:false,clock:14.5,weather:'spring',music:false,volume:0,sensitivity:1.7},
    'zhoushan.explorer.3':{look:1,face:3,anchor:'3',custom:{x:6,z:15}},
    'xixi.explorer.3':{look:1,face:3,anchor:'1'},
    'huajiachi.explorer.3':{look:2,anchor:'5'},
  })
  const original=new Map(store.data)
  const yuquan=store.open()
  assert.deepEqual([yuquan.look,yuquan.face],[5,0])
  assert.equal(yuquan.needsChoice,true)
  assert.equal(yuquan.state.clock,14.5)
  assert.equal(yuquan.state.autoTime,false)
  assert.equal(yuquan.state.season,'spring')
  assert.equal(yuquan.state.music,false)
  assert.equal(yuquan.state.volume,0)
  assert.equal(yuquan.state.sensitivity,1.7)
  assert.equal(yuquan.state.journey.collections.length,5)
  assert.equal(yuquan.skip(),'ok')
  const zhoushan=store.open('zhoushan')
  assert.equal(zhoushan.needsChoice,false)
  assert.deepEqual([zhoushan.look,zhoushan.face],[1,3])
  const huajiachi=store.open('huajiachi')
  assert.deepEqual([huajiachi.look,huajiachi.face],[2,2])
  assert.equal(huajiachi.choose(7,1),'ok')
  for(const [key,old] of original)assert.equal(store.data.get(key),old)
  store.data.set('zhoushan.explorer.3','{"anchor":"0","look":0,"face":0}')
  const reload=store.open('zhoushan')
  assert.deepEqual([reload.look,reload.face],[7,1])
  assert.deepEqual(reload.state.presets.zhoushan,{look:'songfeng',face:'muqing'})
  assert.equal(Object.keys(reload.state.presets).length,4)
})

test('identical legacy choices do not create a conflict, invalid records cannot select an extra look',()=>{
  const store=memory({
    'zhoushan.explorer.3':{look:2},'xixi.explorer.3':{look:2,face:2},
    'huajiachi.explorer.3':{look:8,face:2},'yuquan.v1.journal':{outfit:7,jobs:{finale:{best:'0'}}},
    'yuquan.v1.options':{clock:24,volume:99,autoTime:'yes',sensitivity:-1,weather:'hail'},
  })
  const p=store.open()
  assert.equal(p.needsChoice,false)
  assert.deepEqual([p.look,p.face],[2,2])
  assert.equal(p.unlocked(10),false)
  assert.equal(p.choose(10,1),'blocked')
  assert.equal(p.choose(1,4),'blocked')
  assert.equal(p.choose(-1,0),'blocked')
  assert.deepEqual([p.look,p.face],[2,2])
  assert.deepEqual([p.state.clock,p.state.volume,p.state.autoTime,p.state.weather,p.state.sensitivity],[9.3,.58,true,'sun',1])
  assert.equal(p.ride('__proto__'),'blocked')
})

test('every look and face round-trips, with the final jacket gated by a valid finale receipt',()=>{
  const store=memory()
  const p=store.open()
  assert.equal(p.unlocked(10),false)
  store.data.set('yuquan.v1.journal',JSON.stringify({jobs:{finale:{time:87,best:83}},outfit:7}))
  assert.equal(p.refresh(),'ok')
  assert.equal(p.unlocked(10),true)
  for(const [i,look] of looks.entries())for(const [j,face] of faces.entries()){
    assert.equal(p.choose(i,j),'ok')
    const restored=store.open('xixi')
    assert.deepEqual([restored.look,restored.face,restored.state.look,restored.state.face],[i,j,look.id,face.id])
  }
  store.data.set('yuquan.v1.journal','{}')
  const restored=store.open('huajiachi')
  assert.equal(restored.unlocked(10),true)
  assert.equal(restored.look,10)
})

test('two tabs merge visits, rides and preferences without overwriting a concurrent character edit',()=>{
  const store=memory()
  const left=store.open(),right=store.open('zhoushan')
  assert.equal(left.visit(),'ok')
  assert.equal(right.visit(),'ok')
  assert.equal(left.update({keys:'legacy'}),'ok')
  assert.equal(right.update({camera:2}),'ok')
  assert.equal(left.ride('scooter'),'ok')
  assert.equal(right.ride('m4'),'ok')
  assert.equal(left.choose(6,1),'ok')
  assert.equal(right.choose(5,2),'changed')
  const combined=store.open('xixi')
  assert.deepEqual([combined.look,combined.face,combined.state.keys,combined.state.camera],[6,1,'legacy',2])
  assert.deepEqual(combined.state.journey.visited,['yuquan','zhoushan'])
  assert.deepEqual(combined.state.journey.rides,['scooter','m4'])
  assert.equal(right.ride('kayak'),'ok')
  assert.deepEqual([right.look,right.face],[6,1])
  assert.equal(right.update({clock:18}),'ok')
  assert.equal(combined.update({clock:20}),'changed')
  assert.equal(store.open().state.clock,18)
})

test('unavailable or unverifiable storage keeps a temporary character and retries only the new key',()=>{
  const store=memory({'zhoushan.explorer.3':{look:1,face:2}})
  let mode='blocked'
  const profile=openProfile('zhoushan',store.get,(key,raw)=>
    mode==='blocked'?false:mode==='lying'?true:store.set(key,raw))
  assert.equal(profile.choose(3,1),'blocked')
  assert.deepEqual([profile.look,profile.face],[3,1])
  assert.equal(store.get(PROFILE_KEY),null)
  mode='lying'
  assert.equal(profile.save(),'blocked')
  assert.equal(store.get(PROFILE_KEY),null)
  mode='ok'
  assert.equal(profile.save(),'ok')
  assert.equal(store.open('xixi').look,3)
  assert.equal(store.open('xixi').face,1)
  assert.deepEqual(store.writes,[PROFILE_KEY])
  const denied=openProfile('yuquan',()=>undefined,()=>{throw Error('unexpected write')})
  assert.equal(denied.update({keys:'legacy'}),'blocked')
  assert.equal(denied.state.keys,'legacy')
  assert.equal(denied.save(),'blocked')
})

test('deleted, malformed and newer archives are not overwritten by a stale page',()=>{
  const store=memory()
  const p=store.open()
  assert.equal(p.visit(),'ok')
  store.data.delete(PROFILE_KEY)
  assert.equal(p.save(),'changed')
  assert.equal(store.get(PROFILE_KEY),null)
  for(const raw of ['{broken','null','{"version":3,"revision":9,"newer":true}']){
    store.data.set(PROFILE_KEY,raw)
    const page=store.open('xixi')
    assert.equal(page.visit(),'changed')
    assert.equal(store.get(PROFILE_KEY),raw)
  }
})

test('automatic clock checkpoints are in-memory and never fight when two pages are both running',()=>{
  const store=memory()
  const east=store.open('zhoushan'),west=store.open('yuquan')
  for(let i=0;i<300;i++)east.stage({clock:10+i/60})
  west.stage({clock:12.8})
  assert.equal(store.writes.length,0)
  assert.equal(west.save(),'ok')
  assert.equal(east.save(),'ok')
  assert.equal(east.state.clock,12.8)
  assert.equal(store.writes.length,1)
  east.stage({clock:13.2})
  assert.equal(east.save(),'ok')
  assert.equal(west.update({clock:18,autoTime:false}),'ok','a manual freeze wins over a clock tick')
  east.stage({clock:13.4})
  assert.equal(east.save(),'ok')
  assert.equal(east.state.clock,18)
  assert.equal(east.state.autoTime,false)
  assert.equal(store.open('xixi').state.clock,18)
})

test('freezing at the displayed hour wins over a tick, even if it matches the previous checkpoint',()=>{
  const store=memory({'yuquan.v1.options':{autoTime:true,clock:10}})
  const running=store.open(),freeze=store.open('xixi'),other=store.open('zhoushan')
  running.stage({clock:10.5})
  assert.equal(running.save(),'ok')
  assert.equal(freeze.update({clock:10,autoTime:false}),'ok')
  assert.deepEqual([freeze.state.clock,freeze.state.autoTime],[10,false])
  assert.equal(freeze.update({clock:18,autoTime:false}),'ok')
  assert.equal(other.update({clock:10,autoTime:false}),'changed')
  assert.equal(store.open().state.clock,18)
})

test('shared UI can apply remote wardrobe and setting changes immediately without echoing writes',()=>{
  const store=memory()
  const a=store.open('yuquan'),b=store.open('xixi')
  const applied:unknown[]=[]
  const unsubscribe=b.onChange(()=>applied.push([b.look,b.face,b.state.keys]))
  assert.equal(a.choose(6,3),'ok')
  assert.equal(b.refresh(),'ok')
  assert.equal(b.refresh(),'ok')
  assert.equal(a.update({keys:'legacy'}),'ok')
  assert.equal(b.refresh(),'ok')
  assert.deepEqual(applied,[[6,3,'unified'],[6,3,'legacy']])
  assert.equal(store.writes.length,2)
  unsubscribe()
  assert.equal(a.choose(3,1),'ok')
  assert.equal(b.refresh(),'ok')
  assert.equal(applied.length,2)
})

test('explicitly reapplying an old outfit cannot hide a concurrent change',()=>{
  const store=memory()
  const a=store.open(),b=store.open()
  const original=[b.look,b.face] as const
  assert.equal(a.choose(1,2),'ok')
  assert.equal(b.choose(...original),'changed')
  assert.deepEqual([store.open().look,store.open().face],[1,2])
  assert.equal(b.refresh(),'ok')
  assert.equal(b.choose(...original),'ok')
})

test('a new revision between merge and write is detected before replacing another tab’s data',()=>{
  const store=memory()
  const other=store.open()
  let reads=0
  const stale=openProfile('xixi',key=>{
    if(key===PROFILE_KEY&&++reads===3)other.choose(2,2)
    return store.get(key)
  },store.set)
  assert.equal(stale.choose(0,3),'changed')
  assert.equal(store.writes.length,1)
  assert.deepEqual([store.open().look,store.open().face],[2,2])
})

test('大厅旧捏脸迁入共用档案，保留分校区旧预设、锚点和换装选择',()=>{
  const portrait={...preset(2),name:'阿禾',eyes:79,glasses:true}
  const store=memory({
    [profileKey]:portrait,
    'yuquan.v1.journal':{outfit:3},
    'xixi.explorer.3':{look:1,face:1,anchor:'3',custom:{x:6,z:15}},
  })
  const original=new Map(store.data)
  const player=store.open()
  assert.equal(player.needsChoice,true)
  assert.deepEqual([player.look,player.face,player.portrait],[6,2,portrait])
  assert.equal(player.skip(),'ok')
  const west=store.open('xixi')
  assert.deepEqual([west.look,west.face,west.portrait],[1,2,portrait])
  assert.deepEqual(west.state.presets.xixi,{look:'songfeng',face:'yanchuan'})
  assert.equal(west.choose(7,2),'ok')
  for(const [key,raw] of original)assert.equal(store.data.get(key),raw)
  store.set(profileKey,JSON.stringify(preset(3)))
  for(const area of ['yuquan','zhoushan','xixi','huajiachi']){
    const p=store.open(area)
    assert.deepEqual([p.look,p.face,p.portrait],[7,2,portrait])
  }
  const side=store.open('zhoushan')
  assert.equal(side.choose(1,1),'ok')
  assert.equal(side.portrait,null)
  assert.deepEqual(side.state.portrait,portrait)
  assert.equal(side.choose(4,2),'ok')
  assert.deepEqual(store.open().portrait,portrait)
})

test('原 v2 上次选中的脸与换装优先，重新捏脸时保留衣服、偏好和旅程',()=>{
  const store=memory()
  const old=store.open()
  old.visit();old.choose(8,3);old.update({weather:'rain'})
  const data=JSON.parse(store.get(PROFILE_KEY)!)
  delete data.portrait
  store.set(PROFILE_KEY,JSON.stringify(data))
  store.set(profileKey,JSON.stringify(preset(2)))
  const player=store.open()
  assert.deepEqual([player.look,player.face,player.portrait],[8,3,null])
  assert.deepEqual(player.state.portrait,preset(2))
  const draft={...preset(1),name:'阿禾',eyes:80}
  assert.equal(player.sculpt(draft),'ok')
  draft.eyes=0
  assert.equal(player.portrait?.eyes,80)
  const other=store.open('huajiachi')
  assert.deepEqual([other.look,other.face,other.portrait?.eyes,other.state.weather],[8,1,80,'rain'])
  assert.deepEqual(other.state.journey.visited,['yuquan'])
  assert.equal(other.sculpt({...draft,base:98}),'blocked')
  assert.equal(other.choose(10,1),'blocked')
  assert.equal(store.open().portrait?.eyes,80)
})

test('两页同时换脸或换装时保留先写入的版本，同一脸型的细节修改也会通知另一页',()=>{
  const store=memory()
  const left=store.open(),right=store.open('zhoushan')
  const draft={...preset(0),nose:54}
  let applied=0
  right.onChange(()=>applied++)
  assert.equal(left.sculpt(draft),'ok')
  assert.equal(right.choose(5,1),'changed')
  assert.equal(right.sculpt({...draft,nose:14}),'changed')
  assert.equal(right.refresh(),'ok')
  assert.deepEqual(right.portrait,draft)
  assert.equal(left.sculpt({...draft,nose:24}),'ok')
  assert.equal(right.visit(),'ok')
  assert.equal(right.portrait?.nose,24)
  assert.equal(applied,2)
  assert.equal(left.choose(9,0),'ok')
  assert.equal(right.sculpt(draft),'changed')
  assert.equal(store.open().look,9)
  assert.equal(store.open().portrait?.nose,24)
})

test('存储被禁用时仍能使用本页角色，遇到新版存档时禁止覆盖',()=>{
  const draft={...preset(3),mouth:-89}
  const denied=openProfile('yuquan',()=>undefined,()=>{throw Error('unexpected write')})
  assert.equal(denied.sculpt(draft),'blocked')
  assert.deepEqual(denied.portrait,draft)
  assert.equal(denied.visit(),'blocked')
  assert.deepEqual(denied.portrait,draft)
  const store=memory({[PROFILE_KEY]:{version:3,revision:1}})
  assert.equal(store.open().sculpt(draft),'changed')
  assert.deepEqual(store.writes,[])
})

test('首次迁移读旧大厅的有效天气，已有共用设置时不重复导入',()=>{
  for(const weather of ['sun','mist','rain','hail','','spring']){
    const store=memory({'yuquan.v1.options':{weather:'fall'}})
    store.data.set('qiushi.sky.v1',weather)
    const player=store.open('xixi')
    assert.equal(player.state.weather,['sun','mist','rain'].includes(weather)?weather:'fall')
    assert.equal(player.state.season,'fall')
    assert.equal(player.update({weather:'spring'}),'ok')
    store.data.set('qiushi.sky.v1','mist')
    assert.equal(store.open('yuquan').state.weather,'spring')
    assert.deepEqual(store.writes,[PROFILE_KEY])
  }
})
