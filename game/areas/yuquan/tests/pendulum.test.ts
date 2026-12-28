import {strict as assert} from 'node:assert'
import test from 'node:test'
import {bobLength,displacement,patterns,count,period} from '../src/activities/study/pendulum'
import {Game} from '../src/game'
import {maths,mathDatum,foyer} from '../src/world/buildings/mathCentre'
import {Campus} from '../src/world/campus'
import {neutral} from '../src/state'
import {PLACES} from '../src/world/places'
import {fresh,restore,SAVE} from '../src/save'
import {achievements} from '../src/progress'
const w=new Campus()
function enter(){
  const g=new Game(w)
  g.travel(maths.spot(40.91,-9.167),1.57,true)
  g.tick(1/60,neutral());assert.equal(g.action()?.kind,'wave')
  g.interact()
  assert.ok(g.wave)
  assert.ok(Math.abs(g.p.y-mathDatum-foyer)<.001)
  return g
}
test('all 15 bobs fit inside the case and repeat their phase every 48 seconds',()=>{
  for(let i=0;i<count;i++){
    assert.ok(bobLength(i)<1.79&&bobLength(i)>.54)
    assert.ok(Math.abs(displacement(i,period)-1)<1e-10)
    assert.ok(Math.abs(displacement(i,period/2)-(i%2?-1:1))<1e-10)
  }
})
test('the same three exposures are achievable at 20, 30, 60 and 120 fps without repeated payouts',()=>{
  for(const hz of [20,30,60,120]){
    const g=enter(),r=g.wave!
    assert.ok(g.lockedIn&&!g.travel(PLACES[0])&&!g.summon('coupe'))
    r.press()
    for(let j=0;j<3;j++){
      assert.equal(r.target,patterns[j])
      let active=0
      for(let i=0;i<hz*7;i++){
        r.step(1/hz)
        if(r.hits===15)active++
        else if(active>0)break
      }
      assert.ok(active/hz>=.28)
      for(let k=0;k<hz*10&&r.hits<15;k++)r.step(1/hz)
      const frame=r.press()
      assert.equal(frame?.hits,15)
      assert.equal(r.press(),undefined)
      assert.equal(r.frames.length,j+1)
      for(let i=0;i<hz*1.2;i++)r.step(1/hz)
    }
    assert.equal(r.state,'finish')
    assert.equal(g.journal.waveBest,0)
    g.finishWave()
    assert.ok(r.credited&&r.score===45)
    const score=g.journal.score
    g.finishWave()
    assert.equal(g.journal.score,score)
    assert.equal(g.journal.waveBest,45)
    assert.ok(g.journal.achievements.includes('神同步'))
    const badge=achievements.find(a=>a.name==='神同步')!
    assert.deepEqual([badge.count(g.journal),badge.target],[45,33])
  }
})
test('leaving, rescue, focus changes and forced trips return control without moving or scoring',()=>{
  for(const mode of ['leave','rescue','travel']){
    const g=enter(),w=g.wave!,score=g.journal.score
    const {x,y,z}=g.p
    w.press();w.step(.1);w.paused=true
    const t=w.time
    for(let i=0;i<75;i++)w.step(.1)
    w.press()
    assert.equal(t,w.time)
    assert.equal(w.frames.length,0)
    w.paused=false
    for(let i=0;i<4;i++)w.step(.1)
    assert.ok(w.press())
    g.finishWave()
    if(mode==='rescue')g.rescue()
    else if(mode==='travel')g.travel(PLACES[0],0,true)
    else g.leaveWave()
    if(mode!=='travel')assert.deepEqual([g.p.x,g.p.y,g.p.z],[x,y,z])
    assert.ok(!g.wave&&!g.lockedIn)
    assert.equal(score,g.journal.score)
  }
})
test('the save migration accepts previous journals and rejects invalid wave records',()=>{
  const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage')
  try{
    for(const v of [undefined,46,-1,1.25,'5',{},0,21,45]){
      Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>JSON.stringify({score:153,waveBest:v})}})
      const f=restore(SAVE,fresh())
      assert.equal(f.waveBest,v===21||v===45?v:0);assert.equal(f.score,153)
    }
  }finally{
    if(original)Object.defineProperty(globalThis,'localStorage',original)
    else Reflect.deleteProperty(globalThis,'localStorage')
  }
})
