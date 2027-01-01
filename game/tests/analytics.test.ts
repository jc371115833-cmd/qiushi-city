import test from 'node:test'
import assert from 'node:assert/strict'
import {PlayStats,storedVisitor} from '../platform/analytics'

test('浏览器标识只在原有的 90 天内有效，损坏的期限不能延长跟踪',()=>{
  const id='12345678-1234-4321-8123-123456789abc'
  const now=1700000000000,until=now+90*86400000
  const raw=id+'|'+until
  for(const t of [now,until-1])assert.deepEqual(storedVisitor(raw,t),{id,until})
  assert.equal(storedVisitor(raw,until),undefined)
  for(const value of [null,undefined,'',id,'bad|'+until,raw+'|extra',id+'|Infinity',id+'|'+(until+1),
    raw.replace('-4321-','-1321-'),raw.replace('-8123-','-0123-')]){
    assert.equal(storedVisitor(value,now),undefined)
  }
})

test('随机编号不可用时不影响开局或任务，也不会把失败的任务算给前一局',t=>{
  const events:string[]=[]
  const stats=new PlayStats(e=>events.push(String(e.event)))
  const fail=()=>{throw Error('unavailable')}
  const ids=t.mock.method(crypto,'randomUUID',fail)
  stats.enter(0)
  stats.place(1)
  ids.mock.restore()
  stats.enter(100)
  stats.job('race','start')
  t.mock.method(crypto,'randomUUID',fail)
  stats.job('race','start')
  stats.job('race','win')
  stats.exit(1000)
  assert.deepEqual(events,['enter','job_start','exit'])
})

test('play duration ignores menus and hidden tabs; each play and job has a separate id',()=>{
  const events:Record<string,number|string>[]=[]
  let next=0
  const stats=new PlayStats(e=>events.push(e),()=>String(++next))
  stats.place(0);stats.update(100,true)
  stats.enter(200);stats.place(0);stats.place(0)
  stats.job('morning','start');stats.job('morning','replace')
  stats.update(15200,true);stats.update(17200,false);stats.update(60200,false)
  stats.update(67200,true);stats.exit(71200)
  stats.update(90000,true);stats.job('morning','win')
  assert.deepEqual(events.map(e=>e.event),['enter','place','job_start','job_abort','beat','pause','beat','exit'])
  assert.equal(events[2].attempt,events[3].attempt)
  assert.equal(events.at(-1)?.seconds,21)
  stats.enter(92000);stats.place(0)
  assert.notEqual(events.at(-1)?.play,events[0].play)
  assert.equal(events.at(-1)?.event,'place')
})

test('returning to the title closes an unfinished attempt once; opting out sends nothing',()=>{
  const events:Record<string,number|string>[]=[]
  const stats=new PlayStats(event=>events.push(event))
  stats.enter(0)
  stats.job('morning','start');stats.job('race','win');stats.exit(1200);stats.exit(1500)
  assert.deepEqual(events.map(e=>e.event),['enter','job_start','job_abort','exit'])
  assert.equal(events[1].attempt,events[2].attempt)
  stats.enter(9000);stats.discard()
  stats.update(25000,true);stats.place(5);stats.exit(26000)
  assert.equal(events.length,5)
})

test('changing the spawn does not duplicate a play, consent after discard starts a new play',()=>{
  const events:Record<string,number|string>[]=[]
  const stats=new PlayStats(e=>events.push(e))
  stats.enter(0);stats.enter(100);stats.place(2)
  stats.discard()
  stats.update(15000,true)
  stats.enter(16000);stats.place(2);stats.job('survey','start')
  assert.deepEqual(events.map(e=>e.event),['enter','place','enter','place','job_start'])
  assert.notEqual(events[0].play,events[2].play)
})
