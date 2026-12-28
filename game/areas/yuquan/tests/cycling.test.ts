import test from 'node:test'
import assert from 'node:assert/strict'
import {Campus} from '../src/world/campus'
import {Climb,climbs,centre,validBikeBook,type ClimbId} from '../src/activities/sports/cycling'
import {Game} from '../src/game'
import {neutral,spawnPlayer,type Result} from '../src/state'
import {dist,move,inPoly,heading,clamp,wrap,abs} from '../src/math'
import {enclosure,blocksLine} from '../src/world/streets/perimeter'
import {groundY} from '../src/world/relief'
import {Driver} from './driver'
import {JOBS} from '../src/content'
import {duration} from '../src/format'
import {fresh} from '../src/save'

const w=new Campus(),dt=1/60
function ride(g:Game,id:ClimbId,style:'pedal'|'sprint'|'manual'){
  assert.ok(g.start(id))
  for(let i=0;i<5000&&g.active;i++){
    const r=g.active.climb!,p=g.p,c=neutral()
    c.forward=1;c.fast=style==='sprint'
    if(style==='manual'){
      const target=r.course.position(r.s+4.8)
      c.x=clamp(2.4*wrap(heading(p,target)-p.yaw),-1,1)
    }
    g.tick(dt,c)
  }
  const result=g.events.find(e=>e.type==='result')?.result
  g.events.length=0
  assert.ok(result?.win,id+' '+style+' failed at '+g.p.x+' / '+g.p.z)
  return result
}
for(const id of ['ascent','switchback'] as const){
  const course=climbs[id]
  test(id+' follows open road inside one side of the boundary for every gate',()=>{
    const pts=course.points.slice(0,course.length+1)
    for(const [i,p] of pts.entries()){
      assert.equal(inPoly(p.x,p.z,enclosure),id==='ascent')
      if(i)assert.equal(!!blocksLine(pts[i-1],p),false)
      assert.equal(w.hit(p.x,p.z,.47),null)
      assert.ok(abs(groundY(p.x,p.z)-p.h)<.001)
    }
    assert.ok(course.height>(id==='ascent'?14:26))
    const npc=JOBS.find(j=>j.id===id)!
    const g=new Game(w)
    g.travel(npc)
    assert.equal(g.action()?.kind,'offer')
    assert.equal(JOBS[g.action()!.ref].id,id)
  })
  test(id+' assisted, free steering and bell laps all finish using the actual tyres',()=>{
    const g=new Game(w)
    const cruise=ride(g,id,'pedal')
    assert.equal(cruise.medal,1)
    g.options.assist=false
    const manual=ride(g,id,'manual')
    assert.equal(manual.climb?.hits,0)
    g.options.assist=true
    const sprint=ride(g,id,'sprint')
    assert.equal(sprint.medal,2)
    const record=new Driver(g).run(id)!
    assert.equal(record.medal,3)
    assert.equal(record.climb?.hits,course.flags.length)
    assert.equal(record.climb?.perfects,course.flags.length)
    assert.equal(record.climb?.streak,course.flags.length)
    assert.ok(record.time<sprint.time-2&&sprint.time<cruise.time-3)
    const book=JSON.stringify(g.journal.bikeRuns)
    assert.deepEqual(validBikeBook(JSON.parse(book)),g.journal.bikeRuns)
    const another=ride(g,id,'pedal')
    assert.equal(another.best,false)
    assert.equal(another.climb?.previous,record.time)
    assert.equal(JSON.stringify(g.journal.bikeRuns),book)
    assert.equal(g.journal.jobs[id]?.best,record.time)
  })
}
test('bells require the right lane, speed, timing and a fresh flag',()=>{
  const r=new Climb('switchback'),p=spawnPlayer()
  const a=r.course.position(r.next.s-centre)
  Object.assign(p,move(a,a.yaw,0,-1),{speed:9,y:a.h,boost:2})
  r.locate(p)
  assert.equal(r.ring(p),false)
  Object.assign(p,move(a,a.yaw,0,1))
  r.locate(p)
  assert.equal(r.ring(p),false)
  r.step(p,.45,1)
  p.speed=0;assert.equal(r.ring(p),false)
  p.speed=8
  assert.equal(r.ring(p),true)
  const charge=p.boost
  assert.ok(charge>=39)
  assert.equal(r.hits,1)
  r.respawn();r.locate(p)
  assert.equal(r.ring(p),false)
  assert.equal(p.boost,charge)
  assert.equal(r.ready,false)
})
test('missed gates, rescue, timeout and abort cannot bank a finish or move to the next flag',()=>{
  const g=new Game(w)
  g.start('ascent')
  const a=g.active!,r=a.climb!
  g.horn();assert.equal(r.hits,0)
  assert.ok(g.lockedIn)
  g.toggleRide();assert.equal(g.p.ride?.kind,'bike')
  assert.equal(g.travel(climbs.switchback.flags[0]),false)
  for(let i=0;i<360;i++)g.tick(dt,{...neutral(),forward:1})
  assert.equal(a.index,1)
  const p=r.course.position(r.next.s+9)
  Object.assign(g.p,{x:p.x,z:p.z,y:p.h})
  g.tick(dt,neutral())
  assert.ok(r.missed)
  g.rescue()
  assert.ok(dist(g.p,r.last)<.05)
  assert.equal(a.index,1)
  assert.equal(r.missed,false)
  assert.equal(g.p.speed,0)
  g.abort()
  assert.ok(!g.lockedIn)
  assert.equal(g.p.boost,100)
  g.start('switchback')
  for(let i=0;i<4800&&g.active;i++)g.tick(dt,neutral())
  assert.equal(g.active,null)
  const status=g.events.find(e=>e.type==='result')?.result as Result
  assert.equal(status.win,false)
  assert.equal(status.medal,0)
  assert.deepEqual(g.journal.bikeRuns,{})
})
test('result card and medal clock round at the same hundredth including minute carry',()=>{
  assert.equal(duration(37.74999999999914,true),'00:37.75')
  assert.equal(duration(59.9999,true),'01:00.00')
  assert.equal(duration(59.9999),'00:59')
})
test('old saves and invalid split or ghost data leave no unrenderable ghosts',()=>{
  assert.deepEqual(fresh().bikeRuns,{})
  for(const value of [undefined,null,[],{ascent:{splits:'oops',trail:[3]}},{switchback:{splits:[0],trail:'?' }}])assert.deepEqual(validBikeBook(value),{})
  const g=new Game(w)
  new Driver(g).run('ascent')
  new Driver(g).run('switchback')
  const data=structuredClone(g.journal.bikeRuns)
  data.ascent!.trail[1][0]=NaN
  assert.deepEqual(validBikeBook(data),{switchback:g.journal.bikeRuns.switchback})
  data.switchback!.splits[2]=0
  assert.deepEqual(validBikeBook(data),{})
})
