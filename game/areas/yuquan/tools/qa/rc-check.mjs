import {selectCases} from '../../../../tools/browser-suites.mjs'
import {startSession,live,holdForward} from '../live.mjs'
import {strict as assert} from 'node:assert'

const screens=selectCases([[1440,850,false],[390,844,true],[844,390,true]])
const {browser,url,close}=await startSession()
try{
  for(const [width,height,touch] of screens){
    const {page,key,snap,tap,state,finish,enter}=await live(browser,{url,width,height,touch})
    const name='rc'+width
    await enter()
    await page.evaluate(()=>{const {panel,events}=client;panel.action('viewPlace.64');panel.action('travel');events()})
    await page.waitForTimeout(725)
    const from=await state()
    console.log(width,from)
    if(touch)await tap('interact');else await key('e')
    await snap(name+'Select',614)
    assert.ok(await page.isVisible('#rc-choice'))
    const track=width===390?'garage':'island'
    await tap('rcRun.'+track)
    await snap(name+'Grid',515)
    const release=await holdForward(page,touch)
    try{
      for(const gate of [1,4,7,10]){
        await page.waitForFunction(i=>client.g.rc.run.index>=i,gate,{timeout:13000})
        await snap(name+'Gate'+gate,142)
      }
      await page.waitForFunction(()=>client.g.rc.run.end,null,{timeout:19400})
    }catch(e){
      console.log(await page.evaluate(()=>{const r=client.g.rc.run,c=r.car;return {index:r.index,pos:[c.x,c.z,c.yaw],speed:c.speed,gate:r.gate}}))
      await snap(name+'Stuck');throw e
    }finally{await release()}
    await snap(name+'Done',628)
    const result=await page.evaluate(()=>{
      const r=client.g.rc.run
      return {time:r.time,mode:r.mode,rank:r.rank,d:r.car.distance,crashes:r.car.crashes,jumps:r.car.jumps,fps:client.frameRate()}
    })
    console.log(width,result)
    assert.ok(result.rank>=1&&result.jumps>0)
    const saved=page.waitForEvent('download')
    await tap('rcCard');await (await saved).saveAs('artifacts/'+name+'Photo.jpg')
    await tap('rcAgain')
    await snap(name+'Again',345)
    assert.ok(await page.evaluate(()=>client.g.rc.run.best.trace.length>90))
    await tap('rcPause');await snap(name+'Pause')
    await tap('rcLeave')
    await page.waitForTimeout(318)
    const out=await state()
    assert.equal(out.mode,'game')
    assert.deepEqual(out.p,from.p)
    assert.equal(await page.isVisible('#stick'),touch)
    await page.reload({waitUntil:'domcontentloaded'})
    await page.locator('#load').waitFor({state:'hidden',timeout:90000})
    await enter()
    assert.equal(await page.evaluate(id=>client.g.rc.best(id),track),result.time)
    await page.waitForTimeout(360)
    if(touch)await tap('garage');else await key('b')
    await page.locator('[data-local-garage]').click()
    await tap('section.toy');await snap(name+'Kit')
    await tap('takeRemote')
    await tap('rcRun.free')
    await snap(name+'Free',581)
    assert.equal(await page.evaluate(()=>client.g.rc.run.mode),'free')
    const go=await holdForward(page,touch)
    try{
      await page.waitForFunction(()=>client.g.rc.run.car.distance>7,null,{timeout:6504})
      if(touch)await tap('perspective');else await key('c')
      await snap(name+'FreeRoad')
    }finally{await go()}
    if(touch)await tap('reset');else await key('r')
    const recall=await page.evaluate(()=>{const {car,origin}=client.g.rc.run;return Math.hypot(car.x-origin.x,car.z-origin.z)})
    assert.ok(recall<1.3)
    await tap('rcPause');await tap('rcLeave')
    await finish()
  }
}finally{await close()}
