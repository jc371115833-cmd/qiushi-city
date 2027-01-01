import test from 'node:test'
import assert from 'node:assert/strict'
import {FixedClock} from '../../../engine/timing'
import {campusInfo,landingIndex} from '../../../gameplay/campuses'
import {mountainLooks,openProfile} from '../../../gameplay/profile'
import {looks} from '../../../engine/avatar/wardrobe.js'
import {anchorNames,arrival} from '../../../gameplay/travel'
import {byId,passable,places} from '../src/campus'
import {restore} from '../src/journal'
import {Game} from '../src/game'
import {mountainTime,phaseAt,shortcut} from '../src/session'

test('旅行四站使用步行视点和既有朝向，不带入车速或覆盖选角锚点',()=>{
  const j=restore('{"anchor":"green"}')
  const g=new Game(j)
  const anchors=campusInfo('zhijiang').anchors
  assert.equal(anchors.length,4)
  for(const [id,name] of Object.entries(anchorNames('zhijiang'))){
    const p=byId(id)
    assert.equal(p.name,name)
    assert.equal(places[landingIndex('zhijiang',id)],p)
    assert(passable(p.x,p.z))
    assert.equal(arrival('zhijiang','?travel=zhijiang&anchor='+id),id)
    g.startTour()
    g.speed=10
    g.travel(id)
    assert.deepEqual([g.x,g.z,g.facing,g.yaw],[p.x,p.z,p.view,p.view])
    assert.deepEqual([g.speed,g.inVehicle,j.anchor],[0,false,'green'])
  }
  assert.equal(arrival('zhijiang','?travel=zhijiang&anchor=unknown'),'gate')
  assert.equal(arrival('zhijiang','?travel=yiwu&anchor=library'),null)
})
const starters=mountainLooks.map(id=>looks.findIndex(look=>look.id===id))
test('之江共享角色编辑不能覆盖另一页刚保存的脸型，重新选择时可合并独立设置',()=>{
  const data=new Map<string,string>()
  const open=(area:string)=>openProfile(area,k=>data.get(k)??null,(k,v)=>{data.set(k,v);return true})
  const page=open('zhijiang'),other=open('yuquan')
  const opened=page.state
  assert.equal(other.choose(starters[1],2),'ok')
  assert.equal(page.refresh(),'ok')
  assert.equal(page.choose(starters[0],page.face,opened),'changed')
  const saved=open('zhijiang')
  assert.deepEqual([saved.look,saved.face],[starters[1],2])
  const retry=page.state
  assert.equal(other.update({volume:.25}),'ok')
  assert.equal(page.refresh(),'ok')
  assert.equal(page.choose(starters[0],page.face,retry),'ok')
  const result=open('yuquan')
  assert.deepEqual([result.look,result.face,result.state.volume],[starters[0],2,.25])
})
test('统一和原分校键位只触发一个指令，保留楼内换层、到活动点、旧装束顺序',()=>{
  assert.deepEqual(starters,[1,6,3])
  const keys=['E','F','J','N','C','K','V','O','B','I','H','U','Y','T','G','L']
  assert.deepEqual(keys.map(k=>shortcut('Key'+k,'unified')),
    ['e','f','n',undefined,'v','c',undefined,'k','garage','b','h','hide','travel','settings','g','l'])
  assert.deepEqual(keys.map(k=>shortcut('Key'+k,'legacy')),
    ['e','full','punch','n','c','k','v',undefined,'b','garage','hide',undefined,'travel','settings','g','l'])
  assert.equal(shortcut('KeyZ','unified'),'punch')
  assert.equal(shortcut('KeyZ','legacy'),undefined)
  assert.equal(shortcut('Slash','legacy'),'h')
  assert.equal(shortcut('KeyR','unified'),'r')
  assert.equal(shortcut('KeyR','unified',true),'recall')
  assert.equal(shortcut('KeyR','legacy'),'recall')
  for(const scheme of ['legacy','unified'] as const){
    assert.equal(shortcut('Digit0',scheme),'f')
    assert.equal(shortcut('Numpad0',scheme),'f')
  }
  assert.equal(shortcut('constructor'),undefined)
})
test('钟楼、观光车、校园偏好共用同一天，设置定格和跨日不受帧率影响',()=>{
  assert.deepEqual([0,5.49,5.5,6.99,7,16.99,17,19.49,19.5,23.99].map(phaseAt),[2,2,1,1,0,0,1,1,2,2])
  for(const fps of [10,30,60,144]){
    const data=new Map<string,string>()
    const profile=openProfile('zhijiang',k=>data.get(k)??null,(k,v)=>{data.set(k,v);return true})
    profile.update({clock:23.99,autoTime:true})
    const g=new Game(restore(null)),day=mountainTime(g,profile)
    const clock=new FixedClock()
    for(let i=0;i<fps*18;i++)clock.advance(1/fps,day.tick)
    assert(Math.abs(day.hour-.24)<1e-6)
    day.stage()
    assert.equal(g.journal.time,2)
    assert.equal(profile.state.clock,day.hour)
    assert.equal(day.cycle(),'ok')
    day.tick(15)
    assert.equal(day.hour,10)
    assert.equal(g.journal.time,0)
    assert.equal(profile.state.autoTime,false)
  }
})

test('黄昏链接只预览光照，不污染手记与跨校时间，主动切换后取消预览',()=>{
  const data=new Map<string,string>()
  const profile=openProfile('zhijiang',k=>data.get(k)??null,(k,v)=>{data.set(k,v);return true})
  profile.update({clock:10,autoTime:true})
  const g=new Game(restore(null)),day=mountainTime(g,profile,'dusk')
  day.tick(72)
  day.stage();day.apply()
  assert.equal(day.hour,18)
  assert.equal(g.journal.time,0)
  assert.equal(profile.state.clock,11)
  day.cycle()
  assert.equal(day.hour,21)
  assert.equal(g.journal.time,2)
  assert.equal(profile.state.clock,21)
})
