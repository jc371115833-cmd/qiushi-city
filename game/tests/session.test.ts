import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {Game} from '../src/game'
import {Campus} from '../src/world/campus'
import {spawnPlayer,neutral} from '../src/state'

const world=new Campus()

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
