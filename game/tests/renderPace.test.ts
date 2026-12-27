import test from 'node:test'
import assert from 'node:assert/strict'
import {RenderPace} from '../src/client/renderPace'

test('frame pacing preserves resolution at a steady 30 or 32 Hz but detects dropped frames',()=>{
  for(const hz of [30,32,60,90,120]){
    const p=new RenderPace()
    for(let i=1;i<=48;i++)p.sampleFrame(1000*i/hz)
    assert.ok(p.relative(hz)>57)
    if(hz<=32)assert.ok(p.relative(20)<42)
    for(let i=1;i<=60;i++)p.sampleFrame(48000/hz+1000*i/60)
    assert.equal(p.cap,60)
    assert.equal(p.relative(32),32)
  }
  const p=new RenderPace()
  let stamp=0
  for(let i=0;i<48;i++)p.sampleFrame(stamp+=i%3===0?21:i%3===1?31:42)
  assert.equal(p.cap,60)
})
