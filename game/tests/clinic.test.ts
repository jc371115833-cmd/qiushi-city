import {padY,abovePad} from '../src/world/grades'
import {strict as assert} from 'node:assert'
import test from 'node:test'
import {Campus} from '../src/world/campus'
import {EagleRound,EAGLE_TARGET,lensMm,changeLens} from '../src/activities/study/eagle'
import {medical,entryU,wing,wards,lobby,eyeBoard,inClinic} from '../src/world/buildings/clinic'
import {polygonArea,dist} from '../src/math'
import {PLACES,PINS} from '../src/world/places'
import {Game} from '../src/game'
import {neutral} from '../src/state'

const world=new Campus()
test('clinic roof levels, drive and entrance match the mapped outpatient building',()=>{
  assert.ok(Math.abs(wards.reduce((q,v)=>q+polygonArea(v.p),0)-polygonArea(medical.p))<1e-6)
  const under=medical.pt(entryU,1.41),base=padY(...under)
  assert.equal(world.roof(...medical.pt(entryU,-4.7),base+22),base+12.51)
  assert.equal(world.roof(...medical.pt(wing+4,-6),base+22),base+8.28)
  assert.equal(world.ceiling(...under,base+1.12,base+5.02),base+3.391)
  assert.ok(dist(PINS[58],medical.spot(entryU,-3.9))<.02)
  for(let d=1.8;d<=16;d+=.17)assert.equal(world.hit(...medical.pt(entryU,d),1.13),null)
  const g=new Game(world)
  assert.equal(g.travel(PLACES[58],PLACES[58].yaw),true)
  for(let t=0;t<170;t++)g.tick(1/60,{...neutral(PLACES[58].yaw),forward:1})
  assert.ok(dist(g.p,medical.spot(entryU,1.25))<.8)
  assert.ok(!g.journal.places.includes(57))
  assert.equal(g.heatLevel,0)
  assert.equal(world.hit(...medical.pt(entryU,.5),.32,base+.18,1.71),null)
  assert.ok(world.hit(...medical.pt(entryU,.5),.5,base+.18,1.71))
  assert.ok(world.hit(...medical.pt(entryU,.5),.32,base+1,1.71))
  const walk=(steps:number,forward=1)=>{for(let i=0;i<steps;i++)g.tick(1/60,{...neutral(PLACES[58].yaw),forward})}
  walk(184)
  assert.equal(g.p.y,base+lobby.level)
  assert.equal(g.place,58)
  assert.equal(world.ceiling(g.p.x,g.p.z,base+1.35,base+8),base+lobby.ceiling)
  assert.ok(dist(g.p,eyeBoard)<1.37&&inClinic(g.p.x,g.p.z))
  assert.equal(g.action()?.kind,'eagle')
  g.interact()
  assert.ok(g.events.some(e=>e.type==='eagle'))
  walk(90)
  assert.ok(medical.toLocal(g.p.x,g.p.z).d> -15.96)
  walk(389,-1)
  assert.equal(inClinic(g.p.x,g.p.z),false)
  assert.equal(abovePad(g.p),0)
  assert.notEqual(g.action()?.kind,'eagle')
  assert.equal(g.heatLevel,0)
})

test('reaction arcade penalizes misses, closes at zero and only pays each round once',()=>{
  const g=new Game(world),r=new EagleRound()
  assert.equal(r.answer(0),'ignore')
  assert.equal(g.longLens,false)
  r.start(917)
  const left=r.seconds
  assert.equal(r.target,4)
  assert.equal(r.answer(r.direction),'hit')
  assert.notEqual(r.target,4)
  assert.equal(r.answer((r.direction+2)%4),'miss')
  assert.equal(r.seconds,left-1.25)
  assert.equal(r.streak,0)
  assert.equal(r.longest,1)
  assert.equal(r.tick(left),true)
  assert.equal(r.tick(1),false)
  assert.equal(r.answer(2),'ignore')
  g.finishEagle(r)
  assert.equal(g.journal.eagleBest,1)
  assert.equal(g.longLens,false)
  const prior=g.journal.score
  r.start(918)
  assert.ok(!r.right&&!r.wrong&&!r.longest)
  for(let i=0;i<EAGLE_TARGET;i++){
    assert.equal(r.answer(r.direction),'hit')
    r.tick(1)
  }
  g.finishEagle(r)
  assert.equal(g.journal.score,prior)
  assert.equal(r.tick(6),true)
  g.finishEagle(r)
  assert.equal(g.longLens,true)
  assert.ok(g.journal.achievements.includes('求是鹰眼'))
  const now=g.journal.score
  assert.ok(now>=prior+r.prize)
  g.finishEagle(r)
  assert.equal(g.journal.score,now)
})
test('the camera has reversible stops up to a 200 mm equivalent on all aspects',()=>{
  for(const aspect of [390/844,1,16/9,21/9,3.5]){
    let fov=54
    for(let i=0;i<9;i++)fov=changeLens(fov,aspect,-1,false)
    assert.equal(fov,20)
    for(let i=0;i<9;i++){
      const prev=fov
      fov=changeLens(fov,aspect,-1,true)
      assert.ok(fov<=prev)
    }
    assert.equal(Math.round(lensMm(fov,aspect)),200)
    for(let i=0;i<22;i++)fov=changeLens(fov,aspect,1,true)
    assert.equal(fov,96)
  }
})
