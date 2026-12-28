import {padY} from '../src/world/grades'
import assert from 'node:assert/strict'
import test from 'node:test'
import {Campus} from '../src/world/campus'
import {Game} from '../src/game'
import {menuPoints,doors,hallPoint,inFirst,seating,SPAN,WIDTH,vault} from '../src/world/dining/refectory'
import {specials,recommend,SPECIAL_SECONDS} from '../src/activities/dining/seasons'
import {neutral} from '../src/state'
import {dist} from '../src/math'
import {PLACES} from '../src/world/places'
const world=new Campus()
test('the 2026 refectory has two walk-through entrances, separate seating and a continuous curved roof',()=>{
  for(const u of doors)for(let d=-2.3;d<13.8;d+=.25){
    const [x,z]=hallPoint(u,d)
    assert.equal(world.hit(x,z,.53),null)
  }
  for(const {u,d} of seating){
    const [x,z]=hallPoint(u,d)
    assert.ok(inFirst(x,z));assert.equal(world.hit(x,z,.23)?.tag,'餐桌')
  }
  for(let i=0;i<24;i++){
    const d=SPAN*(i+.5)/24,[x,z]=hallPoint(WIDTH/2,d)
    assert.ok(Math.abs(world.roof(x,z,12+padY(x,z))-padY(x,z)-vault(d)-.17)<.05)
  }
  const g=new Game(world)
  for(const [i,spot] of menuPoints.entries()){
    assert.ok(dist(g.nav.path(PLACES[19],spot).at(-1)!,spot)<.025)
    g.travel(spot)
    assert.equal(g.action()?.kind,'season');assert.equal(g.action()?.ref,i)
  }
})
test('only the current counter can sell a special, and the 24 tasting stamps pay once',()=>{
  const g=new Game(world)
  assert.equal(g.taste(0),false)
  assert.equal(new Set(specials.map(v=>v[0])).size,24)
  for(const [i,spot] of menuPoints.entries()){
    g.travel(spot)
    assert.equal(g.taste(6*((i+1)%4)),false)
    g.interact()
    assert.ok(g.events.some(e=>e.type==='season'&&e.counter===i))
    for(let k=0;k<6;k++){
      const id=i*6+k
      assert.equal(recommend(g.journal.dishes,i),id)
      assert.equal(g.taste(id),true)
      assert.equal(g.flavor,i)
      const score=g.journal.score
      assert.ok(g.taste(id));assert.equal(g.journal.score,score)
    }
  }
  assert.equal(g.journal.dishes.length,24)
  assert.ok(g.journal.achievements.includes('四季尝鲜'))
  assert.ok(g.journal.achievements.includes('节气美食家'))
})
test('spring jump, summer dash, autumn paper plane formation and winter boost pause in challenges and expire',()=>{
  const g=new Game(world)
  for(let i=0;i<4;i++){
    g.travel(menuPoints[i]);assert.ok(g.taste(i*6))
    g.travel({x:114,z:-181},Math.PI/2)
    if(i===0){g.tick(1/60,{...neutral(g.p.yaw),jump:true});assert.ok(g.p.vy>9)}
    if(i===1){
      for(let t=0;t<29;t++)g.tick(1/60,{...neutral(g.p.yaw),forward:1,fast:true})
      assert.ok(g.currentSpeed>10.1)
    }
    if(i===2){g.tick(1/60,{...neutral(g.p.yaw),release:true});assert.equal(g.park.planes.length,5)}
    if(i===3){
      g.summon('bike');g.tick(1/60,{...neutral(g.p.yaw),forward:1,fast:true})
      assert.equal(g.p.boost,100)
    }
  }
  assert.ok(g.start('race'));assert.equal(g.flavor,-1)
  const prior=g.remainingMeal
  for(let i=0;i<20;i++)g.tick(1/60,neutral(g.p.yaw))
  assert.equal(g.remainingMeal,prior);assert.ok(prior<SPECIAL_SECONDS)
  g.abort();assert.equal(g.flavor,3)
  g.remainingMeal=.01
  g.tick(1/60,neutral(g.p.yaw));assert.equal(g.flavor,-1)
})
