import {selectCases} from '../../../../tools/browser-suites.mjs'
import {startSession,live} from '../live.mjs'
import {strict as assert} from 'node:assert'
const screens=selectCases([[1440,850,false],[390,844,true],[844,390,true]])
const {browser,url,close}=await startSession()
try{
  for(const [width,height,touch] of screens){
    const {page,key,snap,tap,state,finish,enter}=await live(browser,{url,width,height,touch})
    const cdp=await page.context().newCDPSession(page)
    const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
    await enter()
    const go=id=>page.evaluate(id=>{
      const {g,panel,events}=client
      g.hour=9.79
      panel.action(id);panel.action('travel');events()
    },id)
    await go('viewPhoto.27')
    await page.waitForTimeout(540)
    if(touch)await tap('photo');else await key('p')
    await snap('bme'+width+'Photo',340)
    assert.equal(await page.evaluate(()=>client.rig.framed()),27)
    await tap('photoBack')
    await go('viewPlace.139')
    await snap('bme'+width+'Front',653)
    assert.equal(await page.evaluate(()=>client.g.place),139)
    if(touch){
      const rect=await page.locator('#stick').boundingBox()
      const x=rect.x+rect.width/2,y=rect.y+rect.height/2
      await send('touchStart',[{x,y,id:1}])
      await send('touchMove',[{x,y:y-68,id:1}])
    }else await page.keyboard.down('w')
    try{
      await page.waitForFunction(()=>client.g.p.z< -264,null,{timeout:13800})
      await snap('bme'+width+'Door',125)
      await page.waitForFunction(()=>client.g.p.z< -279.63,null,{timeout:8700})
    }catch(e){console.log(await state());await snap('bme'+width+'Stuck');throw e}
    if(touch)await send('touchEnd',[]);else await page.keyboard.up('w')
    const result=await page.evaluate(async()=>{
      const {g,rig}=client,{bio,displayPlinth,inAtrium}=await import('/areas/yuquan/src/world/buildings/bme.ts')
      const {heading}=await import('/areas/yuquan/src/math.ts')
      const t=bio.spot(displayPlinth.u,displayPlinth.d)
      rig.snap(heading(g.p,t),-.156)
      return {inside:inAtrium(g.p),pos:bio.toLocal(g.p.x,g.p.z)}
    })
    assert.ok(result.inside)
    await snap('bme'+width+'Court',675)
    console.log(width,result,await state())
    await finish()
  }
}finally{await close()}
