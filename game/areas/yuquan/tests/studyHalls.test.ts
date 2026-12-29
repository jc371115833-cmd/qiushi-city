import assert from 'node:assert/strict'
import test from 'node:test'
import {Game} from '../src/game'
import {neutral} from '../src/state'
import {dist,heading} from '../src/math'
import {Campus} from '../src/world/campus'
import {groundY} from '../src/world/relief'
import {PLACES} from '../src/world/places'
import {insideStudy,studyFloor,studyHalls,studyLocal,studyPoint,type StudyHall} from '../src/world/buildings/studyHalls'
import {studyFurniture,studyPlace} from '../src/world/buildings/studyDesks'
import {indoorSpace} from '../src/world/shelter'

const world=new Campus(),dt=1/60
const entrance=(hall:StudyHall)=>PLACES[studyPlace[hall.no]]
function outing(h:StudyHall,fast=false){
  const g=new Game(world),start=entrance(h),p=g.p
  assert.ok(g.travel(start,start.yaw))
  assert.ok(!insideStudy(p)&&dist(start,p)<.05)
  function walk(u:number,d:number,floor:number,count=0){
    const target=studyPoint(h,u,d),heights=new Set<number>()
    for(let i=0;i<360&&dist(p,target)>.075;i++){
      const prev=p.y
      g.tick(dt,{...neutral(heading(p,target)),forward:Math.min(1,dist(p,target)*(fast?.96:1.55)),fast})
      if(!p.grounded||Math.abs(p.y-prev)>.20)assert.fail('Step discontinuity '+JSON.stringify([h.no,floor,studyLocal(h,p),prev,p.y]))
      heights.add(+p.y.toFixed(3))
    }
    for(let i=0;i<12;i++)g.tick(dt,neutral())
    if(dist(p,target)>.16)assert.fail('Blocked '+JSON.stringify({hall:h.no,floor,u,d,at:studyLocal(h,p),y:p.y-h.datum}))
    assert.ok(heights.size>=count)
    if(floor){
      assert.equal(insideStudy(p),h)
      assert.equal(indoorSpace(p),'study')
      assert.equal(studyFloor(h,p),floor)
      assert.ok(Math.abs(p.y-h.datum-h.levels[floor-1])<.003)
    }else assert.equal(insideStudy(p),undefined)
  }
  return {g,p,walk}
}

