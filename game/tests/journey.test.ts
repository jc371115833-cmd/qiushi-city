import test from 'node:test'
import assert from 'node:assert/strict'
import {availableVehicles,honours,localReceipts,mergeJourney,readJourney,relay,relayProgress,seaScore,stamp,windAndLeaves,yuquanCount} from '../gameplay/journey'
import {colours} from '../gameplay/postcards'
import {openProfile,PROFILE_KEY} from '../gameplay/profile'
import {anchorNames,arrival,consumeArrival,depart,stops,travelURL} from '../gameplay/travel'

function archive(slots:Record<string,unknown>={}){
  const data=new Map(Object.entries(slots).map(([k,v])=>[k,JSON.stringify(v)]))
  const get=(k:string)=>data.get(k)??null
  const open=(area:string)=>openProfile(area,get,(k,v)=>{
    assert.equal(k,PROFILE_KEY)
    data.set(k,v)
    return true
  })
  return {data,get,open}
}

test('the passport keeps currencies and practice separate and imports a protected lighthouse receipt',()=>{
  const {get}=archive({
    'yuquan.v1.journal':{score:150,jobs:{morning:{time:46,best:34},race:{best:12},fake:{time:1,best:1}},seals:[1,1,-2,29,30],photos:[0,38,39]},
    'zhoushan.missions.1':{survey:21,courier:12,regatta:55,beacon:50,extra:31},
    'zhoushan.tower.1':43,'zhoushan.paddle.six.1':32,
    'xixi.adventure.1':{next:1,best:[80,0,'80'],practice:100},
    'huajiachi.adventure.1':{best:[101,-4,60],practice:0},
  })
  const j=localReceipts(get)
  assert.equal(yuquanCount(j),1)
  assert.equal(seaScore(j),360)
  assert.deepEqual(j.collections,['yuquan.seals.1','yuquan.seals.29','yuquan.photos.0','yuquan.photos.38'])
  assert.deepEqual(j.scores,{'yuquan.score':150,'xixi.light':80,'xixi.practice':100,'huajiachi.island':60})
  assert.equal(j.times['zhoushan.beacon'],43)
  assert.equal(j.times['zhoushan.regatta'],55)
  assert.equal(j.times['zhoushan.paddle'],32)
  assert.deepEqual(honours(j),['海岛向导'])
})

test('late legacy writes cannot revoke a lantern or replace a better notebook score',()=>{
  const {open,data}=archive({
    'zhoushan.missions.1':{survey:40,beacon:60},
    'xixi.adventure.1':{best:[96,50,0]},
  })
  const early=open('xixi')
  assert.equal(early.visit(),'ok')
  const later=open('zhoushan')
  data.set('zhoushan.missions.1','{"survey":30,"regatta":12}')
  data.set('zhoushan.tower.1','62')
  data.set('xixi.adventure.1','{"best":[20,100,0]}')
  assert.equal(later.save(),'ok')
  assert.equal(early.save(),'ok')
  const j=open('yuquan').state.journey
  assert.equal(j.times['zhoushan.beacon'],60)
  assert.equal(j.times['zhoushan.survey'],30)
  assert.equal(j.times['zhoushan.regatta'],12)
  assert.equal(seaScore(j),280)
  assert.equal(j.scores['xixi.light'],96)
  assert.equal(j.scores['xixi.academy'],100)
  assert.deepEqual(mergeJourney(j,j),j)
})

test('vehicle permissions are campus-specific and borrowing a job vehicle does not unlock it',()=>{
  const j=readJourney({rides:['fork','patrol','kayak']})
  assert.equal(availableVehicles('yuquan',j).includes('fork'),false)
  assert.equal(availableVehicles('yuquan',j).includes('patrol'),false)
  assert.equal(availableVehicles('xixi',j).includes('kayak'),false)
  assert.equal(availableVehicles('huajiachi',j).includes('kayak'),false)
  assert.equal(availableVehicles('zhoushan',j).includes('kayak'),true)
  assert.deepEqual(availableVehicles('future',j),[])
  j.times['yuquan.cargo']=33
  j.times['yuquan.escape']=52
  assert.equal(availableVehicles('yuquan',j).length,8)
})

test('the downhill best time belongs to the run that delivered the most pages',()=>{
  const run=(hillPages:number,best:number)=>localReceipts(archive({
    'yuquan.v1.journal':{hillPages,jobs:{downhill:{time:best,best}}},
  }).get)
  const fast=run(9,41),better=run(15,50)
  const result=mergeJourney(fast,better)
  assert.deepEqual(result,mergeJourney(better,fast))
  assert.equal(result.scores['yuquan.hillPages'],15)
  assert.equal(result.times['yuquan.downhill'],50)
  assert.equal(mergeJourney(result,run(15,44)).times['yuquan.downhill'],44)
  assert.equal(mergeJourney(result,run(18,12)).times['yuquan.downhill'],50)
  assert.deepEqual(readJourney(result),result)
})


