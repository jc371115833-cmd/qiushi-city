import {startBrowser,live} from './live.mjs'
import {strict as assert} from 'node:assert'
import {createServer} from 'vite'
const server=await createServer({server:{host:'127.0.0.1',port:5374,hmr:false},logLevel:'error'})
await server.listen()
const browser=await startBrowser()
try{
 for(const [width,height] of [[1440,850],[390,844],[844,390]]){
  const touch=width<1000
  const {page,snap,finish,tap,key}=await live(browser,{width,height,touch,url:server.resolvedUrls.local[0]+'?inspect'})
  await tap('start')
  await page.evaluate(()=>client.panel.action('viewPlace.4'))
  const note=await page.locator('#map-box .route-profile span').innerText()
  assert.match(note,/爬升 1[0-6] m/)
  const bounds=await page.locator('#map-box').boundingBox()
  assert.ok(bounds.x>0&&bounds.y>0&&bounds.x+bounds.width<=width,JSON.stringify(bounds))
  await snap('profile'+width)
  await tap('route')
  assert.ok(await page.evaluate(()=>client.g.route.length>2&&client.g.waypoint.label==='图书馆'))
  for(const sign of touch?[-1]:[1,-1]){
   await page.evaluate(async sign=>{
     const {g,events,rig}=client
     const {groundY}=await import('/src/relief.ts')
     const yaw=sign===1?0:Math.PI
     g.travel({x:24.2,z:-344},yaw,true)
     g.summon('bike');events();rig.snap(yaw,.12)
     Object.assign(g.p,{x:24.2,z:-344,y:groundY(24.2,-344),yaw})
     if(g.p.ride)Object.assign(g.p.ride,{x:g.p.x,z:g.p.z,yaw})
     window.localHeight=()=>g.p.y-groundY(g.p.x,g.p.z)
   },sign)
   const meter=page.locator('.grade-meter.'+(sign>0?'up':'down'))
   await meter.waitFor()
   const value=await meter.innerText()
   if(!touch)await page.keyboard.down('w')
   await snap('slope'+width+(sign>0?'up':'down'),1050)
   if(!touch)await page.keyboard.up('w')
   assert.ok(Math.abs(await page.evaluate(()=>localHeight()))<.012)
   console.log({width,note,value})
  }
  await finish()
 }
}finally{await browser.close();await server.close()}
