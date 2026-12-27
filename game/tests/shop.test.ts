import {padY,abovePad} from '../src/world/grades'
import assert from 'node:assert/strict'
import test from 'node:test'
import {Campus} from '../src/world/campus'
import {Game} from '../src/game'
import {neutral} from '../src/state'
import {heading,dist,type V2} from '../src/math'
import {counters,post,shopVisits,store} from '../src/world/streets/service'
import {parcelRacks,ParcelRun,PARCEL_TIME,TEA_TIME} from '../src/activities/delivery/errands'
import {PLACES} from '../src/world/places'

const world=new Campus()
const walk=(g:Game,to:V2)=>{
  const p=g.p
  for(let t=0;t<520;t++){
    const d=dist(p,to)
    if(d<.093){
      for(let k=0;k<26;k++)g.tick(1/60,neutral(p.yaw))
      if(dist(p,to)<.21)return
    }
    g.tick(1/60,{...neutral(heading(p,to)),forward:Math.min(d*.96,1)})
  }
  assert.fail(JSON.stringify({pos:[p.x,p.z],local:post.toLocal(p.x,p.z),to}))
}
test('shop entry paths can be walked from the map and all landings are clear of loose obstacles',()=>{
  const g=new Game(world)
  for(const p of PLACES)assert.ok(g.park.things.every(t=>dist(t.home,p)>2.5),p.name)
  for(const [id,spot] of shopVisits.slice(0,4).entries()){
    g.travel(spot,spot.yaw)
    assert.equal(g.shop,-1)
    if(id<=2){
      const f=id===2?post:store
      const u=[9.25,.59,20.24][id]
      g.travel(f.spot(u,.53))
      assert.equal(g.shop,-1,'a player on the doorstep is not at the counter')
      assert.ok(g.travel(PLACES[69+id]))
    }
    const v=[store.spot(9.25,-1.26),store.spot(.59,-1.4),post.spot(20.24,-2.18),counters[3]][id]
    walk(g,v)
    assert.equal(g.shop,id)
    assert.equal(g.heatLevel,0)
    g.interact()
    assert.ok(g.events.some(e=>e.type==='shop'&&e.counter===id))
    assert.equal(g.shopAction((id+1)%4,0),false)
  }
})
test('three tea sleeves pay only once and effects pause when competing',()=>{
  const g=new Game(world)
  for(const [i,brew] of [1,0,2].entries()){
    assert.ok(g.travel(counters[0]))
    assert.ok(g.shopAction(0,i))
    const score=g.journal.score
    assert.ok(g.shopAction(0,i));assert.equal(g.journal.score,score)
    assert.equal(g.brew,brew);assert.equal(g.teaSeconds,TEA_TIME)
    g.travel({x:114,z:-181},Math.PI/2)
    if(brew===0){g.tick(1/60,{...neutral(g.p.yaw),jump:true});assert.ok(g.p.vy>9)}
    if(brew===1){
      for(let t=0;t<29;t++)g.tick(1/60,{...neutral(g.p.yaw),forward:1,fast:true})
      assert.ok(g.currentSpeed>10.1)
    }
    if(brew===2){g.tick(1/60,{...neutral(g.p.yaw),release:true});assert.equal(g.park.planes.length,5)}
  }
  assert.deepEqual(g.journal.teas,[0,1,2]);assert.ok(g.journal.achievements.includes('新茶研究员'))
  assert.ok(g.start('race'));assert.equal(g.brew,-1)
  const before=g.teaSeconds
  g.tick(1/60,neutral(0));assert.equal(g.teaSeconds,before)
  g.abort(false);g.teaSeconds=.01;g.tick(1/60,neutral(0));assert.equal(g.brew,-1)
})
test('both shops give directions for unfinished cats, seals and landscape shots',()=>{
  const g=new Game(world)
  for(const id of [1,3]){
    g.travel(counters[id]);assert.equal(g.shop,id)
    for(const [k,title] of ['找猫','纪念章','取景'].entries()){
      assert.ok(g.shopAction(id,k));assert.ok(g.waypoint?.label.startsWith(title))
    }
  }
})
test('parcel sorting requires three distinct counters and reports penalties, timeout and exit',()=>{
  const r=new ParcelRun(()=>.33)
  assert.equal(r.sectors.length,3);assert.equal(new Set(r.sectors).size,3)
  const wrong=post.spot(parcelRacks[(r.wanted+1)%8].u,-4.96)
  assert.equal(r.take(wrong),'wrong');assert.equal(r.remaining,PARCEL_TIME-3)
  assert.equal(r.take(r.goal),'wait');assert.equal(r.faults,1)
  assert.equal(r.step(1,post.spot(20,4)),'away')
  assert.equal(r.step(PARCEL_TIME,r.goal),'timeout')
})
test('walk into Cainiao, carry three parcels through the aisle to check out and record a time',()=>{
  const g=new Game(world)
  for(const sectors of [[1,7,0],[6,2,5],[3,4,2]]){
    g.travel(shopVisits[2],shopVisits[2].yaw)
    walk(g,post.spot(20.24,-2.36))
    assert.ok(g.shopAction(2,0))
    const r=g.parcels!
    assert.ok(g.lockedIn);assert.equal(g.travel(PLACES[0]),false)
    r.sectors=sectors
    walk(g,post.spot(20.24,-5.07))
    for(const [i,sector] of sectors.entries()){
      assert.equal(r.wanted,sector)
      walk(g,r.goal)
      assert.equal(g.action()?.ref,sector);g.interact()
      assert.equal(r.index,i+1)
    }
    walk(g,post.spot(20.24,-5.07));walk(g,post.spot(20.24,-2.37))
    assert.ok(r.returning);walk(g,r.goal)
    assert.equal(g.action()?.ref,8);g.interact()
    assert.ok(!g.parcels)
    assert.ok(g.journal.parcelBest>0&&g.journal.parcelBest<PARCEL_TIME)
    assert.ok(g.journal.achievements.includes('玉泉快递侠'))
  }
})

