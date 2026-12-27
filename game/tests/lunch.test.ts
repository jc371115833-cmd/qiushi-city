import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {Game} from '../src/game'
import {Campus} from '../src/world/campus'
import {LunchRound,LUNCH_TARGET} from '../src/activities/dining/lunch'
import {neutral} from '../src/state'
import {PLACES} from '../src/world/places'

test('lunch orders grow, mistakes cost time and the round cannot be replayed for extra points',()=>{
  const r=new LunchRound()
  r.start(732)
  assert.equal(r.serve((r.tickets[0][0]+1)%4),'mistake')
  assert.equal(r.remaining,22.5)
  for(let n=0;n<14;n++){
    assert.equal(r.tickets[0].length,n<2?2:n<6?3:n<12?4:5)
    for(const id of r.tickets[0])r.serve(id)
    assert.equal(r.served,n+1)
    assert.equal(r.slot,0)
  }
  const score=r.prize
  assert.ok(r.tick(24));assert.ok(!r.tick(1))
  assert.equal(r.serve(0),'ignore');assert.equal(r.prize,score)
})
test('from map travel the canteen is just ahead, the counter offers lunch',()=>{
  const g=new Game(new Campus())
  const c=PLACES[12]
  g.travel(c,c.yaw)
  for(let i=0;i<290;i++)g.tick(1/60,{...neutral(c.yaw),forward:1})
  assert.equal(g.action()?.kind,'lunch')
  g.interact();assert.ok(g.events.find(e=>e.type==='lunch'))
})
test('the cafeteria bell cannot reach props through concrete',()=>{
  const g=new Game(new Campus())
  const b=g.park.things.find(q=>q.kind==='box')!
  g.journal.lunchBest=LUNCH_TARGET;g.soundwave=true
  g.summon('scooter',true,{x:-23,z:-19})
  g.world.solid([[-25,-23],[-21,-23],[-21,-22],[-25,-22]],4,'临时墙')
  g.horn()
  assert.equal(b.knocked,false)
  assert.equal(g.echo,3.5)
})
