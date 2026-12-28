import assert from 'node:assert/strict'

export async function testSupercar(page,key){
  await key('m')
  await page.locator('#fleetTab').click()
  const models=await page.locator('#fleet button[data-model]').evaluateAll(rows=>rows.map(row=>row.dataset.model))
  assert.deepEqual(models,['veloce','fulmine','brezza','ombra','lunga'])
  await page.locator('#fleet [data-model=brezza]').click()
  await page.locator('#action').filter({hasText:'驾驶 Brezza S'}).waitFor()
  await key('e')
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
  await key('e')
  await page.locator('#rideStatus').waitFor({state:'hidden'})
  console.log('Zhoushan fleet, cockpit, acceleration, braking and dismount passed')
}

// Public UI only. Each failure simulation has a fresh browser context.
export async function testZhoushan(browser,hosted,analytics){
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
  await tap('#missionHub')
  await tap('#missionAbort')
  await page.locator('#challenge').filter({hasText:'计时挑战'}).waitFor()
  await page.setViewportSize({width:844,height:390})
  await snapshot('landscape')
  await tap('#personal')
  await page.locator('#start[open]').waitFor()
  await snapshot('choice')
  for(const [width,height] of [[844,390],[568,320],[390,844]]){
    await page.setViewportSize({width,height})
    const hidden=await page.evaluate(()=>{
      const selectors=['#begin','#outfit','#looks','#faces','#wide','#start .yuquan','#choices']
      return selectors.filter(selector=>{
        const r=document.querySelector(selector).getBoundingClientRect()
        return !r.width||!r.height||r.left<0||r.top<0||r.bottom>innerHeight||r.right>innerWidth
      })
    })
    assert.deepEqual(hidden,[],width+'px picker controls outside screen: '+hidden)
  }
  assert.equal(await page.locator('[data-stats]').count(),analytics?1:0)
  assert.ok(requests.some(r=>r.endsWith('.glb')))
  assert.ok(!requests.some(r=>/\.(?:mp3|webp|ttf|woff2)$/.test(r)))
  assert.equal(await page.evaluate(()=>localStorage.getItem('yuquan.v1.journal')),null)
  if(analytics){
    assert.ok(events.length>0&&events.every(e=>e.area==='zhoushan'))
    for(const job of ['kayak','regatta']){
      const reports=events.filter(e=>e.job===job)
      assert.deepEqual(reports.map(e=>e.event),['job_start','job_abort'])
      assert.equal(reports[0].attempt,reports[1].attempt)
    }
    await tap('#preferences [data-stats]')
    await page.locator('#preferences [data-stats]').filter({hasText:'关'}).waitFor()
    assert.equal(await page.evaluate(()=>localStorage.getItem('qiushi.stats.off')),'1')
  }else assert.deepEqual(events,[])
  const before=events.length
  await page.setViewportSize(options.viewport)
  await page.locator('#wide').uncheck()
  await tap('#outfit')
  await layout(false,false)
  await tap('#personal')
  // Model another tab updating this origin without a storage-event delay.
  const other=await context.newPage()
  await other.goto(hosted+'YUQUAN.txt')
  await other.evaluate(()=>localStorage.setItem('zhoushan.explorer.3',JSON.stringify({look:2,face:1,anchor:'0',custom:null})))
  await other.close()
  await tap('#outfit')
  await page.locator('#toast').filter({hasText:'其他页面更新了存档'}).waitFor()
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('zhoushan.explorer.3')).face),1)
  await tap('#personal')
  await tap('#start .yuquan')
  await page.locator('#load.done[hidden]').waitFor({state:'attached',timeout:90000})
  if(analytics)assert.match(await page.locator('[data-stats]').textContent(),/关/)
  assert.equal(events.length,before)
  assert.deepEqual(errors,[])
  await context.close()
  console.log('Zhoushan direct entry, touch, timed kayak exit, rotation, portrait and shared privacy')

  const fallback=await browser.newPage(options)
  let attempts=0
  fallback.on('pageerror',e=>errors.push(e.message))
  await fallback.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('disabled')}}))
  await fallback.route('**/assets/dusk-*.jpg',route=>{attempts++;return route.abort()})
  await fallback.goto(url,{waitUntil:'domcontentloaded'})
  await fallback.locator('#start[open]').waitFor({timeout:90000})
  await fallback.locator('#begin').tap()
  await fallback.locator('#toast').filter({hasText:'未允许保存'}).waitFor()
  await fallback.locator('#time').tap()
  await fallback.locator('#time').filter({hasText:'黄昏'}).waitFor()
  assert.equal(attempts,2)
  assert.deepEqual(errors,[])
  await fallback.close()
  console.log('Zhoushan usable after failed texture retries and blocked storage')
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
    assert.equal(await target.locator('#loading a').evaluate(a=>a.href),hosted+'index.html')
    await target.locator('#loading a').tap({trial:true})
    await target.close()
    console.log('Zhoushan recovery',fault)
  }
}
