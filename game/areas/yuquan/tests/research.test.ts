import test from 'node:test'
import assert from 'node:assert/strict'
import {buildings,Campus} from '../src/world/campus'
import {labs,labSteps,tenth,eighteenth,cornerMaples,cornerLamp,labCars,labBikes,labRoofs} from '../src/world/buildings/researchCourt'
import {buildingDoor} from '../src/world/buildingEntry'
import {dist,heading} from '../src/math'
import {Game} from '../src/game'
import {drive} from '../src/simulation/motion'
import {neutral} from '../src/state'
import {padY} from '../src/world/grades'
import {PLACES,PHOTOS,shotView,placeBuildings} from '../src/world/places'
import {dialAngles} from '../src/art/landscape/campusClock'
import {shopFrame} from '../src/world/shopFrame'
import {searchPlaces} from '../src/navigation/directory'

const world=new Campus()
test('the south research district has five aligned entrances and stable search ids',()=>{
  for(const [j,b] of labs.entries()){
    const i=[23,64,65,140,141][j],query=['教九','教10','十八教','工控老楼','工控新楼'][j]
    const building=buildings.find(q=>q.id===placeBuildings[i])!
    assert.equal(building.id,b.id)
    const door=buildingDoor(building)!
    assert.ok(dist(door,b.f.spot(b.m,0))<.005)
    assert.equal([6,6,3,4,5][j],b.floors)
    assert.equal(PLACES[i],b.visit)
    assert.equal(searchPlaces(query,'全部',[],PLACES[0])[0].i,i)
    assert.equal(world.hit(b.door.x,b.door.z,.33),null)
    assert.ok(world.hit(b.door.x,b.door.z,.386)?.tag.endsWith('台阶'))
  }
  assert.ok(buildingDoor(buildings.find(q=>q.id===tenth.id)!)!.nz>.999)
})
test('a level canopy and threshold stay horizontal as the ground crosses each entrance',()=>{
  for(const b of labs){
    const {f,m,steps,depth,soffit,slab,top,tread,datum,rise}=b
    for(const dx of [-2,0,2])for(let i=0;i<steps;i++){
      const [x,z]=f.pt(m+dx,depth-(i+.5)*tread)
      const step=padY(x,z)+labSteps(x,z)
      assert.ok(Math.abs(step-(datum+top-(steps-i-1)*rise))<.002)
    }
    for(const dx of [-1.1,1.1])for(const d of [1.18,b.projection-.189]){
      const [x,z]=f.pt(m+dx,d)
      assert.ok(Math.abs(world.roof(x,z,datum+8)-(datum+soffit+slab))<.002)
      assert.ok(Math.abs(world.ceiling(x,z,datum+2,datum+8)-(datum+soffit))<.002)
    }
  }
  assert.ok(padY(tenth.visit.x,tenth.visit.z)<tenth.datum-.84)
  assert.ok(padY(eighteenth.visit.x,eighteenth.visit.z)>eighteenth.datum+1.06)
})
test('walking straight in and back through each stepped portico needs no jumps at 30 and 60 Hz',()=>{
  const g=new Game(world)
  for(const b of labs)for(const dt of [1/30,1/60]){
    g.travel(b.visit,b.visit.yaw,true)
    const p=g.p
    for(const dest of [b.door,b.visit]){
      const steps=new Set<number>()
      let h=p.y
      for(let i=0;i<720&&dist(p,dest)>.123;i++){
        drive(p,{...neutral(heading(p,dest)),forward:1,fast:dt===1/30},dt,world,()=>{},false,false)
        assert.ok(p.grounded&&Math.abs(p.y-h)<.208,b.visit.name+' at '+JSON.stringify(b.f.toLocal(p.x,p.z)))
        if(labSteps(p.x,p.z)>0)steps.add(Math.round(p.y*100))
        h=p.y
      }
      assert.ok(dist(p,dest)<.125,b.visit.name+' blocked at '+JSON.stringify(b.f.toLocal(p.x,p.z)))
      assert.equal(steps.size,b.steps,b.visit.name)
      p.vx=p.vz=0
    }
  }
})

test('clock, parked vehicles and service roofs agree with the geometry',()=>{
  const g=new Game(world)
  assert.equal(PHOTOS[28].name,'教十 · 届友纪念钟')
  const p=shotView(28)
  assert.equal(world.hit(p.x,p.z,.52),null)
  assert.equal(dialAngles(11.5).long,-Math.PI)
  assert.ok(Math.abs(dialAngles(3).short+Math.PI/2)<1e-7)
  for(const c of [...labBikes,...labCars]){
    assert.equal(world.hit(c.x,c.z,c.kind==='coupe'?2.09:.809),null)
    assert.ok(g.crowd.parked.some(r=>dist(c,r)<.008&&r.kind===c.kind&&r!==c))
  }
  for(const [b,edge,u,,depth,rise] of labRoofs){
    const [x,z]=shopFrame(b.id,edge+1,edge).pt(u,-depth/2-1.114)
    assert.ok(Math.abs(world.roof(x,z,60)-padY(x,z)-(b.h+rise+.117))<.002)
  }
})

test('the service plinth and maples protect the return wall while leaving an open path around 18',()=>{
  const {f}=eighteenth
  assert.equal(world.hit(...f.pt(f.w+.59,-1.53),.12)?.tag,'教十八机座')
  assert.equal(world.hit(...f.pt(f.w+1.6,-1.53),.24),null)
  assert.equal(world.hit(cornerLamp.x,cornerLamp.z,.3)?.tag,'庭灯')
  for(const p of cornerMaples){
    assert.equal(world.hit(p.x,p.z,.3)?.tag,'教十八红枫')
    assert.equal(world.hit(...f.pt(p.u+1.15,p.d),.36),null)
  }
})
