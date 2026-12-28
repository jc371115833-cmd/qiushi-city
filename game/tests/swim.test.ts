import test from 'node:test'
import assert from 'node:assert/strict'
import {heatNames,SwimMeet,swimTimes,type Heat} from '../src/activities/sports/swim'
import {Campus} from '../src/world/campus'
import {PLACES} from '../src/world/places'
import {Game} from '../src/game'
import {dist} from '../src/math'
import {neutral} from '../src/state'

const world=new Campus()
function swim(heat:Heat,style:'hold'|'pulse'|'mash'|'idle',fps=60){
  const r=new SwimMeet(heat,()=>{})
  r.step(1/fps,{...neutral(),jump:true})
  for(let i=0;i<fps*80&&!r.end;i++){
    const tap=style==='pulse'?r.sweet&&r.next<=0:style==='mash'&&i%7===0
    r.step(1/fps,{...neutral(),jump:tap,brake:style==='hold'||tap})
  }
  assert.ok(r.end)
  return r
}
test('holding the stroke button finishes both lengths, timing beats mashing at 30, 60 and 120 Hz',()=>{
  for(const heat of heatNames){
    const times=[]
    for(const rate of [30,60,120]){
      const held=swim(heat,'hold',rate),pulse=swim(heat,'pulse',rate),mash=swim(heat,'mash',rate)
      assert.ok(held.finished)
      assert.ok(pulse.finished&&pulse.rank===1&&pulse.perfect>14)
      assert.ok(pulse.time<held.time-3&&pulse.time<mash.time-2)
      assert.equal(pulse.longest,pulse.strokes)
      times.push(pulse.time)
    }
    assert.ok(Math.max(...times)-Math.min(...times)<.066)
  }
})
test('a passive lap times out, and a paused countdown or heat cannot progress',()=>{
  const idle=swim('sprint','idle')
  assert.equal(idle.finished,false)
  assert.equal(idle.credit(swimTimes(null)),0)
  const r=new SwimMeet('practice',()=>{})
  r.start();r.pause(true)
  r.step(1,{...neutral(),jump:true})
  assert.equal(r.countdown,2.4)
  r.pause(false)
  for(let i=0;i<300;i++)r.step(1/60,{...neutral(),brake:true})
  r.pause(true)
  const previous=[r.distance,r.beat,r.elapsed,r.strokes]
  for(let i=0;i<148;i++)r.step(1/30,{...neutral(),brake:true,jump:i%7===0})
  assert.deepEqual([r.distance,r.beat,r.elapsed,r.strokes],previous)
})
test('a swim is local. It locks travel, awards exactly once, and leaves the player on the same dry spot',()=>{
  const g=new Game(world),q=PLACES[37]
  assert.equal(g.beginSwim(0),false)
  g.travel(q,q.yaw)
  g.tick(1/60,neutral())
  assert.equal(g.action()?.kind,'swim')
  const before=g.journal.score
  g.interact()
  const run=g.swim!
  assert.equal(run.heat,'sprint')
  assert.equal(g.travel(PLACES[0]),false)
  assert.equal(g.action(),null)
  run.start()
  assert.equal(g.beginSwim(1),false)
  for(let i=0;i<3000&&!run.end;i++)g.tick(1/60,{...neutral(),brake:true})
  assert.ok(run.finished&&run.paid>0&&run.record)
  assert.equal(g.journal.swimBest.sprint,run.time)
  assert.equal(g.journal.swimBest.practice,0)
  for(let i=0;i<10;i++)g.tick(1/30,{...neutral(),jump:true})
  assert.equal(g.journal.score,before+run.paid)
  assert.equal(g.beginSwim(1),true)
  g.swim!.start()
  g.rescue()
  assert.equal(g.swim,null)
  assert.ok(dist(g.p,q)<.1)
  assert.equal(g.lockedIn,false)
  assert.equal(g.journal.swimBest.practice,0)
  g.interact()
  assert.ok(g.travel(PLACES[0],0,true))
  assert.equal(g.swim,null)
  assert.ok(dist(g.p,PLACES[0])<.1)
})
test('scores are independent, valid times survive a slower attempt, draws never credit another record',()=>{
  const times=swimTimes(null),first=swim('sprint','pulse'),warm=swim('practice','hold')
  assert.ok(first.credit(times)>0)
  assert.equal(first.credit(times),0)
  assert.ok(warm.credit(times)>0)
  const baseline={...times},slow=swim('sprint','hold'),tie=swim('practice','hold')
  slow.credit(times);tie.credit(times)
  assert.equal(slow.record,false);assert.equal(tie.record,false)
  assert.deepEqual(times,baseline)
})
