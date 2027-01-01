import {checkToolbar} from '../../../tests/compact-toolbar.mjs'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {chooseArea} from '../../../tools/live.mjs'
import {grandTourers} from '../../../engine/vehicles/drivetrain.js'

export async function checkJump(page,touch=false){
  const button=page.locator('#jump')
  // Observe the complete airborne interval, including a short hop that
  // may finish before Playwright has received the input acknowledgement.
  await button.evaluate(el=>{
    delete el.dataset.jumped
    const observer=new MutationObserver(changes=>{
      if(changes.some(m=>m.oldValue===null)){
        el.dataset.jumped='yes'
        observer.disconnect()
      }
    })
    observer.observe(el,{attributeFilter:['disabled'],attributeOldValue:true})
  })
  if(touch)await button.tap()
  else await page.keyboard.press('Space')
  await page.locator('#jump[data-jumped=yes]:enabled').waitFor({state:'attached'})
}

export async function testSupercar(page,key,model='brezza'){
  await key('m')
  await page.locator('#fleetTab').click()
  const models=await page.locator('#fleet button[data-model]').evaluateAll(rows=>rows.map(row=>row.dataset.model))
  assert.deepEqual(models,['veloce','fulmine','brezza','ombra','lunga'])
  assert.ok(models.includes(model))
  await page.locator('#fleet [data-model='+model+']').click()
  await page.locator('#map-box [data-act=travel]').click()
  await page.locator('#action').filter({hasText:'驾驶 '+grandTourers[model].label}).waitFor()
  assert.equal(await page.locator('#action kbd').textContent(),'F')
  await key('f')
  await page.locator('#gear').filter({hasText:'D1'}).waitFor()
  await key('2')
  assert.equal(await page.locator('[data-mode="1"]').getAttribute('aria-pressed'),'true')
  // Use the speedometer and brake indicator instead of assuming a frame rate.
  await page.keyboard.down('w')
  try{
    await page.waitForFunction(()=>Number(document.querySelector('#rideStatus strong').textContent)>0)
    await page.keyboard.down('Space')
    await page.locator('#rideStatus:has(#brake.applied) strong').filter({hasText:/^0$/}).waitFor()
  }finally{
    await page.keyboard.up('w')
    await page.keyboard.up('Space')
  }
  await key('1')
  assert.equal(await page.locator('[data-mode="0"]').getAttribute('aria-pressed'),'true')
  await key('f')
  await page.locator('#rideStatus').waitFor({state:'hidden'})
  console.log('Zhoushan fleet, cockpit, acceleration, braking and dismount passed',model)
}

