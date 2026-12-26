import {startBrowser,live} from './live.mjs'
import {createServer} from 'vite'
import {strict as assert} from 'node:assert'

const server=await createServer({server:{host:'127.0.0.1',port:5398,hmr:false},logLevel:'error'})
await server.listen()
const browser=await startBrowser()
try{
 for(const [width,height,touch] of [[1280,720,false],[390,844,true]]){
  const {page,state,snap,key,tap,finish}=await live(browser,{width,height,touch,url:server.resolvedUrls.local[0]+'?inspect'})
  await tap('start')
  await page.evaluate(()=>{client.panel.action('viewPlace.137');client.panel.action('travel');client.events()})
  await snap('towerDoor'+width,1450)
  assert.equal((await state()).primary,'outsideSteps')
  const interact=()=>touch?tap('interact'):key('e')
  await interact()
  if(touch){
    const r=await page.locator('#stick').boundingBox()
    await page.mouse.move(r.x+r.width/2,r.y+r.height/2);await page.mouse.down()
    await page.mouse.move(r.x+r.width/2,r.y+.04*r.height)
  }else{
    await page.keyboard.down('Shift')
    await page.keyboard.down('w')
  }
  for(const step of [17,95,148]){
    await page.waitForFunction(n=>client.g.tower.step(client.g.p)>=n,step,{timeout:25500})
    await snap('towerClimb'+width+'s'+step,18)
  }
  await page.waitForFunction(()=>!client.g.tower.guiding,null,{timeout:14000})
  if(touch)await page.mouse.up()
  else{await page.keyboard.up('w');await page.keyboard.up('Shift')}
  await snap('towerRoof'+width,627)
  console.log('arrived',width,await state())
  assert.equal((await state()).primary,'soar')
  await interact()
  await page.waitForFunction(()=>client.g.p.x<49,null,{timeout:9000})
  await snap('towerGlide'+width,16)
  assert.ok(await page.evaluate(()=>client.g.p.y>24&&client.g.p.gliding))
  await finish()
 }
}finally{await browser.close();await server.close()}
