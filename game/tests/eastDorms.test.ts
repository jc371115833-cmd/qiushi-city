import test from 'node:test'
import assert from 'node:assert/strict'
import {Campus,buildings} from '../src/world/campus'
import {Game} from '../src/game'
import {padY} from '../src/world/grades'
import {PLACES,PINS,placeBuildings} from '../src/world/places'
import {clamp,dist,heading,inPoly,move,vec,wrap} from '../src/math'
import {neutral} from '../src/state'
import {dorms} from '../src/world/buildings/dormRoutes'
import {bikeApron,dormBays,eastBikes,lotDrive,suites} from '../src/world/buildings/eastDorms'
import {coordinateFrame} from '../src/world/shopFrame'
import {Geo} from '../src/art/core/mesh'
import {Front} from '../src/art/core/front'
import {aircon} from '../src/art/core/aircon'

const w=new Campus(),row=dorms.filter(d=>[9,10,11].includes(d.no))

test('each dorm arrival remains on its own side of the lane and faces a walkable entrance',()=>{
  const g=new Game(w)
  assert.deepEqual(row.map(d=>[d.no,d.index,d.floors]),[[9,116,6],[10,117,6],[11,118,5]])
  for(const d of row){
    const pin=PINS[d.index],target=PLACES[d.index],door=vec(d.p)
    const b=buildings.find(q=>q.id===placeBuildings[d.index])!
    assert.equal(b.id,d.id)
    assert.ok(inPoly(pin.x,pin.z,b.p))
    assert.ok(g.travel(target,target.yaw))
    assert.equal(g.place,d.index)
    assert.ok(g.nav.clear(target,vec(d.point(0,1.48)),.63,true))
    for(let i=0;i<370&&dist(g.p,door)>1.51;i++)g.tick(1/60,{...neutral(target.yaw),forward:1})
    assert.ok(dist(g.p,door)<1.56)
    assert.equal(g.place,d.index)
  }
})

test('only the two suite buildings have projecting galleries, with clear doors below them',()=>{
  for(const d of row){
    let count=0
    for(let i=0;i<d.poly.length;i++){
      const f=coordinateFrame(d.poly,i,(i+1)%d.poly.length)
      for(const {a,b,depth,first} of suites(d,i,f.w)){
        assert.ok(f.b[1]>f.a[1]&&a>=0&&b<=f.w)
        const p=f.spot((a+b)*.5,depth)
        assert.equal(w.hit(p.x,p.z,.069,padY(p.x,p.z)+5.21,.16)?.tag,'宿舍阳台')
        if(first)assert.equal(w.hit(p.x,p.z,.177),null)
        count++
      }
    }
    assert.equal(count>0,d.no!==11)
  }
  assert.ok(w.trees.filter(t=>t.kind===6&&t.x>385&&t.x<403&&t.z> -135&&t.z< -43).length>=14)
})

test('the dorm lot has a continuous circulating lane and every car and bicycle can be borrowed',()=>{
  const g=new Game(w)
  g.nav.setParking(g.crowd.parked)
  for(let i=1;i<lotDrive.length;i++)assert.ok(g.nav.clear(vec(lotDrive[i-1]),vec(lotDrive[i]),1.316,true))
  for(const {pt,yaw,paint} of dormBays){
    for(const step of [-1.36,0,1.36]){
      const {x,z}=move(pt,yaw,step)
      assert.equal(w.hit(x,z,1.18),null)
    }
    assert.equal(g.crowd.parked.some(v=>dist(v,pt)<.075),!!paint)
    if(!paint)continue
    g.travel(move(pt,yaw,0,1.377),yaw)
    g.toggleRide()
    assert.ok(g.p.ride&&g.p.ride.kind==='coupe'&&dist(g.p.ride,pt)<.12)
  }
  for(const b of eastBikes){
    assert.ok(inPoly(b.x,b.z,bikeApron))
    g.travel(move(b,b.yaw,-1.188),b.yaw)
    g.toggleRide()
    assert.ok(g.p.ride&&dist(g.p.ride,b)<.12)
  }
})

test('a coupe drives out of its bay into the lane between 10 and 11 using regular controls',()=>{
  const g=new Game(w),car=dormBays[3],p=g.p
  g.travel(move(car.pt,car.yaw,0,1.377),car.yaw)
  g.toggleRide()
  assert.equal(p.ride?.kind,'coupe')
  const milestones=[
    {x:404.419,z:-20.241},{x:405.355,z:-23.63},{x:405.351,z:-31.64},
    vec(lotDrive[2]),{x:402.421,z:-39.131},{x:396.102,z:-42.329},
    {x:393.37,z:-45.18},{x:393.57,z:-55.49},{x:393.969,z:-68.262}
  ]
  for(const t of milestones){
    for(let i=0;i<276&&dist(p,t)>=2.656;i++){
      const angle=wrap(heading(p,t)-p.yaw)
      g.tick(1/60,{...neutral(p.yaw),x:clamp(angle*2.85,-1,1),forward:p.speed>4.71?0:.39})
    }
    assert.ok(dist(p,t)<2.656)
    assert.equal(g.heat,0)
  }
})

test('a cooling unit has one printed face and an outward-facing shell with brackets',()=>{
  const k={finish:new Geo(),units:new Geo()},f=new Front([5,0],[8,4])
  aircon(f,k,2.1,1.77,.17,.84)
  assert.equal(k.units.idx.length,6)
  assert.ok((k.units.idx.length+k.finish.idx.length)/3<=30)
  assert.ok(Math.abs(f.nx-k.units.norm[0])<1e-6&&Math.abs(f.nz-k.units.norm[2])<1e-6)
  const p=k.units.pos
  for(let i=0;i<p.length;i+=3){
    const j=k.finish.pos.findIndex((v,j)=>j%3===0&&v===p[i]&&k.finish.pos[j+1]===p[i+1]&&k.finish.pos[j+2]===p[i+2])
    assert.notEqual(j,-1)
  }
})
