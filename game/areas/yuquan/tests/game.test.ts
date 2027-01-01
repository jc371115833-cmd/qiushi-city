import {abovePad} from '../src/world/grades'
import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {Campus,buildings,roads,benchSites,rampGround} from '../src/world/campus'
import {Game} from '../src/game'
import {JOBS,rideOrder} from '../src/content'
import {JUMP_PADS,RAMPS,CATS,SEALS,PHOTOS,PLACES,LIMIT} from '../src/world/places'
import {Navigator} from '../src/navigation/navigation'
import {dist,vec,xy,move,PI,rng} from '../src/math'
import {neutral,type Controls} from '../src/state'
import {Driver} from './driver'
const world=new Campus()
function play(g:Game,t:number,c:Partial<Controls>={}){
  for(let i=0;i<Math.round(t*60);i++)g.tick(1/60,{...neutral(g.p.yaw),...c,jump:!!c.jump&&i===0,release:!!c.release&&i===0})
}
test('landmarks, collectible centres, cat locations, launch pads and errands are reachable',()=>{
  const nav=new Navigator(world)
  assert.ok(buildings.length>=179&&roads.length>=239)
  const points=[...PLACES,...JOBS,...CATS,...SEALS.map(vec),...JUMP_PADS.map(vec),...JOBS.flatMap(j=>j.goals.filter(q=>q.kind!=='air'))]
  for(const pt of points){
    const end=nav.path(PLACES[0],pt).at(-1)!
    assert.ok(!world.hit(pt.x,pt.z,.52),JSON.stringify(pt))
    assert.ok(dist(end,pt)<.1,JSON.stringify(pt))
  }
})
test('fast travel puts a pedestrian on clear ground, including inside a building selection',()=>{
  const g=new Game(world),random=rng(215)
  for(let i=0;i<175;i++){
    const spot=xy(LIMIT.left+random()*(LIMIT.right-LIMIT.left),LIMIT.front+random()*(LIMIT.back-LIMIT.front))
    assert.ok(g.travel(spot))
    assert.equal(world.hit(g.p.x,g.p.z,.46),null)
    assert.equal(rampGround(g.p.x,g.p.z),null)
  }
  for(const t of [...JOBS,...PLACES]){
    g.travel(t);assert.ok(dist(g.p,t)<.35)
  }
})
test('fast travel updates the location before the next frame without granting progress twice',()=>{
  const g=new Game(world)
  for(const [i,p] of PLACES.entries()){
    const score=g.journal.score
    assert.ok(g.travel(p,p.yaw))
    assert.equal(g.place,i,p.name)
    assert.equal(g.journal.score,score)
    g.tick(1/60,neutral(p.yaw))
    assert.ok(g.journal.places.includes(i))
    assert.ok(g.journal.score>=score)
    const once=g.journal.score
    g.travel(p,p.yaw)
    g.tick(1/60,neutral(p.yaw))
    assert.equal(g.journal.score,once,p.name)
  }
})
test('the spawn scooter clears the stone gate on throttle alone',()=>{
  const g=new Game(world)
  g.begin()
  assert.equal(g.action()?.kind,'car')
  g.toggleRide()
  assert.equal(g.p.ride?.kind,'scooter')
  play(g,2.58,{forward:1})
  assert.ok(g.p.z<-5)
  assert.equal(g.heat,0)
  assert.equal(g.introTime,0)
  g.toggleRide();assert.equal(g.p.ride,null)
  assert.equal(world.hit(g.p.x,g.p.z,.32),null)
})
test('首次试驾立即记入车库，换车中止委托也能保留短途里程',()=>{
  const g=new Game(world)
  g.begin()
  g.events.length=0
  g.toggleRide()
  assert.deepEqual(g.journal.rides,['scooter'])
  assert.ok(g.events.some(e=>e.type==='save'),'短途试驾可能早于下一次定时存档结束')
  play(g,1.9,{forward:1})
  g.events.length=0
  assert.ok(g.start('race'))
  g.abort()
  assert.deepEqual(g.journal.rides,['scooter','board'])
  assert.ok(g.journal.km>.002)
  assert.ok(g.events.some(e=>e.type==='save'),'委托的第一辆长板也应计入试驾')
  g.events.length=0
  g.summon('board',true)
  assert.ok(!g.events.some(e=>e.type==='save'),'再次使用同车型不重复写盘')
})
test('从玉泉标题或旅行到达时，只提示实际到达的地标，旧档重返仍有提示',()=>{
  for(const landing of [0,4,8]){
    const g=new Game(world)
    for(let visit=0;visit<2;visit++){
      g.begin(landing)
      play(g,0.2)
      assert.equal(g.place,landing)
      assert.deepEqual(g.events.filter(e=>e.type==='place').map(e=>e.placeId),[landing])
      if(landing)assert.equal(g.introTime,0)
      g.returnToTitle()
    }
  }
})
test('body sweep blocks gate jambs at sprint and boost speeds',()=>{
  for(const vehicle of [false,true]){
    const g=new Game(world)
    g.travel({x:7.75,z:22},0)
    if(vehicle)g.summon('coupe')
    play(g,3.7,{forward:1,fast:true})
    assert.ok(g.p.z>4.7)
    assert.ok(Number.isFinite(g.p.speed))
  }
})
test('a longboard jump has a single impulse, landing and record',()=>{
  const g=new Game(world)
  g.summon('board',true,xy(190,-138),PI/2)
  play(g,.87,{forward:1})
  play(g,.22,{jump:true,forward:1})
  assert.ok(abovePad(g.p)>.7&&!g.p.grounded)
  play(g,1.2,{forward:1})
  assert.ok(g.p.grounded)
  assert.ok(g.journal.longJump>3.2)
  assert.equal(g.journal.jumps,1)
})
test('ramp, spring pad, paper wings and return to earth',()=>{
  const g=new Game(world),r=RAMPS[0]
  g.options.stunts=true
  g.summon('scooter',true,move(r,r.yaw,-16),r.yaw)
  play(g,2.48,{forward:1})
  assert.ok(abovePad(g.p)>1.5,'ramp did not give enough height')
  g.toggleWings();assert.ok(g.p.gliding)
  g.toggleWings();play(g,2.25)
  assert.ok(g.p.grounded)
  g.travel(vec(JUMP_PADS[2]))
  play(g,.84)
  assert.ok(abovePad(g.p)>8.3,'spring pad did not launch')
  g.toggleWings();assert.ok(g.p.gliding)
  g.rescue();assert.ok(g.p.grounded&&!g.p.gliding)
})
test('paper planes fly, hit boxes and disappear',()=>{
  const g=new Game(world),box=g.park.things.find(t=>t.kind==='box')!
  const origin=move(box,0,-5.9)
  g.travel(origin,0)
  play(g,.55,{pitch:.48,release:true,yaw:0})
  assert.ok(g.park.things.some(s=>s.kind==='box'&&s.knocked&&dist(s.home,box.home)<1.25))
  assert.ok(g.heat>0&&g.chain>0)
  play(g,7)
  assert.equal(g.park.planes.length,0)
})
test('on-foot interactions work on a bench, with a student and at the second teaching hall',()=>{
  const g=new Game(world),bench=benchSites[2]
  g.travel(move(bench,bench.yaw,1.4))
  assert.equal(g.action()?.kind,'bench')
  g.interact();assert.equal(g.p.action,'bench')
  g.interact();assert.equal(g.p.action,'none')
  const peer=g.crowd.peers.find(n=>!n.npc&&n.route.length>8)!
  g.travel(peer);g.interact();assert.ok(g.events.some(e=>e.type==='talk'))
  g.travel(PLACES[3]);assert.equal(g.action()?.kind,'bell');g.interact();assert.ok(g.heat>0)
})
test('task locking, failure, immediate retry and cancellation clean up state',()=>{
  const g=new Game(world)
  assert.equal(g.start('finale'),false)
  assert.ok(g.start('race'))
  const r=g.p.ride
  g.toggleRide();g.toggleWings()
  assert.equal(g.summon('scooter'),false)
  assert.equal(g.travel(PLACES[0]),false)
  assert.equal(g.p.ride,r)
  play(g,51)
  assert.equal(g.active,null)
  assert.ok(g.events.find(e=>e.type==='result'&&!e.result.win))
  assert.equal(g.progress,0)
  assert.ok(g.start('race'))
  g.abort()
  assert.equal(g.route.length,0)
  assert.equal(g.active,null)
  assert.equal(g.overrideHour,null)
  assert.ok(g.travel(PLACES[4]))
})
test('a stopped rider can be caught, while sandbox immunity still allows the chase challenge',()=>{
  const g=new Game(world)
  g.summon('bike',true,xy(169,-161))
  g.horn();assert.equal(g.heat,0);g.horn()
  play(g,12)
  assert.equal(g.heatLevel,0)
  assert.equal(g.crowd.police.length,0)
  assert.ok(g.events.some(e=>e.type==='toast'&&e.title.includes('安全讲座')))
  g.friendly=true
  g.summon('coupe');g.horn();g.horn()
  assert.equal(g.heat,0)
  g.start('escape')
  play(g,6.3,{forward:1})
  assert.ok(g.heat>0)
  g.abort();assert.equal(g.heat,0)
})
test('all collectible counters are idempotent and score only once',()=>{
  const g=new Game(world)
  function visit(){
    for(const pt of PLACES){g.travel(pt);play(g,.14)}
    for(let i=0;i<PHOTOS.length;i++)g.photograph(i)
    for(const pt of SEALS){g.travel(vec(pt));play(g,.14)}
    for(const cat of CATS){g.travel(move(cat,PI,.6));g.interact()}
  }
  visit()
  const j=g.journal
  assert.ok(PLACES.length>=42);assert.equal(j.places.length,PLACES.length);assert.equal(j.photos.length,PHOTOS.length)
  assert.equal(j.seals.length,30);assert.equal(j.cats.length,8)
  const score=j.score;visit();assert.equal(j.score,score)
})
test('all eight rides can be driven and switched without adding unbounded parked instances',()=>{
  const g=new Game(world),before=g.crowd.parked.length
  assert.equal(g.summon('patrol'),false)
  for(let i=0;i<2;i++)for(const kind of rideOrder){
    assert.ok(g.summon(kind,true,xy(190,-150),PI/2))
    play(g,1.32,{forward:1})
    assert.ok(g.p.x>192)
    assert.equal(g.crowd.parked.length,before+1)
    g.toggleRide()
  }
  assert.equal(g.journal.rides.length,8)
})
// These runs supply steering and throttle without writing to the player's position,
// task index, elapsed time or checkpoints. Camera frustum checks run in the browser.
for(const job of JOBS){
  test('complete '+job.title+' through simulation inputs',()=>{
    const g=new Game(world)
    if(job.id==='finale')for(const task of JOBS.slice(0,5))g.journal.jobs[task.id]={time:44,count:1,medal:2,best:44}
    const driver=new Driver(g,true)
    const r=driver.run(job.id)
    assert.ok(r&&r.win,driver.logs.slice(-8).join('\n'))
    assert.ok(g.journal.jobs[job.id]!.count===1)
    assert.equal(g.active,null)
    assert.ok(g.journal.score>=job.prize)
    if(job.id==='finale'){
      assert.ok(g.fireworks>0&&g.overrideHour!>19)
      assert.ok(g.journal.achievements.includes('毕业快乐'))
    }
    if(job.id==='race')assert.ok(g.journal.lap.length>125)
    if(job.id==='escape')assert.ok(g.journal.escaped>0&&g.heat===0)
    if(job.id==='flight')assert.ok(g.unlockedFlight)
    if(job.id==='cats')assert.equal(g.journal.buddy,0)
    if(job.id==='photo')assert.deepEqual(g.journal.photos,[3,1,0])
    if(job.id==='football')assert.equal(g.journal.goals,3)
  })
}
test('all activities can run consecutively with retained records',()=>{
  const g=new Game(world)
  for(const job of JOBS){
    const driver=new Driver(g,true)
    const r=driver.run(job.id)
    assert.ok(r?.win,job.title+' '+driver.logs.slice(-8).join('\n'))
  }
  assert.equal(g.progress,JOBS.length-1)
  assert.ok(g.journal.jobs.finale)
  assert.equal(g.journal.lap.length>130,true)
  assert.equal(g.crowd.parked.filter(r=>r.temporary).length<=1,true)
})