test('the four-stop relay resumes after each reload and cannot be claimed twice or by a practice round',()=>{
  const {data,open}=archive({
    'yuquan.v1.journal':{jobs:{meetup:{time:60,best:44}}},
    'zhoushan.paddle.six.1':42,'xixi.adventure.1':{practice:95},
    'huajiachi.adventure.1':{best:[64,99,85]},
  })
  assert.equal(open('huajiachi').checkIn(),'blocked')
  for(const [i,stage] of relay.entries()){
    const p=open(stage.area)
    assert.equal(p.visit(),'ok')
    assert.equal(relayProgress(p.state.journey),i)
    if(stage.area==='zhoushan'){
      assert.equal(p.checkIn(),'blocked')
      data.set('zhoushan.missions.1','{"regatta":46}')
    }
    if(stage.area==='xixi'){
      assert.equal(p.checkIn(),'blocked')
      data.set('xixi.adventure.1','{"best":[77,95,68],"practice":99}')
    }
    assert.equal(p.checkIn(),'ok')
    assert.equal(p.checkIn(),'blocked')
    const next=open(stage.area)
    assert.equal(relayProgress(next.state.journey),i+1)
    assert.deepEqual(next.state.journey.stamps,relay.slice(0,i+1).map(s=>s.id))
  }
  const j=open('yuquan').state.journey
  assert.deepEqual(honours(j),['四校足迹','四校信使','诗与荷'])
  assert.equal(stamp(j,'huajiachi'),false)
  assert.equal(seaScore(j),100)
})

test('Wind and Leaves recognises only real leaves and lit piers in either order',()=>{
  const journal='zhijiang.journal.1',flight='yiwu.kites.1'
  const {data,open}=archive({
    [journal]:{leaves:['camphor','camphor','rose',false]},
    [flight]:{bridge:48,shore:40,tower:61,other:96},
  })
  const start=open('yiwu')
  assert.deepEqual(windAndLeaves(start.state.journey),{leaves:[false,true],kites:[true,false,false],complete:false})
  assert.equal(start.save(),'ok')
  data.set(journal,JSON.stringify({leaves:['sweetgum']}))
  data.set(flight,JSON.stringify({shore:64,tower:100}))
  const next=open('zhijiang')
  assert.equal(next.save(),'ok')
  data.delete(journal);data.delete(flight)
  const saved=open('yuquan').state.journey
  assert.deepEqual(windAndLeaves(saved),{leaves:[true,true],kites:[true,true,true],complete:true})
  assert.deepEqual(honours(saved),['风与叶'])
  assert.deepEqual(saved.scores,{})
  assert.equal(saved.collections.length,5)
  assert.deepEqual(readJourney({collections:['zhijiang.leaves.other','yiwu.kite.other']}).collections,[])
  for(const score of [0,40,47,48.5,61,62,63,101,'80',true,null]){
    const j=localReceipts(archive({[flight]:{tower:score}}).get)
    assert.deepEqual(j.collections,[])
  }
})

test('untrusted or damaged receipts cannot silently unlock the challenge',()=>{
  const j=readJourney({
    visited:['__proto__','xixi','xixi'],rides:['constructor','bike','bike'],
    scores:{'xixi.practice':98,'huajiachi.garden':-1,'xixi.light':999},
    stamps:relay.map(s=>s.id),
    times:{'zhoushan.regatta':0,'yuquan.finale':NaN,'yuquan.foo':3,'zhoushan.beacon':'9'},
  })
  assert.equal(relayProgress(j),0)
  assert.deepEqual(honours(j),[])
  assert.deepEqual(j.rides,['bike'])
  assert.deepEqual(j.visited,['xixi'])
  assert.deepEqual(j.times,{})
  assert.deepEqual(j.scores,{'xixi.practice':98})
})