import {huang,aisles,cornerShops,lobby,postal} from '../src/world/streets/yuguShops'
import {inShop,shopFloor} from '../src/world/streets/service'
test('Walk through both Yugu market doors, past each aisle, without mixing up the two postal services',()=>{
  const g=new Game(world),v=cornerShops[0]
  g.travel(v,v.yaw)
  assert.equal(g.shop,-1)
  walk(g,counters[5])
  assert.equal(g.shop,5)
  assert.equal(inShop(g.p.x,g.p.z),'yugu')
  assert.equal(g.shopAction(2,0),false)
  assert.ok(g.shopAction(5,1))
  assert.ok(g.waypoint)
  walk(g,huang.spot(80.52,-2.33))
  walk(g,huang.spot(80.54,-5.735))
  for(let j=0;j<aisles.length-1;j++){
    const u=(aisles[j]+aisles[j+1])/2
    walk(g,huang.spot(u,-5.916))
    walk(g,huang.spot(u,-15.54))
    assert.ok(world.hit(huang.spot(aisles[j],-8).x,huang.spot(aisles[j],-8).z,.35))
    assert.equal(g.shop,-1)
    walk(g,huang.spot(u,-5.915))
  }
  walk(g,huang.spot(85.776,-5.915))
  walk(g,huang.spot(85.776,4.241))
  assert.equal(inShop(g.p.x,g.p.z),'')
  assert.equal(g.shop,-1)
  const p=postal.spot(6.741,1.528)
  g.travel(p,0)
  assert.equal(g.shop,-1)
  assert.equal(inShop(p.x,p.z),'')
  assert.equal(g.heatLevel,0)
})
test('Storefront destinations face their entrances, podium steps meet the hotel lobby',()=>{
  for(const p of cornerShops){
    assert.equal(world.hit(p.x,p.z,1.22),null,p.name)
    assert.ok(dist(p,p.frontage)<10.08)
  }
  assert.deepEqual([2.61,2.26,1.86,1.45,.99].map(d=>{const p=lobby.spot(8,d);return shopFloor(p.x,p.z)}),[0,.177,.329,.473,.614])
})

