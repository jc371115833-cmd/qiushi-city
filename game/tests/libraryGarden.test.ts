import test from 'node:test'
import assert from 'node:assert/strict'
import {dist,move} from '../src/math'
import {Campus} from '../src/world/campus'
import {Game} from '../src/game'
import {neutral} from '../src/state'
import {abovePad,padY} from '../src/world/grades'
import {cage,works,towerPoles,poolEdges,poolLine,poolSeats,poolShow,poolAudience} from '../src/world/buildings/libraryPools'
import {courtShrubs} from '../src/world/buildings/libraryGarden'
import {doubleFountain} from '../src/art/library/doubleFountain'

const world=new Campus()

test('the water, tall and low pool walls, steel sphere and uprights share landing heights',()=>{
  const g=new Game(world),p=g.p
  const land=(x:number,z:number,h:number)=>{
    Object.assign(p,{x,z,y:padY(x,z)+36,vx:0,vy:-6,vz:0,grounded:false})
    for(let i=0;i<148;i++)g.tick(1/60,neutral(0))
    assert.ok(p.grounded&&dist(p,{x,z})<.01)
    assert.ok(Math.abs(abovePad(p)-h)<.012,`${x},${z} expected ${h} got ${abovePad(p)}`)
  }
  const ball=works[0]
  land(ball.x,ball.z,cage.y+.97*cage.r)
  land(ball.x+3,ball.z,poolLine-.034)
  for(const {x,z,h} of towerPoles.slice(0,2))land(x,z,h)
  for(const {a,b,h} of poolEdges){
    // The back ends of both basins disappear under the library wings.
    if(a[1]<-510&&b[1]<-510)continue
    land((a[0]+b[0])/2,(a[1]+b[1])/2,h)
  }
  for(const {x,z,r} of courtShrubs){
    assert.equal(world.surface(x,z,r+.2),false)
    land(x,z,r*1.265)
  }
})

test('both seats call the fountains, with runout after standing and an hourly daytime show',()=>{
  const g=new Game(world),jets=doubleFountain()
  for(const [i,[x,z,yaw]] of poolSeats.entries()){
    assert.ok(g.travel(move({x,z},yaw,1.16),yaw))
    assert.equal(g.action()?.label,'坐下看双泉')
    assert.equal(poolAudience(g.p),-1)
    g.interact()
    assert.equal(poolAudience(g.p),i)
    jets.update(.1,1,23,g.p,g.p)
    assert.ok(jets.spray.visible)
    g.interact()
    assert.equal(poolAudience(g.p),-1)
    assert.equal(world.hit(g.p.x,g.p.z,.34,g.p.y),null)
    jets.update(.1,1,23,g.p,g.p)
    assert.ok(jets.spray.visible)
    jets.update(2.1,1,23,g.p,g.p)
    assert.equal(jets.spray.visible,false)
  }
  for(const h of [7.99,8.2,19.4,21])assert.equal(poolShow(h),false)
  for(const h of [8,13.1,20.19])assert.equal(poolShow(h),true)
  jets.update(.1,0,8,works[1])
  assert.ok(jets.spray.visible)
})
