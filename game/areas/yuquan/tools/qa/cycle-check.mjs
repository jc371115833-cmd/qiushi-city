import {selectCases} from '../../../../tools/browser-suites.mjs'
import {startSession,live} from '../live.mjs'
import {strict as assert} from 'node:assert'
import {stat} from 'node:fs/promises'
const screens=selectCases([[1440,850,'switchback'],[390,844,'ascent'],[844,390,'switchback']])
const {browser,url,close}=await startSession()
try{
 for(const [width,height,id] of screens){
   const touch=width<1000
   const {page,tap,snap,finish,enter}=await live(browser,{width,height,touch,url})
   await enter()
   await tap('missions')
   await tap('pickJob.'+id)
   await snap('cycleBrief'+width,240)
   await tap('startJob.'+id)
   // Use the start countdown to position the fingers and toggle sprint.
   // Charging CDP setup to the rider can cost a gold medal on slow GPUs.
   await page.waitForFunction(()=>!!client.g.active?.climb)
   await page.locator('#hud').waitFor()
   const {flags,gold}=await page.evaluate(()=>client.g.active.climb.course)
   const kb=page.keyboard
   const session=await page.context().newCDPSession(page)
   const touchEvent=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
   const centre=async(selector,id)=>{
     const b=await page.locator(selector).boundingBox()
     return {x:b.x+b.width/2,y:b.y+b.height/2,id}
   }
   const stick=touch&&await centre('#stick',1)
   const key=touch&&await centre('#actions [data-key=KeyQ]',2)
   let steer='',finger
   if(touch){
     const boost=await centre('#actions [data-key=ShiftLeft]',3)
     await touchEvent('touchStart',[stick])
     for(const state of [true,false,true]){
       await touchEvent('touchStart',[stick,boost])
       await touchEvent('touchEnd',[boost])
       assert.equal(await page.evaluate(()=>client.g.active.climb.autoSprint),state)
     }
   }
   else {await kb.down('w');await kb.down('Shift')}
   const turn=async side=>{
     const next=side<0?'a':side>0?'d':''
     if(!touch){
       if(steer&&steer!==next)await kb.up(steer)
       if(next&&steer!==next)await kb.down(next)
       steer=next
     }else{
       finger={x:stick.x+side*35,y:stick.y-46,id:1}
       await touchEvent('touchMove',[finger])
     }
   }
   let rung=0
   for(const [i,f] of flags.entries()){
     await turn(f.side)
     if(i===0)await page.waitForFunction(()=>client.g.active?.countdown===0)
     if(i===0||i===4||i===flags.length-1){
       await page.waitForFunction(i=>client.g.active?.index===i&&client.g.active.climb.distance<17,i)
       await snap((!i?'cycleLaunch':i===4?'cycleSlope':'cycleSprint')+width,0)
     }
     await page.waitForFunction(i=>client.g.active?.index===i&&client.g.active.climb.distance<=5.87,i)
     if(touch){
       await touchEvent('touchStart',[finger,key])
       await touchEvent('touchEnd',[key])
     }else await kb.press('q')
     const hit=await page.evaluate(()=>client.g.active?.climb.rung)
     if(hit)rung++
     if(i===0)await snap('cycleBeat'+width,23)
     if(i===flags.length-1)break
     await page.waitForFunction(i=>client.g.active?.index>i,i)
   }
   await page.waitForSelector('#panel-root.result')
   if(touch)await touchEvent('touchEnd',[])
   else {await kb.up('w');await kb.up('Shift')}
   await snap('cycleFinish'+width)
   const rec=await page.evaluate(id=>{
     const {g}=client
     return [g.journal.jobs[id]?.best,g.journal.bikeRuns[id]?.splits.length,g.p.ride?.kind]
   },id)
   console.log(width,id,rec,rung+' / '+flags.length)
   assert.ok(rung>=flags.length-1)
   assert.equal(rec[1],flags.length);assert.equal(rec[2],'bike')
   assert.ok(rec[0]<=gold)
   const file=page.waitForEvent('download')
   await tap('rollSave')
   const path='artifacts/cycleCard'+width+'.jpg'
   await (await file).saveAs(path)
   assert.ok((await stat(path)).size>90000)
   await tap('startJob.'+id)
   await page.waitForFunction(()=>client.g.active?.elapsed>3.15)
   assert.ok(await page.evaluate(()=>client.actors.echo?.v.root.visible))
   await snap('cyclePhantom'+width,0)
   await tap('pause')
   await tap('abort')
   assert.deepEqual(await page.evaluate(()=>[client.g.active,client.g.p.boost,client.g.p.speed,client.g.lockedIn]),[null,100,0,false])
   await finish()
 }
}finally{await close()}
