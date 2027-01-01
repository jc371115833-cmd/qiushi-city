import test from 'node:test'
import assert from 'node:assert/strict'
import {looks,faces} from '../engine/avatar/wardrobe.js'
import {hasWardrobe,openProfile,usesDuo,portraitDraft,PROFILE_KEY} from '../gameplay/profile'
import {animeTemplate,hazumiTemplate,naturalTemplate,preset,profileKey} from '../platform/identity'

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

test('a pre-wardrobe sculpt keeps its face, graduation outfit and original local preset',()=>{
  const store=memory({
    [profileKey]:{...preset(2),nose:67,name:'春晓'},
    'yuquan.v1.journal':{outfit:7,jobs:{finale:{time:200,best:194}}},
  })
  const old=store.get(profileKey)
  const home=store.open()
  assert.deepEqual([home.look,home.face],[10,2])
  assert.deepEqual(home.state.presets.yuquan,{look:'graduation',face:'qinglang'})
  assert.equal(home.choose(10,1),'ok')
  const away=store.open('zhoushan')
  assert.deepEqual([away.look,away.face],[10,1])
  assert.equal(store.get(profileKey),old)
  const mixed=memory({[profileKey]:preset(3),'yuquan.v1.journal':{outfit:0},'xixi.explorer.3':{look:1,face:1}})
  assert.equal(mixed.open().needsChoice,true)
  assert.deepEqual([mixed.open().face,mixed.open('xixi').face],[3,3])
  assert.deepEqual(mixed.open().state.presets,{
    yuquan:{look:'qiushi-blue',face:'qinglang'},xixi:{look:'songfeng',face:'yanchuan'},
  })
})

test('new campus selectors offer the same pair without overwriting a saved sculpt',()=>{
  const store=memory()
  const player=store.open()
  assert.equal(usesDuo(player.state),false)
  assert.equal(player.portrait,null)
  assert.equal(player.state.portrait,null)
  assert.equal(store.writes.length,0)
  const saved={...animeTemplate(1),name:'云舒',eyes:65,glasses:true}
  assert.equal(player.sculpt(saved),'ok')
  assert.equal(usesDuo(player.state),true)
  assert.equal(player.choose(4,0),'ok')
  const away=store.open('zhoushan')
  assert.deepEqual(away.portrait,{...animeTemplate(0),name:'云舒'})
  assert.deepEqual(away.state.portrait,saved)
  assert.equal(away.choose(5,2),'ok')
  assert.deepEqual(store.open('xixi').portrait,saved)
  assert.equal(usesDuo(memory({'zhoushan.explorer.3':{face:3,look:1}}).open().state),false)
  assert.equal(usesDuo(memory({[profileKey]:preset(2)}).open().state),false)
})

