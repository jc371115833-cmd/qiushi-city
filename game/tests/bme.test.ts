import test from 'node:test'
import assert from 'node:assert/strict'
import {abovePad,padY} from '../src/world/grades'
import {bio,biocars,bioArrival,inAtrium,displayPlinth,roofLight} from '../src/world/buildings/bme'
import {PHOTOS,PLACES,shotView} from '../src/world/places'
import {searchPlaces} from '../src/navigation/directory'
import {Game} from '../src/game'
import {neutral} from '../src/state'
import {drive} from '../src/simulation/motion'
import {Campus} from '../src/world/campus'
import {dist,heading,type Point} from '../src/math'

const w=new Campus()
function walk(g:Game,to:Point,step:number){
  const goal=bio.spot(...to),p=g.p
  for(let i=0;i<922&&dist(p,goal)>.111;i++){
    drive(p,{...neutral(heading(p,goal)),forward:Math.min(1,dist(p,goal)*1.33),fast:step>1/45},step,w,()=>{},false,false)
    assert.ok(p.grounded&&Math.abs(abovePad(p))<.026)
  }
  assert.ok(dist(p,goal)<.128,'blocked near '+JSON.stringify(bio.toLocal(p.x,p.z))+' to '+to)
  p.vx=p.vz=0
}
test('the east and west doors and both side corridors cross the garden without jumping',()=>{
  const paths:Point[][]=[
    [[26.361,15.62],[26.361,-16.51],[22.01,-21.7],[21.85,-45.64],[21.85,-51.79]],
    [[-2.22,-24.97],[17.33,-24.97],[23.25,-21.54],[29.37,-21.54],[34.33,-24.93],[52.69,-24.93]]
  ]
  const g=new Game(w)
  for(const path of paths)for(const dt of [1/60,1/30]){
    const p=dt>1/45?[...path].reverse():path
    const from=bio.spot(...p[0])
    g.travel(from,0,true)
    for(const q of p.slice(1))walk(g,q,dt)
    assert.ok(!inAtrium(g.p))
  }
})
test('street entrances stop vehicles, keep pedestrians clear and support glider landings',()=>{
  const g=new Game(w)
  for(const [u,d] of [[26.36,-1.85],[21.83,-45.11],[1.19,-24.95],[49.39,-24.95]]){
    const p=bio.spot(u,d)
    assert.equal(w.hit(p.x,p.z,.32),null)
    assert.equal(w.hit(p.x,p.z,.386)?.tag,'展厅请步行')
  }
  const h=bio.spot(displayPlinth.u,displayPlinth.d)
  assert.equal(w.hit(h.x,h.z,.32)?.tag,'双螺旋展台')
  const q=bio.spot(24,-21),base=padY(q.x,q.z)
  assert.equal(w.ceiling(q.x,q.z,base+3,base+24),base+19.65)
  assert.equal(w.roof(q.x,q.z,base+25),base+roofLight)
  g.travel(q,0,true)
  assert.ok(inAtrium(g.p))
  assert.equal(g.summon('bike'),false)
  g.toggleWings()
  assert.ok(!g.p.ride&&!g.p.gliding)
  for(const [u,d] of biocars){
    const m=bio.spot(u,d)
    assert.ok(g.crowd.parked.some(t=>t.kind==='coupe'&&dist(m,t)<.2))
    assert.equal(w.hit(m.x,m.z,1.98),null)
  }
})
test('bioengineering stays an appended, searchable destination with a dedicated photo',()=>{
  assert.equal(PLACES[139],bioArrival)
  assert.equal(PHOTOS[27].name,'生仪楼 · 砖墙天窗')
  const spot=shotView(27)
  assert.equal(w.hit(spot.x,spot.z,.54),null)
  for(const query of ['生仪','周亦卿','BME','生物医学工程与仪器科学学院'])
    assert.equal(searchPlaces(query,'全部',[],spot)[0].i,139)
})
