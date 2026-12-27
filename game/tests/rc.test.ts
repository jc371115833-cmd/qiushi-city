import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game'
import {Campus} from '../src/world/campus'
import {abs,clamp,dist,heading,wrap,move} from '../src/math'
import {tenth,control} from '../src/world/buildings/researchCourt'
import {neutral} from '../src/state'
import {SAVE,fresh,restore} from '../src/save'
import {courses,type Circuit,validRC} from '../src/activities/remote/rcCourse'
import {RCRun,ghostAt} from '../src/activities/remote/rcRun'
import {carContact,rcVehicleHit} from '../src/activities/remote/rcPhysics'
import {groundY} from '../src/world/relief'
import {PLACES} from '../src/world/places'

const world=new Campus()
const prepare=()=>{
  const g=new Game(world)
  g.travel(tenth.visit,tenth.visit.yaw,true)
  assert.equal(g.action()?.kind,'rc')
  g.interact()
  assert.ok(g.rc.open)
  return g
}
const env=(g:Game,wet=false)=>({world,wet,parked:g.crowd.parked,traffic:g.crowd.traffic})
const forward={...neutral(),forward:1}
function fullLap(g:Game,id:Circuit,dt:number,wet:boolean){
  const t=courses[id]
  const r=new RCRun(id,env(g,wet),g.send,{...t.start,yaw:t.yaw})
  while(!r.end&&r.elapsed<35)r.step(dt,forward,true)
  assert.equal(r.index,t.gates.length,id)
  assert.equal(r.rank,2)
  assert.equal(r.car.crashes,0)
  assert.ok(r.car.jumps===(id==='island'?2:1)&&r.car.hang>.473)
  assert.ok(r.car.distance>t.length*.96)
  return r
}
test('both assisted layouts work in dry and wet conditions and across frame rates',()=>{
  const g=prepare()
  for(const id of ['island','garage'] as const){
    const a=fullLap(g,id,1/30,false)
    const b=fullLap(g,id,1/60,true)
    assert.ok(Math.abs(a.time-b.time)<.43)
  }
})
test('gold times are reachable with manual steering, limited power and real moving traffic',()=>{
  for(const id of ['island','garage'] as const){
    const g=prepare()
    g.rc.assist=false;g.rc.start(id)
    const r=g.rc.run!,c=r.car
    // Analogue controls only. No pose writes, warp, automatic turning,
    // running the clock backwards or overriding a gate.
    for(let i=0;i<32*60&&!r.end;i++){
      const gate=r.gate!,next=courses[id].gates[r.index+1]
      const d=dist(c,gate),theta=wrap(heading(c,gate)-c.yaw)
      const tight=gate.r<1.66||next?.r<1.66
      const bend=next?abs(wrap(next.yaw-gate.yaw)):0
      const risk=Math.max(abs(theta),bend*clamp((c.speed*.74-d+1.9)*.211))
      const limit=clamp((tight?8.04:16.3)-(id==='island'?8.761:3.08)*risk,2.7,15.17)
      const x=clamp(theta*2.47-c.turn*.115,-1,1),forward=c.speed<limit?1:0
      g.tick(1/60,{...neutral(),x,forward,fast:limit>8.85&&forward===1,aim:c.speed>limit+3.32&&abs(theta)>.338})
    }
    assert.ok(r.end&&r.rank===3,id+' '+r.time)
    assert.equal(r.assisted,0);assert.equal(r.car.crashes,0)
  }
})
test('driver stays put, pause freezes the clock, reset adds one penalty, closing returns control',()=>{
  const g=prepare(),p={...g.p}
  assert.ok(g.rc.start('garage'))
  const r=g.rc.run!
  for(let i=0;i<222;i++)g.tick(1/60,forward)
  assert.equal(r.index,1)
  const t=r.time
  g.rc.pause(true)
  for(let i=0;i<65;i++)g.tick(1/60,forward)
  assert.equal(t,r.time)
  assert.equal(r.recall(),false)
  g.rc.pause(false);g.rescue()
  assert.ok(Math.abs(t+1.5-r.time)<.001)
  assert.ok(dist(r.car,r.gate!.prev)<.003)
  assert.equal(g.travel(PLACES[0],0),false)
  while(!r.end&&r.elapsed<31)g.tick(1/60,forward)
  assert.ok(r.end)
  assert.equal(r.resets,1)
  assert.equal(r.time,Math.round((r.elapsed+1.5)*1000)/1000)
  assert.equal(r.trace.length,1+Math.floor((r.elapsed+1.5)/.1))
  assert.equal(g.journal.rc.garage?.time,r.time)
  const result=g.journal.score
  for(let i=0;i<50;i++)g.tick(1/60,forward)
  assert.equal(g.journal.score,result)
  assert.equal(g.journal.rc.garage?.runs,1)
  g.rc.leave()
  assert.ok(!g.rc.open&&!g.rc.run&&!g.lockedIn)
  assert.deepEqual([g.p.x,g.p.y,g.p.z,g.p.yaw],[p.x,p.y,p.z,p.yaw])
  assert.ok(g.travel(PLACES[0],0))
  assert.ok(g.rc.enter(true)&&g.rc.start('free'))
  g.travel(PLACES[1],0,true)
  assert.ok(!g.rc.open&&!g.rc.run)
})
test('completion unlocks field driving, preserves both ghosts, rewards once and validates older saves',()=>{
  const g=prepare()
  for(const id of ['island','garage','island'] as const){
    assert.ok(g.rc.start(id))
    const r=g.rc.run!
    const prev=g.journal.rc[id]
    for(let j=0;!r.end&&j<2220;j++)g.tick(1/60,{...forward,fast:!prev})
    assert.ok(r.end)
    if(prev){
      assert.equal(r.record,false)
      assert.equal(g.journal.rc[id]?.time,prev.time)
      assert.deepEqual(g.journal.rc[id]?.trace,prev.trace)
    }
  }
  const restored=validRC(JSON.parse(JSON.stringify(g.journal.rc)))
  assert.ok(restored.island?.trace.length!>110)
  const frame=ghostAt(restored.island!.trace,3.165)!
  assert.ok(Number.isFinite(frame.yaw))
  assert.ok(g.journal.achievements.includes('小车大作业'))
  assert.deepEqual(validRC({garage:{runs:-1,time:11,trace:[[0,1,NaN,3,4]]},island:{time:-3}}),{garage:{time:11,runs:1,trace:[]}})
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  try{
    Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>JSON.stringify({score:930})}})
    const old=restore(SAVE,fresh())
    assert.deepEqual(old.rc,{});assert.equal(old.score,930)
  }finally{
    if(previous)Object.defineProperty(globalThis,'localStorage',previous)
    else Reflect.deleteProperty(globalThis,'localStorage')
  }
})
test('standalone RC respects cars, missions and recovery without leaving a proxy ride',()=>{
  const g=new Game(world)
  assert.ok(!g.rc.enter(true))
  g.travel(control.visit,control.visit.yaw,true)
  assert.ok(g.rc.enter()&&g.rc.start('free'))
  const r=g.rc.run!,n=g.crowd.parked.length
  const car=g.crowd.parked.find(t=>t.kind==='coupe')!,y=groundY(car.x,car.z)
  const side=move(car,car.yaw,0,1.01)
  assert.ok(rcVehicleHit(side.x,y,side.z,.21,car))
  assert.equal(carContact(env(g),{...side,y:y+3},.21),null)
  for(let i=0;i<55;i++)g.tick(1/60,{...forward,jump:i===5})
  assert.equal(r.car.jumps,1)
  assert.ok(r.car.grounded)
  assert.ok(r.recall()&&dist(r.car,r.origin)<.002)
  assert.equal(r.resets,0)
  g.start('race')
  assert.ok(!g.rc.open&&!g.rc.enter(true))
  assert.ok(g.crowd.parked.length<=n+1)
})