test('五位新角色经过七校均保留同一造型，换用同组另一张脸只改名不覆盖原捏脸',()=>{
  for(const original of [hazumiTemplate(),animeTemplate(0),animeTemplate(1),naturalTemplate(0),naturalTemplate(1)]){
    const student=original.hazumi?{...original,expression:6,intensity:75}:{...original,nose:77,build:4}
    const store=memory()
    const home=store.open()
    assert.equal(home.sculpt(student,3,home.state),'ok')
    for(const area of ['zhoushan','xixi','huajiachi','haining','zhijiang','yiwu','yuquan']){
      const player=store.open(area)
      assert.deepEqual(player.portrait,student,area)
      assert.equal(player.visit(),'ok')
    }
    const peer=store.open('yiwu'),face=student.base===0?2:0
    assert.equal(peer.choose(3,face),'ok')
    const draft=portraitDraft(peer.state,face)
    assert.deepEqual(draft,peer.portrait)
    assert.equal(peer.sculpt({...draft,name:'可可'},3,peer.state),'ok')
    assert.equal(peer.choose(3,student.base),'ok')
    assert.deepEqual(store.open().portrait,{...student,name:'可可'})
  }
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

test('首读被拒后重新迁移各校旧穿搭、捏脸、时间和成绩，写入失败后仍可重试',()=>{
  const portrait={...preset(3),name:'小潮',eyes:72}
  const store=memory({
    [profileKey]:portrait,'yiwu.explorer.3':{look:1,face:3},'zhijiang.journal.1':{look:1},
    'yuquan.v1.options':{clock:15,autoTime:false},'yuquan.v1.journal':{score:31},
  })
  const before=new Map(store.data)
  const expected=store.open('yiwu')
  let read=false,write=false
  const player=openProfile('yiwu',key=>read?store.get(key):undefined,
    (key,raw)=>write&&store.set(key,raw))
  assert.equal(player.update({volume:0.32}),'blocked')
  assert.equal(player.visit(),'blocked')
  read=true
  assert.equal(player.save(),'blocked')
  assert.equal(store.get(PROFILE_KEY),null)
  write=true
  assert.equal(player.save(),'ok')
  assert.equal(player.needsChoice,true)
  const peer=store.open('yiwu')
  assert.deepEqual(peer.state.presets,expected.state.presets)
  assert.equal(Object.keys(peer.state.presets).length,2)
  assert.deepEqual(peer.state.portrait,portrait)
  assert.deepEqual([peer.state.clock,peer.state.autoTime,peer.state.volume],[15,false,0.32])
  assert.deepEqual(peer.state.journey.visited,['yiwu'])
  assert.equal(peer.state.journey.scores['yuquan.score'],31)
  for(const [key,raw] of before)assert.equal(store.get(key),raw)
})

test('局部旧记录暂不可读时不写默认档，不把后来产生的锚点误当旧穿搭',()=>{
  const store=memory({'yiwu.explorer.3':{look:1,face:3}})
  let denied=true
  const player=openProfile('yiwu',key=>denied&&key==='yiwu.explorer.3'?undefined:store.get(key),store.set)
  assert.equal(player.visit(),'blocked')
  assert.equal(store.writes.length,0)
  store.data.set('xixi.explorer.3',JSON.stringify({look:2,face:0}))
  denied=false
  assert.equal(player.refresh(),'ok')
  assert.equal(store.writes.length,0)
  assert.equal(player.save(),'ok')
  const peer=store.open('yiwu')
  assert.deepEqual([peer.look,peer.face],[1,3])
  assert.deepEqual(Object.keys(peer.state.presets),['yiwu'])
  assert.deepEqual(peer.state.journey.visited,['yiwu'])
})

test('旧主档缺少捏脸字段时重试旧人像，显式清空的主档不再导入',()=>{
  const portrait={...preset(2),name:'春晓',eyes:70}
  for(const cleared of [false,true]){
    const store=memory({[profileKey]:portrait,[PROFILE_KEY]:{version:2,revision:1,...(cleared?{portrait:null}:{})}})
    let denied=true
    const player=openProfile('zhoushan',key=>denied&&key===profileKey?undefined:store.get(key),store.set)
    assert.equal(player.visit(),cleared?'ok':'blocked')
    assert.equal(store.writes.length,cleared?1:0)
    denied=false
    assert.equal(player.save(),'ok')
    assert.deepEqual(store.open().state.portrait,cleared?null:portrait)
  }
})

test('旧档首次成功读取的捏脸不会因第二次读取受限而丢失',()=>{
  const face={...preset(1),name:'小荷',eyes:70}
  const store=memory({[profileKey]:face,[PROFILE_KEY]:{version:2,revision:1}})
  let reads=0
  const player=openProfile('huajiachi',key=>key===profileKey&&++reads>1?undefined:store.get(key),store.set)
  assert.deepEqual(player.state.portrait,face)
  assert.equal(player.visit(),'ok')
  assert.deepEqual(store.open().state.portrait,face)
  assert.equal(reads,1)
})

test('主档与旧成绩同时恢复，首次成功到访就能带走过往成绩',()=>{
  const store=memory({
    [PROFILE_KEY]:{version:2,revision:3,portrait:null},
    'yuquan.v1.journal':{score:31},'zhoushan.missions.1':{regatta:47},
  })
  let denied=true
  const player=openProfile('haining',key=>denied?undefined:store.get(key),store.set)
  denied=false
  assert.equal(player.visit(),'ok')
  const {journey}=JSON.parse(store.get(PROFILE_KEY)!)
  assert.deepEqual(journey.visited,['haining'])
  assert.equal(journey.scores['yuquan.score'],31)
  assert.equal(journey.times['zhoushan.regatta'],47)
})

test('首读失败期间另一页已创建主档，拒绝覆盖换装，独立到访可合并',()=>{
  const store=memory()
  let readable=false
  const open=(id:string)=>openProfile(id,key=>readable?store.get(key):undefined,store.set)
  const visiting=open('yiwu'), editing=open('haining')
  assert.equal(visiting.visit(),'blocked')
  assert.equal(editing.choose(1,2),'blocked')
  const peer=store.open('xixi')
  assert.equal(peer.choose(4,3),'ok')
  readable=true
  assert.equal(visiting.save(),'ok')
  assert.equal(editing.save(),'changed')
  const merged=store.open()
  assert.deepEqual([merged.look,merged.face,merged.state.journey.visited],[4,3,['yiwu']])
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

test('主档修订号到达上界时保留原角色和成绩，不能写出旧页面无法读取的新档',()=>{
  for(const revision of [Number.MAX_SAFE_INTEGER-1,Number.MAX_SAFE_INTEGER]){
    const store=memory()
    const home=store.open()
    assert.equal(home.sculpt({...hazumiTemplate(),name:'阿澄'},4),'ok')
    assert.equal(home.visit(),'ok')
    const original=JSON.stringify({...home.state,revision})
    store.data.set(PROFILE_KEY,original)
    const away=store.open('yiwu')
    assert.equal(away.portrait?.name,'阿澄')
    assert.equal(away.visit(),'changed')
    assert.equal(store.get(PROFILE_KEY),original)
    const restored=store.open('xixi')
    assert.equal(restored.state.revision,revision)
    assert.deepEqual(restored.state.journey.visited,['yuquan'])
    assert.deepEqual(restored.portrait,home.portrait)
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

test('设置页暂挂保存后，旧时钟滑杆不能覆盖另一校区刚锁定的时间',()=>{
  const store=memory()
  const page=store.open('yiwu'),peer=store.open('zhijiang')
  const opened=page.state
  assert.equal(opened.clock,9.3)
  assert.equal(peer.update({clock:22,autoTime:false}),'ok')
  // The settings tab defers the storage event. Hiding the page checkpoints
  // its running clock and merges the remote freeze behind the open controls.
  page.stage({clock:9.4})
  assert.equal(page.save(),'ok')
  assert.deepEqual([page.state.clock,page.state.autoTime],[22,false])
  const writes=store.writes.length
  assert.equal(page.update({clock:13,autoTime:false},opened),'changed')
  assert.equal(page.update({autoTime:false},opened),'changed')
  assert.equal(store.writes.length,writes)
  assert.equal(store.open().state.clock,22)
  assert.equal(page.update({clock:13,autoTime:false},page.state),'ok')
  assert.equal(page.update({clock:13.5,autoTime:false},page.state),'ok')
  assert.equal(store.open().state.clock,13.5)
})

test('设置页只拦截同项冲突，允许相同选择、独立修改和连续滑杆输入',()=>{
  for(const suspended of [false,true]){
    const store=memory()
    const page=store.open('yuquan'),peer=store.open('xixi')
    const opened=page.state
    assert.equal(peer.update({keys:'legacy',camera:2,volume:.25,weather:'rain',music:false,sensitivity:1.5}),'ok')
    if(suspended)assert.equal(page.save(),'ok')
    for(const patch of [{keys:'unified'},{camera:1},{volume:.6},{weather:'mist'},{music:true},{sensitivity:.95}] as const){
      assert.equal(page.update(patch,opened),'changed')
    }
    assert.equal(store.writes.length,1)
    assert.equal(page.update({keys:'legacy',music:false},opened),'ok')
    assert.equal(store.writes.length,1)
    assert.equal(page.update({clock:18,autoTime:false},opened),'ok')
    for(const volume of [.26,.27,.28])assert.equal(page.update({volume},page.state),'ok')
    const p=store.open('huajiachi').state
    assert.deepEqual([p.keys,p.camera,p.volume,p.weather,p.music,p.sensitivity,p.clock],['legacy',2,.28,'rain',false,1.5,18])
  }
})

test('自动流逝不产生编辑冲突，暂停时保留面板显示的时间，手动设置时钟和开关视作一项',()=>{
  for(const suspended of [false,true]){
    const store=memory()
    const page=store.open('zhoushan'),peer=store.open('yuquan')
    page.stage({clock:11})
    const opened=page.state
    peer.stage({clock:12})
    assert.equal(peer.save(),'ok')
    if(suspended)assert.equal(page.save(),'ok')
    assert.equal(page.update({autoTime:false},opened),'ok')
    assert.deepEqual([page.state.autoTime,page.state.clock],[false,11])
    const frozen=page.state
    assert.equal(peer.refresh(),'ok')
    assert.equal(peer.update({autoTime:false,clock:20}),'ok')
    if(suspended)assert.equal(page.save(),'ok')
    assert.equal(page.update({autoTime:true},frozen),'changed')
    assert.equal(page.update({autoTime:false,clock:20},frozen),'ok')
    assert.equal(page.update({autoTime:true},page.state),'ok')
    assert.deepEqual([page.state.autoTime,page.state.clock],[true,20])
  }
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

test('角色页暂挂时合入其他标签页的形象，旧换装和随后打开的捏脸都不能覆盖它',()=>{
  for(const sameFace of [false,true]){
    const store=memory()
    const page=store.open('xixi')
    assert.equal(page.sculpt({...preset(0),name:'林溪',chin:91},6),'ok')
    const opened=page.state,look=page.look,face=page.face
    const peer=store.open('zhoushan')
    const portrait={...preset(sameFace?face:1),name:'春晓',chin:30}
    const outfit=sameFace?look:4
    assert.equal(peer.sculpt(portrait,outfit),'ok')
    // The character tab defers its storage event. A second suspension still
    // checkpoints the clock and brings the remote revision into memory.
    page.stage({clock:13})
    assert.equal(page.save(),'ok')
    assert.deepEqual(page.portrait,portrait)
    const writes=store.writes.length
    assert.equal(page.choose(look,face,opened),'changed')
    const stale=portraitDraft(opened,face)
    assert.equal(page.sculpt({...stale,name:'旧草稿'},look,opened),'changed')
    assert.equal(store.writes.length,writes)
    const fresh=store.open()
    assert.deepEqual([fresh.look,fresh.face,fresh.portrait],[outfit,portrait.base,portrait])
    assert.equal(page.choose(look,face,page.state),'ok','重新打开角色页后可主动变更')
  }
})

test('其他校区仅修改偏好和旅程时可继续提交当前换装，下一次提交使用新快照',()=>{
  const store=memory()
  const page=store.open('xixi'),opened=page.state
  const peer=store.open('zhoushan')
  assert.equal(peer.visit(),'ok')
  assert.equal(peer.update({weather:'rain'}),'ok')
  assert.equal(page.save(),'ok')
  assert.equal(page.choose(6,2,opened),'ok')
  const applied=page.state
  assert.equal(page.choose(5,2,applied),'ok')
  const fresh=store.open()
  assert.deepEqual([fresh.look,fresh.face,fresh.state.weather],[5,2,'rain'])
  assert.deepEqual(fresh.state.journey.visited,['zhoushan'])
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

test('大厅和手册使用当前脸型，改昵称后切回旧脸仍保留全部捏脸数据',()=>{
  for(const fromLobby of [true,false]){
    const original={...preset(2),name:'知夏',nose:67,tipHeight:-37,lipDepth:28,glasses:true}
    const store=memory({[profileKey]:original})
    const old=store.get(profileKey)
    const player=store.open()
    assert.equal(player.choose(6,1),'ok')
    const editor=store.open('zhoushan')
    const opened=editor.state
    const draft=portraitDraft(opened,editor.face)
    assert.deepEqual(draft,{...preset(1),original:true,name:original.name})
    draft.name='春晓'
    assert.equal(editor.sculpt(draft,fromLobby?undefined:4,opened),'ok')
    const next=store.open('xixi')
    const renamed={...original,name:draft.name}
    assert.deepEqual([next.look,next.face,next.portrait],[fromLobby?6:4,1,null])
    assert.deepEqual(next.state.portrait,renamed)
    assert.deepEqual(portraitDraft(next.state,2),renamed)
    assert.equal(next.choose(4,2),'ok')
    assert.deepEqual(store.open().portrait,renamed)
    assert.equal(store.get(profileKey),old)
    assert.ok(store.writes.every(key=>key===PROFILE_KEY))
  }
})

test('首次工坊保留新生预设，只改昵称不会替旧存档选择统一脸型',()=>{
  const fresh=memory().open()
  assert.equal(hasWardrobe(fresh.state),false)
  assert.deepEqual(portraitDraft(fresh.state,fresh.face),preset(0))
  for(const skipped of [false,true]){
    const store=memory({'yuquan.v1.journal':{outfit:2},'xixi.explorer.3':{look:1,face:3}})
    const home=store.open()
    if(skipped)assert.equal(home.skip(),'ok')
    const opened=home.state
    assert.equal(hasWardrobe(opened),true)
    const draft=portraitDraft(opened,home.face)
    assert.equal(draft.original,true)
    assert.equal(home.sculpt({...draft,name:'林溪'},undefined,opened),'ok')
    const xixi=store.open('xixi')
    assert.deepEqual([home.look,home.face,home.portrait],[5,0,null])
    assert.deepEqual([xixi.look,xixi.face,xixi.portrait,xixi.needsChoice],[1,3,null,!skipped])
    assert.equal(portraitDraft(xixi.state,xixi.face).name,'林溪')
    assert.deepEqual(xixi.state.presets,opened.presets)
  }
})

test('改名草稿不覆盖另一页刚更新的隐藏捏脸，主动编辑新脸仍可替换',()=>{
  const original={...preset(2),nose:57}
  const store=memory({[profileKey]:original})
  const home=store.open()
  home.choose(4,1)
  const opened=home.state
  const draft=portraitDraft(opened,home.face)
  const peer=store.open('xixi')
  assert.equal(peer.sculpt({...original,nose:79}),'ok')
  assert.equal(peer.choose(4,1),'ok')
  assert.equal(home.refresh(),'ok')
  assert.equal(home.sculpt({...draft,name:'改名'},undefined,opened),'changed')
  assert.equal(store.open().state.portrait?.nose,79)
  const replacement={...preset(1),name:'春晓',chin:32}
  assert.equal(home.sculpt(replacement,6,home.state),'ok')
  assert.deepEqual(store.open().portrait,replacement)
  assert.equal(home.sculpt({...preset(1),original:true},6,home.state),'ok')
  assert.equal(store.open().portrait,null)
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

test('共享试穿不串用其他窗口刚换的脸，重选后可保存',()=>{
  const store=memory()
  const one=store.open('yiwu'),two=store.open('zhijiang')
  const draft=one.state
  assert.equal(two.choose(5,2),'ok')
  assert.equal(one.refresh(),'ok')
  assert.equal(one.choose(4,0,draft),'changed')
  assert.deepEqual([store.open().look,store.open().face],[5,2])
  assert.equal(one.choose(4,one.face,one.state),'ok')
  assert.deepEqual([store.open().look,store.open().face],[4,2])
})

test('其他标签页只改天气时，已打开的试穿仍能保存',()=>{
  const store=memory()
  const one=store.open('zhoushan'),two=store.open('yuquan')
  const draft=one.state
  assert.equal(two.update({weather:'rain'}),'ok')
  assert.equal(one.refresh(),'ok')
  assert.equal(one.choose(1,2,draft),'ok')
  const next=store.open()
  assert.deepEqual([next.look,next.face,next.state.weather],[1,2,'rain'])
})
