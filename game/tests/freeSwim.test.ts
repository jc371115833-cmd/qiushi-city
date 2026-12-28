import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera} from 'three'
import {Campus} from '../src/world/campus'
import {Game} from '../src/game'
import {heatNames,SwimMeet} from '../src/activities/sports/swim'
import {poolAt,poolExit} from '../src/activities/sports/freeSwim'
import {swimShot} from '../src/client/swimCamera'
import {heading,dist,PI} from '../src/math'
import {neutral} from '../src/state'
import {pools,deckY,ladderPositions} from '../src/world/sports/swimming'
import {abovePad,padY} from '../src/world/grades'
import {PLACES} from '../src/world/places'

const w=new Campus()
test('jumping into either pool switches to free swim and exits at an accessible ladder',()=>{
  for(const [i,b] of pools.entries()){
    const g=new Game(w),p=g.p,start=b.spot(b.length/2,-11.186),yaw=heading(start,b)
    g.travel(start,yaw)
    for(let n=0;n<65;n++)g.tick(1/60,{...neutral(yaw),forward:n>1?1:0,jump:n===7})
    assert.equal(g.swim?.phase,'free')
    const f=g.swim!.free!,score=g.journal.score
    assert.equal(poolAt(f.position),i)
    assert.equal(g.travel(PLACES[0]),false)
    for(let n=0;n<587;n++)g.tick(1/60,{...neutral(yaw),brake:true})
    assert.ok(f.distance>14)
    const exit=poolExit(w,b,f.position)
    g.interact()
    assert.equal(g.swim,null)
    assert.ok(dist(p,exit)<.005)
    assert.ok(!w.hit(p.x,p.z,.42))
    assert.ok(Math.abs(abovePad(p)-deckY)<.001)
    assert.equal(poolAt(p),-1)
    const {u}=b.toLocal(p.x,p.z)
    assert.ok(ladderPositions(b).some(v=>Math.abs(v-u)<1))
    assert.equal(g.journal.score,score)
    assert.deepEqual(g.journal.swimBest,{sprint:0,practice:0})
  }
})
test('leaving by either far ladder does not discover a place across the fence',()=>{
  for(const i of [0,1]){
    const g=new Game(w)
    g.travel(PLACES[37])
    const wait=()=>{for(let n=0;n<87;n++)g.tick(1/60,neutral())}
    wait()
    const {score,places}=g.journal,visited=[...places]
    assert.ok(visited.includes(37))
    assert.ok(g.beginSwim(i))
    g.swim!.roam()
    g.leaveSwim()
    wait()
    assert.equal(g.place,37)
    assert.equal(g.journal.score,score)
    assert.deepEqual(g.journal.places,visited)
  }
})
test('free swim steers, turns and dives but never credits a heat or leaves the pool',()=>{
  const camera=new PerspectiveCamera(55,1.6,.03,900)
  for(const k of heatNames){
    const r=new SwimMeet(k,()=>{}),b=r.pool
    r.roam()
    const f=r.free!
    r.start()
    let turn=0,dip=0
    for(let n=0;n<60*56;n++){
      const inputs={...neutral(),x:n<43?1:0,brake:true,fast:true}
      r.step(1/60,inputs)
      if(f.turn)turn++
      else if(f.dive>.3)dip++
      assert.equal(poolAt(f.position),pools.indexOf(b))
      assert.ok(Math.abs(f.x)<b.half-1.2&&f.z>1.2&&f.z<b.length-1.2)
      if(n%12===0)for(const high of [false,true]){
        r.sideView=high;swimShot(camera,r)
        const {x,y,z}=camera.position
        assert.equal(w.hit(x,z,.104,y-.077,.169),null,'free camera intersects '+JSON.stringify({x,y,z}))
      }
    }
    assert.ok(f.distance>90&&turn>0&&dip>0)
    assert.equal(r.phase,'free')
    assert.equal(r.credit({practice:0,sprint:0}),0)
    r.pause(true)
    const at=f.position
    r.step(.1,{...neutral(),brake:true})
    assert.ok(dist(f.position,at)<.00001)
  }
})
test('vehicles and active jobs remain playable after landing on the water',()=>{
  for(const ride of [false,true]){
    const g=new Game(w),p=g.p
    if(ride)g.summon('board',true)
    else{g.start('photo');g.active!.countdown=0;g.toggleRide()}
    const b=pools[0]
    Object.assign(p,{x:b.x,z:b.z,y:padY(b.x,b.z)+.649,yaw:PI,vy:-3,grounded:false})
    for(let i=0;i<12;i++)g.tick(1/60,neutral())
    assert.equal(g.swim,null)
    assert.equal(poolAt(p),-1)
    assert.equal(!!p.ride,ride)
    assert.ok(!w.hit(p.x,p.z,.346))
    if(p.ride)assert.ok(dist(p,p.ride)<.01)
    else assert.ok(g.active?.job.id==='photo'&&g.active.elapsed>0)
  }
})
