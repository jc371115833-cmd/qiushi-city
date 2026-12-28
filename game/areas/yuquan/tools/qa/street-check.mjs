import {strict as assert} from 'node:assert'
import {startSession,live} from '../live.mjs'
const {browser,url,close}=await startSession()
try{
  for(const [width,height] of [[1440,850],[390,844],[844,390]]){
    const touch=width<1000
    const {page,key,snap,tap,state,finish,enter:enterGame}=await live(browser,{width,height,touch,url})
    await enterGame()
    await page.evaluate(()=>{
      const {g,rig,events}=client
      g.travel({x:472.159,z:-378.778},.812,true);events()
      rig.snap(.812,.075)
    })
    const context=page.locator('#context [data-act="interact"]').filter({hasText:'看路牌'})
    await context.waitFor()
    assert.match(await context.innerText(),/看路牌/)
    if(!touch)await snap('streetApproach')
    const enter=async()=>{
      if(touch)await context.tap()
      else await key('e')
      await page.locator('#street-preview').waitFor()
    }
    await enter()
    if(touch){await tap('guideDir.3');await tap('guideStop.4')}
    else{await key('ArrowLeft');await key('ArrowUp');await key('ArrowUp')}
    assert.equal(await page.locator('.street-body strong').innerText(),'菜鸟驿站')
    const ok=await page.evaluate(()=>{
      const pane=document.querySelector('#panel-root.street')
      const size=pane.getBoundingClientRect()
      const buttons=Array.from(pane.querySelectorAll('button')).every(b=>{
        const r=b.getBoundingClientRect()
        return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&r.height>=26
      })
      return [buttons,pane.scrollWidth-pane.clientWidth,pane.scrollHeight-pane.clientHeight,Math.round(size.width),Math.round(size.height)]
    })
    await snap('guide'+width)
    console.log({width,ok,route:await page.locator('.street-body section b').innerText()})
    assert.ok(ok[0]&&ok[1]<2&&ok[2]<2)
    if(touch)await tap('guideGo')
    else await key('Enter')
    assert.equal((await state()).mode,'game')
    assert.ok(await page.evaluate(()=>client.g.waypoint?.label==='菜鸟驿站'&&client.g.route.length>1))
    await enter()
    assert.equal(await page.locator('.street-body strong').innerText(),'菜鸟驿站')
    await tap('guideMap')
    await page.locator('#map-box').waitFor()
    assert.match(await page.locator('#map-box').innerText(),/菜鸟驿站/)
    await tap('route')
    assert.equal((await state()).mode,'game')
    await finish()
  }
}finally{await close()}
