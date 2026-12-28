import test from 'node:test'
import assert from 'node:assert/strict'
import {theatrePlan} from '../src/ui/map/theatreMap'
import {indoors} from '../src/world/shelter'
import {Game} from '../src/game'
import {Campus} from '../src/world/campus'
import {drive} from '../src/simulation/motion'
import {neutral} from '../src/state'
import {dist,heading,type Point} from '../src/math'
import {PLACES} from '../src/world/places'
import {axis,hallLocal,hallPos,baseY,stageY,foyerY,houseVisit,rearLevel,seatCount,seats,
  doorU,insideTheatre,inHouse,onBalcony,onStage,tierY,sideStairs} from '../src/world/buildings/theatre'
const w=new Campus()
function walk(g:Game,path:Point[],dt:number){
  const p=g.p
  for(const a of path){
    const q=hallPos(...a)
    const state=()=>JSON.stringify({...hallLocal(p),y:p.y-baseY,dt,to:a})
    for(let i=0;i<864&&dist(q,p)>.076;i++){
      const y=p.y
      const v={...neutral(heading(p,q)),fast:dt>1/48,forward:Math.min(1,dist(q,p)*1.61)}
      drive(p,v,dt,w,()=>{},false,false)
      assert.ok(p.grounded,'fell near '+state())
      assert.ok(Math.abs(y-p.y)<.449,'jump in height from '+(y-baseY)+' at '+state())
      assert.equal(w.hit(p.x,p.z,.316,p.y,1.76)?.tag,undefined,state())
    }
    assert.ok(dist(p,q)<.1,'blocked near '+state())
    p.vx=p.vz=0
  }
}
function arrive(dt:number){
  const g=new Game(w)
  g.travel(PLACES[9],PLACES[9].yaw)
  walk(g,[[0,.09],[0,25.81]],dt)
  assert.ok(insideTheatre(g.p)&&!inHouse(g.p))
  assert.ok(Math.abs(g.p.y-baseY-foyerY)<.002)
  return g
}
test('a complete walk from the rosette through both stalls aisles up to and back from the stage',()=>{
  for(const dt of [1/60,1/30])for(const side of [-1,1]){
    const g=arrive(dt),u=side*doorU,k=side*sideStairs
    const path:Point[]=[[u,25.89],[u,34.24],[u,53.077],[k,53.077],[k,56.358],[0,56.358]]
    walk(g,path,dt)
    assert.ok(onStage(g.p)&&inHouse(g.p))
    assert.ok(Math.abs(g.p.y-baseY-stageY)<.008)
    assert.ok(!g.summon('board'))
    g.toggleWings();assert.ok(!g.p.gliding)
    walk(g,[...path.reverse(),[0,25.75],[0,12]],dt)
    assert.ok(!insideTheatre(g.p))
  }
})
test('both returning stairways lead to the gallery without raising a visitor underneath',()=>{
  for(const dt of [1/60,1/30])for(const side of [-1,1]){
    const g=arrive(dt),u=side*doorU,h=side*14.521
    const path:Point[]=[[h,25.74],[h,33.256],[u,33.256],[u,41.464]]
    walk(g,path,dt)
    assert.ok(onBalcony(g.p))
    assert.ok(Math.abs(g.p.y-baseY-tierY)<.002)
    walk(g,[[u,33.29]],dt)
    assert.ok(Math.abs(g.p.y-baseY-rearLevel)<.002)
    walk(g,[[h,33.256],[h,25.8],[0,25.77],[0,14.041]],dt)
    assert.ok(!insideTheatre(g.p))
  }
})
test('both levels have seats, clear height, an indoor vehicle limit and an outdoor return',()=>{
  assert.ok(seatCount>800)
  for(const row of seats){
    const {x,z}=hallPos(row.u,row.d)
    assert.equal(w.hit(x,z,.31,baseY+row.y,.71)?.tag,'剧场座椅')
  }
  const door=hallPos(0,22.96)
  assert.equal(w.hit(door.x,door.z,.32,baseY+foyerY),null)
  assert.equal(w.hit(door.x,door.z,.401,baseY+foyerY)?.tag,'剧场步行入口')
  const g=arrive(1/60)
  assert.ok(Math.abs(g.p.yaw-axis)<.126)
  g.rescue()
  assert.ok(dist(g.p,houseVisit)<.21)
})

test('the theatre map follows the current deck and umbrellas close in the high hall',()=>{
  const g=arrive(1/60)
  assert.ok(indoors(g.p))
  assert.equal(theatrePlan(g.p)?.upper,false)
  walk(g,[[doorU,25.74],[doorU,40.461]],1/60)
  assert.ok(indoors(g.p))
  assert.equal(theatrePlan(g.p)?.upper,false)
  const below={...g.p}
  walk(g,[[doorU,25.74],[14.521,25.74],[14.521,33.256],[doorU,33.256],[doorU,40.461]],1/60)
  assert.ok(dist(below,g.p)<.15&&g.p.y-below.y>3.8)
  assert.ok(indoors(g.p))
  assert.equal(theatrePlan(g.p)?.upper,true)
  g.rescue()
  assert.equal(indoors(g.p),false)
  assert.equal(theatrePlan(g.p),undefined)
})
