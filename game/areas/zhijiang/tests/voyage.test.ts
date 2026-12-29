import test from 'node:test'
import assert from 'node:assert/strict'
import {byId,consoleDesk,dist,gallery,galleryRails,ground,nearConsole,obstructsCamera,passable} from '../src/campus'
import {Game} from '../src/game'
import {restore} from '../src/journal'
import {along,bankRunner,bridgeCoordinates,crossing,piers,promenade,spanLength} from '../src/river-route'
import {approach,basin,berth,covered,gauge,obstruction,passage,pickSpan,trialRoute,readVoyage,recordVoyage,slip,Voyage,wharves} from '../src/voyage'

const power={throttle:1,turn:0,brake:false}
const brake={throttle:0,turn:0,brake:true}
const idle={forward:0,right:0,run:false}

test('桥廊步道与钢架有独立碰撞，能从钟楼侧进入、穿廊和靠近望江台操控桌',()=>{
  assert.equal(byId('gallery').name,'月轮桥廊')
  for(let x=116;x<=159;x+=.25){
    assert.ok(passable(x,gallery.z,.57,true))
    assert.equal(ground(x,gallery.z),16)
    if(x>=125&&x<=149)for(const side of galleryRails){
      assert.ok(!passable(x,side.z))
      assert.ok(obstructsCamera(x,side.z))
    }
  }
  assert.ok(!passable(consoleDesk.x,consoleDesk.z))
  assert.ok(nearConsole(byId('river')))
  assert.ok(!nearConsole(byId('gallery')))
  const game=new Game(restore(null))
  game.travel('gallery')
  for(let i=0;i<10*60&&game.x<154;i++)game.step(1/60,{...idle,forward:1,run:true})
  assert.ok(game.x>=154&&Math.abs(game.z-gallery.z)<.1)
})

test('旧存点落在新增操控桌或桥廊栏杆时，保留镜头并移到旁边可步行的位置',()=>{
  const camera={yaw:1.2,pitch:-.21,view:2}
  const read=(x:number,z:number)=>restore(JSON.stringify({anchor:'green',bookmark:{x,z,...camera}}))
  for(const point of [consoleDesk,...galleryRails]){
    const journal=read(point.x,point.z)
    const saved=journal.bookmark
    assert.ok(saved&&passable(saved.x,saved.z))
    assert.ok(dist(saved,point)<5)
    assert.equal(journal.anchor,'green')
    assert.deepEqual(saved,{x:saved.x,z:saved.z,...camera})
    assert.deepEqual(read(saved.x,saved.z).bookmark,saved)
    assert.ok(new Game(journal).recall())
  }
  assert.equal(read(1e6,1e6).bookmark,undefined)
})

test('桥面下的 16 条净空分别可穿越，触碰桥墩、码头、航船和江岸时阻挡',()=>{
  for(let i=0;i<crossing.spans;i++){
    const v=new Voyage()
    v.stage=1
    // Travel parallel to the banks so the outer two approaches also
    // start and finish on water, exactly like the ferries.
    const mid=along((i+.5)*spanLength)
    const local=bridgeCoordinates(mid.x,mid.z)
    assert.ok(Math.abs(local.v)<1e-8)
    v.x=mid.x-20;v.z=mid.z;v.yaw=Math.PI/2
    assert.equal(obstruction(v.x,v.z,v.traffic),undefined)
    for(let f=0;f<240&&v.stage===1;f++)v.step(1/60,power)
    assert.equal(v.span,i+1)
    assert.equal(v.stage,2)
  }
  for(const p of [...piers,...wharves])assert.ok(obstruction(p.x,p.z,[]))
  assert.match(obstruction(berth.x,berth.z,[berth])!,/船只/)
  assert.match(obstruction(basin.left-1,berth.z,[])!,/边缘/)
  const v=new Voyage()
  const p=along(spanLength*7,10)
  v.x=p.x;v.z=p.z;v.stage=1;v.yaw=Math.atan2(piers[6].x-v.x,v.z-piers[6].z)
  for(let i=0;i<180;i++)v.step(.1,power)
  assert.ok(bridgeCoordinates(v.x,v.z).v>5)
  assert.equal(v.span,0)
  assert.equal(v.stage,1)
  assert.equal(v.speed,0)
  for(let i=0;i<10;i++)v.step(.1,{...power,throttle:-1})
  assert.ok(bridgeCoordinates(v.x,v.z).v>7)
})

test('稳定停靠才记录，桥下回头不会提前计入穿桥，手动转向接管辅助',()=>{
  const v=new Voyage()
  v.assisted=true
  v.step(.1,{...power,turn:1})
  assert.equal(v.assisted,false)
  v.x=gauge.x;v.z=gauge.z
  for(let i=0;i<8;i++)v.step(.1,brake)
  assert.ok(v.steady>0&&v.stage===0)
  v.step(.1,power);v.step(.1,power)
  assert.equal(v.steady,0)
  for(let i=0;i<20;i++)v.step(.1,brake)
  assert.equal(v.stage,1)
  const p=along(spanLength*6.5,.1)
  v.x=p.x;v.z=p.z;v.yaw=Math.atan2(.684,-.73)
  for(let i=0;i<5;i++)v.step(.1,power)
  assert.equal(v.span,7)
  for(let i=0;i<16;i++)v.step(.1,{...power,throttle:-1})
  assert.equal(v.span,0)
  assert.equal(v.stage,1)
  v.paused=true
  const frozen=JSON.stringify(v)
  v.step(2,power)
  assert.equal(JSON.stringify(v),frozen)
  assert.equal(v.result(),undefined)
})

