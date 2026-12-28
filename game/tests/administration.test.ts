import test from 'node:test'
import assert from 'node:assert/strict'
import {Campus,buildings} from '../src/world/campus'
import {buildingDoor} from '../src/world/buildingEntry'
import {ANNEX,OFFICE,officeEntry,officeEntries,officeWing,officeAnnex,officeBikes,officeBays,blade,roofRoom,dormEntry} from '../src/world/buildings/administration'
import {Game} from '../src/game'
import {neutral} from '../src/state'
import {PLACES,placeBuildings,PINS} from '../src/world/places'
import {searchPlaces} from '../src/navigation/directory'
import {dist,heading,move,inPoly,type V2} from '../src/math'
import {padY} from '../src/world/grades'

const world=new Campus()
test('teaching 13 keeps both surveyed footprints, a six-storey profile and distinct historic names',()=>{
  assert.equal(officeWing.levels,6)
  for(const [id,wing] of [[OFFICE,officeWing],[ANNEX,officeAnnex]] as const){
    const b=buildings.find(b=>b.id===id)!
    assert.deepEqual(b.p,wing.p)
    assert.equal(b.h,wing.h)
    assert.equal(b.levels,wing.levels)
    if(id===OFFICE)assert.ok(dist(buildingDoor(b)!,officeEntry.f.spot(officeEntry.m,0))<.001)
  }
  assert.equal(placeBuildings[67],OFFICE)
  assert.ok(inPoly(PINS[67].x,PINS[67].z,officeWing.p))
  for(const q of ['教十三','第十三教学大楼','行政楼','原行政楼','教13','信电学院'])
    assert.equal(searchPlaces(q,'全部',[],PLACES[0])[0].i,67,q)
  assert.equal(searchPlaces('老行政楼','全部',[],PLACES[0])[0].i,49)
})
test('both doors can be reached and left, on foot, at 30 and 60 Hz',()=>{
  const g=new Game(world)
  for(const e of officeEntries)for(const dt of [1/30,1/60]){
    const {start,door,steps,datum,top}=e
    assert.equal(world.hit(start.x,start.z,1.36),null)
    g.travel(start,heading(start,door),true)
    for(const goal of [door,start]){
      const levels=new Set<number>()
      for(let i=0;i<640&&dist(g.p,goal)>.14;i++){
        const y=g.p.y
        g.tick(dt,{...neutral(heading(g.p,goal)),forward:Math.min(1,dist(g.p,goal)*1.92)})
        assert.ok(Math.abs(g.p.y-y)<.228)
        if(g.p.y>datum+.08)levels.add(Math.round(g.p.y*100))
      }
      assert.ok(dist(g.p,goal)<.146)
      assert.equal(g.place,67)
      assert.equal(levels.size,steps)
      if(goal===door)assert.ok(Math.abs(g.p.y-datum-top)<.004)
    }
  }
})
test('the shade fins block lateral movement and leave a clear centre below the first slab',()=>{
  const {f,datum,m,soffit,top}=officeEntry
  const {edge,depth}=blade
  assert.equal(world.hit(...f.pt(edge,depth-.15),.32,datum)?.tag,'遮阳隔板')
  assert.equal(world.hit(...f.pt(m,depth-.15),.32,datum+top),null)
  assert.ok(Math.abs(world.ceiling(...f.pt(m,1.6),datum+2,datum+6)-datum-soffit)<.002)
  const {u,d,h}=roofRoom
  const [x,z]=f.pt(u,d),deck=padY(x,z)+officeWing.h
  assert.ok(Math.abs(world.roof(x,z,52)-deck-h)<.001)
  assert.equal(world.hit(x,z,.32,deck)?.tag,'屋顶机房')
})
test('all parking spaces face an exit lane and riders can dismount clear of trees',()=>{
  const g=new Game(world)
  const parked=[...officeBikes,...officeBays.filter(b=>!b.empty).map(t=>({...t.pt,kind:'coupe',yaw:t.yaw}))]
  for(const v of parked){
    const car=v.kind==='coupe'
    const depth=({x,z}:V2)=>car?officeEntry.f.toLocal(x,z).u:dormEntry.f.toLocal(x,z).d
    const d=depth(v)
    const forward=Math.sign(depth(move(v,v.yaw,1))-d)
    g.returnToTitle()
    g.travel(v,v.yaw,true)
    assert.equal(world.hit(v.x,v.z,car?2.1:.81),null)
    g.toggleRide()
    assert.equal(g.p.ride?.kind,v.kind)
    assert.ok(g.p.ride&&!g.p.ride.temporary)
    for(let i=0;i<96&&depth(g.p)-d<6.36;i++)g.tick(1/30,{...neutral(v.yaw),forward})
    assert.ok(depth(g.p)-d>6.35)
    g.toggleRide()
    assert.ok(!g.p.ride)
    assert.equal(world.hit(g.p.x,g.p.z,.32,g.p.y),null)
  }
})
