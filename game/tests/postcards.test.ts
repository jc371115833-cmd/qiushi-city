import test from 'node:test'
import assert from 'node:assert/strict'
import {honours,localReceipts,readJourney} from '../gameplay/journey'
import {available,campuses,colours,connections,openPostcards,pattern,postKey,stops,times} from '../gameplay/postcards'
import {anchorNames} from '../gameplay/travel'
import {openSlot} from '../platform/storage'

test('七校拼景只使用已有正式站点，缺一站或离线时隐藏入口',()=>{
  for(const area of campuses){
    const links=campuses.filter(id=>id!==area).map(area=>({area}))
    assert.ok(Object.hasOwn(anchorNames(area),stops[area]))
    assert.equal(available(area,links),true)
    assert.equal(available(area,links.slice(1)),false)
    assert.equal(available(area,[]),false)
  }
})

test('各校正式任务为七景上色，签到、练习、断点和无效旧档不计',()=>{
  const journal=readJourney({
    visited:campuses,collections:['yiwu.kite.bogus','zhijiang.leaves.other'],
    scores:{'huajiachi.practice':80,'xixi.practice':92,'haining.practice':80,
      'haining.clock':41,'haining.bridge':36,'haining.college':104},
  })
  assert.ok(honours(journal).includes('六校足迹'))
  assert.ok(honours(journal).includes('七校足迹'))
  assert.ok(!honours(journal).includes('书院灯影'))
  assert.ok(!Object.values(colours(journal)).some(Boolean))
  const saved:Record<string,unknown>={
    'yuquan.v1.journal':{seals:[0]},
    'zhoushan.missions.1':{survey:45},
    'xixi.adventure.1':{best:[61,0,0]},
    'huajiachi.adventure.1':{best:[90,0,0]},
    'yiwu.kites.1':{shore:48},
    'zhijiang.journal.1':{leaves:['camphor']},
    'haining.adventure.1':{best:[0,41,40,100],practice:100},
  }
  const read=()=>localReceipts(k=>JSON.stringify(saved[k]))
  const j=read()
  assert.deepEqual(Object.keys(j.scores).filter(s=>s.startsWith('haining.')),['haining.college'])
  assert.ok(Object.values(colours(j)).every(Boolean))
  assert.ok(!honours(j).includes('书院灯影'))
  saved['haining.adventure.1']={best:[40,84,100]}
  assert.ok(honours(read()).includes('书院灯影'))
  assert.equal(readJourney(read()).scores['haining.clock'],84)
})

test('每套拼景都能沿相邻边走完七校并回到中心，任意一块错位都不能结算',()=>{
  for(const t of times){
    const turns=pattern(t).map(tile=>tile.from)
    const route=connections(t,turns)
    assert.equal(route.loop,true)
    assert.equal(route.count,7)
    const order=new Set<number>()
    let at=0,last=-1
    for(let step=0;step<7;step++){
      assert.ok(!order.has(at))
      order.add(at)
      const next=route.links[at].find(n=>n!==last)!
      assert.ok(route.links[next].includes(at))
      last=at;at=next
    }
    assert.equal(at,0)
    for(let i=0;i<7;i++)for(let k=1;k<6;k++){
      const wrong=[...turns]
      wrong[i]=(turns[i]+k)%6
      assert.equal(connections(t,wrong).loop,false)
    }
  }
})

test('仅保存方向与版本，按块恢复坏档，重开、换版、提示和多页竞争不丢进度',()=>{
  let raw=JSON.stringify({edition:'fake',night:{yiwu:9,haining:3},sunset:null,dawn:'bad',solved:true})
  const open=()=>openPostcards(openSlot(postKey,()=>raw,(_,s)=>{raw=s;return true}))
  const a=open(),b=open()
  assert.equal(a.edition,'dawn')
  assert.equal(a.view('night').ports[0][0],3)
  assert.ok(a.view('night').ports[3][0]<6)
  assert.equal(a.view().loop,false)
  assert.equal(a.turn(31),undefined)
  assert.equal(a.turn(1),'ok')
  assert.deepEqual(open().view(),a.view())
  const stored=raw
  assert.equal(b.turn(4),'changed')
  assert.equal(raw,stored)
  for(const t of times){
    a.choose(t)
    for(let i=0;i<7;i++)a.hint(0)
    assert.equal(a.view().loop,true)
    assert.equal(a.turn(3),undefined)
    assert.equal(open().edition,t)
    assert.equal(open().view().loop,true)
  }
  assert.deepEqual(Object.keys(JSON.parse(raw)),['edition',...times])
  assert.ok(times.every(t=>open().view(t).loop))
  const blocked=openPostcards(openSlot(postKey,()=>undefined,()=>false))
  assert.equal(blocked.turn(0),'blocked')
  for(let i=0;i<7;i++)blocked.hint(0)
  assert.ok(blocked.view().loop)
})

test('拼景转向未写入时换校前重试，空白册不写入',()=>{
  let raw:string|null=null,writable=false
  const open=()=>openPostcards(openSlot(postKey,()=>raw,(_,value)=>{
    if(writable)raw=value
    return writable
  }))
  const book=open()
  assert.equal(book.checkpoint(),'ok')
  assert.equal(raw,null)
  assert.equal(book.turn(1),'blocked')
  assert.equal(book.checkpoint(),'blocked')
  writable=true
  assert.equal(book.checkpoint(),'ok')
  assert.deepEqual(open().view(),book.view())
})