test('两站各自保留脚印和纪念品，读档不重复写入，不更改四校接力条件',()=>{
  const {data,open}=archive({
    'zhijiang.journal.1':{look:1,best:71.22,complete:true,photos:['main','main','foreign'],sketches:['villa'],
      prints:['clock','library'],loan:'main',clips:['main','post','market'],bookmark:{x:139}},
    'yiwu.explorer.3':{look:2,face:3},
    'yiwu.adventure.1':{best:[83,99,100],replies:['th','sw','uz','sw'],rounds:[0,0,0]},
    'xixi.adventure.1':{best:[20,50,70]},'huajiachi.adventure.1':{best:[30,80,60]},
  })
  const start=open('zhijiang')
  assert(!data.has(PROFILE_KEY))
  assert(start.needsChoice)
  assert.equal(start.state.presets.zhijiang.look,'maple-red')
  assert.equal(start.state.presets.yiwu.face,'muqing')
  assert.equal(start.skip(),'ok')
  assert.equal(start.look,6)
  const guest=open('yiwu')
  assert.equal(guest.look,2)
  assert.equal(guest.face,3)
  assert.equal(guest.choose(5,0),'ok')
  // Simulate the six-campus save before Haining's first visit.
  for(const id of Object.keys(stops))if(id!=='haining')assert.equal(open(id).visit(),'ok')
  const other=open('yuquan')
  assert.equal(other.look,5)
  const j=other.state.journey
  assert.equal(j.times['zhijiang.ascent'],71.22)
  assert.equal(relayProgress(j),0)
  assert.equal(j.scores['yiwu.library'],99)
  assert.deepEqual(new Set(j.collections),new Set(['zhijiang.chime','zhijiang.photos.main','zhijiang.sketches.villa',
    'zhijiang.prints.clock','zhijiang.prints.library','zhijiang.clips.market','zhijiang.clips.main',
    'zhijiang.clips.post','yiwu.reply.sw','yiwu.reply.uz','yiwu.reply.th']))
  assert.deepEqual(honours(j),['四校足迹','诗与荷','六校足迹','月轮钟声','四城笔友'])
  assert.deepEqual(availableVehicles('zhijiang',j),['bike','scooter','board','bus'])
  assert.deepEqual(availableVehicles('haining',j),['bike','scooter','board'])
  assert.deepEqual(availableVehicles('yiwu',j),availableVehicles('xixi',j))
  const before=data.get(PROFILE_KEY)
  assert.equal(other.save(),'ok')
  assert.equal(data.get(PROFILE_KEY),before)
  data.set('zhijiang.journal.1','{"best":83}')
  assert.equal(other.refresh(),'ok')
  assert.equal(other.state.journey.times['zhijiang.ascent'],71.22)
  assert(other.state.journey.collections.includes('zhijiang.chime'))
  assert.equal(open('haining').visit(),'ok')
  assert.deepEqual(honours(open('yiwu').state.journey),['四校足迹','诗与荷','六校足迹','七校足迹','月轮钟声','四城笔友'])
})

test('无效的借版、缺少前序站的回信和练习成绩不能进入履历',()=>{
  const {get}=archive({
    'zhijiang.journal.1':{best:-12,complete:'yes',clips:['post'],prints:['unknown'],loan:'library'},
    'yiwu.adventure.1':{best:[92,101,78],replies:['sw','th','uz'],practice:100},
  })
  const j=localReceipts(get)
  assert.deepEqual(j.collections,['yiwu.reply.sw'])
  assert.deepEqual(j.scores,{'yiwu.hall':92})
  assert.deepEqual(j.times,{})
  assert.deepEqual(readJourney({collections:['zhijiang.photos.other','yiwu.reply.other']}).collections,[])
  assert(!honours(j).includes('四城笔友'))
})

test('损坏的共享履历与分校档遵守相同的收集范围和前置条件，不给拼景上色',()=>{
  const {open}=archive({
    [PROFILE_KEY]:{version:2,revision:1,journey:{
      collections:['yuquan.seals.30','yuquan.photos.999','yuquan.photos.01','yuquan.cats.8','yuquan.aerial.6',
        'yuquan.photos.-1','yuquan.badge.','zhijiang.clips.post','yiwu.reply.th'],
      scores:{'yiwu.tower':100},
    }},
  })
  const shared=open('haining').state.journey
  const local=localReceipts(archive({
    'yuquan.v1.journal':{seals:[30],photos:[999,'01',-1],cats:[8],aerial:[6],achievements:['']},
    'zhijiang.journal.1':{clips:['post']},
    'yiwu.adventure.1':{best:[0,0,100],replies:['th']},
  }).get)
  assert.deepEqual(shared,local)
  assert.equal(colours(shared).yuquan,false)
  assert.equal(colours(shared).yiwu,false)
})

test('旧履历保留合法编号、成就和自定义校区，按护照站序核验回信而不依赖字段顺序',()=>{
  const home=localReceipts(archive({
    'yuquan.v1.journal':{seals:[0,29],photos:[0,38],cats:[7],aerial:[5],achievements:['往届.纪念章','甲'.repeat(128)]},
  }).get)
  assert.deepEqual(readJourney(home),home)
  const collections=[...home.collections,'zhijiang.clips.post','zhijiang.clips.market','yiwu.reply.uz','yiwu.reply.sw']
  const scores={'yiwu.library':82,'yiwu.hall':91,'haining.college':88}
  const saved={...home,visited:['lakeside-2'],collections,scores}
  assert.deepEqual(readJourney({...saved,collections:[...collections,'yiwu.reply.th']}),saved)
  const broken=readJourney({scores:{'yiwu.tower':100,'yiwu.library':101,'yiwu.hall':91},collections:['yiwu.reply.sw','yiwu.reply.th']})
  assert.deepEqual(broken.scores,{'yiwu.hall':91})
  assert.deepEqual(broken.collections,['yiwu.reply.sw'])
})

