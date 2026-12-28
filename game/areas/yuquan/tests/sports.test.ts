import test from 'node:test'
import assert from 'node:assert/strict'
import {Campus,boundary,buildings,buildingParts} from '../src/world/campus'
import {Navigator} from '../src/navigation/navigation'
import {PLACES} from '../src/world/places'
import {dist,boxOf,inPoly,vec} from '../src/math'
import {sites} from '../src/world/survey'
import {trainingPool} from '../src/world/sports/swimming'
import {tennis,gameLights} from '../src/world/sports/sportSites'

const w=new Campus(),nav=new Navigator(w)
test('the six point-surveyed tennis nets are at the newer marks and each playing half is accessible',()=>{
  for(const s of [sites.tenA,sites.tenB,sites.tenC,sites.tenD,sites.tenE,sites.tenF]){
    const court=tennis.find(p=>dist(s,p)<.01)!
    assert.ok(court)
    assert.equal(w.hit(s.x,s.z,.16)?.tag,'网球网')
    for(const d of [-7,7]){
      const p=vec(court.at(0,d))
      assert.equal(w.hit(p.x,p.z,.55),null)
      assert.ok(dist(nav.path(PLACES[0],p).at(-1)!,p)<.02,s.source)
    }
  }
  assert.ok(Math.abs(Math.sin(tennis[0].angle-tennis[2].angle))>.999)
  for(const [x,z] of gameLights)assert.ok(!w.nearRoad(x,z,.06))
})
test('the outdoor basins are distinct, with a clear entry and a walkway between them',()=>{
  assert.equal(w.hit(sites.swim.x,sites.swim.z,.4)?.tag,'水池')
  const small=boxOf(trainingPool.outline)
  assert.equal(w.hit(small.x,small.z,.4)?.tag,'水池')
  for(const [x,z] of [[220,-28.35],[248.3,-22],[248.3,-15],[248.3,-5]]){
    assert.equal(w.hit(x,z,.7),null)
    assert.ok(dist(nav.path(PLACES[37],{x,z}).at(-1)!,{x,z})<.01)
  }
})
test('the adjacent track stays outside campus and the quadrangle has a real courtyard',()=>{
  const {x,z}=sites.adjacentTrack
  assert.ok(!inPoly(x,z,boundary))
  assert.ok(inPoly(x,z,sites.adjacentSchool.p))
  assert.ok(inPoly(x,z,sites.adjacentField.p))
  assert.equal(w.hit(x,z,.52),null)
  const b=buildings.find(b=>b.id===28907122)!
  assert.ok(inPoly(628,-180,b.p))
  assert.equal(w.hit(628,-180,.52),null)
  const parts=buildingParts(b)
  assert.equal(parts.length,4)
  for(const p of parts){
    assert.ok(!inPoly(628,-180,p))
    const u=p.reduce((s,k)=>s+k[0]*.25,0),v=p.reduce((s,k)=>s+k[1]*.25,0)
    assert.equal(w.hit(u,v,.2)?.tag,'楼宇')
  }
})
