import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game'
import {clamp,dist,heading,inPoly,wrap,type Point} from '../src/math'
import {neutral} from '../src/state'
import {startGlide} from '../src/simulation/motion'
import {Campus,buildings} from '../src/world/campus'
import {buildingDoor} from '../src/world/buildingEntry'
import {PINS,PLACES} from '../src/world/places'
import {padY} from '../src/world/grades'
import {
  civilTech as f,civilDoor,civilBase,civilRoof,port as t,flatEdge,drum,civilRides,porchPiers,plantHeight,penthouses
} from '../src/world/buildings/civilTech'

const w=new Campus()
test('The civil engineering building faces Zhiquan Road, with a clear arrival and a recessed bike court',()=>{
  const b=buildings.find(b=>b.id===f.id)!,arrival=PLACES[52],pin=PINS[52]
  assert.equal(b.levels,7)
  assert.equal(b.name,'土木科技楼')
  assert.equal(arrival.name,b.name)
  assert.equal(b.h,civilRoof)
  for(const corner of b.p)assert.ok(Math.abs(padY(...corner)-civilBase)<.001)
  assert.ok(inPoly(pin.x,pin.z,b.p)&&!inPoly(...f.pt(t.mid,-22),b.p))
  assert.ok(dist(buildingDoor(b)!,civilDoor)<.02)
  assert.ok(w.surface(arrival.x,arrival.z)&&!w.hit(arrival.x,arrival.z,1.85))
  assert.ok(Math.abs(w.ceiling(...f.pt(t.mid,2),civilBase+2,civilBase+6)-civilBase-t.soffit)<.001)
  for(const {u,d} of porchPiers)assert.equal(w.hit(...f.pt(u,d),.21)?.tag,'土木科技楼门柱')
  for(const y of [t.rampIn,flatEdge])assert.equal(w.hit(...f.pt(22,y),.17)?.tag,'缓坡扶手')
  assert.equal(w.hit(...f.pt(drum.u,drum.d+drum.r),.08)?.tag,'土木科技楼圆厅')
  assert.ok(!w.hit(...f.pt(drum.u,drum.d+drum.span-.27),.33))
})

test('the front stair and both directions of the side ramp stay grounded at 30 and 60 Hz',()=>{
  for(const hz of [30,60]){
    const g=new Game(w),{yaw}=PLACES[52],levels=new Set<number>()
    g.travel(PLACES[52],yaw,true)
    for(let j=0;j<3*hz;j++){
      g.tick(1/hz,{...neutral(yaw),forward:1})
      const {d}=f.toLocal(g.p.x,g.p.z)
      if(d<t.depth)levels.add(+(g.p.y-civilBase).toFixed(3))
      assert.ok(g.p.grounded)
    }
    assert.ok(dist(g.p,civilDoor)<.86&&dist(g.p,civilDoor)>.7)
    assert.deepEqual([...levels],[-.017,.146,.309])
    for(const dir of [-1,1]){
      const start=f.spot(dir===1?t.mid:27.42,1.245),goal=f.spot(dir===1?27.42:t.mid,1.245)
      const angle=heading(start,goal)
      g.travel(start,angle,true)
      let last:number|undefined
      for(let j=0;j<hz*3.5&&dist(goal,g.p)>.164;j++){
        g.tick(1/hz,{...neutral(angle),forward:1})
        if(last!==undefined)assert.ok(Math.abs(g.p.y-last)<.041)
        assert.ok(g.p.grounded)
        last=g.p.y
      }
      assert.ok(dist(g.p,goal)<.18)
    }
  }
})

test('ride every parked two-wheeler through the rear gap and down either side to the road',()=>{
  for(const ride of civilRides){
    const g=new Game(w),p=g.p,{u,d}=f.toLocal(ride.x,ride.z)
    const side=u<t.mid?-2.252:32.743
    g.travel(f.spot(u,d-1.428),Math.PI,true)
    g.toggleRide()
    assert.equal(p.ride?.paint,ride.paint)
    const route:Point[]=[[u,-23],[u,-28.972],[side,-28.872],[side,-23.6],[side,-4],[side,13]]
    let j=0
    for(let i=0;i<1450&&j<route.length;i++){
      const aim=f.spot(...route[j]),turn=wrap(heading(p,aim)-p.yaw)
      g.tick(1/60,{...neutral(p.yaw),forward:p.speed>3.2?0:.589,x:clamp(turn*2.975,-1,1)})
      assert.ok(p.grounded)
      if(dist(p,aim)<(j===route.length-1?.729:1.433))j++
    }
    assert.equal(j,route.length)
    assert.equal(p.ride.kind,ride.kind)
    assert.ok(civilBase-p.y>.45)
  }
})

test('glider landings follow the rooftop structures and the curve above the bay',()=>{
  for(let j=0;j<12;j++){
    const r=j*drum.span/12
    const h=w.roof(...f.pt(drum.u,drum.d+r),100)-civilBase
    assert.ok(Math.abs(h-drum.cap+(drum.cap-drum.eave)*(r/drum.span)**2)<.194)
  }
  for(const [a,b,c,d] of penthouses){
    const g=new Game(w),p=g.p,u=(a+b)/2,v=(c+d)/2
    const target=f.spot(u,v),from=f.spot(u-18,v),y=civilBase+civilRoof+plantHeight
    Object.assign(p,from,{yaw:heading(from,target),y:y+1.81})
    startGlide(p,p.y)
    for(let i=0;i<125&&!p.grounded;i++)g.tick(1/60,neutral(p.yaw))
    assert.ok(p.grounded&&!p.gliding&&dist(p,target)<.78)
    assert.ok(Math.abs(p.y-y)<.015)
  }
})
