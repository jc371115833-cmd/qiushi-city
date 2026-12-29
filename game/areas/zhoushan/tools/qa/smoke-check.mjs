import assert from 'node:assert/strict'
import {startSession} from '../../../../tools/live.mjs'

const {browser,url,base,close}=await startSession('zhoushan')
try{
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  const errors=[],requests=[]
  page.setDefaultTimeout(90000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>requests.push(r.url()))
  await page.addInitScript(()=>{Element.prototype.requestFullscreen=undefined})
  await page.goto(url+'?start=kayak',{waitUntil:'domcontentloaded'})
  await page.locator('#stage.rotated #action').filter({hasText:'返岸'}).waitFor()
  await page.locator('#challenge').tap()
  await page.locator('#challenge').filter({hasText:'退出计时'}).waitFor()
  await page.locator('#action').tap()
  await page.locator('#action').filter({hasText:'上艇'}).waitFor()
  await page.locator('#personal').tap()
  await page.locator('#start[open]').waitFor()
  assert.equal(await page.locator('#start [data-switch-area]').isVisible(),true)
  assert.equal(await page.locator('#loading [data-destination=yuquan]').evaluate(a=>a.href),base+'index.html')
  if(await page.locator('#loading [data-destination]').count()>1){
    // Mid-session the switcher must offer to save before leaving. Cancel
    // the ticket and verify the game stays on this shore.
    await page.locator('#start [data-switch-area]').tap()
    const travel=page.locator('[data-world-menu][open]')
    await travel.locator('[data-world-lobby]').tap()
    await travel.locator('[data-world-depart]').waitFor()
    assert.match(await travel.locator('.qw-ticket h2').innerText(),/校园大厅/)
    await travel.getByRole('button',{name:'取消',exact:true}).tap()
    await travel.locator('[data-world-lobby]').waitFor()
    await travel.locator('.qw-close').tap()
    await page.locator('#action').filter({hasText:'上艇'}).waitFor()

    // A fresh title uses the direct links, with no trip to abandon.
    await page.goto(url,{waitUntil:'domcontentloaded'})
    await page.locator('#start[open] [data-switch-area]').tap()
    const picker=page.locator('[data-area-picker][open]')
    assert.equal(await picker.locator('[data-lobby]').evaluate(a=>a.href),base+'index.html#campuses')
    await picker.locator('button').tap()
    await picker.waitFor({state:'detached'})
  }
  assert.ok(!requests.some(r=>r.includes('/areas/yuquan/')))
  assert.deepEqual(errors,[])
  console.log('舟山直达、横屏、计时、返岸、选角与切换入口通过')
}finally{await close()}
