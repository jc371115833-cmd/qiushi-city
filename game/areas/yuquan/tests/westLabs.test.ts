import test from 'node:test'
import assert from 'node:assert/strict'
import {Campus,buildings} from '../src/world/campus'
import {westLabs,flow,works,foundry,wingPolys,wings,hydride,hydrideWings,labRides,supports} from '../src/world/buildings/westLabs'
import {PLACES,PINS,PHOTOS,shotView} from '../src/world/places'
import {Game} from '../src/game'
import {drive} from '../src/simulation/motion'
import {neutral} from '../src/state'
import {dist,move,heading,inPoly} from '../src/math'
import {enclosure} from '../src/world/streets/perimeter'
import {searchPlaces} from '../src/navigation/directory'
import {buildingDoor} from '../src/world/buildingEntry'
import {gearAngles,pistonMotion,cylinder} from '../src/art/teaching/hydraulics'
import {vehicleSpecs} from '../src/simulation/vehicleSpecs'
import {padY} from '../src/world/grades'

const w=new Campus()
test('western entrances agree with pins, steps, floors and ground search results',()=>{
  const g=new Game(w)
  for(const [i,b] of westLabs.entries()){
    const j=143+i,v=PLACES[j],p=PINS[j]
    const row=buildings.find(r=>r.id===b.id)!
    assert.equal(row.levels,[4,3,3,2,6][i])
    assert.equal(row.name,v.name)
    assert.equal(w.hit(p.x,p.z,.15)?.tag,v.name)
    assert.equal(inPoly(v.x,v.z,enclosure),true)
    assert.equal(w.hit(v.x,v.z,1.35),null)
    g.travel(v,v.yaw,true)
    g.tick(1/60,neutral(v.yaw))
    assert.ok(dist(g.p,v)<.005)
    assert.equal(g.place,j)
    assert.ok(dist(buildingDoor(row)!,b.axis)<.015)
    for(const term of [v.name,['液压老楼','建筑物理实验楼','储氢楼','铸工楼','新高分子楼'][i]])
      assert.equal(searchPlaces(term,'教学',[],p)[0]?.i,j,term)
    for(let k=0;k<b.steps;k++){
      const q=b.pt(0,b.depth-(k+.5)*.351)
      assert.ok(Math.abs(w.roof(...q,b.datum+1.43)-(b.datum+b.top-(b.steps-1-k)*b.rise))<.0001,b.name)
    }
    assert.ok(w.ceiling(...b.pt(0,.691),b.datum+2.26,b.datum+6)<b.datum+5)
    assert.ok(w.hit(...b.pt(0,.261),.82),v.name)
  }
  for(const i of [30,31]){
    const v=shotView(i),q=PHOTOS[i]
    assert.equal(w.hit(v.x,v.z,1.28),null)
    assert.ok(dist(v,q)>q.near&&dist(v,q)<q.far)
  }
})
test('through the hydraulic labs and out under the west wing, in both directions',()=>{
  const path=[flow.pos(0,8.4),flow.pos(0,.65),flow.pos(0,-5.2),flow.pos(0,-12.16),
    works.spot(19.02,24.476),works.spot(8.616,24.476),works.spot(1.024,24.476)]
  for(const dt of [1/60,1/30]){
    const g=new Game(w),p=g.p
    g.travel(flow.visit,flow.visit.yaw,true)
    for(const q of [...path,...path.slice(0,-1).reverse(),flow.visit]){
      for(let step=0;step<800&&dist(p,q)>.08;step++){
        drive(p,{...neutral(heading(p,q)),fast:dt>1/48,forward:Math.min(1,dist(q,p)*1.7)},dt,w,()=>{},false,false)
        assert.ok(p.grounded,'ungrounded '+JSON.stringify(works.local(p)))
      }
      assert.ok(dist(p,q)<.09,'blocked '+JSON.stringify({target:q,at:works.local(p)}))
      p.vx=p.vz=0
    }
  }
  assert.equal(w.hit(...flow.pt(0,0),.32),null)
  for(const u of [-2.52,2.52])assert.equal(w.hit(...flow.pt(u,0),.32)?.tag,'液压楼侧窗')
  assert.equal(w.roof(...works.point(19,26),71),0)
  for(const [i,[l,r,a,b,h,base]] of wings.entries()){
    const p=works.point((l+r)*.5,(a+b)*.5)
    assert.ok(inPoly(...p,wingPolys[i]))
    assert.equal(w.roof(...p,71),flow.datum+h)
    if(base>0)assert.equal(w.ceiling(...p,flow.datum+1.66,flow.datum+6),flow.datum+base)
  }
  for(const [l,r,a,b,h] of hydrideWings){
    const p=hydride.frame.point((l+r)*.5,(a+b)*.5)
    assert.equal(w.roof(...p,71),hydride.datum+h)
  }
})
test('charging canopy clears vehicles, its supports and sockets remain solid',()=>{
  assert.equal(labRides.length,13)
  for(const v of labRides){
    const {length,width}=vehicleSpecs[v.kind]
    for(const t of [-.5,0,.5]){
      const q=move(v,v.yaw,(length-width)*t)
      assert.equal(w.hit(q.x,q.z,width*.5),null,v.kind+' '+q.x+' / '+q.z)
    }
  }
  const f=foundry.frame
  for(const u of supports)assert.equal(w.hit(...f.point(13.081+u,21.452),.09,foundry.datum+2.32)?.tag,'车棚立柱')
  assert.equal(w.hit(...f.point(18,21.452),.2)?.tag,'车棚充电架')
  const p=f.point(16.6,24.415),y=padY(...p)
  assert.equal(w.hit(...p,.54),null)
  assert.equal(w.ceiling(...p,y+2,y+6),y+4.247)
  assert.equal(w.roof(...p,71),y+4.678)
})
test('the foundry approach follows the bend inside the yard wall, even when driving',()=>{
  const nav=new Game(w).nav
  for(const walk of [true,false])for(const [a,b] of [[142,146],[146,142],[36,146]]){
    const route=nav.path(PLACES[a],PLACES[b],walk)
    assert.ok(dist(route.at(-1)!,PLACES[b])<.01)
    route.forEach((p,i)=>{
      if(i)assert.ok(nav.clear(route[i-1],p,walk?.32:.928))
      if(a!==36)assert.equal(inPoly(p.x,p.z,enclosure),true)
    })
  }
})

test('pump rotors stay in phase and the rod eye stays clear of the end cap',()=>{
  for(let k=0;k<=720;k++){
    const t=k/60,[a,b]=gearAngles(t),m=pistonMotion(t)
    assert.ok(Math.abs((a+b)-Math.PI*17/16)<1e-9)
    assert.ok(m.x+cylinder.rod-.142>cylinder.right+.3)
    assert.ok(m.x+cylinder.rod+.142<2.19)
    assert.ok(m.x-.085>cylinder.left+.186&&m.x+.085<cylinder.right-.186)
    assert.ok(Math.abs(pistonMotion(t+5.8).stroke-m.stroke)<1e-12)
  }
  assert.equal(pistonMotion(1).extending,true)
  assert.equal(pistonMotion(4).extending,false)
})