for(const h of studyHalls){
  test('hall '+h.no+' walk through both doors of every room, up all flights and down again',()=>{
    for(const fast of [false,true]){
      const {g,walk}=outing(h,fast)
      walk(0,2.6,1,5)
      const front=2.62,rear=13.06
      for(const f of [1,2,3,4]){
        const [first,second]=f%2?[front,rear]:[rear,h.no===3&&f===2?3.38:front]
        walk(-3.46,first,f)
        walk(-3.46,second,f)
        walk(3.46,second,f)
        walk(3.46,first,f)
        assert.equal(g.summon('bike'),false)
        const s=h.flights[f-1]
        if(s){
          walk(s.u,first,f)
          walk(s.u,second,f+1,s.count)
        }
      }
      for(const s of h.flights.slice().reverse()){
        const up=s.from<s.to
        walk(s.u,up?rear:front,s.top)
        walk(s.u,up?front:rear,s.bottom,s.count)
      }
      walk(0,front,1)
      walk(0,-6,0)
      assert.equal(g.summon('bike'),true)
    }
  })
  test('hall '+h.no+' has solid wings, classroom furniture and a pedestrian entrance',()=>{
    for(const [i,base] of h.levels.entries()){
      const hit=(u:number,d:number,r=.32)=>{
        const {x,z}=studyPoint(h,u,d)
        return world.hit(x,z,r,h.datum+base)
      }
      if(h.no<=2)assert.ok(hit(0,14.76))
      else{
        assert.equal(hit(0,14.76),null)
        for(const u of [-2,2])assert.ok(hit(u,14.55))
        assert.ok(hit(0,33))
      }
      assert.ok(hit(0,7))
      for(const s of [-1,1]){
        assert.ok(hit(s*7.45,8))
        assert.ok(hit(s*2.13,7))
        assert.ok(hit(s*3,0))
        for(const d of [3.8,11.9]){
          assert.equal(hit(s*3.53,d),null)
          const {x,z}=studyPoint(h,s*3.53,d)
          const head=world.ceiling(x,z,h.datum+base+1.77,h.datum+base+3)
          assert.ok(Math.abs(head-h.datum-base-2.48)<.002)
        }
      }
      for(const desk of studyFurniture)assert.ok(hit(desk.u,desk.d))
      if(i===0){
        assert.equal(hit(0,0),null)
        assert.equal(hit(0,0,.386)?.tag,'步行入楼')
        for(const k of [-1.5,-.5,.5,1.5])assert.ok(hit(k*(h.no<=2?9.4:10.1)/3,-2.22))
        if(h.no===3)for(const u of [-5.67,5.67])assert.equal(hit(u,-3.86)?.tag,'教三石狮')
      }else assert.ok(hit(0,0))
    }
  })
  test('hall '+h.no+' rescue leads to its own entrance and vehicles cannot ride inside',()=>{
    const {g,p,walk}=outing(h)
    walk(0,2.6,1)
    walk(-1.06,2.6,1)
    walk(-1.06,13,2)
    g.toggleWings()
    assert.ok(!p.gliding)
    g.rescue()
    assert.ok(!insideStudy(p)&&dist(p,entrance(h))<.1)
    const outside=studyPoint(h,0,-6.3)
    assert.ok(g.travel(outside,-h.yaw))
    assert.ok(g.summon('bike'))
    for(let i=0;i<150;i++){
      g.tick(dt,{...neutral(-h.yaw),forward:1,fast:true})
      assert.equal(insideStudy(p),undefined)
    }
    assert.ok(studyLocal(h,p).d< -4.48)
  })
  test('hall '+h.no+' straight ahead from map arrival follows the ground and four exterior steps',()=>{
    const {g,p}=outing(h)
    const steps=new Set<number>()
    for(let i=0;i<180&&!insideStudy(p);i++){
      g.tick(dt,{...neutral(entrance(h).yaw),forward:1})
      assert.ok(p.grounded)
      const d=studyLocal(h,p).d
      if(d>=-4.48&&d<0){
        // On the uphill side of hall 3 the pavement covers the lowest tread.
        const tread=d< -4.1?.12:d< -3.72?.24:d< -3.34?.36:.48
        assert.ok(Math.abs(p.y-Math.max(groundY(p.x,p.z),h.datum+tread))<.002)
        steps.add(tread)
      }
    }
    assert.deepEqual([...steps],[.12,.24,.36,.48])
    assert.equal(insideStudy(p),h)
    const atDoor=studyPoint(h,0,0)
    assert.ok(Math.abs(world.roof(atDoor.x,atDoor.z,h.datum+.48)-h.datum-.48)<.001)
  })
}

test('hall 3 entrance atrium is open to the floor above with four second-floor guardrails',()=>{
  const hall=studyHalls.find(h=>h.no===3)!
  const {x,z}=studyPoint(hall,0,1.94),y=hall.datum+hall.levels[1]
  assert.ok(Math.abs(world.roof(x,z,y)-hall.datum-hall.levels[0])<.001)
  assert.ok(Math.abs(world.ceiling(x,z,hall.datum+2,hall.datum+9)-hall.datum-hall.levels[2]+.2)<.001)
  assert.equal(hall.walls.filter(w=>w.kind==='balcony').length,4)
  for(const [u,d] of [[-1.49,1.94],[1.49,1.94],[0,1.1],[0,2.78]]){
    const q=studyPoint(hall,u,d),hit=world.hit(q.x,q.z,.32,y)
    assert.equal(hit?.tag,'教学楼 · balcony')
    assert.ok(Math.abs(hit.h-y-1.1)<.001)
  }
})
