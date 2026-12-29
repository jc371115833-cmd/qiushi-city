import {clickHud} from '../../../../tests/mouse.mjs'
import assert from 'node:assert/strict'
import {startSession} from '../../../../tools/live.mjs'

const {browser,url,close}=await startSession('zhijiang')
const errors=[]
async function run(touch){
  const size=touch?{width:390,height:844}:{width:1366,height:820}
  const page=await browser.newPage({viewport:size,isMobile:touch,hasTouch:touch,acceptDownloads:true})
  page.setDefaultTimeout(90000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(/Shader Error|VALIDATE_STATUS|INVALID_FRAMEBUFFER|WebGL: INVALID_|GL_INVALID_/.test(m.text()))errors.push(m.text())})
  const click=s=>touch?page.locator(s).tap():clickHud(page.locator(s))
  const key=k=>page.keyboard.press(k)
  const capture=async name=>{
    if(process.env.QIUSHI_SCENERY==='1')await page.screenshot({path:'artifacts/zj-boat-'+size.width+'-'+name+'.jpg',quality:92})
  }
  if(touch)await page.addInitScript(()=>{
    Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Storage disabled','SecurityError')}})
  })
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await page.locator('[data-boot][hidden]').waitFor({state:'attached'})
  await click('[data-home-setup]')
  await click('[data-spawn="'+(touch?'river':'gallery')+'"]')
  if(touch)await page.uncheck('#wide')
  await click('#begin')
  if(!touch){
    await page.locator('#action').filter({hasText:'月轮桥廊'}).waitFor()
    await capture('gallery')
    await key('e');await click('#showRiver')
    assert.equal(await page.locator('#places button[data-row]:visible').count(),2)
    assert.equal(await page.locator('#mapTheme').inputValue(),'钱塘巡桥')
    assert.equal(await page.locator('#mapSpan option').count(),17)
    assert.equal(await page.locator('#mapSpan').inputValue(),'0')
    // Click the eighth span in the fitted river view. Use page pixels,
    // independently of the internal canvas pixel ratio.
    const b=await page.locator('#big-map').boundingBox()
    const k=Math.min((b.width-150)/368,(b.height-99)/382)
    await page.mouse.click(b.x+b.width/2-20+(440-248*7.5/16-296)*k,
      b.y+b.height/2+4.5+(239+232*7.5/16-294)*k)
    assert.equal(await page.locator('#mapSpan').inputValue(),'8')
    await capture('river-map')
    await click('[data-id="river"]');await click('#pin')
    await page.locator('.hud-route').filter({hasText:'望江台'}).waitFor()
    await page.keyboard.down('w')
    try{
      await page.locator('#place').filter({hasText:'月轮桥廊附近'}).waitFor()
      await capture('through')
      await page.locator('#place').filter({hasText:'望江台附近'}).waitFor()
    }finally{await page.keyboard.up('w')}
    await key('m');await click('[data-id="river"]');await click('#travel')
  }else{
    await key('t')
    await page.getByRole('button',{name:'春樱',exact:true}).tap()
    await key('Escape')
    await click('#map');await click('#waters')
    assert.equal(await page.locator('#mapSpan').inputValue(),'0')
    await page.selectOption('#mapSpan','12')
    assert.match(await page.locator('#map-box strong').innerText(),/16.*望江台/)
    const holes=page.locator('#spanLog button:visible')
    assert.equal(await holes.count(),16)
    await holes.nth(8).tap()
    assert.equal(await page.locator('#mapSpan').inputValue(),'9')
    await holes.nth(11).tap()
    assert.equal(await page.locator('#mapSpan').inputValue(),'12')
    await capture('river-map')
    await click('#travel')
  }
  const action=page.locator('#action').filter({hasText:'模型艇'})
  await action.waitFor()
  await capture('terrace')
  await click('#action')
  await page.locator('#launchBoat').waitFor()
  const chosen=touch?12:8
  assert.equal(await page.locator('#pilotTarget').inputValue(),String(chosen))
  assert.match(await page.locator('#riverCard canvas').getAttribute('aria-label'),new RegExp('第 '+chosen+' 孔'))
  await capture('brief')
  await click('#launchBoat')
  const helm=page.locator('#helm:visible')
  await helm.waitFor()
  const fits=()=>helm.evaluate(el=>{
    const buttons=[...el.querySelectorAll('button')].filter(b=>b.offsetWidth)
    return buttons.every(b=>{
      const r=b.getBoundingClientRect()
      return r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&
        b.scrollWidth<=b.clientWidth+1&&b===document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')
    })
  })
  assert.ok(await fits())
  if(touch){
    await page.locator('#pilotUnsaved').waitFor()
    assert.equal(await page.locator('#warning').isVisible(),false)
  }
  await capture('launch')
  await click('#boatView')
  assert.equal(await page.locator('#boatView').innerText(),'跟随视角')
  await capture('bow')
  await click('#pilotPause')
  const timer=await page.locator('#sailTimer').innerText()
  assert.ok(await fits())
  await page.mouse.move(size.width*.45,size.height*.35)
  await page.mouse.down()
  await page.mouse.move(size.width*.72,size.height*.28,{steps:4})
  await page.mouse.up()
  await capture('panorama')
  const saved=page.waitForEvent('download')
  await click('#saveBoatShot')
  assert.equal((await saved).suggestedFilename(),'之江校区-钱塘巡桥.png')
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  assert.equal(await page.locator('#sailTimer').innerText(),timer)
  await click('#resumeBoat')
  if(touch){
    await page.setViewportSize({width:568,height:320})
    assert.ok(await fits())
    await capture('wide')
    await page.setViewportSize(size)
    await page.locator('[data-helm="left"]').tap()
    await click('#pilotLeave')
  }else{
    await page.keyboard.down('a')
    await page.locator('#pilotAssist[aria-pressed=false]').waitFor()
    await page.keyboard.up('a')
    await key('g')
    await page.locator('#pilotAssist[aria-pressed=true]').waitFor()
    await key('Escape')
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('zhijiang.journal.1')).voyage),undefined)
  }
  await action.waitFor()
  await click('#action')
  assert.equal(await page.locator('#pilotTarget option').count(),17)
  assert.equal(await page.locator('#pilotTarget').inputValue(),'0')
  if(touch){
    await page.selectOption('#pilotTarget','12')
    assert.match(await page.locator('#riverCard canvas').getAttribute('aria-label'),/第 12 孔/)
  }
  await click('#launchBoat')
  const cdp=touch?await page.context().newCDPSession(page):undefined
  async function press(name){
    if(!touch)return page.keyboard.down(name==='forward'?'w':'Space')
    const b=await page.locator('[data-helm="'+name+'"]').boundingBox()
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]})
  }
  async function release(name){
    if(!touch)return page.keyboard.up(name==='forward'?'w':'Space')
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  }
  const approach=range=>page.waitForFunction(n=>parseInt(document.querySelector('#courseRange').textContent)<=n,range)
  await press('forward')
  await approach(7)
  await release('forward')
  await press('brake')
  await page.locator('#helm[data-step="1"]').waitFor()
  await release('brake')
  await capture('gauge')
  await press('forward')
  await page.locator('#courseHint').filter({hasText:'已穿过桥下'}).waitFor()
  await capture('under')
  if(!touch){
    await release('forward')
    await key('e')
    await page.locator('#moored').waitFor()
    await page.mouse.move(size.width*.81,size.height*.5)
    await page.mouse.down()
    await page.mouse.move(size.width*.81-334,size.height*.44,{steps:6})
    await page.mouse.up()
    await capture('bridge')
    await key('e')
    await press('forward')
  }
  await page.locator('#helm[data-step="2"]').waitFor()
  await approach(23)
  await capture('bank')
  await approach(5)
  await release('forward')
  await press('brake')
  await page.locator('#saveVoyage').waitFor()
  await release('brake')
  await capture('result')
  assert.match(await page.locator('.trip-data').innerText(),/本次航迹.*第 \d+ 孔/)
  assert.equal(await page.locator('#coverage').innerText(),'已巡 1 / 16 孔')
  if(touch)assert.match(await page.locator('.trip-data').innerText(),/第 12 孔/)
  const download=page.waitForEvent('download')
  await click('#saveVoyage')
  assert.equal((await download).suggestedFilename(),'之江航迹-钱塘巡桥.png')
  await click('#returnBank')
  await action.waitFor()
  if(!touch){
    const log=await page.evaluate(()=>JSON.parse(localStorage.getItem('zhijiang.journal.1')).voyage)
    assert.ok(log.span>=1&&log.span<=16&&log.metres>180&&log.track.length<=180)
    assert.deepEqual(log.surveyed,[log.span])
    await page.reload({waitUntil:'domcontentloaded'})
    await page.locator('[data-boot][hidden]').waitFor({state:'attached'})
    await click('#begin');await key('j');await click('[data-task-pick=survey]');await click('#survey')
    assert.match(await page.locator('.trip-data').innerText(),/最佳航迹/)
    assert.ok((await page.locator('.trip-data').innerText()).includes(log.seconds.toFixed(1)))
  }else{
    await page.locator('#warning:visible').waitFor()
    await click('#action')
    assert.match(await page.locator('.trip-data').innerText(),/最佳航迹/)
  }
  await page.close()
  console.log(size.width,'月轮桥廊、望江台、模型艇操控、抄表过桥和靠泊、航迹导出通过')
}
try{
  await run(false)
  await run(true)
  assert.deepEqual(errors,[])
}finally{await close()}
