import test from 'node:test'
import assert from 'node:assert/strict'
import {Encore,chart,encoreLength,validGig} from '../src/activities/concert/encore'
import {Game} from '../src/game'
import {Campus} from '../src/world/campus'
import {PLACES} from '../src/world/places'
import {fresh,restore,SAVE} from '../src/save'
import {achievements} from '../src/progress'
import {neutral} from '../src/state'
import {dist} from '../src/math'
import {baseY,hallPos,stageY,theatreDoorVisible} from '../src/world/buildings/theatre'
const w=new Campus()
test('both difficulties can be played in full on the song clock even on slow screens',()=>{
  for(const mode of ['groove','solo'] as const)for(const fps of [20,30,60,120]){
    const r=new Encore()
    const beats=chart(mode)
    assert.equal(beats.length,mode==='solo'?125:78)
    assert.equal(beats.at(-1)?.at,56)
    const last=[-1,-1]
    for(const n of beats){
      assert.ok(n.at>=4&&n.at<encoreLength&&n.at-last[n.side]>=.25)
      last[n.side]=n.at
    }
    r.start(mode,validGig(null))
    let i=0
    for(let j=0;j<=Math.ceil(fps*encoreLength);j++){
      const t=j/fps
      r.seek(t)
      while(beats[i]?.at<=t){
        assert.equal(r.strike(beats[i].side,t),'perfect')
        i++
      }
    }
    assert.equal(r.hits,beats.length)
    assert.equal(r.missed,0)
    assert.equal(r.state,'result')
    assert.equal(r.rank,'SS')
    assert.equal(r.score,100000)
    assert.equal(r.peak,i)
    r.strike(1);r.seek(78)
    assert.equal(r.score,100000)
  }
})
test('a wrong pad never clears the other hand and chatter cannot double-score one beat',()=>{
  const r=new Encore()
  r.start('groove',validGig(null))
  assert.equal(r.strike(1,4),'wrong')
  assert.equal(r.strike(0,4.021),'perfect')
  assert.equal(r.strike(0,4.029),undefined)
  assert.equal(r.strike(1,4.829),'early')
  assert.equal(r.strike(0,6.182),'late')
  r.pause()
  const s=r.time
  r.seek(44);r.strike(1,7);assert.equal(r.time,s)
  assert.equal(r.hits,3);assert.equal(r.strays,1)
  r.pause();r.seek(4);assert.equal(r.time,s)
  r.seek(63)
  assert.equal(r.combo,0)
  assert.equal(r.missed,r.notes.length-3)
  assert.ok(!r.full&&r.rank==='D')
  r.start('solo',validGig({solo:94111}))
  assert.equal(r.time,0);assert.equal(r.bestAtStart,94111)
  assert.ok(r.notes.every(n=>!n.hit))
})
test('the ticket is available on the plaza and stage, exits in place, and only credits a completed performance once',()=>{
  const g=new Game(w)
  g.travel(PLACES[9],PLACES[9].yaw)
  for(const mode of ['groove','solo'] as const){
    if(mode==='solo')Object.assign(g.p,hallPos(-1,55.9),{y:baseY+stageY})
    assert.equal(g.action()?.kind,'concert')
    const p={...g.p}
    g.interact()
    const r=g.concert!
    assert.ok(r&&g.lockedIn)
    r.start(mode,g.journal.gigs)
    assert.equal(g.travel(PLACES[0]),false)
    for(const n of r.notes)r.strike(n.side,n.at)
    const start=g.journal.score
    g.finishConcert()
    assert.equal(g.journal.score,start)
    r.seek(encoreLength)
    g.finishConcert()
    const score=g.journal.score
    assert.ok(score>start&&r.record&&r.paid>0)
    g.finishConcert();g.tick(1/60,{...neutral(),forward:1})
    assert.equal(g.journal.score,score)
    assert.ok(g.journal.achievements.includes('返场！'))
    assert.equal(g.journal.gigs[mode],100000)
    g.leaveConcert()
    assert.ok(!g.lockedIn&&!g.concert)
    assert.ok(dist(g.p,p)<.001&&Math.abs(g.p.y-p.y)<.001)
  }
  assert.equal(achievements.find(a=>a.name==='返场！')!.count(g.journal),100000)
  g.interact()
  g.start('morning')
  assert.ok(g.active&&!g.concert)
})
test('a half-played set, a rescue or an invalid old journal cannot fabricate a best score',()=>{
  const g=new Game(w)
  g.travel(PLACES[9])
  g.interact();g.concert!.start('groove',g.journal.gigs)
  g.concert!.strike(0,4);g.rescue()
  assert.ok(!g.concert&&!g.lockedIn)
  assert.equal(g.journal.gigs.groove,0)
  assert.equal(theatreDoorVisible({...hallPos(0,56),y:baseY+3}),false)
  assert.equal(theatreDoorVisible({...hallPos(6.786,32.2),y:baseY+4}),true)
  const desc=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  try{
    for(const gigs of [null,undefined,[],{groove:1.1,solo:100001},{groove:89999,solo:2}]){
      Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>JSON.stringify({gigs,score:275})}})
      const j=restore(SAVE,fresh())
      assert.equal(j.score,275)
      assert.deepEqual(j.gigs,gigs&&'groove' in gigs&&gigs.groove===89999?gigs:{groove:0,solo:0})
    }
  }finally{
    if(desc)Object.defineProperty(globalThis,'localStorage',desc)
    else Reflect.deleteProperty(globalThis,'localStorage')
  }
})
