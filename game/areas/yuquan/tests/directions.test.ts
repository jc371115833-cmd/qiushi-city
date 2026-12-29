import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {Campus} from '../src/world/campus'
import {Game} from '../src/game'
import {neutral} from '../src/state'
import {directions,manoeuvreText,remaining} from '../src/navigation/directions'
import {PLACES} from '../src/world/places'
import {dist,xy,PI} from '../src/math'
import {walkGate} from '../src/navigation/trailMap'

const w=new Campus()
function aim(g:Game,i:number){
  const q=PLACES[i]
  g.showMapTarget(q.x,q.z,q.name)
}
test('both approaches to Tiyuan Road count down to the crossing rather than the first grid corner',()=>{
  const g=new Game(w)
  for(const [x,id,side] of [[25.5,58,'right'],[-26.5,16,'left']] as const){
    let last=Infinity
    for(let z=-190;z>=-238;z-=4){
      const p=xy(x,z),route=g.nav.path(p,PLACES[id]),turn=directions(w,p,0,route)!
      const s=x+' '+z+' '+manoeuvreText(turn)
      assert.equal(turn.kind,side,s)
      assert.equal(turn.onto,'体苑路',s)
      assert.ok(turn.total>dist(p,PLACES[id]),s)
      assert.ok(turn.gap<last&&Math.abs(turn.gap-245-z)<3,s)
      last=turn.gap
    }
  }
})
test('a straight, a missed turn and a short final connector have distinct guidance',()=>{
  const p=xy(25.5,-190),q=xy(25.5,-275),r=xy(25.5,-331)
  assert.equal(directions(w,p,0,[]),null)
  assert.equal(directions(w,p,0,[p,q,r])?.kind,'straight')
  assert.equal(directions(w,p,PI,[p,q,r])?.kind,'uturn')
  const near=xy(25.5,-316),goal=xy(25.8,-331)
  const path=[q,r,r,goal]
  assert.equal(directions(w,near,0,path)?.kind,'arrive')
  assert.equal(directions(w,near,0,path,true)?.kind,'walk')
  assert.ok(Math.abs(remaining(near,path)-15.3)<1e-5)
})
test('cycling to the hospital keeps the same turn while advancing frame by frame',()=>{
  const g=new Game(w)
  g.travel(xy(25.5,-191),0,true)
  g.summon('bike',true);aim(g,58)
  let last=Infinity,count=0
  for(let n=0;n<600&&g.p.z>-239;n++){
    g.tick(1/60,{...neutral(0),forward:1})
    if(n%9)continue
    const t=directions(w,g.p,0,g.route)!
    assert.equal(t.kind,'right',g.p.z+' '+manoeuvreText(t))
    assert.ok(t.gap<=last+1,g.p.z+' '+t.gap+' > '+last)
    last=t.gap;count++
  }
  assert.ok(g.p.z<=-239&&count>12)
})
test('changing rides at the mountain gate keeps the trail destination and rejoins the footpath',()=>{
  const g=new Game(w)
  for(const kind of ['bike','scooter','board','van'] as const){
    g.travel(xy(92,-712),.2,true);g.summon(kind,true)
    aim(g,97)
    const goal=g.waypoint!
    assert.equal(g.target,walkGate)
    assert.equal(g.changeAtGate,true)
    assert.ok(dist(g.route.at(-1)!,walkGate)<.05)
    assert.ok(dist(g.walkAfterGate[0],walkGate)<.05)
    assert.ok(dist(g.walkAfterGate.at(-1)!,goal)<.05)
    assert.equal(directions(w,g.p,.2,g.route,true)?.kind,'walk')
    g.toggleRide();g.tick(1/60,neutral(.2))
    assert.equal(g.p.ride,null)
    assert.equal(g.target,goal)
    assert.equal(g.changeAtGate,false)
    assert.ok(dist(g.route.at(-1)!,goal)<.05)
    assert.equal(g.walkAfterGate.length,0)
    assert.ok(g.route.some(v=>dist(v,walkGate)<.05))
  }
})
test('approaching above a destination does not end guidance until landing',()=>{
  const g=new Game(w)
  g.travel(xy(25.5,-190),0,true)
  g.showMapTarget(25.5,-191,'测试点')
  g.p.y+=8;g.p.grounded=false
  for(let i=0;i<15;i++)g.tick(1/60,neutral(0))
  assert.ok(g.waypoint)
  for(let i=0;i<180;i++)g.tick(1/60,neutral(0))
  assert.equal(g.waypoint,null)
})

test('the lawn routes avoid the parked cars and follow a vehicle when returned elsewhere',()=>{
  const g=new Game(w),a=xy(25.5,-190),b=xy(25.5,-238)
  const bay=g.crowd.parked.find(v=>v.kind==='coupe'&&v.z<-198&&v.z>-201&&v.x>28&&v.x<31)!
  assert.ok(bay)
  const near=xy(bay.x,bay.z+3),far=xy(bay.x,bay.z-3)
  assert.equal(g.nav.clear(near,far,.38,true),false)
  for(const compact of [true,false]){
    const route=g.nav.path(a,b,compact)
    assert.ok(dist(route.at(-1)!,b)<.1)
    for(let i=1;i<route.length;i++)assert.ok(g.nav.clear(route[i-1],route[i],compact?.39:.94,true))
  }
  g.travel(near,0,true);g.toggleRide()
  assert.equal(g.p.ride,bay)
  assert.ok(g.nav.clear(near,far,.38,true))
  Object.assign(g.p,{x:25.5,z:-192})
  g.tick(1/60,neutral(0));g.toggleRide()
  assert.equal(g.p.ride,null)
  assert.ok(g.nav.clear(near,far,.38,true))
  assert.equal(g.nav.clear(xy(25.5,-195),xy(25.5,-189),.38,true),false)
})
test('a pin across the north fence requires a detour even within the 4.8 m arrival circle',()=>{
  const g=new Game(w),outside=xy(825.86,-375.21)
  g.travel(xy(822.1,-376),0,true)
  g.showMapTarget(outside.x,outside.z,'墙外')
  assert.ok(dist(g.p,g.waypoint!)<4.8)
  g.tick(1/60,neutral(0))
  assert.ok(g.waypoint)
  assert.ok(remaining(g.p,g.route)>30)
})
test('a partial personal route falls back to a bearing and retries when travel becomes possible',()=>{
  const g=new Game(w)
  g.travel(xy(25.5,-190),0,true)
  const search=g.nav.path.bind(g.nav)
  let tries=0,blocked=true
  g.nav.path=(a,b,compact)=>{
    tries++
    return blocked?[a,xy(25.5,-204)]:search(a,b,compact)
  }
  g.showMapTarget(25.5,-270,'路口')
  assert.equal(g.route.length,0)
  assert.ok(g.waypoint)
  for(let i=0;i<150;i++)g.tick(1/60,neutral(0))
  assert.equal(tries,1)
  g.p.z-=7
  for(let i=0;i<40;i++)g.tick(1/60,neutral(0))
  assert.equal(tries,2)
  blocked=false
  for(let i=0;i<435;i++)g.tick(1/60,neutral(0))
  assert.equal(tries,3)
  assert.ok(dist(g.route.at(-1)!,g.waypoint)<.1)
})
