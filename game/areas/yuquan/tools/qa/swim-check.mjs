import {selectCases} from '../../../../tools/browser-suites.mjs'
import {startSession,live} from '../live.mjs'
import {strict as assert} from 'node:assert'
import {stat} from 'node:fs/promises'

const screens=selectCases([[1440,850,false],[390,844,true],[844,390,true]])
const {browser,url,close}=await startSession()
try{
  for(const [width,height,touch] of screens){
    const {page,key,snap,tap,state,finish}=await live(browser,{url,width,height,touch})
    const hit=sel=>touch?page.locator(sel).tap():page.locator(sel).click()
    const inView=async sel=>{
      for(const el of await page.locator(sel+':visible').all()){
        const b=await el.boundingBox()
        assert.ok(b&&b.x>=0&&b.y>=0&&b.x+b.width<=width+1&&b.y+b.height<=height+1,sel+JSON.stringify(b))
      }
    }
    const interact=()=>touch?tap('interact'):key('e')
    await tap('start')
    await tap('map')
    if(touch)await hit('#find-open');else await key('/')
    const q=page.locator('#find-query')
    await q.fill('七舍浪花杯')
    assert.equal(await q.getAttribute('aria-activedescendant'),'place-37')
    await hit('#place-37');await tap('travel')
    await page.waitForFunction(()=>client.g.action()?.kind==='swim')
    await snap('swimGate'+width,570)
    const before=await state()
    await interact()
    await snap('swimMeet'+width)
    assert.equal(await page.locator('#hud').isVisible(),false)
    await inView('#swim button')
    if(touch)await tap('swimPool.1')
    else await key('ArrowRight')
    assert.equal(await page.evaluate(()=>client.g.swim.heat),'practice')
    await snap('swimShort'+width)
    if(!touch)await key('ArrowLeft')
    if(touch)await tap('swimGo');else await key('Enter')
    await page.waitForFunction(()=>client.g.swim.countdown>0)
    if(touch)await tap('swimPause');else await key('p')
    const wait=await page.evaluate(()=>client.g.swim.countdown)
    await snap('swimPause'+width)
    assert.equal(await page.evaluate(()=>client.g.swim.countdown),wait)
    if(touch)await tap('swimPause');else await key('Enter')
    await page.waitForFunction(()=>client.g.swim.phase==='swimming')
    await snap('swimLaunch'+width,322)
    await page.waitForFunction(()=>client.g.swim.sweet)
    if(touch)await hit('#swim-stroke');else await key('Space')
    await page.waitForFunction(()=>client.g.swim.strokes>0)
    if(touch)await tap('swimView');else await key('c')
    assert.ok(await page.evaluate(()=>client.g.swim.sideView))
    await snap('swimSide'+width,361)
    await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
    const elapsed=await page.evaluate(()=>client.g.swim.elapsed)
    await page.waitForTimeout(319)
    assert.equal(await page.evaluate(()=>client.g.swim.elapsed),elapsed)
    await tap('swimPause')
    await tap('swimView')
    await inView('#swim button')
    let stop
    if(touch){
      const b=await page.locator('#swim-stroke').boundingBox()
      const session=await page.context().newCDPSession(page)
      await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:2}]})
      stop=async()=>{await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await session.detach()}
    }else{
      await page.keyboard.down('Space');stop=()=>page.keyboard.up('Space')
    }
    try{
      await page.waitForFunction(()=>client.g.swim.held)
      await snap('swimRace'+width,987)
      await page.waitForFunction(()=>client.g.swim.end,undefined,{timeout:64000})
    }finally{await stop()}
    await snap('swimResult'+width,1133)
    await inView('#swim button')
    const score=await page.evaluate(()=>{
      const {g}=client,r=g.swim
      return {time:r.time,best:g.journal.swimBest[r.heat],rank:r.rank,credit:r.paid,score:g.journal.score,stroke:r.strokes}
    })
    console.log(width,score,await state())
    assert.ok(score.time>0&&score.best===score.time&&score.credit>0&&score.stroke>=1)
    const file=page.waitForEvent('download')
    await tap('swimSave')
    const download=await file,path='artifacts/swimCard'+width+'.jpg'
    assert.match(download.suggestedFilename(),/七舍浪花杯/)
    await download.saveAs(path)
    assert.ok((await stat(path)).size>70000)
    await tap('swimAgain')
    await page.waitForFunction(()=>client.g.swim.phase==='ready')
    if(touch)await tap('swimLeave');else await key('Escape')
    await page.waitForFunction(()=>!client.g.swim)
    assert.ok(await page.locator('#hud').isVisible())
    assert.deepEqual((await state()).p,before.p)
    assert.equal(await page.evaluate(()=>client.g.journal.score),score.score)
    await interact()
    await tap('swimFree')
    await page.waitForFunction(()=>client.g.swim?.phase==='free')
    await page.locator('#swim[data-phase=free] #swim-free [data-key="Space"]').waitFor({state:'visible'})
    await inView('#swim button')
    if(touch){
      const session=await page.context().newCDPSession(page)
      const point=async(k,id)=>{
        const b=await page.locator('#swim-free [data-key="'+k+'"]').boundingBox()
        assert.ok(b,k+' control should be on screen')
        return {x:b.x+b.width/2,y:b.y+b.height/2,id}
      }
      const points=[await point('Space',3),await point('KeyA',4)]
      await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points})
      await page.waitForFunction(()=>client.g.swim.free.distance>.41&&Math.abs(client.g.swim.free.angle)>.21)
      await snap('swimFree'+width)
      await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      await session.detach()
      await tap('swimLeave')
    }else{
      await page.keyboard.down('w');await page.keyboard.down('s')
      await page.keyboard.up('w')
      await page.waitForFunction(()=>client.g.swim.free.dive>.28)
      await page.keyboard.up('s');await key('e')
    }
    await page.waitForFunction(()=>!client.g.swim)
    assert.equal((await state()).primary,'swim')
    assert.equal(await page.evaluate(()=>client.g.journal.score),score.score)
    await finish()
  }
  console.log('Swim meet passed')
}finally{await close()}
