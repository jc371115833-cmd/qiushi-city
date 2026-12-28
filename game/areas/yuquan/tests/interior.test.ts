import {padY,abovePad} from '../src/world/grades'
import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {Campus} from '../src/world/campus'
import {Game} from '../src/game'
import {neutral} from '../src/state'
import {dxy,dineYaw,interior,LEVEL,stairsY,inDiner,serving,coffee} from '../src/world/dining/dining'
import {PI,dist} from '../src/math'

import {menuPoints} from '../src/world/dining/refectory'
import {indoors} from '../src/world/shelter'
import {PLACES} from '../src/world/places'
const campus=new Campus()
function run(g:Game,yaw:number,n:number,hop=false){
  for(let i=0;i<n;i++)g.tick(1/60,{...neutral(yaw),forward:1,jump:i===0&&hop})
}
test('main dining entrance is walkable, solid windows and ceiling keep the player inside',()=>{
  const g=new Game(campus)
  g.travel(dxy(25,-4),dineYaw)
  run(g,dineYaw,169)
  const pos=interior(g.p.x,g.p.z)
  assert.ok(inDiner(g.p.x,g.p.z)&&pos.d>7&&pos.d<11.6,JSON.stringify(pos))
  for(let i=0;i<45;i++)g.tick(1/60,neutral(0))
  const start={x:g.p.x,z:g.p.z}
  assert.ok(dist(start,dxy(25,pos.d))<.47)
  g.moon=true
  for(let i=0;i<195;i++){
    g.tick(1/60,{...neutral(0),jump:i===1})
    assert.ok(abovePad(g.p)<=LEVEL-2.06&&abovePad(g.p)>=0,JSON.stringify(g.p))
    assert.ok(dist(g.p,start)<.01)
  }
  g.travel(dxy(16,-4),dineYaw)
  run(g,dineYaw,115)
  assert.ok(interior(g.p.x,g.p.z).d<0)
})
test('food counters keep their action and position when calling, borrowing or launching indoors',()=>{
  for(const [point,kind,door] of [[menuPoints[0],'season',19],[serving,'lunch',12],[coffee,'shop',12]] as const){
    const g=new Game(campus)
    g.journal.jobs.flight={time:42,best:42,count:1,medal:2}
    assert.ok(g.travel(point))
    assert.ok(indoors(g.p))
    const start={...g.p}
    assert.equal(g.action()?.kind,kind)
    assert.equal(g.summon('shuttle'),false)
    g.toggleRide()
    assert.equal(g.p.ride,null)
    // A nearby parked bike must not let F bypass the indoor rule.
    g.crowd.parked.push({kind:'bike',x:g.p.x,z:g.p.z,yaw:0})
    assert.ok(g.nearestRide()>=0)
    g.toggleRide()
    g.toggleWings()
    assert.equal(g.p.ride,null)
    assert.equal(g.p.gliding,false)
    assert.equal(dist(g.p,start),0)
    assert.equal(g.action()?.kind,kind)
    g.rescue()
    assert.ok(dist(g.p,PLACES[door])<.5&&!indoors(g.p))
    assert.ok(g.summon('scooter'))
  }
})
test('the broad gym staircase supports feet and tyres in both directions',()=>{
  for(const ride of [false,true]){
    const g=new Game(campus),pt=PLACES[7]
    g.travel(pt,pt.yaw)
    if(ride)g.summon('scooter')
    let high=0
    for(let i=0;i<343;i++){
      g.tick(1/60,{...neutral(pt.yaw),forward:1})
      high=Math.max(high,abovePad(g.p))
    }
    assert.ok(high>3.69&&high<4.1)
    for(let i=0;i<318;i++)g.tick(1/60,{...neutral(pt.yaw),forward:-1})
    assert.ok(abovePad(g.p)<.01&&g.p.grounded)
  }
})
test('the canteen stairs work in both directions without teleporting or tunnelling',()=>{
  const g=new Game(campus)
  const o=dxy(31.57,15.54),a=dineYaw+PI/2
  g.travel(o,a)
  for(let i=0;i<167;i++){
    g.tick(1/60,{...neutral(a),forward:1})
    if(i%6===0)assert.ok(Math.abs(abovePad(g.p)-(stairsY(g.p.x,g.p.z)??(i>82?LEVEL:0)))<.032)
  }
  assert.equal(g.p.y,padY(g.p.x,g.p.z)+LEVEL,JSON.stringify(interior(g.p.x,g.p.z)))
  run(g,a+PI,180)
  assert.equal(abovePad(g.p),0)
  assert.ok(dist(g.p,o)<1)
})
