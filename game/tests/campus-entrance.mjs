import {clickHud,expectMouse,releaseMouse} from './mouse.mjs'
import assert from 'node:assert/strict'
import {checkAvatarStudio} from './avatar-studio.mjs'

// Exercise the real lobby, including the portable file:// version. No debug API.
export async function testEntrance({browser,hosted,offlineUrl,catalog,smoke=false},offline=false,extended=false){
  const touch=offline
  const retry=!offline&&extended&&catalog.areas.some(a=>a.id==='zhoushan')
  const portrait=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('qiushi.profile.2'))?.portrait)
  async function checkPortrait(){
    const profile=await portrait()
    assert.equal(profile.name,'春晓')
    assert.deepEqual([profile.template,profile.base,profile.anime],[1,2,true])
    assert.equal(profile.nose,100);assert.equal(profile.tipHeight,-100);assert.equal(profile.glasses,true)
    return profile
  }
  // Software WebGL can stall a click while it draws a 3072px shadow map.
  // Exercise standard settings in the entry smoke test. A full release
  // still runs high quality and the in-game editing suite in both modes.
  const graphics=smoke?'standard':'high'
  const viewport=touch?{width:390,height:844}:smoke?{width:960,height:540}:{width:1280,height:800}
  const page=await browser.newPage({offline,viewport,hasTouch:touch,isMobile:touch})
  const errors=[],requests=[]
  page.setDefaultTimeout(90000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,450))})
  page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
  const click=async s=>{
    const b=page.locator(s).first()
    if(touch)await b.tap()
    else await clickHud(b)
  }
  const cmd=name=>click('#life [data-act="life.'+name+'"]')
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('yuquan.v1.journal')).life)
  const visit=async()=>{
    await click('#life-tracker');await click('[data-campus-story]');await cmd('visit')
    await click('#context [data-act=interact]')
  }
  try{
    await page.goto((offline?offlineUrl:hosted)+'#home',{waitUntil:'domcontentloaded'})
    await page.locator('#q-enter').waitFor()
    assert.match(await page.locator('.q-footer').innerText(),/紫金港/)
    assert.equal(await page.locator('#title').count(),0)
    const gateImage=()=>page.locator('#welcome').evaluate(el=>getComputedStyle(el,':before').backgroundImage)
    assert.equal(await page.locator('#q-resume').count(),0)
    const home=await gateImage()
    assert.ok(home.startsWith('url('))
    await click('#q-settings')
    await click('[data-graphics="'+graphics+'"]');await click('[data-sky="rain"]');await click('#q-done')
    await click('#q-enter')
    if(!touch){
      await page.waitForFunction(()=>!!document.fullscreenElement)
      assert.equal(await page.evaluate(()=>!!document.pointerLockElement),false)
    }
    await page.locator('#q-progress').waitFor({state:'hidden'})
    const model=offline?'轻量模型':'精细模型'
    await page.locator('#q-model').filter({hasText:model}).waitFor()
    await click('[data-light="evening"]')
    assert.equal(await page.locator('.q-preview').getAttribute('data-light-mode'),'evening')
    await click('[data-view="full"]')
    assert.equal(await page.locator('#q-pins').getAttribute('aria-pressed'),'false')
    await click('[data-light="day"]')
    await click('[data-view="front"]')
    const chosen=()=>page.locator('[data-template][aria-pressed="true"]').getAttribute('data-template')
    assert.deepEqual(await page.locator('[data-template] strong').allTextContents(),['明远','书宁'])
    assert.equal(await page.locator('[data-base]').count(),4)
    if(!offline){
      assert.equal(await page.locator('#q-hazumi').getAttribute('aria-pressed'),'false')
      assert.equal(await chosen(),'0')
      assert.ok(!requests.some(u=>/\/(?:hazumi|student-knit|student-pleat|lanky|business-[12]|fire-[mf]|military-[12])(?:-[\w-]+)?\.glb/.test(u)))
      await click('[data-expression="6"]')
      await page.locator('#q-intensity').press('ArrowLeft')
      assert.equal(await page.locator('#q-intensity').inputValue(),'99')
      await click('#q-reset')
      assert.equal(await page.locator('[data-expression="0"]').getAttribute('aria-pressed'),'true')
    }
    assert.equal(await chosen(),'0')
    await click('#q-random')
    assert.ok(['0','1'].includes(await chosen()))
    await click('#q-reset')
    if(!offline)assert.equal(await page.locator('#q-hazumi').getAttribute('aria-pressed'),'false')
    assert.equal(await chosen(),'0')
    assert.equal(await page.locator('[data-hair]').count(),6)
    await click('[data-hair="5"]')
    assert.equal(await page.locator('[data-hair="5"]').getAttribute('aria-pressed'),'true')
    await click('[data-template="1"]')
    if(!offline)await page.locator('[data-model=detailed]').waitFor()
    await click('#q-undo')
    assert.equal(await chosen(),'0')
    assert.equal(await page.locator('[data-hair="5"]').getAttribute('aria-pressed'),'true')
    await click('#q-redo')
    assert.equal(await chosen(),'1')
    await click('#q-stage')
    await click('[data-bearing="180"]')
    assert.equal(await page.locator('#q-spin').getAttribute('aria-pressed'),'false')
    await click('[data-shot="2"]')
    await click('[data-lamp="shade"]')
    await page.waitForFunction(()=>document.querySelector('#q-degrees')?.textContent==='180°')
    if(touch)await click('#q-stage-close')
    else await page.keyboard.press('Escape')
    await page.locator('.q-orbit').waitFor({state:'detached'})
    assert.equal(await page.locator('.q-preview').getAttribute('data-light-mode'),'day')
    assert.equal(await page.locator('[data-template="1"]').getAttribute('aria-pressed'),'true')
    await click('[data-view="art"]')
    assert.equal(await page.locator('[data-view="art"]').getAttribute('aria-pressed'),'true')
    await click('[data-section=face]')
    await click('[data-tab="1"]')
    assert.equal(await page.locator('[data-view="front"]').getAttribute('aria-pressed'),'true')
    await click('[data-tab="0"]')
    await click('[data-view="half"]')
    assert.equal(await page.locator('[data-view="half"]').getAttribute('aria-pressed'),'true')
    await click('[data-section=clothes]')
    assert.equal(await page.locator('[data-world-look]').count(),11)
    assert.ok(await page.locator('[data-world-look="10"]').isDisabled())
    await click('[data-world-look="0"]')
    assert.equal(await page.locator('[data-uniform="1"]').getAttribute('aria-pressed'),'true')
    await click('#q-undo')
    assert.equal(await page.locator('[data-world-look="3"]').getAttribute('aria-pressed'),'true')
    await click('[data-tab="5"]')
    await click('[data-uniform="1"]')
    assert.equal(await page.locator('[data-uniform="1"]').getAttribute('aria-pressed'),'true')
    await click('#q-undo')
    assert.equal(await page.locator('[data-uniform="0"]').getAttribute('aria-pressed'),'true')
    await click('#q-redo')
    await click('[data-uniform="0"]')
    await click('[data-build="4"]')
    await click('[data-tab="0"]')
    await click('[data-template="0"]')
    await click('[data-tab="5"]')
    assert.equal(await page.locator('[data-build="4"]').getAttribute('aria-pressed'),'true')
    await click('#q-build-auto')
    assert.equal(await page.locator('[data-build="0"]').getAttribute('aria-pressed'),'true')
    await click('[data-tab="0"]')
    await click('[data-template="1"]')
    if(!offline&&!smoke){
      await click('[data-natural="1"]')
      await click('#q-stage')
      await click('#q-duo')
      assert.equal(await page.locator('#q-duo').getAttribute('aria-pressed'),'true')
      await click('#q-stage-close')
      await click('[data-template="1"]')
    }
    await click('[data-glasses="1"]')
    assert.equal(await page.locator('[data-shape]').count(),36)
    await click('[data-section=face]')
    await click('[data-tab="3"]')
    const bridge=page.locator('[data-shape="bridgeWidth"]')
    const initialBridge=await bridge.inputValue()
    const pin=page.locator('.q-pin[data-key="bridgeWidth"]')
    await pin.waitFor()
    await pin.press('ArrowRight')
    assert.notEqual(await bridge.inputValue(),initialBridge)
    await click('#q-undo')
    assert.equal(await bridge.inputValue(),initialBridge)
    const tip=page.locator('[data-shape="tipHeight"]')
    const initialTip=await tip.inputValue()
    await tip.press('Home')
    await click('#q-undo')
    assert.equal(await tip.inputValue(),initialTip)
    await click('#q-redo')
    await page.locator('[data-shape="nose"]').press('End')
    await page.fill('#q-name','春晓')
    if(retry)await page.evaluate(()=>{
      const write=Storage.prototype.setItem
      Storage.prototype.setItem=function(key,value){
        if(key==='qiushi.profile.2')throw new DOMException('Test quota','QuotaExceededError')
        return write.call(this,key,value)
      }
      window.restoreWrite=()=>{Storage.prototype.setItem=write}
    })
    await click('#q-save')
    await page.locator('.q-directory').waitFor()
    let profile
    if(retry){
      const before=page.url()
      await click('[data-campus="zhoushan"]')
      await page.locator('#q-options[open] [role=alert]').filter({hasText:'尚未保存'}).waitFor()
      assert.equal(page.url(),before)
      assert.ok(!(await portrait()))
      await click('#q-done')
      await page.evaluate(()=>window.restoreWrite())
    }else profile=await checkPortrait()
    assert.equal(await page.locator('.q-open a').count(),offline?1:catalog.areas.length)
    if(!offline&&extended){
      const photos=page.locator('.q-open img')
      await photos.evaluateAll(list=>Promise.all(list.map(img=>img.decode())))
      // A long campus name and its activity line must stay in the card
      // alongside the number and the launch icon on short phones.
      for(const [width,height] of [[320,480],[375,667],[390,844],[568,320],[640,320],[1280,800]]){
        await page.setViewportSize({width,height})
        const clipped=await page.locator('.q-open a').evaluateAll(cards=>cards.filter(card=>{
          const img=card.querySelector('img')
          const box=card.getBoundingClientRect()
          return (img&&(!img.naturalWidth||getComputedStyle(img).content==='""'))||card.scrollWidth>card.clientWidth+2||
            card.scrollHeight>card.clientHeight+2||box.left<0||box.right>innerWidth+1
        }).map(c=>c.dataset.campus))
        assert.deepEqual(clipped,[],'校区选择卡片 '+width+'×'+height)
      }
      await page.setViewportSize(viewport)
      for(const id of ['zhoushan','xixi','huajiachi','zhijiang','yiwu','haining']){
        if(!catalog.areas.some(a=>a.id===id))continue
        await click('[data-campus="'+id+'"]')
        const lake=id==='haining',mountain=id==='zhijiang',medical=id==='yiwu'
        await page.locator('#title [data-act=start]').waitFor()
        // The first successful campus link must persist the draft before play.
        profile??=await checkPortrait()
        // Haining creates the title behind its loading cover while the
        // weather and water materials are still being prepared.
        if(lake)await page.locator('[data-boot][hidden]').waitFor({state:'attached'})
        assert.equal(await page.locator('html').getAttribute('data-graphics'),graphics)
        assert.equal(await page.locator('html').getAttribute('data-sky'),'rain')
        // Before play, switching is a plain title link. During a walk the
        // same control must take the save-and-depart path.
        if(id==='xixi'){
          await click('[data-switch-area]')
          await click('[data-area-picker][open] [data-lobby]')
          await page.locator('.q-directory').waitFor()
          await click('[data-campus="xixi"]')
          await page.locator('#title [data-act=start]').waitFor()
        }
        if(!lake){
          await click('[data-home-setup]')
          // The spawn picker no longer maintains a competing face carousel.
          // It opens the same unsaved editor and keeps its active start point.
          const chosen=page.locator(':is(#special,#choices) [data-point][aria-pressed=true]').first()
          const spawn=await chosen.getAttribute('data-point')
          await click('#startCharacter')
          await page.locator('#q-avatar [data-template="1"][aria-pressed=true]').waitFor()
          assert.equal(await page.locator('#q-avatar #q-name').inputValue(),profile.name)
          await click('#q-avatar #q-cancel')
          await page.locator('#q-avatar').waitFor({state:'detached'})
          assert.equal(await chosen.getAttribute('data-point'),spawn)
        }
        await click('#begin')
        await page.locator(mountain?'#setup':lake?'#title':'#start').waitFor({state:'hidden'})
        await page.locator('#hud .hud-radar').waitFor()
        assert.deepEqual(await portrait(),profile,id)
        if(!touch){
          assert.ok(await page.locator('#world').evaluate(canvas=>document.activeElement===canvas))
          await releaseMouse(page)
        }
        await click('#time');await click('#time')
        if(id==='zhoushan'||mountain||lake||medical)await page.keyboard.press('y')
        else{
          await click('#hudMore')
          await click('#personal')
          await click('[data-switch-area]')
        }
        await click('[data-world-menu][open] [data-world-lobby]')
        await click('[data-world-depart]')
        await page.locator('.q-directory').waitFor()
        assert.equal((await page.locator('#q-profile').innerText()).trim(),'春晓')
        await click('.q-back')
        const recent=page.locator('#q-resume')
        await recent.waitFor()
        if(id==='zhoushan'){
          await click('#q-profile')
          await page.locator('#q-name').fill('未保存的草稿')
          await click('.q-back')
          await recent.waitFor()
          assert.deepEqual(await portrait(),profile)
        }
        const href=new URL(await recent.getAttribute('href'),page.url())
        assert.equal(href.searchParams.get('resume'),id)
        assert.ok(href.pathname.includes('/'+id+'/'))
        await click('#q-enter')
        await page.locator('.q-directory').waitFor()
      }
    }
    for(const {id} of catalog.areas){
      assert.equal(await page.locator('.q-open a[data-campus="'+id+'"]').count(),Number(!offline||id==='yuquan'),id)
    }
    for(const id of ['zijingang','zhijiang','yiwu','haining']){
      if(!offline&&catalog.areas.some(a=>a.id===id))continue
      await click('[data-campus="'+id+'"]')
      const label=page.locator('.q-closed')
      await label.waitFor()
      assert.equal((await label.textContent()).trim(),offline?'查看网页版':'暂未开放')
      if(offline&&id!=='zijingang')assert.ok(home!==await gateImage(),id+' uses its own preview')
      assert.equal(await page.locator('#q-play').count(),0)
      await click('.q-back')
    }
    await click('[data-campus=yuquan]')
    await page.locator('#q-play').waitFor()
    await click('#q-profile')
    await page.locator('#q-studio').waitFor()
    await click('.q-back')
    await page.locator('#q-play').waitFor()
    assert.match(await page.locator('.q-footer').innerText(),/玉泉校区正大门/)
    assert.ok(home!==await gateImage())
    assert.equal(await page.locator('#q-campus-menu').getAttribute('href'),(offline?'#play':'')+'?campus=yuquan')
    assert.equal(await page.locator('[data-plan]').count(),4)
    await click('[data-plan="1"]')
    if(touch)await click('#q-portrait')
    await click('#q-play')
    await page.locator('#load.done[hidden]').waitFor({state:'attached'})
    if(!touch){
      assert.equal(await page.evaluate(()=>!!document.fullscreenElement),true)
      // A long first load can outlast transient activation. In that case the
      // first movement gesture requests the same browser lock as a direct link.
      await page.keyboard.press('w')
      await expectMouse(page,true)
      await page.keyboard.down('Alt')
      await expectMouse(page,false)
      await page.keyboard.up('Alt')
      await expectMouse(page,true)
      await page.keyboard.press('Escape')
      await page.waitForFunction(()=>!document.fullscreenElement)
      await expectMouse(page,false)
      await page.keyboard.press('F8')
      await page.waitForFunction(()=>!!document.fullscreenElement)
      await page.keyboard.press('F8')
      await page.waitForFunction(()=>!document.fullscreenElement)
      await expectMouse(page,false)
      assert.equal(await page.locator('#welcome').count(),0)
      assert.ok(await page.locator('#hud').isVisible())
    }
    assert.equal(await page.locator('html').getAttribute('data-graphics'),graphics)
    assert.equal((await saved()).plan,'letter')
    if(!smoke)await checkAvatarStudio(page,{touch})
    else console.log('大厅捏脸和进入玉泉通过',offline?'离线':'网页',graphics)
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
      await click('#life-tracker');await click('[data-campus-story]');await cmd('list');await cmd('day')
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
