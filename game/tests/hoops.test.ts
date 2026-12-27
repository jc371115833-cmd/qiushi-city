import {test} from 'node:test'
import {strict as assert} from 'node:assert'
import {Campus} from '../src/world/campus'
import {Game} from '../src/game'
import {neutral} from '../src/state'
import {PLACES} from '../src/world/places'
import {COURTS,HALF_COURTS,Hoops,nearCourt,type Hoop} from '../src/activities/sports/hoops'
import {dist} from '../src/math'
const world=new Campus()
function play(hoop:Hoop,game?:Game,miss=false){
  const r=game?.hoops??new Hoops(hoop,()=>{})
  const events:string[]=[]
  let last=-1
  for(let n=0;n<3000&&!r.end;n++){
    if(r.index!==last){
      last=r.index
      assert.equal(world.hit(r.player.x,r.player.z,.38),null)
      assert.ok(dist(hoop,r.player)>2.5)
    }
    const ctrl=neutral(r.player.yaw)
    if(r.waiting){
      const aiming=!miss&&r.meter<r.shot.power
      ctrl.aim=aiming;ctrl.release=!aiming
    }
    if(game)game.tick(1/60,ctrl)
    else r.step(1/60,ctrl)
    assert.ok(Number.isFinite(r.ball.y)&&r.ball.y>=.1849)
    if(r.feedback)events.push(r.feedback)
  }
  assert.ok(r.end)
  return {r,events}
}
test('all 28 rims can be reached from every shot spot at full score',()=>{
  assert.equal(HALF_COURTS.length,28)
  for(const [i,h] of HALF_COURTS.entries()){
    const c=COURTS[h.id]
    assert.equal(nearCourt({x:c.x,z:c.z+1.6*h.side}),i)
    const {r,events}=play(h)
    assert.deepEqual(r.results,[2,2,3,3,3,3,4])
    assert.ok(events.includes('空心入网'))
    assert.equal(r.score,20)
  }
})
test('a shot that falls short never adds points after a bounce',()=>{
  const {r,events}=play(HALF_COURTS[0],undefined,true)
  assert.equal(r.score,0)
  assert.ok(events.includes('力道不足'))
  assert.equal(r.results.length,7)
})
test('one reward per finished round, shoe unlock, retry, safe exit and double jump',()=>{
  const g=new Game(world)
  g.travel(PLACES[26])
  assert.equal(g.action()?.kind,'hoops')
  g.interact()
  assert.ok(g.hoops)
  const hoop=g.hoops.hoop
  const {r}=play(hoop,g)
  assert.ok(r.justUnlocked&&g.spring&&r.record&&r.paid>0)
  assert.equal(g.journal.hoopsBest,20)
  const before=g.journal.score
  for(let i=0;i<40;i++)g.tick(1/60,neutral(0))
  assert.equal(g.journal.score,before)
  assert.equal(g.travel(PLACES[4]),false)
  g.beginCourt(HALF_COURTS.indexOf(hoop))
  g.tick(1/60,{...neutral(0),aim:true})
  assert.equal(g.hoops.phase,'charge')
  g.hoops.cancelCharge();assert.equal(g.hoops.meter,0)
  g.interact();assert.equal(g.hoops,null)
  g.tick(1/60,{...neutral(0),jump:true})
  for(let i=0;i<15;i++)g.tick(1/60,neutral(0))
  g.tick(1/60,{...neutral(0),jump:true})
  assert.ok(g.p.vy>7)
  for(let i=0;i<8;i++)g.tick(1/60,neutral(0))
  const vy=g.p.vy;g.tick(1/60,{...neutral(0),jump:true});assert.ok(g.p.vy<vy)
})