test('travel round-trips all named anchors through generated links under a subdirectory',()=>{
  const base='https://host.invalid/demo/sub/site/xixi/'
  for(const [area,anchors] of Object.entries(stops)){
    const target={area,name:area,href:area==='yuquan'?'../index.html':'../'+area+'/?locale=zh'}
    for(const anchor of Object.keys(anchors)){
      const url=new URL(travelURL(target,anchor,base))
      assert.ok(url.pathname.startsWith('/demo/sub/site/'))
      if(area!=='yuquan')assert.equal(url.searchParams.get('locale'),'zh')
      assert.equal(arrival(area,url.search),anchor)
      assert.equal(arrival('other',url.search),null)
      assert.equal(url.searchParams.has('x'),false)
      assert.equal(url.searchParams.has('z'),false)
    }
  }
  assert.equal(arrival('zhoushan','?start=kayak'),null)
  assert.equal(arrival('xixi','?travel=xixi&anchor=__proto__'),'gate')
  assert.equal(arrival('huajiachi','?travel=huajiachi&anchor=light'),'gate')
  assert.deepEqual(anchorNames('future'),{gate:'校门'})
  assert.throws(()=>travelURL({area:'xixi',name:'西溪',href:'https://external.invalid/xixi/'},'gate',base))
  assert.throws(()=>travelURL({area:'xixi',name:'西溪',href:'file:///xixi/'},'gate',base))
})

test('a blocked or newly started activity prevents navigation and cancellation has no side effects',()=>{
  const events:string[]=[]
  const hooks={abandon:()=>'未结算的比赛',save:()=>{events.push('local');return true},leave:()=>{events.push('leave')}}
  const save=()=>{events.push('profile');return 'ok' as const}
  const go=()=>{events.push('navigate')}
  assert.equal(depart({...hooks,blocked:()=>'仍在追逐中'},save,'未结算的比赛',go),'restricted')
  assert.equal(depart(hooks,save,undefined,go),'cancelled')
  assert.equal(depart(hooks,save,'另一个活动',go),'cancelled')
  assert.deepEqual(events,[])
  assert.equal(depart(hooks,save,'未结算的比赛',()=>{throw Error('navigation denied')}),'unavailable')
  assert.deepEqual(events,['local','profile'])
  events.length=0
  assert.equal(depart(hooks,save,'未结算的比赛',go),'ok')
  assert.deepEqual(events,['local','profile','navigate','leave'])
})

test('arrival consumes only the current campus ticket, retaining direct links, history state and fragment',()=>{
  const where={href:'https://host.invalid/demo/xixi/?locale=zh&travel=xixi&anchor=light&start=gate#remember'}
  const state={fromTitle:'previous'}
  let replacements=0
  const nav:Pick<History,'state'|'replaceState'>={state,replaceState(value,_unused,url){
    assert.equal(value,state)
    replacements++
    where.href=String(url)
  }}
  assert.equal(consumeArrival('huajiachi',where,nav),null)
  assert.equal(replacements,0)
  assert.equal(consumeArrival('xixi',where,nav),'light')
  assert.equal(where.href,'https://host.invalid/demo/xixi/?locale=zh&start=gate#remember')
  assert.equal(consumeArrival('xixi',where,nav),null)
  assert.equal(replacements,1)
  where.href='https://host.invalid/demo/xixi/?travel=xixi&anchor=library'
  assert.equal(consumeArrival('xixi',where,{state,replaceState(){throw Error('denied')}}),'library')
})


test('travel never releases the current character if either save fails or cannot be read back',()=>{
  let left=false,navigated=false
  const leave=()=>{left=true},go=()=>{navigated=true}
  for(const status of ['changed','blocked'] as const){
    assert.equal(depart({save:()=>status,leave},()=>'ok',undefined,go),status)
    assert.equal(depart({save:()=>true,leave},()=>status,undefined,go),status)
  }
  assert.equal(depart({save:()=>false,leave},()=>'ok',undefined,go),'blocked')
  assert.equal(depart({save:()=>{throw Error('denied')},leave},()=>'ok',undefined,go),'blocked')
  const lying=openProfile('xixi',()=>null,()=>true)
  assert.equal(depart({save:()=>true,leave},lying.save,undefined,go),'blocked')
  assert.equal(left,false)
  assert.equal(navigated,false)
})
