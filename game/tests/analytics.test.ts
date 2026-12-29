import test from 'node:test'
import assert from 'node:assert/strict'
import {PlayStats} from '../platform/analytics'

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
