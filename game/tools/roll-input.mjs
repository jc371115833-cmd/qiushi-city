// Play the whole event in wall time through keyboard and touch controls.
// Access the live scene only to read position, never to move the rider.
import {live,startBrowser} from './live.mjs'
import {strict as assert} from 'node:assert'
import {createServer} from 'vite'
const server=await createServer({server:{host:'127.0.0.1',port:5393,hmr:false},logLevel:'error'})
await server.listen()
const browser=await startBrowser()
try{
 for(const [width,height] of [[1280,720],[390,844]]){
  const touch=width<900
  const {page,snap,tap,key,finish}=await live(browser,{width,height,touch,url:server.resolvedUrls.local[0]+'?inspect'})
  await tap('start');await tap('missions');await tap('pickJob.downhill');await tap('startJob.downhill')
  const steer=async n=>{
    if(touch){
      const r=await page.locator('#stick').boundingBox()
      if(!n)return page.mouse.up()
      await page.mouse.move(r.x+r.width/2,r.y+r.height/2);await page.mouse.down()
      await page.mouse.move(r.x+r.width*(n>0?.955:.045),r.y+r.height/2)
    }else{
      if(!n){await page.keyboard.up('a');await page.keyboard.up('d');return}
      await page.keyboard.down(n===1?'d':'a')
    }
  }
  let old=0,lastJump=-1,mark=-1,first=true,frames=0,rate=0
  const start=Date.now()
  for(;;){
    const s=await page.evaluate(()=>{
      const {g,frameRate}=client,b=g.active?.descent
      if(!b)return null
      return [b.next?.side||0,b.cue&&b.eta<.62,b.cursor,b.count,frameRate().fps]
    })
    if(!s)break
    if(Date.now()-start>125000)throw new Error('Run timeout')
    const [side,jump,index,count,fps]=s
    if(old!==side){
      if(old)await steer(0)
      if(side)await steer(side)
      old=side
    }
    if(jump&&lastJump!==index){
      if(touch)await page.locator('[data-key=Space]:visible').tap()
      else await page.keyboard.press('Space')
      lastJump=index
    }
    if(mark!==index){if(index>count)console.log('miss',index-count,'after',index,'pages');mark=index}
    await page.waitForTimeout(48)
    if(fps){frames++;rate+=fps}
  }
  console.log('full',width,'time',(Date.now()-start)/1000,'fps',(rate/frames).toFixed(1))
  await snap('rideDone'+width)
  const record=await page.evaluate(()=>client.g.journal.hillPages)
  assert.equal(record,17)
  const pic=page.waitForEvent('download')
  await tap('rollSave')
  await (await pic).saveAs('artifacts/record'+width+'.jpg')
  await finish()
 }
}finally{await browser.close();await server.close()}
