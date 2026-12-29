import assert from 'node:assert/strict'

// Exercise the real lobby, including the portable file:// version. No debug API.
export async function testEntrance({browser,hosted,offlineUrl,catalog},offline=false,extended=false){
  const touch=offline
  const viewport=touch?{width:390,height:844}:{width:1280,height:800}
  const page=await browser.newPage({offline,viewport,hasTouch:touch,isMobile:touch})
  const errors=[],requests=[]
  page.setDefaultTimeout(90000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,450))})
  page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
  const click=async s=>{
    const b=page.locator(s).first()
    if(touch)await b.tap()
    else await b.click()
  }
  const cmd=name=>click('#life [data-act="life.'+name+'"]')
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('yuquan.v1.journal')).life)
  const visit=async()=>{
    await click('#life-tracker');await cmd('visit')
    await click('#context [data-act=interact]')
  }
  try{
    await page.goto(offline?offlineUrl:hosted,{waitUntil:'domcontentloaded'})
    await page.locator('#q-enter').waitFor()
    assert.match(await page.locator('.q-footer').innerText(),/紫金港/)
    assert.equal(await page.locator('#title').count(),0)
    const gateImage=()=>page.locator('#welcome').evaluate(el=>getComputedStyle(el,':before').backgroundImage)
    const home=await gateImage()
    assert.ok(home.startsWith('url('))
    await click('#q-settings')
    await click('[data-graphics="high"]');await click('[data-sky="rain"]');await click('#q-done')
    await click('#q-enter')
    if(!touch)await page.waitForFunction(()=>!!document.fullscreenElement)
    await page.locator('#q-progress').waitFor({state:'hidden'})
    await click('[data-base="2"]')
    await click('[data-glasses="1"]')
    await click('[data-tab="2"]')
    await page.locator('[data-shape="nose"]').press('End')
    await page.fill('#q-name','春晓')
    await click('#q-save')
    await page.locator('.q-directory').waitFor()
    const profile=await page.evaluate(()=>JSON.parse(localStorage.getItem('qiushi.profile.2')).portrait)
    assert.equal(profile.name,'春晓')
    assert.equal(profile.nose,100);assert.equal(profile.glasses,true)
    assert.equal(await page.locator('.q-open a').count(),offline?1:catalog.areas.length)
    if(!offline&&extended){
      for(const id of ['zhoushan','xixi','huajiachi']){
        if(!catalog.areas.some(a=>a.id===id))continue
        await click('[data-campus="'+id+'"]')
        await page.locator('#start[open]').waitFor()
        assert.equal(await page.locator('html').getAttribute('data-graphics'),'high')
        assert.equal(await page.locator('html').getAttribute('data-sky'),'rain')
        assert.equal(await page.locator('[data-face="2"]').getAttribute('aria-pressed'),'true')
        await click('#begin')
        await page.waitForFunction(()=>!!document.fullscreenElement)
        await page.keyboard.press('Escape')
        await page.waitForFunction(()=>!document.fullscreenElement)
        await click('#time');await click('#time')
        await click('#personal')
        if(catalog.areas.length>2){
          await click('[data-switch-area]')
          await click('[data-world-menu][open] [data-lobby]')
          await click('[data-world-depart]')
        }else await page.goto(hosted+'#campuses')
        await page.locator('.q-directory').waitFor()
        assert.equal((await page.locator('#q-profile').innerText()).trim(),'春晓')
      }
    }
    for(const id of ['zijingang','zhijiang','haining']){
      if(!offline&&catalog.areas.some(a=>a.id===id))continue
      await click('[data-campus="'+id+'"]')
      await page.locator('.q-closed').waitFor()
      assert.equal(await page.locator('#q-play').count(),0)
      await click('.q-back')
    }
    await click('[data-campus=yuquan]')
    await page.locator('#q-play').waitFor()
    assert.match(await page.locator('.q-footer').innerText(),/玉泉校区正大门/)
    assert.ok(home!==await gateImage())
    assert.equal(await page.locator('[data-plan]').count(),4)
    await click('[data-plan="1"]')
    if(touch)await click('#q-portrait')
    await click('#q-play')
    await page.locator('#load.done[hidden]').waitFor({state:'attached'})
    if(!touch){
      assert.equal(await page.evaluate(()=>!!document.fullscreenElement),true)
      await page.keyboard.press('Escape')
      await page.waitForFunction(()=>!document.fullscreenElement)
      assert.equal(await page.locator('#welcome').count(),0)
      assert.ok(await page.locator('#hud').isVisible())
    }
    assert.equal(await page.locator('html').getAttribute('data-graphics'),'high')
    assert.equal((await saved()).plan,'letter')
    await click('#context [data-act=interact]')
    await cmd('answer.1')
    assert.equal((await saved()).letter,'theatre')
    if(extended){
      await page.reload({waitUntil:'domcontentloaded'})
      await page.locator('#load.done[hidden]').waitFor({state:'attached'})
      await visit();await cmd('answer.0')
      await visit();await cmd('answer.0')
      assert.equal((await saved()).last,'voice')
      await cmd('list');await cmd('day')
      await visit();await cmd('answer.0');await cmd('answer.1')
      await page.reload({waitUntil:'domcontentloaded'})
      await page.locator('#load.done[hidden]').waitFor({state:'attached'})
      assert.equal((await saved()).plan,'day')
      assert.deepEqual((await saved()).answers,[1])
      await visit();await cmd('answer.0');await cmd('answer.2')
      assert.equal((await saved()).best,3)
      await cmd('answer.0')
      await visit();await cmd('answer.0')
      await visit()
      await page.waitForFunction(()=>document.querySelector('#photo').classList.contains('recognized'))
      await click('[data-act="snap"]')
      await page.locator('#album img').waitFor()
      await click('[data-act=photoBack]:visible')
      assert.equal((await saved()).day,'dorm')
      await visit();await cmd('answer.0')
      assert.deepEqual((await saved()).badges,['photo'])
      await cmd('list');await cmd('diary')
      assert.equal(await page.locator('#life-heading').innerText(),'春晓的校园日记')
      assert.match(await page.locator('.life-stories').innerText(),/在掌声之前/)
      await cmd('list');await cmd('driving');await cmd('morning')
      await page.locator('#countdown').waitFor()
      assert.equal((await saved()).plan,'free')
    }
    if(offline){
      await click('#life-tracker');await cmd('list');await cmd('day')
      await page.reload({waitUntil:'domcontentloaded'})
      await page.locator('#load.done[hidden]').waitFor({state:'attached'})
      assert.equal((await saved()).plan,'day')
      assert.equal((await saved()).letter,'theatre')
      assert.deepEqual(requests,[])
    }
    assert.deepEqual(errors,[])
    console.log('入口、捏脸、预留页和玉泉任务通过',offline?'离线竖屏':extended?'网页桌面及跨校区':'网页桌面')
  }finally{await page.close()}
}
