import {padY} from '../src/world/grades'
import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {hillSeats} from '../src/world/scenery/ridge'
import {Campus,buildings} from '../src/world/campus'
import {Game} from '../src/game'
import {onWalk,alongWalk,trailLength,treadCount,walk,drape,groundY,riserHeight} from '../src/world/relief'
import {dist,vec,heading} from '../src/math'
import {neutral} from '../src/state'
import {PLACES} from '../src/world/places'
import {sites} from '../src/world/survey'

const world=new Campus()
test('each campus building has a level pad or a level footing set into a slope',()=>{
  for(const b of buildings){
    if(b.datum!==undefined){
      const slab=world.blocks.find(s=>s.p===b.p)
      assert.ok(slab,'missing supporting wall '+b.id)
      assert.equal(slab.datum,b.datum)
      assert.equal(slab.h,b.h)
      for(const pt of b.p){
        const grade=drape(...pt)-b.datum
        assert.ok(grade>=slab.bottom&&grade<slab.h-2,b.id+' '+pt)
      }
      continue
    }
    const level=padY(...b.p[0])
    for(const pt of b.p)assert.ok(Math.abs(drape(...pt)-level)<.002,b.id+' '+b.name+' '+pt)
  }
})
test('stair rises are positive and head out towards the ridge',()=>{
  assert.equal(treadCount,719)
  assert.equal(dist(vec(walk[0]),sites.trailHead),0)
  assert.equal(dist(vec(walk[walk.length-1]),sites.ridge),0)
  assert.ok(trailLength>331&&trailLength<332)
  assert.ok(riserHeight(treadCount)>100)
  for(let i=1;i<=treadCount;i++){
    const rise=riserHeight(i)-riserHeight(i-1)
    assert.ok(rise>.072&&rise<.22)
  }
})
test('navigation through the forest follows the mapped junctions in both directions',()=>{
  const g=new Game(world)
  for(const i of [44,45,46,96,97])for(const reverse of [false,true]){
    const target=PLACES[i],start=PLACES[17]
    const path=reverse?g.nav.path(target,start).reverse():g.nav.path(start,target)
    let k=-1
    assert.ok(dist(path[0],start)<.01&&dist(path[path.length-1],target)<.01)
    for(const point of walk){
      k=path.findIndex((p,j)=>j>k&&dist(p,vec(point))<.01)
      assert.ok(k>=0,i+' / '+point)
    }
    for(let j=1;j<path.length;j++)assert.ok(g.nav.clear(path[j-1],path[j],.5))
  }
  const near=g.nav.path(vec(alongWalk(111)),PLACES[44])
  assert.ok(near.every(p=>onWalk(p.x,p.z)!.s>110))
  assert.ok(g.nav.path(PLACES[45],PLACES[46]).every(p=>p.x>220))
})
test('the character can run up and down without ground loss',()=>{
  const g=new Game(world)
  for(const sign of [1,-1]){
    const end=sign===1?trailLength:0
    g.travel(vec(alongWalk(trailLength-end)),0)
    const seen=new Set<number>()
    for(let i=0;i<3400;i++){
      const p=g.p,t=onWalk(p.x,p.z)!
      assert.ok(t&&t.d<.52)
      assert.ok(p.grounded)
      assert.ok(Math.abs(p.y-groundY(p.x,p.z))<.001)
      seen.add(t.i)
      if(Math.abs(t.s-end)<.09)break
      const goal=vec(alongWalk(t.s+sign*1.3))
      g.tick(1/60,{...neutral(heading(p,goal)),forward:1,fast:true})
    }
    assert.ok(seen.size>=719)
    assert.ok(dist(g.p,vec(alongWalk(end)))<.1)
    assert.ok(g.journal.hikeBest>39&&g.journal.hikeBest<42)
  }
})
test('guided ascent, all seven boosts and a downhill launch work without mission unlocks',()=>{
  const g=new Game(world)
  g.travel(PLACES[43],PLACES[43].yaw)
  assert.equal(g.action()?.kind,'hike');g.interact()
  let n=0
  for(let i=0;i<2800&&!g.journal.hikeBest;i++){
    if(g.hike.window)n++
    g.tick(1/60,{...neutral(),forward:1,fast:true,jump:g.hike.window})
  }
  assert.equal(n,7)
  assert.ok(g.journal.hikeBest>31&&g.journal.hikeBest<35)
  assert.equal(g.action()?.kind,'soar')
  g.interact()
  for(let i=0;i<1200;i++)g.tick(1/60,neutral())
  assert.ok(g.p.gliding&&g.p.z>-680)
  assert.ok(g.p.y>60&&!g.unlockedFlight)
})
test('teleport, leaving the stairs, and changing to a vehicle invalidate a run',()=>{
  for(const mode of ['teleport','cut','vehicle']){
    const g=new Game(world)
    g.travel(PLACES[43])
    g.interact()
    for(let i=0;i<360;i++)g.tick(1/60,{...neutral(),forward:1})
    assert.ok(g.hike.running)
    if(mode==='teleport')g.travel(PLACES[44])
    if(mode==='cut')Object.assign(g.p,vec(alongWalk(208)))
    if(mode==='vehicle')g.summon('board')
    g.tick(1/60,neutral())
    assert.equal(g.journal.hikeBest,0)
    assert.equal(g.hike.running,false)
    assert.equal(g.hike.guide,false)
  }
})

test('ridge seats keep the player on the mountain while sitting and standing',()=>{
  const g=new Game(world)
  for(const b of hillSeats){
    const q={x:b.x+.97*Math.sin(b.yaw),z:b.z-.97*Math.cos(b.yaw)}
    g.travel(q,b.yaw)
    assert.equal(g.action()?.kind,'bench',JSON.stringify(b))
    g.interact()
    assert.ok(g.p.y>120)
    assert.equal(g.action()?.kind,'stand')
    g.interact()
    assert.ok(g.p.y>120)
    assert.equal(world.hit(g.p.x,g.p.z,.32,g.p.y),null)
  }
})
