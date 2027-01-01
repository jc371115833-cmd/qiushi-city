import {expectMouse} from '../../../../tests/mouse.mjs'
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
  await page.locator('#glowStart').tap()
  await page.locator('#challenge').filter({hasText:'退出追光'}).tap()
  await page.locator('#challenge').filter({hasText:'计时挑战'}).waitFor()
  await page.locator('#challenge').tap()
  await page.locator('#challenge').filter({hasText:'退出计时'}).waitFor()
  await page.locator('#action').tap()
  await page.locator('#action').filter({hasText:'上艇'}).waitFor()
  await page.locator('#hudMore').tap()
  await page.locator('#personal').tap()
  await page.locator('#start[open]').waitFor()
  assert.equal(await page.locator('#start [data-switch-area]').isVisible(),true)
  assert.equal(await page.locator('#loading [data-destination=yuquan]').evaluate(a=>a.href),base+'index.html')
  if(await page.locator('#loading [data-destination]').count()>1){
    // Mid-game switching must offer to save the walk. Cancelling the
    // transfer should leave us on shore, with no trip to the lobby.
    await page.locator('#start [data-switch-area]').tap()
    const travel=page.locator('[data-world-menu][open]')
    await travel.locator('[data-world-lobby]').tap()
    await travel.locator('[data-world-depart]').filter({hasText:'保存并出发'}).waitFor()
    await travel.getByRole('button',{name:'取消',exact:true}).tap()
    await travel.locator('[data-world-lobby]').waitFor()
    await travel.locator('.qw-close').tap()
    await travel.waitFor({state:'hidden'})
    await page.locator('#action').filter({hasText:'上艇'}).waitFor()

    // The title, before play, still has a direct lobby link.
    await page.goto(url,{waitUntil:'domcontentloaded'})
    await page.locator('#start[open] [data-switch-area]').tap()
    const picker=page.locator('[data-area-picker][open]')
    assert.equal(await picker.locator('[data-lobby]').evaluate(a=>a.href),base+'index.html#campuses')
    await picker.locator('button').tap()
    await picker.waitFor({state:'hidden'})
    assert.ok(await page.locator('#start[open]').isVisible())
  }
  assert.ok(!requests.some(r=>r.includes('/areas/yuquan/')))
  await page.close()

  // A convertible starts with a mouse and can switch to touch mid-walk.
  const laptop=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true})
  laptop.on('pageerror',e=>errors.push(e.message))
  await laptop.addInitScript(()=>{
    const media=window.matchMedia.bind(window)
    window.matchMedia=query=>media(/pointer:\s*coarse/.test(query)?'not all':query)
    // Firefox can leave the type blank for a primary desktop pointer.
    window.addEventListener('pointerdown',event=>{
      if(event.pointerType==='mouse')Object.defineProperty(event,'pointerType',{value:''})
    },true)
  })
  await laptop.goto(url,{waitUntil:'domcontentloaded'})
  await laptop.locator('#title [data-act=start]').click({timeout:90000})
  await expectMouse(laptop,true)
  const stick=laptop.locator('#joystick')
  assert.equal(await stick.isVisible(),false)
  const cdp=await laptop.context().newCDPSession(laptop)
  const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  await touch('touchStart',[{x:350,y:405,id:1}])
  await expectMouse(laptop,false)
  await laptop.locator('#joystick.active').waitFor()
  await touch('touchMove',[{x:350,y:360,id:1}])
  assert.match(await stick.locator('div').evaluate(el=>el.style.transform),/-[0-9]/)
  await touch('touchEnd',[])
  await laptop.mouse.click(800,280)
  await expectMouse(laptop,true)
  assert.equal(await stick.isVisible(),false)
  await laptop.close()
  assert.deepEqual(errors,[])
  console.log('舟山直达、横屏、计时、返岸、选角与切换入口通过')
}finally{await close()}
