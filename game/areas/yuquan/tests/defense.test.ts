import test from 'node:test'
import assert from 'node:assert/strict'
import {Campus} from '../src/world/campus'
import {Game} from '../src/game'
import {PaperDefense,audience,passMark,recipients} from '../src/activities/study/defense'
import {scienceSpot,stageY,seats,SX,SZ,terrace} from '../src/world/buildings/scienceHall'
import {neutral} from '../src/state'
import {padY} from '../src/world/grades'
import {fresh,restore,SAVE} from '../src/save'
import {achievements} from '../src/progress'
import {vehicleSpecs} from '../src/simulation/vehicleSpecs'
import {move} from '../src/math'

const w=new Campus()
function place(g:Game,u=0,d=10,h=terrace){
  Object.assign(g.p,scienceSpot(u,d),{y:padY(SX,SZ)+h,grounded:true,yaw:.11})
}
function finish(g:Game,steer=true){
  const r=g.seminar.round!
  const turn=(v:number)=>Math.abs(v)<.249?0:Math.sign(v)
  for(let j=0;j<5;j++){
    assert.equal(g.seminar.round?.phase,'ready')
    assert.equal(r.seat,recipients[j])
    g.tick(1/60,{...neutral(),jump:true})
    const c=neutral()
    for(let i=0;i<813&&r.phase!=='land';i++){
      if(steer&&i%12===0){
        c.x=turn(r.guidance.x);c.forward=turn(r.guidance.y)
      }
      g.tick(1/60,c)
    }
    assert.equal(r.results.length,j+1)
    assert.equal(r.phase,'land')
    for(let i=0;i<31;i++)g.tick(1/60,neutral())
    g.tick(1/60,{...neutral(),jump:true})
  }
  assert.ok(r.end)
  return r
}
test('class begins and ends at the same spot and only five flights can grant one reward',()=>{
  const g=new Game(w)
  assert.equal(g.seminar.start(),false)
  place(g)
  const {x,y,z,yaw}=g.p
  g.interact()
  assert.ok(g.lockedIn&&g.seminar.round)
  assert.equal(g.travel({x:0,z:0}),false)
  assert.equal(g.p.y,stageY+padY(SX,SZ))
  assert.equal(g.beginCourt(0),false)
  assert.equal(g.seminar.start(),false)
  assert.ok(recipients.every(v=>audience.includes(v)))
  const r=finish(g)
  assert.equal(r.score,100);assert.equal(r.delivered,5)
  assert.equal(g.journal.paperBest,100)
  assert.ok(g.journal.achievements.includes('纸上谈兵'))
  assert.ok(r.unlocked&&r.record&&g.seminar.gold)
  const points=g.journal.score
  for(let i=0;i<121;i++)g.tick(1/60,{...neutral(),jump:true})
  assert.equal(g.journal.score,points)
  assert.equal(r.results.length,5)
  assert.ok(g.seminar.start())
  const idle=finish(g,false)
  assert.equal(idle.delivered,1);assert.ok(idle.score<passMark)
  assert.ok(!idle.record&&!idle.unlocked)
  assert.equal(g.journal.paperBest,100)
  g.seminar.leave()
  assert.ok(!g.lockedIn)
  assert.deepEqual([g.p.x,g.p.y,g.p.z,g.p.yaw],[x,y,z,yaw])
  assert.ok(new Game(w,g.journal).seminar.gold)
})
test('holding launch does not use focus, slow mode only consumes its own supply, leaving never pays early',()=>{
  const g=new Game(w)
  place(g)
  g.interact()
  const r=g.seminar.round!
  g.tick(1/60,{...neutral(),jump:true,brake:true})
  for(let i=0;i<25;i++)g.tick(1/60,{...neutral(),brake:true})
  assert.equal(r.slow,1)
  g.tick(1/60,neutral())
  const before=r.flight
  for(let i=0;i<50;i++)g.tick(1/60,{...neutral(),brake:true})
  assert.ok(r.slowing&&r.slow<1&&r.flight-before<.36)
  g.rescue()
  assert.ok(!g.seminar.round&&!g.lockedIn)
  assert.equal(g.journal.paperBest,0)
  assert.equal(g.journal.score,0)
})
test('rough landings still finish and can restart without carrying velocity into the next question',()=>{
  const r=new PaperDefense(()=>{})
  for(let j=0;j<5;j++){
    r.cast()
    for(let i=0;i<800&&r.phase!=='land';i++)r.step(1/30,{...neutral(),forward:-1,x:-1})
    assert.ok(!r.last!.hit)
    r.advance()
    if(j!==4)assert.ok(!r.plane.bank&&!r.plane.vx&&!r.plane.vy&&!r.progress)
  }
  assert.equal(r.phase,'end')
  assert.equal(r.delivered,0)
})
test('an empty chair can be used and exited without placing the player on the underlying terrain',()=>{
  const g=new Game(w)
  const seat=seats.find(v=>v.row===8&&v.number===7&&!audience.includes(v))??seats.find(v=>v.row===8&&!audience.includes(v))!
  place(g,seat.u,seat.d-.596,seat.h)
  const old=[g.p.x,g.p.y,g.p.z]
  g.interact()
  assert.ok(g.seminar.seated)
  assert.ok(!audience.includes(seats[g.seminar.chair]))
  g.tick(1/60,{...neutral(),release:true})
  assert.equal(g.park.planes.length,0)
  g.interact()
  assert.deepEqual([g.p.x,g.p.y,g.p.z],old)
  g.interact()
  g.tick(1/60,{...neutral(),forward:1})
  assert.ok(!g.seminar.seated)
  assert.ok(g.p.y>padY(SX,SZ)+.81)
})
test('parking near the stairs leaves the road and the columns clear at both axles',()=>{
  const g=new Game(w)
  const parked=g.crowd.parked.filter(v=>v.x>SX-21&&v.x<SX+14&&v.z>SZ&&v.z<SZ+8.47)
  assert.equal(parked.length,7)
  for(const r of parked){
    const spec=vehicleSpecs[r.kind],radius=Math.max(.386,spec.width/2)
    for(const i of [-1,0,1]){
      const xz=move(r,r.yaw,i*(spec.length/2-radius))
      assert.equal(w.hit(xz.x,xz.z,radius,undefined,spec.height),null)
      assert.ok(xz.z+radius<-426.77)
    }
  }
})
test('missing, malformed and legitimate paper scores load independently of prior achievements',()=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  try{
    for(const paperBest of [undefined,-1,Infinity,'112',null,81.2,101,88]){
      Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>JSON.stringify({score:317,achievements:['骑车上学'],paperBest})}})
      const j=restore(SAVE,fresh())
      assert.equal(j.paperBest,paperBest===88?88:0)
      assert.equal(j.score,317)
      assert.ok(j.achievements.includes('骑车上学'))
      assert.equal(achievements.find(a=>a.name==='纸上谈兵')!.count(j),j.paperBest)
    }
  }finally{
    if(original)Object.defineProperty(globalThis,'localStorage',original)
    else Reflect.deleteProperty(globalThis,'localStorage')
  }
})