import {cafes,inCoffee,dividerRuns} from '../src/world/streets/highStreet'
test('two separate Luckin counters can be entered, used and exited on foot from their own map pin',()=>{
  for(const [i,id] of [62,103].entries()){
    const g=new Game(world),spot=PLACES[id],c=cafes[i]
    assert.equal(g.travel(spot,spot.yaw),true)
    assert.equal(g.shop,-1)
    const desk=counters[6+i]
    walk(g,desk)
    assert.equal(g.shop,6+i)
    assert.ok(inCoffee(g.p.x,g.p.z))
    assert.ok(abovePad(g.p)>.11)
    for(let j=0;j<3;j++){
      assert.ok(!g.shopAction(i+6,3))
      assert.ok(g.shopAction(6+i,j))
      assert.equal(g.brew,j+3)
      assert.equal(g.journal.teas.length,0)
    }
    g.toggleWings();assert.equal(g.p.gliding,false)
    assert.equal(g.summon('bike'),false)
    walk(g,c.f.spot(c.u,2.42))
    assert.ok(!inCoffee(g.p.x,g.p.z))
    assert.equal(g.unlockedFlight,false)
    assert.equal(g.canTakeOff,true)
    g.toggleWings();assert.equal(g.p.gliding,true)
    g.teaSeconds=.008
    g.tick(1/60,neutral())
    assert.equal(g.canTakeOff,false)
    assert.equal(g.brew,-1)
  }
})
test('white fencing on Shuren occupies the road median and still leaves two lanes',()=>{
  for(const [a,b] of dividerRuns)for(let t=0;t<=1;t+=.04){
    const x=a[0]+t*(b[0]-a[0]),z=a[1]+t*(b[1]-a[1])
    assert.equal(world.hit(x,z,.29)?.tag,'树人路分隔栏')
    for(const side of [-1,1])assert.equal(world.hit(x+side*2.11,z,1.18),null,[x,side,z].join(' '))
  }
})

import {market,marketRows} from '../src/world/streets/service'
test('a walk from Zhiquan through the recessed entrance to the self-service machines and sales aisles',()=>{
  const g=new Game(world)
  g.travel(PLACES[72],PLACES[72].yaw)
  const step=(u:number,d:number)=>walk(g,market.spot(u,d))
  step(26.83,-2.22)
  assert.equal(g.shop,3)
  assert.equal(inShop(g.p.x,g.p.z),'market')
  assert.ok(Math.abs(abovePad(g.p)-.384)<.02)
  step(19.23,-2.073)
  assert.equal(g.shop,3)
  assert.ok(g.shopAction(3,2))
  step(22.81,-2.139)
  step(22.81,-5.746)
  assert.equal(g.shop,-1)
  for(let i=1;i<marketRows.length;i++){
    const x=(marketRows[i-1]+marketRows[i])*.5
    step(x,-5.749);step(x,-14.665)
    assert.equal(g.summon('bike'),false)
    step(x,-5.749)
  }
  step(30.514,-5.749);step(30.49,-1.857);step(26.301,-1.857);step(26.306,10.871)
  assert.equal(inShop(g.p.x,g.p.z),'')
})

import {collegeVisit,intl,northServiceRoad,planeAvenue} from '../src/world/buildings/international'
import {vec,wrap,clamp,chain} from '../src/math'
import {spawnPlayer} from '../src/state'
import {drive,speedOf} from '../src/simulation/motion'

test('a perpendicular crossing, car-free forecourt route and a traversable opening above the lobby',()=>{
  assert.equal(PLACES[112],collegeVisit)
  for(const [x,z] of planeAvenue)assert.ok(world.trees.some(t=>t.x===x&&t.z===z),[x,z].join('/'))
  const g=new Game(world)
  g.travel({x:637.47,z:-405},Math.PI)
  walk(g,{x:637.37,z:-385.91})
  walk(g,{x:638.76,z:-380.286})
  walk(g,{x:653.68,z:-377.934})
  walk(g,{x:667.38,z:-369.024})
  walk(g,{x:680.46,z:-366.865})
  walk(g,collegeVisit)
  walk(g,intl.spot(9.183,6.46))
  walk(g,intl.spot(9.183,1.337))
  for(let d=3;d>=-14;d-=.25){
    const a=intl.pt(9.173,d)
    assert.equal(world.hit(...a,.38,12+padY(...a)),null)
  }
  const a=intl.pt(9.173,-5.672)
  assert.ok(world.hit(...a,.32,1+padY(...a)))
  assert.ok(world.hit(...a,.32,21+padY(...a)))
})
test('drive from Zhiquan through the divider opening and park in front of the international college',()=>{
  const path=northServiceRoad.map(vec)
  for(const pt of chain(northServiceRoad,.51,0))assert.equal(world.hit(pt.x,pt.z,1.84),null)
  for(const kind of ['coupe','van'] as const){
    const yaw=heading(path[0],path[1])
    const p=Object.assign(spawnPlayer(),path[0],{yaw})
    p.ride={kind,yaw,...path[0]}
    let n=1
    for(let t=0;t<1050&&n<path.length;t++){
      const v=path[n],steer=clamp(wrap(heading(p,v)-p.yaw)*2.7,-1,1)
      drive(p,{...neutral(p.yaw),forward:speedOf(p)<7?.66:0,x:steer},1/60,world,()=>{},false,false)
      if(dist(v,p)<1.74)n++
    }
    assert.equal(n,path.length,JSON.stringify({kind,n,x:p.x,z:p.z}))
  }
})