function sail(hz:number,span=0,wait=0){
  const v=new Voyage(span)
  v.assisted=true
  for(let i=0;i<(80+wait)*hz&&!v.complete;i++){
    const hold=v.stage===1&&wait>0
    if(hold)wait-=1/hz
    const stop=v.stage===0?dist(v,gauge)<7:hold||v.stage===2&&dist(v,berth)<5
    v.step(1/hz,stop?brake:power)
    assert.ok(v.assisted,span+' '+v.instruction)
    assert.equal(obstruction(v.x,v.z,v.traffic),undefined)
  }
  assert.ok(v.complete,hz+' Hz '+v.instruction)
  const log=v.result()!
  const route=[slip,gauge,...passage(span),approach,berth]
  const estimate=route.slice(1).reduce((total,p,i)=>total+dist(route[i],p),0)
  assert.ok(Math.abs(log.metres-estimate)<25,'第 '+span+' 孔航程 '+log.metres+' 米')
  if(span)assert.equal(log.span,span)
  assert.deepEqual(log.track[0],[slip.x,slip.z])
  assert.ok(dist(v,berth)<6)
  v.step(.1,power)
  assert.deepEqual(v.result(),log)
  return log
}
test('15、30、60 与 120 Hz 完成抄表、过桥、停泊，航迹可存取且不改变旧手记',()=>{
  const logs=[15,30,60,120].map(hz=>sail(hz))
  const best=logs[2]
  for(const log of logs){
    assert.equal(log.span,best.span)
    assert.ok(Math.abs(log.seconds-best.seconds)<.5)
    assert.ok(log.track.length<=180)
  }
  const original={next:2,sketches:['white'],loan:'main',visited:['clock','gallery']}
  const plain=restore(JSON.stringify(original))
  assert.equal(plain.voyage,undefined)
  const restored=restore(JSON.stringify({...original,voyage:best}))
  assert.deepEqual(restored,{...plain,voyage:best})
  const game=new Game(restored)
  game.voyage=new Voyage()
  game.travel('main')
  assert.equal(game.voyage,undefined)
  assert.deepEqual(game.journal.voyage,best)
  for(const data of [{span:0},{span:17},{seconds:NaN},{metres:-1},{track:null},{track:[[0,0],[1,2]]},
    {track:[]},{track:Array(181).fill([220,260])},{track:[['240',260],[300,290]]}]){
    assert.equal(readVoyage({...best,...data}),undefined)
    assert.deepEqual(restore(JSON.stringify({...original,voyage:{...best,...data}})),plain)
  }
})

test('绕行过程中航迹自动抽稀，保留起点，所有模拟位置都在可航行区域',()=>{
  const v=new Voyage()
  v.z=278
  for(let i=0;i<4500;i++){
    v.step(1/30,{...power,turn:1})
    assert.ok(v.track.length<=180)
    assert.equal(obstruction(v.x,v.z,v.traffic),undefined)
  }
  assert.ok(v.metres>1200)
  assert.deepEqual(v.track[0],[slip.x,slip.z])
})

test('从北埠任选十六孔均能靠泊，遇渡船让行后继续，只留最快轨迹和实际穿越的桥孔',()=>{
  const first=sail(60)
  let best=recordVoyage(undefined,first)
  assert.equal(recordVoyage(best,first),best)
  for(let i=1;i<=crossing.spans;i++){
    const attempt=sail(30,i,i>=11?13:0)
    const previous=best
    best=recordVoyage(best,attempt)
    assert.equal(best.seconds,Math.min(previous.seconds,attempt.seconds))
    if(attempt.seconds>previous.seconds)assert.deepEqual(previous.track,best.track)
    assert.ok(covered(best).includes(i))
  }
  assert.equal(covered(best).length,crossing.spans)
  assert.deepEqual(readVoyage(JSON.parse(JSON.stringify(best))),best)
  const clean=readVoyage({...first,surveyed:[null,'7',0,19,1.1,4,4]})
  assert.deepEqual(covered(clean),[4,first.span])
  assert.deepEqual(covered(readVoyage({...first,surveyed:Array(100).fill(2)})),[first.span])
})

test('点图按真实桥轴选择 16 孔，航线预览连接两埠和抄表点，标记不写入手记',()=>{
  const g=new Game(restore(null))
  const draft=JSON.stringify(g.journal)
  for(let i=1;i<=crossing.spans;i++){
    const u=(i-.5)*spanLength
    for(const k of [.42,.75,1.5,6]){
      assert.equal(pickSpan(along(u,2),k),i)
      assert.equal(pickSpan(along(u,45),k),0)
    }
    assert.deepEqual(trialRoute(i),[slip,gauge,...passage(i),approach,berth])
    g.plannedSpan=i;g.travel('river')
    assert.equal(g.plannedSpan,i)
  }
  assert.equal(JSON.stringify(g.journal),draft)
  assert.equal(pickSpan(along(-3),1),0)
  assert.equal(pickSpan(along(spanLength*16+1),1),0)
  assert.ok(trialRoute().length>4)
})

test('南岸跑者在两条跑道间连续折返，步速与朝向跟随转弯切线',()=>{
  const {start,end,z,offset,y}=promenade
  for(let i=0;i<8;i++)for(let n=0;n<3400;n++){
    const t=n/10,p=bankRunner(i,t),q=bankRunner(i,t+.002)
    assert.ok(p.x>=start-offset&&p.x<=end+offset&&Math.abs(p.z-z)<=offset+1e-6)
    assert.equal(p.y,y)
    const speed=dist(p,q)/.002
    assert.ok(Math.abs(speed-(3.15+.13*i))<.001)
    const dot=(q.x-p.x)*Math.sin(p.yaw)+(q.z-p.z)*Math.cos(p.yaw)
    assert.ok(dot>dist(p,q)*.999)
  }
})
