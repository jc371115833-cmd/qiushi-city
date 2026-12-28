import test from 'node:test'
import assert from 'node:assert/strict'
import {buildings,Campus} from '../src/world/campus'
import {gateEntries,gateHalls,gateSteps,gardenRoofs,inGateCourt,side11,side12,oldFoyer as hall,courtCars,courtBikes} from '../src/world/buildings/gateHalls'
import {padY} from '../src/world/grades'
import {CanopyMask} from '../src/art/core/occlusion'
import {buildingDoor} from '../src/world/buildingEntry'
import {PLACES,placeBuildings} from '../src/world/places'
import {indoorSpace} from '../src/world/shelter'
import {interiorPlan} from '../src/ui/map/indoorMap'
import {searchPlaces} from '../src/navigation/directory'
import {Game} from '../src/game'
import {drive} from '../src/simulation/motion'
import {neutral} from '../src/state'
import {dist,heading,lerp,polygonArea,move,type V2} from '../src/math'

const w=new Campus()
test('the gate halls keep both survey outlines, level counts, ids and main doors',()=>{
  for(const [i,b] of gateHalls.entries()){
    const building=buildings.find(q=>q.id===placeBuildings[49+i])!
    assert.equal(building.id,b.id)
    assert.equal(PLACES[49+i],b.visit)
    assert.equal(b.levels,5+i)
    assert.equal(b.faces.filter(t=>t.porch).length,2)
    assert.ok(b.parts.every(t=>polygonArea(t.p)>0))
    assert.ok(Math.abs(b.parts.reduce((a,t)=>a+polygonArea(t.p),0)-polygonArea(building.p))<1e-6)
    assert.ok(dist(buildingDoor(building)!,b.main.f.spot(b.main.m,0))<.001)
    assert.equal(w.hit(b.visit.x,b.visit.z,.71),null)
    const words=i?['第十二教学大楼','教12','十二教','航空航天学院','物理学院']:['教十一','11教','老行政楼','第十一教学大楼']
    for(const term of words)assert.equal(searchPlaces(term,'全部',[],PLACES[0])[0].i,49+i)
  }
  assert.equal(searchPlaces('行政楼','全部',[],PLACES[0])[0].i,67)
})
test('the roof units support landings and the opaque wings screen distant terrain',()=>{
  const mask=new CanopyMask(w.blocks)
  for(const {side:{f},h,equipment} of gardenRoofs){
    for(const {u,d,height} of equipment){
      const [x,z]=f.pt(u,d)
      assert.ok(Math.abs(w.roof(x,z,60)-padY(x,z)-h-height)<.002)
      assert.equal(w.hit(x,z,.32,padY(x,z)+h)?.tag,'屋面风机')
    }
  }
  for(const {f,start,m} of gateEntries){
    const {x,z}=start,q=f.spot(m,-113)
    mask.reset(x,padY(x,z)+1.7,z)
    assert.equal(mask.behind(q.x-x,q.z-z,dist(q,start),2,19),true)
  }
})
test('all four paths, canopies, retaining cheeks and stair runs follow the same survey frame',()=>{
  for(const {f,m,posts,projection,approach,datum,depth,top,steps,soffit,slab,rise,tread} of gateEntries){
    for(const offset of [-1.4,0,1.4]){
      for(let d=.724;d<approach;d+=.16){
        const [x,z]=f.pt(m+offset,d)
        assert.equal(w.hit(x,z,.35),null)
        assert.ok(w.surface(x,z))
      }
      for(let j=0;j<steps;j++){
        const [x,z]=f.pt(m+offset,depth-(j+.5)*tread)
        assert.ok(Math.abs(padY(x,z)+gateSteps(x,z)-datum-top+(steps-1-j)*rise)<.002)
      }
      const [x,z]=f.pt(m+offset,projection-.4)
      assert.ok(Math.abs(w.ceiling(x,z,datum+1.97,datum+11)-datum-soffit)<.002)
      assert.ok(Math.abs(w.roof(x,z,datum+11)-datum-soffit-slab)<.002)
      assert.equal(w.hit(x,z,.386)?.tag,'教学楼台阶')
    }
    for(const u of posts){
      assert.equal(w.hit(...f.pt(u,projection-.442),.31,datum+1.16)?.tag,'门厅立柱')
      assert.equal(w.hit(...f.pt(u,depth-.16),.31)?.tag,'台阶翼墙')
    }
  }
  assert.ok(!w.trees.some(t=>inGateCourt(t.x,t.z)))
})
test('the four porticos and the teaching 11 lobby are walkable in both directions at 30 and 60 Hz',()=>{
  const g=new Game(w)
  for(const e of gateEntries)for(const dt of [1/30,1/60]){
    g.travel(e.start,heading(e.start,e.door),true)
    const p=g.p
    for(const goal of [e===side11?hall.f.spot(hall.m,hall.back+1.62):e.door,e.start]){
      const steps=new Set<number>()
      for(let i=0;i<920&&dist(p,goal)>.128;i++){
        const y=p.y
        drive(p,{...neutral(heading(p,goal)),forward:Math.min(1,dist(p,goal)*1.9),fast:dt>1/45},dt,w,()=>{},false,false)
        assert.ok(p.grounded&&Math.abs(y-p.y)<.226,JSON.stringify(e.f.toLocal(p.x,p.z)))
        if(gateSteps(p.x,p.z))steps.add(Math.round(p.y*100))
      }
      assert.ok(dist(p,goal)<.134,JSON.stringify(e.f.toLocal(p.x,p.z)))
      assert.equal(steps.size,e.steps)
      assert.equal(indoorSpace(p),goal!==e.start&&e===side11?'eleven':null)
      p.vx=p.vz=0
    }
  }
})
test('the glass centre opens for pedestrians, with a solid upper floor and no way to ride in',()=>{
  const {f,m,datum,ceiling,top,lintel,screen,piers}=hall
  assert.equal(w.hit(...f.pt(m,0),.32,datum+top),null)
  assert.equal(w.hit(...f.pt(m,0),.386,datum+top)?.tag,'教十一内请步行')
  assert.equal(w.hit(...f.pt(m,0),.386,datum+top+.91)?.tag,'门楣')
  assert.equal(w.hit(...f.pt(m+1.55,0),.32,datum+top)?.tag,'门厅玻璃')
  assert.equal(w.hit(...f.pt(screen.a+.28,screen.start-.62),.32,datum+top)?.tag,'门厅隔断')
  for(const {u,d} of piers)assert.equal(w.hit(...f.pt(u,d),.32,datum+top)?.tag,'大厅立柱')
  assert.ok(Math.abs(w.ceiling(...f.pt(m,.1),datum+2,datum+6)-datum-lintel)<.001)
  assert.ok(Math.abs(w.ceiling(...f.pt(m,-5),datum+2,datum+6)-datum-ceiling)<.001)
  assert.ok(Math.abs(w.roof(...f.pt(m,-5),datum+31)-datum-gateHalls[0].h)<.001)
  assert.equal(indoorSpace({...f.spot(m,-3.74),y:datum+gateHalls[0].h}),null)
  const g=new Game(w)
  for(const kind of ['scooter','coupe','board'] as const){
    const a=f.spot(m,24),yaw=heading(a,side11.door)
    g.travel(a,yaw,true);g.summon(kind)
    for(let i=0;i<193;i++){
      const {d}=f.toLocal(g.p.x,g.p.z)
      drive(g.p,{...neutral(yaw),forward:1,fast:true,jump:kind==='board'&&d<10},1/30,w,()=>{},false,false)
      assert.ok(f.toLocal(g.p.x,g.p.z).d>0)
    }
  }
})
test('a first-time visitor can follow the outdoor route, climb inside and read the print',()=>{
  const g=new Game(w)
  g.travel(PLACES[49],0,true)
  g.tick(1/60,neutral(0))
  assert.equal(g.action()?.kind,'printRoute')
  g.interact()
  assert.equal(g.waypoint?.label,'教十一侧门')
  assert.ok(dist(g.waypoint!,hall.exit)<.01)
  const route=[...g.route,hall.display]
  for(const q of route){
    for(let i=0;i<960&&dist(g.p,q)>.41;i++)
      g.tick(1/60,{...neutral(heading(g.p,q)),forward:Math.min(1,dist(g.p,q)*1.9)})
    assert.ok(dist(g.p,q)<.42)
  }
  assert.equal(g.waypoint,null)
  assert.equal(g.action()?.kind,'print')
  g.interact()
  assert.ok(g.events.some(e=>e.type==='print'))
  g.travel(hall.exit,0,true)
  assert.notEqual(g.action()?.kind,'print')
})
test('the waiting seats, indoor map, rescue and outdoor vehicle controls share the same exit',()=>{
  const g=new Game(w),{bench,f,datum,top}=hall
  for(let i=-1;i<=1;i++){
    const a=f.spot(bench.u+1.19,bench.d+bench.length*i/3)
    g.travel(a,0,true);g.tick(1/60,neutral(0))
    assert.equal(g.place,49)
    assert.equal(g.action()?.kind,'bench')
    g.interact()
    assert.equal(g.action()?.kind,'stand')
    assert.equal(g.p.y,datum+top)
    assert.equal(interiorPlan(g.p)?.f,f)
    if(i===0)g.emote()
    else g.interact()
    assert.ok(dist(a,g.p)<.01)
    assert.equal(w.hit(g.p.x,g.p.z,.32,g.p.y),null)
    assert.equal(g.summon('bike'),false)
    assert.equal(g.rc.available,false)
    g.toggleWings();assert.ok(!g.p.gliding&&!g.p.ride)
    g.rescue()
    assert.ok(dist(g.p,hall.exit)<.01)
    assert.equal(g.p.yaw,hall.exit.yaw)
    assert.equal(interiorPlan(g.p),undefined)
    assert.ok(g.summon('bike'))
  }
})
test('gate pedestrians can walk between the turnstiles, benches and hall entrances',()=>{
  const g=new Game(w),seen=new Set<string>()
  for(const n of g.crowd.peers){
    const pts=n.route,key=JSON.stringify(pts)
    if(!pts.length||!pts.every(v=>Math.abs(v.x)<=90&&v.z>=-124&&v.z<=23)||seen.has(key))continue
    seen.add(key)
    for(let i=0;i<pts.length;i++){
      const a=pts[i],b=pts[(i+1)%pts.length],steps=Math.ceil(dist(a,b)*5)
      for(let j=0;j<steps;j++){
        const x=lerp(a.x,b.x,j/steps),z=lerp(a.z,b.z,j/steps)
        assert.equal(w.hit(x,z,.31),null,n.name+' '+x+','+z)
      }
    }
  }
  assert.ok(seen.size>=6)
})
test('every bike and occupied car bay can be collected, driven out, left and reset',()=>{
  const g=new Game(w)
  const parked=[...courtBikes,...courtCars.filter(t=>!t.empty).map(t=>({...t.park,kind:'coupe' as const,yaw:t.yaw}))]
  for(const v of parked){
    g.returnToTitle()
    const {f}=v.x>0?side11:side12
    const p=g.p
    assert.equal(w.hit(v.x,v.z,v.kind==='coupe'?2.09:.81),null)
    g.travel(v,v.yaw,true);g.toggleRide()
    const ride=g.p.ride!
    assert.equal(ride.kind,v.kind)
    assert.ok(!ride.temporary&&dist(v,ride)<.01)
    const depth=(q:V2)=>f.toLocal(q.x,q.z).d
    const forward=Math.sign(depth(move(v,v.yaw,1))-depth(v))
    for(let i=0;i<92&&depth(p)<10.1;i++)g.tick(1/30,{...neutral(v.yaw),forward})
    assert.ok(depth(p)>=10.1)
    g.toggleRide()
    assert.ok(!g.p.ride&&w.hit(p.x,p.z,.32,p.y)===null)
  }
  g.returnToTitle()
  for(const v of parked)assert.ok(g.crowd.parked.some(q=>q.kind===v.kind&&dist(q,v)<.001))
})
