import test from 'node:test'
import assert from 'node:assert/strict'
import {Campus} from '../src/world/campus'
import {seventh,outerSteps as s,lift,towerTop,eighth,labTop,stacks,stackEnd,stackPylons,inFlights} from '../src/world/buildings/hillHalls'
import {padY,abovePad} from '../src/world/grades'
import {heading,dist,type V2} from '../src/math'
import {drive} from '../src/simulation/motion'
import {spawnPlayer,neutral} from '../src/state'
import {groundY} from '../src/world/relief'

const world=new Campus()
test('the hillside towers, stacks, library entrance and podium have separate landable roofs',()=>{
  const level=(x:number,z:number)=>world.roof(x,z,110)-padY(x,z)
  assert.ok(Math.abs(level(...seventh.pt(57,-4))-towerTop)<.001)
  assert.ok(Math.abs(level(...seventh.pt(20,-8))-11.82)<.001)
  assert.ok(Math.abs(level(...eighth.pt(22,-8))-labTop)<.001)
  assert.ok(Math.abs(level(1,-509)-9.711)<.001)
  assert.ok(Math.abs(level(2,-518.43)-34.81)<.001)
  assert.ok(level(2,-531)<34)
  assert.ok(Math.abs(level(...stacks.pt(stackPylons[0],-3))-stackEnd)<.001)
})

test('the exterior stair beside the meadow is a connected round trip from street to roof',()=>{
  const point=seventh.spot,l=(s.a+s.b)/2,r=(s.c+s.d)/2,out=(s.front+s.mid)/2,inn=(s.back+s.mid)/2
  const start=point(r,6.4),p=Object.assign(spawnPlayer(),start,{y:groundY(start.x,start.z)})
  const route:{position:V2,h:number}[]=[{position:point(r,out),h:0}]
  for(let j=0;j<s.levels;j++){
    route.push({position:point(l,out),h:(j+.5)*lift},{position:point(l,inn),h:(j+.5)*lift},{position:point(r,inn),h:(j+1)*lift})
    if(j+1<s.levels)route.push({position:point(r,out),h:(j+1)*lift})
  }
  route.push({position:point(s.d+3,inn),h:towerTop},{position:point(s.d+3,-2.55),h:towerTop})
  const path=[...route,...route.slice(0,-1).reverse(),{position:start,h:0}]
  for(const {position,h} of path){
    for(let i=0;i<170&&dist(p,position)>.121;i++){
      const prev=p.y
      drive(p,{...neutral(heading(p,position)),forward:Math.min(.9,dist(p,position)*1.37)},1/60,world,()=>{},false,false)
      assert.ok(Math.abs(p.y-prev)<.169&&p.grounded,JSON.stringify([p.x,p.z,prev,p.y,h]))
    }
    assert.ok(dist(p,position)<.15&&Math.abs(abovePad(p)-h)<.026,JSON.stringify([seventh.toLocal(p.x,p.z),abovePad(p),seventh.toLocal(position.x,position.z),h]))
  }
  assert.ok(!inFlights(p.x,p.z))
})

import {Game} from '../src/game'
import {stairView,onTower,stairCount} from '../src/world/buildings/towerWalk'
test('the landing guide follows normal player motion, cancels on steering and opens the paper wing over the garden',()=>{
  for(const fast of [false,true]){
    const g=new Game(world)
    g.travel(stairView)
    assert.equal(g.action()?.kind,'outsideSteps')
    g.interact()
    const forward={...neutral(),forward:1,fast}
    let t=0
    while(g.tower.guiding&&t++<2100){
      const last=g.tower.step(g.p)
      g.tick(1/60,forward)
      assert.ok(g.p.grounded&&Math.abs(g.tower.step(g.p)-last)<=1)
      if(t===421){
        g.tick(1/60,{...neutral(),x:1})
        assert.ok(!g.tower.guiding)
        g.interact()
        assert.ok(g.tower.guiding)
      }
    }
    assert.ok(onTower(g.p)&&!g.tower.guiding)
    assert.equal(g.tower.step(g.p),stairCount)
    const arrival={x:g.p.x,z:g.p.z}
    for(let i=0;i<55;i++)g.tick(1/60,forward)
    assert.ok(dist(arrival,g.p)<.01)
    assert.equal(g.action()?.kind,'soar')
    g.interact()
    for(let i=0;i<330;i++)g.tick(1/60,neutral())
    assert.ok(g.p.gliding&&g.p.x<4&&g.p.x> -17&&g.p.z< -578&&g.p.z> -590)
  }
})

import {roofView,labView} from '../src/world/buildings/towerWalk'
import {chemistry,chemistryEntrance} from '../src/world/buildings/hillHalls'
test('a ride stays on the right terrace while mounting, dismounting and taking off',()=>{
  const g=new Game(world),p=g.p
  const {x,z}=roofView,y=world.roof(x,z,61)
  Object.assign(p,{x,z,y,yaw:-1.5})
  g.crowd.parked.push({x,z,kind:'bike',yaw:0})
  assert.equal(g.nearestRide(),-1)
  g.toggleRide()
  assert.equal(p.ride?.kind,'board')
  const board=p.ride!
  g.tick(1/60,neutral())
  g.toggleRide()
  assert.ok(onTower(p)&&dist(roofView,p)<1.1)
  assert.equal(board.deck,y)
  g.toggleRide()
  assert.ok(p.ride===board&&onTower(p))
  g.toggleWings()
  assert.ok(!p.ride&&p.gliding&&board.deck===y)
  Object.assign(p,{x,z,y:groundY(x,z)})
  g.crowd.parked.splice(-2,1)
  assert.equal(g.nearestRide(),-1)
})
test('the chemistry entrance has five walkable steps in either direction',()=>{
  const g=new Game(world),p=g.p
  g.travel(labView)
  for(const end of [chemistry.spot(chemistryEntrance,1.215),labView]){
    const levels=new Set<number>()
    for(let i=0;i<280&&dist(p,end)>.14;i++){
      const before=p.y
      g.tick(1/60,{...neutral(heading(p,end)),forward:1})
      levels.add(Math.round(abovePad(p)*1e3))
      assert.ok(Math.abs(before-p.y)<.13&&p.grounded)
    }
    assert.ok(dist(p,end)<.15)
    assert.deepEqual([...levels].sort((a,b)=>a-b),[0,123,240,357,474,591])
  }
})
