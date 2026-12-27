import test from 'node:test'
import assert from 'node:assert/strict'
import {Campus} from '../src/world/campus'
import {chain,dist,heading,wrap,clamp,vec} from '../src/math'
import {zigzag,pondWalks,channels,waterLevel,deckLevel,landing,pavilion,rockWay} from '../src/world/scenery/hollow'
import {drape,groundY} from '../src/world/relief'
import {drive} from '../src/simulation/motion'
import {spawnPlayer,neutral} from '../src/state'

const world=new Campus()
const crossing=[landing(-1,1),...zigzag,landing(1,1)]
test('the stone bridge is horizontal, with a continuous landing at each end and a real hollow on both sides',()=>{
  for(const {x,z} of chain(zigzag,.07)){
    assert.ok(Math.abs(groundY(x,z)-deckLevel)<.006)
    assert.ok(groundY(x,z)>waterLevel+.47)
  }
  for(const x of [-23,1]){
    const z=-585.1
    assert.ok(drape(x,z)<waterLevel)
    assert.equal(world.hit(x,z,.3,groundY(x,z))?.tag,'水池')
  }
  assert.equal(channels.length,2)
  assert.ok(groundY(pavilion.x,pavilion.z)-deckLevel>4)
  assert.ok(Math.max(...rockWay.map(p=>groundY(...p)))-groundY(...rockWay[0])>2.3)
})
test('the garden walks clear the rails, lights, trees and pavilion columns without invisible steps',()=>{
  for(const path of [crossing,...pondWalks]){
    let prior=groundY(...path[0])
    for(const {x,z} of chain(path,.1)){
      const y=groundY(x,z)
      assert.ok(Math.abs(y-prior)<.031,`${x},${z}: ${prior} → ${y}`)
      assert.equal(world.hit(x,z,.616,y),null,`path blocked at ${x} ${z}`)
      prior=y
    }
  }
})
test('on foot and by bike the dogleg works in both directions, including the approach slopes',()=>{
  for(const bike of [false,true])for(const via of [crossing,[...crossing].reverse()]){
    const route=chain(via,.125)
    const {x,z,angle:yaw}=route[0]
    const p=Object.assign(spawnPlayer(),{x,z,y:groundY(x,z),yaw})
    if(bike)p.ride={kind:'bike',x,z,yaw}
    const dest=vec(via[via.length-1])
    for(let i=0,k=0;i<600&&dist(p,dest)>.45;i++){
      while(k+1<route.length&&dist(p,route[k+1])<=dist(p,route[k]))k++
      const target=route[Math.min(k+(bike?18:6),route.length-1)]
      const angle=heading(p,target),c=neutral(angle)
      c.forward=bike?p.speed<4.1?.68:0:.97
      c.x=bike?clamp(wrap(angle-p.yaw)*2.2,-1,1):0
      const r=drive(p,c,1/60,world,()=>{},false,false)
      assert.equal(r.impact,0,JSON.stringify([bike,p.x,p.z,r]))
      assert.ok(p.grounded&&Math.abs(p.y-groundY(p.x,p.z))<.002)
    }
    assert.ok(dist(p,dest)<.5)
  }
})

import {Game} from '../src/game'
import {benchSites} from '../src/world/campus'
import {move} from '../src/math'
test('all the benches including the sloping banks have a clear standing point',()=>{
  const g=new Game(world),p=g.p
  for(const b of benchSites){
    const v=move(b,b.yaw,1.16)
    g.travel(v,b.yaw)
    assert.equal(g.action()?.kind,'bench')
    g.interact()
    assert.ok(dist(b,p)<.03)
    assert.equal(p.y,groundY(p.x,p.z))
    assert.equal(g.action()?.kind,'stand')
    g.interact()
    assert.equal(world.hit(p.x,p.z,.32,p.y),null)
    assert.ok(dist(p,v)<.01)
    assert.equal(p.y,groundY(p.x,p.z))
  }
})
test('the detailed garden meets the campus surface continuously',()=>{
  for(const {x,z} of chain([[-77,-566],[80,-566],[80,-686],[-77,-686],[-77,-566]],.39)){
    for(const dx of [-.012,.012])for(const dz of [-.012,.012]){
      assert.ok(Math.abs(groundY(x+dx,z+dz)-groundY(x,z))<.017)
    }
  }
})
