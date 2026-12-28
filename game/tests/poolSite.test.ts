import test from 'node:test'
import assert from 'node:assert/strict'
import {Game} from '../src/game'
import {neutral} from '../src/state'
import {dist,heading,move,inPoly} from '../src/math'
import {Campus,buildings,water} from '../src/world/campus'
import {padY} from '../src/world/grades'
import {PLACES,placeBuildings,PINS} from '../src/world/places'
import {dorms,sevenBays} from '../src/world/buildings/dormRoutes'
import {Navigator} from '../src/navigation/navigation'
import {pools,longPool,trainingPool,canopy,ribs,steps,poolLights,poolWalk,poolApron,
  arch,deckY,poolGates,poolFence,ladderPositions} from '../src/world/sports/swimming'

const world=new Campus()
test('dorm 7 has four floors, keeps both wings and a clear approach between the parking rows',()=>{
  const seven=dorms[0],p=PLACES[66]
  assert.equal(seven.floors,4)
  assert.equal(seven.id,placeBuildings[66])
  assert.ok(inPoly(PINS[66].x,PINS[66].z,buildings.find(b=>b.id===seven.id)!.p))
  for(const d of dorms){
    const building=buildings.find(b=>b.id===d.id)!
    assert.equal(building.levels,d.floors)
    assert.equal(building.h,d.h)
  }
  assert.equal(world.hit(p.x,p.z,1.41),null)
  const nav=new Navigator(world),g=new Game(world)
  nav.setParking(g.crowd.parked)
  assert.equal(nav.clear(p,{x:seven.p[0],z:seven.p[1]+1.59},.62,true),true)
  for(const {pt,yaw,paint} of sevenBays){
    assert.equal(g.crowd.parked.some(v=>dist(pt,v)<.04),!!paint)
    for(const step of [-1.38,0,1.38]){
      const v=move(pt,yaw,step)
      assert.equal(world.hit(v.x,v.z,1.21),null)
    }
  }
})
test('the two sets of lanes follow the water masks and keep the deck clear of lamps and ladders',()=>{
  for(const p of pools){
    assert.ok(water.includes(p.outline))
    assert.ok(p.outline.every(q=>inPoly(...q,poolApron)))
    for(let n=0;n<p.lanes;n++){
      const v=p.lane(n),a=p.spot(0,v),b=p.spot(p.length,v)
      assert.ok(Math.abs(dist(a,b)-p.length)<.00001)
      for(const t of [.01,.5,.99]){
        const q=p.pt(p.length*t,v)
        assert.equal(world.hit(...q,.23)?.tag,'水池')
        assert.equal(padY(...q),padY(p.x,p.z))
      }
    }
    for(const u of ladderPositions(p))for(const side of [-1,1])
      assert.equal(world.hit(...p.pt(u,side*(p.half+.38)),.095)?.tag,'泳池扶梯')
  }
  for(const {x,z} of poolLights){
    assert.ok(!world.nearRoad(x,z,.13))
    assert.equal(world.hit(x,z,.1)?.tag,'泳池照明')
  }
  assert.equal(world.ceiling(longPool.x,longPool.z,4.4,23),Infinity)
  for(const u of ribs)for(const s of [-1,1]){
    const q=trainingPool.pt(u,canopy.span*s)
    assert.equal(world.hit(...q,.1)?.tag,'泳棚立柱')
  }
  for(const v of [-8,0,8]){
    const q=trainingPool.pt(.83,v)
    const clear=world.ceiling(...q,4.4,21)-padY(...q)
    assert.ok(clear>4&&clear<arch(v))
  }
})
test('pedestrian routes enter the gates both ways, past the posts and the starting blocks',()=>{
  const nav=new Navigator(world)
  for(const [left,right] of poolGates){
    const x=(left+right)/2,z=poolFence(x)
    assert.equal(world.hit(x,z,.77),null)
    assert.equal(world.hit(x,z,.38,padY(x,z)+.825)?.tag,'泳池门楣')
  }
  for(const goal of [{x:193.15,z:-19},{x:248.3,z:-5},{x:248.3,z:-22}]){
    for(const [a,b] of [[PLACES[37],goal],[goal,PLACES[37]]]){
      const route=nav.path(a,b)
      assert.ok(dist(route.at(-1)!,b)<.01)
      for(let i=1;i<route.length;i++)assert.ok(nav.clear(route[i-1],route[i],.384))
    }
  }
})
test('a walker can use every step to and from the south roof at 30 and 60 Hz',()=>{
  const g=new Game(world)
  const a=longPool.spot(steps.u,steps.start-1.1),b=longPool.spot(steps.u,2.227)
  for(const dt of [1/30,1/60]){
    g.travel(a,heading(a,b),true)
    for(const target of [b,a]){
      const levels=new Set<number>()
      for(let i=0;i<360&&dist(g.p,target)>.11;i++){
        const last=g.p.y
        g.tick(dt,{...neutral(heading(g.p,target)),forward:Math.min(1,dist(g.p,target)*1.985)})
        const {x,y,z}=g.p,h=y-padY(x,z)
        assert.ok(Math.abs(y-last)<.17)
        if(h>deckY+.005)levels.add(Math.round(h*1000))
        if(h<3)assert.ok(Math.abs(h-poolWalk(x,z))<.01)
      }
      assert.ok(dist(g.p,target)<.114)
      assert.equal(levels.size,steps.count)
    }
  }
})
