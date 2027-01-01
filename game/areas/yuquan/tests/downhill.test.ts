import test from 'node:test'
import assert from 'node:assert/strict'
import {Campus} from '../src/world/campus'
import {coursePoint,courseLength,Downhill,slopeDrop,totalPages,onCourse,descentStart,pages,PAGE_TARGET} from '../src/activities/sports/downhill'
import {parseHillChallenge,hillComparison,type HillChallenge} from '../src/activities/sports/downhillChallenge'
import {hillInvite} from '../src/ui/media/downhillInvite'
import {jobFor} from '../src/content'
import {Game} from '../src/game'
import {groundY} from '../src/world/relief'
import {neutral,type Result,spawnPlayer} from '../src/state'
import {dist} from '../src/math'
const w=new Campus()
function run(g:Game,ability:0|1|2,target?:HillChallenge){
  assert.equal(g.start('downhill',target),true)
  assert.ok(dist(g.p,descentStart)<.01)
  assert.equal(g.p.ride?.kind,'board')
  let result:Result|undefined
  for(let i=0;i<4500&&g.active;i++){
    const b=g.active.descent!,c=neutral()
    if(ability>0)c.x=b.next?.side??0
    if(ability===2)c.jump=b.cue&&b.eta<.5
    g.tick(1/60,c)
    for(const e of g.events)if(e.type==='result')result=e.result
    g.events.length=0
  }
  assert.ok(!g.active&&result?.hill)
  assert.ok(g.p.grounded&&g.p.speed===0&&g.p.boost===100)
  assert.ok(dist(g.p,coursePoint(courseLength))<.01)
  return result
}
test('three lines clear the library, flagstones, pond, trees and gate all the way to the finish',()=>{
  assert.ok(courseLength>532&&courseLength<537)
  assert.ok(slopeDrop>10.5&&slopeDrop<13)
  for(let d=0;d<=courseLength;d+=.193)for(const s of [-1,-.5,0,.5,1]){
    const p=coursePoint(d,s)
    assert.ok(!w.hit(p.x,p.z,.51),d+'m offset '+s)
    assert.ok(onCourse(p))
  }
  assert.equal(onCourse({x:300,z:0}),false)
  for(const p of pages)assert.ok(p.spread>1.38||!p.side)
})
test('longboard challenge can be found at the library, restarted mid-jump and left safely',()=>{
  const g=new Game(w)
  g.travel(jobFor('downhill'))
  assert.equal(g.action()?.kind,'offer')
  g.start('downhill')
  g.active!.countdown=0
  g.tick(1/60,{...neutral(),jump:true})
  assert.ok(!g.p.grounded)
  assert.ok(!g.summon('scooter'))
  g.rescue()
  assert.ok(g.p.grounded&&g.active?.countdown&&g.active.descent?.d===0)
  g.active.countdown=0
  g.tick(1/60,{...neutral(),jump:true})
  g.abort()
  assert.equal(g.p.y,groundY(g.p.x,g.p.z))
  assert.equal(g.p.speed,0)
  assert.equal(g.p.boost,100)
  assert.ok(g.p.grounded&&!g.lockedIn&&g.active===null)
})
test('following the road alone fails, steering wins, aerial catches earn gold, best trace stays intact',()=>{
  const g=new Game(w)
  const passenger=run(g,0)
  assert.equal(passenger.win,false)
  assert.equal(passenger.hill?.pages,5)
  assert.ok(!g.journal.jobs.downhill)
  const bronze=run(g,1)
  assert.ok(bronze.win&&bronze.first&&bronze.best)
  assert.equal(bronze.medal,2)
  assert.equal(bronze.hill?.pages,13)
  assert.deepEqual(bronze.hill?.missed,pages.filter(p=>p.jump).map(p=>p.index))
  const gold=run(g,2)
  assert.equal(gold.hill?.pages,totalPages)
  assert.equal(gold.hill?.chain,totalPages)
  assert.equal(gold.medal,3)
  assert.equal(gold.hill?.missed.length,0)
  assert.ok(gold.time<bronze.time&&gold.best&&!gold.first)
  const record=g.journal.hillLap
  assert.ok(record.length>=460&&record.every(frame=>frame.length===4&&frame.every(Number.isFinite)))
  const again=run(g,1)
  assert.ok(!again.best)
  assert.equal(record,g.journal.hillLap)
  assert.equal(g.journal.hillPages,17)
  assert.deepEqual(g.journal.seals,[])
  assert.equal(g.progress,1)
})
test('steering with a short human delay catches all pages across step sizes',()=>{
  for(const hz of [30,60,120]){
    const b=new Downhill(),p=spawnPlayer()
    Object.assign(p,descentStart,{y:groundY(descentStart.x,descentStart.z),yaw:Math.PI})
    const c=neutral()
    let elapsed=0,reply=0
    for(;elapsed<65&&b.d<courseLength;){
      elapsed+=1/hz
      c.jump=b.cue&&b.eta<.492
      if(elapsed>reply)c.x=b.next?.side??0
      const prior=b.cursor
      b.step(p,c,1/hz,elapsed,()=>{})
      if(prior!==b.cursor)reply=elapsed+.386
      assert.ok(p.y>=groundY(p.x,p.z)-.001)
    }
    assert.equal(b.count,17)
    assert.ok(Math.abs(elapsed-47.56)<.56)
  }
})
test('v1 challenges allow only a cleared course and a bounded hundredth-second time',()=>{
  assert.deepEqual(parseHillChallenge('#downhill=1.8.6800'),{pages:PAGE_TARGET,centiseconds:jobFor('downhill').time*100})
  assert.deepEqual(parseHillChallenge('#downhill=1.17.3000'),{pages:totalPages,centiseconds:3000})
  for(const bad of ['','1.7.4700','1.18.4700','2.11.4700','1.10.2999','1.10.6801','1.08.4400',
    '1.17.04700','1.12.5e03','1.12.4800&travel=yuquan','1.12.4800#','1.12.4800%0A','1.12.4800<script>']){
    assert.equal(parseHillChallenge('#downhill='+bad),null,bad)
  }
  const target={pages:13,centiseconds:5234}
  assert.deepEqual(hillComparison(target,14,60,true),{outcome:'more',margin:1})
  assert.deepEqual(hillComparison(target,12,48,true),{outcome:'fewer',margin:1})
  assert.deepEqual(hillComparison(target,13,52.344,true),{outcome:'tie',margin:0})
  assert.deepEqual(hillComparison(target,13,52.346,true),{outcome:'slower',margin:.01})
  assert.deepEqual(hillComparison(target,13,52.333,true),{outcome:'faster',margin:.01})
  assert.equal(hillComparison(target,14,68,false).outcome,'incomplete')
})
test('a title ride skips the gate, keeps the target through rescue, and leaves no invitation in a save',()=>{
  const g=new Game(w),target={pages:12,centiseconds:5234}
  const life=structuredClone(g.journal.life)
  g.begin(0,{challenge:target})
  assert.deepEqual(g.active?.descent?.challenge,target)
  assert.equal(g.introTime,0)
  assert.equal(g.events.some(event=>event.type==='place'&&event.placeId===0),false)
  assert.equal(g.journal.intro,false)
  assert.deepEqual(g.journal.life,life)
  g.rescue()
  assert.deepEqual(g.active?.descent?.challenge,target)
  g.abort()
  assert.equal(run(g,1).hill?.challenge,undefined)
  const replay=run(g,2,target)
  assert.deepEqual(replay.hill?.challenge,target)
  assert.ok(!JSON.stringify(g.journal).includes('centiseconds'))
  assert.equal(g.journal.hillPages,17)
  const base='https://user:pass@campus.example/game/index.html?inspect&ref=secret#private'
  const invite=hillInvite(replay,base)!
  assert.equal(invite.url,'https://campus.example/game/index.html#downhill=1.17.'+Math.round(replay.time*100))
  assert.deepEqual(parseHillChallenge(new URL(invite.url).hash),invite.target)
  assert.equal(hillInvite(run(g,0,target),base),undefined)
  for(const origin of ['file:///game.html','http://localhost/','http://127.0.0.1:5292/','http://192.168.0.8/','http://[::1]/','javascript:alert(1)']){
    assert.equal(hillInvite(replay,origin),undefined,origin)
  }
  g.returnToTitle()
  g.begin()
  assert.equal(g.introTime,60)
  assert.equal(g.active,null)
})