// Public UI only. Each failure simulation has a fresh browser context.
export async function testRelease({browser,hosted,analytics,data}){
  assert.equal(new TextDecoder().decode(data['zhoushan-osm-odbl.json']),await readFile(new URL('../src/osm.json',import.meta.url),'utf8'))

  const url=hosted+'zhoushan/index.html'
  const options={viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2}
  const context=await browser.newContext(options)
  const page=await context.newPage()
  const errors=[],requests=[],events=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{
    requests.push(r.url())
    if(r.url().endsWith('/_qiushi'))events.push(r.postDataJSON())
  })
  page.on('dialog',d=>d.accept())
  // A locked portrait screen must also work in a WebView without fullscreen.
  await page.addInitScript(()=>{Element.prototype.requestFullscreen=undefined})
  const action=message=>page.locator('#action').filter({hasText:message})
  const tap=selector=>page.locator(selector).tap()
  const snapshot=name=>page.screenshot({path:'artifacts/zhoushan-'+name+'.jpg',quality:90})
  const layout=async(rotated,landscape=true)=>{
    await page.waitForFunction(([rotate,wide])=>{
      const stage=document.querySelector('#stage'),canvas=document.querySelector('#world')
      const rect=canvas.getBoundingClientRect()
      return stage.classList.contains('rotated')===rotate&&
        (canvas.width>canvas.height)===wide&&Math.abs(rect.width-innerWidth)<1&&Math.abs(rect.height-innerHeight)<1
    },[rotated,landscape])
  }
  await page.goto(url+'?start=kayak',{waitUntil:'domcontentloaded'})
  await action('返岸').waitFor({timeout:90000})
  await layout(true)
  assert.deepEqual(await page.evaluate(()=>{
    const ids=[...document.querySelectorAll('[id]')].map(node=>node.id)
    return ids.filter((id,i)=>id&&ids.indexOf(id)!==i)
  }),[])
  await tap('#challenge')
  await page.locator('#challenge').filter({hasText:'退出计时'}).waitFor()
  // On a clockwise-rotated stage a physical swipe to the right must
  // accelerate the kayak, not turn it or leave the stick pressed.
  const cdp=await page.context().newCDPSession(page)
  const stick=await page.locator('#joystick').boundingBox()
  const x=stick.x+stick.width/2,y=stick.y+stick.height/2
  const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  try{
    await touch('touchStart',[{x,y,id:1}])
    await touch('touchMove',[{x:x+43,y,id:1}])
    await page.waitForFunction(()=>Number(document.querySelector('#rideStatus strong').textContent)>0)
    await touch('touchEnd',[])
    const brake=await page.locator('#brake').boundingBox()
    await touch('touchStart',[{x:brake.x+brake.width/2,y:brake.y+brake.height/2,id:2}])
    await page.locator('#brake.applied').waitFor()
    // The browser can lose focus before the finger is lifted.
    await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
    await page.locator('#brake.applied').waitFor({state:'detached'})
    await touch('touchEnd',[])
    await touch('touchStart',[{x:brake.x+brake.width/2,y:brake.y+brake.height/2,id:3}])
    await page.locator('#brake.applied').waitFor()
    await page.evaluate(()=>{
      document.querySelector('#missionHub').click()
      document.querySelector('#missionBoard[open] .close').click()
    })
    await page.locator('#brake.applied').waitFor({state:'detached'})
  }finally{
    await touch('touchEnd',[])
    await cdp.detach()
  }
  await page.waitForFunction(()=>!document.querySelector('#joystick div').style.transform)
  await snapshot('rotated')
  await action('返岸').tap()
  await action('上艇').waitFor()
  await page.setViewportSize({width:844,height:390})
  await layout(false)
  await tap('#missionHub')
  await tap('[data-mission=regatta]')
  await page.locator('#missionHub.tracking').waitFor()
  await action('上艇').tap()
  await action('返岸').waitFor()
  await tap('#challenge')
  await page.locator('#challenge').filter({hasText:'退出计时'}).waitFor()
  await page.setViewportSize({width:568,height:320})
  await layout(false)
  await page.locator('#challenge').tap({trial:true})
  await snapshot('compact')
  await checkToolbar(page)
  await tap('#missionHub')
  await tap('#missionAbort')
  await page.locator('#challenge').filter({hasText:'计时挑战'}).waitFor()
  await page.setViewportSize({width:844,height:390})
  await snapshot('landscape')
  if(analytics){
    // Switch directly from a free timer to the lighthouse, without first
    // stepping ashore. The regatta above already ended its own attempt.
    await tap('#challenge')
    await page.locator('#challenge').filter({hasText:'退出计时'}).waitFor()
    await tap('#missionHub')
    await tap('[data-mission=beacon]')
    await page.locator('#missionHub.tracking').filter({hasText:'点亮灯塔'}).waitFor()
    await tap('#missionHub')
    await tap('#missionAbort')
  }
  await tap('#hudMore')
  await tap('#personal')
  await page.locator('#start[open]').waitFor()
  await snapshot('choice')
  for(const [width,height] of [[844,390],[568,320],[390,844]]){
    await page.setViewportSize({width,height})
    const hidden=await page.evaluate(()=>{
      const selectors=['#begin','#startCharacter','#saveHere','#chart','#wide','#start [data-switch-area]','#choices']
      return selectors.filter(selector=>{
        const r=document.querySelector(selector).getBoundingClientRect()
        return !r.width||!r.height||r.left<0||r.top<0||r.bottom>innerHeight||r.right>innerWidth
      })
    })
    assert.deepEqual(hidden,[],width+'px picker controls outside screen: '+hidden)
  }
  assert.equal(await page.locator('[data-stats]').count(),analytics?1:0)
  assert.ok(requests.some(r=>/\/qizhen-[\w-]+\.glb$/.test(r)))
  assert.ok(!requests.some(r=>/\.(?:mp3|webp)$/.test(r)))
  for(const r of requests.filter(r=>/\.(?:ttf|woff2)$/.test(r))){
    assert.match(r,/\/assets\/(?:brush-[\w-]+\.woff2|race-[\w-]+\.ttf)$/)
  }
  assert.equal(await page.evaluate(()=>localStorage.getItem('yuquan.v1.journal')),null)
  if(analytics){
    assert.ok(events.length>0&&events.every(e=>e.area==='zhoushan'))
    for(const job of ['kayak','regatta','beacon']){
      const reports=events.filter(e=>e.job===job)
      const attempts=new Set(reports.map(e=>e.attempt))
      assert.equal(attempts.size,job==='kayak'?2:1,job)
      for(const id of attempts)
        assert.deepEqual(reports.filter(e=>e.attempt===id).map(e=>e.event),['job_start','job_abort'],job)
    }
    // These two destinations share a visit radius. Landing at the second
    // stop must not pre-register the first, even while rotating the screen.
    for(const [stop,name] of [[16,'校医院'],[15,'遵义北楼']]){
      await tap('#choices [data-point="'+stop+'"]')
      const report=page.waitForRequest(r=>r.url().endsWith('/_qiushi')&&r.postDataJSON().place===stop)
      await tap('#begin')
      await page.locator('#place').filter({hasText:name}).waitFor()
      await report
      await tap('#hudMore')
      await tap('#personal')
      await page.locator('#start[open]').waitFor()
      const visits=events.filter(e=>e.event==='place'&&[15,16].includes(e.place))
      assert.deepEqual(visits.map(e=>e.place),stop===16?[16]:[16,15])
    }
    await tap('#preferences [data-stats]')
    await page.locator('#preferences [data-stats]').filter({hasText:'关'}).waitFor()
    assert.equal(await page.evaluate(()=>localStorage.getItem('qiushi.stats.off')),'1')
    const first=events.find(e=>e.event==='enter')
    await tap('#preferences [data-stats]')
    const renewed=page.waitForRequest(r=>r.url().endsWith('/_qiushi')&&r.postDataJSON().event==='enter')
    await tap('#begin')
    const next=(await renewed).postDataJSON()
    for(const id of ['play','visitor','page'])assert.notEqual(next[id],first[id])
    await tap('#hudMore')
    await tap('#personal')
    await tap('#preferences [data-stats]')
    await page.locator('#preferences [data-stats]').filter({hasText:'关'}).waitFor()
  }else assert.deepEqual(events,[])
  const before=events.length
  await page.setViewportSize(options.viewport)
  await page.locator('#wide').uncheck()
  await tap('#begin')
  await layout(false,false)
  await tap('#hudMore')
  await tap('#personal')
  // Model another tab updating this origin without a storage-event delay.
  const other=await context.newPage()
  await other.goto(hosted+'YUQUAN.txt')
  await other.evaluate(()=>localStorage.setItem('zhoushan.explorer.3',JSON.stringify({look:2,face:1,anchor:'0',custom:null})))
  await other.close()
  await tap('#begin')
  await page.locator('#toast').filter({hasText:'其他页面更新了存档'}).waitFor()
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('zhoushan.explorer.3')).face),1)
  await tap('#hudMore')
  await tap('#personal')
  await tap('[data-switch-area]')
  await tap('[data-world-area=yuquan] [data-world-anchor=gate]')
  await tap('[data-world-depart]')
  await page.locator('[data-world-menu] .qw-message').filter({hasText:'另一页面'}).waitFor()
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('zhoushan.explorer.3')).face),1)
  // Reloading ?start=kayak would put us straight back on the water.
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await page.locator('#start[open]').waitFor({timeout:90000})
  await chooseArea(page,'yuquan',true)
  await page.locator('#load.done[hidden]').waitFor({state:'attached',timeout:90000})
  if(analytics)assert.match(await page.locator('[data-stats]').textContent(),/关/)
  assert.equal(events.length,before)
  assert.deepEqual(errors,[])
  await context.close()
  console.log('Zhoushan direct entry, touch, timed kayak exit, rotation, portrait and shared privacy')

  {
    const page=await browser.newPage(options)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto(hosted+'zhoushan/index.html',{waitUntil:'domcontentloaded'})
    await page.locator('#start[open]').waitFor({timeout:90000})
    await page.locator('#begin').tap()
    await checkJump(page,true)
    await page.locator('#action').filter({hasText:'和小潮聊聊'}).tap()
    await page.locator('#missionBoard[open] #welcome').filter({hasText:'小潮'}).waitFor()
    assert.equal(await page.locator('#missionBoard [data-mission]:enabled').count(),4)
    await page.locator('#missionBoard .close').tap()
    await page.locator('#hudMore').tap()
    await page.locator('#personal').tap()
    await page.locator('#wide').uncheck()
    await page.locator('#begin').tap()
    await checkJump(page,true)
    await page.setViewportSize({width:568,height:320})
    await page.locator('#missionHub').tap()
    await page.locator('#missionBoard .close').tap()
    await checkJump(page,true)
    console.log('Zhoushan volunteer greeting, touch jump and landing in portrait and landscape passed')
    assert.deepEqual(errors,[])
    await page.close()
  }

  const fallback=await browser.newPage(options)
  let attempts=0,towerAttempts=0
  fallback.on('pageerror',e=>errors.push(e.message))
  await fallback.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('disabled')}}))
  await fallback.route('**/assets/dusk-*.jpg',route=>{attempts++;return route.abort()})
  await fallback.route('**/assets/qizhen-*.glb',route=>{towerAttempts++;return route.abort()})
  await fallback.goto(url,{waitUntil:'domcontentloaded'})
  await fallback.locator('#start[open]').waitFor({timeout:90000})
  await fallback.locator('#begin').tap()
  await fallback.locator('#toast').filter({hasText:'未允许保存'}).waitFor()
  await fallback.locator('#time').tap()
  await fallback.locator('#time').filter({hasText:'黄昏'}).waitFor()
  await fallback.locator('#time').tap()
  await fallback.locator('#time').filter({hasText:'夜间'}).waitFor()
  assert.equal(attempts,2)
  assert.equal(towerAttempts,1)
  assert.deepEqual(errors,[])
  await fallback.close()
  console.log('Zhoushan night mode usable after failed texture retries, missing tower model and blocked storage')
  for(const fault of ['script','stylesheet','model','webgl']){
    const target=await browser.newPage(options)
    if(fault==='webgl')await target.addInitScript(()=>{
      const original=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(type,...args){
        return type==='webgl2'?null:original.call(this,type,...args)
      }
    })
    else await target.route('**/assets/*',route=>{
      const r=route.request()
      return (fault==='model'?r.url().endsWith('.glb'):r.resourceType()===fault)?route.abort():route.continue()
    })
    await target.goto(url,{waitUntil:'domcontentloaded'})
    const retry=target.getByRole('button',{name:'重新载入'})
    await retry.waitFor({timeout:30000})
    assert.ok(await retry.isEnabled())
    assert.equal(await target.locator('#loading [data-destination=yuquan]').evaluate(a=>a.href),hosted+'index.html')
    await target.locator('#loading [data-destination=yuquan]').tap({trial:true})
    await target.close()
    console.log('Zhoushan recovery',fault)
  }
}
