import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game'
import {Campus} from '../src/world/campus'
import {neutral} from '../src/state'
import {groundY} from '../src/world/relief'
import {move,dist} from '../src/math'
import {createVehicle} from '../src/art/vehicles/vehicles'
import {bay,foreman,pickup,shelf,feet,yardStart,yardProps} from '../src/activities/delivery/freight'
import {JOBS,portraitOrder} from '../src/content'
import {Driver} from './driver'

const w=new Campus()
test('every repeat assignment references a portrait slot in the equipment sheet',()=>{
  for(const job of JOBS)assert.ok(portraitOrder.includes(job.face),job.title)
})
test('a straight approach to a real loose carton by the shutter accepts a lift or a deliberate ram',()=>{
  for(const mode of ['assist','manual','boost']){
    const g=new Game(w),q=yardProps[0]
    g.options.assist=mode!=='manual'
    for(const t of yardProps)assert.ok(!w.hit(t.x,t.z,.52),t.kind)
    const b=g.park.things.find(t=>dist(t,q)<.01)!
    const place=move(q,yardStart.yaw,-4.04)
    assert.ok(g.summon('fork',true,place,yardStart.yaw))
    for(let i=0;i<144;i++)g.tick(1/60,{...neutral(),forward:1,fast:mode==='boost'})
    if(mode==='assist'){
      assert.ok(g.fork.near===b&&!b.knocked)
      assert.ok(Math.abs(g.p.speed)<.25)
      for(let i=0;i<78;i++)g.tick(1/60,{...neutral(),jump:!i})
      assert.ok(b.lifted&&b.y>1.5)
    }else assert.ok(b.knocked,mode)
  }
})
test('forklift has rear knuckles and the telescoping mast follows a two-to-one chain',()=>{
  const v=createVehicle('fork')
  v.update(1,2,1,false,false,false,1.68)
  const axles=v.root.getObjectsByProperty('name','steer')
  assert.equal(axles.length,2)
  for(const k of axles)assert.ok(k.position.z<0&&k.rotation.y>.59)
  assert.equal(v.root.getObjectByName('rails')!.position.y,.84)
  assert.equal(v.root.getObjectByName('carriage')!.position.y,1.68)
  v.update(2,-1,-1,false,true)
  assert.equal(v.root.getObjectByName('carriage')!.position.y,0)
  for(const k of axles)assert.ok(k.rotation.y<-.5)
})
test('a loaner cannot leave an aborted or failed job, and the operator is reachable from fast travel',()=>{
  const g=new Game(w)
  g.travel(foreman)
  assert.equal(g.action()?.kind,'offer')
  assert.equal(JOBS[g.action()!.ref].id,'cargo')
  assert.equal(g.summon('fork'),false)
  g.start('cargo')
  const first=g.p.ride
  assert.equal(first?.kind,'fork')
  assert.ok(g.lockedIn)
  assert.ok(dist(g.p,yardStart)<.01)
  g.toggleRide()
  assert.equal(g.p.ride,first)
  g.abort()
  assert.equal(g.p.ride,null)
  assert.ok(!g.crowd.parked.includes(first!))
  assert.ok(!g.summon('fork'))
  g.start('cargo')
  for(let i=0;i<151*30;i++)g.tick(1/30,neutral())
  assert.ok(!g.active&&!g.journal.jobs.cargo&&!g.lockedIn)
  assert.ok(!g.p.ride&&!g.summon('fork'))
})
test('the three deliveries run on real inputs with and without assisted steering',()=>{
  for(const assist of [true,false])for(const dt of [1/60,1/30,1/45]){
    const g=new Game(w),driver=new Driver(g)
    g.options.assist=assist
    g.start('cargo')
    const r=g.active!.cargo!
    let stages=0
    for(let frame=0;frame<90/dt&&g.active;frame++){
      const input=driver.pilot()
      if(input.jump)stages++
      g.tick(dt,input)
      if(!g.active)break
      assert.equal(g.active.index,r.index)
      for(let i=0;i<r.delivered;i++){
        const v=r.position(g.p,i)
        assert.ok(dist(v,bay)<.01)
        assert.ok(Math.abs(v.y-groundY(bay.x,bay.z)-.076-shelf(i))<.003)
      }
    }
    const result=g.events.slice().reverse().find(e=>e.type==='result')
    assert.equal(stages,6)
    assert.equal(result?.result.win,true,JSON.stringify({assist,dt,step:r.index}))
    assert.equal(result?.result.cargo?.delivered,3)
    assert.ok(result!.result.cargo!.accuracy>=84)
    assert.ok(!g.active&&!g.p.ride&&g.journal.jobs.cargo)
    assert.ok(g.summon('fork'))
    const after=new Game(w,JSON.parse(JSON.stringify(g.journal)))
    assert.ok(after.summon('fork'))
    assert.equal(after.journal.jobs.cargo!.best,result!.result.time)
  }
})
test('wrong-way inputs, lift key repeat, and recovery cannot double-credit a load',()=>{
  const g=new Game(w)
  g.start('cargo')
  const a=g.active!,r=a.cargo!
  for(let i=0;i<180;i++)g.tick(1/60,{...neutral(),jump:true,brake:true})
  assert.equal(a.index,0)
  const driver=new Driver(g)
  for(let i=0;i<1400&&a.index<3;i++)g.tick(1/60,driver.pilot())
  assert.equal(a.index,3)
  const elapsed=a.elapsed
  g.rescue();g.rescue()
  assert.equal(a.elapsed,elapsed+2)
  assert.equal(r.resets,1)
  assert.equal(r.delivered,1)
  assert.equal(r.index,a.index)
  assert.equal(r.carrying,true)
  assert.ok(dist(r.position(g.p,1),move(g.p,g.p.yaw,feet))<.002)
  assert.ok(dist(r.position(g.p,2),pickup[2])<.01)
  g.start('cargo')
  assert.equal(g.active!.cargo!.index,0)
  assert.equal(g.crowd.parked.filter(q=>q.kind==='fork').length,1)
})
test('loose boxes can be raised, thrown and released on exit without following a teleport',()=>{
  for(const action of ['throw','lower','exit','travel','swap','wings','rescue']){
    const g=new Game(w)
    g.journal.jobs.cargo={time:38,best:38,count:1,medal:3}
    g.journal.jobs.flight={time:42,best:42,count:1,medal:2}
    g.travel(yardStart,yardStart.yaw)
    assert.ok(g.summon('fork'))
    const prop=g.park.things.find(v=>v.kind==='box')!
    const start=move(g.p,g.p.yaw,feet)
    g.park.reset(prop,start.x,start.z)
    for(let i=0;i<60;i++)g.tick(1/60,{...neutral(),jump:i===0})
    assert.ok(prop.lifted&&prop.y>1.5&&g.fork.load===prop)
    if(action==='throw'){
      g.horn()
      assert.ok(prop.vy>5&&prop.vz< -10)
    }else if(action==='lower'){
      for(let i=0;i<60;i++)g.tick(1/60,{...neutral(),jump:i===0})
      assert.ok(prop.y<.178)
    }else if(action==='exit')g.toggleRide()
    else if(action==='travel')g.travel({x:0,z:10})
    else if(action==='swap')g.summon('board')
    else if(action==='wings')g.toggleWings()
    else g.rescue()
    assert.equal(prop.lifted,false,action)
    assert.equal(g.fork.load,null)
    assert.ok(dist(prop,start)<1.53)
  }
})

test('a low canopy restricts hoisting and a high mast must be lowered before driving in',()=>{
  const low=new Campus(),g=new Game(low)
  const truck={x:190,z:-147}
  const h=groundY(truck.x,truck.z)
  low.solid([[185,-152],[195,-152],[195,-149],[185,-149]],2.95,'雨棚',2.554,0,h)
  g.summon('fork',true,{x:190,z:-142},0)
  const run=(n:number,lift=false,drive=false)=>{
    for(let i=0;i<n;i++)g.tick(1/60,{...neutral(),jump:lift&&!i,forward:+drive})
  }
  run(78,true)
  assert.ok(g.fork.lift>1.61)
  run(148,false,true)
  assert.ok(g.p.z> -149,g.p.z+' high mast clipped through roof')
  run(81,true)
  assert.equal(g.fork.lift,0)
  run(131,false,true)
  assert.ok(g.p.z< -153,'collapsed mast should clear the roof')
  g.summon('fork',true,{x:190,z:-150},0)
  run(120,true)
  assert.ok(g.fork.lift>.32&&g.fork.lift<.682)
})
