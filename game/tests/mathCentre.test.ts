import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game'
import {Campus,buildings} from '../src/world/campus'
import {drive} from '../src/simulation/motion'
import {neutral} from '../src/state'
import {dist,heading,type Point} from '../src/math'
import {MATH_CENTRE,mathArrival,maths,mathDatum,gateAxis,foyer,porch,inMathHall,liftStops,onMathTerrace,
  mathStairs,decks,terraceLift,shade,stepRise,soffit,waveSpot,pergolaPiers} from '../src/world/buildings/mathCentre'
import {PLACES,PHOTOS,shotView} from '../src/world/places'
import {buildingDoor} from '../src/world/buildingEntry'
import {searchPlaces} from '../src/navigation/directory'
import {interiorPlan} from '../src/ui/map/indoorMap'
const w=new Campus()
const lower=mathDatum+foyer
function walk(g:Game,path:Point[],dt:number){
  const p=g.p
  for(const a of path){
    const q=maths.spot(...a)
    for(let i=0;i<1000&&dist(q,p)>.081;i++){
      const speed=Math.min(1,dist(q,p)*1.61)
      const v={...neutral(heading(p,q)),fast:dt>1/48,forward:speed}
      drive(p,v,dt,w,()=>{},false,false)
      assert.ok(p.grounded,'fell near '+JSON.stringify({...maths.toLocal(p.x,p.z),y:p.y-mathDatum,dt}))
    }
    assert.ok(dist(p,q)<.102,'blocked near '+JSON.stringify({...maths.toLocal(p.x,p.z),y:p.y-mathDatum,dt,to:a}))
    p.vx=p.vz=0
  }
}
test('Zhiquan Rd, the automatic entrance, YSX stacks and the lift are connected on foot',()=>{
  for(const dt of [1/60,1/30]){
    const g=new Game(w)
    g.travel(mathArrival,mathArrival.yaw,true)
    walk(g,[[gateAxis,8.143],[gateAxis,-7.33],[22.948,-7.33],[21.38,-8.24],[21.379,-13.736]],dt)
    assert.ok(inMathHall(g.p))
    assert.equal(interiorPlan(g.p)?.f,maths)
    assert.ok(Math.abs(g.p.y-lower)<1e-5)
    assert.equal(g.summon('bike'),false)
    g.toggleWings()
    assert.ok(!g.p.ride&&!g.p.gliding)
    walk(g,[[21.374,-7.26],[terraceLift.u,-7.33],[terraceLift.u,-15.147]],dt)
    assert.equal(g.action()?.kind,'mathLift')
    g.interact()
    assert.ok(onMathTerrace(g.p))
    assert.ok(!interiorPlan(g.p)&&!inMathHall(g.p))
    assert.ok(dist(g.p,liftStops[1])<.001)
    assert.equal(g.summon('board'),false)
    g.interact()
    assert.ok(dist(g.p,liftStops[0])<.001&&inMathHall(g.p))
    walk(g,[[gateAxis,-7.167],[gateAxis,9.854]],dt)
    assert.ok(!inMathHall(g.p))
  }
})
test('both garden flights work in both directions at desktop and touch timesteps',()=>{
  const [a,b]=mathStairs
  const path:Point[]=[[26.631,-15.862],[26.127,-7.55],[b.u,-7.47],[b.u,-16.58],[20.485,-18.16],
    [a.u,-18.179],[a.u,-1.728],[8.31,-2.108]]
  for(const dt of [1/60,1/30]){
    const g=new Game(w)
    g.travel(mathArrival,mathArrival.yaw,true)
    walk(g,[[gateAxis,7],[gateAxis,-7.6],[terraceLift.u,-12.712],[terraceLift.u,-15.15]],dt)
    g.interact()
    walk(g,path,dt)
    assert.ok(Math.abs(g.p.y-mathDatum-decks[0])<.001)
    walk(g,[...path].reverse(),dt)
    assert.ok(Math.abs(g.p.y-mathDatum-decks[2])<.001)
    walk(g,[[terraceLift.u,-17.141]],dt)
    assert.equal(g.action()?.ref,0)
    g.rescue()
    assert.ok(dist(g.p,mathArrival)<.08)
  }
})
test('the hillside does not tilt the canopy and vehicles stop before the doors',()=>{
  assert.ok(stepRise>.1&&stepRise<.195)
  for(let i=0;i<porch.n;i++){
    const y=lower-i*stepRise,d=porch.depth-(porch.n-1-i)*porch.tread-.178
    for(const u of [36.01,44.631]){
      const p=maths.pt(u,d)
      assert.ok(Math.abs(w.roof(...p,y+.1)-y)<.0001)
      assert.equal(w.hit(...p,.32,y),null)
      assert.equal(w.hit(...p,.386,y-.17)?.tag,'数学楼台阶')
    }
  }
  assert.equal(w.hit(waveSpot.x,waveSpot.z,.32,lower)?.tag,'摆波展台')
  assert.equal(w.ceiling(...maths.pt(39,-8),lower+1.9,lower+5),mathDatum+soffit)
  assert.equal(w.roof(...maths.pt(9,-3.76),mathDatum+25),mathDatum+decks[0])
  assert.equal(w.roof(...maths.pt(shade.left,-10.13),mathDatum+25),mathDatum+shade.top)
  for(const t of pergolaPiers)assert.equal(w.hit(...maths.pt(t.u,t.d),.32,mathDatum+t.low)?.tag,'格架柱')
})
test('building aliases, map entry and photo slot are stable and clear',()=>{
  assert.equal(PLACES[142],mathArrival)
  assert.equal(PHOTOS[29].name,'数学楼 · 光影格架')
  const b=buildingDoor(buildings.find(v=>v.id===MATH_CENTRE)!)!
  assert.ok(dist(b,maths.spot(gateAxis,0))<.02)
  const p=shotView(29)
  assert.equal(w.hit(p.x,p.z,.67),null)
  for(const q of ['数学楼','高等数学研究中心楼','数学中心','永谦数学','YSX','数学科学图书馆','摆波'])
    assert.equal(searchPlaces(q,'全部',[],p)[0].i,142)
})
