import {live,startSession} from '../live.mjs'
import {strict as assert} from 'node:assert'
const {browser,url,close}=await startSession()
try{
  const {page,state,snap,key,tap,finish}=await live(browser,{width:1280,height:742,url})
  await tap('start')
  await key('h');await tap('progress');await tap('viewPlace.43');await tap('travel')
  await snap('trailStart',1230)
  assert.equal((await state()).primary,'hike')
  await key('e')
  await page.keyboard.down('Shift')
  await page.keyboard.down('w')
  let last=0
  for(let i=0;i<7;i++){
    await page.waitForFunction(()=>client.g.hike.window||client.g.journal.hikeBest>0,null,{timeout:14000})
    if(i===0)await snap('trailBoost',0)
    await page.keyboard.press('Space',{delay:39})
    await page.waitForTimeout(144)
    const s=await page.evaluate(()=>{const {g}=client;return [g.hike.hits,g.hike.step,g.p.y,g.hike.guide]})
    console.log('climbing',s)
    assert.ok(s[1]>last&&s[3])
    last=s[1]
    if(i===2||i===5)await snap('trailRun'+i,200)
  }
  await page.waitForFunction(()=>client.g.journal.hikeBest>0)
  await page.keyboard.up('w')
  await page.keyboard.up('Shift')
  await snap('trailFinish',920)
  assert.equal((await state()).primary,'soar')
  await key('e');await snap('trailFlying',2118)
  console.log(await state())
  assert.ok(await page.evaluate(()=>client.g.p.gliding&&client.g.p.y>110))
  await key('h');await tap('progress')
  await snap('trailCard')
  await finish()
}finally{await close()}
