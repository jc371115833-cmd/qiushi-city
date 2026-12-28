import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {Game} from '../src/game'
import {Campus,benchSites} from '../src/world/campus'
import {JUMP_PADS,PLACES} from '../src/world/places'
import {abovePad} from '../src/world/grades'
import {groundY} from '../src/world/relief'
import {move,vec} from '../src/math'
import {spawnPlayer,neutral} from '../src/state'

const world=new Campus()

test('abandoning a gliding run returns to solid ground without earning wings',()=>{
  const g=new Game(world),p=g.p
  assert.ok(g.start('flight'))
  const {x,z}=p
  for(let i=0;i<180;i++)g.tick(1/60,neutral())
  assert.ok(p.gliding&&abovePad(p)>40&&p.z>z)
  g.abort()
  assert.ok(!g.active&&!g.unlockedFlight&&!p.gliding&&p.grounded)
  assert.deepEqual([p.x,p.z,p.y,g.currentSpeed],[x,z,groundY(x,z),0])
  assert.ok(!g.events.some(e=>e.type==='result'))
})

test('fast travel accepts a new jump and re-arms a launch pad immediately',()=>{
  const g=new Game(world)
  g.tick(1/60,{...neutral(),jump:true})
  assert.ok(!g.p.grounded)
  assert.ok(g.travel(PLACES[1]))
  g.tick(1/60,{...neutral(),jump:true})
  assert.ok(!g.p.grounded&&g.p.vy>0)
  g.options.stunts=true
  for(const pad of JUMP_PADS.slice(0,2)){
    assert.ok(g.travel(vec(pad)))
    g.tick(1/60,neutral())
    assert.ok(!g.p.grounded&&g.p.vy>15)
  }
})

test('dancing from a park bench uses the same clear exit as standing up',()=>{
  const g=new Game(world),b=benchSites[2]
  const sit=()=>{
    g.travel(move(b,b.yaw,1.4))
    g.interact()
    assert.equal(g.p.action,'bench')
  }
  sit();g.interact()
  const {x,y,z}=g.p
  assert.equal(world.hit(x,z,.32),null)
  sit();g.emote()
  assert.equal(g.p.action,'dance')
  assert.deepEqual([g.p.x,g.p.y,g.p.z],[x,y,z])
})

test('title puts the entrance scooter back in the parking index before re-entry',()=>{
  const g=new Game(world),scooter=g.crowd.parked[0],slot={...scooter}
  const crossing=()=>g.nav.clear({x:slot.x-.45,z:slot.z},{x:slot.x+.45,z:slot.z},.31,true)
  const count=g.crowd.parked.length
  assert.equal(crossing(),false)
  g.begin();g.toggleRide()
  assert.equal(g.p.ride,scooter)
  assert.equal(crossing(),true)
  for(let i=0;i<120;i++)g.tick(1/60,{...neutral(),forward:1})
  assert.ok(Math.abs(scooter.z-slot.z)>1)
  assert.ok(g.start('race'))
  assert.ok(g.crowd.parked.some(v=>v.temporary))
  g.journal.outfit=3
  g.returnToTitle()
  assert.equal(g.active,null)
  assert.equal(g.crowd.parked.length,count)
  assert.equal(g.crowd.parked[0],scooter)
  assert.equal(scooter.z,slot.z)
  assert.equal(crossing(),false)
  assert.deepEqual(g.p,spawnPlayer())
  assert.deepEqual(g.route,[])
  assert.deepEqual(g.events,[])
  g.begin();g.toggleRide()
  assert.equal(g.p.ride,scooter)
  assert.equal(g.journal.outfit,3)
})

test('leaving a climb, stairs, a pursuit or a loaned forklift clears their temporary state',()=>{
  const g=new Game(world)
  g.hike.guide=true;g.hike.elapsed=2;g.tower.begin(g.p)
  g.heat=55;g.spray=1;g.teaSeconds=5;g.remainingMeal=7
  g.waypoint={x:2,z:4,label:'正大门'}
  g.returnToTitle()
  assert.ok(!g.hike.guide&&!g.hike.running&&!g.tower.guiding&&!g.heat&&!g.spray)
  assert.ok(!g.teaActive&&!g.mealActive&&!g.waypoint)
  assert.ok(g.start('cargo'))
  assert.equal(g.p.ride?.kind,'fork')
  g.returnToTitle()
  assert.ok(!g.p.ride&&!g.active&&!g.crowd.parked.some(v=>v.temporary))
  g.returnToTitle()
  assert.deepEqual(g.p,spawnPlayer())
})
