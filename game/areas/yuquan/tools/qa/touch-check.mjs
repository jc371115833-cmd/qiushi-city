import {startSession,live} from '../live.mjs'
import {strict as assert} from 'node:assert'
const {browser,url,close}=await startSession()
try{
  for(const [n,width,height] of [['ph',390,844],['land',844,390]]){
    const {page,snap,tap,state,finish,enter}=await live(browser,{url,width,height,touch:true,scale:2})
    const shot=(k,t=320)=>snap(n+'-'+k,t)
    await shot('menu')
    await enter()
    await shot('game',800)
    await page.locator('#actions [data-key="KeyF"]').tap()
    assert.equal((await state()).current,'scooter')
    const rect=await page.locator('#stick').boundingBox()
    const x=rect.x+rect.width/2,y=rect.y+rect.height/2
    const cdp=await page.context().newCDPSession(page)
    const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    await send('touchStart',[{x,y,id:1}])
    await send('touchMove',[{x,y:y-60,id:1}])
    await shot('drive',1150)
    await send('touchEnd',[])
    await page.waitForTimeout(360)
    console.log(n,await state())
    assert.ok(+(await state()).p[2]<14)
    await tap('map');await shot('map')
    await tap('missions');await shot('jobs')
    await tap('garage');await shot('garage')
    await tap('section.kit');await shot('kit')
    await tap('settings');await shot('settings')
    await tap('how');await shot('how')
    await tap('back')
    await tap('photo');await shot('camera')
    await tap('snap');await shot('album')
    await tap('photoBack')
    await tap('pause');await shot('pause')
    await tap('missions');await tap('startJob.morning')
    await shot('timed',2660)
    await finish()
  }
}finally{await close()}
