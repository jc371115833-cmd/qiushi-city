import {startBrowser,live} from './live.mjs'
import {strict as assert} from 'node:assert'
import {createServer} from 'vite'
const server=await createServer({server:{host:'127.0.0.1',port:5325,hmr:false},logLevel:'error'})
await server.listen()
const browser=await startBrowser()
try{
 const {page,key,snap,tap,state,finish}=await live(browser,{url:server.resolvedUrls.local[0]+'?inspect'})
 await tap('start')
 await page.evaluate(async()=>{
   window.Driver=(await import('/tests/driver.ts')).Driver
   window.jobs=(await import('/src/content.ts')).JOBS
 })
 for(const id of await page.evaluate(()=>jobs.map(j=>j.id))){
   const data=await page.evaluate(id=>{
     const {g,events,rig}=client
     const d=new Driver(g,true)
     if(!g.start(id))throw new Error('Locked '+id)
     events()
     const photos=[]
     if(id==='photo')d.take=(ref)=>{
        rig.openPhoto();rig.update(1/60)
        const frame=rig.framed()
        photos.push([ref,frame]);rig.closePhoto()
        if(ref!==frame)throw new Error('expected '+ref+' in frame, got '+frame+' at '+[g.p.x,g.p.z])
        g.photograph(frame)
     }
     for(let i=0;i<15000&&g.active;i++){
       g.tick(1/60,d.pilot())
       for(const e of g.events)if(e.type==='result')d.end=e.result
       if(g.active)g.events.length=0
     }
     events()
     return {win:d.end?.win,reason:d.end?.win?undefined:d.end?.reason,seconds:+d.elapsed.toFixed(2),photos,logs:d.end?.win?[]:d.logs.slice(-4)}
   },id)
   console.log(id,data)
   assert.ok(data.win)
   if(id==='finale')break
   await page.locator('#panel-root.result').waitFor({state:'visible'})
   if(id==='flight')await snap('flightWin')
   await tap('back')
 }
 await page.waitForSelector('#curtain.wide')
 await snap('danceSky',1430)
 await page.waitForSelector('#curtain.frame')
 await snap('groupLine',1760)
 await page.waitForSelector('#curtain.smile')
 await snap('groupSnap',170)
 await page.locator('#panel-root.result').waitFor({state:'visible'})
 await snap('graduationDone')
 const getGroup=async(path)=>{
    const req=page.waitForEvent('download')
    await tap('groupSave')
    const d=await req
    await d.saveAs('artifacts/'+path+'.jpg')
 }
 await getGroup('signed')
 await tap('back')
 await snap('aftershow',460)
 assert.ok(await page.evaluate(()=>client.g.journal.jobs.finale&&Object.keys(client.g.journal.jobs).length===jobs.length))
 await page.reload({waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>document.querySelector('#load').matches('.done[hidden]'),null,{timeout:60000})
 await tap('start');await key('h');await tap('progress')
 await page.setViewportSize({width:390,height:844})
 await tap('groupPlay')
 await page.waitForSelector('#curtain.smile')
 await snap('groupPhone')
 await getGroup('signedPhone')
 await page.waitForFunction(()=>client.mode()==='game')
 console.log('Restored',await state())
 await finish()
}finally{await browser.close();await server.close()}
